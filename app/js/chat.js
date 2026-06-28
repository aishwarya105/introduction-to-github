/*
 * Chat engine.
 *
 * Two modes:
 *   1. Offline "smart chat" — parses meals with Nutrition.parseMeal and replies
 *      with deterministic, Indian-diet-aware coaching. Always runs: even in AI
 *      mode it does the food logging so the tracker is never wrong.
 *   2. Claude API mode — when the user supplies an API key, the same context is
 *      sent to Claude for a richer, free-flowing reply. The offline logger still
 *      updates the day's totals in the background.
 */

const ChatEngine = (() => {
  // ---- helpers --------------------------------------------------------------

  function foodById(id) {
    return FOODS.find((f) => f.id === id);
  }

  function dietAllows(food, pref) {
    if (pref === 'nonveg') return true;          // eats everything
    if (pref === 'egg') return food.diet !== 'nonveg';
    return food.diet === 'veg';                  // strict veg
  }

  // Pick a few protein suggestions the user actually eats, skipping any food
  // already logged today.
  function proteinIdeas(pref, loggedIds, n = 3) {
    const order = [];
    if (pref === 'nonveg') order.push(...PROTEIN_SUGGESTIONS.nonveg);
    if (pref === 'nonveg' || pref === 'egg') order.push(...PROTEIN_SUGGESTIONS.egg);
    order.push(...PROTEIN_SUGGESTIONS.veg);
    const ideas = [];
    order.forEach((id) => {
      if (ideas.length >= n) return;
      if (loggedIds.includes(id)) return;
      const food = foodById(id);
      if (food && dietAllows(food, pref)) ideas.push(food);
    });
    return ideas;
  }

  function fmtItems(items) {
    return items
      .map(({ food, qty }) => {
        const q = Number.isInteger(qty) ? qty : qty.toFixed(1);
        return `${q}× ${food.name} (${food.p * qty}g protein)`;
      })
      .join(', ');
  }

  // ---- offline reply --------------------------------------------------------

  // Build a coaching reply from parsed items + the day's running state.
  function offlineReply({ items, dayTotals, targets, pref }) {
    if (!items.length) {
      return smallTalk(dayTotals, targets, pref);
    }

    const mealMacros = Nutrition.round(Nutrition.sumItems(items));
    const loggedIds = items.map((i) => i.food.id);
    const lines = [];

    lines.push(`Logged: ${fmtItems(items)}.`);
    lines.push(
      `That's about **${mealMacros.cal} kcal**, **${mealMacros.p}g protein**, ${mealMacros.c}g carbs, ${mealMacros.f}g fat.`
    );

    // The classic dal callout.
    const dal = items.find((i) => i.food.id === 'dal');
    if (dal) {
      lines.push(
        "Heads up on the dal — a katori is only ~6g protein with a big carb load. " +
          "It feels protein-rich but it isn't on its own. Add curd, paneer, soya or an egg alongside it."
      );
    }

    // How protein-dense was this meal?
    const proteinPer100 = mealMacros.cal ? (mealMacros.p / mealMacros.cal) * 100 : 0;
    const hasStar = items.some((i) => i.food.proteinStar);
    if (!hasStar && proteinPer100 < 4) {
      lines.push(
        "This meal leans carb-heavy. To balance it out, here are protein adds that fit Indian food:"
      );
    } else if (hasStar) {
      lines.push('Nice — that meal has a genuine protein source in it. To round it out you could add:');
    } else {
      lines.push('Decent. A small protein top-up would make it more balanced:');
    }

    proteinIdeas(pref, loggedIds, 3).forEach((food) => {
      lines.push(`• **${food.name}** (${food.p}g protein / ${food.serving}) — ${food.note}`);
    });

    // Running protein status for the day.
    if (targets) {
      const left = targets.protein - dayTotals.p;
      if (left > 0) {
        lines.push(
          `So far today: **${dayTotals.p}g / ${targets.protein}g protein**. ` +
            `Still ${left}g to go — that's roughly ${proteinHowMany(left, pref)}.`
        );
      } else {
        lines.push(`You've hit your protein target for today (${dayTotals.p}g / ${targets.protein}g). Well done!`);
      }
    }

    return lines.join('\n');
  }

  // Translate "grams left" into a tangible Indian-food amount.
  function proteinHowMany(grams, pref) {
    if (pref === 'nonveg' || pref === 'egg') {
      const eggs = Math.ceil(grams / 6);
      const chicken = Math.round((grams / 31) * 100);
      return `${eggs} boiled eggs, or ~${chicken}g of grilled chicken`;
    }
    const paneer = Math.round((grams / 18) * 100);
    return `~${paneer}g paneer, or split it across curd, a scoop of soya and a glass of milk`;
  }

  // Reply when no food was detected — answer goal/status style questions.
  function smallTalk(dayTotals, targets, pref) {
    if (!targets) {
      return "Tell me what you ate today (e.g. \"2 idli with sambar and a filter coffee\") and I'll log it and suggest how to balance your protein. Set your goals on the left to track against a target.";
    }
    const left = Math.max(targets.protein - dayTotals.p, 0);
    const calLeft = Math.max(targets.calories - dayTotals.cal, 0);
    const ideas = proteinIdeas(pref, [], 3)
      .map((f) => `${f.name} (${f.p}g)`)
      .join(', ');
    return (
      `Right now you're at **${dayTotals.cal} kcal** and **${dayTotals.p}g protein** today ` +
      `(targets: ${targets.calories} kcal, ${targets.protein}g protein).\n` +
      `You've got ~${calLeft} kcal and ${left}g protein left. ` +
      (left > 0
        ? `Easy ways to get there: ${ideas}.`
        : `Protein goal already met — keep it up!`) +
      `\n\nJust describe your next meal and I'll keep tracking.`
    );
  }

  // ---- Claude API mode ------------------------------------------------------

  function systemPrompt(profile, targets) {
    const goalLabel = profile ? (Nutrition.GOAL[profile.goal] || {}).label : 'general health';
    return [
      'You are a warm, practical Indian nutrition coach inside a diet-tracking app.',
      'You specialise in everyday Indian food — both South Indian (idli, dosa, sambar, rice) and North Indian (roti, dal, sabzi, paneer).',
      '',
      'Core teaching point you gently reinforce: Indians eat plenty of carbs but under-eat protein, and many wrongly believe a katori of dal is high in protein (it is only ~5-6g with lots of carbs). Steer people toward protein-dense Indian foods: paneer, tofu, curd/Greek yogurt, soya chunks, sprouts, chana/rajma, eggs, chicken, fish, milk, roasted chana.',
      '',
      'Style: concise, encouraging, specific. Suggest real swaps and additions that fit Indian meals and the user\'s diet preference. Use simple numbers (grams of protein per serving). Never shame. 2-5 short sentences or a tight bullet list.',
      '',
      profile
        ? `User profile: goal = ${goalLabel}; diet = ${profile.diet}; daily targets ≈ ${targets.calories} kcal and ${targets.protein} g protein.`
        : 'The user has not set goals yet — encourage them to, but still help.',
      'The app separately logs foods and tracks totals, so focus on coaching and suggestions rather than exact bookkeeping.',
    ].join('\n');
  }

  async function claudeReply({ apiKey, model, messages, profile, targets, dayTotals }) {
    const sys =
      systemPrompt(profile, targets) +
      `\n\nLive context — today so far: ${dayTotals.cal} kcal, ${dayTotals.p}g protein, ` +
      `${dayTotals.c}g carbs, ${dayTotals.f}g fat.`;

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: model || 'claude-opus-4-8',
        max_tokens: 600,
        system: sys,
        messages,
      }),
    });

    if (!res.ok) {
      let detail = '';
      try {
        const err = await res.json();
        detail = err.error && err.error.message ? err.error.message : '';
      } catch (e) { /* ignore */ }
      throw new Error(`Claude API error ${res.status}${detail ? ': ' + detail : ''}`);
    }
    const data = await res.json();
    const text = (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();
    return text || "(no reply)";
  }

  return { offlineReply, claudeReply, dietAllows, proteinIdeas };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChatEngine;
}
