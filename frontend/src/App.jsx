import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import LandingPage from './pages/LandingPage.jsx'
import AnalysisPage from './pages/AnalysisPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] px-6 text-[#202820]">
      <div className="w-full max-w-md rounded-sm border border-[#D5D3C8] bg-[#FCFBF8] p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#54745A]">404</p>
        <h1 className="mt-2 font-[Manrope] text-2xl font-bold text-[#202820]">Page not found</h1>
        <p className="mt-2 text-sm text-[#434D44]">
          The page you requested does not exist in PhishGuard.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-md bg-[#54745A] px-5 py-2.5 text-sm font-medium text-[#F6F5F0] transition-colors hover:bg-[#3F5944]"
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
            <Route path="/analyze" element={<AnalysisPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </BrowserRouter>
    </MotionConfig>
  )
}
