import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useScan } from '../hooks/useScan.js';
import { Loader } from '../components/Loader.jsx';
import { ScoreRing } from '../components/ScoreRing.jsx';
import { Charts } from '../components/Charts.jsx';
import { ImpactPanel } from '../components/ImpactPanel.jsx';
import { ViolationTable } from '../components/ViolationTable.jsx';
import { formatDateTime } from '../utils/formatters.js';

const PIPELINE_STAGES = [
  { key: 'crawling', label: 'Crawling pages' },
  { key: 'testing', label: 'WCAG & focus audit' },
  { key: 'verifying', label: 'Isolated fix verification' },
  { key: 'completed', label: 'Completed' },
];

export function ScanProgress() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showResults, setShowResults] = useState(() => searchParams.get('results') === '1');
  const { scan, violations, loading, error, refresh } = useScan(id, { pollWhileActive: true });

  useEffect(() => {
    setShowResults(searchParams.get('results') === '1');
  }, [searchParams]);

  const stageOrder = ['queued', 'crawling', 'testing', 'remediating', 'verifying', 'completed'];
  const currentIdx = scan ? stageOrder.indexOf(scan.status) : 0;
  const isFinished = scan && (scan.status === 'completed' || scan.status === 'failed');

  const fixedCount =
    scan?.stats?.fixedCount ??
    violations.filter((v) => v.fix?.verification_result === 'FIXED').length;
  const reviewCount =
    scan?.stats?.reviewQueueCount ??
    violations.filter(
      (v) =>
        v.fix &&
        !['accepted', 'edited', 'rejected'].includes(v.fix.status) &&
        (v.fix.status === 'needs_review' || Number(v.fix.confidence) < 0.5),
    ).length;

  const handleToggleResults = () => {
    const next = !showResults;
    setShowResults(next);
    if (next) {
      setSearchParams({ results: '1' });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wa-glass-panel" style={{ padding: 32 }} aria-labelledby="scan-progress-title">
        <div className="wa-toolbar" style={{ marginBottom: 20 }}>
          <div>
            <h1 id="scan-progress-title" style={{ margin: '0 0 6px' }}>
              {isFinished ? 'WebAccess Scan Summary' : 'Scan Progress'}
            </h1>
            {scan && (
              <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>
                Target: <strong style={{ color: 'var(--wa-text-primary)' }}>{scan.url}</strong> · Started:{' '}
                {formatDateTime(scan.started_at)}
              </p>
            )}
          </div>

          {scan && scan.status === 'completed' && (
            <ScoreRing score={scan.score} size={104} label="Scan accessibility score" />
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

            {!isFinished && (
              <>
                <div
                  role="progressbar"
                  aria-valuenow={scan.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Scan completion percentage"
                  style={{
                    height: 12,
                    borderRadius: 6,
                    background: 'rgba(15, 23, 42, 0.12)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${scan.progress}%`,
                      height: '100%',
                      background: 'var(--wa-accent)',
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
              </>
            )}

            {isFinished && (
              <div className="wa-grid-4" aria-label="Scan summary metrics">
                <div className="wa-metric-cell">
                  <p className="wa-metric-label">Pages Crawled</p>
                  <p className="wa-metric-value tabular-nums">{scan.pagesCount || 0}</p>
                </div>
                <div className="wa-metric-cell">
                  <p className="wa-metric-label">Detected Violations</p>
                  <p className="wa-metric-value tabular-nums">{violations.length}</p>
                </div>
                <div className="wa-metric-cell">
                  <p className="wa-metric-label">Verified Fixed Patches</p>
                  <p className="wa-metric-value tabular-nums" style={{ color: 'var(--wa-success)' }}>
                    {fixedCount}
                  </p>
                </div>
                <div className="wa-metric-cell">
                  <p className="wa-metric-label">Awaiting Human Review</p>
                  <p className="wa-metric-value tabular-nums" style={{ color: reviewCount > 0 ? 'var(--wa-warning)' : 'var(--wa-text-primary)' }}>
                    {reviewCount}
                  </p>
                </div>
              </div>
            )}

            {scan.error_message && (
              <p role="alert" style={{ margin: 0, color: 'var(--wa-danger)' }}>
                {scan.error_message}
              </p>
            )}

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
              {isFinished && (
                <button
                  type="button"
                  onClick={handleToggleResults}
                  className="wa-btn-primary"
                  aria-expanded={showResults}
                >
                  {showResults ? (
                    <>
                      <ChevronUp size={16} aria-hidden="true" />
                      <span>Hide WebAccess Results</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown size={16} aria-hidden="true" />
                      <span>Show WebAccess Results</span>
                    </>
                  )}
                </button>
              )}

              {scan.status === 'completed' && (
                <a
                  href={`/api/reports/${scan.id}/pdf`}
                  download={`webaccess-report-${scan.id.slice(0, 8)}.pdf`}
                  className="wa-btn-secondary"
                  aria-label={`Export PDF report for ${scan.url}`}
                >
                  Export PDF report
                </a>
              )}

              <Link to="/reviews" className="wa-btn-secondary">
                Review queue ({reviewCount})
              </Link>

              <Link to="/" className="wa-btn-secondary">
                Back to overview
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Detailed Dashboard Results revealed only after clicking "Show WebAccess Results" */}
      {isFinished && showResults && scan && (
        <>
          <Charts violations={violations} />

          <ImpactPanel impactSummary={scan.impactSummary} violations={violations} />

          <ViolationTable violations={violations} onFixUpdated={refresh} />

          {scan.pages && scan.pages.length > 0 && (
            <section className="wa-glass-panel" style={{ padding: 26 }} aria-labelledby="crawled-pages-heading">
              <h2 id="crawled-pages-heading" style={{ fontSize: '1.125rem', marginTop: 0, marginBottom: 12 }}>
                Crawled Pages ({scan.pages.length})
              </h2>
              <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--wa-text-secondary)', display: 'grid', gap: 8 }}>
                {scan.pages.map((p) => (
                  <li key={p.id}>
                    <Link to={`/pages/${p.id}`} style={{ color: 'var(--wa-accent)', fontWeight: 600 }}>
                      {p.title || p.page_url}
                    </Link>{' '}
                    <span style={{ fontSize: '0.875rem', color: 'var(--wa-text-muted)' }}>({p.page_url})</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
