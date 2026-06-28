/*
 * Nutrition engine: goal maths, natural-language meal parsing, and daily totals.
 * Pure functions + a small parser that reads the FOODS database from foods.js.
 */

const Nutrition = (() => {
  // ---- Goal maths -----------------------------------------------------------

  const ACTIVITY = {
    sedentary: { factor: 1.2, label: 'Sedentary (desk job, little exercise)' },
    light: { factor: 1.375, label: 'Lightly active (1-3 workouts/week)' },
    moderate: { factor: 1.55, label: 'Moderately active (3-5 workouts/week)' },
    active: { factor: 1.725, label: 'Very active (6-7 workouts/week)' },
  };

  const GOAL = {
    lose: { label: 'Lose fat', calAdjust: -0.18, proteinPerKg: 1.8 },
    maintain: { label: 'Stay healthy / maintain', calAdjust: 0, proteinPerKg: 1.4 },
    gain: { label: 'Build muscle', calAdjust: 0.12, proteinPerKg: 1.9 },
  };

  // Mifflin-St Jeor BMR.
  function bmr({ sex, weightKg, heightCm, age }) {
    const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
    return Math.round(sex === 'male' ? base + 5 : base - 161);
  }

  // Returns daily calorie + macro targets from a profile.
  function targets(profile) {
    const activity = ACTIVITY[profile.activity] || ACTIVITY.sedentary;
    const goal = GOAL[profile.goal] || GOAL.maintain;
    const tdee = Math.round(bmr(profile) * activity.factor);
    const calories = Math.round(tdee * (1 + goal.calAdjust));
    const protein = Math.round(profile.weightKg * goal.proteinPerKg);
    // Fat ~25% of calories, the rest carbs.
    const fat = Math.round((calories * 0.25) / 9);
    const carbs = Math.round((calories - protein * 4 - fat * 9) / 4);
    return { calories, protein, carbs: Math.max(carbs, 0), fat, tdee };
  }

  // ---- Meal parsing ---------------------------------------------------------

  const WORD_NUMBERS = {
    a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, half: 0.5, couple: 2, 'a couple': 2, few: 3,
  };

  // Build a tag index sorted longest-first so multi-word tags win
  // ("masala dosa" before "dosa").
  function buildIndex() {
    const entries = [];
    FOODS.forEach((food) => {
      food.tags.forEach((tag) => entries.push({ tag, food }));
    });
    entries.sort((a, b) => b.tag.length - a.tag.length);
    return entries;
  }
  const TAG_INDEX = buildIndex();

  // Look for a quantity immediately before the match position.
  function quantityBefore(text, index) {
    const before = text.slice(0, index).trim();
    const numMatch = before.match(/(\d+(?:\.\d+)?)\s*$/);
    if (numMatch) return parseFloat(numMatch[1]);
    const wordMatch = before.match(/(\b\w+)\s*$/);
    if (wordMatch && WORD_NUMBERS[wordMatch[1].toLowerCase()] !== undefined) {
      return WORD_NUMBERS[wordMatch[1].toLowerCase()];
    }
    return 1;
  }

  // Parse a free-text meal description into a list of { food, qty } items.
  // Greedy: once a stretch of text is claimed by a tag, it can't be reused.
  function parseMeal(text) {
    const lower = ' ' + text.toLowerCase() + ' ';
    const claimed = new Array(lower.length).fill(false);
    const found = [];

    TAG_INDEX.forEach(({ tag, food }) => {
      // word-boundary-ish search for the tag
      let searchFrom = 0;
      while (true) {
        const idx = lower.indexOf(tag, searchFrom);
        if (idx === -1) break;
        const end = idx + tag.length;
        const boundedStart = idx === 0 || /\W/.test(lower[idx - 1]);
        const boundedEnd = end >= lower.length || /\W/.test(lower[end]);
        const free = !claimed.slice(idx, end).some(Boolean);
        if (boundedStart && boundedEnd && free) {
          for (let i = idx; i < end; i += 1) claimed[i] = true;
          found.push({ food, qty: quantityBefore(lower, idx), at: idx });
        }
        searchFrom = end;
      }
    });

    // de-dup same food: keep the first mention but sum quantities
    const merged = {};
    found
      .sort((a, b) => a.at - b.at)
      .forEach(({ food, qty }) => {
        if (merged[food.id]) merged[food.id].qty += qty;
        else merged[food.id] = { food, qty };
      });
    return Object.values(merged);
  }

  // ---- Totals ---------------------------------------------------------------

  function itemMacros({ food, qty }) {
    return {
      cal: food.cal * qty,
      p: food.p * qty,
      c: food.c * qty,
      f: food.f * qty,
    };
  }

  function sumItems(items) {
    return items.reduce(
      (acc, item) => {
        const m = itemMacros(item);
        acc.cal += m.cal;
        acc.p += m.p;
        acc.c += m.c;
        acc.f += m.f;
        return acc;
      },
      { cal: 0, p: 0, c: 0, f: 0 }
    );
  }

  function round(totals) {
    return {
      cal: Math.round(totals.cal),
      p: Math.round(totals.p),
      c: Math.round(totals.c),
      f: Math.round(totals.f),
    };
  }

  return {
    ACTIVITY, GOAL, bmr, targets,
    parseMeal, itemMacros, sumItems, round,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Nutrition;
}
