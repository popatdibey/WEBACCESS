export const logger = {
  info: (...args) => console.log('[WebAccess]', ...args),
  warn: (...args) => console.warn('[WebAccess WARN]', ...args),
  error: (...args) => console.error('[WebAccess ERROR]', ...args),
};
