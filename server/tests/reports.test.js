import http from 'http';
import { createApp } from '../src/app.js';
import {
  buildReportViewModel,
  renderReportHtml,
  buildPdfFilename,
} from '../src/services/reports/pdfGenerator.js';
import { ScanModel } from '../src/models/scan.model.js';
import { PageModel } from '../src/models/page.model.js';
import { ViolationModel } from '../src/models/violation.model.js';
import { FixModel } from '../src/models/fix.model.js';

function requestBinary(baseUrl, routePath) {
  return new Promise((resolve, reject) => {
    const url = new URL(routePath, baseUrl);
    const req = http.request(url, { method: 'GET' }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          buffer: Buffer.concat(chunks),
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

describe('WebAccess Phase 9 Playwright PDF Report Generation', () => {
  test('buildReportViewModel isolates FIXED recommendations and escapes untrusted HTML in template', () => {
    const scan = {
      id: '12345678-aaaa-bbbb-cccc-1234567890ab',
      url: 'https://shop.example.com',
      status: 'completed',
      progress: 100,
      score: 82.5,
      started_at: '2026-12-06T10:00:00.000Z',
      finished_at: '2026-12-06T10:01:00.000Z',
    };
    const pages = [
      {
        id: 'page-1',
        scan_id: scan.id,
        page_url: 'https://shop.example.com/checkout',
        title: 'Checkout <script>alert("xss")</script>',
      },
    ];
    const violations = [
      {
        id: 'v-fixed',
        page_id: 'page-1',
        rule_id: 'color-contrast',
        wcag_criterion: '1.4.3',
        severity: 'serious',
        selector: '.price-note',
        html_snippet: '<p class="price-note">Total</p>',
        explanation: 'Low contrast text',
        affected_users: 'Users with low vision',
        blocked_function: 'Reading price summary',
        impact_level: 'HIGH',
      },
      {
        id: 'v-reg',
        page_id: 'page-1',
        rule_id: 'button-name',
        wcag_criterion: '4.1.2',
        severity: 'critical',
        selector: '#pay-btn',
        html_snippet: '<button id="pay-btn" onclick="alert(1)"></button>',
        explanation: 'Unlabelled button',
        affected_users: 'Screen-reader users',
        blocked_function: 'Completing checkout',
        impact_level: 'CRITICAL',
      },
      {
        id: 'v-manual',
        page_id: 'page-1',
        rule_id: 'keyboard-trap',
        wcag_criterion: '2.1.2',
        severity: 'critical',
        selector: '#promo-modal',
        html_snippet: '<div id="promo-modal"></div>',
        explanation: 'Keyboard focus trapped inside modal',
        affected_users: 'Keyboard-only users',
        blocked_function: 'Exiting modal dialog',
        impact_level: 'CRITICAL',
      },
    ];
    const fixes = [
      {
        id: 'f-fixed',
        violation_id: 'v-fixed',
        fix_type: 'rule',
        original_code: '<p class="price-note" style="color:#999">Total</p>',
        fixed_code: '<p class="price-note" style="color:#595959">Total</p>',
        diff: '- color:#999\n+ color:#595959',
        verification_result: 'FIXED',
        confidence: 0.92,
        status: 'auto_recommended',
      },
      {
        id: 'f-reg',
        violation_id: 'v-reg',
        fix_type: 'llm',
        original_code: '<button id="pay-btn"></button>',
        fixed_code: '<button id="pay-btn" style="color:#eee">Pay</button>',
        diff: '+ style="color:#eee"',
        verification_result: 'REGRESSION',
        confidence: 0.25,
        status: 'needs_review',
      },
    ];

    const viewModel = buildReportViewModel({ scan, pages, violations, fixes, reviews: [] });
    expect(viewModel.recommendedFixes.map((i) => i.id)).toEqual(['v-fixed']);
    expect(viewModel.reviewAndManualItems.map((i) => i.id)).toEqual(['v-manual', 'v-reg']);
    expect(viewModel.counts.fixed).toBe(1);
    expect(viewModel.counts.failedOrRegression).toBe(1);
    expect(viewModel.impactSummary.topAffectedUsers.length).toBeGreaterThan(0);

    const html = renderReportHtml(viewModel);
    expect(html).toContain('WebAccess');
    expect(html).toContain('color:#595959');
    expect(html).toContain('Users with low vision');
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(buildPdfFilename(scan)).toBe('webaccess-report-shop.example.com-12345678.pdf');
  });

  test('GET /api/reports/:scanId/pdf renders real PDF bytes via Playwright page.pdf() and handles 404', async () => {
    const scan = await ScanModel.create({ url: 'https://pdf-audit.example.com' });
    await ScanModel.update(scan.id, {
      status: 'completed',
      progress: 100,
      score: 78,
      finished_at: new Date().toISOString(),
    });
    const page = await PageModel.create({
      scan_id: scan.id,
      page_url: 'https://pdf-audit.example.com/',
      title: 'PDF Audit Home',
    });
    const violation = await ViolationModel.create({
      page_id: page.id,
      rule_id: 'html-has-lang',
      wcag_criterion: '3.1.1',
      severity: 'serious',
      selector: 'html',
      html_snippet: '<html>',
      explanation: 'Root <html> tag lacks a lang attribute.',
      affected_users: 'Screen-reader users',
      blocked_function: 'Selecting pronunciation rules',
      impact_level: 'HIGH',
    });
    await FixModel.create({
      violation_id: violation.id,
      fix_type: 'rule',
      original_code: '<html>',
      fixed_code: '<html lang="en">',
      diff: '- <html>\n+ <html lang="en">',
      verification_result: 'FIXED',
      recommended: true,
      confidence: 0.96,
      status: 'auto_recommended',
    });

    const app = createApp();
    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    try {
      const pdfRes = await requestBinary(baseUrl, `/api/reports/${scan.id}/pdf`);
      expect(pdfRes.status).toBe(200);
      expect(pdfRes.headers['content-type']).toContain('application/pdf');
      expect(pdfRes.headers['content-disposition']).toContain('attachment; filename="webaccess-report-');
      expect(pdfRes.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
      expect(pdfRes.buffer.length).toBeGreaterThan(5000);

      const notFoundRes = await requestBinary(baseUrl, '/api/reports/missing-scan-id/pdf');
      expect(notFoundRes.status).toBe(404);
    } finally {
      server.close();
    }
  }, 30000);
});
