# BreatheWise · Urban Air Quality Assistant

BreatheWise helps Indian families and communities respond to severe urban smog and air pollution with transparent local air data, practical daily routine timing via the **Air Day Twin**, an interactive **2.5D Isometric Vector Diorama**, low-cost indoor air actions, and lower-emission travel choices.

## Project Structure (Separated Backend & Frontend)

```text
├── eslint.config.mjs     # Workspace-wide TypeScript & React Hooks lint configuration
├── vercel.json           # Vercel Services deployment config (/api/* -> backend, /* -> frontend)
├── backend/              # Standalone Express + TypeScript API server
│   ├── src/
│   │   ├── index.ts      # Route wiring (/api/health, /api/geocode, /api/reverse-geocode, /api/air-quality, /api/ai-plan)
│   │   ├── services/     # airQualityService.ts (CPCB + Open-Meteo bundle aggregator)
│   │   ├── adapters/     # cpcbAdapter.ts, openMeteoAdapter.ts, aiAdapter.ts
│   │   ├── data/         # Official CPCB sub-index breakpoints & preset cities
│   │   └── utils/        # rateLimiter.ts, ttlCache.ts, httpSecurity.ts, aiValidation.ts
│   └── tests/            # Backend adapter, HTTP security/rate-limit, and AI validation tests
└── frontend/             # Standalone Vite + React + TypeScript UI
    ├── public/           # Brand icons (icon.svg, forlightmode.svg, fordarkmode.svg)
    ├── src/
    │   ├── hooks/        # useAirQualitySession.ts, useHouseholdRoutine.ts
    │   ├── components/   # AirDayTwin, summary/*, plan/*, twin/*, diorama/*, IsometricCityDiorama, AtmosphericCityScene, AirQualitySummary, HouseholdSetup, DailyPlanSection, CommunitySection, LaymanPictorials, ReactBitsPrimitives, BorderGlow, ErrorBoundary
    │   ├── data/         # Official CPCB display categories, WRI India transport factors, vetted actions
    │   ├── rules/        # Deterministic rule-based recommendation engine
    │   ├── utils/        # twinCalculations.ts, laymanTranslator.ts, timeHelpers.ts
    │   ├── services/     # API client (supports Vite proxy or VITE_API_BASE_URL) & localStorage caching (profile, habits, saved cities)
    │   ├── i18n/         # Full English & Hindi translations
    │   └── styles/       # Modular tokens.css, base.css, diorama.css, sections.css, responsive.css, global.css, BorderGlow.css
    └── tests/            # Twin math, recommendation rules & UI integration tests
```

## Key Features

- **Transparent Dual Data Feed**: Pairs Official CPCB National AQI readings (`data.gov.in`) with hourly Open-Meteo modeled PM₂.₅ forecasts, without mixing or converting scales.
- **2.5D Isometric Vector Diorama & Air Day Twin**: Interactive **Usual Day** vs. **Suggested Shift** comparison with Today/Tomorrow horizon toggle, Day/Night celestial sky transitions, 24-hour smog bar timeline, and activity time nudging.
- **Layman-First Daily Action Plan**: Plain-English & Hindi cards across **Move timing**, **Protect indoors**, and **Travel cleaner**, including interactive **"Done today" habit checkboxes** persisted per calendar day.
- **Pin Your Cities & Print Fridge Sheet**: Save up to 4 recent Indian cities for one-click reload, share family summaries on WhatsApp, or print/save a clean `@media print` fridge sheet PDF.
- **Security & Privacy Built-In**: Device-only `localStorage` defaults, opt-in AI personalization with schema + banned-claim guards, per-IP API rate limiting (`90 req/min` global, `10 req/min` on `/api/ai-plan`), strict coordinate/text input bounds, and defensive HTTP/CSP headers.

## Quick Setup

```bash
npm install
cp backend/.env.example backend/.env   # optional — works out of the box with Open-Meteo & rule engine
npm run dev                            # starts backend (:3001) + frontend (:5173)
```

Run either side independently:

```bash
npm run dev:backend     # only Express API server on :3001
npm run dev:frontend    # only Vite React dev server on :5173
```

Production build & run:

```bash
npm run build           # compiles backend/dist and frontend/dist
npm start               # runs backend/dist/index.js (also serves frontend/dist with immutable /assets caching)
```

Lint, typecheck & automated tests across both workspaces:

```bash
npm run lint
npm run typecheck
npm test
```

## Environment Variables

All secrets stay strictly inside `backend/` (see [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example)).

