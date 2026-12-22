import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { getDb } from '../database/db.js';
import { getDeliveryEstimate } from '../delivery/deliveryService.js';
import { recordInteraction } from '../analytics/analyticsService.js';

export const cartRoutes = Router();

function buildCartResponse(db: ReturnType<typeof getDb>, sessionId: string, customerId = 'CUST_ARJUN', campusId = 'CAMP01') {
  const items = db
    .prepare(
      `SELECT ci.*, d.dish_name, d.dietary_type, d.image_url, d.price as base_price, d.original_price,
              d.availability, r.restaurant_name, r.is_open, r.accepts_orders
       FROM cart_items ci
       JOIN dishes d ON d.dish_id = ci.dish_id
       JOIN restaurants r ON r.restaurant_id = ci.restaurant_id
       WHERE ci.session_id = ?
       ORDER BY ci.created_at ASC`
    )
    .all(sessionId) as any[];

  const parsedItems = items.map((item) => ({
    cart_item_id: item.cart_item_id,
    dish_id: item.dish_id,
    restaurant_id: item.restaurant_id,
    restaurant_name: item.restaurant_name,
    dish_name: item.dish_name,
    dietary_type: item.dietary_type,
    image_url: item.image_url,
    quantity: item.quantity,
    unit_price: item.unit_price,
    line_total: item.unit_price * item.quantity,
    selected_options: item.selected_options_json ? JSON.parse(item.selected_options_json) : [],
  }));

  const subtotal = parsedItems.reduce((sum, i) => sum + i.line_total, 0);
  const totalCount = parsedItems.reduce((sum, i) => sum + i.quantity, 0);
  const activeRestaurantId = parsedItems[0]?.restaurant_id ?? null;
  const activeRestaurantName = parsedItems[0]?.restaurant_name ?? null;

  let deliveryFee = 0;
  let delivery: any = null;
  let discount = 0;
  let appliedRewardLabel: string | null = null;

  if (activeRestaurantId && parsedItems.length > 0) {
    delivery = getDeliveryEstimate(db, activeRestaurantId, campusId);
    deliveryFee = delivery.estimated_delivery_fee ?? 19;

    const customer = db.prepare(`SELECT student_reward_eligible FROM customers WHERE customer_id = ?`).get(customerId) as
      | { student_reward_eligible: number }
      | undefined;

    if (customer?.student_reward_eligible) {
      const reward = db
        .prepare(
          `SELECT * FROM student_rewards
           WHERE (restaurant_id = ? OR restaurant_id IS NULL)
             AND (customer_id = ? OR customer_id IS NULL)
           LIMIT 1`
        )
        .get(activeRestaurantId, customerId) as any;
      if (reward) {
        if (reward.discount_type === 'FLAT') {
          discount = Math.min(subtotal, reward.discount_value);
        } else {
          discount = Math.round((subtotal * reward.discount_value) / 100);
        }
        appliedRewardLabel = reward.label || 'Student Rewards Applied (Simulated)';
      }
    }
  }

  const tax = parsedItems.length > 0 ? Math.round(Math.max(0, subtotal - discount) * 0.05) : 0;
  const finalPayable = parsedItems.length > 0 ? Math.max(0, subtotal - discount + tax + deliveryFee) : 0;

  return {
    session_id: sessionId,
    restaurant_id: activeRestaurantId,
    restaurant_name: activeRestaurantName,
    items: parsedItems,
    total_count: totalCount,
    subtotal,
    discount,
    applied_reward_label: appliedRewardLabel,
    tax,
    delivery_fee: deliveryFee,
    final_payable: finalPayable,
    delivery,
  };
}

cartRoutes.get('/cart', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default_session';
  const customerId = typeof req.query.customerId === 'string' ? req.query.customerId : 'CUST_ARJUN';
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  res.json(buildCartResponse(db, sessionId, customerId, campusId));
});

const AddCartSchema = z.object({
  sessionId: z.string().min(1),
  dishId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).optional().default(1),
  selectedOptions: z.array(z.object({ groupId: z.string(), optionId: z.string(), label: z.string(), priceDelta: z.number() })).optional().default([]),
  replaceCart: z.boolean().optional().default(false),
  customerId: z.string().optional().default('CUST_ARJUN'),
  campusId: z.string().optional().default('CAMP01'),
});

