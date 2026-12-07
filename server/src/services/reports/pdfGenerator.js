import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ScanModel } from '../../models/scan.model.js';
import { PageModel } from '../../models/page.model.js';
import { ViolationModel } from '../../models/violation.model.js';
import { FixModel } from '../../models/fix.model.js';
import { ReviewModel } from '../../models/review.model.js';
import { summarizeImpact } from '../context/impactMapper.js';
import { launchBrowser } from '../../utils/browser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMPLATES_DIR = path.join(__dirname, 'templates');

const SEVERITY_ORDER = {
  critical: 0,
  serious: 1,
  moderate: 2,
  minor: 3,
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIsoTimestamp(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

function truncateText(text, maxLen = 1400) {
  const str = String(text ?? '');
  if (str.length <= maxLen) return str;
  return `${str.slice(0, maxLen)}\n... [truncated for PDF readability]`;
}

export function buildPdfFilename(scan) {
  let hostSlug = 'site';
  try {
    const parsed = new URL(scan?.url || 'https://site');
    hostSlug = parsed.hostname.replace(/[^a-zA-Z0-9.-]/g, '-').slice(0, 40) || 'site';
  } catch {
    hostSlug = 'site';
  }
  const shortId = String(scan?.id || 'report')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 8) || 'report';
  return `webaccess-report-${hostSlug}-${shortId}.pdf`;
}

export function buildReportViewModel({ scan, pages = [], violations = [], fixes = [], reviews = [] }) {
  const fixByViolation = new Map(fixes.map((f) => [f.violation_id, f]));
  const reviewsByFixId = new Map();
  for (const r of reviews) {
    if (!reviewsByFixId.has(r.fix_id)) {
      reviewsByFixId.set(r.fix_id, []);
    }
    reviewsByFixId.get(r.fix_id).push(r);
  }

  const pagesById = new Map(pages.map((p) => [p.id, p]));

  const enriched = violations
    .map((v) => {
      const page = pagesById.get(v.page_id) || {};
      const fix = fixByViolation.get(v.id) || null;
      const fixReviews = fix ? reviewsByFixId.get(fix.id) || [] : [];
      return {
        ...v,
        page_url: v.page_url || page.page_url || '',
        page_title: v.page_title || page.title || '',
        fix,
        latestReview: fixReviews[0] || null,
      };
    })
    .sort(
      (a, b) =>
        (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9) ||
        String(a.wcag_criterion).localeCompare(String(b.wcag_criterion)),
    );

  // Strict WebAccess rule: only verified FIXED (and non-rejected) patches are recommended.
  const recommendedFixes = enriched.filter(
    (item) => item.fix && item.fix.verification_result === 'FIXED' && item.fix.status !== 'rejected',
  );

  const reviewAndManualItems = enriched.filter(
    (item) =>
      !item.fix || item.fix.verification_result !== 'FIXED' || item.fix.status === 'rejected',
  );

  const severityCounts = {
    critical: 0,
    serious: 0,
    moderate: 0,
    minor: 0,
  };
  for (const v of enriched) {
    const key = severityCounts[v.severity] !== undefined ? v.severity : 'moderate';
    severityCounts[key] += 1;
  }

  const verificationCounts = {
    FIXED: recommendedFixes.length,
    NOT_FIXED: enriched.filter((i) => i.fix?.verification_result === 'NOT_FIXED').length,
    REGRESSION: enriched.filter((i) => i.fix?.verification_result === 'REGRESSION').length,
    MANUAL_OR_PENDING: enriched.filter(
      (i) =>
        !i.fix ||
        !['FIXED', 'NOT_FIXED', 'REGRESSION'].includes(i.fix.verification_result) ||
        i.fix.status === 'rejected',
    ).length,
  };

  const reviewQueueCount = fixes.filter(
    (f) =>
      !['accepted', 'edited', 'rejected'].includes(f.status) &&
      (f.status === 'needs_review' || Number(f.confidence) < 0.5),
  ).length;

  const pageSummaries = pages.map((page) => {
    const pageViolations = enriched.filter((v) => v.page_id === page.id);
    const pageFixed = pageViolations.filter(
      (v) => v.fix?.verification_result === 'FIXED' && v.fix?.status !== 'rejected',
    ).length;
    return {
      id: page.id,
      title: page.title || 'Untitled Page',
      page_url: page.page_url,
      violationsCount: pageViolations.length,
      fixedCount: pageFixed,
    };
  });

  const impactSummary = summarizeImpact(enriched);

  return {
    scan: {
      id: scan.id,
      url: scan.url,
      status: scan.status,
      progress: Number(scan.progress || 0),
      score: Number(scan.score || 0),
      started_at: scan.started_at,
      finished_at: scan.finished_at,
    },
    generatedAt: new Date().toISOString(),
    counts: {
      pages: pages.length,
      violations: enriched.length,
      fixed: recommendedFixes.length,
      reviewQueue: reviewQueueCount,
      failedOrRegression: verificationCounts.NOT_FIXED + verificationCounts.REGRESSION,
    },
    severityCounts,
    verificationCounts,
    impactSummary,
    pageSummaries,
    recommendedFixes,
    reviewAndManualItems,
  };
}

function renderSeverityBadge(severity) {
  const safe = escapeHtml(severity || 'moderate');
  const cls = ['critical', 'serious', 'moderate', 'minor'].includes(severity)
    ? `badge-${severity}`
    : 'badge-moderate';
  return `<span class="badge ${cls}">${safe}</span>`;
}

function renderVerificationBadge(item) {
  const result = item.fix?.verification_result || 'MANUAL';
  if (item.fix?.status === 'rejected') {
    return '<span class="badge badge-regression">REJECTED</span>';
  }
  if (result === 'FIXED') {
    return '<span class="badge badge-fixed">FIXED</span>';
  }
  if (result === 'NOT_FIXED') {
    return '<span class="badge badge-not-fixed">NOT_FIXED</span>';
  }
  if (result === 'REGRESSION') {
    return '<span class="badge badge-regression">REGRESSION</span>';
  }
  return '<span class="badge badge-manual">MANUAL / NEEDS REVIEW</span>';
}

function renderFixCardHtml(item, { includeCodeSuggestion = true } = {}) {
  const fix = item.fix;
  const confidencePct = fix ? `${Math.round(Number(fix.confidence || 0) * 100)}%` : 'N/A';
  const fixType = fix?.fix_type || 'manual';
  const codeBlock = includeCodeSuggestion
    ? fix?.diff || fix?.fixed_code || item.html_snippet || item.selector
    : item.html_snippet || item.selector;
  const reviewNote = item.latestReview
    ? `<p class="fix-meta"><strong>Human Review (${escapeHtml(item.latestReview.decision)}):</strong> ${escapeHtml(item.latestReview.note || 'Reviewed by accessibility engineer.')}</p>`
    : '';

  return `
    <article class="fix-item">
      <div class="fix-item-header">
        <div class="fix-item-title">
          ${escapeHtml(item.rule_id)} · WCAG ${escapeHtml(item.wcag_criterion)}
        </div>
        <div>
          ${renderSeverityBadge(item.severity)}
          ${renderVerificationBadge(item)}
        </div>
      </div>
      <p class="fix-meta">
        <strong>Page:</strong> ${escapeHtml(item.page_url || '—')} |
        <strong>Selector:</strong> <code>${escapeHtml(item.selector || '—')}</code> |
        <strong>Fix Source:</strong> ${escapeHtml(fixType)} |
        <strong>Confidence:</strong> <span class="tabular-nums">${escapeHtml(confidencePct)}</span>
      </p>
      <p class="fix-explanation">${escapeHtml(item.explanation || 'Accessibility issue detected by WCAG 2.2 checks.')}</p>
      <p class="fix-meta">
        <strong>Affected Users:</strong> ${escapeHtml(item.affected_users || 'Assistive technology users')} ·
        <strong>Blocked Workflow:</strong> ${escapeHtml(item.blocked_function || 'Page interaction')} (${escapeHtml(item.impact_level || 'MODERATE')})
      </p>
      ${reviewNote}
      <pre class="code-block"><code>${escapeHtml(truncateText(codeBlock))}</code></pre>
    </article>
  `;
}

export function renderReportHtml(viewModel) {
  const templateHtml = fs.readFileSync(path.join(TEMPLATES_DIR, 'report.html'), 'utf8');
  const templateCss = fs.readFileSync(path.join(TEMPLATES_DIR, 'report.css'), 'utf8');

  const severityRows = ['critical', 'serious', 'moderate', 'minor']
    .map(
      (sev) => `
      <tr>
        <td>${renderSeverityBadge(sev)}</td>
        <td class="tabular-nums">${viewModel.severityCounts[sev] ?? 0}</td>
      </tr>`,
    )
    .join('');

  const verificationRows = [
    ['FIXED (Recommended)', viewModel.verificationCounts.FIXED],
    ['NOT_FIXED (Excluded)', viewModel.verificationCounts.NOT_FIXED],
    ['REGRESSION (Excluded)', viewModel.verificationCounts.REGRESSION],
    ['Manual / Pending Review', viewModel.verificationCounts.MANUAL_OR_PENDING],
  ]
    .map(
      ([label, count]) => `
      <tr>
        <td>${escapeHtml(label)}</td>
        <td class="tabular-nums">${count}</td>
      </tr>`,
    )
    .join('');

  const impactGroups = viewModel.impactSummary?.topAffectedUsers || [];
  const impactRows =
    impactGroups.length > 0
      ? impactGroups
          .map(
            (g) => `
          <tr>
            <td>${escapeHtml(g.group)}</td>
            <td class="tabular-nums">${g.count}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="2">No user-impact groups recorded.</td></tr>`;

  const pagesRows =
    viewModel.pageSummaries.length > 0
      ? viewModel.pageSummaries
          .map(
            (p) => `
          <tr>
            <td>${escapeHtml(p.title)}</td>
            <td>${escapeHtml(p.page_url)}</td>
            <td class="tabular-nums">${p.violationsCount}</td>
            <td class="tabular-nums">${p.fixedCount}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="4">No pages crawled for this scan.</td></tr>`;

  const recommendedHtml =
    viewModel.recommendedFixes.length > 0
      ? viewModel.recommendedFixes.map((item) => renderFixCardHtml(item, { includeCodeSuggestion: true })).join('')
      : `<div class="empty-note">No verified FIXED patches were recorded for this scan.</div>`;

  const reviewAndManualHtml =
    viewModel.reviewAndManualItems.length > 0
      ? viewModel.reviewAndManualItems
          .map((item) => renderFixCardHtml(item, { includeCodeSuggestion: false }))
          .join('')
      : `<div class="empty-note">All detected violations have verified FIXED remediations and require no further manual review.</div>`;

  const replacements = {
    '{{REPORT_CSS}}': templateCss,
    '{{SCAN_URL}}': escapeHtml(viewModel.scan.url),
    '{{SCAN_ID}}': escapeHtml(viewModel.scan.id),
    '{{SCAN_STATUS}}': escapeHtml(String(viewModel.scan.status || 'unknown').toUpperCase()),
    '{{SCORE}}': escapeHtml(Number(viewModel.scan.score || 0).toFixed(1)),
    '{{GENERATED_AT}}': escapeHtml(formatIsoTimestamp(viewModel.generatedAt)),
    '{{STARTED_AT}}': escapeHtml(formatIsoTimestamp(viewModel.scan.started_at)),
    '{{FINISHED_AT}}': escapeHtml(formatIsoTimestamp(viewModel.scan.finished_at)),
    '{{PAGES_COUNT}}': String(viewModel.counts.pages),
    '{{VIOLATIONS_COUNT}}': String(viewModel.counts.violations),
    '{{FIXED_COUNT}}': String(viewModel.counts.fixed),
    '{{REVIEW_COUNT}}': String(viewModel.counts.reviewQueue),
    '{{FAILED_COUNT}}': String(viewModel.counts.failedOrRegression),
    '{{SEVERITY_ROWS}}': severityRows,
    '{{VERIFICATION_ROWS}}': verificationRows,
    '{{IMPACT_ROWS}}': impactRows,
    '{{PAGES_ROWS}}': pagesRows,
    '{{RECOMMENDED_FIXES_HTML}}': recommendedHtml,
    '{{REVIEW_AND_MANUAL_HTML}}': reviewAndManualHtml,
  };

  let html = templateHtml;
  for (const [token, value] of Object.entries(replacements)) {
    html = html.replaceAll(token, value);
  }
  return html;
}

export async function generateScanPdf(scanId) {
  const scan = await ScanModel.findById(scanId);
  if (!scan) {
    const err = new Error('Scan not found');
    err.status = 404;
    err.code = 'SCAN_NOT_FOUND';
    throw err;
  }

  const [pages, violations, reviews] = await Promise.all([
    PageModel.findByScanId(scan.id),
    ViolationModel.findByScanId(scan.id),
    ReviewModel.listRecent(200),
  ]);

  const fixes = await FixModel.findByViolationIds(violations.map((v) => v.id));
  const viewModel = buildReportViewModel({ scan, pages, violations, fixes, reviews });
  const html = renderReportHtml(viewModel);
  const filename = buildPdfFilename(scan);

  let browser;
  let context;
  let page;
  try {
    browser = await launchBrowser();
    context = await browser.newContext({ javaScriptEnabled: false });
    page = await context.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      margin: {
        top: '18mm',
        bottom: '18mm',
        left: '14mm',
        right: '14mm',
      },
      headerTemplate:
        '<div style="font-size:8px;color:#64748b;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif;"><span>WebAccess · WCAG 2.2 Accessibility Assessment</span><span>Verified Remediation Report</span></div>',
      footerTemplate:
        '<div style="font-size:8px;color:#64748b;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:Arial,sans-serif;"><span>Original website unmodified · Only FIXED patches recommended</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
    });

    return {
      buffer: Buffer.from(pdfBuffer),
      filename,
      viewModel,
    };
  } finally {
    if (page) await page.close().catch(() => {});
    if (context) await context.close().catch(() => {});
    if (browser) await browser.close().catch(() => {});
  }
}
