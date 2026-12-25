import { ShieldCheck } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

export default function Logo({ light = false, size = 'md' }) {
  const { isDark } = useTheme()
  const useLightText = light || isDark
  const iconBox = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'
  const iconSize = size === 'sm' ? 16 : 18
  const textClass = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex ${iconBox} items-center justify-center rounded-md ${
          useLightText ? 'bg-[#C00425] text-[#FFFFFF]' : 'bg-[#0D0D0D] text-[#FFFFFF]'
        }`}
      >
        <ShieldCheck size={iconSize} strokeWidth={1.85} />
      </span>
      <span
        className={`whitespace-nowrap font-[Manrope] font-bold tracking-tight ${textClass} ${
          useLightText ? 'text-[#FFFFFF]' : 'text-[#0D0D0D]'
        }`}
      >
        Maya
      </span>
    </span>
  )
}
