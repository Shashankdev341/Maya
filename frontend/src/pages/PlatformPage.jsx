import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  Cpu,
  Layers,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'

const TABS = [
  { id: 'features', label: 'Core Features', icon: Sparkles },
  { id: 'workflow', label: 'How It Works', icon: Workflow },
  { id: 'architecture', label: 'Architecture & XAI', icon: Layers },
]

const FEATURE_CARDS = [
  {
    icon: Cpu,
    title: 'Machine Learning Classification',
    description:
      'Calibrated supervised classification trained on linguistic patterns and interpretable email threat features.',
    detail:
      'Uses stratified cross-validation and Platt scaling (CalibratedClassifierCV) so reported probabilities reflect true likelihoods rather than raw scores.',
  },
  {
    icon: Layers,
    title: 'Hybrid Model Architecture',
    description:
      'Combines out-of-fold TF-IDF NLP probability with structural, header, and URL cues in a gradient-boosted meta-model.',
    detail:
      'Decouples text representation from domain/header heuristics so missing modalities are tracked explicitly instead of silently imputed.',
  },
  {
    icon: BarChart3,
    title: 'SHAP Explainability',
    description:
      'Computes mathematically consistent Shapley values via TreeSHAP to attribute risk positively or negatively per feature.',
    detail:
      'Every prediction surfaces exact local contributions alongside top weighted NLP tokens for analyst auditability.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Predictions',
    description:
      'Translates raw feature attributions into readable explanations and actionable safety guidance for every analyst.',
    detail:
      'Separates calibrated model probability from operational risk scores and flags uncertain cases rather than over-claiming.',
  },
]

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit Evidence',
    summary: 'Paste email text, attach an .eml file or screenshot, or inspect a URL, header, or HTML snippet.',
    details: 'Inputs are parsed strictly offline without executing attachments, scripts, or remote HTTP fetches.',
  },
  {
    step: '02',
    title: 'Hybrid Multimodal Analysis',
    summary: 'Specialized analyzers extract lexical, structural, header (SPF/DKIM/DMARC), and DOM signals.',
    details: 'Out-of-fold TF-IDF text probabilities are combined with domain features in the calibrated meta-model.',
  },
  {
    step: '03',
    title: 'Explainable Verdict',
    summary: 'Review the calibrated probability, TreeSHAP chart, consistency checks, and recommended actions.',
    details: 'All analyses persist to the Dashboard telemetry database (PostgreSQL with local SQLite fallback).',
  },
]

const STACK_PILLS = [
  'React 19 + Vite',
  'Tailwind CSS',
  'FastAPI',
  'SQLAlchemy',
  'TF-IDF + LogisticRegression',
  'Gradient Boosting / XGBoost',
  'TreeSHAP Explainability',
  'tldextract (PSL)',
]

export default function PlatformPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'features'
  const [openFeature, setOpenFeature] = useState(null)
  const [openStep, setOpenStep] = useState('01')

  const selectTab = (id) => {
    setSearchParams({ tab: id })
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-24 pb-16 sm:px-6 sm:pt-28">
        {/* Compact Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
              Maya Platform
            </p>
            <h1 className="mt-1.5 text-2xl font-bold sm:text-3xl">
              Explore System Capabilities
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-[var(--ink-soft)]">
              Switch tabs below to inspect features, workflow stages, and explainable ML architecture without endless scrolling.
            </p>
          </div>
          <Link
            to="/analyze"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-[#C00425] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#5B0313]"
          >
            Open Analyzer
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Tab Bar */}
        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => selectTab(id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'border-[#C00425] bg-[#C00425] text-white'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-soft)] hover:border-[#C00425]/50 hover:text-[var(--ink)]'
                }`}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            )
          })}
        </div>

        {/* Tab Content */}
        <div className="mt-8">
          {activeTab === 'features' && (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-2">
              {FEATURE_CARDS.map(({ icon: Icon, title, description, detail }) => {
                const expanded = openFeature === title
                return (
                  <div
                    key={title}
                    className="flex flex-col rounded-sm border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[#C00425]/50 sm:p-6"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[var(--bg)] text-[var(--brand)] sm:h-10 sm:w-10">
                        <Icon size={17} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-xs font-bold leading-snug sm:text-base">{title}</h2>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--ink-soft)] sm:text-sm sm:leading-relaxed">
                          {description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpenFeature(expanded ? null : title)}
                      className="mt-4 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-[var(--brand)] hover:underline sm:text-xs"
                    >
                      <span>{expanded ? 'Hide details' : 'Learn more'}</span>
                      <ChevronDown
                        size={13}
                        className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {expanded && (
                      <p className="mt-2.5 border-t border-[var(--border)] pt-2.5 text-[11px] leading-relaxed text-[var(--ink-soft)] sm:text-xs">
                        {detail}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'workflow' && (
            <div className="space-y-3">
              {WORKFLOW_STEPS.map(({ step, title, summary, details }) => {
                const expanded = openStep === step
                return (
                  <div
                    key={step}
                    className="rounded-sm border border-[var(--border)] bg-[var(--surface)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenStep(expanded ? null : step)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <div className="flex items-center gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-[#C00425]/40 text-xs font-bold text-[var(--brand)]">
                          {step}
                        </span>
                        <div>
                          <h2 className="text-sm font-bold sm:text-base">{title}</h2>
                          <p className="mt-0.5 text-xs text-[var(--ink-soft)] sm:text-sm">{summary}</p>
                        </div>
                      </div>
                      <ChevronDown
                        size={16}
                        className={`shrink-0 text-[var(--ink-soft)] transition-transform ${
                          expanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <div className="border-t border-[var(--border)] px-5 py-3.5 text-xs leading-relaxed text-[var(--ink-soft)] sm:text-sm">
                        {details}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {activeTab === 'architecture' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="text-base font-bold">Multimodal Pipeline</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                  Maya isolates parsing, feature extraction, consistency verification, model inference, and presentation behind typed Pydantic contracts so each modality can operate independently.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {STACK_PILLS.map((pill) => (
                    <span
                      key={pill}
                      className="rounded-sm border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink-soft)]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-sm border border-[var(--border)] bg-[var(--surface)] p-6">
                <h2 className="text-base font-bold">Explainability & Calibration</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                  TreeSHAP computes exact local feature attributions for the meta-classifier while Platt scaling calibrates phishing probabilities. Missing modalities are tracked explicitly rather than filled with misleading zeros.
                </p>
                <Link
                  to="/dashboard"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand)] hover:underline"
                >
                  View live telemetry dashboard
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
