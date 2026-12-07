const GENERIC_ALT_WORDS = new Set([
  'image',
  'photo',
  'picture',
  'pic',
  'graphic',
  'icon',
  'person',
  'logo',
  'banner',
  'img',
  'untitled',
  'placeholder',
  'screenshot',
  'avatar',
  'thumbnail',
  'spacer',
]);

const VAGUE_LINK_PHRASES = new Set([
  'click here',
  'here',
  'read more',
  'more',
  'learn more',
  'view more',
  'details',
  'more details',
  'link',
  'go',
  'continue',
  'this page',
]);

const FILENAME_EXT_RE = /\.(png|jpe?g|gif|svg|webp|avif|bmp|ico)$/i;
const CAMERA_FILENAME_RE = /^(img|dsc|pxl|screenshot)[_-]?\d+/i;
const REDUNDANT_PREFIX_RE = /^(image|photo|picture|graphic|screenshot)\s+of\b/i;

function extractBasename(imageSrc = '') {
  if (!imageSrc || imageSrc.startsWith('data:')) return '';
  try {
    const clean = imageSrc.split('?')[0].split('#')[0];
    const parts = clean.split('/');
    const file = parts[parts.length - 1] || '';
    return file.replace(FILENAME_EXT_RE, '').toLowerCase();
  } catch {
    return '';
  }
}

export function validateAltText(altText, { imageSrc = '', isDecorative = false } = {}) {
  if (isDecorative && altText === '') {
    return { valid: true, reason: '' };
  }

  if (typeof altText !== 'string') {
    return { valid: false, reason: 'Alt text must be a string' };
  }

  const trimmed = altText.trim();
  if (trimmed.length < 4) {
    return { valid: false, reason: 'Alt text is empty or too short (< 4 characters)' };
  }

  if (trimmed.length > 140) {
    return { valid: false, reason: 'Alt text exceeds 140 characters' };
  }

  const lower = trimmed.toLowerCase();
  if (GENERIC_ALT_WORDS.has(lower)) {
    return { valid: false, reason: `Generic placeholder word "${trimmed}" is not descriptive` };
  }

  if (REDUNDANT_PREFIX_RE.test(lower)) {
    return { valid: false, reason: 'Avoid redundant prefixes like "image of" or "photo of"' };
  }

  if (FILENAME_EXT_RE.test(lower) || CAMERA_FILENAME_RE.test(lower)) {
    return { valid: false, reason: 'Alt text appears to be a raw filename' };
  }

  const basename = extractBasename(imageSrc);
  if (basename && basename.length >= 3) {
    const normalizedBase = basename.replace(/[_-]+/g, ' ').trim();
    if (lower === basename || lower === normalizedBase) {
      return { valid: false, reason: 'Alt text matches the image filename' };
    }
  }

  return { valid: true, reason: '' };
}

export function validateLinkText(linkText) {
  if (typeof linkText !== 'string') {
    return { valid: false, reason: 'Link text must be a string' };
  }

  const trimmed = linkText.trim();
  if (trimmed.length < 3) {
    return { valid: false, reason: 'Link text is too short (< 3 characters)' };
  }

  if (trimmed.length > 120) {
    return { valid: false, reason: 'Link text exceeds 120 characters' };
  }

  if (VAGUE_LINK_PHRASES.has(trimmed.toLowerCase())) {
    return { valid: false, reason: `Vague link phrase "${trimmed}" does not describe destination` };
  }

  return { valid: true, reason: '' };
}
