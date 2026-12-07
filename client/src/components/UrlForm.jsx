import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { scanApi } from '../api/scanApi.js';

export function UrlForm({ onScanCreated }) {
  const [url, setUrl] = useState('https://example.org');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const trimmed = url.trim();
    if (!trimmed) {
      setError('Enter a valid http:// or https:// website URL.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await scanApi.startScan(trimmed);
      if (onScanCreated) {
        onScanCreated(created);
      }
      navigate(`/scan/${created.id}`);
    } catch (err) {
      const apiMsg = err?.response?.data?.error;
      setError(apiMsg || 'Could not queue scan. Verify the URL and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Start website accessibility scan">
      <label
        htmlFor="webaccess-target-url"
        style={{ display: 'block', marginBottom: 8, fontWeight: 600, color: 'var(--wa-text-primary)' }}
      >
        Target Website URL
      </label>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 320px' }}>
          <input
            id="webaccess-target-url"
            name="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.org"
            className="wa-input"
            aria-describedby={error ? 'webaccess-url-error' : 'webaccess-url-help'}
            aria-invalid={Boolean(error)}
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="wa-btn-primary"
        >
          {submitting ? 'Queuing scan...' : 'Scan your website'}
        </button>
      </div>
      <p
        id="webaccess-url-help"
        style={{ marginTop: 8, marginBottom: 0, fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}
      >
        Crawls up to 20 same-origin pages, runs WCAG 2.2 A/AA checks, and verifies every fix on an isolated copy.
      </p>
      {error && (
        <p
          id="webaccess-url-error"
          role="alert"
          style={{ marginTop: 8, marginBottom: 0, fontSize: '0.875rem', color: 'var(--wa-danger)', fontWeight: 500 }}
        >
          {error}
        </p>
      )}
    </form>
  );
}
