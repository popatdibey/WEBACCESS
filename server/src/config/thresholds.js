/**
 * Confidence thresholds for routing generated fixes.
 * Stored centrally so calibration studies (Phase 10) can tune them without touching business logic.
 */
export const THRESHOLDS = {
  AUTO_RECOMMEND: Number(process.env.CONFIDENCE_AUTO_THRESHOLD || 0.75),
  HUMAN_REVIEW_MIN: Number(process.env.CONFIDENCE_REVIEW_THRESHOLD || 0.5),
};

/**
 * Classify a confidence score into a routing status.
 * @param {number} confidence - Value between 0 and 1
 * @param {string} verificationResult - FIXED | NOT_FIXED | REGRESSION | PENDING
 * @returns {'auto_recommended'|'likely'|'needs_review'}
 */
export function classifyConfidence(confidence, verificationResult) {
  if (verificationResult !== 'FIXED') {
    return 'needs_review';
  }
  if (confidence >= THRESHOLDS.AUTO_RECOMMEND) {
    return 'auto_recommended';
  }
  if (confidence >= THRESHOLDS.HUMAN_REVIEW_MIN) {
    return 'likely';
  }
  return 'needs_review';
}
