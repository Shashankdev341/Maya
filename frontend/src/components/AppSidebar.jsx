import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, MailSearch, User } from 'lucide-react'
import Logo from './Logo.jsx'

export default function AppSidebar() {
  const { pathname } = useLocation()

  const navItems = [
    { to: '/analyze', label: 'Email Analysis', icon: MailSearch },
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ]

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

      <nav className="grid grid-cols-2 gap-1.5 px-4 pb-3 md:flex md:flex-1 md:flex-col md:gap-1.5 md:py-6">
        {navItems.map(({ to, label, icon: Icon }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-xs font-medium transition-colors sm:text-sm md:justify-start md:gap-3 md:px-3.5 md:py-2.5 ${
                active
                  ? 'bg-[#54745A] text-[#F6F5F0]'
                  : 'text-[#C8CEC9] hover:bg-[#2C362D] hover:text-[#F6F5F0]'
              }`}
            >
              <Icon size={16} strokeWidth={1.8} className="shrink-0" />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="hidden border-t border-[#323C33] px-5 py-4 md:block">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#3E4A3F] bg-[#2C362D] text-[#E8E7DF]">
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
