# WebAccess REST API Reference

Base URL: `/api`

## Health & System
- `GET /api/health`: Returns service health, active Phase number, PostgreSQL/local store connectivity mode, confidence thresholds (`0.75` / `0.50`), and server-side LLM configuration status.

## Scans
- `POST /api/scans` (`{ url, maxPages? }`): Validates public target URL (SSRF-checked) and enqueues an asynchronous accessibility scan. Returns `{ id, url, status, progress, score, started_at }`.
- `GET /api/scans`: Lists recent scans.
- `GET /api/scans/:id`: Returns scan status, progress percentage, aggregate score, crawled pages, summary stats, and user-impact breakdown.
- `GET /api/scans/:id/violations`: Returns violations grouped/enriched with generated fixes and verification outcomes.
- `GET /api/scans/:id/graph`: Returns WCAG 2.2 criterion violation counts for the 3D Explorer.
- `GET /api/pages/:pageId`: Returns page metadata and enriched violations for a single crawled page.

## Fixes
- `GET /api/fixes/:id`: Returns fix details, unified diff / selector patch, verification result (`FIXED | NOT_FIXED | REGRESSION`), confidence score & factors, and review history.
- `POST /api/fixes/:id/verify`: Re-runs isolated Playwright verification against the stored page snapshot for a fix.

## Human Review Queue
- `GET /api/reviews/queue`: Lists pending fixes with confidence below `0.50` or `needs_review` status, plus recent decision history and summary counts.
- `POST /api/reviews/:fixId` (`{ decision, editedCode?, note? }`): Records an `accept`, `edit`, or `reject` decision. When `decision === "edit"`, automatically patches the diff and re-verifies in Playwright.

## Reports
- `GET /api/reports/:scanId/pdf` (`?inline=1` optional): Renders and streams a downloadable A4 PDF accessibility audit report via Playwright `page.pdf()`.
