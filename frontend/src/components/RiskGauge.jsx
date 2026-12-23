export default function RiskGauge({ riskScore, modelProbability, classification }) {
  const colorMap = {
    PHISHING: '#B85D50',
    SUSPICIOUS: '#C58A4B',
    LEGITIMATE: '#54745A',
  }
  const strokeColor = colorMap[classification] || '#54745A'
  const clamped = Math.max(0, Math.min(100, Number(riskScore) || 0))
  const probPct = Math.max(0, Math.min(100, (Number(modelProbability) || 0) * 100))

  const radius = 52
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
        <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128" aria-label={`Risk score ${clamped} out of 100`}>
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#E8E7DF"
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
          <span className="font-[Manrope] text-3xl font-bold text-[#202820]">{clamped}</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#667067]">/ 100</span>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[#434D44]">
            <span>Composite Risk Score</span>
            <span className="font-semibold text-[#202820]">{clamped} / 100</span>
          </div>
          <div className="mt-1.5 h-2 w-full bg-[#E8E7DF]">
            <div
              className="h-2 transition-all duration-300"
              style={{ width: `${clamped}%`, backgroundColor: strokeColor }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[#434D44]">
            <span>Calibrated Model Probability</span>
            <span className="font-semibold text-[#202820]">{probPct.toFixed(1)}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full bg-[#E8E7DF]">
            <div
              className="h-2 bg-[#202820] transition-all duration-300"
              style={{ width: `${probPct}%` }}
            />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[#5E685F]">
          Model probability reflects the calibrated posterior likelihood of phishing. Risk score separately weights severity flags (such as link mismatch or credential requests).
        </p>
      </div>
    </div>
  )
}
