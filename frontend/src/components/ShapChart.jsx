import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useTheme } from '../context/ThemeContext.jsx'

function CustomTooltip({ active, payload, isDark }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  const positive = item.shap_value >= 0
  return (
    <div className="rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs shadow-sm">
      <p className="font-[Manrope] font-semibold text-[var(--ink)]">{item.feature}</p>
      <p className="mt-1 text-[var(--ink-soft)]">
        Observed value: <span className="font-medium text-[var(--ink)]">{item.value}</span>
      </p>
      <p
        className="mt-0.5 font-medium"
        style={{ color: positive ? (isDark ? '#E5324E' : '#C00425') : (isDark ? '#2EA36E' : '#1D6B48') }}
      >
        SHAP impact: {positive ? '+' : ''}
        {item.shap_value.toFixed(4)} ({positive ? 'increases risk' : 'reduces risk'})
      </p>
    </div>
  )
}

export default function ShapChart({ contributions = [] }) {
  const { isDark } = useTheme()
  const [isNarrow, setIsNarrow] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 480
  )

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 479px)')
    const onChange = (e) => setIsNarrow(e.matches)
    setIsNarrow(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const posColor = isDark ? '#E5324E' : '#C00425'
  const negColor = isDark ? '#2EA36E' : '#1D6B48'
  const gridColor = isDark ? '#2A2A2A' : '#D9D9D9'
  const axisColor = isDark ? '#3A3A3A' : '#C4C4C4'
  const tickColor = isDark ? '#A3A3A3' : '#525252'
  const labelColor = isDark ? '#F2F2F2' : '#0D0D0D'

  const data = contributions
    .filter((item) => Math.abs(item.shap_value) > 0.0005)
    .slice(0, 8)
    .map((item) => ({
      ...item,
      shap_value: Number(item.shap_value),
    }))

  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--bg)] px-4 text-center text-sm text-[var(--ink-muted)]">
        No significant non-zero SHAP contributions were returned for this sample.
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--ink-soft)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5" style={{ backgroundColor: posColor }} />
          Increases phishing risk (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5" style={{ backgroundColor: negColor }} />
          Supports legitimate prediction (&minus;)
        </span>
      </div>

      <div className="h-[260px] w-full sm:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{
              top: 4,
              right: isNarrow ? 12 : 24,
              left: isNarrow ? 0 : 12,
              bottom: 10,
            }}
          >
            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: tickColor, fontSize: isNarrow ? 10 : 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={{ stroke: axisColor }}
              tickLine={{ stroke: axisColor }}
            />
            <YAxis
              type="category"
              dataKey="feature"
              width={isNarrow ? 106 : 138}
              tick={{ fill: labelColor, fontSize: isNarrow ? 10 : 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={{ stroke: axisColor }}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke={labelColor} strokeWidth={1.2} />
            <Tooltip content={<CustomTooltip isDark={isDark} />} cursor={{ fill: gridColor, opacity: 0.45 }} />
            <Bar dataKey="shap_value" barSize={isNarrow ? 16 : 20}>
              {data.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.shap_value >= 0 ? posColor : negColor}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