cartRoutes.post('/cart/add', (req, res) => {
  const parsed = AddCartSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid cart payload', details: parsed.error.flatten() });
  }

  const db = getDb();
  const { sessionId, dishId, quantity, selectedOptions, replaceCart, customerId, campusId } = parsed.data;

  const dish = db
    .prepare(
      `SELECT d.*, r.is_open, r.accepts_orders, r.restaurant_name
       FROM dishes d JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       WHERE d.dish_id = ?`
    )
    .get(dishId) as any;

  if (!dish || !dish.availability || !dish.is_open || !dish.accepts_orders) {
    return res.status(400).json({ error: 'This dish or restaurant is currently unavailable.' });
  }

  // Validate required customisations server-side
  let optionDelta = 0;
  if (dish.requires_customisation && dish.customisation_schema) {
    const schema = JSON.parse(dish.customisation_schema);
    const requiredGroups = (schema.groups || []).filter((g: any) => g.required);
    for (const rg of requiredGroups) {
      const chosen = selectedOptions.find((o) => o.groupId === rg.id);
      if (!chosen) {
        return res.status(400).json({
          error: `Customisation required: ${rg.title}`,
          requires_customisation: true,
        });
      }
    }
    // Recompute price deltas strictly from server schema (never trust client price)
    for (const opt of selectedOptions) {
      const grp = (schema.groups || []).find((g: any) => g.id === opt.groupId);
      const validOpt = grp?.options?.find((o: any) => o.id === opt.optionId);
      if (validOpt) {
        optionDelta += validOpt.priceDelta;
      }
    }
  }

  const unitPrice = dish.price + optionDelta;

  // Check single-restaurant cart conflict
  const existing = db
    .prepare(`SELECT DISTINCT restaurant_id FROM cart_items WHERE session_id = ?`)
    .all(sessionId) as Array<{ restaurant_id: string }>;

  if (existing.length > 0 && existing[0].restaurant_id !== dish.restaurant_id) {
    if (!replaceCart) {
      const currRest = db
        .prepare(`SELECT restaurant_name FROM restaurants WHERE restaurant_id = ?`)
        .get(existing[0].restaurant_id) as { restaurant_name: string } | undefined;
      return res.status(409).json({
        conflict: true,
        current_restaurant_name: currRest?.restaurant_name || 'another restaurant',
        new_restaurant_name: dish.restaurant_name,
        message: `Your cart contains items from ${currRest?.restaurant_name || 'another restaurant'}. Replace cart with items from ${dish.restaurant_name}?`,
      });
    }
    db.prepare(`DELETE FROM cart_items WHERE session_id = ?`).run(sessionId);
  }

  const optionsJson = JSON.stringify(selectedOptions);
  const existingItem = db
    .prepare(
      `SELECT cart_item_id, quantity FROM cart_items WHERE session_id = ? AND dish_id = ? AND selected_options_json = ?`
    )
    .get(sessionId, dishId, optionsJson) as { cart_item_id: string; quantity: number } | undefined;

  if (existingItem) {
    db.prepare(`UPDATE cart_items SET quantity = ? WHERE cart_item_id = ?`).run(
      existingItem.quantity + quantity,
      existingItem.cart_item_id
    );
  } else {
    db.prepare(
      `INSERT INTO cart_items (cart_item_id, session_id, dish_id, restaurant_id, quantity, selected_options_json, unit_price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      `CI_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      sessionId,
      dishId,
      dish.restaurant_id,
      quantity,
      optionsJson,
      unitPrice
    );
  }

  res.json(buildCartResponse(db, sessionId, customerId, campusId));
});

cartRoutes.patch('/cart/:cartItemId', (req, res) => {
  const db = getDb();
  const quantity = Number(req.body?.quantity);
  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : 'default_session';
  const customerId = typeof req.body?.customerId === 'string' ? req.body.customerId : 'CUST_ARJUN';
  const campusId = typeof req.body?.campusId === 'string' ? req.body.campusId : 'CAMP01';

  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 20) {
    return res.status(400).json({ error: 'Invalid quantity' });
  }

  if (quantity === 0) {
    db.prepare(`DELETE FROM cart_items WHERE cart_item_id = ? AND session_id = ?`).run(
      req.params.cartItemId,
      sessionId
    );
  } else {
    db.prepare(`UPDATE cart_items SET quantity = ? WHERE cart_item_id = ? AND session_id = ?`).run(
      quantity,
      req.params.cartItemId,
      sessionId
    );
  }

  res.json(buildCartResponse(db, sessionId, customerId, campusId));
});

