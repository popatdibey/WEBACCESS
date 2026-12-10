import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from 'lucide-react';

const SEVERITY_META = {
  critical: { label: 'Critical', color: '#b91c1c', Icon: AlertOctagon },
  CRITICAL: { label: 'Critical', color: '#b91c1c', Icon: AlertOctagon },
  serious: { label: 'Serious', color: '#c2410c', Icon: ShieldAlert },
  HIGH: { label: 'High impact', color: '#c2410c', Icon: ShieldAlert },
  moderate: { label: 'Moderate', color: '#a16207', Icon: AlertTriangle },
  MODERATE: { label: 'Moderate', color: '#a16207', Icon: AlertTriangle },
  minor: { label: 'Minor', color: '#475569', Icon: Info },
  LOW: { label: 'Low impact', color: '#475569', Icon: Info },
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
