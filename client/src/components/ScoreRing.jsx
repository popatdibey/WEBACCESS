import { formatScore } from '../utils/formatters.js';

export function ScoreRing({ score = 0, size = 128, label = 'Accessibility score' }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const ringColor =
    clamped >= 85
      ? 'var(--wa-success)'
      : clamped >= 60
        ? 'var(--wa-accent)'
        : clamped >= 40
          ? 'var(--wa-warning)'
          : 'var(--wa-danger)';

  return (
    <div
      role="img"
      aria-label={`${label}: ${formatScore(clamped)} out of 100`}
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <span
          className="tabular-nums"
          style={{ fontSize: size >= 120 ? '1.75rem' : '1.25rem', fontWeight: 700, lineHeight: 1 }}
        >
          {formatScore(clamped)}
        </span>
        <span style={{ fontSize: '0.75rem', color: 'var(--wa-text-muted)', marginTop: 4 }}>
          / 100
        </span>
      </div>
    </div>
  );
}
