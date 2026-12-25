import { useTheme } from '../context/ThemeContext.jsx'

export default function RiskGauge({ riskScore, modelProbability, classification }) {
  const { isDark } = useTheme()
  const colorMap = {
    PHISHING: isDark ? '#E5324E' : '#C00425',
    SUSPICIOUS: isDark ? '#E08E36' : '#B56A1E',
    LEGITIMATE: isDark ? '#2EA36E' : '#1D6B48',
  }
  const strokeColor = colorMap[classification] || colorMap.LEGITIMATE
  const trackColor = isDark ? '#2A2A2A' : '#D9D9D9'
  const clamped = Math.max(0, Math.min(100, Number(riskScore) || 0))
  const probPct = Math.max(0, Math.min(100, (Number(modelProbability) || 0) * 100))

  const radius = 52
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128" aria-label={`Risk score ${clamped} out of 100`}>
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={trackColor}
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="butt"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="font-[Manrope] text-2xl font-bold text-[var(--ink)] sm:text-3xl">{clamped}</span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)] sm:text-[11px]">/ 100</span>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-soft)]">
            <span>Composite Risk Score</span>
            <span className="shrink-0 font-semibold text-[var(--ink)]">{clamped} / 100</span>
          </div>
          <div className="mt-1.5 h-2 w-full bg-[var(--border)]">
            <div
              className="h-2 transition-all duration-300"
              style={{ width: `${clamped}%`, backgroundColor: strokeColor }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-soft)]">
            <span>Calibrated Model Probability</span>
            <span className="shrink-0 font-semibold text-[var(--ink)]">{probPct.toFixed(1)}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full bg-[var(--border)]">
            <div
              className="h-2 bg-[var(--ink)] transition-all duration-300"
              style={{ width: `${probPct}%` }}
            />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
          Model probability reflects the calibrated posterior likelihood of phishing. Risk score separately weights severity flags (such as link mismatch or credential requests).
        </p>
      </div>
    </div>
  )
}
