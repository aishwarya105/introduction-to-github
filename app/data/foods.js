/*
 * Indian food nutrition database.
 *
 * Each entry is one common Indian serving ("1 katori", "2 idli", "1 plate").
 * Macros are realistic approximations per that serving:
 *   cal  = calories (kcal)
 *   p    = protein (g)
 *   c    = carbs (g)
 *   f    = fat (g)
 *
 * region:  'south' | 'north' | 'common'
 * diet:    'veg' | 'egg' | 'nonveg'
 * tags:    used by the chat parser to match what the user typed (lowercase)
 * proteinStar: true => a genuinely protein-rich choice worth suggesting
 * note:    short coaching note shown in suggestions
 *
 * The lentil myth is encoded directly in the data: cooked dal lands around
 * 4-6g protein per katori with a big carb load, while paneer/curd/eggs/soya
 * deliver far more protein per serving. The app uses proteinStar + the
 * protein-per-100kcal ratio to steer people toward the better choices.
 */

const FOODS = [
  // ---------------------------------------------------------------- South: breakfast
  { id: 'idli', name: 'Idli', serving: '2 pieces', region: 'south', diet: 'veg',
    cal: 116, p: 4, c: 24, f: 0.4, tags: ['idli', 'idly'], proteinStar: false,
    note: 'Light and low-fat, but mostly carbs. Pair with sambar + a boiled egg or extra dal for protein.' },
  { id: 'dosa', name: 'Plain Dosa', serving: '1 dosa', region: 'south', diet: 'veg',
    cal: 168, p: 4, c: 29, f: 4, tags: ['dosa', 'dosai'], proteinStar: false,
    note: 'Carb-forward. A paneer or egg dosa roughly triples the protein.' },
  { id: 'masala_dosa', name: 'Masala Dosa', serving: '1 dosa', region: 'south', diet: 'veg',
    cal: 250, p: 5, c: 40, f: 8, tags: ['masala dosa'], proteinStar: false,
    note: 'Potato filling adds carbs, not protein. Add curd or a side of sprouts.' },
  { id: 'uttapam', name: 'Uttapam', serving: '1 piece', region: 'south', diet: 'veg',
    cal: 180, p: 5, c: 30, f: 5, tags: ['uttapam', 'uthappam'], proteinStar: false,
    note: 'A bit more protein than dosa thanks to the lentil batter and toppings.' },
  { id: 'medu_vada', name: 'Medu Vada', serving: '2 pieces', region: 'south', diet: 'veg',
    cal: 200, p: 6, c: 24, f: 9, tags: ['vada', 'medu vada', 'vadai'], proteinStar: false,
    note: 'Urad dal gives modest protein, but it is deep-fried — keep it occasional.' },
  { id: 'upma', name: 'Upma', serving: '1 katori', region: 'south', diet: 'veg',
    cal: 250, p: 6, c: 36, f: 9, tags: ['upma', 'uppma'], proteinStar: false,
    note: 'Stir in peanuts, roasted chana dal or a boiled egg to lift protein.' },
  { id: 'pongal', name: 'Ven Pongal', serving: '1 katori', region: 'south', diet: 'veg',
    cal: 280, p: 7, c: 40, f: 10, tags: ['pongal'], proteinStar: false,
    note: 'Moong dal helps, but it is still carb-heavy and ghee-rich.' },
  { id: 'rava_idli', name: 'Rava Idli', serving: '2 pieces', region: 'south', diet: 'veg',
    cal: 150, p: 4, c: 26, f: 3, tags: ['rava idli'], proteinStar: false,
    note: 'Semolina-based, low protein. Treat it like a carb.' },

  // ---------------------------------------------------------------- South: accompaniments
  { id: 'sambar', name: 'Sambar', serving: '1 katori', region: 'south', diet: 'veg',
    cal: 110, p: 5, c: 16, f: 3, tags: ['sambar', 'sambhar'], proteinStar: false,
    note: 'Has some toor dal protein plus veggies — a good add-on, not a protein source on its own.' },
  { id: 'coconut_chutney', name: 'Coconut Chutney', serving: '2 tbsp', region: 'south', diet: 'veg',
    cal: 90, p: 1, c: 4, f: 8, tags: ['chutney', 'coconut chutney'], proteinStar: false,
    note: 'Mostly fat. Fine in small amounts.' },
  { id: 'rasam', name: 'Rasam', serving: '1 katori', region: 'south', diet: 'veg',
    cal: 60, p: 2, c: 9, f: 2, tags: ['rasam'], proteinStar: false,
    note: 'Light and digestive; very little protein.' },

  // ---------------------------------------------------------------- North: breakfast
  { id: 'poha', name: 'Poha', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 250, p: 5, c: 40, f: 8, tags: ['poha', 'pohe'], proteinStar: false,
    note: 'Flattened rice = carbs. Load it with peanuts and add a glass of milk.' },
  { id: 'aloo_paratha', name: 'Aloo Paratha', serving: '1 paratha', region: 'north', diet: 'veg',
    cal: 290, p: 6, c: 36, f: 13, tags: ['aloo paratha', 'alu paratha'], proteinStar: false,
    note: 'Potato + wheat = double carbs. Eat with thick curd, not pickle, for protein.' },
  { id: 'paneer_paratha', name: 'Paneer Paratha', serving: '1 paratha', region: 'north', diet: 'veg',
    cal: 320, p: 13, c: 34, f: 15, tags: ['paneer paratha'], proteinStar: true,
    note: 'Now we are talking — paneer makes this a real protein breakfast.' },
  { id: 'plain_paratha', name: 'Plain Paratha', serving: '1 paratha', region: 'north', diet: 'veg',
    cal: 200, p: 4, c: 28, f: 8, tags: ['paratha', 'parantha'], proteinStar: false,
    note: 'A bread. Build the protein from the side dish.' },
  { id: 'besan_chilla', name: 'Besan Chilla', serving: '2 chillas', region: 'north', diet: 'veg',
    cal: 200, p: 10, c: 20, f: 8, tags: ['chilla', 'cheela', 'besan chilla'], proteinStar: true,
    note: 'Gram-flour pancakes — one of the best vegetarian protein breakfasts.' },
  { id: 'chole_bhature', name: 'Chole Bhature', serving: '1 plate', region: 'north', diet: 'veg',
    cal: 450, p: 12, c: 60, f: 18, tags: ['chole bhature', 'chana bhatura'], proteinStar: false,
    note: 'Chickpeas help, but the fried bhature push fat and carbs high.' },

  // ---------------------------------------------------------------- Breads & rice
  { id: 'roti', name: 'Roti / Chapati', serving: '1 roti', region: 'common', diet: 'veg',
    cal: 120, p: 3, c: 18, f: 3, tags: ['roti', 'chapati', 'chapathi', 'phulka'], proteinStar: false,
    note: 'Wheat bread — protein comes from what you put with it.' },
  { id: 'naan', name: 'Naan', serving: '1 naan', region: 'north', diet: 'veg',
    cal: 260, p: 7, c: 45, f: 5, tags: ['naan'], proteinStar: false,
    note: 'Refined-flour bread; heavier than roti.' },
  { id: 'rice', name: 'Steamed Rice', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 200, p: 4, c: 44, f: 0.5, tags: ['rice', 'chawal', 'steamed rice', 'white rice'], proteinStar: false,
    note: 'Pure carbs. Balance the plate with dal + curd + a protein curry.' },
  { id: 'jeera_rice', name: 'Jeera Rice', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 240, p: 4, c: 42, f: 6, tags: ['jeera rice', 'cumin rice'], proteinStar: false,
    note: 'Same carb story as plain rice, with a little more fat.' },
  { id: 'curd_rice', name: 'Curd Rice', serving: '1 katori', region: 'south', diet: 'veg',
    cal: 220, p: 6, c: 34, f: 6, tags: ['curd rice', 'thayir sadam'], proteinStar: false,
    note: 'The curd adds a little protein and is gut-friendly.' },
  { id: 'veg_biryani', name: 'Veg Biryani', serving: '1 plate', region: 'common', diet: 'veg',
    cal: 400, p: 9, c: 60, f: 14, tags: ['veg biryani', 'vegetable biryani'], proteinStar: false,
    note: 'Mostly rice. Add raita and a paneer or soya side.' },
  { id: 'chicken_biryani', name: 'Chicken Biryani', serving: '1 plate', region: 'common', diet: 'nonveg',
    cal: 500, p: 25, c: 58, f: 18, tags: ['chicken biryani'], proteinStar: true,
    note: 'Decent protein from the chicken — ask for extra pieces, less rice.' },

  // ---------------------------------------------------------------- Dals & legumes (the "myth" zone)
  { id: 'dal', name: 'Dal (toor/moong)', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 150, p: 6, c: 22, f: 3, tags: ['dal', 'daal', 'dhal', 'lentil', 'lentils', 'toor dal', 'moong dal', 'tadka'], proteinStar: false,
    note: 'The big myth: a katori of dal is only ~6g protein and lots of carbs. Good food, but not enough protein on its own — double the portion or add curd/paneer/egg.' },
  { id: 'rajma', name: 'Rajma', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 210, p: 9, c: 32, f: 4, tags: ['rajma', 'kidney beans'], proteinStar: true,
    note: 'Better protein than dal. With rice, eat extra rajma and less rice.' },
  { id: 'chana_masala', name: 'Chana Masala', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 220, p: 10, c: 30, f: 6, tags: ['chana', 'chole', 'chickpea', 'chickpeas', 'chana masala'], proteinStar: true,
    note: 'Chickpeas are one of the better veg protein sources — keep portions generous.' },
  { id: 'sprouts', name: 'Moong Sprouts', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 100, p: 7, c: 16, f: 0.5, tags: ['sprouts', 'moong sprouts', 'sprout salad'], proteinStar: true,
    note: 'High protein, low calorie — a great snack or breakfast add-on.' },

  // ---------------------------------------------------------------- Sabzis / curries (veg)
  { id: 'palak_paneer', name: 'Palak Paneer', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 280, p: 14, c: 12, f: 20, tags: ['palak paneer', 'saag paneer'], proteinStar: true,
    note: 'Paneer + spinach: protein and iron. Watch the cream/oil.' },
  { id: 'paneer_butter_masala', name: 'Paneer Butter Masala', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 350, p: 15, c: 14, f: 26, tags: ['paneer butter masala', 'paneer makhani', 'shahi paneer'], proteinStar: true,
    note: 'Good protein but rich — go easy on the gravy, keep the paneer.' },
  { id: 'paneer_tikka', name: 'Paneer Tikka', serving: '100 g', region: 'north', diet: 'veg',
    cal: 270, p: 20, c: 6, f: 18, tags: ['paneer tikka', 'tandoori paneer'], proteinStar: true,
    note: 'Grilled, not fried — excellent high-protein vegetarian option.' },
  { id: 'mixed_veg', name: 'Mixed Veg Sabzi', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 150, p: 4, c: 14, f: 9, tags: ['mixed veg', 'sabzi', 'subzi', 'vegetable curry'], proteinStar: false,
    note: 'Vitamins and fibre, little protein — pair with dal or paneer.' },
  { id: 'bhindi', name: 'Bhindi Masala', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 160, p: 3, c: 12, f: 11, tags: ['bhindi', 'okra', 'lady finger'], proteinStar: false,
    note: 'A vegetable side — not a protein source.' },
  { id: 'aloo_gobi', name: 'Aloo Gobi', serving: '1 katori', region: 'north', diet: 'veg',
    cal: 180, p: 4, c: 20, f: 10, tags: ['aloo gobi', 'alu gobi'], proteinStar: false,
    note: 'Potato-based, carb-leaning. Add a protein on the side.' },

  // ---------------------------------------------------------------- Dedicated protein sources
  { id: 'paneer', name: 'Paneer (raw)', serving: '100 g', region: 'common', diet: 'veg',
    cal: 265, p: 18, c: 6, f: 20, tags: ['paneer', 'cottage cheese'], proteinStar: true,
    note: '~18g protein per 100g — the vegetarian workhorse.' },
  { id: 'tofu', name: 'Tofu', serving: '100 g', region: 'common', diet: 'veg',
    cal: 145, p: 15, c: 3, f: 9, tags: ['tofu', 'soya paneer'], proteinStar: true,
    note: 'Leaner than paneer, similar protein. Great for weight goals.' },
  { id: 'curd', name: 'Curd / Dahi', serving: '1 katori (150g)', region: 'common', diet: 'veg',
    cal: 90, p: 5, c: 7, f: 5, tags: ['curd', 'dahi', 'yogurt', 'yoghurt'], proteinStar: true,
    note: 'Easy protein + probiotics. Add to almost any Indian meal.' },
  { id: 'greek_yogurt', name: 'Greek Yogurt / Hung Curd', serving: '1 katori', region: 'common', diet: 'veg',
    cal: 130, p: 17, c: 6, f: 4, tags: ['greek yogurt', 'hung curd'], proteinStar: true,
    note: '~17g protein — one of the easiest high-protein swaps for plain curd.' },
  { id: 'milk', name: 'Milk', serving: '1 glass (250ml)', region: 'common', diet: 'veg',
    cal: 150, p: 8, c: 12, f: 8, tags: ['milk', 'doodh'], proteinStar: true,
    note: '8g protein per glass — an effortless top-up morning or night.' },
  { id: 'egg_boiled', name: 'Boiled Egg', serving: '1 egg', region: 'common', diet: 'egg',
    cal: 78, p: 6, c: 0.6, f: 5, tags: ['egg', 'boiled egg', 'anda', 'eggs'], proteinStar: true,
    note: '6g of complete protein for 78 calories — hard to beat.' },
  { id: 'egg_omelette', name: 'Omelette (2 eggs)', serving: '2 eggs', region: 'common', diet: 'egg',
    cal: 200, p: 13, c: 2, f: 15, tags: ['omelette', 'omelet', 'egg bhurji', 'bhurji'], proteinStar: true,
    note: 'Solid protein breakfast; use less oil to keep fat in check.' },
  { id: 'chicken_curry', name: 'Chicken Curry', serving: '1 katori', region: 'common', diet: 'nonveg',
    cal: 250, p: 22, c: 6, f: 15, tags: ['chicken curry', 'chicken masala', 'chicken gravy', 'chicken'], proteinStar: true,
    note: '22g protein per katori — a strong centerpiece.' },
  { id: 'tandoori_chicken', name: 'Tandoori Chicken', serving: '2 pieces', region: 'north', diet: 'nonveg',
    cal: 280, p: 30, c: 4, f: 16, tags: ['tandoori chicken', 'chicken tikka', 'grilled chicken'], proteinStar: true,
    note: 'Grilled, lean and very high protein — a top pick.' },
  { id: 'chicken_breast', name: 'Grilled Chicken Breast', serving: '100 g', region: 'common', diet: 'nonveg',
    cal: 165, p: 31, c: 0, f: 4, tags: ['chicken breast', 'grilled chicken breast'], proteinStar: true,
    note: '31g protein, very little fat — the leanest protein here.' },
  { id: 'fish_curry', name: 'Fish Curry', serving: '1 katori', region: 'south', diet: 'nonveg',
    cal: 220, p: 20, c: 6, f: 12, tags: ['fish curry', 'fish', 'meen'], proteinStar: true,
    note: 'High protein plus omega-3 fats — excellent, especially South Indian style.' },
  { id: 'soya_chunks', name: 'Soya Chunks', serving: '50 g dry', region: 'common', diet: 'veg',
    cal: 172, p: 26, c: 16, f: 0.5, tags: ['soya', 'soya chunks', 'soy chunks', 'meal maker', 'nutrela'], proteinStar: true,
    note: '~26g protein per 50g dry — the cheapest high-protein vegetarian food in India.' },

  // ---------------------------------------------------------------- Snacks, nuts, drinks
  { id: 'peanuts', name: 'Roasted Peanuts', serving: 'handful (30g)', region: 'common', diet: 'veg',
    cal: 170, p: 7, c: 5, f: 14, tags: ['peanut', 'peanuts', 'moongphali', 'groundnut'], proteinStar: true,
    note: 'Protein + healthy fat snack; mind the portion, it is calorie-dense.' },
  { id: 'roasted_chana', name: 'Roasted Chana', serving: '30 g', region: 'common', diet: 'veg',
    cal: 120, p: 7, c: 18, f: 2, tags: ['roasted chana', 'bhuna chana', 'chana dry'], proteinStar: true,
    note: 'Crunchy, high-protein, low-fat snack — keep a jar at your desk.' },
  { id: 'almonds', name: 'Almonds', serving: '10 nuts', region: 'common', diet: 'veg',
    cal: 70, p: 2.5, c: 2.5, f: 6, tags: ['almond', 'almonds', 'badam'], proteinStar: false,
    note: 'Good fats and a little protein; a handful is plenty.' },
  { id: 'whey', name: 'Whey Protein Scoop', serving: '1 scoop (30g)', region: 'common', diet: 'veg',
    cal: 120, p: 24, c: 3, f: 1.5, tags: ['whey', 'protein shake', 'protein powder'], proteinStar: true,
    note: '24g protein in seconds — useful if you struggle to hit your target from food.' },
  { id: 'samosa', name: 'Samosa', serving: '1 piece', region: 'north', diet: 'veg',
    cal: 260, p: 4, c: 30, f: 13, tags: ['samosa'], proteinStar: false,
    note: 'A treat — fried carbs with almost no protein.' },
  { id: 'gulab_jamun', name: 'Gulab Jamun', serving: '2 pieces', region: 'common', diet: 'veg',
    cal: 300, p: 4, c: 50, f: 10, tags: ['gulab jamun', 'jamun', 'sweet', 'mithai'], proteinStar: false,
    note: 'Dessert — enjoy occasionally and account for the sugar.' },
  { id: 'masala_chai', name: 'Masala Chai', serving: '1 cup', region: 'common', diet: 'veg',
    cal: 100, p: 3, c: 12, f: 4, tags: ['chai', 'tea', 'masala chai'], proteinStar: false,
    note: 'The milk gives a little protein; the sugar adds up over many cups.' },
  { id: 'filter_coffee', name: 'Filter Coffee', serving: '1 cup', region: 'south', diet: 'veg',
    cal: 90, p: 3, c: 10, f: 4, tags: ['coffee', 'filter coffee', 'kaapi'], proteinStar: false,
    note: 'Milky and mildly sweet; small protein from the milk.' },
  { id: 'lassi', name: 'Sweet Lassi', serving: '1 glass', region: 'north', diet: 'veg',
    cal: 220, p: 6, c: 30, f: 8, tags: ['lassi', 'sweet lassi'], proteinStar: false,
    note: 'Curd-based protein, but the sugar makes it calorie-heavy. A salted/plain lassi is leaner.' },
  { id: 'buttermilk', name: 'Buttermilk / Chaas', serving: '1 glass', region: 'common', diet: 'veg',
    cal: 60, p: 3, c: 5, f: 3, tags: ['buttermilk', 'chaas', 'chhaas', 'majjige'], proteinStar: false,
    note: 'Light, cooling, a little protein — great with a heavy meal.' },
];

// The protein sources we proactively recommend, grouped by diet preference.
// Ordered roughly best-first within each group.
const PROTEIN_SUGGESTIONS = {
  veg: ['soya_chunks', 'paneer', 'tofu', 'greek_yogurt', 'paneer_tikka', 'sprouts', 'chana_masala', 'rajma', 'curd', 'milk', 'roasted_chana', 'besan_chilla', 'whey'],
  egg: ['egg_boiled', 'egg_omelette'],
  nonveg: ['chicken_breast', 'tandoori_chicken', 'chicken_curry', 'fish_curry'],
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FOODS, PROTEIN_SUGGESTIONS };
}
