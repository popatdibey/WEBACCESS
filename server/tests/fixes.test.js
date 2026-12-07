import { generateContrastFix } from '../src/services/fixes/ruleFixes/contrastFix.js';
import { generateLabelFix } from '../src/services/fixes/ruleFixes/labelFix.js';
import { generateButtonNameFix } from '../src/services/fixes/ruleFixes/buttonNameFix.js';
import { generateLangFix } from '../src/services/fixes/ruleFixes/langFix.js';
import { generateTitleFix } from '../src/services/fixes/ruleFixes/titleFix.js';
import { generateFixForViolation } from '../src/services/fixes/fixEngine.js';
import { contrastRatio } from '../src/utils/contrast.js';

describe('WebAccess Phase 3 Rule-Based Fixes', () => {
  test('contrastFix updates inline color to meet >= 4.5:1 ratio', () => {
    const fix = generateContrastFix(
      {
        rule_id: 'color-contrast',
        selector: 'a.more-info',
        html_snippet: '<a class="more-info" style="color: #8b949e; background-color: #ffffff">More</a>',
      },
      { foregroundColor: '#8b949e', backgroundColor: '#ffffff' },
    );

    expect(fix.fix_type).toBe('rule');
    expect(fix.patch.action).toBe('setStyle');
    expect(fix.patch.property).toBe('color');
    expect(contrastRatio(fix.patch.value, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(fix.fixed_code).toContain(fix.patch.value);
    expect(fix.diff).toContain('--- a/');
  });

  test('labelFix derives aria-label from placeholder, name, or id', () => {
    const fromPlaceholder = generateLabelFix({
      rule_id: 'label',
      selector: '#email',
      html_snippet: '<input id="email" type="email" placeholder="Work email">',
    });
    expect(fromPlaceholder.patch.value).toBe('Work email');
    expect(fromPlaceholder.fixed_code).toContain('aria-label="Work email"');

    const fromName = generateLabelFix({
      rule_id: 'label',
      selector: 'input[name="card_number"]',
      html_snippet: '<input type="text" name="card_number">',
    });
    expect(fromName.patch.value).toBe('Card number');
    expect(fromName.fixed_code).toContain('aria-label="Card number"');
  });

  test('buttonNameFix derives accessible label from icon class or id', () => {
    const fromIcon = generateButtonNameFix({
      rule_id: 'button-name',
      selector: 'button.icon-btn',
      html_snippet: '<button class="icon-btn"><span class="fa-search"></span></button>',
    });
    expect(fromIcon.patch.value).toBe('Search');
    expect(fromIcon.fixed_code).toContain('aria-label="Search"');

    const fromId = generateButtonNameFix({
      rule_id: 'button-name',
      selector: '#closeDialogBtn',
      html_snippet: '<button id="closeDialogBtn"></button>',
    });
    expect(fromId.patch.value).toBe('Close Dialog Btn');
  });

  test('langFix sets lang="en" on root html tag', () => {
    const fix = generateLangFix({
      rule_id: 'html-has-lang',
      selector: 'html',
      html_snippet: '<html>',
    });
    expect(fix.patch).toEqual({
      selector: 'html',
      action: 'setAttribute',
      attribute: 'lang',
      value: 'en',
    });
    expect(fix.fixed_code).toContain('lang="en"');
  });

  test('titleFix creates <title> from main heading context', () => {
    const fix = generateTitleFix(
      {
        rule_id: 'document-title',
        selector: 'html',
        html_snippet: '<head><meta charset="utf-8"></head>',
      },
      { h1Text: 'Accessible Checkout Portal' },
    );
    expect(fix.patch.action).toBe('setTitle');
    expect(fix.patch.value).toBe('Accessible Checkout Portal');
    expect(fix.fixed_code).toContain('<title>Accessible Checkout Portal</title>');
  });

  test('fixEngine returns guidance-only manual fix for keyboard and focus rules', async () => {
    const kbFix = await generateFixForViolation({
      rule_id: 'keyboard-trap',
      selector: '#trap',
      html_snippet: '<button id="trap">Trap</button>',
    });
    expect(kbFix.fix_type).toBe('manual');
    expect(kbFix.patch).toBeNull();
    expect(kbFix.explanation.toLowerCase()).toContain('tab');

    const focusFix = await generateFixForViolation({
      rule_id: 'focus-visible-missing',
      selector: '#btn',
      html_snippet: '<button id="btn">Go</button>',
    });
    expect(focusFix.fix_type).toBe('manual');
    expect(focusFix.explanation).toContain(':focus-visible');
  });
});