| Variable | Location | Required | Purpose |
| --- | --- | --- | --- |
| `DATA_GOV_IN_API_KEY` | `backend/.env` | Optional | Official CPCB real-time station AQI key from [data.gov.in](https://data.gov.in/) (`resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`). |
| `GEMINI_API_KEY` | `backend/.env` | Optional | Server-side Gemini key for opt-in structured explanation personalization. |
| `GEMINI_MODEL` | `backend/.env` | Optional | Defaults to `gemini-2.5-flash`. |
| `OPENAI_API_KEY` | `backend/.env` | Optional | Alternative OpenAI-compatible key if `GEMINI_API_KEY` is omitted. |
| `OPENAI_BASE_URL` | `backend/.env` | Optional | Defaults to `https://api.openai.com/v1`. |
| `OPENAI_MODEL` | `backend/.env` | Optional | Defaults to `gpt-4o-mini`. |
| `CORS_ORIGIN` | `backend/.env` | Optional | Set explicitly to your production domain (e.g. `https://breath-wise.vercel.app`) when hosting; defaults to `*` for local development. |
| `PORT` | `backend/.env` | Optional | Backend Express port (default `3001`). |
| `VITE_API_BASE_URL` | `frontend/.env` | Optional | Explicit backend URL if frontend is deployed separately without Vite proxy. |

## Deploying on Vercel

`vercel.json` is preconfigured for Vercel Services (`services.frontend` builds the Vite SPA and `services.backend` serves `backend/src/index.ts` under `/api/*`):

1. Configure server environment secrets in Vercel Project Settings (`DATA_GOV_IN_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, and set `CORS_ORIGIN` to your deployed production URL).
2. Deploy with Vercel CLI (`vercel --prod`) or connect the GitHub repository in the Vercel dashboard.

## Data Sources & Key Differences

1. **Official CPCB National AQI (`backend/src/adapters/cpcbAdapter.ts`)**
   - Uses India's Central Pollution Control Board station feed when `DATA_GOV_IN_API_KEY` is set.
   - Enforces official CPCB minimum criteria: at least **3 pollutants** including `PM2.5` or `PM10`, validated units (`CO` normalized to `mg/m³`), and freshness `<= 6 hours`.
   - Uses official CPCB categories (`Good`, `Satisfactory`, `Moderately Polluted`, `Poor`, `Very Poor`, `Severe`) and CPCB health statements verbatim.
2. **Open-Meteo Air Quality API (`backend/src/adapters/openMeteoAdapter.ts`)**
   - Active default when CPCB API credentials are unavailable.
   - Provides hourly **modeled** surface concentrations (`pm2_5`, `pm10`, `nitrogen_dioxide`, `ozone`, `carbon_monoxide`, `sulphur_dioxide` in `µg/m³`).
   - **Never** converted into European/US AQI or misrepresented as official India CPCB AQI.

## Key Assumptions & Guardrails

- **Air Day Twin (`frontend/src/utils/twinCalculations.ts`)**:
  - Identifies a relatively lower 2-hour daytime window (`06:00–22:00`) **only** when `>= 12` valid hours exist, data is fresh, and the peak-to-lower spread is meaningful (`>= 12 µg/m³` and `>= 15%`). Otherwise the schedule comparison pauses with an explicit reason.
  - Schedule overlap measures routine timing against ambient forecasts — **not** personal inhaled dose or guaranteed health outcomes.
  - Transport emission factors cite **WRI India / India GHG Program** (`Car ~145 gCO₂/pkm`, `Two-wheeler ~40 gCO₂/pkm`, `Bus/Metro avg ~20 gCO₂e/pkm`, `Walk/Cycle 0`).
- **Privacy & AI Boundaries (`backend/src/utils/aiValidation.ts`)**:
  - Household profiles stay in browser `localStorage` by default. Nothing is sent to an AI provider unless the user explicitly checks the consent box.
  - Structured AI output is schema-validated against vetted action IDs and banned medical/AQI-invention patterns; failures fall back cleanly to the deterministic rule engine (`frontend/src/rules/recommendationEngine.ts`).

## Updating Recommendation Rules

1. Add or edit vetted actions in `frontend/src/data/vettedActions.ts` (and mirror any new ID into `VETTED_ACTION_IDS` in `backend/src/types/air.ts`).
2. Update deterministic prioritization logic in `frontend/src/rules/recommendationEngine.ts`.
3. Add or update checks in `frontend/tests/recommendations.test.ts`.
