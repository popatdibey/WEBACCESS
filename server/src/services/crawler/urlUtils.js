const SKIPPED_SCHEMES = ['mailto:', 'tel:', 'javascript:', 'data:', 'blob:', 'sms:'];

const BINARY_EXTENSIONS = new Set([
  '.pdf', '.zip', '.tar', '.gz', '.rar', '.7z',
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.ico', '.avif',
  '.mp4', '.webm', '.mov', '.avi', '.mp3', '.wav', '.ogg',
  '.woff', '.woff2', '.ttf', '.eot', '.otf',
  '.css', '.js', '.mjs', '.map', '.json', '.xml', '.rss',
]);

export function shouldSkipUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('#')) return true;

  const lower = trimmed.toLowerCase();
  if (SKIPPED_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
    return true;
  }

  try {
    const parsed = new URL(trimmed, 'https://placeholder.invalid');
    const pathname = parsed.pathname.toLowerCase();
    const lastDot = pathname.lastIndexOf('.');
    if (lastDot !== -1) {
      const ext = pathname.slice(lastDot);
      if (BINARY_EXTENSIONS.has(ext)) {
        return true;
      }
    }
  } catch {
    return true;
  }

  return false;
}

export function normalizeUrl(rawUrl, baseUrl) {
  if (shouldSkipUrl(rawUrl)) return null;
  try {
    const parsed = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    parsed.hash = '';
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isSameOrigin(candidateUrl, rootOrigin) {
  try {
    const parsed = new URL(candidateUrl);
    return parsed.origin === rootOrigin;
  } catch {
    return false;
  }
}
