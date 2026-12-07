# WebAccess System Architecture

## Core Pipeline

1. **Same-Origin Crawler (`server/src/services/crawler/`)**:
   - Crawls up to 20 pages of the target origin using Playwright Chromium.
   - Respects `robots.txt`, enforces per-page timeouts and rate limits, guards against SSRF (blocks private/loopback hosts), and skips `mailto:`, `tel:`, and binary file links.
2. **Assessment Engine (`server/src/services/testing/`)**:
   - Injects `axe-core` configured with WCAG 2.2 Level A & AA tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).
   - Runs automated `Tab` traversal (`keyboardTest.js`) and computed focus-ring checks (`focusTest.js`) to detect unreachable controls, keyboard traps, and missing visible focus indicators.
3. **Context & Impact Mapping (`server/src/services/context/`)**:
   - Extracts surrounding DOM snippet, nearest heading, parent text, page title, form/checkout context, and image metadata.
   - Maps each rule to affected disability groups, blocked user journey functions, and impact severity (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`).
4. **Hybrid Remediation Engine (`server/src/services/fixes/` & `ai/`)**:
   - Deterministic rule fixers handle `color-contrast`, `label`, `select-name`, `button-name`, `html-has-lang`, `html-lang-valid`, and `document-title`.
   - Model-independent `llmClient.js` (`ask({ system, user, image })` via `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` / `GEMINI_API_KEY`) handles semantic issues (`image-alt`, `link-name`) with quality checks (`qualityCheck.js`) and single retry before human-review fallback.
   - Keyboard and focus barriers provide guidance-only remediation (no unsafe auto-patching).
5. **Isolated Verification Loop (`server/src/services/verification/`)**:
   - Never mutates the live site.
   - Clones the page HTML snapshot into a fresh isolated Playwright context with outbound network blocked, applies each candidate patch (`applyFix.js`), re-runs `axe-core` with identical rules, and classifies every fix as `FIXED`, `NOT_FIXED`, or `REGRESSION`.
   - Only `FIXED` fixes are recommended.
6. **Confidence Scoring & Human Review (`server/src/services/scoring/`)**:
   - Calibrated thresholds (`0.75` auto-recommend, `0.50` human-review boundary in `server/src/config/thresholds.js`) route uncertain patches to the Human Review Queue, where human edits automatically trigger fresh Playwright re-verification.
7. **Interactive 3D & 2D Dashboards (`client/src/`)**:
   - React Three Fiber 3D WCAG globe landing scene with GSAP ScrollTrigger chapters, live 3D WCAG 2.2 Explorer (`WcagGraph3D`), accessible table fallback (`TextAlternative.jsx`), `MotionToggle`, and `SkipLink`.
8. **Playwright PDF Reports (`server/src/services/reports/`)**:
   - Converts sanitized HTML/CSS templates into A4 PDF reports via Playwright `page.pdf()` (`javaScriptEnabled: false`), highlighting only verified `FIXED` remediations separately from human-review items.
9. **Empirical Evaluation Suite (`evaluation/`)**:
   - Measures unverified AI/rule baseline vs. WebAccess verified remediation across 5 planted-violation fixtures (`evaluation/test-pages/`), plus calibration (ECE/Brier) and human-expert agreement (Cohen's kappa).
