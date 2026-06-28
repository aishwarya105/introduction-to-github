# Santulan — Balanced Indian Diet Coach

A self-contained web app that helps people eat a more **balanced Indian diet**,
with a focus on the protein gap most Indian meals have.

You tell it your goals and chat about what you ate ("2 idli with sambar",
"dal chawal for lunch") — it logs the meal, tracks your day against your targets,
and suggests protein-smart Indian foods (South & North) to balance things out.

## Why this exists

Indian diets are typically carb-heavy and protein-light. A common myth is that
a katori of dal is high in protein — it's really only ~5–6g, with a big carb
load. This app gently corrects that and steers you toward genuinely
protein-dense Indian options: **paneer, tofu, curd / Greek yogurt, soya chunks,
sprouts, chana/rajma, eggs, chicken, fish, milk, roasted chana.**

## Features

- **Goals & targets** — enter age, weight, height, activity and goal; the app
  computes calorie and protein targets (Mifflin–St Jeor BMR → TDEE, with a
  bodyweight-based protein target).
- **Conversational logging** — describe meals in plain English; a built-in
  Indian food database parses and logs them.
- **Daily tracker** — live protein / calorie / carb / fat progress bars and a
  food log you can edit.
- **Protein-smart coaching** — every reply suggests balanced Indian additions
  tailored to your diet preference (veg / egg / non-veg).
- **Two chat modes:**
  - **Offline smart chat** (default) — works free, fully in your browser, no API
    key, fully private.
  - **Claude AI chat** (optional) — paste your own Anthropic API key in Settings
    for richer, free-flowing conversation. The tracker still logs foods either way.

## Running it

It's a static site — just open `index.html`, or visit the GitHub Pages URL at
`/app/`. No build step, no server.

```
app/
├── index.html        # layout
├── styles.css        # styling
├── data/foods.js     # Indian food nutrition database
└── js/
    ├── nutrition.js  # goal maths + meal parsing + totals
    ├── chat.js       # offline coaching + optional Claude API
    └── app.js        # state, persistence, UI
```

## Privacy & notes

- Your goals, food log and (optional) API key are stored only in your browser's
  `localStorage`.
- In Claude mode, messages go directly from your browser to Anthropic using your
  key.
- Nutrition values are realistic estimates per common serving, not lab-precise,
  and this app is **not medical advice**.
