import { Link, useNavigate, useParams } from 'react-router-dom';
import { useScan } from '../hooks/useScan.js';
import { Loader } from '../components/Loader.jsx';
import { ScoreRing } from '../components/ScoreRing.jsx';
import { Charts } from '../components/Charts.jsx';
import { ImpactPanel } from '../components/ImpactPanel.jsx';
import { ViolationTable } from '../components/ViolationTable.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function Dashboard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { scan, violations, scansList, loading, error, refresh } = useScan(id, {
    pollWhileActive: true,
  });

  if (loading) {
    return (
      <section className="wa-glass-panel" style={{ padding: 32 }}>
        <h1 style={{ marginTop: 0 }}>Accessibility Dashboard</h1>
        <Loader label="Loading scan metrics, verification statistics, and violations..." />
      </section>
    );
  }

  if (error) {
    return (
      <section className="wa-glass-panel" style={{ padding: 32 }}>
        <h1 style={{ marginTop: 0 }}>Accessibility Dashboard</h1>
        <p role="alert" style={{ color: 'var(--wa-danger)' }}>{error}</p>
      </section>
    );
  }

  if (!scan) {
    return (
      <section className="wa-glass-panel" style={{ padding: 32 }}>
        <h1 style={{ marginTop: 0 }}>Accessibility Dashboard</h1>
        <p style={{ color: 'var(--wa-text-secondary)', marginBottom: 20 }}>
          No accessibility scans have been recorded yet. Start a scan to evaluate WCAG 2.2 compliance and verify patches.
        </p>
        <Link to="/" className="wa-btn-primary">
          Start first scan
        </Link>
      </section>
    );
  }

  const fixedCount =
    scan.stats?.fixedCount ??
    violations.filter((v) => v.fix?.verification_result === 'FIXED').length;
  const reviewCount =
    scan.stats?.reviewQueueCount ??
    violations.filter(
      (v) =>
        v.fix &&
        !['accepted', 'edited', 'rejected'].includes(v.fix.status) &&
        (v.fix.status === 'needs_review' || Number(v.fix.confidence) < 0.5),
    ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wa-glass-panel" style={{ padding: 28 }} aria-labelledby="dashboard-title">
        <div className="wa-toolbar" style={{ alignItems: 'flex-start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <ScoreRing score={scan.score} size={124} />
            <div>
              <h1 id="dashboard-title" style={{ margin: '0 0 8px' }}>
                Accessibility Dashboard
              </h1>
              <p style={{ margin: '0 0 8px', color: 'var(--wa-text-secondary)' }}>
                <strong style={{ color: 'var(--wa-text-primary)' }}>{scan.url}</strong>
                {' · '}
                Status: <strong style={{ color: 'var(--wa-accent)' }}>{scan.status}</strong>
                {' · '}
                Started {formatDateTime(scan.started_at)}
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                <Link to="/explorer" className="wa-btn-secondary">
                  Open 3D explorer
                </Link>
                <Link to="/reviews" className="wa-btn-secondary">
                  Review queue ({reviewCount})
                </Link>
                <a
                  href={`/api/reports/${scan.id}/pdf`}
                  download={`webaccess-report-${scan.id.slice(0, 8)}.pdf`}
                  className="wa-btn-primary"
                  aria-label={`Export PDF report for ${scan.url}`}
                >
                  Export PDF report
                </a>
              </div>
            </div>
          </div>

          {scansList.length > 1 && (
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="scan-selector" style={{ fontSize: '0.8125rem', color: 'var(--wa-text-secondary)' }}>
                Inspect Scan
              </label>
              <select
                id="scan-selector"
                className="wa-select"
                value={scan.id}
                onChange={(e) => navigate(`/dashboard/${e.target.value}`)}
              >
                {scansList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.url} ({Number(s.score || 0).toFixed(0)}/100)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="wa-grid-4" aria-label="Scan summary metrics">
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
      </section>

      <Charts violations={violations} />

      <ImpactPanel impactSummary={scan.impactSummary} violations={violations} />

      <ViolationTable violations={violations} onFixUpdated={refresh} />
    </div>
  );
}
