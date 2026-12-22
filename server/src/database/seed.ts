import Database from 'better-sqlite3';

export function seedDatabase(db: Database.Database, forceReset = false): { seeded: boolean } {
  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM dishes').get() as { c: number }).c;
  if (existingCount > 0 && !forceReset) {
    return { seeded: false };
  }

  db.pragma('foreign_keys = OFF');
  const tables = [
    'cart_items',
    'user_interactions',
    'dismissed_items',
    'saved_bites',
    'moderation_reports',
    'student_rewards',
    'campus_trends',
    'customer_preferences',
    'order_items',
    'orders',
    'delivery_estimates',
    'bites_media',
    'dishes',
    'restaurants',
    'customers',
    'campuses',
    'import_history',
    'app_state',
  ];
  for (const t of tables) {
    db.prepare(`DELETE FROM ${t}`).run();
  }
  db.pragma('foreign_keys = ON');

  const insertAll = db.transaction(() => {
    // 1. Campuses
    const insertCampus = db.prepare(`
      INSERT INTO campuses (campus_id, campus_name, city, delivery_zone, student_population)
      VALUES (?, ?, ?, ?, ?)
    `);
    const campuses = [
      ['CAMP01', 'Campus Hostel', 'Mumbai', 'ZONE_POWAI', 11000],
      ['CAMP02', 'North Campus Hub', 'Delhi', 'ZONE_NORTH_DELHI', 18500],
      ['CAMP03', 'Koramangala Student Block', 'Bengaluru', 'ZONE_KORAMANGALA', 14200],
      ['CAMP04', 'Pilani Hostel East', 'Pilani', 'ZONE_PILANI', 5200],
      ['CAMP05', 'Guindy Tech Campus', 'Chennai', 'ZONE_GUINDY', 9800],
    ];
    for (const c of campuses) insertCampus.run(...c);

    // 2. Customers (Anonymised synthetic profiles)
    const insertCustomer = db.prepare(`
      INSERT INTO customers (
        customer_id, campus_id, anonymous_display_label, customer_segment,
        dietary_preference, budget_preference, preferred_cuisines, preferred_order_time, student_reward_eligible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const customers = [
      ['CUST_ARJUN', 'CAMP01', 'Arjun (Demo Student)', 'Late-Night Non-Veg Explorer', 'all', 150, 'Rolls,Indo-Chinese,Momos,Biryani', '23:00', 1],
      ['CUST_A', 'CAMP01', 'Student #A104 (Profile A)', 'Late-Night Roll & Biryani Fan', 'all', 220, 'Rolls,Biryani,North Indian', '22:30', 1],
      ['CUST_B', 'CAMP01', 'Student #B209 (Profile B)', 'Budget Vegetarian', 'veg', 130, 'Snacks,Rice Bowls,Indo-Chinese,South Indian', '20:30', 1],
      ['CUST_C', 'CAMP01', 'Student #C315 (Profile C)', 'High-Protein Fitness', 'all', 320, 'Protein Bowls,Healthy,Grills', '19:30', 1],
      ['CUST_D', 'CAMP01', 'Student #D422 (Profile D)', 'Group & Match Night Host', 'all', 650, 'Pizza,Combos,Biryani', '21:00', 1],
      ['CUST_COLD', 'CAMP01', 'Student #N001 (Cold Start)', 'New Student (No Order History)', 'all', null, null, null, 0],
    ];
    for (const c of customers) insertCustomer.run(...c);

    // 3. Restaurants
    const insertRest = db.prepare(`
      INSERT INTO restaurants (
        restaurant_id, restaurant_name, cuisine, rating, delivery_zone,
        opening_time, closing_time, is_open, accepts_orders, image_url,
        cost_for_two, distance_km, dineout_available, dineout_offer
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const restaurants = [
      ['REST_01', 'Roll House', 'Rolls & North Indian', 4.5, 'ZONE_POWAI', '11:00', '03:00', 1, 1, '/media/dishes/chicken-tikka-roll.jpg', 300, 1.2, 0, null],
      ['REST_02', 'Wok & Bowl Express', 'Indo-Chinese', 4.3, 'ZONE_POWAI', '11:30', '02:30', 1, 1, '/media/dishes/veg-hakka-noodles.jpg', 320, 1.6, 1, '20% off Student Dineout (Simulated)'],
      ['REST_03', 'Himalayan Momo Co.', 'Tibetan & Momos', 4.6, 'ZONE_POWAI', '12:00', '02:00', 1, 1, '/media/dishes/steamed-momos.jpg', 260, 1.4, 0, null],
      ['REST_04', "Nizam's Handi Biryani", 'Biryani & Mughlai', 4.4, 'ZONE_POWAI', '11:00', '02:00', 1, 1, '/media/dishes/chicken-biryani.jpg', 450, 2.1, 1, 'Free Dessert on Dineout Table (Simulated)'],
      ['REST_05', 'Hostel Night Canteen', 'Late-Night Snacks', 4.2, 'ZONE_POWAI', '18:00', '04:00', 1, 1, '/media/dishes/masala-maggi.svg', 180, 0.6, 0, null],
      ['REST_06', 'Macro Kitchen', 'Protein Bowls & Healthy', 4.7, 'ZONE_POWAI', '08:00', '23:30', 1, 1, '/media/dishes/grilled-chicken-bowl.svg', 520, 2.4, 1, 'Flat ₹100 off ₹499+ Dineout (Simulated)'],
      ['REST_07', 'Campus Crust Pizzeria', 'Pizza & Combos', 4.3, 'ZONE_POWAI', '11:00', '03:00', 1, 1, '/media/dishes/paneer-pizza.svg', 480, 1.9, 1, '25% off Match Night Table (Simulated)'],
      ['REST_08', 'Burger Barn Gate 2', 'Burgers & Shakes', 4.1, 'ZONE_POWAI', '11:00', '02:30', 1, 1, '/media/dishes/veg-burger.svg', 300, 1.3, 0, null],
      ['REST_09', 'Ghar Ka Dabba', 'Rice Bowls & Homestyle', 4.4, 'ZONE_POWAI', '11:00', '23:30', 1, 1, '/media/dishes/dal-rice-bowl.svg', 240, 1.5, 0, null],
      ['REST_10', 'Belgian Waffle Stop', 'Desserts & Beverages', 4.6, 'ZONE_POWAI', '12:00', '02:00', 1, 1, '/media/dishes/chocolate-waffle.svg', 280, 1.7, 1, '2-for-1 Waffle Dineout (Simulated)'],
      ['REST_11', 'South Spice Tiffin', 'South Indian', 4.5, 'ZONE_POWAI', '07:00', '23:00', 1, 1, '/media/dishes/masala-dosa.svg', 200, 1.1, 0, null],
      ['REST_12', 'Chai & Chaat Junction', 'Street Snacks', 4.2, 'ZONE_NORTH_DELHI', '09:00', '23:00', 1, 1, '/media/dishes/samosa-chaat.svg', 160, 1.0, 0, null],
    ];
    for (const r of restaurants) insertRest.run(...r);

    // Customisation schemas
    const pizzaCustomisation = JSON.stringify({
      groups: [
        {
          id: 'size',
          title: 'Choose Pizza Size',
          required: true,
          maxSelect: 1,
          options: [
            { id: 'reg', label: 'Regular (7 inch)', priceDelta: 0 },
            { id: 'med', label: 'Medium (10 inch)', priceDelta: 90 },
            { id: 'lg', label: 'Large (12 inch)', priceDelta: 170 },
          ],
        },
        {
          id: 'addons',
          title: 'Add Extra Toppings',
          required: false,
          maxSelect: 2,
          options: [
            { id: 'cheese', label: 'Extra Mozzarella Burst', priceDelta: 45 },
            { id: 'jalapeno', label: 'Roasted Jalapenos', priceDelta: 25 },
          ],
        },
      ],
    });

    const biryaniCustomisation = JSON.stringify({
      groups: [
        {
          id: 'spice',
          title: 'Select Spice Level',
          required: true,
          maxSelect: 1,
          options: [
            { id: 'med', label: 'Classic Hyderabadi (Medium)', priceDelta: 0 },
            { id: 'hot', label: 'Extra Mirchi Masala', priceDelta: 0 },
            { id: 'mild', label: 'Mild', priceDelta: 0 },
          ],
        },
        {
          id: 'addons',
          title: 'Make it a Meal',
          required: false,
          maxSelect: 2,
          options: [
            { id: 'egg', label: 'Add Boiled Egg', priceDelta: 20 },
            { id: 'salan', label: 'Extra Mirchi Ka Salan', priceDelta: 25 },
          ],
        },
      ],
    });

    // 4. Dishes (36 realistic student dishes)
    const insertDish = db.prepare(`
      INSERT INTO dishes (
        dish_id, restaurant_id, dish_name, description, category, cuisine,
        price, original_price, image_url, dietary_type, availability,
        spice_level, protein_estimate, serves, requires_customisation,
        customisation_schema, is_sweet, is_late_night, rating
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const dishes: any[][] = [
      ['DISH_01', 'REST_01', 'Chicken Tikka Roll', 'Charcoal-grilled chicken tikka wrapped in flaky laccha paratha with mint chutney & pickled onions.', 'Rolls', 'Rolls', 139, 179, '/media/dishes/chicken-tikka-roll.jpg', 'non-veg', 1, 'medium', 24, 1, 0, null, 0, 1, 4.6],
      ['DISH_02', 'REST_02', 'Veg Hakka Noodles', 'Smoky street-style wok-tossed noodles with crisp bell peppers, cabbage & burnt garlic soy.', 'Noodles', 'Indo-Chinese', 119, 149, '/media/dishes/veg-hakka-noodles.jpg', 'veg', 1, 'medium', 9, 1, 0, null, 0, 1, 4.4],
      ['DISH_03', 'REST_03', 'Steamed Momos', '8 juicy steamed vegetable momos served piping hot with fiery red Tibetan chilli-garlic chutney.', 'Momos', 'Momos', 129, 159, '/media/dishes/steamed-momos.jpg', 'veg', 1, 'hot', 11, 1, 0, null, 0, 1, 4.7],
      ['DISH_04', 'REST_04', 'Chicken Biryani', 'Aromatic saffron basmati rice slow-cooked on dum with spiced chicken leg piece & caramelised onions.', 'Biryani', 'Biryani', 199, 249, '/media/dishes/chicken-biryani.jpg', 'non-veg', 1, 'medium', 28, 1, 1, biryaniCustomisation, 0, 1, 4.5],
      ['DISH_05', 'REST_01', 'Paneer Tikka Wrap', 'Tandoori malai paneer cubes tossed in smoky masala wrapped with crunchy slaw and mint mayo.', 'Rolls', 'Rolls', 129, 169, '/media/dishes/paneer-tikka-wrap.svg', 'veg', 1, 'medium', 18, 1, 0, null, 0, 1, 4.5],
      ['DISH_06', 'REST_10', 'Cold Coffee', 'Thick blended Arabica espresso cold coffee topped with cocoa dust. Exam-night fuel.', 'Beverages', 'Beverages', 95, 120, '/media/dishes/cold-coffee.svg', 'veg', 1, 'mild', 5, 1, 0, null, 1, 1, 4.6],
      ['DISH_07', 'REST_05', 'Masala Maggi', 'Hostel classic double masala Maggi loaded with melted Amul butter, sweet corn & green chillies.', 'Quick Bites', 'Snacks', 69, 89, '/media/dishes/masala-maggi.svg', 'veg', 1, 'medium', 7, 1, 0, null, 0, 1, 4.4],
      ['DISH_08', 'REST_06', 'Grilled Chicken Bowl', 'Peri-peri herb grilled chicken breast (200g) with brown rice, sautéed broccoli & tahini drizzle.', 'Protein Bowls', 'Protein Bowls', 249, 299, '/media/dishes/grilled-chicken-bowl.svg', 'non-veg', 1, 'mild', 42, 1, 0, null, 0, 0, 4.8],
      ['DISH_09', 'REST_08', 'Veg Burger', 'Crispy herb-potato & cheese patty with crunchy iceberg, jalapeño relish and chipotle sauce.', 'Burgers', 'Burgers', 99, 129, '/media/dishes/veg-burger.svg', 'veg', 1, 'mild', 10, 1, 0, null, 0, 1, 4.2],
      ['DISH_10', 'REST_07', 'Paneer Pizza', 'Hand-stretched crust topped with tandoori paneer, red paprika, onions & 100% mozzarella.', 'Pizza', 'Pizza', 189, 239, '/media/dishes/paneer-pizza.svg', 'veg', 1, 'medium', 19, 2, 1, pizzaCustomisation, 0, 1, 4.4],
      ['DISH_11', 'REST_07', 'Match Night Combo', '2 Medium Pizzas + 2 Garlic Breadsticks + 4 Cheesy Dips + 1.25L Cola. Built for hostel rooms.', 'Combos', 'Combos', 599, 749, '/media/dishes/match-night-combo.svg', 'veg', 1, 'mild', 48, 5, 0, null, 0, 1, 4.6],
      ['DISH_12', 'REST_10', 'Brownie', 'Warm gooey Belgian dark chocolate walnut brownie with molten fudge drizzle.', 'Desserts', 'Desserts', 89, 110, '/media/dishes/brownie.svg', 'veg', 1, 'mild', 4, 1, 0, null, 1, 1, 4.7],
      ['DISH_13', 'REST_02', 'Egg Fried Rice', 'High-flame wok-tossed jasmine rice with scrambled farm eggs, scallions & white pepper.', 'Rice', 'Indo-Chinese', 139, 169, '/media/dishes/egg-fried-rice.svg', 'egg', 1, 'mild', 16, 1, 0, null, 0, 1, 4.3],
      ['DISH_14', 'REST_09', 'Dal Rice Bowl', 'Ghee-tadka yellow dal fry over steamed jeera rice with kachumber salad & papad.', 'Rice Bowls', 'Rice Bowls', 115, 145, '/media/dishes/dal-rice-bowl.svg', 'veg', 1, 'mild', 13, 1, 0, null, 0, 0, 4.5],
      ['DISH_15', 'REST_10', 'Chocolate Waffle', 'Crisp golden Liege waffle drenched in Belgian milk & dark chocolate ganache.', 'Desserts', 'Desserts', 135, 169, '/media/dishes/chocolate-waffle.svg', 'veg', 1, 'mild', 6, 1, 0, null, 1, 1, 4.7],
      // Additional realistic student dishes
      ['DISH_16', 'REST_01', 'Double Egg Chicken Roll', 'Double omelette layered paratha stuffed with spicy smoky chicken chunks & onion rings.', 'Rolls', 'Rolls', 149, 189, '/media/dishes/chicken-tikka-roll.jpg', 'non-veg', 1, 'hot', 29, 1, 0, null, 0, 1, 4.5],
      ['DISH_17', 'REST_01', 'Egg Bhurji Roll', 'Street-style spiced scrambled egg roll in crispy paratha.', 'Rolls', 'Rolls', 99, 125, '/media/dishes/paneer-tikka-wrap.svg', 'egg', 1, 'medium', 15, 1, 0, null, 0, 1, 4.3],
      ['DISH_18', 'REST_03', 'Chicken Kurkure Momos', 'Crunchy panko-crusted fried chicken momos served with spicy schezwan dip.', 'Momos', 'Momos', 145, 179, '/media/dishes/steamed-momos.jpg', 'non-veg', 1, 'hot', 18, 1, 0, null, 0, 1, 4.6],
      ['DISH_19', 'REST_03', 'Paneer Steamed Momos', '8 delicate dumplings stuffed with crumbled cottage cheese, ginger & coriander.', 'Momos', 'Momos', 139, 169, '/media/dishes/steamed-momos.jpg', 'veg', 1, 'medium', 14, 1, 0, null, 0, 1, 4.5],
      ['DISH_20', 'REST_02', 'Chilli Paneer Dry', 'Crispy cottage cheese tossed in fiery chilli-garlic soy glaze with bell peppers.', 'Starters', 'Indo-Chinese', 149, 185, '/media/dishes/veg-hakka-noodles.jpg', 'veg', 1, 'hot', 17, 1, 0, null, 0, 1, 4.4],
      ['DISH_21', 'REST_04', 'Raita', 'Cool whisked curd with roasted cumin, boondi & fresh mint. Essential biryani companion.', 'Sides', 'Biryani', 29, 39, '/media/dishes/chicken-biryani.jpg', 'veg', 1, 'mild', 3, 1, 0, null, 0, 1, 4.4],
      ['DISH_22', 'REST_04', 'Gulab Jamun (2 pcs)', 'Warm khoya dumplings soaked in cardamom rose syrup.', 'Desserts', 'Desserts', 49, 65, '/media/dishes/brownie.svg', 'veg', 1, 'mild', 3, 1, 0, null, 1, 1, 4.6],
      ['DISH_23', 'REST_04', 'Veg Dum Biryani', 'Fragrant long-grain basmati biryani layered with paneer, beans & saffron.', 'Biryani', 'Biryani', 149, 189, '/media/dishes/chicken-biryani.jpg', 'veg', 1, 'medium', 12, 1, 0, null, 0, 1, 4.3],
      ['DISH_24', 'REST_04', 'Biryani Party Bucket (Serves 4)', 'Jumbo Chicken Dum Biryani bucket + 4 Raitas + 4 Gulab Jamuns.', 'Combos', 'Biryani', 649, 799, '/media/dishes/chicken-biryani.jpg', 'non-veg', 1, 'medium', 96, 4, 0, null, 0, 1, 4.6],
      ['DISH_25', 'REST_05', 'Cheese Garlic Maggi', 'Creamy molten cheddar Maggi with roasted garlic & chilli flakes.', 'Quick Bites', 'Snacks', 89, 110, '/media/dishes/masala-maggi.svg', 'veg', 1, 'mild', 9, 1, 0, null, 0, 1, 4.5],
      ['DISH_26', 'REST_05', 'Bun Maska & Adrak Chai', 'Toasted sweet bun slathered with white butter + hot ginger masala chai.', 'Quick Bites', 'Snacks', 59, 75, '/media/dishes/cold-coffee.svg', 'veg', 1, 'mild', 4, 1, 0, null, 0, 1, 4.6],
      ['DISH_27', 'REST_06', 'Paneer Quinoa Power Bowl', '180g tandoori paneer, quinoa, black beans, roasted veggies & mint yogurt dressing.', 'Protein Bowls', 'Protein Bowls', 219, 269, '/media/dishes/grilled-chicken-bowl.svg', 'veg', 1, 'mild', 34, 1, 0, null, 0, 0, 4.7],
      ['DISH_28', 'REST_06', 'Egg White & Chicken Wrap', 'High-protein whole wheat wrap with 32g protein, grilled chicken & egg whites.', 'Protein Bowls', 'Protein Bowls', 149, 189, '/media/dishes/chicken-tikka-roll.jpg', 'non-veg', 1, 'mild', 32, 1, 0, null, 0, 1, 4.6],
      ['DISH_29', 'REST_08', 'Crispy Chicken Burger', 'Buttermilk fried chicken fillet, cheddar slice, slaw & smoky BBQ mayo.', 'Burgers', 'Burgers', 139, 169, '/media/dishes/veg-burger.svg', 'non-veg', 1, 'medium', 21, 1, 0, null, 0, 1, 4.4],
      ['DISH_30', 'REST_08', 'Loaded Peri-Peri Fries', 'Crispy fries dusted with African peri-peri spice and liquid cheese drizzle.', 'Sides', 'Snacks', 89, 115, '/media/dishes/veg-burger.svg', 'veg', 1, 'hot', 4, 1, 0, null, 0, 1, 4.3],
      ['DISH_31', 'REST_09', 'Rajma Chawal Bowl', 'Slow-simmered Kashmiri rajma over steamed basmati rice with pickled onions.', 'Rice Bowls', 'Rice Bowls', 125, 155, '/media/dishes/dal-rice-bowl.svg', 'veg', 1, 'medium', 14, 1, 0, null, 0, 0, 4.6],
      ['DISH_32', 'REST_09', 'Butter Chicken Rice Bowl', 'Creamy tomato-fenugreek butter chicken served over fragrant jeera rice.', 'Rice Bowls', 'Rice Bowls', 149, 189, '/media/dishes/dal-rice-bowl.svg', 'non-veg', 1, 'mild', 24, 1, 0, null, 0, 1, 4.5],
      ['DISH_33', 'REST_11', 'Ghee Roast Masala Dosa', 'Crisp golden dosa roasted in pure ghee stuffed with spiced potato masala & sambar.', 'South Indian', 'South Indian', 95, 120, '/media/dishes/masala-dosa.svg', 'veg', 1, 'medium', 8, 1, 0, null, 0, 0, 4.6],
      ['DISH_34', 'REST_11', 'Idli Vada Combo', '2 fluffy steamed idlis + 1 crispy medu vada with coconut chutney & hot sambar.', 'South Indian', 'South Indian', 79, 99, '/media/dishes/masala-dosa.svg', 'veg', 1, 'mild', 7, 1, 0, null, 0, 0, 4.5],
      ['DISH_35', 'REST_07', 'Hostel Squad Pasta & Pizza Box', '2 Pasta Bowls + 1 Medium Margherita + Garlic Bread.', 'Combos', 'Combos', 449, 560, '/media/dishes/match-night-combo.svg', 'veg', 1, 'mild', 35, 4, 0, null, 0, 1, 4.4],
      ['DISH_36', 'REST_12', 'Dilli Samosa Chaat', 'Crushed crispy samosas topped with chole, dahi, tamarind & mint chutneys.', 'Chaat', 'Snacks', 75, 95, '/media/dishes/samosa-chaat.svg', 'veg', 1, 'medium', 6, 1, 0, null, 0, 0, 4.3],
    ];
    for (const d of dishes) insertDish.run(...d);

    // 5. Bites Media (connecting dishes to Reels cards, including multi-product tagged Biryani Night!)
    const insertBite = db.prepare(`
      INSERT INTO bites_media (
        bite_id, dish_id, restaurant_id, media_type, video_url, poster_url,
        duration_seconds, aspect_ratio, caption, source, content_owner, rights_status,
        active, is_dineout, tagged_dish_ids
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const bites = [
      ['BITE_01', 'DISH_02', 'REST_02', 'image', null, '/media/dishes/veg-hakka-noodles.jpg', 10, '9:16', 'High-flame wok-tossed Veg Hakka Noodles steaming straight out of the wok!', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_02', 'DISH_20'])],
      ['BITE_02', 'DISH_01', 'REST_01', 'image', null, '/media/dishes/chicken-tikka-roll.jpg', 9, '9:16', 'Smoky charcoal Chicken Tikka rolled hot in flaky laccha paratha with mint chutney.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_01', 'DISH_05'])],
      ['BITE_03', 'DISH_03', 'REST_03', 'image', null, '/media/dishes/steamed-momos.jpg', 8, '9:16', 'Piping hot bamboo-steamed momos dunked in fiery red chilli-garlic chutney.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_03', 'DISH_18'])],
      ['BITE_04', 'DISH_04', 'REST_04', 'image', null, '/media/dishes/chicken-biryani.jpg', 12, '9:16', 'Biryani Night at Campus — saffron Hyderabadi Chicken Biryani with cool Raita & Gulab Jamun.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_04', 'DISH_21', 'DISH_22'])],
      ['BITE_05', 'DISH_05', 'REST_01', 'image', null, '/media/dishes/paneer-tikka-wrap.svg', 9, '9:16', 'Charred Paneer Tikka Wrap sliced fresh — creamy, smoky & hostel-budget friendly.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_05'])],
      ['BITE_06', 'DISH_07', 'REST_05', 'image', null, '/media/dishes/masala-maggi.svg', 7, '9:16', '11:30 PM Hostel classic: Butter Masala Maggi with sweet corn & melted cheese.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_07', 'DISH_25', 'DISH_26'])],
      ['BITE_07', 'DISH_06', 'REST_10', 'image', null, '/media/dishes/cold-coffee.svg', 8, '9:16', 'Thick chilled Cold Coffee under ₹100 for late-night assignment sprints.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_06', 'DISH_12'])],
      ['BITE_08', 'DISH_08', 'REST_06', 'image', null, '/media/dishes/grilled-chicken-bowl.svg', 11, '9:16', '42g protein Grilled Chicken Power Bowl — post-gym fuel delivered fast.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_08', 'DISH_27'])],
      ['BITE_09', 'DISH_09', 'REST_08', 'image', null, '/media/dishes/veg-burger.svg', 8, '9:16', 'Crunchy double-cheese Veg Burger under ₹100 straight from Gate 2.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_09', 'DISH_30'])],
      ['BITE_10', 'DISH_10', 'REST_07', 'image', null, '/media/dishes/paneer-pizza.svg', 10, '9:16', 'Molten mozzarella pull on our Tandoori Paneer Pizza — pick your crust & size.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_10'])],
      ['BITE_11', 'DISH_11', 'REST_07', 'image', null, '/media/dishes/match-night-combo.svg', 12, '9:16', 'Match Night Combo for 5 — just ₹120 per friend before fees!', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_11', 'DISH_35'])],
      ['BITE_12', 'DISH_14', 'REST_09', 'image', null, '/media/dishes/dal-rice-bowl.svg', 9, '9:16', 'Comforting ghee-tadka Dal Rice Bowl when you miss ghar ka khana.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_14', 'DISH_31'])],
      ['BITE_13', 'DISH_15', 'REST_10', 'image', null, '/media/dishes/chocolate-waffle.svg', 9, '9:16', 'Crisp warm waffle drenched in double Belgian chocolate ganache.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_15', 'DISH_12'])],
      ['BITE_14', 'DISH_13', 'REST_02', 'image', null, '/media/dishes/egg-fried-rice.svg', 8, '9:16', 'Smoky Egg Fried Rice tossed over roaring flames in 3 minutes flat.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_13', 'DISH_02'])],
      ['BITE_15', 'DISH_33', 'REST_11', 'image', null, '/media/dishes/masala-dosa.svg', 9, '9:16', 'Paper-crisp Ghee Roast Masala Dosa crackling fresh off the tawa.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_33', 'DISH_34'])],
      ['BITE_16', 'DISH_28', 'REST_06', 'image', null, '/media/dishes/chicken-tikka-roll.jpg', 8, '9:16', '32g protein Egg White & Grilled Chicken Wrap under ₹150.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 0, JSON.stringify(['DISH_28', 'DISH_08'])],
      // Dineout secondary bites
      ['BITE_DINE_01', 'DISH_04', 'REST_04', 'image', null, '/media/dishes/chicken-biryani.jpg', 10, '9:16', 'Weekend Dineout at Nizam\'s Handi — copper handi ambience + free Gulab Jamun.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 1, JSON.stringify(['DISH_04'])],
      ['BITE_DINE_02', 'DISH_10', 'REST_07', 'image', null, '/media/dishes/paneer-pizza.svg', 10, '9:16', 'Match screening terrace tables at Campus Crust — 25% off student Dineout.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 1, JSON.stringify(['DISH_10', 'DISH_11'])],
      ['BITE_DINE_03', 'DISH_15', 'REST_10', 'image', null, '/media/dishes/chocolate-waffle.svg', 9, '9:16', 'Midnight Waffle Café Hangout — 2-for-1 waffles every Tuesday Dineout.', 'synthetic_seed_photo', 'Swiggy Bites Demo Studio', 'demo_authorised', 1, 1, JSON.stringify(['DISH_15', 'DISH_06'])],
    ];
    for (const b of bites) insertBite.run(...b);

    // 6. Historical Orders (160 orders over last 30 days to power real historical SQL analytics, campus trends & median ETAs)
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_id, customer_id, restaurant_id, campus_id, order_timestamp,
        subtotal, discount, tax, delivery_fee, total_amount, order_status, actual_delivery_duration, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);
    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_item_id, order_id, dish_id, quantity, unit_price, final_price)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const orderTemplates: Array<{ cust: string; rest: string; dish: string; price: number; eta: number; hour: number; qty?: number }> = [
      // Arjun & Profile A love rolls, momos, biryani, noodles late at night
      { cust: 'CUST_ARJUN', rest: 'REST_01', dish: 'DISH_01', price: 139, eta: 18, hour: 23 },
      { cust: 'CUST_ARJUN', rest: 'REST_01', dish: 'DISH_01', price: 139, eta: 19, hour: 23 },
      { cust: 'CUST_ARJUN', rest: 'REST_02', dish: 'DISH_02', price: 119, eta: 22, hour: 23 },
      { cust: 'CUST_ARJUN', rest: 'REST_03', dish: 'DISH_03', price: 129, eta: 21, hour: 22 },
      { cust: 'CUST_ARJUN', rest: 'REST_04', dish: 'DISH_04', price: 199, eta: 27, hour: 22 },
      { cust: 'CUST_ARJUN', rest: 'REST_01', dish: 'DISH_16', price: 149, eta: 17, hour: 0 },
      { cust: 'CUST_A', rest: 'REST_04', dish: 'DISH_04', price: 199, eta: 26, hour: 22 },
      { cust: 'CUST_A', rest: 'REST_04', dish: 'DISH_04', price: 199, eta: 28, hour: 23 },
      { cust: 'CUST_A', rest: 'REST_01', dish: 'DISH_01', price: 139, eta: 18, hour: 23 },
      { cust: 'CUST_A', rest: 'REST_01', dish: 'DISH_16', price: 149, eta: 18, hour: 22 },
      { cust: 'CUST_A', rest: 'REST_02', dish: 'DISH_13', price: 139, eta: 22, hour: 23 },
      // Profile B: Budget Veg
      { cust: 'CUST_B', rest: 'REST_05', dish: 'DISH_07', price: 69, eta: 14, hour: 21 },
      { cust: 'CUST_B', rest: 'REST_09', dish: 'DISH_14', price: 115, eta: 20, hour: 20 },
      { cust: 'CUST_B', rest: 'REST_09', dish: 'DISH_31', price: 125, eta: 21, hour: 20 },
      { cust: 'CUST_B', rest: 'REST_02', dish: 'DISH_02', price: 119, eta: 22, hour: 21 },
      { cust: 'CUST_B', rest: 'REST_11', dish: 'DISH_33', price: 95, eta: 17, hour: 19 },
      { cust: 'CUST_B', rest: 'REST_08', dish: 'DISH_09', price: 99, eta: 19, hour: 22 },
      // Profile C: High-protein
      { cust: 'CUST_C', rest: 'REST_06', dish: 'DISH_08', price: 249, eta: 24, hour: 19 },
      { cust: 'CUST_C', rest: 'REST_06', dish: 'DISH_08', price: 249, eta: 23, hour: 20 },
      { cust: 'CUST_C', rest: 'REST_06', dish: 'DISH_27', price: 219, eta: 24, hour: 19 },
      { cust: 'CUST_C', rest: 'REST_06', dish: 'DISH_28', price: 149, eta: 22, hour: 21 },
      { cust: 'CUST_C', rest: 'REST_01', dish: 'DISH_01', price: 139, eta: 18, hour: 20 },
      // Profile D: Group meals
      { cust: 'CUST_D', rest: 'REST_07', dish: 'DISH_11', price: 599, eta: 31, hour: 21 },
      { cust: 'CUST_D', rest: 'REST_04', dish: 'DISH_24', price: 649, eta: 33, hour: 21 },
      { cust: 'CUST_D', rest: 'REST_07', dish: 'DISH_35', price: 449, eta: 29, hour: 20 },
      { cust: 'CUST_D', rest: 'REST_07', dish: 'DISH_10', price: 189, eta: 27, hour: 22 },
      // Additional campus demand spread for realistic trends
      { cust: 'CUST_A', rest: 'REST_03', dish: 'DISH_03', price: 129, eta: 21, hour: 22 },
      { cust: 'CUST_B', rest: 'REST_03', dish: 'DISH_03', price: 129, eta: 20, hour: 21 },
      { cust: 'CUST_A', rest: 'REST_10', dish: 'DISH_15', price: 135, eta: 23, hour: 23 },
      { cust: 'CUST_B', rest: 'REST_10', dish: 'DISH_06', price: 95, eta: 18, hour: 23 },
      { cust: 'CUST_C', rest: 'REST_05', dish: 'DISH_25', price: 89, eta: 15, hour: 23 },
      { cust: 'CUST_D', rest: 'REST_10', dish: 'DISH_12', price: 89, eta: 20, hour: 22 },
    ];

    let ordIdx = 1;
    for (let round = 0; round < 5; round++) {
      for (const tpl of orderTemplates) {
        const orderId = `HIST_ORD_${String(ordIdx).padStart(4, '0')}`;
        const dayOffset = (ordIdx % 26) + 1;
        const date = new Date(Date.UTC(2026, 10, 15 + dayOffset, tpl.hour, (ordIdx * 7) % 60, 0));
        const qty = tpl.qty ?? 1;
        const subtotal = tpl.price * qty;
        const discount = subtotal >= 140 ? 20 : 0;
        const deliveryFee = 19;
        const tax = Math.round((subtotal - discount) * 0.05);
        const total = subtotal - discount + tax + deliveryFee;
        const jitter = (round % 3) - 1; // -1, 0, +1 min variance
        insertOrder.run(
          orderId,
          tpl.cust,
          tpl.rest,
          'CAMP01',
          date.toISOString(),
          subtotal,
          discount,
          tax,
          deliveryFee,
          total,
          'DELIVERED',
          Math.max(11, tpl.eta + jitter)
        );
        insertOrderItem.run(`HOI_${ordIdx}`, orderId, tpl.dish, qty, tpl.price, subtotal);
        ordIdx++;
      }
    }

    // 7. Derive delivery_estimates from historical orders (plus explicit restaurant estimates)
    const restEtaDefaults: Record<string, { eta: number; fee: number; dist: number; source: string }> = {
      REST_01: { eta: 18, fee: 19, dist: 1.2, source: 'HISTORICAL_MEDIAN' },
      REST_02: { eta: 22, fee: 19, dist: 1.6, source: 'HISTORICAL_MEDIAN' },
      REST_03: { eta: 21, fee: 19, dist: 1.4, source: 'HISTORICAL_MEDIAN' },
      REST_04: { eta: 27, fee: 25, dist: 2.1, source: 'HISTORICAL_MEDIAN' },
      REST_05: { eta: 14, fee: 15, dist: 0.6, source: 'HISTORICAL_MEDIAN' },
      REST_06: { eta: 24, fee: 25, dist: 2.4, source: 'HISTORICAL_MEDIAN' },
      REST_07: { eta: 29, fee: 25, dist: 1.9, source: 'HISTORICAL_MEDIAN' },
      REST_08: { eta: 19, fee: 19, dist: 1.3, source: 'HISTORICAL_MEDIAN' },
      REST_09: { eta: 20, fee: 19, dist: 1.5, source: 'HISTORICAL_MEDIAN' },
      REST_10: { eta: 21, fee: 19, dist: 1.7, source: 'HISTORICAL_MEDIAN' },
      REST_11: { eta: 17, fee: 15, dist: 1.1, source: 'HISTORICAL_MEDIAN' },
      REST_12: { eta: 16, fee: 15, dist: 1.0, source: 'SIMULATED_ETA' },
    };

    const insertEta = db.prepare(`
      INSERT INTO delivery_estimates (
        estimate_id, restaurant_id, campus_id, estimated_delivery_minutes,
        estimated_delivery_fee, distance_km, estimate_timestamp, source, sample_size, time_segment
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const [restId, info] of Object.entries(restEtaDefaults)) {
      const durations = db
        .prepare(
          `SELECT actual_delivery_duration FROM orders WHERE restaurant_id = ? AND campus_id = 'CAMP01' AND actual_delivery_duration IS NOT NULL ORDER BY actual_delivery_duration`
        )
        .all(restId) as { actual_delivery_duration: number }[];
      const medianEta =
        durations.length > 0
          ? durations[Math.floor(durations.length / 2)].actual_delivery_duration
          : info.eta;
      const targetCampus = restId === 'REST_12' ? 'CAMP02' : 'CAMP01';
      insertEta.run(
        `EST_${restId}_${targetCampus}`,
        restId,
        targetCampus,
        medianEta,
        info.fee,
        info.dist,
        new Date().toISOString(),
        durations.length > 0 ? 'HISTORICAL_MEDIAN' : info.source,
        durations.length,
        'ALL'
      );
    }

    // 8. Derive customer_preferences from historical orders
    db.exec(`
      INSERT INTO customer_preferences (customer_id, cuisine, preference_score, average_spend, preferred_order_time)
      SELECT
        o.customer_id,
        d.cuisine,
        ROUND(CAST(COUNT(*) AS REAL) / (
          SELECT COUNT(*) FROM orders o2 WHERE o2.customer_id = o.customer_id
        ), 3) AS preference_score,
        ROUND(AVG(o.total_amount), 0) AS average_spend,
        MAX(c.preferred_order_time) AS preferred_order_time
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      JOIN dishes d ON d.dish_id = oi.dish_id
      JOIN customers c ON c.customer_id = o.customer_id
      GROUP BY o.customer_id, d.cuisine
    `);

    // 9. Derive campus_trends from historical orders
    db.exec(`
      INSERT INTO campus_trends (campus_id, dish_id, restaurant_id, time_window, order_count, unique_customer_count, repeat_order_count, trend_score)
      SELECT
        o.campus_id,
        oi.dish_id,
        o.restaurant_id,
        'LAST_30D_HISTORICAL',
        SUM(oi.quantity) AS order_count,
        COUNT(DISTINCT o.customer_id) AS unique_customer_count,
        MAX(0, COUNT(*) - COUNT(DISTINCT o.customer_id)) AS repeat_order_count,
        ROUND(MIN(1.0, (SUM(oi.quantity) * 0.6 + COUNT(DISTINCT o.customer_id) * 1.5) / 25.0), 3) AS trend_score
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.order_id
      GROUP BY o.campus_id, oi.dish_id, o.restaurant_id
    `);

    // 10. Student Rewards (clearly labelled simulated rewards)
    const insertReward = db.prepare(`
      INSERT INTO student_rewards (
        reward_id, customer_id, restaurant_id, dish_id, discount_type,
        discount_value, eligibility, valid_from, valid_until, label
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const rewards = [
      ['REW_01', null, 'REST_01', null, 'FLAT', 20, 'Verified Student (Simulated)', '2026-01-01', '2027-12-31', 'Student Rewards: ₹20 OFF'],
      ['REW_02', null, 'REST_02', null, 'FLAT', 15, 'Verified Student (Simulated)', '2026-01-01', '2027-12-31', 'Student Rewards: ₹15 OFF'],
      ['REW_03', null, 'REST_03', null, 'FLAT', 20, 'Verified Student (Simulated)', '2026-01-01', '2027-12-31', 'Student Rewards: ₹20 OFF'],
      ['REW_04', null, 'REST_04', null, 'PERCENT', 10, 'Verified Student (Simulated)', '2026-01-01', '2027-12-31', 'Student Rewards: 10% OFF'],
      ['REW_05', null, 'REST_07', null, 'FLAT', 50, 'Match Night Student Combo (Simulated)', '2026-01-01', '2027-12-31', 'Student Rewards: ₹50 OFF'],
    ];
    for (const rw of rewards) insertReward.run(...rw);

    // 11. App State
    db.prepare(`INSERT INTO app_state (key, value) VALUES (?, ?)`).run('data_source_mode', 'DEMO_MODE');
    db.prepare(`INSERT INTO app_state (key, value) VALUES (?, ?)`).run('data_source_label', 'Synthetic Campus Seed Dataset (36 Dishes · 12 Restaurants · 160 Historical Orders)');
    db.prepare(`INSERT INTO app_state (key, value) VALUES (?, ?)`).run('simulated_hour', '23');
    db.prepare(`INSERT INTO app_state (key, value) VALUES (?, ?)`).run('simulated_occasion', 'Late Night');
  });

  insertAll();
  return { seeded: true };
}
