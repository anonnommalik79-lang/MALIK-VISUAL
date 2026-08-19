# MALIK VISUAL v8 PRO — Reference-Match Interface Pass

Version: 8.1.0
Dedicated port: 3810

## What changed

The old sparse v8 page composition was replaced with a dense application shell modeled on the approved reference image's layout language:

- Narrow left navigation rail with grouped MAIN / TOOLS / SYSTEM actions
- Dense sticky topbar with search, utility actions, credits and upgrade
- Six-card media feature strip at the top of Home
- Welcome + MALIK AUTO routing modes
- Large prompt composer with Enhance / Surprise / Negative Prompt / Model / Ratio / Generate
- Ten quick-action cards
- Eight recent creation cards
- Three lower dashboard panels: Trending, Popular Presets, Top Models
- Persistent right rail: Today stats, router health, active projects, community spotlight
- Upgrade banner

## Dense pages rebuilt

- Home
- Image Studio
- Edit Studio
- Canvas
- Explore
- Presets
- Models
- Projects
- Product Studio
- Brand Studio
- Community
- Library
- API Router Status
- Settings
- Billing & Plans

All pages use the same compact card density, borders, type scale, blue-violet accents and content-first spacing. No page intentionally ends with a large empty black canvas.

## Functional interactions

- App routing for all sections
- Guest onboarding / demo session
- Prompt Enhance
- Surprise Prompt
- MALIK AUTO / Quality / Fast / Free routing choice
- Home generation calling `/api/generate-image`
- Image Studio generation calling `/api/generate-image`
- Campaign regeneration UI
- Image inspector modal
- Remix routing
- Follow / Following state
- Settings toggle behavior
- API status refresh
- New-project modal
- Local history / credits persistence

## Existing backend retained

The existing server-side provider router, generation route, prompt enhance route, edit route and demo fallback architecture remain intact.

## Verification

`node --check public/v8.js` — PASS
`node --check server.mjs` — PASS
`npm test` — PASS

Smoke test output:

`PASS: v8 PRO server + enhance + image router + edit router + live generation + frontend`

## Start

Run:

`npm start`

Open:

`http://localhost:3810`

Or double-click `START_V8_PRO.bat`.
