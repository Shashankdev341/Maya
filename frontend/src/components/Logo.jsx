import { useTheme } from '../context/ThemeContext.jsx'

export default function Logo({ light = false, size = 'md' }) {
  const { isDark } = useTheme()
  const useLightText = light || isDark
  const iconBox = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'
  const textClass = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex ${iconBox} shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFFFFF] p-0.5 shadow-sm ring-1 ring-black/10`}
      >
        <img
          src="/maya-logo-mark.png"
          alt="Maya logo"
          className="h-full w-full object-contain"
        />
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
