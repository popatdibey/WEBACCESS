import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

let cachedGeminiClient = null;

function getGeminiClient(apiKey) {
  if (!apiKey) {
    throw new Error('LLM API key is not configured (set GEMINI_API_KEY or LLM_API_KEY on the server).');
  }
  if (!cachedGeminiClient) {
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedGeminiClient;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripMarkdownJsonFence(raw = '') {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

function validateAgainstExpectedKeys(parsed, requiredKeys = []) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('LLM response JSON must be an object');
  }
  for (const key of requiredKeys) {
    if (!(key in parsed)) {
      throw new Error(`LLM response JSON missing required key "${key}"`);
    }
  }
  return parsed;
}

async function callGemini({ system, user, image, responseSchema, model, apiKey }) {
  const ai = getGeminiClient(apiKey);
  const parts = [];

  if (image?.data && image?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }
  parts.push({ text: user });

  const config = {
    systemInstruction: system,
    responseMimeType: 'application/json',
  };
  if (responseSchema) {
    config.responseSchema = responseSchema;
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config,
  });

  const text = (response.text || '').trim();
  if (!text) {
    throw new Error('Empty response returned from Gemini API');
  }
  return text;
}

async function callOpenAICompatible({ system, user, image, model, apiKey }) {
  if (!apiKey) {
    throw new Error('LLM_API_KEY is not configured for OpenAI-compatible provider.');
  }
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const content = image?.data && image?.mimeType
    ? [
        { type: 'text', text: user },
        { type: 'image_url', image_url: { url: `data:${image.mimeType};base64,${image.data}` } },
      ]
    : user;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    const err = new Error(`LLM HTTP ${res.status}: ${errText}`);
    err.status = res.status;
    throw err;
  }

  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('Empty response from OpenAI-compatible provider');
  }
  return text;
}

/**
 * Model-independent LLM ask() interface.
 * Reads LLM_PROVIDER, LLM_MODEL, and LLM_API_KEY (or GEMINI_API_KEY) from server env.
 * Retries transient errors with exponential backoff and returns validated JSON.
 */
export async function ask({
  system,
  user,
  image = null,
  responseSchema = null,
  requiredKeys = [],
  provider = env.llm.provider,
  model = env.llm.model,
  apiKey = env.llm.apiKey || process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '',
} = {}) {
  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const rawText =
        provider === 'gemini'
          ? await callGemini({ system, user, image, responseSchema, model, apiKey })
          : await callOpenAICompatible({ system, user, image, model, apiKey });

      const parsed = JSON.parse(stripMarkdownJsonFence(rawText));
      return validateAgainstExpectedKeys(parsed, requiredKeys);
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.statusCode;
      const isRetryable = status === 429 || (status >= 500 && status < 600);
      if (attempt < maxAttempts && isRetryable) {
        const delayMs = 300 * Math.pow(2, attempt - 1);
        logger.warn(`LLM transient error (attempt ${attempt}), retrying in ${delayMs}ms: ${err.message}`);
        await sleep(delayMs);
        continue;
      }
      break;
    }
  }

  throw lastError;
}

export { Type };
