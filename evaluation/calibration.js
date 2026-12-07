import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computeCalibrationMetrics, toCsv } from './metrics.js';
import { THRESHOLDS } from '../server/src/config/thresholds.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RESULTS_DIR = path.join(__dirname, 'results');

const DEFAULT_CALIBRATION_FIXTURES = [
  { rule_id: 'color-contrast', fix_type: 'rule', verification_result: 'FIXED', confidence: 0.91 },
  { rule_id: 'label', fix_type: 'rule', verification_result: 'FIXED', confidence: 0.94 },
  { rule_id: 'button-name', fix_type: 'rule', verification_result: 'FIXED', confidence: 0.90 },
  { rule_id: 'html-has-lang', fix_type: 'rule', verification_result: 'FIXED', confidence: 0.95 },
  { rule_id: 'document-title', fix_type: 'rule', verification_result: 'FIXED', confidence: 0.89 },
  { rule_id: 'image-alt', fix_type: 'llm', verification_result: 'FIXED', confidence: 0.80 },
  { rule_id: 'image-alt', fix_type: 'llm', verification_result: 'FIXED', confidence: 0.68 },
  { rule_id: 'link-name', fix_type: 'llm', verification_result: 'FIXED', confidence: 0.64 },
  { rule_id: 'image-alt', fix_type: 'llm', verification_result: 'NOT_FIXED', confidence: 0.34 },
  { rule_id: 'button-name', fix_type: 'llm', verification_result: 'REGRESSION', confidence: 0.24 },
  { rule_id: 'keyboard-trap', fix_type: 'manual', verification_result: 'MANUAL', confidence: 0.30 },
  { rule_id: 'focus-visible-missing', fix_type: 'manual', verification_result: 'MANUAL', confidence: 0.30 },
];

export function runCalibrationStudy({ records = null, writeFiles = true } = {}) {
  let dataset = records;
  const ablationPath = path.join(RESULTS_DIR, 'ablation-results.json');
  if (!dataset && fs.existsSync(ablationPath)) {
    const ablation = JSON.parse(fs.readFileSync(ablationPath, 'utf8'));
    dataset = ablation?.records?.webaccess_full || null;
  }
  if (!dataset || dataset.length === 0) {
    dataset = DEFAULT_CALIBRATION_FIXTURES;
  }

  const autoCandidates = [0.65, 0.7, 0.75, 0.8, 0.85];
  const reviewCandidates = [0.4, 0.45, 0.5, 0.55, 0.6];

  const grid = [];
  for (const autoThreshold of autoCandidates) {
    for (const reviewThreshold of reviewCandidates) {
      if (reviewThreshold >= autoThreshold) continue;
      const metrics = computeCalibrationMetrics(dataset, {
        autoThreshold,
        reviewThreshold,
      });
      grid.push({
        autoThreshold,
        reviewThreshold,
        ...metrics,
        isActiveConfig:
          autoThreshold === THRESHOLDS.AUTO_RECOMMEND &&
          reviewThreshold === THRESHOLDS.HUMAN_REVIEW_MIN,
      });
    }
  }

  const activeConfigMetrics = computeCalibrationMetrics(dataset, {
    autoThreshold: THRESHOLDS.AUTO_RECOMMEND,
    reviewThreshold: THRESHOLDS.HUMAN_REVIEW_MIN,
  });

  const output = {
    generatedAt: new Date().toISOString(),
    activeThresholds: THRESHOLDS,
    sampleSize: dataset.length,
    activeConfigMetrics,
    thresholdGrid: grid,
  };

  if (writeFiles) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(RESULTS_DIR, 'calibration-results.json'),
      JSON.stringify(output, null, 2),
      'utf8',
    );
    fs.writeFileSync(
      path.join(RESULTS_DIR, 'calibration-summary.csv'),
      toCsv(
        grid.map((row) => ({
          autoThreshold: row.autoThreshold,
          reviewThreshold: row.reviewThreshold,
          brierScore: row.brierScore,
          ece: row.ece,
          autoRecommendCount: row.autoRecommendCount,
          autoRecommendAccuracy: row.autoRecommendAccuracy,
          falseAutoRecommendRate: row.falseAutoRecommendRate,
          humanReviewRate: row.humanReviewRate,
          isActiveConfig: row.isActiveConfig,
        })),
      ),
      'utf8',
    );
  }

  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = runCalibrationStudy();
  console.log('WebAccess Threshold Calibration Complete:', res.activeConfigMetrics);
}
