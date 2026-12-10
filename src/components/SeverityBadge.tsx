import React from 'react';
import { ChevronUp, ShieldAlert } from 'lucide-react';
import type { Severity } from '../types';

export const SEVERITY_META: Record<
  Severity,
  { label: string; en: string; color: string; bg: string; border: string; text: string }
> = {
  CRITICAL: {
    label: '超危',
    en: 'Critical',
    color: '#DC2626',
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-700',
  },
  HIGH: {
    label: '高危',
    en: 'High',
    color: '#EA580C',
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-700',
  },
  MEDIUM: {
    label: '中危',
    en: 'Medium',
    color: '#D97706',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-700',
  },
  LOW: {
    label: '低危',
    en: 'Low',
    color: '#2563EB',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-700',
  },
};

export const SeverityBadge: React.FC<{ severity: Severity; compact?: boolean }> = ({
  severity,
  compact = false,
}) => {
  const meta = SEVERITY_META[severity] || SEVERITY_META.MEDIUM;
  if (compact) {
    return (
      <span
        className="inline-flex items-center justify-center w-6 h-6 rounded-md text-white shadow-xs"
        style={{ backgroundColor: meta.color }}
        title={`${meta.label} (${meta.en})`}
      >
        <ChevronUp className="w-4 h-4 stroke-[2.75]" />
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${meta.bg} ${meta.border} ${meta.text}`}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
};

export const KevBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-rose-600 text-white tracking-tight">
    <ShieldAlert className="w-3 h-3" />
    CISA KEV
  </span>
);
