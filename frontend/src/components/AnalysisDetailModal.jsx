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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000]/65 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analysis-modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-4 shadow-lg sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="min-w-0 flex-1">
            <VerdictBadge classification={detail.classification} />
            <h3 id="analysis-modal-title" className="mt-3 break-words text-xl font-bold text-[var(--ink)]">
              {detail.subject}
            </h3>
            <p className="mt-1 break-all text-xs text-[var(--ink-muted)]">
              Sender: {detail.sender} &middot; {new Date(detail.created_at).toLocaleString()}
              {detail.model_backend ? ` · ${detail.model_backend}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-sm border border-[var(--border)] p-1.5 text-[var(--ink-soft)] transition-colors hover:bg-[var(--border)] hover:text-[var(--ink)]"
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-5">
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
                  className="rounded-sm border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-soft)]"
                >
                  {sig}
                </span>
              ))}
            </div>
          )}

          <div>
            <h4 className="mb-2 text-sm font-semibold text-[var(--ink)]">SHAP Feature Contributions</h4>
            <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4">
              <ShapChart contributions={detail.shap_contributions} />
            </div>
          </div>

          {detail.top_tokens?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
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
                          ? 'border-[#C00425]/35 bg-[#C00425]/8 text-[var(--brand-text)]'
                          : 'border-[#C00425]/35 bg-[#C00425]/10 text-[var(--brand-text)]'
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
            <h4 className="mb-1.5 text-sm font-semibold text-[var(--ink)]">Human-Readable Explanation</h4>
            <p className="break-words text-sm leading-relaxed text-[var(--ink-soft)]">{detail.explanation}</p>
          </div>

          {detail.extracted_urls?.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-sm font-semibold text-[var(--ink)]">
                Extracted Links (Static Inspection Only)
              </h4>
              <div className="space-y-2">
                {detail.extracted_urls.map((u, idx) => (
                  <div
                    key={idx}
                    className="rounded-sm border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-1.5 break-all font-medium text-[var(--ink)]">
                      <Link2 size={12} className="shrink-0 text-[var(--ink-muted)]" />
                      {u.url}
                    </div>
                    <p className="mt-1 text-[var(--ink-muted)]">
                      Domain: <strong className="text-[var(--ink-soft)]">{u.domain || 'unknown'}</strong>
                      {u.risk_flags?.length ? ` · ${u.risk_flags.join(', ')}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[var(--ink)]">Recommended Actions</h4>
            <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--ink-soft)]">
              {detail.recommendations?.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-1.5 text-sm font-semibold text-[var(--ink)]">Submitted Email Content</h4>
            <pre className="max-h-48 overflow-x-auto overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 font-sans text-xs leading-relaxed text-[var(--ink-soft)]">
              {detail.content}
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
