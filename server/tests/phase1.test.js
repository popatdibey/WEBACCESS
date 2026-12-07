import { isAllowedPublicUrl } from '../src/middleware/validateUrl.js';
import { classifyConfidence, THRESHOLDS } from '../src/config/thresholds.js';
import { getDbStatus } from '../src/config/db.js';

describe('WebAccess Phase 1 Core Checks', () => {
  test('allows valid public http and https URLs', () => {
    expect(isAllowedPublicUrl('https://example.org').valid).toBe(true);
    expect(isAllowedPublicUrl('http://w3.org/WAI').valid).toBe(true);
  });

  test('blocks private, loopback, and non-http schemes', () => {
    expect(isAllowedPublicUrl('http://localhost:3000').valid).toBe(false);
    expect(isAllowedPublicUrl('http://127.0.0.1').valid).toBe(false);
    expect(isAllowedPublicUrl('http://169.254.169.254/latest').valid).toBe(false);
    expect(isAllowedPublicUrl('file:///etc/passwd').valid).toBe(false);
    expect(isAllowedPublicUrl('not-a-url').valid).toBe(false);
  });

  test('routes fixes by calibrated confidence thresholds', () => {
    expect(THRESHOLDS.AUTO_RECOMMEND).toBe(0.75);
    expect(THRESHOLDS.HUMAN_REVIEW_MIN).toBe(0.5);
    expect(classifyConfidence(0.9, 'FIXED')).toBe('auto_recommended');
    expect(classifyConfidence(0.65, 'FIXED')).toBe('likely');
    expect(classifyConfidence(0.4, 'FIXED')).toBe('needs_review');
    expect(classifyConfidence(0.95, 'REGRESSION')).toBe('needs_review');
  });

  test('reports webaccess database status and tables', async () => {
    const status = await getDbStatus();
    expect(status.database).toBe('webaccess');
    expect(status.tables).toEqual(['scans', 'pages', 'violations', 'fixes', 'reviews']);
  });
});
