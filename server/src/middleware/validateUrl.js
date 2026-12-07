import net from 'net';

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

function isPrivateIp172(hostname) {
  if (!hostname.startsWith('172.')) return false;
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;
  const second = Number(parts[1]);
  return second >= 16 && second <= 31;
}

export function isAllowedPublicUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { valid: false, reason: 'URL is required' };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Invalid URL format' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Only http:// and https:// URLs are supported' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');
  if (
    PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname)) ||
    isPrivateIp172(hostname) ||
    (net.isIP(hostname) && (hostname === '::1' || hostname.startsWith('127.')))
  ) {
    return { valid: false, reason: 'Private or loopback hostnames are not permitted' };
  }

  return { valid: true, url: parsed.toString(), origin: parsed.origin };
}

export function validateUrl(req, res, next) {
  const result = isAllowedPublicUrl(req.body?.url);
  if (!result.valid) {
    return res.status(400).json({ error: result.reason, code: 'INVALID_URL' });
  }
  req.validatedUrl = result.url;
  req.validatedOrigin = result.origin;
  next();
}
