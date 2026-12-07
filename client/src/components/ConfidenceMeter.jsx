import { classifyConfidenceTier, formatConfidence } from '../utils/formatters.js';

export function ConfidenceMeter({ confidence = 0, verificationResult = 'PENDING', status }) {
  const value = Math.max(0, Math.min(1, Number(confidence) || 0));
  const pct = Math.round(value * 100);
  const tier =
    status === 'accepted'
      ? 'Human accepted'
      : status === 'edited'
        ? 'Human edited'
        : status === 'rejected'
          ? 'Human rejected'
          : classifyConfidenceTier(value, verificationResult);

  const barColor =
    value >= 0.75 ? 'var(--wa-success)' : value >= 0.5 ? 'var(--wa-warning)' : 'var(--wa-danger)';

  return (
    <div style={{ display: 'grid', gap: 6, minWidth: 180 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '0.8125rem' }}>
        <span style={{ color: 'var(--wa-text-secondary)' }}>{tier}</span>
        <span className="tabular-nums" style={{ color: 'var(--wa-text-primary)', fontWeight: 600 }}>
          {formatConfidence(value)}
        </span>
      </div>
      <div
        className="wa-confidence-track"
        role="progressbar"
        aria-label={`Fix confidence score: ${pct} percent (${tier})`}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="wa-confidence-fill"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
    </div>
  );
}
