import {
  computeFixRateMetrics,
  computeCalibrationMetrics,
  computeCohenKappa,
  toCsv,
} from '../../evaluation/metrics.js';
import { runAblationStudy } from '../../evaluation/runAblation.js';
import { runCalibrationStudy } from '../../evaluation/calibration.js';
import { runAgreementStudy } from '../../evaluation/agreementStudy.js';

describe('WebAccess Phase 10 Evaluation & Metrics Suite', () => {
  test('metrics.js computes precision, calibration ECE/Brier, Cohen kappa, and CSV', () => {
    const records = [
      { recommended: true, verification_result: 'FIXED', confidence: 0.92, fix_type: 'rule' },
      { recommended: true, verification_result: 'REGRESSION', confidence: 0.78, fix_type: 'llm' },
      { recommended: false, verification_result: 'NOT_FIXED', confidence: 0.3, fix_type: 'llm' },
    ];
    const fixStats = computeFixRateMetrics(records);
    expect(fixStats.precision).toBe(0.5);
    expect(fixStats.falseRecommendationRate).toBe(0.5);
    expect(fixStats.regressionCount).toBe(1);

    const cal = computeCalibrationMetrics(records);
    expect(cal.sampleSize).toBe(3);
    expect(cal.brierScore).toBeGreaterThan(0);

    const kappaRes = computeCohenKappa(
      ['AUTO_ACCEPT', 'REVIEW', 'REJECT', 'AUTO_ACCEPT'],
      ['AUTO_ACCEPT', 'REVIEW', 'REJECT', 'AUTO_ACCEPT'],
    );
    expect(kappaRes.kappa).toBe(1);
    expect(kappaRes.percentAgreement).toBe(1);

    const csv = toCsv([{ arm: 'webaccess', precision: 1 }]);
    expect(csv).toContain('arm,precision');
    expect(csv).toContain('webaccess,1');
  });

  test('runAblationStudy proves WebAccess verified pipeline eliminates unverified false recommendations', async () => {
    const report = await runAblationStudy({ writeFiles: false });
    expect(report.fixturesCount).toBe(5);

    const baseline = report.armMetrics.baseline_unverified;
    const webaccess = report.armMetrics.webaccess_full;

    expect(baseline.falseRecommendationRate).toBeGreaterThan(0);
    expect(baseline.regressionCount + baseline.notFixedCount).toBeGreaterThan(0);
    expect(webaccess.precision).toBe(1);
    expect(webaccess.falseRecommendationRate).toBe(0);
    expect(webaccess.regressionCount).toBe(0);
  }, 45000);

  test('calibration and agreement studies compute threshold sweep and improved kappa', () => {
    const cal = runCalibrationStudy({ writeFiles: false });
    expect(cal.thresholdGrid.some((row) => row.isActiveConfig)).toBe(true);
    expect(cal.activeConfigMetrics.autoRecommendAccuracy).toBe(1);

    const agreement = runAgreementStudy({ writeFiles: false });
    expect(agreement.webAccessVsExpert.kappa).toBeGreaterThan(agreement.baselineVsExpert.kappa);
    expect(agreement.webAccessVsExpert.percentAgreement).toBe(1);
  });
});
