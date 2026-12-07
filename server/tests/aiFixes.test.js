import fs from 'fs';
import path from 'path';
import { validateAltText, validateLinkText } from '../src/services/fixes/qualityCheck.js';
import { generateAltTextFix } from '../src/services/fixes/llmFixes/altTextFix.js';
import { generateLinkTextFix } from '../src/services/fixes/llmFixes/linkTextFix.js';
import {
  generateFixForViolation,
  explainViolationWithLlm,
} from '../src/services/fixes/fixEngine.js';
import { verifyFix } from '../src/services/verification/verifier.js';
import { ask } from '../src/services/ai/llmClient.js';

describe('WebAccess Phase 5 AI Layer & Quality Checks', () => {
  test('qualityCheck rejects generic alt words, prefixes, and filenames while allowing descriptive text', () => {
    expect(validateAltText('image').valid).toBe(false);
    expect(validateAltText('photo').valid).toBe(false);
    expect(validateAltText('picture').valid).toBe(false);
    expect(validateAltText('person').valid).toBe(false);
    expect(validateAltText('Image of a team meeting').valid).toBe(false);
    expect(validateAltText('IMG_4021.jpg').valid).toBe(false);
    expect(
      validateAltText('hero banner', { imageSrc: 'https://example.com/assets/hero-banner.png' })
        .valid,
    ).toBe(false);

    expect(
      validateAltText('Engineering team reviewing wireframe sketches around a conference table')
        .valid,
    ).toBe(true);
    expect(validateAltText('', { isDecorative: true }).valid).toBe(true);
  });

  test('qualityCheck rejects vague link text and accepts specific destination descriptions', () => {
    expect(validateLinkText('Click here').valid).toBe(false);
    expect(validateLinkText('Read more').valid).toBe(false);
    expect(validateLinkText('Learn more').valid).toBe(false);
    expect(validateLinkText('Download Q4 Accessibility Compliance Report').valid).toBe(true);
  });

  test('altTextFix regenerates once on generic output and returns verified diff on retry', async () => {
    let calls = 0;
    const mockAsk = async ({ user }) => {
      calls += 1;
      if (calls === 1) {
        return { altText: 'image', isDecorative: false, reasoning: 'Too generic' };
      }
      expect(user).toContain('previous suggestion was rejected');
      return {
        altText: 'Solar panel array mounted on a sloped suburban roof',
        isDecorative: false,
        reasoning: 'Describes the photo in context',
      };
    };

    const fix = await generateAltTextFix(
      {
        rule_id: 'image-alt',
        selector: '#solar-hero',
        html_snippet: '<img id="solar-hero" src="/solar.jpg">',
      },
      { pageTitle: 'Clean Energy', nearestHeading: 'Residential Solar' },
      { askFn: mockAsk, visionFn: async () => null },
    );

    expect(calls).toBe(2);
    expect(fix.fix_type).toBe('llm');
    expect(fix.qualityCheckPassed).toBe(true);
    expect(fix.needsHumanReview).toBe(false);
    expect(fix.regenerated).toBe(true);
    expect(fix.patch).toEqual({
      selector: '#solar-hero',
      action: 'setAttribute',
      attribute: 'alt',
      value: 'Solar panel array mounted on a sloped suburban roof',
    });
    expect(fix.fixed_code).toContain('alt="Solar panel array mounted on a sloped suburban roof"');
  });

  test('altTextFix routes to human review after two failed quality checks or LLM failure', async () => {
    let calls = 0;
    const alwaysBadAsk = async () => {
      calls += 1;
      return { altText: calls === 1 ? 'photo' : 'IMG_9912.png', isDecorative: false, reasoning: '' };
    };

    const rejectedFix = await generateAltTextFix(
      {
        rule_id: 'image-alt',
        selector: '#team-img',
        html_snippet: '<img id="team-img" src="/team.jpg">',
      },
      {},
      { askFn: alwaysBadAsk, visionFn: async () => null },
    );

    expect(calls).toBe(2);
    expect(rejectedFix.qualityCheckPassed).toBe(false);
    expect(rejectedFix.needsHumanReview).toBe(true);
    expect(rejectedFix.patch).toBeNull();
    expect(rejectedFix.explanation).toContain('Requires human review');

    const errorFix = await generateAltTextFix(
      {
        rule_id: 'image-alt',
        selector: '#team-img',
        html_snippet: '<img id="team-img" src="/team.jpg">',
      },
      {},
      {
        askFn: async () => {
          throw new Error('Missing API key');
        },
        visionFn: async () => null,
      },
    );
    expect(errorFix.needsHumanReview).toBe(true);
    expect(errorFix.patch).toBeNull();
  });

  test('linkTextFix regenerates vague suggestions and outputs setText patch', async () => {
    let calls = 0;
    const mockAsk = async () => {
      calls += 1;
      if (calls === 1) {
        return { linkText: 'Read more', reasoning: 'Vague' };
      }
      return {
        linkText: 'Compare WebAccess Enterprise Pricing Tiers',
        reasoning: 'Specific destination label',
      };
    };

    const fix = await generateLinkTextFix(
      {
        rule_id: 'link-name',
        selector: '#pricing-link',
        html_snippet: '<a id="pricing-link" href="/pricing">Click here</a>',
      },
      { nearestHeading: 'Plans and Pricing' },
      { askFn: mockAsk },
    );

    expect(calls).toBe(2);
    expect(fix.qualityCheckPassed).toBe(true);
    expect(fix.regenerated).toBe(true);
    expect(fix.patch).toEqual({
      selector: '#pricing-link',
      action: 'setText',
      value: 'Compare WebAccess Enterprise Pricing Tiers',
    });
    expect(fix.fixed_code).toContain('Compare WebAccess Enterprise Pricing Tiers');
  });

  test('fixEngine routes image-alt to LLM fixer and Playwright verifier confirms FIXED on missing-alt.html', async () => {
    const html = fs.readFileSync(
      path.resolve(process.cwd(), 'evaluation', 'test-pages', 'missing-alt.html'),
      'utf8',
    );
    const violation = {
      rule_id: 'image-alt',
      selector: '#hero-product-img',
      html_snippet:
        '<img id="hero-product-img" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" width="320" height="200" />',
    };

    const fix = await generateFixForViolation(
      violation,
      { nearestHeading: 'Winter Trail Running Shoes' },
      {
        llmDeps: {
          askFn: async () => ({
            altText: 'Waterproof trail running shoes gripping wet alpine rock path',
            isDecorative: false,
            reasoning: 'Describes product image using heading and section context',
          }),
          visionFn: async () => null,
        },
      },
    );

    expect(fix.fix_type).toBe('llm');
    expect(fix.qualityCheckPassed).toBe(true);

    const verification = await verifyFix({ html, violation, fix });
    expect(verification.applied).toBe(true);
    expect(verification.verification_result).toBe('FIXED');
    expect(verification.recommended).toBe(true);
    expect(verification.newViolations).toHaveLength(0);
  }, 20000);

  test('explainViolationWithLlm and llmClient enforce real configuration without fabricating output', async () => {
    const explanation = await explainViolationWithLlm(
      {
        rule_id: 'image-alt',
        wcag_criterion: '1.1.1',
        severity: 'critical',
        selector: '#hero',
        html_snippet: '<img id="hero" src="/hero.jpg">',
      },
      { pageTitle: 'Home' },
      {
        askFn: async () => ({
          explanation: 'Image lacks an alternative text description.',
          affectedUsers: 'Screen reader users',
          blockedFunction: 'Understanding hero graphic content',
        }),
      },
    );

    expect(explanation.affectedUsers).toBe('Screen reader users');

    await expect(
      ask({
        system: 'sys',
        user: 'usr',
        provider: 'gemini',
        apiKey: '',
      }),
    ).rejects.toThrow(/not configured/i);
  });
});
