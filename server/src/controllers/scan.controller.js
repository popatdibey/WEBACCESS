import { ScanModel } from '../models/scan.model.js';
import { PageModel } from '../models/page.model.js';
import { ViolationModel } from '../models/violation.model.js';
import { FixModel } from '../models/fix.model.js';
import { enqueueScan } from '../jobs/scanQueue.js';
import { summarizeImpact } from '../services/context/impactMapper.js';

export const ScanController = {
  async createScan(req, res, next) {
    try {
      const scan = await ScanModel.create({ url: req.validatedUrl });
      enqueueScan(scan.id, scan.url, {
        maxPages: Number(req.body?.maxPages || 20),
      });
      return res.status(201).json({
        id: scan.id,
        url: scan.url,
        status: scan.status,
        progress: scan.progress,
        score: Number(scan.score || 0),
        started_at: scan.started_at,
      });
    } catch (err) {
      next(err);
    }
  },

  async listScans(_req, res, next) {
    try {
      const scans = await ScanModel.list();
      res.json({ scans });
    } catch (err) {
      next(err);
    }
  },

  async getScanById(req, res, next) {
    try {
      const scan = await ScanModel.findById(req.params.id);
      if (!scan) {
        return res.status(404).json({ error: 'Scan not found', code: 'SCAN_NOT_FOUND' });
      }
      const [pages, violations] = await Promise.all([
        PageModel.findByScanId(scan.id),
        ViolationModel.findByScanId(scan.id),
      ]);
      const fixes = await FixModel.findByViolationIds(violations.map((v) => v.id));

      const stats = {
        totalViolations: violations.length,
        totalFixes: fixes.length,
        fixedCount: fixes.filter((f) => f.verification_result === 'FIXED').length,
        notFixedCount: fixes.filter((f) => f.verification_result === 'NOT_FIXED').length,
        regressionCount: fixes.filter((f) => f.verification_result === 'REGRESSION').length,
        autoRecommendedCount: fixes.filter((f) => f.status === 'auto_recommended').length,
        reviewQueueCount: fixes.filter(
          (f) =>
            !['accepted', 'edited', 'rejected'].includes(f.status) &&
            (f.status === 'needs_review' || Number(f.confidence) < 0.5),
        ).length,
      };

      return res.json({
        ...scan,
        score: Number(scan.score || 0),
        pagesCount: pages.length,
        pages,
        stats,
        impactSummary: summarizeImpact(violations),
      });
    } catch (err) {
      next(err);
    }
  },

  async getScanViolations(req, res, next) {
    try {
      const scan = await ScanModel.findById(req.params.id);
      if (!scan) {
        return res.status(404).json({ error: 'Scan not found', code: 'SCAN_NOT_FOUND' });
      }
      const violations = await ViolationModel.findByScanId(scan.id);
      const fixes = await FixModel.findByViolationIds(violations.map((v) => v.id));
      const fixByViolation = new Map(fixes.map((f) => [f.violation_id, f]));
      const enriched = violations.map((v) => ({
        ...v,
        fix: fixByViolation.get(v.id) || null,
      }));
      return res.json({ scanId: scan.id, violations: enriched });
    } catch (err) {
      next(err);
    }
  },

  async getScanGraph(req, res, next) {
    try {
      const scan = await ScanModel.findById(req.params.id);
      if (!scan) {
        return res.status(404).json({ error: 'Scan not found', code: 'SCAN_NOT_FOUND' });
      }
      const violations = await ViolationModel.findByScanId(scan.id);
      const countsByCriterion = {};
      for (const v of violations) {
        countsByCriterion[v.wcag_criterion] = (countsByCriterion[v.wcag_criterion] || 0) + 1;
      }
      return res.json({
        scanId: scan.id,
        status: scan.status,
        countsByCriterion,
      });
    } catch (err) {
      next(err);
    }
  },

  async getPageById(req, res, next) {
    try {
      const page = await PageModel.findById(req.params.pageId);
      if (!page) {
        return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
      }
      const violations = await ViolationModel.findByPageId(page.id);
      const fixes = await FixModel.findByViolationIds(violations.map((v) => v.id));
      const fixByViolation = new Map(fixes.map((f) => [f.violation_id, f]));
      const enriched = violations.map((v) => ({
        ...v,
        fix: fixByViolation.get(v.id) || null,
      }));
      return res.json({ page, violations: enriched });
    } catch (err) {
      next(err);
    }
  },
};
