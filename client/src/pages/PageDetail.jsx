import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { scanApi } from '../api/scanApi.js';
import { Loader } from '../components/Loader.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { ImpactPanel } from '../components/ImpactPanel.jsx';
import { FixCard } from '../components/FixCard.jsx';

export function PageDetail() {
  const { pageId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPage = useCallback(async () => {
    try {
      const res = await scanApi.getPage(pageId);
      setData(res);
      setError('');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load page details.');
    } finally {
      setLoading(false);
    }
  }, [pageId]);

  useEffect(() => {
    setLoading(true);
    loadPage();
  }, [loadPage]);

  if (loading) {
    return (
      <section className="wa-glass-panel" style={{ padding: 32 }}>
        <h1 style={{ marginTop: 0 }}>Page Inspection</h1>
        <Loader label="Loading page violations and generated patches..." />
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="wa-glass-panel" style={{ padding: 32 }}>
        <h1 style={{ marginTop: 0 }}>Page Inspection</h1>
        <p role="alert" style={{ color: 'var(--wa-danger)' }}>{error || 'Page not found.'}</p>
        <Link to="/dashboard" className="wa-btn-secondary">
          Back to dashboard
        </Link>
      </section>
    );
  }

  const verifiedFixedCount = data.violations.filter(
    (v) => v.fix?.verification_result === 'FIXED',
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wa-glass-panel" style={{ padding: 28 }}>
        <div className="wa-toolbar">
          <div>
            <h1 style={{ margin: '0 0 8px' }}>Page Inspection</h1>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)' }}>
              <strong style={{ color: 'var(--wa-text-primary)' }}>{data.page.title || 'Untitled page'}</strong>
              {' · '}
              {data.page.page_url}
            </p>
          </div>
          <Link to={`/dashboard/${data.page.scan_id}`} className="wa-btn-secondary">
            Back to scan dashboard
          </Link>
        </div>

        <div className="wa-grid-3" style={{ marginTop: 20 }}>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Page Violations</p>
            <p className="wa-metric-value tabular-nums">{data.violations.length}</p>
          </div>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Verified Fixed Patches</p>
            <p className="wa-metric-value tabular-nums" style={{ color: 'var(--wa-success)' }}>
              {verifiedFixedCount}
            </p>
          </div>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Manual / Pending Items</p>
            <p className="wa-metric-value tabular-nums">
              {data.violations.length - verifiedFixedCount}
            </p>
          </div>
        </div>
      </section>

      <ImpactPanel violations={data.violations} />

      <section className="wa-glass-panel" style={{ padding: 28 }} aria-labelledby="page-violations-heading">
        <h2 id="page-violations-heading" style={{ marginTop: 0, marginBottom: 18, fontSize: '1.25rem' }}>
          Violations &amp; Source Remediation
        </h2>

        {data.violations.length === 0 ? (
          <p style={{ color: 'var(--wa-accent)', margin: 0 }}>
            No WCAG 2.2 A/AA or keyboard/focus issues found on this page.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 18 }}>
            {data.violations.map((v) => (
              <article key={v.id} className="wa-metric-cell">
                <div className="wa-toolbar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.0625rem' }}>{v.rule_id}</strong>
                    <span style={{ color: 'var(--wa-text-muted)' }}>·</span>
                    <span className="tabular-nums" style={{ color: 'var(--wa-text-secondary)', fontSize: '0.875rem' }}>
                      WCAG {v.wcag_criterion}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <SeverityBadge severity={v.severity} />
                    <span style={{ color: 'var(--wa-text-muted)', fontSize: '0.8125rem' }}>
                      {v.impact_level}
                    </span>
                  </div>
                </div>

                <p style={{ margin: '10px 0 6px', color: 'var(--wa-text-primary)' }}>{v.explanation}</p>
                <p style={{ margin: '0 0 8px', fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}>
                  Affected users: {v.affected_users} · Blocked workflow: {v.blocked_function}
                </p>
                <p className="tabular-nums" style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--wa-text-muted)' }}>
                  Selector: {v.selector}
                </p>

                {v.fix ? (
                  <FixCard fix={v.fix} onUpdated={loadPage} />
                ) : (
                  <pre className="wa-diff-box" tabIndex={0} role="region" aria-label="Element HTML snippet" style={{ marginTop: 12 }}>
                    <code>{v.html_snippet || v.selector}</code>
                  </pre>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
