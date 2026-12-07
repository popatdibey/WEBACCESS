import { isAllowedPublicUrl } from '../../middleware/validateUrl.js';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);

/**
 * Resolves an image src (data URI or public HTTP/HTTPS URL) into base64 for optional vision prompts.
 * Skips private/loopback URLs and oversized assets cleanly.
 */
export async function fetchImageForVision(imageSrc, pageUrl = '') {
  if (!imageSrc || typeof imageSrc !== 'string') return null;
  const trimmed = imageSrc.trim();

  if (trimmed.startsWith('data:image/')) {
    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(trimmed);
    if (!match) return null;
    const mimeType = match[1].toLowerCase();
    if (!ALLOWED_MIME.has(mimeType)) return null;
    // Skip tiny 1x1 tracking/placeholder GIFs from vision payload
    if (match[2].length < 120) return null;
    return { mimeType, data: match[2] };
  }

  let resolvedUrl;
  try {
    resolvedUrl = pageUrl ? new URL(trimmed, pageUrl).toString() : new URL(trimmed).toString();
  } catch {
    return null;
  }

  if (!isAllowedPublicUrl(resolvedUrl).valid) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(resolvedUrl, { signal: controller.signal });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_MIME.has(contentType)) return null;
    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
      return null;
    }
    return {
      mimeType: contentType === 'image/jpg' ? 'image/jpeg' : contentType,
      data: Buffer.from(arrayBuffer).toString('base64'),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
