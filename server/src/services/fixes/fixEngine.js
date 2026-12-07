import { generateContrastFix } from './ruleFixes/contrastFix.js';
import { generateLabelFix } from './ruleFixes/labelFix.js';
import { generateButtonNameFix } from './ruleFixes/buttonNameFix.js';
import { generateLangFix } from './ruleFixes/langFix.js';
import { generateTitleFix } from './ruleFixes/titleFix.js';
import { generateAltTextFix } from './llmFixes/altTextFix.js';
import { generateLinkTextFix } from './llmFixes/linkTextFix.js';
import { ask, Type } from '../ai/llmClient.js';
import { buildExplainViolationPrompt } from '../ai/prompts/explainViolation.js';

const MANUAL_GUIDANCE_RULES = {
  'keyboard-trap': {
    guidance:
      'Ensure Tab/Shift+Tab and Escape allow focus to exit the widget or modal, and avoid calling preventDefault() on Tab without moving focus out.',
  },
  'keyboard-unreachable': {
    guidance:
      'Replace clickable <div>/<span> elements with native <button> or <a href> elements, or add tabindex="0" and Enter/Space keydown handlers.',
  },
  'focus-visible-missing': {
    guidance:
      'Remove "outline: none" overrides or provide a high-contrast :focus-visible outline (e.g., outline: 2px solid #2dd4bf; outline-offset: 2px;).',
  },
};

export const RULE_FIXERS = {
  'color-contrast': generateContrastFix,
  label: generateLabelFix,
  'select-name': generateLabelFix,
  'button-name': generateButtonNameFix,
  'html-has-lang': generateLangFix,
  'html-lang-valid': generateLangFix,
  'document-title': generateTitleFix,
};

export const LLM_FIXERS = {
  'image-alt': generateAltTextFix,
  'link-name': generateLinkTextFix,
};

const EXPLAIN_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    explanation: { type: Type.STRING },
    affectedUsers: { type: Type.STRING },
    blockedFunction: { type: Type.STRING },
  },
  required: ['explanation', 'affectedUsers', 'blockedFunction'],
};

export async function explainViolationWithLlm(violation, context = {}, deps = {}) {
  const askFn = deps.askFn || ask;
  const prompt = buildExplainViolationPrompt({ violation, context });
  return askFn({
    system: prompt.system,
    user: prompt.user,
    responseSchema: EXPLAIN_RESPONSE_SCHEMA,
    requiredKeys: ['explanation', 'affectedUsers', 'blockedFunction'],
  });
}

/**
 * Generates a remediation suggestion for a violation.
 * Deterministic rules run first, manual guidance handles keyboard/focus,
 * and semantic rules (image-alt, link-name) route to the model-independent LLM layer.
 */
export async function generateFixForViolation(violation, context = {}, options = {}) {
  const ruleId = violation.rule_id;

  if (RULE_FIXERS[ruleId]) {
    return RULE_FIXERS[ruleId](violation, context);
  }

  if (MANUAL_GUIDANCE_RULES[ruleId]) {
    return {
      fix_type: 'manual',
      selector: violation.selector || '',
      original_code: violation.html_snippet || '',
      fixed_code: MANUAL_GUIDANCE_RULES[ruleId].guidance,
      diff: '',
      patch: null,
      explanation: MANUAL_GUIDANCE_RULES[ruleId].guidance,
    };
  }

  if (options.llmHandlers && options.llmHandlers[ruleId]) {
    return options.llmHandlers[ruleId](violation, context);
  }

  if (options.allowLlm !== false && LLM_FIXERS[ruleId]) {
    return LLM_FIXERS[ruleId](violation, context, options.llmDeps);
  }

  return null;
}
