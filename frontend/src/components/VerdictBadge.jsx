import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react'

const META = {
  PHISHING: {
    label: 'PHISHING DETECTED',
    classes: 'border-[#B85D50]/35 bg-[#B85D50]/10 text-[#923E33]',
    icon: ShieldAlert,
    dot: 'bg-[#B85D50]',
  },
  SUSPICIOUS: {
    label: 'SUSPICIOUS EMAIL',
    classes: 'border-[#C58A4B]/40 bg-[#C58A4B]/12 text-[#8E5D26]',
    icon: AlertTriangle,
    dot: 'bg-[#C58A4B]',
  },
  LEGITIMATE: {
    label: 'LEGITIMATE EMAIL',
    classes: 'border-[#54745A]/35 bg-[#54745A]/12 text-[#3B5540]',
    icon: ShieldCheck,
    dot: 'bg-[#54745A]',
  },
}

export default function VerdictBadge({ classification, compact = false }) {
  const m = META[classification] || META.SUSPICIOUS
  const Icon = m.icon

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-medium ${m.classes}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
        {classification.charAt(0) + classification.slice(1).toLowerCase()}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1 text-xs font-semibold tracking-wider uppercase ${m.classes}`}
    >
      <Icon size={14} strokeWidth={2} />
      {m.label}
    </span>
  )
}
