/**
 * WebAccess Evaluation Metrics Library
 * Computes ablation precision/recall, verification pass rates, confidence calibration (ECE/Brier),
 * and inter-rater agreement (Cohen's kappa).
 */

export function computeFixRateMetrics(records = []) {
  const total = records.length;
  const recommended = records.filter((r) => Boolean(r.recommended));
  const fixed = records.filter((r) => r.verification_result === 'FIXED');
  const notFixed = records.filter((r) => r.verification_result === 'NOT_FIXED');
  const regression = records.filter((r) => r.verification_result === 'REGRESSION');
  const manual = records.filter((r) => r.fix_type === 'manual' || r.verification_result === 'MANUAL');

  const truePositives = recommended.filter((r) => r.verification_result === 'FIXED').length;
  const falsePositives = recommended.filter((r) => r.verification_result !== 'FIXED').length;
  const falseNegatives = fixed.filter((r) => !r.recommended).length;

  const precision = recommended.length > 0 ? truePositives / recommended.length : 1;
  const recall = fixed.length > 0 ? truePositives / fixed.length : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    totalEvaluated: total,
    recommendedCount: recommended.length,
    fixedCount: fixed.length,
    notFixedCount: notFixed.length,
    regressionCount: regression.length,
    manualCount: manual.length,
    truePositives,
    falsePositives,
    falseRecommendationRate:
      recommended.length > 0 ? Number((falsePositives / recommended.length).toFixed(4)) : 0,
    fixedRate: total > 0 ? Number((fixed.length / total).toFixed(4)) : 0,
    regressionRate: total > 0 ? Number((regression.length / total).toFixed(4)) : 0,
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    falseNegatives,
  };
}

export function computeCalibrationMetrics(
  records = [],
  { autoThreshold = 0.75, reviewThreshold = 0.5, bins = 5 } = {},
) {
  const scored = records.filter((r) => typeof r.confidence === 'number' && !Number.isNaN(r.confidence));
  const n = scored.length;
  if (n === 0) {
    return {
      sampleSize: 0,
      brierScore: 0,
      ece: 0,
      autoRecommendAccuracy: 1,
      falseAutoRecommendRate: 0,
      humanReviewRate: 0,
      buckets: [],
    };
  }

  let brierSum = 0;
  for (const r of scored) {
    const y = r.verification_result === 'FIXED' ? 1 : 0;
    brierSum += Math.pow(r.confidence - y, 2);
  }

  const bucketList = Array.from({ length: bins }, (_, idx) => ({
    range: `${(idx / bins).toFixed(2)}-${((idx + 1) / bins).toFixed(2)}`,
    items: [],
  }));

  for (const r of scored) {
    const idx = Math.min(bins - 1, Math.max(0, Math.floor(r.confidence * bins)));
    bucketList[idx].items.push(r);
  }

  let ece = 0;
  const buckets = bucketList.map((b) => {
    const count = b.items.length;
    if (count === 0) {
      return { range: b.range, count: 0, avgConfidence: 0, empiricalAccuracy: 0 };
    }
    const avgConfidence = b.items.reduce((s, x) => s + x.confidence, 0) / count;
    const empiricalAccuracy =
      b.items.filter((x) => x.verification_result === 'FIXED').length / count;
    ece += (count / n) * Math.abs(empiricalAccuracy - avgConfidence);
    return {
      range: b.range,
      count,
      avgConfidence: Number(avgConfidence.toFixed(4)),
      empiricalAccuracy: Number(empiricalAccuracy.toFixed(4)),
    };
  });

  const autoItems = scored.filter((r) => r.confidence >= autoThreshold);
  const autoCorrect = autoItems.filter((r) => r.verification_result === 'FIXED').length;
  const autoFalse = autoItems.length - autoCorrect;
  const reviewItems = scored.filter((r) => r.confidence < reviewThreshold);

  return {
    sampleSize: n,
    brierScore: Number((brierSum / n).toFixed(4)),
    ece: Number(ece.toFixed(4)),
    autoRecommendCount: autoItems.length,
    autoRecommendAccuracy:
      autoItems.length > 0 ? Number((autoCorrect / autoItems.length).toFixed(4)) : 1,
    falseAutoRecommendRate:
      autoItems.length > 0 ? Number((autoFalse / autoItems.length).toFixed(4)) : 0,
    humanReviewCount: reviewItems.length,
    humanReviewRate: Number((reviewItems.length / n).toFixed(4)),
    buckets,
  };
}

export function computeCohenKappa(ratingsA = [], ratingsB = []) {
  const n = Math.min(ratingsA.length, ratingsB.length);
  if (n === 0) {
    return { n: 0, percentAgreement: 1, expectedAgreement: 1, kappa: 1, labels: [], matrix: {} };
  }

  const labels = Array.from(new Set([...ratingsA.slice(0, n), ...ratingsB.slice(0, n)])).sort();
  const matrix = {};
  for (const a of labels) {
    matrix[a] = {};
    for (const b of labels) matrix[a][b] = 0;
  }

  let agreed = 0;
  const countA = {};
  const countB = {};
  for (const label of labels) {
    countA[label] = 0;
    countB[label] = 0;
  }

  for (let i = 0; i < n; i++) {
    const a = ratingsA[i];
    const b = ratingsB[i];
    matrix[a][b] = (matrix[a][b] || 0) + 1;
    countA[a] += 1;
    countB[b] += 1;
    if (a === b) agreed += 1;
  }

  const po = agreed / n;
  let pe = 0;
  for (const label of labels) {
    pe += (countA[label] / n) * (countB[label] / n);
  }

  const kappa = pe === 1 ? 1 : (po - pe) / (1 - pe);

  return {
    n,
    percentAgreement: Number(po.toFixed(4)),
    expectedAgreement: Number(pe.toFixed(4)),
    kappa: Number(kappa.toFixed(4)),
    labels,
    matrix,
  };
}

export function toCsv(rows = []) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escapeCsv = (val) => {
    const s = String(val ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCsv(row[h])).join(',')),
  ].join('\n');
}
