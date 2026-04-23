# VeloFeed

> A professional food-redistribution web application connecting surplus food donors with recipients through intelligent proximity-based matching and last-mile volunteer logistics.

---

## Features

| Module | Features |
|---|---|
| **Donor Portal** | Food listing form, browser Geolocation, freshness timestamp, quality digital sign-off, live preview card |
| **Recipient Dashboard** | Proximity-sorted feed (Haversine), 15-second polling, radius/category/status filters, donation claim modal |
| **Logistics Module** | Volunteer roster & registration, delivery pipeline (4-stage), animated SVG route visualisation |
| **Impact Dashboard** | Chart.js line/doughnut/bar charts, animated KPI counters, impact milestones |
| **About / Info** | Architecture SVG diagram, Haversine code block, workflow visualisation, tech stack, credits |

---

## Quick Start (Static — No Backend Required)

```bash
# Clone and open directly in browser
git clone https://github.com/your-username/velofeed.git
cd velofeed
# Open index.html in your browser
# OR use a local server:
npx serve .
```

> The frontend works fully standalone using in-memory mock data — no backend required for GitHub Pages deployment.

---

## Flask Backend (Optional)

```bash
cd server
pip install -r requirements.txt
python app.py
# API available at http://localhost:5000/api/
```

### REST Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET`   | `/api/donations` | List donations (proximity-sorted). Params: `lat`, `lon`, `radius` |
| `POST`  | `/api/donations` | Create donation |
| `PATCH` | `/api/donations/:id/claim` | Claim a donation |
| `GET`   | `/api/volunteers` | List volunteers |
| `POST`  | `/api/volunteers` | Register volunteer |
| `GET`   | `/api/deliveries` | List deliveries |
| `PATCH` | `/api/deliveries/:id/status` | Advance delivery status |
| `GET`   | `/api/metrics` | Aggregate impact metrics |

---

## Project Structure

```
VeloFeed/
├── index.html            ← SPA entry point
├── css/
│   ├── base.css          ← Design tokens (Slate/Emerald), reset, typography
│   ├── animations.css    ← Keyframes, SVG animations, micro-interactions
│   ├── components.css    ← Buttons, cards, badges, forms, modals, toasts
│   └── layout.css        ← App shell, sidebar, grids, responsive breakpoints
├── js/
│   ├── app.js            ← SPA router, theme toggle, toast system
│   ├── api.js            ← State manager, Haversine algorithm, mock data
│   ├── donor.js          ← Donor portal
│   ├── recipient.js      ← Recipient dashboard
│   ├── logistics.js      ← Logistics module
│   ├── impact.js         ← Impact dashboard (Chart.js)
│   └── info.js           ← About & architecture page
└── server/
    ├── app.py            ← Flask application
    ├── proximity.py      ← Haversine ranking algorithm (Python)
    ├── state.py          ← In-memory data store & seed data
    └── requirements.txt
```

---

## Design System

- **Palette**: Deep Slate (`#0b1120`, `#111827`, `#1e2d3d`) + Emerald accent (`#10b981`)
- **Typography**: Inter (Google Fonts) — weights 300–800
- **Border radius**: 10px throughout
- **Dark mode default** with smooth CSS variable transitions
- **No emojis** — all status states use animated inline SVGs
- **Responsive**: Mobile (375px) → Tablet → Desktop (1440px)

---

## Licence

MIT — © 2026 VeloFeed Initiative
