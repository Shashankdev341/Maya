import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Volume2, VolumeX } from 'lucide-react'

const PLAYBACK_RATE = 0.85

export function hasSeenIntro() {
  if (typeof window === 'undefined') return true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true
  return false
}

export function markIntroSeen() {
  // Intentionally no-op: intro replays on every refresh of the landing page.
}

export default function IntroSplash({ open, onClose }) {
  const videoRef = useRef(null)
  const closedRef = useRef(false)
  const onCloseRef = useRef(onClose)
  const [progress, setProgress] = useState(0)
  const [videoReady, setVideoReady] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const finish = useCallback(() => {
    if (closedRef.current) return
    closedRef.current = true
    const el = videoRef.current
    if (el) {
      el.pause()
      el.muted = true
    }
    markIntroSeen()
    onCloseRef.current?.()
  }, [])

  const toggleSound = useCallback((e) => {
    e.stopPropagation()
    const el = videoRef.current
    if (!el) return
    const nextMuted = !el.muted
    el.muted = nextMuted
    if (!nextMuted) {
      el.volume = 0.85
      el.play().catch(() => {})
    }
    setIsMuted(nextMuted)
  }, [])

  useEffect(() => {
    if (!open) return
    closedRef.current = false
    setProgress(0)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        finish()
      }
    }
    window.addEventListener('keydown', onKey)

    // Safety fallback (sized for full 10s video at 0.85x speed ~11.8s + buffer)
    const fallback = window.setTimeout(finish, 18000)

    const el = videoRef.current
    if (el) {
      el.currentTime = 0
      el.playbackRate = PLAYBACK_RATE
      el.preservesPitch = true
      el.volume = 0.85

      // Try playing with audio first; if browser blocks unmuted autoplay, fall back smoothly to muted
      el.muted = false
      const playPromise = el.play()
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsMuted(false)
          })
          .catch(() => {
            if (!videoRef.current || closedRef.current) return
            el.muted = true
            setIsMuted(true)
            el.play().catch(() => {
              window.setTimeout(finish, 800)
            })
          })
      }
    }

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(fallback)
    }
  }, [open, finish])

  const phase =
    progress < 0.35
      ? { label: 'Initializing Core', dot: 'bg-[#C00425]' }
      : progress < 0.78
        ? { label: 'Shielding Threats', dot: 'bg-[#FF4D6D]' }
        : { label: 'System Verified', dot: 'bg-[#2EA36E]' }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="maya-intro"
          role="dialog"
          aria-modal="true"
          aria-label="Maya introduction video — click anywhere to enter website"
          onClick={finish}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-[#070204] text-[#FFFFFF] select-none"
        >
          {/* Ambient burgundy cinema glow behind full uncropped 16:9 video */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 75% 65% at 50% 50%, rgba(89, 2, 18, 0.38) 0%, rgba(7, 2, 4, 0.98) 78%)',
            }}
          />

          {/* Full-screen edge-to-edge video (full 10s duration, zero extra zoom scale) */}
          <video
            ref={videoRef}
            src="/maya-intro.mp4"
            poster="/maya-intro-poster.jpg"
            autoPlay
            loop={false}
            playsInline
            preload="auto"
            onCanPlay={(e) => {
              e.currentTarget.playbackRate = PLAYBACK_RATE
              e.currentTarget.preservesPitch = true
              setVideoReady(true)
            }}
            onTimeUpdate={(e) => {
              const el = e.currentTarget
              if (el.duration > 0) {
                setProgress(Math.min(1, el.currentTime / el.duration))
              }
            }}
            onEnded={finish}
            onError={finish}
            className={`absolute inset-0 z-0 h-full w-full object-cover transition-opacity duration-500 ${
              videoReady ? 'opacity-100' : 'opacity-95'
            }`}
          />

          {/* Full-screen edge-to-edge video */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-[#070204]/55 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-[#070204]/55 to-transparent"
          />

          {/* Top frosted HUD */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 pt-4 sm:px-8 sm:pt-6">
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#590212]/65 px-3.5 py-2 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFFFFF] p-0.5 shadow-xs">
                <img src="/maya-logo-mark.png" alt="Maya logo" className="h-full w-full object-contain" />
              </span>
              <span className="font-[Manrope] text-sm font-bold tracking-tight text-[#FFFFFF] sm:text-base">
                Maya
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-[#F0DADF] sm:inline">
                &middot; Explainable Phishing Defense
              </span>
            </motion.div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleSound}
                aria-label={isMuted ? 'Unmute intro audio' : 'Mute intro audio'}
                title={isMuted ? 'Turn sound on' : 'Mute sound'}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#590212]/65 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#FFFFFF] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl transition-all duration-200 hover:border-white/40 hover:bg-[#590212]/90 sm:text-[11px]"
              >
                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                <span className="hidden sm:inline">{isMuted ? 'Sound Off' : 'Sound On'}</span>
              </button>

              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18 }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#F2F2F2] backdrop-blur-md sm:px-3.5 sm:text-[11px]"
              >
                <span className={`h-2 w-2 animate-pulse rounded-full ${phase.dot}`} />
                <span>{phase.label}</span>
              </motion.div>
            </div>
          </div>

          {/* Subtle non-intrusive bottom hint */}
          <p className="pointer-events-none absolute inset-x-0 bottom-4 z-20 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-[#F5E1E5]/60 sm:bottom-5">
            Click anywhere to enter
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
