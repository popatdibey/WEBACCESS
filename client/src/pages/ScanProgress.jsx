import { Link, useParams } from 'react-router-dom';
import { useScan } from '../hooks/useScan.js';
import { Loader } from '../components/Loader.jsx';
import { ScoreRing } from '../components/ScoreRing.jsx';
import { formatDateTime } from '../utils/formatters.js';

const PIPELINE_STAGES = [
  { key: 'crawling', label: 'Crawling pages' },
  { key: 'testing', label: 'WCAG & focus audit' },
  { key: 'verifying', label: 'Isolated fix verification' },
  { key: 'completed', label: 'Completed' },
];

export function ScanProgress() {
  const { id } = useParams();
  const { scan, loading, error } = useScan(id, { pollWhileActive: true });

  const stageOrder = ['queued', 'crawling', 'testing', 'remediating', 'verifying', 'completed'];
  const currentIdx = scan ? stageOrder.indexOf(scan.status) : 0;

  return (
    <section className="wa-glass-panel" style={{ padding: 32 }} aria-labelledby="scan-progress-title">
      <div className="wa-toolbar" style={{ marginBottom: 20 }}>
        <div>
          <h1 id="scan-progress-title" style={{ margin: '0 0 6px' }}>
            Scan Progress
          </h1>
          {scan && (
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>
              Target: <strong style={{ color: 'var(--wa-text-primary)' }}>{scan.url}</strong> · Started:{' '}
              {formatDateTime(scan.started_at)}
            </p>
          )}
        </div>

        {scan && scan.status === 'completed' && (
          <ScoreRing score={scan.score} size={96} label="Scan accessibility score" />
        )}
      </div>

      {loading ? (
        <Loader label="Loading scan status..." />
      ) : error ? (
        <p role="alert" style={{ color: 'var(--wa-danger)' }}>{error}</p>
      ) : !scan ? (
        <p style={{ color: 'var(--wa-text-secondary)' }}>Scan record not found.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.9375rem', color: 'var(--wa-text-secondary)' }}>
            <span>
              Status:{' '}
              <strong style={{ color: scan.status === 'failed' ? 'var(--wa-danger)' : 'var(--wa-accent)' }}>
                {scan.status}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Pages crawled: <strong className="tabular-nums">{scan.pagesCount || 0}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Progress: <strong className="tabular-nums">{scan.progress}%</strong>
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={scan.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Scan completion percentage"
            style={{
              height: 12,
              borderRadius: 6,
              background: 'rgba(148, 163, 184, 0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${scan.progress}%`,
                height: '100%',
                background: scan.status === 'failed' ? 'var(--wa-danger)' : 'var(--wa-accent)',
                transition: 'width 240ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          </div>

          <div className="wa-grid-4" aria-label="Pipeline stages">
            {PIPELINE_STAGES.map((stage) => {
              const stageIdx = stageOrder.indexOf(stage.key);
              const reached = scan.status !== 'failed' && currentIdx >= stageIdx;
              return (
                <div
                  key={stage.key}
                  className="wa-metric-cell"
                  style={{
                    padding: 14,
                    borderColor: reached ? 'var(--wa-border-strong)' : 'var(--wa-border)',
                  }}
                >
                  <div style={{ fontSize: '0.8125rem', color: reached ? 'var(--wa-accent)' : 'var(--wa-text-muted)', fontWeight: 600 }}>
                    {reached ? 'Reached' : 'Waiting'}
                  </div>
                  <div style={{ fontSize: '0.9375rem', color: 'var(--wa-text-primary)', marginTop: 4 }}>
                    {stage.label}
                  </div>
                </div>
              );
            })}
          </div>

          {scan.error_message && (
            <p role="alert" style={{ margin: 0, color: 'var(--wa-danger)' }}>
              {scan.error_message}
            </p>
          )}

          {scan.pages && scan.pages.length > 0 && (
            <div>
              <h2 style={{ fontSize: '1.125rem', marginBottom: 10 }}>Crawled Pages</h2>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--wa-text-secondary)', display: 'grid', gap: 8 }}>
                {scan.pages.map((p) => (
                  <li key={p.id}>
                    <Link to={`/pages/${p.id}`} style={{ color: 'var(--wa-accent)', fontWeight: 500 }}>
                      {p.title || p.page_url}
                    </Link>{' '}
                    <span style={{ fontSize: '0.875rem', color: 'var(--wa-text-muted)' }}>({p.page_url})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
            <Link to={`/dashboard/${scan.id}`} className="wa-btn-primary">
              View dashboard
            </Link>
            <Link to="/" className="wa-btn-secondary">
              Back to overview
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
