import { ShieldCheck } from 'lucide-react'

export default function Logo({ light = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'
  const iconSize = size === 'sm' ? 16 : 18
  const textClass = size === 'sm' ? 'text-base' : 'text-lg'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`inline-flex ${iconBox} items-center justify-center rounded-md ${
          light ? 'bg-[#54745A] text-[#F6F5F0]' : 'bg-[#202820] text-[#F6F5F0]'
        }`}
      >
        <ShieldCheck size={iconSize} strokeWidth={1.85} />
      </span>
      <span
        className={`whitespace-nowrap font-[Manrope] font-bold tracking-tight ${textClass} ${
          light ? 'text-[#F6F5F0]' : 'text-[#202820]'
        }`}
      >
        Maya Jaal
      </span>
    </span>
  )
}
