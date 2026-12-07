import fs from 'fs';
import path from 'path';
import http from 'http';
import { createApp } from '../src/app.js';
import {
  scorePreVerificationConfidence,
  scoreFixConfidence,
} from '../src/services/scoring/confidenceScorer.js';
import {
  mapRuleImpact,
  prioritizeViolations,
  summarizeImpact,
} from '../src/services/context/impactMapper.js';
import { ScanModel } from '../src/models/scan.model.js';
import { PageModel } from '../src/models/page.model.js';
import { ViolationModel } from '../src/models/violation.model.js';
import { FixModel } from '../src/models/fix.model.js';
import { ReviewModel } from '../src/models/review.model.js';
import { savePageSnapshot } from '../src/utils/snapshotStore.js';
import { THRESHOLDS } from '../src/config/thresholds.js';

function requestJson(baseUrl, method, routePath, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(routePath, baseUrl);
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, data: raw });
          }
        });
      },
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('WebAccess Phase 6 Confidence Scoring, Impact Mapping & Human Review Queue', () => {
  test('confidenceScorer calibrates rule, LLM, manual, and failed verification fixes', () => {
    const ruleScored = scoreFixConfidence({
      fix: { fix_type: 'rule', patch: { action: 'setAttribute' } },
      context: { nearestHeading: 'Header', pageTitle: 'Home' },
      verification: { verification_result: 'FIXED' },
    });
    expect(ruleScored.confidence).toBeGreaterThanOrEqual(THRESHOLDS.AUTO_RECOMMEND);
    expect(ruleScored.status).toBe('auto_recommended');
    expect(ruleScored.recommended).toBe(true);

    const llmVisionScored = scoreFixConfidence({
      fix: { fix_type: 'llm', patch: { action: 'setAttribute', value: 'Waterproof trail running shoes on alpine rock' } },
      generatedFix: { qualityCheckPassed: true, regenerated: false, hasVisionContext: true },
      context: { nearestHeading: 'Featured Gear', surroundingText: 'Shop outdoor boots', pageTitle: 'Store' },
      verification: { verification_result: 'FIXED' },
    });
    expect(llmVisionScored.confidence).toBeGreaterThanOrEqual(THRESHOLDS.AUTO_RECOMMEND);
    expect(llmVisionScored.status).toBe('auto_recommended');

    const llmLikelyScored = scoreFixConfidence({
      fix: { fix_type: 'llm', patch: { action: 'setAttribute', value: 'Trail shoes' } },
      generatedFix: { qualityCheckPassed: true, regenerated: true, hasVisionContext: false },
      context: {},
      verification: { verification_result: 'FIXED' },
    });
    expect(llmLikelyScored.confidence).toBeGreaterThanOrEqual(THRESHOLDS.HUMAN_REVIEW_MIN);
    expect(llmLikelyScored.confidence).toBeLessThan(THRESHOLDS.AUTO_RECOMMEND);
    expect(llmLikelyScored.status).toBe('likely');

    const regressionScored = scoreFixConfidence({
      fix: { fix_type: 'llm', patch: { action: 'setAttribute' } },
      generatedFix: { qualityCheckPassed: true },
      verification: { verification_result: 'REGRESSION', newViolations: [{ rule_id: 'link-name' }] },
    });
    expect(regressionScored.confidence).toBeLessThan(THRESHOLDS.HUMAN_REVIEW_MIN);
    expect(regressionScored.status).toBe('needs_review');
    expect(regressionScored.recommended).toBe(false);

    const manualPre = scorePreVerificationConfidence({ generatedFix: { fix_type: 'manual' } });
    expect(manualPre).toBeLessThan(THRESHOLDS.HUMAN_REVIEW_MIN);
  });

  test('impactMapper escalates checkout violations, prioritizes severity, and summarizes impact', () => {
    const labelImpact = mapRuleImpact(
      { rule_id: 'label', wcag_criterion: '1.3.1', severity: 'serious', selector: '#cc' },
      { checkoutContext: true, formContext: true },
    );
    expect(labelImpact.impact_level).toBe('CRITICAL');
    expect(labelImpact.blocked_function).toBe('Completing checkout or payment action');

    const prioritized = prioritizeViolations([
      { id: '1', impact_level: 'LOW', wcag_criterion: '1.3.1' },
      { id: '2', impact_level: 'CRITICAL', wcag_criterion: '4.1.2' },
      { id: '3', impact_level: 'HIGH', wcag_criterion: '1.4.3' },
    ]);
    expect(prioritized.map((v) => v.id)).toEqual(['2', '3', '1']);

    const summary = summarizeImpact([
      labelImpact,
      {
        impact_level: 'HIGH',
        affected_users: 'Users with low vision, color vision deficiency, or bright-glare viewing',
        blocked_function: 'Reading text labels, links, or form instructions',
      },
    ]);
    expect(summary.totalViolations).toBe(2);
    expect(summary.byImpactLevel.CRITICAL).toBe(1);
    expect(summary.byImpactLevel.HIGH).toBe(1);
    expect(summary.topAffectedUsers.length).toBeGreaterThan(0);
  });

  test('review queue lists uncertain fixes, re-verifies human edits via Playwright, and removes reviewed items', async () => {
    const html = fs.readFileSync(
      path.resolve(process.cwd(), 'evaluation', 'test-pages', 'missing-alt.html'),
      'utf8',
    );
    const scan = await ScanModel.create({ url: 'https://review-test.example.com' });
    const page = await PageModel.create({
      scan_id: scan.id,
      page_url: 'https://review-test.example.com/product',
      title: 'Product',
    });
    savePageSnapshot(page.id, html);

    const violation = await ViolationModel.create({
      page_id: page.id,
      rule_id: 'image-alt',
      wcag_criterion: '1.1.1',
      severity: 'critical',
      selector: '#hero-product-img',
      html_snippet:
        '<img id="hero-product-img" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" width="320" height="200" />',
      explanation: 'Hero image missing alt text',
      affected_users: 'Screen-reader users',
      blocked_function: 'Understanding product imagery',
      impact_level: 'HIGH',
    });

    const uncertainFix = await FixModel.create({
      violation_id: violation.id,
      fix_type: 'llm',
      original_code: violation.html_snippet,
      fixed_code: violation.html_snippet,
      verification_result: 'PENDING',
      recommended: false,
      confidence: 0.3,
      status: 'needs_review',
      explanation: 'Requires human review (quality gate rejected generic candidate).',
    });

    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    try {
      const qBefore = await requestJson(baseUrl, 'GET', '/api/reviews/queue');
      expect(qBefore.status).toBe(200);
      expect(qBefore.data.queue.some((item) => item.id === uncertainFix.id)).toBe(true);

      const editedHtml =
        '<img id="hero-product-img" alt="Waterproof winter trail running shoes on alpine rock" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" width="320" height="200" />';

      const submitRes = await requestJson(baseUrl, 'POST', `/api/reviews/${uncertainFix.id}`, {
        decision: 'edit',
        editedCode: editedHtml,
        note: 'Verified descriptive product alt text',
      });

      expect(submitRes.status).toBe(201);
      expect(submitRes.data.review.decision).toBe('edit');
      expect(submitRes.data.fix.status).toBe('edited');
      expect(submitRes.data.fix.verification_result).toBe('FIXED');
      expect(submitRes.data.fix.recommended).toBe(true);
      expect(submitRes.data.fix.confidence).toBeGreaterThanOrEqual(0.9);
      expect(submitRes.data.fix.diff).toContain('+');

      const qAfter = await requestJson(baseUrl, 'GET', '/api/reviews/queue');
      expect(qAfter.status).toBe(200);
      expect(qAfter.data.queue.some((item) => item.id === uncertainFix.id)).toBe(false);

      const reviews = await ReviewModel.findByFixId(uncertainFix.id);
      expect(reviews).toHaveLength(1);

      const fixDetail = await requestJson(baseUrl, 'GET', `/api/fixes/${uncertainFix.id}`);
      expect(fixDetail.status).toBe(200);
      expect(fixDetail.data.violation.id).toBe(violation.id);
      expect(fixDetail.data.reviews).toHaveLength(1);
    } finally {
      server.close();
    }
  }, 25000);
});
