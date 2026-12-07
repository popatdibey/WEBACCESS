/**
 * Generates a clean unified diff string for source-level fix display.
 */
export function createUnifiedDiff(originalCode = '', fixedCode = '', label = 'element') {
  const beforeLines = String(originalCode).split(/\r?\n/);
  const afterLines = String(fixedCode).split(/\r?\n/);

  const header = [
    `--- a/${label}`,
    `+++ b/${label}`,
    `@@ -1,${beforeLines.length} +1,${afterLines.length} @@`,
  ];

  const removed = beforeLines.map((line) => `- ${line}`);
  const added = afterLines.map((line) => `+ ${line}`);

  return [...header, ...removed, ...added].join('\n');
}

/**
 * Converts camelCase, snake_case, or kebab-case identifier into readable text.
 */
export function humanizeIdentifier(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}
