import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Check,
  Cpu,
  Eye,
  Gauge,
  Layers,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import Footer from '../components/Footer.jsx'
import BrandWatermark from '../components/BrandWatermark.jsx'
import IntroSplash, { hasSeenIntro } from '../components/IntroSplash.jsx'

const EASE = [0.22, 1, 0.36, 1]

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'AI-Powered Detection',
    description:
      'Classifies suspicious emails into phishing, suspicious, or legitimate using a hybrid natural language and structural feature pipeline.',
  },
  {
    icon: Eye,
    title: 'Explainable AI Results',
    description:
      'Reveals the exact contribution of each signal using SHAP attribution so analysts can trust and audit every prediction.',
  },
  {
    icon: MailCheck,
    title: 'Email Threat Analysis',
    description:
      'Evaluates message tone, urgency cues, credential requests, sender reputation, and embedded links offline without opening malicious URLs.',
  },
  {
    icon: Gauge,
    title: 'Intelligent Risk Scoring',
    description:
      'Reports calibrated model probability separately from a 0–100 composite severity score for clearer triage decisions.',
  },
]

const STEPS = [
  {
    step: '01',
    title: 'Paste Your Email',
    description:
      'Submit suspicious email content along with an optional subject line and sender address.',
  },
  {
    step: '02',
    title: 'AI Analyses the Email',
    description:
      'Our hybrid machine learning model evaluates linguistic patterns, header indicators, and URL structure.',
  },
  {
    step: '03',
    title: 'Get Your Result',
    description:
      'Receive a classification verdict, calibrated risk score, plain-language summary, and SHAP feature chart.',
  },
]

const RESEARCH_ITEMS = [
  {
    icon: Cpu,
    title: 'Machine Learning Classification',
    description: 'Calibrated supervised classification trained on text patterns and interpretable email threat features.',
  },
  {
    icon: Layers,
    title: 'Hybrid Model Architecture',
    description: 'Combines out-of-fold TF-IDF NLP probability with structural, header, and URL cues in a gradient-boosted meta-model.',
  },
  {
    icon: BarChart3,
    title: 'SHAP Explainability',
    description: 'Computes mathematically consistent Shapley values via TreeSHAP to attribute risk positively or negatively per feature.',
  },
  {
    icon: Sparkles,
    title: 'Transparent Predictions',
    description: 'Translates raw feature attributions into readable explanations and actionable safety guidance for every analyst.',
  },
]

const INSPECTION_SIGNALS = [
  { label: 'Linguistic Tone', detail: 'Urgent language & pressure cues' },
  { label: 'URL Structure', detail: 'Offline lexical & TLD inspection' },
  { label: 'Sender Identity', detail: 'Domain reputation & impersonation' },
  { label: 'SHAP Attribution', detail: 'Exact per-feature contribution' },
]

const RIBBON_ITEMS = [
  'Hybrid ML Classification',
  'TreeSHAP Explainability',
  'Offline URL Inspection',
  'Calibrated Risk Probability',
  'Composite Severity Scoring',
  'Transparent Audit Trail',
]

function Reveal({ children, delay = 0, y = 14, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.55, delay, ease: EASE }}
      className={className}
      style={{ willChange: 'transform, opacity' }}
    >
      {children}
    </motion.div>
  )
}

