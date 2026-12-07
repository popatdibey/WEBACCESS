export function formatScore(score) {
  const num = Number(score);
  if (!Number.isFinite(num)) return '0.0';
  return num.toFixed(1);
}

export function formatConfidence(confidence) {
  const num = Number(confidence);
  if (!Number.isFinite(num)) return '0%';
  return `${Math.round(Math.max(0, Math.min(1, num)) * 100)}%`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function truncateMiddle(text = '', maxLen = 48) {
  if (!text || text.length <= maxLen) return text;
  const side = Math.floor((maxLen - 1) / 2);
  return `${text.slice(0, side)}…${text.slice(text.length - side)}`;
}

export function classifyVerificationLabel(result) {
  switch (result) {
    case 'FIXED':
      return 'Verified fixed';
    case 'NOT_FIXED':
      return 'Not fixed';
    case 'REGRESSION':
      return 'Regression detected';
    default:
      return 'Pending verification';
  }
}

export function classifyConfidenceTier(confidence, verificationResult) {
  const num = Number(confidence ?? 0);
  if (verificationResult && verificationResult !== 'FIXED' && verificationResult !== 'PENDING') {
    return 'Needs review';
  }
  if (num >= 0.75) return 'Auto-recommended';
  if (num >= 0.5) return 'Likely valid';
  return 'Needs review';
}

export function formatPathname(pageUrl = '') {
  try {
    const u = new URL(pageUrl);
    return u.pathname + (u.search || '');
  } catch {
    return pageUrl;
  }
}
