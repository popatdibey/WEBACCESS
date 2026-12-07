import fs from 'fs';
import path from 'path';
import { applyFixToHtml } from '../src/services/verification/applyFix.js';
import { compareResults } from '../src/services/verification/compareResults.js';
import { verifyFix, verifyFixesForPage } from '../src/services/verification/verifier.js';
import { generateContrastFix } from '../src/services/fixes/ruleFixes/contrastFix.js';
import { generateLabelFix } from '../src/services/fixes/ruleFixes/labelFix.js';
import { generateLangFix } from '../src/services/fixes/ruleFixes/langFix.js';
import { generateTitleFix } from '../src/services/fixes/ruleFixes/titleFix.js';

function loadPlantedPage(filename) {
  return fs.readFileSync(
    path.resolve(process.cwd(), 'evaluation', 'test-pages', filename),
    'utf8',
  );
}

describe('WebAccess Phase 4 Verification Loop', () => {
  test('compareResults accurately classifies FIXED, NOT_FIXED, and REGRESSION', () => {
    const target = { rule_id: 'color-contrast', selector: '#muted-summary' };
    const before = [
      { rule_id: 'color-contrast', selector: '#muted-summary' },
      { rule_id: 'label', selector: '#email' },
    ];

    const fixedRes = compareResults(target, before, [{ rule_id: 'label', selector: '#email' }]);
    expect(fixedRes.verification_result).toBe('FIXED');
    expect(fixedRes.recommended).toBe(true);

    const notFixedRes = compareResults(target, before, before);
    expect(notFixedRes.verification_result).toBe('NOT_FIXED');
    expect(notFixedRes.recommended).toBe(false);

    const regressionRes = compareResults(target, before, [
      { rule_id: 'label', selector: '#email' },
      { rule_id: 'button-name', selector: '#new-btn' },
    ]);
    expect(regressionRes.verification_result).toBe('REGRESSION');
    expect(regressionRes.recommended).toBe(false);
    expect(regressionRes.newViolations).toHaveLength(1);
  });

  test('applyFixToHtml patches an isolated HTML copy without mutating original', () => {
    const html = loadPlantedPage('no-labels.html');
    const fix = generateLabelFix({
      rule_id: 'label',
      selector: '#card-number',
      html_snippet: '<input id="card-number" name="card_number" type="text" />',
    });

    const patched = applyFixToHtml(html, fix);
    expect(html).not.toContain('aria-label="Card number"');
    expect(patched).toContain('aria-label="Card number"');
  });

  test('FIXED example: contrastFix on low-contrast.html removes violation with zero regressions', async () => {
    const html = loadPlantedPage('low-contrast.html');
    const violation = {
      rule_id: 'color-contrast',
      selector: '#muted-summary',
      html_snippet:
        '<p id="muted-summary" style="color: #8b949e; background-color: #ffffff;">Review key findings</p>',
    };
    const fix = generateContrastFix(violation, {
      foregroundColor: '#8b949e',
      backgroundColor: '#ffffff',
    });

    const result = await verifyFix({ html, violation, fix });
    expect(result.applied).toBe(true);
    expect(result.verification_result).toBe('FIXED');
    expect(result.recommended).toBe(true);
    expect(result.afterTargetCount).toBe(0);
    expect(result.newViolations).toHaveLength(0);
  }, 20000);

  test('FIXED example: batch verification on no-labels.html and mixed-issues.html', async () => {
    const noLabelsHtml = loadPlantedPage('no-labels.html');
    const labelViolation = {
      id: 'v-label',
      rule_id: 'label',
      selector: '#card-number',
      html_snippet: '<input id="card-number" name="card_number" type="text" />',
    };
    const labelFix = { id: 'f-label', ...generateLabelFix(labelViolation) };

    const batch = await verifyFixesForPage(noLabelsHtml, [
      { violation: labelViolation, fix: labelFix },
    ]);
    expect(batch).toHaveLength(1);
    expect(batch[0].verification_result).toBe('FIXED');

    const mixedHtml = loadPlantedPage('mixed-issues.html');
    const langViolation = {
      id: 'v-lang',
      rule_id: 'html-has-lang',
      selector: 'html',
      html_snippet: '<html>',
    };
    const titleViolation = {
      id: 'v-title',
      rule_id: 'document-title',
      selector: 'html',
      html_snippet: '<head></head>',
    };
    const mixedBatch = await verifyFixesForPage(mixedHtml, [
      { violation: langViolation, fix: { id: 'f-lang', ...generateLangFix(langViolation) } },
      {
        violation: titleViolation,
        fix: {
          id: 'f-title',
          ...generateTitleFix(titleViolation, { h1Text: 'Community Park Event Portal' }),
        },
      },
    ]);
    expect(mixedBatch.every((r) => r.verification_result === 'FIXED')).toBe(true);
  }, 20000);

  test('NOT_FIXED example: insufficient contrast change fails re-verification', async () => {
    const html = loadPlantedPage('low-contrast.html');
    const violation = {
      rule_id: 'color-contrast',
      selector: '#muted-summary',
      html_snippet: '<p id="muted-summary" style="color: #8b949e;">Review</p>',
    };
    // Insufficient contrast: #8a939e on #ffffff is still ~3.0:1 (< 4.5:1)
    const weakFix = {
      fix_type: 'rule',
      selector: '#muted-summary',
      patch: {
        selector: '#muted-summary',
        action: 'setStyle',
        property: 'color',
        value: '#8a939e',
      },
    };

    const result = await verifyFix({ html, violation, fix: weakFix });
    expect(result.verification_result).toBe('NOT_FIXED');
    expect(result.recommended).toBe(false);
    expect(result.afterTargetCount).toBe(1);
  }, 20000);

  test('REGRESSION example: removing button-name violation by injecting low-contrast text creates new violation', async () => {
    const html = loadPlantedPage('no-labels.html');
    const violation = {
      rule_id: 'button-name',
      selector: '#pay-submit-btn',
      html_snippet: '<button id="pay-submit-btn" type="submit"></button>',
    };
    // Fixes button-name by adding text, but introduces a brand new color-contrast violation!
    const regressiveFix = {
      fix_type: 'llm',
      selector: '#pay-submit-btn',
      patch: {
        selector: '#pay-submit-btn',
        action: 'replaceOuterHtml',
        value:
          '<button id="pay-submit-btn" type="submit" style="color: #cbd5e1; background-color: #ffffff; min-height: 44px;">Pay Now</button>',
      },
    };

    const result = await verifyFix({ html, violation, fix: regressiveFix });
    expect(result.verification_result).toBe('REGRESSION');
    expect(result.recommended).toBe(false);
    expect(result.afterTargetCount).toBe(0);
    expect(result.newViolations.some((v) => v.rule_id === 'color-contrast')).toBe(true);
  }, 20000);
});
