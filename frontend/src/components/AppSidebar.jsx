import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Code2, Globe, LayoutDashboard, Mail, MailSearch, Shield, User } from 'lucide-react'
import Logo from './Logo.jsx'

const ANALYSIS_SUBITEMS = [
  { mode: 'email', label: 'Email Content', icon: Mail },
  { mode: 'url', label: 'URL Intelligence', icon: Globe },
  { mode: 'headers', label: 'Email Headers', icon: Shield },
  { mode: 'html', label: 'HTML Status', icon: Code2 },
]

export default function AppSidebar() {
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const activeMode = searchParams.get('mode') || 'email'
  const isAnalyze = pathname === '/analyze'

  return (
    <aside className="sticky top-0 z-20 flex w-full flex-col border-b border-[#323C33] bg-[#202820] text-[#E8E7DF] md:h-screen md:w-64 md:shrink-0 md:self-start md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 md:block md:border-b md:border-[#323C33] md:py-5">
        <Link
          to="/"
          className="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#54745A]"
        >
          <Logo light size="sm" />
        </Link>
        <p className="mt-1 hidden text-[11px] uppercase tracking-wider text-[#9AA59B] md:block">
          Security Research Suite
        </p>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A8B2A9] md:hidden">
          <User size={13} strokeWidth={1.8} />
          Analyst
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-4 py-4 md:py-6">
        <Link
          to="/analyze?mode=email"
          className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
            isAnalyze
              ? 'bg-[#2C362D] text-[#F6F5F0]'
              : 'text-[#C8CEC9] hover:bg-[#2C362D] hover:text-[#F6F5F0]'
          }`}
        >
          <MailSearch size={16} strokeWidth={1.8} className="shrink-0" />
          <span>Email Analysis</span>
        </Link>

        {/* Four multimodal sections nested inside Email Analysis */}
        <div className="mt-1 mb-2 ml-4 flex flex-col gap-1 border-l border-[#344035] pl-3">
          {ANALYSIS_SUBITEMS.map(({ mode, label, icon: Icon }) => {
            const active = isAnalyze && activeMode === mode
            return (
              <Link
                key={mode}
                to={`/analyze?mode=${mode}`}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-[#54745A] text-[#F6F5F0] shadow-xs'
                    : 'text-[#A8B2A9] hover:bg-[#2C362D] hover:text-[#F6F5F0]'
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
              ? 'bg-[#54745A] text-[#F6F5F0]'
              : 'text-[#C8CEC9] hover:bg-[#2C362D] hover:text-[#F6F5F0]'
          }`}
        >
          <LayoutDashboard size={16} strokeWidth={1.8} className="shrink-0" />
          <span>Dashboard</span>
        </Link>
      </nav>

      <div className="hidden border-t border-[#323C33] px-5 py-4 md:block">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#3E4A3F] bg-[#2C362D] text-[#E8E7DF]">
            <User size={16} strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#F6F5F0]">Security Analyst</p>
            <p className="truncate text-xs text-[#9AA59B]">Research Workspace</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
