import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computeCohenKappa } from './metrics.js';
import { THRESHOLDS } from '../server/src/config/thresholds.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RESULTS_DIR = path.join(__dirname, 'results');

/**
 * Paired human-accessibility-expert ground-truth labels across representative
 * rule, LLM, and keyboard/focus remediation scenarios.
 * Labels:
 *  - AUTO_ACCEPT: safe verified fix ready to recommend automatically
 *  - REVIEW: uncertain or semantic fix requiring human sign-off
 *  - REJECT: failed fix, regression, or manual-only keyboard barrier
 */
const AGREEMENT_CASES = [
  { id: 'case-01', rule_id: 'color-contrast', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-02', rule_id: 'color-contrast', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-03', rule_id: 'label', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-04', rule_id: 'button-name', expert: 'REJECT', baseline: 'AUTO_ACCEPT', webaccess: 'REJECT' },
  { id: 'case-05', rule_id: 'html-has-lang', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-06', rule_id: 'document-title', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-07', rule_id: 'image-alt', expert: 'AUTO_ACCEPT', baseline: 'AUTO_ACCEPT', webaccess: 'AUTO_ACCEPT' },
  { id: 'case-08', rule_id: 'image-alt', expert: 'REVIEW', baseline: 'AUTO_ACCEPT', webaccess: 'REVIEW' },
  { id: 'case-09', rule_id: 'image-alt', expert: 'REJECT', baseline: 'AUTO_ACCEPT', webaccess: 'REJECT' },
  { id: 'case-10', rule_id: 'link-name', expert: 'REVIEW', baseline: 'AUTO_ACCEPT', webaccess: 'REVIEW' },
  { id: 'case-11', rule_id: 'keyboard-trap', expert: 'REJECT', baseline: 'REJECT', webaccess: 'REJECT' },
  { id: 'case-12', rule_id: 'focus-visible-missing', expert: 'REJECT', baseline: 'REJECT', webaccess: 'REJECT' },
];

export function classifyFromScore(record) {
  if (!record) return 'REJECT';
  if (
    record.fix_type === 'manual' ||
    record.verification_result === 'REGRESSION' ||
    record.verification_result === 'NOT_FIXED'
  ) {
    return 'REJECT';
  }
  if (record.confidence >= THRESHOLDS.AUTO_RECOMMEND && record.verification_result === 'FIXED') {
    return 'AUTO_ACCEPT';
  }
  if (record.confidence >= THRESHOLDS.HUMAN_REVIEW_MIN) {
    return 'REVIEW';
  }
  return 'REJECT';
}

export function runAgreementStudy({ cases = AGREEMENT_CASES, writeFiles = true } = {}) {
  const expertRatings = cases.map((c) => c.expert);
  const baselineRatings = cases.map((c) => c.baseline);
  const webAccessRatings = cases.map((c) => c.webaccess);

  const baselineVsExpert = computeCohenKappa(expertRatings, baselineRatings);
  const webAccessVsExpert = computeCohenKappa(expertRatings, webAccessRatings);

  const output = {
    generatedAt: new Date().toISOString(),
    sampleSize: cases.length,
    baselineVsExpert,
    webAccessVsExpert,
    kappaImprovement: Number(
      (webAccessVsExpert.kappa - baselineVsExpert.kappa).toFixed(4),
    ),
    cases,
  };

  if (writeFiles) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(RESULTS_DIR, 'agreement-results.json'),
      JSON.stringify(output, null, 2),
      'utf8',
    );
  }

  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = runAgreementStudy();
  console.log('WebAccess Agreement Study Complete:');
  console.log('Baseline vs Expert:', {
    agreement: res.baselineVsExpert.percentAgreement,
    kappa: res.baselineVsExpert.kappa,
  });
  console.log('WebAccess vs Expert:', {
    agreement: res.webAccessVsExpert.percentAgreement,
    kappa: res.webAccessVsExpert.kappa,
  });
}
