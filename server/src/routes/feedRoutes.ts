import { Router } from 'express';
import { getDb } from '../database/db.js';
import { getRankedBitesFeed, FeedFilters } from '../recommendation/tasteGraph.js';
import { parseFoodIntent } from '../recommendation/intentParser.js';
import { getDeliveryEstimate } from '../delivery/deliveryService.js';

export const feedRoutes = Router();

feedRoutes.get('/bites', (req, res) => {
  const db = getDb();
  const q = req.query;

  const filters: FeedFilters = {
    customerId: typeof q.customerId === 'string' ? q.customerId : undefined,
    campusId: typeof q.campusId === 'string' ? q.campusId : undefined,
    maxBudget: q.maxBudget ? Number(q.maxBudget) : null,
    maxEta: q.maxEta ? Number(q.maxEta) : null,
    dietary:
      q.dietary === 'veg' || q.dietary === 'non-veg' || q.dietary === 'egg'
        ? q.dietary
        : null,
    proteinMode: q.proteinMode === 'true',
    lateNight: q.lateNight === 'true',
    examNight: q.examNight === 'true',
    matchNight: q.matchNight === 'true',
    groupSize: q.groupSize ? Number(q.groupSize) : null,
    sweetMode: q.sweetMode === 'true',
    trendingOnly: q.trendingOnly === 'true',
    dineoutOnly: q.dineoutOnly === 'true',
    searchQuery: typeof q.q === 'string' ? q.q : undefined,
    simulatedHour: q.simulatedHour !== undefined ? Number(q.simulatedHour) : undefined,
    occasion: typeof q.occasion === 'string' ? q.occasion : undefined,
    competitionPreset: q.competitionPreset === 'true',
  };

  const result = getRankedBitesFeed(db, filters);
  res.json(result);
});

feedRoutes.get('/bites/:biteId', (req, res) => {
  const db = getDb();
  const feed = getRankedBitesFeed(db, {
    customerId: typeof req.query.customerId === 'string' ? req.query.customerId : undefined,
    campusId: typeof req.query.campusId === 'string' ? req.query.campusId : undefined,
  });
  const found = feed.items.find((b) => b.bite_id === req.params.biteId);
  if (!found) {
    // Also check dineout bites
    const dineout = getRankedBitesFeed(db, { dineoutOnly: true }).items.find(
      (b) => b.bite_id === req.params.biteId
    );
    if (!dineout) return res.status(404).json({ error: 'Bite not found' });
    return res.json(dineout);
  }
  res.json(found);
});

feedRoutes.post('/intent/parse', (req, res) => {
  const query = typeof req.body?.query === 'string' ? req.body.query : '';
  res.json(parseFoodIntent(query));
});

feedRoutes.get('/collections', (req, res) => {
  const db = getDb();
  const campusId = typeof req.query.campusId === 'string' ? req.query.campusId : 'CAMP01';
  const campus = db.prepare(`SELECT * FROM campuses WHERE campus_id = ?`).get(campusId) as any;
  const zone = campus?.delivery_zone || 'ZONE_POWAI';

  const baseDishes = db
    .prepare(
      `SELECT d.*, r.restaurant_name, r.rating as restaurant_rating, b.bite_id, b.poster_url
       FROM dishes d
       JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       LEFT JOIN bites_media b ON b.dish_id = d.dish_id AND b.active = 1 AND b.is_dineout = 0
       WHERE d.availability = 1 AND r.is_open = 1 AND r.delivery_zone = ?`
    )
    .all(zone) as any[];

  const enrich = (d: any) => ({
    ...d,
    eta_minutes: getDeliveryEstimate(db, d.restaurant_id, campusId).estimated_delivery_minutes,
  });

  const trendingRows = db
    .prepare(
      `SELECT d.*, r.restaurant_name, r.rating as restaurant_rating, ct.order_count, b.bite_id
       FROM campus_trends ct
       JOIN dishes d ON d.dish_id = ct.dish_id
       JOIN restaurants r ON r.restaurant_id = d.restaurant_id
       LEFT JOIN bites_media b ON b.dish_id = d.dish_id AND b.active = 1 AND b.is_dineout = 0
       WHERE ct.campus_id = ? AND d.availability = 1 AND r.delivery_zone = ?
       ORDER BY ct.trend_score DESC
       LIMIT 6`
    )
    .all(campusId, zone) as any[];

  const collections = [
    {
      id: 'campus-favourites',
      title: 'Campus Favourites',
      subtitle: 'Historical campus demand leaders',
      filterParams: { trendingOnly: true },
      items: trendingRows.map(enrich),
    },
    {
      id: 'under-100',
      title: 'Under ₹100 Pocket Savers',
      subtitle: 'Hostel-friendly quick meals & snacks',
      filterParams: { maxBudget: 100 },
      items: baseDishes.filter((d) => d.price <= 100).slice(0, 6).map(enrich),
    },
    {
      id: 'exam-night',
      title: 'Exam Night Essentials',
      subtitle: 'Late-night caffeine, Maggi & fast rolls',
      filterParams: { examNight: true, maxBudget: 150 },
      items: baseDishes
        .filter((d) => d.is_late_night && d.price <= 150)
        .slice(0, 6)
        .map(enrich),
    },
    {
      id: 'protein-picks',
      title: 'Protein Picks (18g+)',
      subtitle: 'Post-gym bowls & grills',
      filterParams: { proteinMode: true },
      items: baseDishes.filter((d) => (d.protein_estimate ?? 0) >= 18).slice(0, 6).map(enrich),
    },
    {
      id: 'match-night',
      title: 'Match Night Combos',
      subtitle: 'Shareable boxes for hostel rooms',
      filterParams: { matchNight: true },
      items: baseDishes.filter((d) => d.serves >= 3 || d.category === 'Combos').slice(0, 6).map(enrich),
    },
  ];

  res.json({ campus_id: campusId, collections });
});
