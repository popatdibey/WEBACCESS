import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { scanApi } from '../api/scanApi.js';
import { Loader } from '../components/Loader.jsx';
import { formatDateTime, formatScore } from '../utils/formatters.js';

export function Reports() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    scanApi
      .listScans()
      .then((data) => {
        if (active) setScans(data.scans || []);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.error || 'Could not load scan reports.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="wa-glass-panel" style={{ padding: 32 }} aria-labelledby="reports-heading">
      <h1 id="reports-heading" style={{ marginTop: 0 }}>
        Accessibility Reports
      </h1>
      <p style={{ color: 'var(--wa-text-secondary)', maxWidth: '68ch', marginBottom: 24 }}>
        Review completed WCAG 2.2 assessments, jump into interactive dashboards, or export Playwright-rendered PDF audit reports.
      </p>

      {loading ? (
        <Loader label="Loading completed scans..." />
      ) : error ? (
        <p role="alert" style={{ color: 'var(--wa-danger)' }}>{error}</p>
      ) : scans.length === 0 ? (
        <p style={{ color: 'var(--wa-text-secondary)' }}>
          No scan reports available yet. <Link to="/" style={{ color: 'var(--wa-accent)' }}>Run a scan</Link> to generate your first audit.
        </p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="wa-table">
            <thead>
              <tr>
                <th scope="col">Target Website</th>
                <th scope="col">Status</th>
                <th scope="col">Score</th>
                <th scope="col">Started</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((scan) => (
                <tr key={scan.id}>
                  <td>
                    <strong style={{ color: 'var(--wa-text-primary)' }}>{scan.url}</strong>
                  </td>
                  <td>{scan.status}</td>
                  <td className="tabular-nums" style={{ color: 'var(--wa-accent)', fontWeight: 700 }}>
                    {formatScore(scan.score)} / 100
                  </td>
                  <td className="tabular-nums">{formatDateTime(scan.started_at)}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <Link to={`/scan/${scan.id}?results=1`} className="wa-btn-secondary" style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.8125rem' }}>
                        Show results
                      </Link>
                      <a
                        href={`/api/reports/${scan.id}/pdf`}
                        download={`webaccess-report-${scan.id.slice(0, 8)}.pdf`}
                        className="wa-btn-primary"
                        aria-label={`Export PDF report for ${scan.url}`}
                        style={{ minHeight: 38, padding: '6px 12px', fontSize: '0.8125rem' }}
                      >
                        Export PDF
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
