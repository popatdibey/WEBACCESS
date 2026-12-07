import { FixModel } from '../models/fix.model.js';
import { ReviewModel } from '../models/review.model.js';
import { ViolationModel } from '../models/violation.model.js';
import { verifyFix } from '../services/verification/verifier.js';
import { readPageSnapshot } from '../utils/snapshotStore.js';
import { createUnifiedDiff } from '../utils/diff.js';

export const ReviewController = {
  async getQueue(_req, res, next) {
    try {
      const [queue, history, byStatus] = await Promise.all([
        FixModel.findReviewQueue(),
        ReviewModel.listRecent(25),
        FixModel.findReviewStats(),
      ]);
      res.json({
        queue,
        history,
        stats: {
          pendingCount: queue.length,
          byStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  async submitDecision(req, res, next) {
    try {
      const { decision, editedCode, note, reverify = true } = req.body || {};
      if (!['accept', 'edit', 'reject'].includes(decision)) {
        return res.status(400).json({ error: 'Invalid review decision', code: 'INVALID_DECISION' });
      }

      const fix = await FixModel.findById(req.params.fixId);
      if (!fix) {
        return res.status(404).json({ error: 'Fix not found', code: 'FIX_NOT_FOUND' });
      }

      const trimmedEdit = typeof editedCode === 'string' ? editedCode.trim() : '';
      if (decision === 'edit' && !trimmedEdit) {
        return res
          .status(400)
          .json({ error: 'editedCode is required when decision is edit', code: 'MISSING_EDITED_CODE' });
      }

      const violation = await ViolationModel.findById(fix.violation_id);
      const statusMap = { accept: 'accepted', edit: 'edited', reject: 'rejected' };

      const fixUpdate = {
        status: statusMap[decision],
      };

      let verification = null;

      if (decision === 'accept') {
        const isFixed = fix.verification_result === 'FIXED';
        fixUpdate.recommended = isFixed;
        fixUpdate.confidence = isFixed
          ? Math.max(Number(fix.confidence || 0), 0.9)
          : Math.max(Number(fix.confidence || 0), 0.55);
      } else if (decision === 'reject') {
        fixUpdate.recommended = false;
        fixUpdate.confidence = 0;
      } else if (decision === 'edit') {
        const selector = violation?.selector || fix.patch?.selector || '';
        const updatedPatch = trimmedEdit.startsWith('<')
          ? { selector, action: 'replaceOuterHtml', value: trimmedEdit }
          : fix.patch;
        fixUpdate.fixed_code = trimmedEdit;
        fixUpdate.diff = createUnifiedDiff(fix.original_code || '', trimmedEdit, selector);
        fixUpdate.patch = updatedPatch;

        if (reverify && violation?.page_id && updatedPatch) {
          const snapshotHtml = readPageSnapshot(violation.page_id);
          if (snapshotHtml) {
            verification = await verifyFix({
              html: snapshotHtml,
              violation,
              fix: {
                ...fix,
                fix_type: fix.fix_type === 'manual' ? 'llm' : fix.fix_type,
                fixed_code: trimmedEdit,
                patch: updatedPatch,
              },
            });
            fixUpdate.verification_result = verification.verification_result;
            fixUpdate.recommended = verification.verification_result === 'FIXED';
            fixUpdate.confidence = verification.verification_result === 'FIXED' ? 0.95 : 0.25;
          } else {
            fixUpdate.confidence = 0.9;
          }
        } else {
          fixUpdate.confidence = 0.9;
        }
      }

      const review = await ReviewModel.create({
        fix_id: fix.id,
        decision,
        edited_code: decision === 'edit' ? trimmedEdit : null,
        note: typeof note === 'string' ? note.slice(0, 1000) : '',
      });

      const updatedFix = await FixModel.update(fix.id, fixUpdate);
      res.status(201).json({ review, fix: updatedFix, verification });
    } catch (err) {
      next(err);
    }
  },
};