export default function LandingPage() {
  const [signalIdx, setSignalIdx] = useState(0)
  const [showIntro, setShowIntro] = useState(() => !hasSeenIntro())

  useEffect(() => {
    const onReplay = () => setShowIntro(true)
    window.addEventListener('maya:replay-intro', onReplay)
    return () => window.removeEventListener('maya:replay-intro', onReplay)
  }, [])

  useEffect(() => {
    if (showIntro) return
    const timer = setInterval(() => {
      setSignalIdx((prev) => (prev + 1) % INSPECTION_SIGNALS.length)
    }, 3200)
    return () => clearInterval(timer)
  }, [showIntro])

  const activeSignal = INSPECTION_SIGNALS[signalIdx]

  return (
    <div id="top" className="relative min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <BrandWatermark />
      <IntroSplash open={showIntro} onClose={() => setShowIntro(false)} />
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-x-clip border-b border-[var(--border)]">
        {/* Very subtle architectural grid lines in top-right background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
            maskImage: 'radial-gradient(ellipse 60% 70% at 75% 45%, black 15%, transparent 75%)',
          }}
        />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-24 pb-12 sm:px-6 sm:pt-28 sm:pb-20 lg:grid-cols-12 lg:gap-12 lg:pt-32 lg:pb-24">
          <div className="min-w-0 lg:col-span-6">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="inline-flex max-w-full items-center gap-2 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1 text-[11px] font-medium tracking-wide text-[var(--brand)] sm:text-xs"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C00425]" />
              Explainable AI &middot; Cybersecurity Research
            </motion.p>

            <h1 className="mt-5 break-words text-[1.9rem] font-bold leading-[1.12] text-[var(--ink)] sm:mt-6 sm:text-5xl sm:leading-[1.1]">
              <motion.span
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
                className="block"
              >
                Detect Phishing.
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.18, ease: EASE }}
                className="block text-[var(--brand)]"
              >
                Understand Every Threat.
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.28, ease: EASE }}
              className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--ink-soft)] sm:mt-5 sm:text-base"
            >
              An Explainable AI-powered phishing detection platform designed to identify suspicious emails and provide transparent, understandable security insights.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.36, ease: EASE }}
              className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
            >
              <Link
                to="/analyze"
                className="group inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#C00425] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#5B0313] sm:w-auto"
              >
                Start Analysing
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex w-full items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--border)] sm:w-auto"
              >
                Learn More
              </a>
            </motion.div>

            {/* Quiet key highlights row */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.48, ease: EASE }}
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border)] pt-5 text-xs font-medium text-[var(--ink-muted)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Check size={13} className="text-[var(--brand)]" /> Real SHAP Attribution
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={13} className="text-[var(--brand)]" /> Offline Static URL Checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check size={13} className="text-[var(--brand)]" /> 3-Tier Verdict System
              </span>
            </motion.div>
          </div>

          {/* Right: Editorial Illustration + GPU-Composited Inspection Sweep */}
          <div className="min-w-0 lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
              className="relative"
            >
              <div className="relative overflow-hidden rounded-sm border border-[var(--border-strong)] bg-[var(--bg)] p-4 shadow-[0_14px_38px_-24px_rgba(32,40,32,0.28)]">
                {/* Corner drafting ticks */}
                <span aria-hidden="true" className="absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[var(--ink)]" />
                <span aria-hidden="true" className="absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#C00425]" />
                <span aria-hidden="true" className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#C00425]" />
                <span aria-hidden="true" className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b-2 border-r-2 border-[var(--ink)]" />

                {/* Subtle GPU-composited vertical verification hairline sweep */}
                <div className="hero-art-plate relative overflow-hidden rounded-sm border">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 inset-y-4 z-10 overflow-hidden"
                  >
                    <div className="scan-hairline h-[1px] w-full bg-gradient-to-r from-transparent via-[#C00425]/75 to-transparent" />
                  </div>

                  <img
                    src="/hero-envelope.jpg"
                    alt="Minimalist email envelope sealed with a security shield representing phishing verification"
                    className="hero-illustration relative z-0 mx-auto aspect-[4/3] w-full max-w-lg object-contain"
                  />
                </div>

                {/* Quiet inspection-layer readout cycling through real analysis dimensions */}
                <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-[var(--brand)]">
                      Inspection Layer &middot; 0{signalIdx + 1}/04
                    </p>
                    <div className="relative h-5 overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.p
                          key={activeSignal.label}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.35, ease: EASE }}
                          className="truncate text-xs font-medium text-[var(--ink)]"
                        >
                          {activeSignal.label}{' '}
                          <span className="font-normal text-[var(--ink-muted)]">&mdash; {activeSignal.detail}</span>
                        </motion.p>
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5 pl-2">
                    {INSPECTION_SIGNALS.map((s, i) => (
                      <button
                        key={s.label}
                        type="button"
                        aria-label={`Preview ${s.label}`}
                        aria-pressed={i === signalIdx}
                        onClick={() => setSignalIdx(i)}
                        className="flex h-7 items-center px-1"
                      >
                        <span
                          className={`block h-1.5 transition-all duration-300 ${
                            i === signalIdx ? 'w-5 bg-[#C00425]' : 'w-1.5 bg-[#C4C4C4] hover:bg-[#C00425]/50'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Subtle Research Signal Ribbon */}
      <div className="overflow-hidden border-b border-[var(--border)] bg-[var(--surface-muted)] py-3.5" aria-hidden="true">
        <div className="marquee-track">
          {[...RIBBON_ITEMS, ...RIBBON_ITEMS].map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="mx-7 inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]"
            >
              <span className="h-1 w-1 bg-[#C00425]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Features Section */}
      <section id="features" className="scroll-mt-24 border-b border-[var(--border)] py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
              Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[var(--ink)]">
              Built for accuracy and human clarity
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
              Traditional filters hide their reasoning behind opaque labels. Maya pairs reliable classification with feature-level transparency.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description }, index) => (
              <Reveal key={title} delay={index * 0.08} className="h-full">
                <div className="group flex h-full flex-col rounded-sm border border-[var(--border)] bg-[var(--surface)] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#C00425]/60 hover:shadow-[0_12px_28px_-20px_rgba(32,40,32,0.3)]">
                  <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--bg)] text-[var(--brand)] transition-colors duration-300 group-hover:bg-[#C00425] group-hover:text-[#FFFFFF]">
                    <Icon size={20} strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-5 text-base font-bold text-[var(--ink)]">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">{description}</p>
                  <div className="mt-auto pt-5">
                    <span className="block h-[1px] w-0 bg-[#C00425] transition-all duration-300 group-hover:w-full" />
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="scroll-mt-24 border-b border-[var(--border)] bg-[var(--surface-muted)] py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[var(--ink)]">
              How Maya Works
            </h2>
          </Reveal>

          <div className="relative mt-12">
            {/* Animated horizontal connector line on desktop */}
            <div className="pointer-events-none absolute top-[22px] right-12 left-12 hidden h-[1px] bg-[#C4C4C4] md:block" aria-hidden="true">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 1.0, delay: 0.15, ease: EASE }}
                className="h-full origin-left bg-[#C00425]"
              />
            </div>

            <div className="relative grid gap-8 md:grid-cols-3">
              {STEPS.map(({ step, title, description }, index) => (
                <Reveal key={step} delay={index * 0.14} className="h-full">
                  <div className="flex h-full flex-col">
                    <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-sm border border-[#C00425] bg-[var(--surface)] font-[Manrope] text-xs font-bold tracking-wider text-[var(--brand)]">
                      {step}
                    </div>
                    <div className="flex-1 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-7 transition-colors duration-200 hover:border-[#C00425]/60">
                      <span className="font-[Manrope] text-[11px] font-bold tracking-widest text-[var(--brand)]">
                        STEP {step}
                      </span>
                      <h3 className="mt-2.5 text-lg font-bold text-[var(--ink)]">{title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-soft)]">{description}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Research Technology Section */}
      <section id="research" className="scroll-mt-24 border-b border-[var(--border)] py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-4">
              <div className="lg:sticky lg:top-24">
                <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">
                  Research Foundation
                </p>
                <h2 className="mt-2 text-3xl font-bold text-[var(--ink)]">
                  Transparent security by design
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-soft)]">
                  Grounded in explainable machine learning research, every verdict is backed by reproducible feature attributions rather than post-hoc guesses.
                </p>
              </div>
            </Reveal>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
              {RESEARCH_ITEMS.map(({ icon: Icon, title, description }, index) => (
                <Reveal key={title} delay={index * 0.09} className="h-full">
                  <div className="group flex h-full gap-4 rounded-sm border border-[var(--border)] bg-[var(--surface)] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C00425]/50">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-[var(--bg)] text-[var(--ink)] transition-colors group-hover:bg-[#C00425] group-hover:text-[#FFFFFF]">
                      <Icon size={18} strokeWidth={1.75} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--ink)]">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-soft)]">{description}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal y={0}>
            <div className="relative overflow-hidden flex flex-col items-start justify-between gap-6 rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-8 sm:flex-row sm:items-center sm:px-12 sm:py-12">
              <span aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-1 bg-[#C00425]" />
              <div>
                <h2 className="text-xl font-bold text-[var(--ink)] sm:text-3xl">
                  Ready to analyse a suspicious email?
                </h2>
                <p className="mt-2 text-sm text-[var(--ink-soft)]">
                  Submit any message to inspect its phishing probability, risk score, and SHAP explanation.
                </p>
              </div>
              <Link
                to="/analyze"
                className="group inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-md bg-[#C00425] px-6 py-3 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#5B0313] sm:w-auto"
              >
                Start Analysis
                <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  )
}
