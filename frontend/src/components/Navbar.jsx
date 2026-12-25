import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll } from 'framer-motion'
import { ArrowRight, Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const NAV_LINK_CLASS =
  'relative rounded-full px-3.5 py-1.5 text-sm font-medium text-[#F5E1E5] transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/12 hover:text-[#FFFFFF] after:pointer-events-none after:absolute after:inset-x-4 after:bottom-0.5 after:h-[1.5px] after:origin-center after:scale-x-0 after:rounded-full after:bg-[#FFFFFF]/85 after:transition-transform after:duration-200 hover:after:scale-x-100'

export default function Navbar() {
  const { scrollYProgress } = useScroll()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="pointer-events-auto relative mx-auto max-w-6xl overflow-hidden rounded-full border border-white/20 bg-[#590212]/78 text-[#FFFFFF] shadow-[0_14px_36px_-10px_rgba(20,0,5,0.55),inset_0_1px_0_rgba(255,255,255,0.24)] backdrop-blur-xl backdrop-saturate-150 transition-all duration-300 hover:border-white/30 hover:bg-[#590212]/84 hover:shadow-[0_18px_42px_-10px_rgba(89,2,18,0.65),inset_0_1px_0_rgba(255,255,255,0.32)]">
        {/* Subtle top specular glass sheen */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/14 via-transparent to-black/15"
        />

        <div className="relative flex h-14 items-center justify-between px-4 sm:h-16 sm:px-6">
          <Link
            to="/"
            className="shrink-0 rounded-full px-1 transition-transform duration-200 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFFFFF]"
          >
            <Logo light />
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex">
            <Link to="/" className={NAV_LINK_CLASS}>
              Home
            </Link>
            <Link to="/platform?tab=features" className={NAV_LINK_CLASS}>
              Features
            </Link>
            <Link to="/platform?tab=workflow" className={NAV_LINK_CLASS}>
              How It Works
            </Link>
            <Link to="/platform?tab=architecture" className={NAV_LINK_CLASS}>
              Architecture
            </Link>
            <Link to="/dashboard" className={NAV_LINK_CLASS}>
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle variant="burgundy" />
            <Link
              to="/analyze"
              className="group inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#C00425]/92 px-4 py-2 text-xs font-semibold text-[#FFFFFF] ring-1 ring-inset ring-white/25 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#D90B2F] hover:shadow-[0_8px_20px_-4px_rgba(192,4,37,0.75)] active:translate-y-0 sm:px-5 sm:text-sm"
            >
              <span>Get Started</span>
              <ArrowRight size={14} className="hidden transition-transform duration-200 group-hover:translate-x-0.5 sm:inline-block" />
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-[#FFFFFF] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/20 md:hidden"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Direct scroll-linked hairline inset cleanly inside pill curve */}
        <div className="pointer-events-none absolute inset-x-7 bottom-0 h-[2px] overflow-hidden rounded-full">
          <motion.div
            style={{ scaleX: scrollYProgress }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#FFFFFF]/65 via-[#FFFFFF] to-[#FF6B81] will-change-transform"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Detached frosted glass mobile drawer */}
      {menuOpen && (
        <nav className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-3xl border border-white/20 bg-[#590212]/88 px-3 py-2.5 shadow-[0_14px_34px_-10px_rgba(20,0,5,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-xl backdrop-saturate-150 md:hidden">
          <div className="flex flex-col gap-1 text-sm font-medium text-[#F5E1E5]">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-4 py-2.5 transition-colors hover:bg-white/14 hover:text-[#FFFFFF]"
            >
              Home
            </Link>
            <Link
              to="/platform?tab=features"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-4 py-2.5 transition-colors hover:bg-white/14 hover:text-[#FFFFFF]"
            >
              Features
            </Link>
            <Link
              to="/platform?tab=workflow"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-4 py-2.5 transition-colors hover:bg-white/14 hover:text-[#FFFFFF]"
            >
              How It Works
            </Link>
            <Link
              to="/platform?tab=architecture"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-4 py-2.5 transition-colors hover:bg-white/14 hover:text-[#FFFFFF]"
            >
              Architecture
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-4 py-2.5 transition-colors hover:bg-white/14 hover:text-[#FFFFFF]"
            >
              Dashboard
            </Link>
          </div>
        </nav>
      )}
    </header>
  )
}
