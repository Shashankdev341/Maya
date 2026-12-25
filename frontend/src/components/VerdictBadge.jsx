import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react'

const META = {
  PHISHING: {
    label: 'PHISHING DETECTED',
    shortLabel: 'Phishing',
    classes: 'border-[var(--danger)]/45 bg-[var(--danger)]/12 text-[var(--danger-text)]',
    icon: ShieldAlert,
    dot: 'bg-[var(--danger)]',
  },
  SUSPICIOUS: {
    label: 'SUSPICIOUS EMAIL',
    shortLabel: 'Suspicious',
    classes: 'border-[var(--warn)]/45 bg-[var(--warn)]/12 text-[var(--warn-text)]',
    icon: AlertTriangle,
    dot: 'bg-[var(--warn)]',
  },
  LEGITIMATE: {
    label: 'LEGITIMATE EMAIL',
    shortLabel: 'Legitimate',
    classes: 'border-[var(--safe)]/40 bg-[var(--safe)]/12 text-[var(--safe-text)]',
    icon: ShieldCheck,
    dot: 'bg-[var(--safe)]',
  },
}

export default function VerdictBadge({ classification, compact = false }) {
  const key = typeof classification === 'string' ? classification.toUpperCase() : ''
  const m = META[key] || META.SUSPICIOUS
  const Icon = m.icon

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-medium ${m.classes}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
        {m.shortLabel}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-sm border px-3 py-1 text-xs font-semibold tracking-wider uppercase ${m.classes}`}
    >
      <Icon size={14} strokeWidth={2} />
      {m.label}
    </span>
  )
}
