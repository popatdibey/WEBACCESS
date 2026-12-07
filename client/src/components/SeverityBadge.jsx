import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

const SEVERITY_META = {
  critical: { label: 'Critical', color: '#fca5a5', Icon: AlertOctagon },
  CRITICAL: { label: 'Critical', color: '#fca5a5', Icon: AlertOctagon },
  serious: { label: 'Serious', color: '#fdba74', Icon: ShieldAlert },
  HIGH: { label: 'High impact', color: '#fdba74', Icon: ShieldAlert },
  moderate: { label: 'Moderate', color: '#fde047', Icon: AlertTriangle },
  MODERATE: { label: 'Moderate', color: '#fde047', Icon: AlertTriangle },
  minor: { label: 'Minor', color: '#cbd5e1', Icon: Info },
  LOW: { label: 'Low impact', color: '#cbd5e1', Icon: Info },
};

export function SeverityBadge({ severity = 'moderate' }) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.moderate;
  const IconComponent = meta.Icon;

  return (
    <span className="wa-inline-meta" style={{ color: meta.color }}>
      <IconComponent size={15} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
