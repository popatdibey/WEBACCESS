import { CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react';

const STATUS_CONFIG = {
  FIXED: {
    label: 'FIXED · Recommended',
    color: '#15803d',
    Icon: CheckCircle2,
  },
  NOT_FIXED: {
    label: 'NOT FIXED · Not recommended',
    color: '#b45309',
    Icon: AlertTriangle,
  },
  REGRESSION: {
    label: 'REGRESSION · Blocked',
    color: '#b91c1c',
    Icon: XCircle,
  },
  PENDING: {
    label: 'PENDING · Needs verification',
    color: '#475569',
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