cartRoutes.delete('/cart', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default_session';
  const customerId = typeof req.query.customerId === 'string' ? req.query.customerId : 'CUST_ARJUN';
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  db.prepare(`DELETE FROM cart_items WHERE session_id = ?`).run(sessionId);
  res.json(buildCartResponse(db, sessionId, customerId, campusId));
});

cartRoutes.post('/checkout', (req, res) => {
  const db = getDb();
  const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : 'default_session';
  const customerId = typeof req.body?.customerId === 'string' ? req.body.customerId : 'CUST_ARJUN';
  const campusId = typeof req.body?.campusId === 'string' ? req.body.campusId : 'CAMP01';
  const discoveryMode = req.body?.discoveryMode === 'traditional' ? 'traditional' : 'bites';
  const paymentMethod = typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod : 'Demo UPI (Simulated)';

  const cart = buildCartResponse(db, sessionId, customerId, campusId);
  if (cart.items.length === 0 || !cart.restaurant_id) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  const orderId = `DEMO-SB-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date().toISOString();

  const placeDemoTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO orders (
        order_id, customer_id, restaurant_id, campus_id, order_timestamp,
        subtotal, discount, tax, delivery_fee, total_amount, order_status, actual_delivery_duration, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DEMO_CONFIRMED', ?, 1)`
    ).run(
      orderId,
      customerId,
      cart.restaurant_id,
      campusId,
      now,
      cart.subtotal,
      cart.discount,
      cart.tax,
      cart.delivery_fee,
      cart.final_payable,
      cart.delivery?.estimated_delivery_minutes ?? 20
    );

    const insertItem = db.prepare(
      `INSERT INTO order_items (order_item_id, order_id, dish_id, quantity, unit_price, final_price)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    cart.items.forEach((item, idx) => {
      insertItem.run(`DOI_${Date.now()}_${idx}`, orderId, item.dish_id, item.quantity, item.unit_price, item.line_total);
    });

    db.prepare(`DELETE FROM cart_items WHERE session_id = ?`).run(sessionId);
  });

  placeDemoTx();

  recordInteraction(db, {
    session_id: sessionId,
    customer_id: customerId,
    restaurant_id: cart.restaurant_id,
    dish_id: cart.items[0].dish_id,
    event_type: 'demo_order_completed',
    discovery_mode: discoveryMode,
    metadata: { order_id: orderId, total_amount: cart.final_payable, payment_method: paymentMethod },
  });

  res.json({
    success: true,
    is_simulated: true,
    order_id: orderId,
    restaurant_name: cart.restaurant_name,
    estimated_arrival_minutes: cart.delivery?.estimated_delivery_minutes ?? 20,
    eta_source: cart.delivery?.source_label ?? 'Simulated ETA',
    payment_method: paymentMethod,
    summary: {
      items: cart.items,
      subtotal: cart.subtotal,
      discount: cart.discount,
      tax: cart.tax,
      delivery_fee: cart.delivery_fee,
      final_payable: cart.final_payable,
    },
    tracking_steps: [
      { step: 'Order Confirmed (Demo)', completed: true },
      { step: 'Kitchen Preparing Your Bite', completed: true },
      { step: 'Delivery Partner Assigned (Simulated)', completed: false },
      { step: 'Arriving at Campus Hostel Gate', completed: false },
    ],
  });
});

cartRoutes.get('/orders', (req, res) => {
  const db = getDb();
  const customerId = typeof req.query.customerId === 'string' ? req.query.customerId : 'CUST_ARJUN';
  const orders = db
    .prepare(
      `SELECT o.*, r.restaurant_name
       FROM orders o
       JOIN restaurants r ON r.restaurant_id = o.restaurant_id
       WHERE o.customer_id = ? AND o.is_demo = 1
       ORDER BY o.order_timestamp DESC
       LIMIT 15`
    )
    .all(customerId);
  res.json({ orders });
});
