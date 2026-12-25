import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

export default function ThemeToggle({ variant = 'navbar', showLabel = false }) {
  const { isDark, toggleTheme } = useTheme()
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'

  const variantClasses =
    variant === 'burgundy'
      ? 'rounded-full border-white/20 bg-white/10 text-[#FFFFFF] hover:border-white/45 hover:bg-white/20 focus-visible:text-[#FFFFFF]'
      : variant === 'sidebar'
        ? 'rounded-md border-[#2A2A2A] bg-[#161616] text-[#F2F2F2] hover:border-[#C00425] hover:text-[#FFFFFF] focus-visible:text-[#FFFFFF]'
        : 'rounded-md border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)] hover:text-[#C00425] dark:text-[#F2F2F2] dark:hover:text-[#FFFFFF]'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 border transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C00425] ${
        showLabel ? 'px-2.5 text-xs font-medium' : 'w-9'
      } ${variantClasses}`}
    >
      {isDark ? <Sun size={15} strokeWidth={1.9} /> : <Moon size={15} strokeWidth={1.9} />}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  )
}
