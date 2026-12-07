import { CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react';

const STATUS_CONFIG = {
  FIXED: {
    label: 'FIXED · Recommended',
    color: '#4ade80',
    Icon: CheckCircle2,
  },
  NOT_FIXED: {
    label: 'NOT FIXED · Not recommended',
    color: '#fbbf24',
    Icon: AlertTriangle,
  },
  REGRESSION: {
    label: 'REGRESSION · Blocked',
    color: '#fca5a5',
    Icon: XCircle,
  },
  PENDING: {
    label: 'PENDING · Needs verification',
    color: '#cbd5e1',
    Icon: Clock,
  },
};

export function VerificationStatus({ result = 'PENDING' }) {
  const cfg = STATUS_CONFIG[result] || STATUS_CONFIG.PENDING;
  const IconComponent = cfg.Icon;

  return (
    <span className="wa-inline-meta" style={{ color: cfg.color }}>
      <IconComponent size={16} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
