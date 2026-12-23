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

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  const positive = item.shap_value >= 0
  return (
    <div className="rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] px-3 py-2 text-xs shadow-sm">
      <p className="font-[Manrope] font-semibold text-[#202820]">{item.feature}</p>
      <p className="mt-1 text-[#434D44]">
        Observed value: <span className="font-medium text-[#202820]">{item.value}</span>
      </p>
      <p className="mt-0.5 font-medium" style={{ color: positive ? '#B85D50' : '#54745A' }}>
        SHAP impact: {positive ? '+' : ''}
        {item.shap_value.toFixed(4)} ({positive ? 'increases risk' : 'reduces risk'})
      </p>
    </div>
  )
}

export default function ShapChart({ contributions = [] }) {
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

  const data = contributions
    .filter((item) => Math.abs(item.shap_value) > 0.0005)
    .slice(0, 8)
    .map((item) => ({
      ...item,
      shap_value: Number(item.shap_value),
    }))

  if (!data.length) {
    return (
      <div className="flex h-48 items-center justify-center border border-dashed border-[#D5D3C8] bg-[#F6F5F0] px-4 text-center text-sm text-[#5E685F]">
        No significant non-zero SHAP contributions were returned for this sample.
      </div>
    )
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#434D44]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 bg-[#B85D50]" />
          Increases phishing risk (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 bg-[#54745A]" />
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
            <CartesianGrid stroke="#E8E7DF" strokeDasharray="3 3" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#5E685F', fontSize: isNarrow ? 10 : 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={{ stroke: '#D5D3C8' }}
              tickLine={{ stroke: '#D5D3C8' }}
            />
            <YAxis
              type="category"
              dataKey="feature"
              width={isNarrow ? 106 : 138}
              tick={{ fill: '#202820', fontSize: isNarrow ? 10 : 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={{ stroke: '#D5D3C8' }}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke="#202820" strokeWidth={1.2} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#E8E7DF', opacity: 0.45 }} />
            <Bar dataKey="shap_value" barSize={isNarrow ? 16 : 20}>
              {data.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.shap_value >= 0 ? '#B85D50' : '#54745A'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
