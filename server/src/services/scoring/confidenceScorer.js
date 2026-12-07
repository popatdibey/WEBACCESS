import { classifyConfidence, THRESHOLDS } from '../../config/thresholds.js';

function clamp01(value) {
  return Math.max(0, Math.min(1, Math.round(value * 1000) / 1000));
}

function computeDomContextBonus(context = {}) {
  let bonus = 0;
  if (context.nearestHeading) bonus += 0.04;
  if (context.surroundingText || context.parentText) bonus += 0.03;
  if (context.pageTitle || context.h1Text) bonus += 0.03;
  return Math.min(0.1, bonus);
}

/**
 * Computes an initial confidence estimate immediately after fix generation,
 * before Playwright before/after verification runs.
 */
export function scorePreVerificationConfidence({ generatedFix = {}, context = {} } = {}) {
  if (!generatedFix || !generatedFix.fix_type) {
    return 0.25;
  }

  if (generatedFix.fix_type === 'manual') {
    return 0.35;
  }

  if (generatedFix.fix_type === 'rule') {
    // Deterministic fixes start high; missing context lowers prior slightly
    const contextBonus = computeDomContextBonus(context) >= 0.04 ? 0.05 : 0;
    return clamp01(0.82 + contextBonus);
  }

  // LLM fix prior before verification
  if (generatedFix.needsHumanReview || !generatedFix.qualityCheckPassed || !generatedFix.patch) {
    return 0.3;
  }

  const visionBonus = generatedFix.hasVisionContext ? 0.1 : 0;
  const regenPenalty = generatedFix.regenerated ? -0.08 : 0;
  const domBonus = computeDomContextBonus(context) * 0.5;
  return clamp01(0.65 + visionBonus + domBonus + regenPenalty);
}

/**
 * Produces a calibrated confidence score (0..1), routing status, and factor breakdown
 * combining fix origin, verification result, quality check, and DOM/vision context.
 */
export function scoreFixConfidence({
  fix = {},
  generatedFix = {},
  context = {},
  verification = null,
} = {}) {
  const fixType = fix.fix_type || generatedFix.fix_type || 'rule';
  const verificationResult =
    verification?.verification_result || fix.verification_result || 'PENDING';

  // Manual guidance always requires human review and implementation
  if (fixType === 'manual') {
    return {
      confidence: 0.35,
      status: 'needs_review',
      recommended: false,
      factors: {
        fixType,
        verificationResult,
        reason: 'Manual keyboard/focus remediation requires human verification',
      },
    };
  }

  // Verification failures and regressions can never be recommended
  if (verificationResult === 'REGRESSION') {
    return {
      confidence: 0.15,
      status: 'needs_review',
      recommended: false,
      factors: {
        fixType,
        verificationResult,
        regressionCount: verification?.newViolations?.length || 1,
        reason: 'Fix introduced one or more new accessibility violations',
      },
    };
  }

  if (verificationResult === 'NOT_FIXED') {
    return {
      confidence: 0.28,
      status: 'needs_review',
      recommended: false,
      factors: {
        fixType,
        verificationResult,
        reason: 'Target violation remained present after applying patch',
      },
    };
  }

  const qualityPassed =
    generatedFix.qualityCheckPassed !== undefined
      ? Boolean(generatedFix.qualityCheckPassed)
      : !Boolean(generatedFix.needsHumanReview) && Boolean(fix.patch ?? generatedFix.patch);

  if (!qualityPassed) {
    return {
      confidence: 0.25,
      status: 'needs_review',
      recommended: false,
      factors: {
        fixType,
        verificationResult,
        qualityPassed: false,
        reason: 'Quality gate rejected generated suggestion; routed to human review',
      },
    };
  }

  if (verificationResult !== 'FIXED') {
    const preScore = scorePreVerificationConfidence({
      generatedFix: { ...fix, ...generatedFix, qualityCheckPassed: qualityPassed },
      context,
    });
    return {
      confidence: preScore,
      status: classifyConfidence(preScore, verificationResult),
      recommended: false,
      factors: {
        fixType,
        verificationResult,
        qualityPassed,
        reason: 'Awaiting isolated Playwright re-verification',
      },
    };
  }

  // Verified FIXED fixes: calibrate by deterministic vs semantic origin & context
  if (fixType === 'rule') {
    const contextBonus = computeDomContextBonus(context) >= 0.04 ? 0.05 : 0.02;
    const score = clamp01(0.88 + contextBonus);
    return {
      confidence: score,
      status: classifyConfidence(score, 'FIXED'),
      recommended: true,
      factors: {
        fixType,
        verificationResult: 'FIXED',
        base: 0.88,
        contextBonus,
      },
    };
  }

  // Verified LLM fix
  const base = 0.3; // verified FIXED signal
  const qualityBonus = 0.25;
  const attemptBonus = generatedFix.regenerated ? 0.05 : 0.15;
  const visionBonus = generatedFix.hasVisionContext ? 0.12 : 0;
  const contextBonus = computeDomContextBonus(context);
  const candidateVal = String(
    fix.patch?.value ?? generatedFix.patch?.value ?? '',
  ).trim();
  const lengthBonus =
    candidateVal.length >= 12 && candidateVal.length <= 100
      ? 0.05
      : candidateVal.length === 0
        ? 0.03
        : -0.05;

  const rawScore = base + qualityBonus + attemptBonus + visionBonus + contextBonus + lengthBonus;
  const confidence = Math.min(0.95, clamp01(rawScore));

  return {
    confidence,
    status: classifyConfidence(confidence, 'FIXED'),
    recommended: true,
    factors: {
      fixType,
      verificationResult: 'FIXED',
      base,
      qualityBonus,
      attemptBonus,
      visionBonus,
      contextBonus,
      lengthBonus,
      thresholds: THRESHOLDS,
    },
  };
}
