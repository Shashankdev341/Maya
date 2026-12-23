import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'

export default function Navbar() {
  const { scrollYProgress } = useScroll()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E7DF] bg-[#F6F5F0]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          to="/"
          className="rounded-sm transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#54745A]"
        >
          <Logo />
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-[#434D44] md:flex">
          <a href="#top" className="relative py-1 transition-colors hover:text-[#202820]">
            Home
          </a>
          <a href="#features" className="relative py-1 transition-colors hover:text-[#202820]">
            Features
          </a>
          <a href="#how-it-works" className="relative py-1 transition-colors hover:text-[#202820]">
            How It Works
          </a>
          <Link to="/dashboard" className="relative py-1 transition-colors hover:text-[#202820]">
            Dashboard
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            to="/analyze"
            className="inline-flex items-center justify-center rounded-md bg-[#54745A] px-4 py-2 text-sm font-medium text-[#F6F5F0] transition-colors hover:bg-[#3F5944]"
          >
            Get Started
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#D5D3C8] bg-[#FCFBF8] text-[#202820] md:hidden"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav className="border-t border-[#E8E7DF] bg-[#FCFBF8] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium text-[#434D44]">
            <a href="#top" onClick={() => setMenuOpen(false)} className="hover:text-[#202820]">
              Home
            </a>
            <a href="#features" onClick={() => setMenuOpen(false)} className="hover:text-[#202820]">
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="hover:text-[#202820]">
              How It Works
            </a>
            <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="hover:text-[#202820]">
              Dashboard
            </Link>
          </div>
        </nav>
      )}

      {/* Direct scroll-linked hairline (no spring overshoot or top/bottom jitter) */}
      <motion.div
        style={{ scaleX: scrollYProgress }}
        className="h-[2px] origin-left bg-[#54745A] will-change-transform"
        aria-hidden="true"
      />
    </header>
  )
}
