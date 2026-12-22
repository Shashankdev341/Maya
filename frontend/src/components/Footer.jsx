import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-[#E8E7DF] bg-[#202820] text-[#E8E7DF]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo light size="sm" />
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#A8B2A9]">
            Explainable AI-based phishing email detection powered by hybrid machine learning and SHAP attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-[#D5D3C8]">
          <a href="#top" className="transition-colors hover:text-[#F6F5F0]">
            Home
          </a>
          <a href="#features" className="transition-colors hover:text-[#F6F5F0]">
            Features
          </a>
          <Link to="/dashboard" className="transition-colors hover:text-[#F6F5F0]">
            Dashboard
          </Link>
          <a href="#research" className="transition-colors hover:text-[#F6F5F0]">
            About
          </a>
        </div>
      </div>

      <div className="border-t border-[#323C33]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-6 py-4 text-xs text-[#9AA59B] sm:flex-row">
          <span>&copy; {new Date().getFullYear()} PhishGuard Research Project. All rights reserved.</span>
          <span>Offline static URL inspection &middot; Transparent SHAP explainability</span>
        </div>
      </div>
    </footer>
  )
}
