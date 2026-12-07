import crypto from 'crypto';

export function generateId() {
  return crypto.randomUUID();
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function truncate(str, maxLength = 400) {
  if (typeof str !== 'string') return '';
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
}
