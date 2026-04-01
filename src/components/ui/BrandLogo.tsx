import Image from 'next/image'

interface BrandLogoProps {
  showTagline?: boolean
  size?: 'sm' | 'md' | 'lg'
}

const sizeMap = {
  sm: { logo: 48,  title: 'text-lg',  tagline: 'text-[10px]' },
  md: { logo: 72,  title: 'text-xl',  tagline: 'text-xs'     },
  lg: { logo: 224,  title: 'text-2xl', tagline: 'text-sm'     },
}

export default function BrandLogo({ showTagline = true, size = 'md' }: BrandLogoProps) {
  const s = sizeMap[size]

  return (
    <div className="flex flex-col items-center gap-2">
      <Image
        src="/envirocare-logo.png"
        alt="Envirocare Labs"
        width={s.logo}
        height={s.logo}
        className="rounded-full object-contain"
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