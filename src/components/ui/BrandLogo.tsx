import Image from 'next/image'

interface BrandLogoProps {
  showTagline?: boolean
  size?: 'sm' | 'md' | 'lg'
}

// The logo file is a wide horizontal lockup (icon + wordmark, ~3.62:1), not a square
// icon — width is derived from height at that ratio so it renders uncropped.
const LOGO_ASPECT_RATIO = 2304 / 636

const sizeMap = {
  sm: { logoHeight: 40, title: 'text-lg',  tagline: 'text-[10px]' },
  md: { logoHeight: 60, title: 'text-xl',  tagline: 'text-xs'     },
  lg: { logoHeight: 92, title: 'text-2xl', tagline: 'text-sm'     },
}

export default function BrandLogo({ showTagline = true, size = 'md' }: BrandLogoProps) {
  const s = sizeMap[size]

  return (
    <div className="flex flex-col items-center gap-2">
      <Image
        src="/envirocare-logo.png"
        alt="Envirocare Labs"
        width={Math.round(s.logoHeight * LOGO_ASPECT_RATIO)}
        height={s.logoHeight}
        className="object-contain max-w-full h-auto"
        priority
      />
      <div className="text-center">
        <p className={`${s.title} font-bold leading-tight tracking-tight`}>
          <span style={{ color: '#60ae56' }}>e</span>
          <span style={{ color: '#2b57a5' }}>STEP</span>
        </p>
        {showTagline && (
          <p className={`${s.tagline} text-gray-400 leading-snug mt-0.5`}>
            Structured Tracking &amp; Evaluation Platform
          </p>
        )}
      </div>
    </div>
  )
}