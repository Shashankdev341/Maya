import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import LandingPage from './pages/LandingPage.jsx'
import PlatformPage from './pages/PlatformPage.jsx'
import AnalysisPage from './pages/AnalysisPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[var(--ink)]">
      <div className="w-full max-w-md rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand)]">404</p>
        <h1 className="mt-2 font-[Manrope] text-2xl font-bold text-[var(--ink)]">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--ink-soft)]">
          The page you requested does not exist in Maya.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-[#C00425] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#5B0313]"
        >
          Back to Home
        </Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/platform" element={<PlatformPage />} />
            <Route path="/analyze" element={<AnalysisPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </MotionConfig>
  )
}
