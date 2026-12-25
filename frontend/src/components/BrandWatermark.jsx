export default function BrandWatermark({ offsetForSidebar = false }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden select-none ${
        offsetForSidebar ? 'md:left-64' : ''
      }`}
    >
      <img
        src="/maya-logo-mark.png"
        alt=""
        className="w-[min(68vw,500px)] max-w-none object-contain opacity-[0.04] dark:opacity-[0.055]"
      />
    </div>
  )
}
