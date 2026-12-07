-- WebAccess PostgreSQL Database Schema (database: webaccess)
-- Automated Web Accessibility Assessment, Verification & Remediation System

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Scans: top-level crawl & assessment jobs
CREATE TABLE IF NOT EXISTS scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'crawling', 'testing', 'remediating', 'verifying', 'completed', 'failed')),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  score NUMERIC(5, 2) DEFAULT 0 CHECK (score >= 0 AND score <= 100),
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ
);

-- 2. Pages: individual crawled same-origin pages (up to 20 per scan)
CREATE TABLE IF NOT EXISTS pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
  page_url TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  crawled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Violations: WCAG 2.2 A/AA + keyboard/focus issues per page
CREATE TABLE IF NOT EXISTS violations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id UUID NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  rule_id VARCHAR(128) NOT NULL,
  wcag_criterion VARCHAR(64) NOT NULL,
  severity VARCHAR(32) NOT NULL
    CHECK (severity IN ('critical', 'serious', 'moderate', 'minor')),
  selector TEXT NOT NULL,
  html_snippet TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  affected_users TEXT NOT NULL DEFAULT '',
  blocked_function TEXT NOT NULL DEFAULT '',
  impact_level VARCHAR(32) NOT NULL DEFAULT 'MODERATE'
    CHECK (impact_level IN ('CRITICAL', 'HIGH', 'MODERATE', 'LOW'))
);

-- 4. Fixes: rule-based or LLM-generated patches + Playwright verification result
CREATE TABLE IF NOT EXISTS fixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  violation_id UUID NOT NULL REFERENCES violations(id) ON DELETE CASCADE,
  fix_type VARCHAR(16) NOT NULL CHECK (fix_type IN ('rule', 'llm', 'manual')),
  original_code TEXT NOT NULL,
  fixed_code TEXT NOT NULL,
  verification_result VARCHAR(32) NOT NULL DEFAULT 'PENDING'
    CHECK (verification_result IN ('PENDING', 'FIXED', 'NOT_FIXED', 'REGRESSION')),
  confidence NUMERIC(4, 3) NOT NULL DEFAULT 0.000 CHECK (confidence >= 0 AND confidence <= 1),
  status VARCHAR(32) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('auto_recommended', 'likely', 'needs_review', 'accepted', 'edited', 'rejected', 'pending'))
);

-- 5. Reviews: human-in-the-loop review decisions for uncertain fixes (< 0.5 confidence)
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fix_id UUID NOT NULL REFERENCES fixes(id) ON DELETE CASCADE,
  decision VARCHAR(16) NOT NULL CHECK (decision IN ('accept', 'edit', 'reject')),
  edited_code TEXT,
  note TEXT DEFAULT '',
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes on foreign keys and status columns
CREATE INDEX IF NOT EXISTS idx_pages_scan_id ON pages(scan_id);
CREATE INDEX IF NOT EXISTS idx_violations_page_id ON violations(page_id);
CREATE INDEX IF NOT EXISTS idx_violations_rule_id ON violations(rule_id);
CREATE INDEX IF NOT EXISTS idx_fixes_violation_id ON fixes(violation_id);
CREATE INDEX IF NOT EXISTS idx_fixes_confidence ON fixes(confidence);
CREATE INDEX IF NOT EXISTS idx_reviews_fix_id ON reviews(fix_id);
