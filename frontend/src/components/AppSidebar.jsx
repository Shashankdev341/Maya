import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Code2, Globe, LayoutDashboard, Mail, MailSearch, Shield, User } from 'lucide-react'
import Logo from './Logo.jsx'
import ThemeToggle from './ThemeToggle.jsx'

const ANALYSIS_SUBITEMS = [
  { mode: 'email', label: 'Email Content', shortLabel: 'Email', icon: Mail },
  { mode: 'url', label: 'URL Intelligence', shortLabel: 'URL', icon: Globe },
  { mode: 'headers', label: 'Email Headers', shortLabel: 'Headers', icon: Shield },
  { mode: 'html', label: 'HTML Status', shortLabel: 'HTML', icon: Code2 },
]

export default function AppSidebar() {
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const activeMode = searchParams.get('mode') || 'email'
  const isAnalyze = pathname === '/analyze'

  return (
    <aside className="sticky top-0 z-20 flex w-full flex-col border-b border-[#242424] bg-[#080808] text-[#D9D9D9] md:h-screen md:w-64 md:shrink-0 md:self-start md:border-r md:border-b-0">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 py-3 sm:px-6 md:block md:border-b md:border-[#242424] md:py-5">
        <Link
          to="/"
          className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C00425]"
        >
          <Logo light size="sm" />
        </Link>
        <p className="mt-1 hidden text-[11px] uppercase tracking-wider text-[#A3A3A3] md:block">
          Security Research Suite
        </p>
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle variant="sidebar" />
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#BDBDBD]">
            <User size={13} strokeWidth={1.8} />
            Analyst
          </span>
        </div>
      </div>

      {/* Mobile compact navigation (<768px) */}
      <nav className="px-4 pb-2.5 md:hidden">
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/analyze?mode=email"
            className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              isAnalyze
                ? 'bg-[#C00425] text-[#F2F2F2]'
                : 'bg-[#161616] text-[#E0E0E0] hover:text-[#F2F2F2]'
            }`}
          >
            <MailSearch size={15} strokeWidth={1.8} className="shrink-0" />
            <span>Email Analysis</span>
          </Link>
          <Link
            to="/dashboard"
            className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors ${
              pathname === '/dashboard'
                ? 'bg-[#C00425] text-[#F2F2F2]'
                : 'bg-[#161616] text-[#E0E0E0] hover:text-[#F2F2F2]'
            }`}
          >
            <LayoutDashboard size={15} strokeWidth={1.8} className="shrink-0" />
            <span>Dashboard</span>
          </Link>
        </div>

        {/* Compact horizontal mode tabs only when on /analyze */}
        {isAnalyze && (
          <div className="mt-2 grid grid-cols-4 gap-1 border-t border-[#242424] pt-2">
            {ANALYSIS_SUBITEMS.map(({ mode, shortLabel, icon: Icon }) => {
              const active = activeMode === mode
              return (
                <Link
                  key={mode}
                  to={`/analyze?mode=${mode}`}
                  className={`flex items-center justify-center gap-1 whitespace-nowrap rounded-sm px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-[#5B0313] text-[#F2F2F2] ring-1 ring-[#C00425]'
                      : 'text-[#BDBDBD] hover:bg-[#161616] hover:text-[#F2F2F2]'
                  }`}
                >
                  <Icon size={12} strokeWidth={1.8} className="shrink-0" />
                  <span>{shortLabel}</span>
                </Link>
              )
            })}
          </div>
        )}
      </nav>

      {/* Desktop nested sidebar (>=768px) — preserves Sofiur's multimodal layout */}
      <nav className="hidden flex-1 flex-col gap-1 px-4 py-6 md:flex">
        <Link
          to="/analyze?mode=email"
          className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
            isAnalyze
              ? 'bg-[#161616] text-[#F2F2F2]'
              : 'text-[#E0E0E0] hover:bg-[#161616] hover:text-[#F2F2F2]'
          }`}
        >
          <MailSearch size={16} strokeWidth={1.8} className="shrink-0" />
          <span>Email Analysis</span>
        </Link>

        <div className="mt-1 mb-2 ml-4 flex flex-col gap-1 border-l border-[#1A1A1A] pl-3">
          {ANALYSIS_SUBITEMS.map(({ mode, label, icon: Icon }) => {
            const active = isAnalyze && activeMode === mode
            return (
              <Link
                key={mode}
                to={`/analyze?mode=${mode}`}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-[#C00425] text-[#F2F2F2] shadow-xs'
                    : 'text-[#BDBDBD] hover:bg-[#161616] hover:text-[#F2F2F2]'
                }`}
              >
                <Icon size={14} strokeWidth={1.8} className="shrink-0" />
                <span>{label}</span>
              </Link>
            )
          })}
        </div>

        <Link
          to="/dashboard"
          className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
            pathname === '/dashboard'
              ? 'bg-[#C00425] text-[#F2F2F2]'
              : 'text-[#E0E0E0] hover:bg-[#161616] hover:text-[#F2F2F2]'
          }`}
        >
          <LayoutDashboard size={16} strokeWidth={1.8} className="shrink-0" />
          <span>Dashboard</span>
        </Link>
      </nav>

      <div className="hidden border-t border-[#242424] px-5 py-4 md:block">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1F1F1F] bg-[#161616] text-[#D9D9D9]">
              <User size={16} strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#F2F2F2]">Security Analyst</p>
              <p className="truncate text-xs text-[#A3A3A3]">Research Workspace</p>
            </div>
          </div>
          <ThemeToggle variant="sidebar" />
        </div>
      </div>
    </aside>
  )
}
