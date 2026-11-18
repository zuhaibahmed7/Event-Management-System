import React from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  UserCheck,
  UserX,
  XCircle,
} from 'lucide-react';

const STATUS_MAP = {
  Published: { variant: 'info', icon: Sparkles },
  Approved: { variant: 'success', icon: CheckCircle2 },
  Completed: { variant: 'completed', icon: CheckCircle2 },
  Active: { variant: 'success', icon: CheckCircle2 },
  Present: { variant: 'success', icon: UserCheck },
  Pending: { variant: 'warning', icon: Clock },
  Waiting: { variant: 'warning', icon: Clock },
  Notified: { variant: 'success', icon: Sparkles },
  Draft: { variant: 'neutral', icon: FileText },
  Unmarked: { variant: 'neutral', icon: Clock },
  Inactive: { variant: 'neutral', icon: Ban },
  Cancelled: { variant: 'neutral', icon: Ban },
  Rejected: { variant: 'error', icon: XCircle },
  Absent: { variant: 'error', icon: UserX },
  Warning: { variant: 'warning', icon: AlertTriangle },
};

export function StatusBadge({ status, label }) {
  const text = label || status || 'Unknown';
  const cfg = STATUS_MAP[status] || { variant: 'neutral', icon: FileText };
  const Icon = cfg.icon;

  return (
    <span className={`status-badge status-badge--${cfg.variant}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
