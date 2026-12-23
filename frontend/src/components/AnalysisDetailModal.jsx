import { useEffect } from 'react'
import { Link2, X } from 'lucide-react'
import VerdictBadge from './VerdictBadge.jsx'
import RiskGauge from './RiskGauge.jsx'
import ShapChart from './ShapChart.jsx'

export default function AnalysisDetailModal({ detail, onClose }) {
  useEffect(() => {
    if (!detail) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [detail, onClose])

  if (!detail) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202820]/55 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-4 shadow-lg sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E7DF] pb-4">
          <div className="min-w-0 flex-1">
            <VerdictBadge classification={detail.classification} />
            <h3 id="analysis-modal-title" className="mt-3 break-words text-xl font-bold text-[#202820]">
              {detail.subject}
            </h3>
            <p className="mt-1 break-all text-xs text-[#5E685F]">
              Sender: {detail.sender} &middot; {new Date(detail.created_at).toLocaleString()}
              {detail.model_backend ? ` · ${detail.model_backend}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-sm border border-[#E8E7DF] p-1.5 text-[#434D44] transition-colors hover:bg-[#E8E7DF] hover:text-[#202820]"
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

          {detail.detected_signals?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {detail.detected_signals.map((sig, idx) => (
                <span
                  key={idx}
                  className="rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] px-2.5 py-1 text-[11px] font-medium text-[#434D44]"
                >
                  {sig}
                </span>
              ))}
            </div>
          )}

          <div>
            <h4 className="mb-2 text-sm font-semibold text-[#202820]">SHAP Feature Contributions</h4>
            <div className="rounded-sm border border-[#E8E7DF] bg-[#FCFBF8] p-4">
              <ShapChart contributions={detail.shap_contributions} />
            </div>
          </div>

          {detail.top_tokens?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5E685F]">
                Notable NLP Terms
              </h4>
              <div className="flex flex-wrap gap-2">
                {detail.top_tokens.map((t) => {
                  const risky = t.contribution >= 0
                  return (
                    <span
                      key={t.token}
                      className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
                        risky
                          ? 'border-[#B85D50]/35 bg-[#B85D50]/8 text-[#8F3C31]'
                          : 'border-[#54745A]/35 bg-[#54745A]/10 text-[#3B5540]'
                      }`}
                    >
                      {t.token} ({risky ? '+' : ''}
                      {Number(t.contribution).toFixed(2)})
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[#202820]">Human-Readable Explanation</h4>
            <p className="break-words text-sm leading-relaxed text-[#434D44]">{detail.explanation}</p>
          </div>

          {detail.extracted_urls?.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-sm font-semibold text-[#202820]">
                Extracted Links (Static Inspection Only)
              </h4>
              <div className="space-y-2">
                {detail.extracted_urls.map((u, idx) => (
                  <div
                    key={idx}
                    className="rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5 break-all font-medium text-[#202820]">
                      <Link2 size={12} className="shrink-0 text-[#5E685F]" />
                      {u.url}
                    </div>
                    <p className="mt-1 text-[#5E685F]">
                      Domain: <strong className="text-[#434D44]">{u.domain || 'unknown'}</strong>
                      {u.risk_flags?.length ? ` · ${u.risk_flags.join(', ')}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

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
            <pre className="max-h-48 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] p-4 font-sans text-xs leading-relaxed text-[#434D44]">
              {detail.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
