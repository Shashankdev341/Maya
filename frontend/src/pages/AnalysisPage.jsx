import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Link2,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { analyzeEmail } from '../api/client.js'
import AppSidebar from '../components/AppSidebar.jsx'
import MultimodalPanel from '../components/MultimodalPanel.jsx'
import VerdictBadge from '../components/VerdictBadge.jsx'
import RiskGauge from '../components/RiskGauge.jsx'
import ShapChart from '../components/ShapChart.jsx'

const SAMPLE_EMAIL = {
  subject: 'Urgent Account Verification',
  sender: 'security@paypal-alert.xyz',
  content: `Dear Customer,

Your account will be suspended today. Verify your account immediately using the following link.

http://example-login.com

Regards,
Security Team`,
}

export default function AnalysisPage() {
  const [mode, setMode] = useState('multimodal')
  const [subject, setSubject] = useState('')
  const [sender, setSender] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const handleLoadSample = () => {
    setSubject(SAMPLE_EMAIL.subject)
    setSender(SAMPLE_EMAIL.sender)
    setContent(SAMPLE_EMAIL.content)
    setError('')
  }

  const handleClear = () => {
    setSubject('')
    setSender('')
    setContent('')
    setError('')
    setResult(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (content.trim().length < 5) {
      setResult(null)
      setError('Please paste the email content (at least 5 non-whitespace characters) before running analysis.')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const data = await analyzeEmail({ subject, sender, content })
      setResult(data)
    } catch (err) {
      setResult(null)
      setError(
        err.message ||
          'Unable to reach the PhishGuard analysis API. Please verify the backend service is available.'
      )
    } finally {
      setLoading(false)
    }
  }

  const cardAccentBorder =
    result?.classification === 'PHISHING'
      ? 'border-t-4 border-t-[#B85D50]'
      : result?.classification === 'SUSPICIOUS'
        ? 'border-t-4 border-t-[#C58A4B]'
        : 'border-t-4 border-t-[#54745A]'

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F6F5F0] md:flex-row">
      <AppSidebar />

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="border-b border-[#E8E7DF] pb-5 sm:pb-6">
            <h1 className="text-2xl font-bold text-[#202820] sm:text-3xl">Multimodal Threat Analysis</h1>
            <p className="mt-2 text-sm text-[#434D44]">
              Inspect email content, .eml files, URL intelligence, headers (SPF/DKIM/DMARC), and static website HTML.
            </p>
            <div className="mt-4 inline-flex rounded-md border border-[#D5D3C8] bg-[#FCFBF8] p-1">
              <button
                type="button"
                onClick={() => setMode('multimodal')}
                className={`rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'multimodal'
                    ? 'bg-[#54745A] text-[#F6F5F0]'
                    : 'text-[#434D44] hover:text-[#202820]'
                }`}
              >
                Multimodal (Email + URL + Header + HTML)
              </button>
              <button
                type="button"
                onClick={() => setMode('email')}
                className={`rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'email'
                    ? 'bg-[#54745A] text-[#F6F5F0]'
                    : 'text-[#434D44] hover:text-[#202820]'
                }`}
              >
                Quick Email (ML + SHAP)
              </button>
            </div>
          </div>

          {mode === 'multimodal' ? (
            <div className="mt-6 sm:mt-7">
              <MultimodalPanel />
            </div>
          ) : (
            <>
          {/* Input Section */}
          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-4 shadow-xs sm:mt-7 sm:p-7"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="subject"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#434D44]"
                >
                  Email Subject <span className="font-normal normal-case text-[#5E685F]">(optional)</span>
                </label>
                <input
                  id="subject"
                  type="text"
                  maxLength={500}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Urgent Account Verification"
                  className="w-full rounded-sm border border-[#D5D3C8] bg-[#F6F5F0] px-3.5 py-2.5 text-sm text-[#202820] placeholder-[#6B746C] focus:border-[#54745A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="sender"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#434D44]"
                >
                  Sender Email <span className="font-normal normal-case text-[#5E685F]">(optional)</span>
                </label>
                <input
                  id="sender"
                  type="text"
                  maxLength={320}
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="e.g. security@example-alert.xyz"
                  className="w-full rounded-sm border border-[#D5D3C8] bg-[#F6F5F0] px-3.5 py-2.5 text-sm text-[#202820] placeholder-[#6B746C] focus:border-[#54745A] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5">
              <label
                htmlFor="content"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#434D44]"
              >
                Email Content
              </label>
              <textarea
                id="content"
                rows={8}
                maxLength={50000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'analysis-error-alert' : undefined}
                placeholder="Paste the full email body (plain text or HTML) here..."
                className="w-full resize-y rounded-sm border border-[#D5D3C8] bg-[#F6F5F0] px-3.5 py-3 text-sm leading-relaxed text-[#202820] placeholder-[#6B746C] focus:border-[#54745A] focus:outline-none"
              />
            </div>

            {error && (
              <div
                id="analysis-error-alert"
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-sm border border-[#B85D50]/40 bg-[#B85D50]/10 px-4 py-3 text-sm text-[#8F3C31]"
              >
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                <span className="break-words">{error}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#54745A] px-5 py-2.5 text-sm font-medium text-[#F6F5F0] transition-colors hover:bg-[#3F5944] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Analysing...
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      Analyse Email
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#D5D3C8] bg-[#FCFBF8] px-4 py-2.5 text-sm font-medium text-[#434D44] transition-colors hover:bg-[#E8E7DF] hover:text-[#202820] sm:w-auto"
                >
                  <RotateCcw size={15} />
                  Clear
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C58A4B]/50 bg-[#C58A4B]/10 px-4 py-2.5 text-sm font-medium text-[#7C5020] transition-colors hover:bg-[#C58A4B]/20 sm:w-auto"
              >
                <FlaskConical size={15} />
                Try Sample Email
              </button>
            </div>
          </form>

          {/* Loading Skeleton */}
          {loading && (
            <div className="mt-8 rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-10 text-center">
              <Loader2 size={24} className="mx-auto animate-spin text-[#54745A]" />
              <p className="mt-3 font-[Manrope] text-sm font-semibold text-[#202820]">
                Running hybrid ML inference &amp; computing SHAP values...
              </p>
              <p className="mt-1 text-xs text-[#5E685F]">
                Evaluating language patterns, URL structure, and sender indicators offline.
              </p>
            </div>
          )}

          {/* Result Section */}
          {!loading && result && (
            <section className="mt-8 space-y-6" aria-label="Analysis results">
              {/* A + B: Prediction Card & Risk Score */}
              <div className={`rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-4 sm:p-7 ${cardAccentBorder}`}>
                <div className="flex flex-col justify-between gap-4 border-b border-[#E8E7DF] pb-5 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <VerdictBadge classification={result.classification} />
                    <h2 className="mt-3 break-words text-xl font-bold text-[#202820] sm:text-2xl sm:whitespace-nowrap">
                      {result.label}
                    </h2>
                    <p className="mt-1 text-xs text-[#5E685F]">
                      Record #{result.id} &middot; Saved to security history &middot; Engine: {result.model_backend}
                    </p>
                  </div>

                  {result.detected_signals?.length > 0 && (
                    <div className="flex max-w-md flex-wrap gap-1.5 sm:justify-end">
                      {result.detected_signals.slice(0, 4).map((sig, idx) => (
                        <span
                          key={idx}
                          className="break-words rounded-sm border border-[#E8E7DF] bg-[#F6F5F0] px-2.5 py-1 text-[11px] font-medium text-[#434D44]"
                        >
                          {sig}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6">
                  <RiskGauge
                    riskScore={result.risk_score}
                    modelProbability={result.model_probability}
                    classification={result.classification}
                  />
                </div>
              </div>

              {/* C: SHAP Explanation */}
              <div className="rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-4 sm:p-7">
                <div className="flex flex-col justify-between gap-2 border-b border-[#E8E7DF] pb-4 sm:flex-row sm:items-end">
                  <div>
                    <h3 className="text-lg font-bold text-[#202820]">SHAP Explanation</h3>
                    <p className="mt-1 text-xs text-[#5E685F]">
                      Exact feature attributions computed from the active model using TreeSHAP.
                    </p>
                  </div>
                  {result.shap_base_value !== null && result.shap_base_value !== undefined && (
                    <span className="text-xs text-[#5E685F]">
                      Base value: <strong className="text-[#202820]">{result.shap_base_value.toFixed(4)}</strong>
                    </span>
                  )}
                </div>

                <div className="mt-5">
                  <ShapChart contributions={result.shap_contributions} />
                </div>

                {result.top_tokens?.length > 0 && (
                  <div className="mt-5 border-t border-[#E8E7DF] pt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5E685F]">
                      Notable NLP Terms Detected
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.top_tokens.map((t) => {
                        const risky = t.contribution >= 0
                        return (
                          <span
                            key={t.token}
                            className={`break-words rounded-sm border px-2.5 py-1 text-xs font-medium ${
                              risky
                                ? 'border-[#B85D50]/35 bg-[#B85D50]/8 text-[#8F3C31]'
                                : 'border-[#54745A]/35 bg-[#54745A]/10 text-[#3B5540]'
                            }`}
                          >
                            {t.token}{' '}
                            <span className="opacity-75">
                              ({risky ? '+' : ''}
                              {t.contribution.toFixed(2)})
                            </span>
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* D + E: Human-Readable Explanation & Recommended Action */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="min-w-0 rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-6">
                  <h3 className="text-base font-bold text-[#202820]">
                    Human-Readable Explanation
                  </h3>
                  <p className="mt-3 break-words text-sm leading-relaxed text-[#434D44]">
                    {result.explanation}
                  </p>

                  {result.extracted_urls?.length > 0 && (
                    <div className="mt-5 border-t border-[#E8E7DF] pt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#5E685F]">
                        Extracted Links (Static Inspection Only)
                      </p>
                      <div className="space-y-2">
                        {result.extracted_urls.map((u, idx) => (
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
                </div>

                <div className="min-w-0 rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-6">
                  <h3 className="text-base font-bold text-[#202820]">
                    Recommended Action
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {result.recommendations?.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 break-words text-sm leading-relaxed text-[#434D44]">
                        <CheckCircle2
                          size={16}
                          className="mt-0.5 shrink-0 text-[#54745A]"
                        />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}
