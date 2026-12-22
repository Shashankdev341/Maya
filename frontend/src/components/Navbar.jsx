import { Link } from 'react-router-dom'
import { motion, useScroll } from 'framer-motion'
import Logo from './Logo.jsx'

export default function Navbar() {
  const { scrollYProgress } = useScroll()

  return (
    <header className="sticky top-0 z-30 border-b border-[#E8E7DF] bg-[#F6F5F0]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link to="/" className="transition-opacity hover:opacity-85 focus:outline-none">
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

        <Link
          to="/analyze"
          className="inline-flex items-center justify-center rounded-md bg-[#54745A] px-4 py-2 text-sm font-medium text-[#F6F5F0] transition-colors hover:bg-[#3F5944]"
        >
          Get Started
        </Link>
      </div>

      {/* Direct scroll-linked hairline (no spring overshoot or top/bottom jitter) */}
      <motion.div
        style={{ scaleX: scrollYProgress }}
        className="h-[2px] origin-left bg-[#54745A] will-change-transform"
        aria-hidden="true"
      />
    </header>
  )
}
