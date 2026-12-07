# WebAccess

**WebAccess** is an AI-Enhanced Automated Web Accessibility Assessment, Verification, and Remediation System for WCAG 2.2 Level A and AA compliance.

Instead of only listing violations, WebAccess crawls same-origin pages with Playwright, runs `axe-core` along with keyboard and focus checks, explains each violation in context, generates rule-based or LLM-assisted source patches, applies each fix to an isolated copy of the page, re-runs `axe-core` with the exact same rules, and classifies every fix as `FIXED`, `NOT_FIXED`, or `REGRESSION`. Only `FIXED` remediations are recommended, while uncertain fixes are routed to a calibrated human review queue.

---

## Architecture Overview

- **Frontend (`client/`)**: React + Vite, React Router, Axios, Recharts, React Three Fiber (`three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), GSAP ScrollTrigger, Framer Motion / Motion, plus full WCAG 2.2 accessible fallbacks (`SkipLink`, `MotionToggle`, `TextAlternative`, keyboard navigation).
- **Backend (`server/`)**: Node.js + Express REST API, Playwright crawler & sandbox verifier, `axe-core` runner, rule-based and model-independent AI remediation engine, confidence scorer, human review queue, and Playwright PDF report generator.
- **Database (`database/` & Firestore `webaccess`)**: PostgreSQL schema (`database/schema.sql` and `database/seed.sql`) for `scans`, `pages`, `violations`, `fixes`, and `reviews`, paired with Firebase Firestore (`webaccess` database) and local persistence fallback.
- **Evaluation (`evaluation/`)**: Planted-violation HTML test suite (`evaluation/test-pages/`), ablation runner (`runAblation.js`), calibration (`calibration.js`), and metrics (`metrics.js`, `agreementStudy.js`).

---

## Setup Instructions

### 1. Environment Variables

Copy `.env.example` to `.env` and fill in your values (never commit `.env`):

```bash
cp .env.example .env
```

Key variables:
- `PORT`: Server port (default `3000`)
- `PGHOST`, `PGPORT`, `PGDATABASE=webaccess`, `PGUSER`, `PGPASSWORD`: PostgreSQL connection parameters
- `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` (or `GEMINI_API_KEY`): Server-side AI credentials
- `CONFIDENCE_AUTO_THRESHOLD=0.75` and `CONFIDENCE_REVIEW_THRESHOLD=0.50`

### 2. Database Setup (PostgreSQL `webaccess`)

```bash
createdb webaccess
psql -d webaccess -f database/schema.sql
psql -d webaccess -f database/seed.sql
```

### 3. Install Dependencies

```bash
npm install
npx playwright install chromium
```

### 4. Run Client and Server

Run the full-stack server (Express API + Vite frontend on port `3000`):

```bash
npm run dev
```

Or run backend and frontend separately:

```bash
npm run server
npm run client
```

### 5. Run Tests & Verification

```bash
npm test
npm run lint
npm run build
```

### 6. Run Evaluation (Ablation, Calibration & Agreement Study)

```bash
node evaluation/runAblation.js
node evaluation/calibration.js
node evaluation/agreementStudy.js
```

Empirical outputs are saved to `evaluation/results/`:
- **Unverified Baseline vs. WebAccess Verified Pipeline** (across the 5 planted-violation pages): unverified baseline yielded `61.54%` precision (`38.46%` false-recommendation rate, `3` `NOT_FIXED` and `2` `REGRESSION` patches), whereas WebAccess verification achieved `100%` precision (`0%` regressions).
- **Confidence Calibration**: Brier score `0.0472`, `100%` accuracy above the `0.75` auto-recommend threshold.
- **Expert Agreement**: Cohen's $\kappa$ improved from `0.3684` (unverified baseline) to `1.0000` (WebAccess verified + calibrated pipeline).

