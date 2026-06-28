/*
 * App glue: state, persistence (localStorage), UI rendering, and the chat loop.
 */

(function () {
  'use strict';

  const STORE_KEY = 'santulan.state.v1';
  const todayKey = () => new Date().toISOString().slice(0, 10);

  // ---- state ---------------------------------------------------------------

  const defaultState = {
    profile: null,            // {sex, age, weightKg, heightCm, activity, goal, diet}
    targets: null,            // {calories, protein, carbs, fat, tdee}
    day: { date: todayKey(), items: [] },   // items: [{foodId, qty}]
    settings: { useAI: false, apiKey: '', model: 'claude-opus-4-8' },
    chat: [],                 // {role:'user'|'assistant', text}
  };

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      const merged = Object.assign(structuredClone(defaultState), parsed);
      // roll over to a fresh day if the stored day is stale
      if (!merged.day || merged.day.date !== todayKey()) {
        merged.day = { date: todayKey(), items: [] };
      }
      return merged;
    } catch (e) {
      return structuredClone(defaultState);
    }
  }

  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }

  // ---- derived -------------------------------------------------------------

  function dayItems() {
    return state.day.items
      .map(({ foodId, qty }) => {
        const food = FOODS.find((f) => f.id === foodId);
        return food ? { food, qty } : null;
      })
      .filter(Boolean);
  }

  function dayTotals() {
    return Nutrition.round(Nutrition.sumItems(dayItems()));
  }

  function dietPref() {
    return (state.profile && state.profile.diet) || 'nonveg';
  }

  // ---- element refs --------------------------------------------------------

  const $ = (sel) => document.querySelector(sel);
  const messagesEl = $('#messages');
  const goalForm = $('#goalForm');
  const targetsCard = $('#targetsCard');
  const targetsGrid = $('#targetsGrid');
  const progressEl = $('#progress');
  const foodLogEl = $('#foodLog');
  const modeBadge = $('#modeBadge');
  const modeHint = $('#modeHint');

  // ---- rendering -----------------------------------------------------------

  function renderTargets() {
    if (!state.targets) {
      targetsCard.hidden = true;
      return;
    }
    targetsCard.hidden = false;
    const t = state.targets;
    targetsGrid.innerHTML = [
      ['Calories', t.calories, 'kcal'],
      ['Protein', t.protein, 'g'],
      ['Carbs', t.carbs, 'g'],
      ['Fat', t.fat, 'g'],
    ]
      .map(
        ([label, val, unit]) =>
          `<div class="target ${label === 'Protein' ? 'highlight' : ''}">
             <span class="t-val">${val}<small>${unit}</small></span>
             <span class="t-label">${label}</span>
           </div>`
      )
      .join('');
  }

  function bar(label, value, target, unit, cls) {
    const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
    const over = target && value > target;
    return `
      <div class="bar-row">
        <div class="bar-top">
          <span>${label}</span>
          <span class="bar-num">${value}${target ? ' / ' + target : ''} ${unit}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill ${cls} ${over ? 'over' : ''}" style="width:${pct}%"></div>
        </div>
      </div>`;
  }

  function renderProgress() {
    const totals = dayTotals();
    const t = state.targets;
    if (!state.day.items.length) {
      progressEl.innerHTML =
        '<p class="muted">Nothing logged yet. Tell the coach what you ate →</p>';
    } else {
      progressEl.innerHTML =
        bar('Protein', totals.p, t && t.protein, 'g', 'p') +
        bar('Calories', totals.cal, t && t.calories, 'kcal', 'cal') +
        bar('Carbs', totals.c, t && t.carbs, 'g', 'c') +
        bar('Fat', totals.f, t && t.fat, 'g', 'f');
    }

    const items = dayItems();
    foodLogEl.innerHTML = items
      .map((item, i) => {
        const q = Number.isInteger(item.qty) ? item.qty : item.qty.toFixed(1);
        return `<li>
            <span class="log-name">${q}× ${item.food.name}</span>
            <span class="log-macros">${Math.round(item.food.p * item.qty)}g P · ${Math.round(item.food.cal * item.qty)} kcal</span>
            <button class="log-del" data-i="${i}" title="Remove">×</button>
          </li>`;
      })
      .join('');
  }

  function renderModeBadge() {
    const on = state.settings.useAI && state.settings.apiKey;
    modeBadge.textContent = on ? 'Claude AI chat' : 'Offline smart chat';
    modeBadge.classList.toggle('offline', !on);
    modeBadge.classList.toggle('ai', !!on);
    modeHint.textContent = on
      ? 'Powered by your Claude API key. The tracker still logs foods automatically.'
      : 'Works free, no API key. Add a Claude key in Settings for richer chat.';
  }

  function addMessage(role, text, opts = {}) {
    const wrap = document.createElement('div');
    wrap.className = `msg ${role}` + (opts.typing ? ' typing' : '');
    wrap.innerHTML = `<div class="bubble">${opts.typing ? '<span class="dots"><i></i><i></i><i></i></span>' : formatText(text)}</div>`;
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  // Minimal, safe markdown: escape, then **bold**, bullets, line breaks.
  function formatText(text) {
    const esc = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return esc
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/^[•\-]\s?(.*)$/gm, '<span class="li">• $1</span>')
      .replace(/\n/g, '<br/>');
  }

  function renderChatHistory() {
    messagesEl.innerHTML = '';
    if (!state.chat.length) {
      addMessage(
        'assistant',
        "Namaste! 🙏 I'm your Indian-diet coach. Tell me what you ate — like \"2 idli with sambar\" or \"dal chawal for lunch\" — and I'll log it and help you balance your protein.\n\nIndians often eat plenty of carbs but miss protein (yes, even dal isn't as high-protein as people think). Set your goals on the left and let's get your thali balanced!"
      );
      return;
    }
    state.chat.forEach((m) => addMessage(m.role, m.text));
  }

  function renderAll() {
    renderTargets();
    renderProgress();
    renderModeBadge();
  }

  // ---- goal form -----------------------------------------------------------

  function hydrateGoalForm() {
    if (!state.profile) return;
    Object.entries(state.profile).forEach(([k, v]) => {
      const el = goalForm.elements[k];
      if (el) el.value = v;
    });
  }

  goalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(goalForm);
    state.profile = {
      sex: fd.get('sex'),
      age: Number(fd.get('age')),
      weightKg: Number(fd.get('weightKg')),
      heightCm: Number(fd.get('heightCm')),
      activity: fd.get('activity'),
      goal: fd.get('goal'),
      diet: fd.get('diet'),
    };
    state.targets = Nutrition.targets(state.profile);
    save();
    renderAll();
    const t = state.targets;
    addMessage(
      'assistant',
      `Got it! Based on your details your daily targets are about **${t.calories} kcal** and **${t.protein}g protein**. ` +
        `That protein number is the one most people miss — I'll keep nudging you toward it. What have you eaten so far today?`
    );
    state.chat.push({
      role: 'assistant',
      text: `Targets set: ${t.calories} kcal, ${t.protein}g protein. What have you eaten today?`,
    });
    save();
  });

  // ---- food log interactions ----------------------------------------------

  foodLogEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.log-del');
    if (!btn) return;
    const i = Number(btn.dataset.i);
    state.day.items.splice(i, 1);
    save();
    renderProgress();
  });

  $('#resetDayBtn').addEventListener('click', () => {
    state.day = { date: todayKey(), items: [] };
    save();
    renderProgress();
  });

  // ---- chat loop -----------------------------------------------------------

  const chatForm = $('#chatForm');
  const chatInput = $('#chatInput');

  function logParsedItems(items) {
    items.forEach(({ food, qty }) => {
      const existing = state.day.items.find((it) => it.foodId === food.id);
      if (existing) existing.qty += qty;
      else state.day.items.push({ foodId: food.id, qty });
    });
  }

  async function handleUserMessage(text) {
    addMessage('user', text);
    state.chat.push({ role: 'user', text });

    // Always parse + log foods (works in both modes).
    const items = Nutrition.parseMeal(text);
    if (items.length) {
      logParsedItems(items);
      renderProgress();
      save();
    }

    const useAI = state.settings.useAI && state.settings.apiKey;
    const typingEl = addMessage('assistant', '', { typing: true });

    try {
      let reply;
      if (useAI) {
        // Send recent conversation to Claude; keep it short.
        const history = state.chat
          .slice(-12)
          .map((m) => ({ role: m.role, content: m.text }));
        reply = await ChatEngine.claudeReply({
          apiKey: state.settings.apiKey,
          model: state.settings.model,
          messages: history,
          profile: state.profile,
          targets: state.targets,
          dayTotals: dayTotals(),
        });
        // If foods were logged, append a compact tracker line so the user
        // still sees the bookkeeping the AI was told to skip.
        if (items.length) {
          const m = Nutrition.round(Nutrition.sumItems(items));
          reply += `\n\n_Logged: ${m.cal} kcal · ${m.p}g protein. Today: ${dayTotals().p}g${
            state.targets ? ' / ' + state.targets.protein + 'g' : ''
          } protein._`;
        }
      } else {
        reply = ChatEngine.offlineReply({
          items,
          dayTotals: dayTotals(),
          targets: state.targets,
          pref: dietPref(),
        });
      }
      typingEl.remove();
      addMessage('assistant', reply);
      state.chat.push({ role: 'assistant', text: reply });
      save();
    } catch (err) {
      typingEl.remove();
      const msg =
        `⚠️ ${err.message}\n\nFalling back to offline mode for this reply:` +
        '\n\n' +
        ChatEngine.offlineReply({
          items,
          dayTotals: dayTotals(),
          targets: state.targets,
          pref: dietPref(),
        });
      addMessage('assistant', msg);
      state.chat.push({ role: 'assistant', text: msg });
      save();
    }
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    handleUserMessage(text);
  });

  $('#quickChips').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    handleUserMessage(btn.textContent);
  });

  // ---- settings modal ------------------------------------------------------

  const modal = $('#settingsModal');
  $('#settingsBtn').addEventListener('click', () => {
    $('#aiToggle').checked = state.settings.useAI;
    $('#apiKey').value = state.settings.apiKey;
    $('#modelSelect').value = state.settings.model;
    toggleAiFields();
    modal.hidden = false;
  });
  $('#closeSettings').addEventListener('click', () => (modal.hidden = true));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.hidden = true;
  });
  $('#aiToggle').addEventListener('change', toggleAiFields);

  function toggleAiFields() {
    $('#aiFields').style.opacity = $('#aiToggle').checked ? '1' : '0.45';
    $('#aiFields').style.pointerEvents = $('#aiToggle').checked ? 'auto' : 'none';
  }

  $('#saveSettings').addEventListener('click', () => {
    state.settings.useAI = $('#aiToggle').checked;
    state.settings.apiKey = $('#apiKey').value.trim();
    state.settings.model = $('#modelSelect').value;
    save();
    renderModeBadge();
    modal.hidden = true;
  });

  // ---- init ----------------------------------------------------------------

  hydrateGoalForm();
  renderAll();
  renderChatHistory();
})();
