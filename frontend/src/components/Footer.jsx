import { Link } from 'react-router-dom'
import Logo from './Logo.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-[#7A1023] bg-[#590212] text-[#F2E2E5]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-10">
        <div>
          <Logo light size="sm" />
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#E6CFD4]">
            Explainable AI-based phishing email detection powered by hybrid machine learning and SHAP attribution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-[#F0DADF]">
          <a href="#top" className="transition-colors hover:text-[#FFFFFF]">
            Home
          </a>
          <a href="#features" className="transition-colors hover:text-[#FFFFFF]">
            Features
          </a>
          <Link to="/dashboard" className="transition-colors hover:text-[#FFFFFF]">
            Dashboard
          </Link>
          <a href="#research" className="transition-colors hover:text-[#FFFFFF]">
            About
          </a>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('maya:replay-intro'))}
            className="transition-colors hover:text-[#FFFFFF]"
          >
            Replay Intro
          </button>
        </div>
      </div>

      <div className="border-t border-[#7A1023]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-4 text-xs text-[#DFC2C8] sm:flex-row sm:px-6">
          <span>&copy; {new Date().getFullYear()} Maya Research Project. All rights reserved.</span>
          <span>Offline static URL inspection &middot; Transparent SHAP explainability</span>
        </div>
      </div>
    </footer>
  )
}
