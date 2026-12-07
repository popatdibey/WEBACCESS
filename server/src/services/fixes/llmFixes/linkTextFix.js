import * as cheerio from 'cheerio';
import { ask, Type } from '../../ai/llmClient.js';
import { buildLinkTextPrompt } from '../../ai/prompts/linkText.js';
import { validateLinkText } from '../qualityCheck.js';
import { createUnifiedDiff } from '../../../utils/diff.js';

const LINK_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    linkText: { type: Type.STRING, description: 'Specific descriptive link text.' },
    reasoning: { type: Type.STRING, description: 'Brief justification.' },
  },
  required: ['linkText', 'reasoning'],
};

export async function generateLinkTextFix(violation, context = {}, deps = {}) {
  const askFn = deps.askFn || ask;
  const original = violation.html_snippet || '<a href="#">Click here</a>';
  const selector = violation.selector || 'a';
  const $ = cheerio.load(original, null, false);
  const el = $.root().children().first();

  let lastCandidate = '';
  let lastReason = '';
  let regenerated = false;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt = buildLinkTextPrompt({
        violation,
        context,
        retryFeedback: attempt === 2 ? lastReason : '',
      });

      const response = await askFn({
        system: prompt.system,
        user: prompt.user,
        responseSchema: LINK_RESPONSE_SCHEMA,
        requiredKeys: ['linkText'],
      });

      const candidateText = String(response.linkText ?? '').trim();
      const check = validateLinkText(candidateText);
      if (check.valid) {
        el.text(candidateText);
        const fixed = $.html();
        return {
          fix_type: 'llm',
          selector,
          original_code: original,
          fixed_code: fixed,
          diff: createUnifiedDiff(original, fixed, selector),
          patch: {
            selector,
            action: 'setText',
            value: candidateText,
          },
          explanation: response.reasoning || `Replaced vague link copy with "${candidateText}".`,
          qualityCheckPassed: true,
          needsHumanReview: false,
          regenerated: attempt === 2,
        };
      }

      lastCandidate = candidateText;
      lastReason = check.reason;
      regenerated = true;
    } catch (err) {
      lastReason = err.message;
      break;
    }
  }

  return {
    fix_type: 'llm',
    selector,
    original_code: original,
    fixed_code: original,
    diff: '',
    patch: null,
    explanation: `Requires human review (${lastReason || 'could not generate descriptive link text'})${
      lastCandidate ? `; last candidate: "${lastCandidate}"` : ''
    }.`,
    qualityCheckPassed: false,
    needsHumanReview: true,
    regenerated,
  };
}
