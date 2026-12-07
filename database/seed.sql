-- WebAccess Seed Data (PostgreSQL)
-- Inserts a baseline sample scan for local verification and Phase 1 testing.

INSERT INTO scans (id, url, status, progress, score, started_at, finished_at)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'https://example.org',
  'completed',
  100,
  84.50,
  NOW() - INTERVAL '5 minutes',
  NOW() - INTERVAL '4 minutes'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO pages (id, scan_id, page_url, title)
VALUES (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'https://example.org/',
  'Example Domain'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO violations (
  id, page_id, rule_id, wcag_criterion, severity, selector, html_snippet,
  explanation, affected_users, blocked_function, impact_level
)
VALUES (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'color-contrast',
  '1.4.3',
  'serious',
  'a.more-info',
  '<a class="more-info" style="color: #8b949e; background: #ffffff">More information...</a>',
  'Foreground color #8b949e on #ffffff has a contrast ratio of 2.94:1, below the WCAG 2.2 AA threshold of 4.5:1.',
  'Users with low vision or color vision deficiency',
  'Reading primary reference link',
  'HIGH'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO fixes (
  id, violation_id, fix_type, original_code, fixed_code,
  verification_result, confidence, status
)
VALUES (
  '44444444-4444-4444-8444-444444444444',
  '33333333-3333-4333-8333-333333333333',
  'rule',
  '<a class="more-info" style="color: #8b949e; background: #ffffff">More information...</a>',
  '<a class="more-info" style="color: #59636e; background: #ffffff">More information...</a>',
  'FIXED',
  0.940,
  'auto_recommended'
)
ON CONFLICT (id) DO NOTHING;
