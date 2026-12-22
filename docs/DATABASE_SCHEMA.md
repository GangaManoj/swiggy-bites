# Database Schema (`server/src/database/db.ts`)

The application uses SQLite (`better-sqlite3`) stored at `data/swiggy_bites.db` (configurable via `DATABASE_PATH`).

## Canonical Tables
- `campuses` (`campus_id`, `campus_name`, `city`, `delivery_zone`, `student_population`)
- `customers` (`customer_id`, `campus_id`, `anonymous_display_label`, `customer_segment`, `dietary_preference`, `budget_preference`, `preferred_cuisines`, `preferred_order_time`, `student_reward_eligible`)
- `restaurants` (`restaurant_id`, `restaurant_name`, `cuisine`, `rating`, `delivery_zone`, `opening_time`, `closing_time`, `is_open`, `accepts_orders`, `image_url`, `cost_for_two`, `distance_km`, `dineout_available`, `dineout_offer`)
- `dishes` (`dish_id`, `restaurant_id`, `dish_name`, `description`, `category`, `cuisine`, `price`, `original_price`, `image_url`, `dietary_type`, `availability`, `spice_level`, `protein_estimate`, `serves`, `requires_customisation`, `customisation_schema`, `is_sweet`, `is_late_night`, `rating`)
- `bites_media` (`bite_id`, `dish_id`, `restaurant_id`, `media_type`, `video_url`, `poster_url`, `duration_seconds`, `aspect_ratio`, `caption`, `source`, `content_owner`, `rights_status`, `active`, `is_dineout`, `tagged_dish_ids`, `created_at`)
- `delivery_estimates` (`estimate_id`, `restaurant_id`, `campus_id`, `estimated_delivery_minutes`, `estimated_delivery_fee`, `distance_km`, `estimate_timestamp`, `source`, `sample_size`, `time_segment`)
- `orders` & `order_items` (`is_demo = 0` for historical records; `is_demo = 1` for prototype checkout orders)
- `customer_preferences` (derived per-customer cuisine affinity & average spend)
- `campus_trends` (aggregated campus dish demand & repeat counts)
- `student_rewards` (reward eligibility & discount rules)
- `user_interactions` (timestamped events for TTFC, TTFR, clicks, swipes, backtracks)
- `import_history` (audit trail of promoted SQL imports)
- `saved_bites`, `dismissed_items`, `cart_items`, `moderation_reports`, `app_state`
