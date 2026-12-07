import { ScanModel } from '../models/scan.model.js';
import { PageModel } from '../models/page.model.js';
import { ViolationModel } from '../models/violation.model.js';
import { FixModel } from '../models/fix.model.js';
import { crawlSite } from '../services/crawler/crawler.js';
import { runAxeOnPage } from '../services/testing/axeRunner.js';
import { runKeyboardTest } from '../services/testing/keyboardTest.js';
import { runFocusTest } from '../services/testing/focusTest.js';
import { extractViolationContext } from '../services/context/contextExtractor.js';
import { mapRuleImpact } from '../services/context/impactMapper.js';
import { generateFixForViolation } from '../services/fixes/fixEngine.js';
import { verifyFixesForPage } from '../services/verification/verifier.js';
import {
  scorePreVerificationConfidence,
  scoreFixConfidence,
} from '../services/scoring/confidenceScorer.js';
import { savePageSnapshot } from '../utils/snapshotStore.js';
import { logger } from '../utils/logger.js';

const activeScans = new Set();

const SEVERITY_WEIGHTS = {
  critical: 12,
  serious: 7,
  moderate: 3,
  minor: 1,
};

export function computeAccessibilityScore(violations = [], pagesCount = 1) {
  const safePages = Math.max(1, pagesCount);
  const totalPenalty = violations.reduce(
    (sum, v) => sum + (SEVERITY_WEIGHTS[v.severity] || 3),
    0,
  );
  const averagePenaltyPerPage = totalPenalty / safePages;
  const raw = 100 - Math.min(95, averagePenaltyPerPage * 1.4);
  return Math.round(Math.max(5, Math.min(100, raw)) * 100) / 100;
}

export async function runScanJob(scanId, url, options = {}) {
  if (activeScans.has(scanId)) return;
  activeScans.add(scanId);

  const collectedViolations = [];
  let pagesCount = 0;

  try {
    await ScanModel.update(scanId, { status: 'crawling', progress: 10 });

    await crawlSite(url, {
      maxPages: options.maxPages || 20,
      pageTimeoutMs: options.pageTimeoutMs || 15000,
      rateLimitMs: options.rateLimitMs ?? 300,
      allowLocalhost: Boolean(options.allowLocalhost),
      onPageLoaded: async (page, meta) => {
        await ScanModel.update(scanId, {
          status: 'testing',
          progress: Math.min(70, 15 + Math.round(((meta.index + 1) / (options.maxPages || 20)) * 55)),
        });

        const pageRecord = await PageModel.create({
          scan_id: scanId,
          page_url: meta.url,
          title: meta.title,
        });
        pagesCount += 1;
        savePageSnapshot(pageRecord.id, meta.html);

        const axeResult = await runAxeOnPage(page);
        const keyboardIssues = await runKeyboardTest(page);
        const focusIssues = await runFocusTest(page);

        const combined = [...axeResult.violations, ...keyboardIssues, ...focusIssues];
        const seen = new Set();
        const pageFixPairs = [];

        for (const item of combined) {
          const dedupeKey = `${item.rule_id}::${item.selector}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          const ctx = await extractViolationContext(page, item.selector);
          const impact = mapRuleImpact(item, ctx);

          const saved = await ViolationModel.create({
            page_id: pageRecord.id,
            rule_id: item.rule_id,
            wcag_criterion: item.wcag_criterion,
            severity: item.severity,
            selector: item.selector,
            html_snippet: item.html_snippet,
            explanation: impact.explanation,
            affected_users: impact.affected_users,
            blocked_function: impact.blocked_function,
            impact_level: impact.impact_level,
          });
          collectedViolations.push(saved);

          const generatedFix = await generateFixForViolation(
            saved,
            { ...ctx, pageUrl: meta.url },
            options.fixEngineOptions,
          );
          if (generatedFix) {
            const initialConfidence = scorePreVerificationConfidence({
              generatedFix,
              context: ctx,
            });
            const requiresReviewBeforeVerify =
              generatedFix.fix_type === 'manual' || Boolean(generatedFix.needsHumanReview);

            const savedFix = await FixModel.create({
              violation_id: saved.id,
              fix_type: generatedFix.fix_type,
              original_code: generatedFix.original_code,
              fixed_code: generatedFix.fixed_code,
              verification_result: 'PENDING',
              recommended: false,
              confidence: initialConfidence,
              status: requiresReviewBeforeVerify ? 'needs_review' : 'pending',
              diff: generatedFix.diff,
              patch: generatedFix.patch,
              explanation: generatedFix.explanation,
            });
            pageFixPairs.push({
              violation: saved,
              fix: savedFix,
              generatedFix,
              context: ctx,
            });
          }
        }

        if (pageFixPairs.some(({ fix }) => fix.fix_type !== 'manual' && Boolean(fix.patch))) {
          await ScanModel.update(scanId, { status: 'verifying', progress: 85 });
          const verifications = await verifyFixesForPage(meta.html, pageFixPairs);
          for (const ver of verifications) {
            const pair = pageFixPairs.find((p) => p.fix.id === ver.fixId);
            const scored = scoreFixConfidence({
              fix: pair?.fix,
              generatedFix: pair?.generatedFix,
              context: pair?.context,
              verification: ver,
            });
            await FixModel.update(ver.fixId, {
              verification_result: ver.verification_result,
              recommended: scored.recommended,
              confidence: scored.confidence,
              status: scored.status,
              confidence_factors: scored.factors,
            });
          }
        }
      },
    });

    const finalScore =
      pagesCount === 0 ? 0 : computeAccessibilityScore(collectedViolations, pagesCount);

    await ScanModel.update(scanId, {
      status: pagesCount === 0 ? 'failed' : 'completed',
      progress: 100,
      score: finalScore,
      error_message: pagesCount === 0 ? 'No reachable HTML pages found at target URL.' : null,
      finished_at: new Date().toISOString(),
    });
  } catch (err) {
    logger.error(`Scan ${scanId} failed:`, err.message);
    await ScanModel.update(scanId, {
      status: 'failed',
      progress: 100,
      error_message: err.message,
      finished_at: new Date().toISOString(),
    });
  } finally {
    activeScans.delete(scanId);
  }
}

export function enqueueScan(scanId, url, options = {}) {
  setImmediate(() => {
    runScanJob(scanId, url, options).catch((err) => {
      logger.error(`Unhandled scan queue error for ${scanId}:`, err.message);
    });
  });
}
