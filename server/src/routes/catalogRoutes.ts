import { Router } from 'express';
import { getDb } from '../database/db.js';
import { getDeliveryEstimate } from '../delivery/deliveryService.js';

export const catalogRoutes = Router();

catalogRoutes.get('/restaurants', (req, res) => {
  const db = getDb();
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const vegOnly = req.query.vegOnly === 'true';
  const maxEta = req.query.maxEta ? Number(req.query.maxEta) : null;
  const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : null;

  const campus = db.prepare(`SELECT * FROM campuses WHERE campus_id = ?`).get(campusId) as any;
  const zone = campus?.delivery_zone || 'ZONE_POWAI';

  const restaurants = db
    .prepare(`SELECT * FROM restaurants WHERE delivery_zone = ? AND is_open = 1 ORDER BY rating DESC`)
    .all(zone) as any[];

  const results = [];
  for (const r of restaurants) {
    const delivery = getDeliveryEstimate(db, r.restaurant_id, campusId);
    if (maxEta !== null && (delivery.estimated_delivery_minutes === null || delivery.estimated_delivery_minutes > maxEta)) {
      continue;
    }

    const dishes = db
      .prepare(`SELECT * FROM dishes WHERE restaurant_id = ? AND availability = 1`)
      .all(r.restaurant_id) as any[];

    const eligibleDishes = dishes.filter((d) => {
      if (vegOnly && d.dietary_type !== 'veg') return false;
      if (maxBudget !== null && d.price > maxBudget) return false;
      return true;
    });

    if (eligibleDishes.length === 0) continue;

    if (search) {
      const restMatch = `${r.restaurant_name} ${r.cuisine}`.toLowerCase().includes(search);
      const dishMatch = eligibleDishes.some((d) => `${d.dish_name} ${d.cuisine}`.toLowerCase().includes(search));
      if (!restMatch && !dishMatch) continue;
    }

    const reward = db
      .prepare(`SELECT * FROM student_rewards WHERE restaurant_id = ? LIMIT 1`)
      .get(r.restaurant_id) as any;

    const minPrice = Math.min(...eligibleDishes.map((d) => d.price));

    results.push({
      ...r,
      is_open: Boolean(r.is_open),
      accepts_orders: Boolean(r.accepts_orders),
      dineout_available: Boolean(r.dineout_available),
      delivery,
      student_reward: reward || null,
      dish_count: eligibleDishes.length,
      starting_price: minPrice,
      preview_dishes: eligibleDishes.slice(0, 3).map((d) => ({
        dish_id: d.dish_id,
        dish_name: d.dish_name,
        price: d.price,
        dietary_type: d.dietary_type,
      })),
    });
  }

  res.json({ campus_id: campusId, restaurants: results });
});

catalogRoutes.get('/restaurants/:id', (req, res) => {
  const db = getDb();
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  const restaurant = db
    .prepare(`SELECT * FROM restaurants WHERE restaurant_id = ?`)
    .get(req.params.id) as any;

  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found' });

  const delivery = getDeliveryEstimate(db, restaurant.restaurant_id, campusId);
  const dishes = (
    db
      .prepare(`SELECT * FROM dishes WHERE restaurant_id = ? ORDER BY availability DESC, price ASC`)
      .all(restaurant.restaurant_id) as any[]
  ).map((d) => ({
    ...d,
    availability: Boolean(d.availability),
    requires_customisation: Boolean(d.requires_customisation),
    customisation_schema: d.customisation_schema ? JSON.parse(d.customisation_schema) : null,
    is_sweet: Boolean(d.is_sweet),
    is_late_night: Boolean(d.is_late_night),
  }));

  const relatedBites = db
    .prepare(
      `SELECT b.*, d.dish_name, d.price, d.dietary_type
       FROM bites_media b
       JOIN dishes d ON d.dish_id = b.dish_id
       WHERE b.restaurant_id = ? AND b.active = 1`
    )
    .all(restaurant.restaurant_id);

  const studentReward = db
    .prepare(`SELECT * FROM student_rewards WHERE restaurant_id = ? LIMIT 1`)
    .get(restaurant.restaurant_id);

  res.json({
    restaurant: {
      ...restaurant,
      is_open: Boolean(restaurant.is_open),
      accepts_orders: Boolean(restaurant.accepts_orders),
      dineout_available: Boolean(restaurant.dineout_available),
    },
    delivery,
    student_reward: studentReward || null,
    menu: dishes,
    related_bites: relatedBites,
  });
});

catalogRoutes.get('/dishes/:id', (req, res) => {
  const db = getDb();
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  const dish = db.prepare(`SELECT * FROM dishes WHERE dish_id = ?`).get(req.params.id) as any;
  if (!dish) return res.status(404).json({ error: 'Dish not found' });

  const restaurant = db
    .prepare(`SELECT * FROM restaurants WHERE restaurant_id = ?`)
    .get(dish.restaurant_id) as any;
  const delivery = getDeliveryEstimate(db, dish.restaurant_id, campusId);
  const bite = db
    .prepare(`SELECT * FROM bites_media WHERE dish_id = ? AND active = 1 LIMIT 1`)
    .get(dish.dish_id);

  res.json({
    dish: {
      ...dish,
      availability: Boolean(dish.availability),
      requires_customisation: Boolean(dish.requires_customisation),
      customisation_schema: dish.customisation_schema ? JSON.parse(dish.customisation_schema) : null,
    },
    restaurant,
    delivery,
    bite: bite || null,
  });
});

catalogRoutes.get('/groups', (req, res) => {
  const db = getDb();
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  const groupSize = req.query.groupSize ? Number(req.query.groupSize) : 4;
  const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : null;
  const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine.toLowerCase() : '';

  const rows = db
    .prepare(
      `SELECT d.*, r.restaurant_name, r.rating as restaurant_rating, b.bite_id
       FROM dishes d
       JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       LEFT JOIN bites_media b ON b.dish_id = d.dish_id AND b.active = 1
       WHERE d.availability = 1 AND (d.serves >= 2 OR d.category = 'Combos')`
    )
    .all() as any[];

  const filtered = rows
    .filter((d) => {
      if (maxBudget !== null && d.price > maxBudget) return false;
      if (cuisine && !d.cuisine.toLowerCase().includes(cuisine) && !d.dish_name.toLowerCase().includes(cuisine)) {
        return false;
      }
      return true;
    })
    .map((d) => ({
      ...d,
      per_person_estimate: Math.round(d.price / Math.max(1, groupSize)),
      delivery: getDeliveryEstimate(db, d.restaurant_id, campusId),
    }));

  res.json({ groupSize, combos: filtered });
});
