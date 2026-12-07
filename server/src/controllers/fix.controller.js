import { FixModel } from '../models/fix.model.js';
import { ViolationModel } from '../models/violation.model.js';
import { PageModel } from '../models/page.model.js';
import { ReviewModel } from '../models/review.model.js';
import { readPageSnapshot } from '../utils/snapshotStore.js';
import { verifyFix } from '../services/verification/verifier.js';
import { scoreFixConfidence } from '../services/scoring/confidenceScorer.js';

export const FixController = {
  async getFixById(req, res, next) {
    try {
      const fix = await FixModel.findById(req.params.id);
      if (!fix) {
        return res.status(404).json({ error: 'Fix not found', code: 'FIX_NOT_FOUND' });
      }
      const violation = await ViolationModel.findById(fix.violation_id);
      const [page, reviews] = await Promise.all([
        violation?.page_id ? PageModel.findById(violation.page_id) : null,
        ReviewModel.findByFixId(fix.id),
      ]);
      return res.json({
        ...fix,
        violation,
        page,
        reviews,
      });
    } catch (err) {
      next(err);
    }
  },

  async verifyFixById(req, res, next) {
    try {
      const fix = await FixModel.findById(req.params.id);
      if (!fix) {
        return res.status(404).json({ error: 'Fix not found', code: 'FIX_NOT_FOUND' });
      }
      const violation = await ViolationModel.findById(fix.violation_id);
      if (!violation) {
        return res.status(404).json({ error: 'Violation not found', code: 'VIOLATION_NOT_FOUND' });
      }
      const html = readPageSnapshot(violation.page_id);
      if (!html) {
        return res.status(404).json({
          error: 'Page HTML snapshot is unavailable for re-verification',
          code: 'SNAPSHOT_NOT_FOUND',
        });
      }

      const verification = await verifyFix({ html, violation, fix });
      const scored = scoreFixConfidence({
        fix,
        generatedFix: fix,
        context: {},
        verification,
      });

      const updatedFix = await FixModel.update(fix.id, {
        verification_result: verification.verification_result,
        recommended: scored.recommended,
        confidence: scored.confidence,
        status: scored.status,
        confidence_factors: scored.factors,
      });

      return res.json({ fix: updatedFix, verification });
    } catch (err) {
      next(err);
    }
  },
};
