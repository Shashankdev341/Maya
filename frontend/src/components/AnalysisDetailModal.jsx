import { X } from 'lucide-react'
import VerdictBadge from './VerdictBadge.jsx'
import RiskGauge from './RiskGauge.jsx'
import ShapChart from './ShapChart.jsx'

export default function AnalysisDetailModal({ detail, onClose }) {
  if (!detail) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202820]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Analysis details"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-6 shadow-lg sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E7DF] pb-4">
          <div>
            <VerdictBadge classification={detail.classification} />
            <h3 className="mt-3 text-xl font-bold text-[#202820]">{detail.subject}</h3>
            <p className="mt-1 text-xs text-[#5E685F]">
              Sender: {detail.sender} &middot; {new Date(detail.created_at).toLocaleString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-[#E8E7DF] p-1.5 text-[#434D44] transition-colors hover:bg-[#E8E7DF] hover:text-[#202820]"
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div className="rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] p-5">
            <RiskGauge
              riskScore={detail.risk_score}
              modelProbability={detail.model_probability}
              classification={detail.classification}
            />
          </div>

          <div>
            <h4 className="mb-2 text-sm font-semibold text-[#202820]">SHAP Feature Contributions</h4>
            <div className="rounded-sm border border-[#E8E7DF] bg-[#FCFBF8] p-4">
              <ShapChart contributions={detail.shap_contributions} />
            </div>
          </div>

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[#202820]">Human-Readable Explanation</h4>
            <p className="text-sm leading-relaxed text-[#434D44]">{detail.explanation}</p>
          </div>

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[#202820]">Recommended Actions</h4>
            <ul className="list-disc space-y-1 pl-5 text-sm text-[#434D44]">
              {detail.recommendations?.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[#202820]">Submitted Email Content</h4>
            <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] p-4 font-sans text-xs leading-relaxed text-[#434D44]">
              {detail.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
