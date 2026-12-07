import * as cheerio from 'cheerio';
import { ask, Type } from '../../ai/llmClient.js';
import { fetchImageForVision } from '../../ai/visionClient.js';
import { buildAltTextPrompt } from '../../ai/prompts/altText.js';
import { validateAltText } from '../qualityCheck.js';
import { createUnifiedDiff } from '../../../utils/diff.js';

const ALT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    altText: { type: Type.STRING, description: 'Concise descriptive alternative text.' },
    isDecorative: { type: Type.BOOLEAN, description: 'True only if image is purely decorative.' },
    reasoning: { type: Type.STRING, description: 'Brief explanation of why this alt text fits context.' },
  },
  required: ['altText', 'isDecorative', 'reasoning'],
};

export async function generateAltTextFix(violation, context = {}, deps = {}) {
  const askFn = deps.askFn || ask;
  const visionFn = deps.visionFn || fetchImageForVision;

  const original = violation.html_snippet || '<img />';
  const selector = violation.selector || 'img';
  const $ = cheerio.load(original, null, false);
  const el = $.root().children().first();
  const imageSrc = context.imageSrc || el.attr('src') || '';

  const imagePayload = await visionFn(imageSrc, context.pageUrl || '').catch(() => null);

  let lastCandidate = null;
  let lastReason = '';
  let regenerated = false;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt = buildAltTextPrompt({
        violation,
        context: { ...context, imageSrc },
        retryFeedback: attempt === 2 ? lastReason : '',
      });

      const response = await askFn({
        system: prompt.system,
        user: prompt.user,
        image: imagePayload,
        responseSchema: ALT_RESPONSE_SCHEMA,
        requiredKeys: ['altText', 'isDecorative'],
      });

      const candidateAlt = String(response.altText ?? '').trim();
      const isDecorative = Boolean(response.isDecorative);
      const check = validateAltText(candidateAlt, { imageSrc, isDecorative });

      if (check.valid) {
        el.attr('alt', isDecorative ? '' : candidateAlt);
        const fixed = $.html();
        return {
          fix_type: 'llm',
          selector,
          original_code: original,
          fixed_code: fixed,
          diff: createUnifiedDiff(original, fixed, selector),
          patch: {
            selector,
            action: 'setAttribute',
            attribute: 'alt',
            value: isDecorative ? '' : candidateAlt,
          },
          explanation: response.reasoning || `Generated descriptive alt text: "${candidateAlt}".`,
          qualityCheckPassed: true,
          needsHumanReview: false,
          regenerated: attempt === 2,
          hasVisionContext: Boolean(imagePayload),
        };
      }

      lastCandidate = candidateAlt;
      lastReason = check.reason;
      regenerated = true;
    } catch (err) {
      lastReason = err.message;
      break;
    }
  }

  // Quality check failed twice or LLM unavailable -> route to human review queue
  return {
    fix_type: 'llm',
    selector,
    original_code: original,
    fixed_code: original,
    diff: '',
    patch: null,
    explanation: `Requires human review (${lastReason || 'quality check rejected generated alt text'})${
      lastCandidate ? `; last candidate: "${lastCandidate}"` : ''
    }.`,
    qualityCheckPassed: false,
    needsHumanReview: true,
    regenerated,
    hasVisionContext: Boolean(imagePayload),
  };
}
