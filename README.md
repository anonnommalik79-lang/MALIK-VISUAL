# MALIK VISUAL v8 — Visual Creation OS

MALIK VISUAL v8 is the launch-grade prototype of an image-first AI creative platform. The interface is intentionally distinct from any single competitor: obsidian UI, cyan/indigo/violet motion accents, original local media, prompt-first creation, intelligent routing, Product Studio, Brand Studio, Edit Studio, Canvas workflows, discovery, projects and a living library.

## Start on Windows

No `npm install` is required.

```powershell
cd C:\path\to\malik-visual-v8
npm start
```

Open `http://localhost:3000`.

Or double-click `START_MALIK_VISUAL.bat`.

## First-run experience

- Registration is shown first on a fresh browser.
- `Continue as guest` enters the full local preview without creating an account.
- Local registration/login works with server-side `scrypt` password hashing and an HttpOnly session cookie.
- After registration, a two-step creative onboarding personalizes the workspace.
- Pricing is interactive in demo mode; it does **not** charge real money.

## Product areas

- Home / creative feed + command composer
- Image Studio + prompt assistant + references + model/style/ratio/quality controls
- Edit Studio + relight/inpaint/outpaint/remove background/upscale UI
- Canvas + movable nodes + prompt/reference/style/generate/edit/upscale/output flow
- Explore + Inspect + Remix
- Presets + recipe application
- Models + MALIK AUTO + comparison
- Projects
- Product Studio: one product -> 4-frame campaign pack
- Brand Studio: brand name, description, colors, tone, logo, visual board
- Community
- Library / favorites / collections
- MALIK Router status + routing modes
- Settings / privacy / default generation / data export
- Auth / account / plans / notifications

## Image APIs

Copy `.env.example` to `.env`, configure one or more providers, and restart. The server supports a 20-slot generation fallback router and a 10-slot edit router. The browser never receives provider API keys.

See `API_INTEGRATION.md`.

## Important launch note

The bundled account, billing, community counts and content are a local product prototype. Before public launch, connect production auth, database/storage, billing, moderation, analytics, real user content, and real provider quota telemetry.

## Design / copyright

MALIK VISUAL v8 uses its own branding, layout system, copy, generated/local demo media and UI composition. It does not ship source code, logos, media or trademarks copied from Higgsfield, Krea, Adobe, Ideogram or other commercial products. It uses common creative-software patterns such as prompt generation, references, canvas workflows, editing, presets and model selection.
