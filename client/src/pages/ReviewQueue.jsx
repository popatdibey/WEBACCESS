import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { reviewApi } from '../api/reviewApi.js';
import { Loader } from '../components/Loader.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { VerificationStatus } from '../components/VerificationStatus.jsx';
import { ConfidenceMeter } from '../components/ConfidenceMeter.jsx';
import { DiffViewer } from '../components/DiffViewer.jsx';
import { ReviewActions } from '../components/ReviewActions.jsx';
import { formatDateTime } from '../utils/formatters.js';

export function ReviewQueue() {
  const [queue, setQueue] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ pendingCount: 0, byStatus: {} });
  const [ruleFilter, setRuleFilter] = useState('all');
  const [pageIndex, setPageIndex] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQueue = useCallback(async () => {
    try {
      const data = await reviewApi.getQueue();
      setQueue(data.queue || []);
      setHistory(data.history || []);
      setStats(data.stats || { pendingCount: (data.queue || []).length, byStatus: {} });
      setError('');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load review queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleDecisionComplete = async (_fixId, result) => {
    const decision = result?.review?.decision || 'updated';
    const ver = result?.verification?.verification_result;
    setFeedback(
      ver
        ? `Review recorded (${decision}). Playwright re-verification returned ${ver}.`
        : `Review decision "${decision}" recorded and removed from pending queue.`,
    );
    await loadQueue();
  };

  const ITEMS_PER_PAGE = 10;
  const uniqueRules = Array.from(new Set(queue.map((item) => item.rule_id).filter(Boolean)));
  const filteredQueue =
    ruleFilter === 'all' ? queue : queue.filter((item) => item.rule_id === ruleFilter);
  const totalPages = Math.max(1, Math.ceil(filteredQueue.length / ITEMS_PER_PAGE));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const visibleQueue = filteredQueue.slice(
    safePageIndex * ITEMS_PER_PAGE,
    (safePageIndex + 1) * ITEMS_PER_PAGE,
  );

  const acceptedCount = (stats.byStatus?.accepted || 0) + (stats.byStatus?.edited || 0);
  const rejectedCount = stats.byStatus?.rejected || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <section className="wa-glass-panel" style={{ padding: 28 }} aria-labelledby="review-queue-heading">
        <div className="wa-toolbar">
          <div>
            <h1 id="review-queue-heading" style={{ margin: '0 0 8px' }}>
              Human Review Queue
            </h1>
            <p style={{ margin: 0, color: 'var(--wa-text-secondary)', maxWidth: '68ch' }}>
              Fixes with confidence scores below 0.50, failed verification, or manual keyboard/focus items are routed here. Human edits automatically trigger isolated Playwright re-verification.
            </p>
          </div>
          {uniqueRules.length > 0 && (
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="review-rule-filter" style={{ fontSize: '0.8125rem', color: 'var(--wa-text-secondary)' }}>
                Filter by rule
              </label>
              <select
                id="review-rule-filter"
                className="wa-select"
                value={ruleFilter}
                onChange={(e) => {
                  setRuleFilter(e.target.value);
                  setPageIndex(0);
                }}
              >
                <option value="all">All queued rules ({queue.length})</option>
                {uniqueRules.map((rule) => (
                  <option key={rule} value={rule}>
                    {rule}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="wa-grid-3" style={{ marginTop: 20 }}>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Awaiting Review</p>
            <p className="wa-metric-value tabular-nums" style={{ color: queue.length > 0 ? 'var(--wa-warning)' : 'var(--wa-accent)' }}>
              {queue.length}
            </p>
          </div>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Accepted / Human Edited</p>
            <p className="wa-metric-value tabular-nums" style={{ color: 'var(--wa-success)' }}>
              {acceptedCount}
            </p>
          </div>
          <div className="wa-metric-cell">
            <p className="wa-metric-label">Rejected</p>
            <p className="wa-metric-value tabular-nums">{rejectedCount}</p>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="wa-glass-panel"
          style={{ padding: 16, borderColor: 'var(--wa-border-strong)', color: 'var(--wa-accent)' }}
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <section className="wa-glass-panel" style={{ padding: 28 }}>
          <Loader label="Loading queued fixes..." />
        </section>
      ) : error ? (
        <section className="wa-glass-panel" style={{ padding: 28 }}>
          <p role="alert" style={{ color: 'var(--wa-danger)', margin: 0 }}>{error}</p>
        </section>
      ) : visibleQueue.length === 0 ? (
        <section className="wa-glass-panel" style={{ padding: 28 }}>
          <p style={{ color: 'var(--wa-text-secondary)', margin: 0 }}>
            No fixes currently waiting for human review.
          </p>
        </section>
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {visibleQueue.map((item) => (
            <article key={item.id} className="wa-glass-panel" style={{ padding: 24 }}>
              <div className="wa-toolbar" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '1.0625rem' }}>{item.rule_id}</strong>
                  <span style={{ color: 'var(--wa-text-muted)' }}>·</span>
                  <span className="tabular-nums" style={{ color: 'var(--wa-text-secondary)', fontSize: '0.875rem' }}>
                    WCAG {item.wcag_criterion}
                  </span>
                  <span style={{ color: 'var(--wa-text-muted)' }}>·</span>
                  <SeverityBadge severity={item.severity || 'moderate'} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                  <VerificationStatus result={item.verification_result} />
                  <ConfidenceMeter
                    confidence={item.confidence}
                    verificationResult={item.verification_result}
                    status={item.status}
                  />
                </div>
              </div>

              <p style={{ margin: '0 0 6px', color: 'var(--wa-text-primary)' }}>
                {item.violation_explanation || item.explanation}
              </p>
              {item.fix_explanation && item.fix_explanation !== item.explanation && (
                <p style={{ margin: '0 0 8px', fontSize: '0.875rem', color: 'var(--wa-warning)' }}>
                  {item.fix_explanation}
                </p>
              )}

              <div style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)', marginBottom: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span>Affected: {item.affected_users}</span>
                <span aria-hidden="true">·</span>
                <span>Blocked: {item.blocked_function}</span>
                {item.page_id && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Link to={`/pages/${item.page_id}`} style={{ color: 'var(--wa-accent)' }}>
                      Inspect page context
                    </Link>
                  </>
                )}
              </div>

              <DiffViewer
                diff={item.diff}
                originalCode={item.original_code || item.html_snippet}
                fixedCode={item.fixed_code}
              />

              <ReviewActions item={item} onDecisionComplete={handleDecisionComplete} />
            </article>
          ))}

          {totalPages > 1 && (
            <nav
              aria-label="Review queue pagination"
              className="wa-glass-panel wa-toolbar"
              style={{ padding: '14px 20px' }}
            >
              <span className="tabular-nums" style={{ fontSize: '0.875rem', color: 'var(--wa-text-secondary)' }}>
                Page {safePageIndex + 1} of {totalPages} ({filteredQueue.length} queued items)
              </span>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="wa-btn-secondary"
                  disabled={safePageIndex === 0}
                  onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="wa-btn-secondary"
                  disabled={safePageIndex >= totalPages - 1}
                  onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>
      )}

      {history.length > 0 && (
        <section className="wa-glass-panel" style={{ padding: 24 }} aria-labelledby="review-history-heading">
          <h2 id="review-history-heading" style={{ marginTop: 0, fontSize: '1.125rem' }}>
            Recent Review Decisions
          </h2>
          <div style={{ overflowX: 'auto' }}>
            <table className="wa-table">
              <thead>
                <tr>
                  <th scope="col">Fix ID</th>
                  <th scope="col">Decision</th>
                  <th scope="col">Reviewer Note</th>
                  <th scope="col">Reviewed At</th>
                </tr>
              </thead>
              <tbody>
                {history.map((rev) => (
                  <tr key={rev.id}>
                    <td className="tabular-nums">{String(rev.fix_id).slice(0, 8)}…</td>
                    <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>{rev.decision}</td>
                    <td style={{ color: 'var(--wa-text-secondary)' }}>{rev.note || '—'}</td>
                    <td className="tabular-nums">{formatDateTime(rev.reviewed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
