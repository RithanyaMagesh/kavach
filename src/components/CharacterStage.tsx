import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

export type CharacterVariant = 'siren' | 'deaf' | 'blind' | 'wheelchair'

interface CharacterStageProps {
  src: string
  alt: string
  variant: CharacterVariant
  className?: string
}

function CharacterOverlay({ variant, reduced }: { variant: CharacterVariant; reduced: boolean }) {
  if (variant === 'siren') {
    return (
      <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {[0, 1].map((i) => (
          <motion.path
            key={i}
            d="M170 42 C184 52, 184 74, 170 84"
            stroke="#B91C1C"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ opacity: 0.25 }}
            animate={reduced ? { opacity: 0.45 } : { opacity: [0.15, 0.75, 0.15], x: [i * 4, i * 4 + 8, i * 4] }}
            transition={reduced ? { duration: 0 } : { duration: 2.2, repeat: Infinity, delay: i * 0.6, ease: 'easeInOut' }}
          />
        ))}
      </svg>
    )
  }

  if (variant === 'deaf') {
    return (
      <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        <motion.circle
          cx="120"
          cy="118"
          r="26"
          stroke="#B91C1C"
          strokeWidth="1.5"
          initial={{ scale: 0.85, opacity: 0.3 }}
          animate={reduced ? { scale: 1, opacity: 0.35 } : { scale: [0.85, 1.35], opacity: [0.55, 0] }}
          transition={reduced ? { duration: 0 } : { duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
          style={{ transformOrigin: '120px 118px' }}
        />
        <motion.rect
          x="146"
          y="78"
          width="48"
          height="10"
          rx="2"
          fill="#1F4D3A"
          fillOpacity="0.16"
          stroke="#1F4D3A"
          strokeWidth="1"
          animate={reduced ? { y: 0 } : { y: [0, -3, 0] }}
          transition={reduced ? { duration: 0 } : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    )
  }

  if (variant === 'blind') {
    const bars = [14, 24, 18, 28, 16]
    return (
      <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {bars.map((h, i) => (
          <motion.rect
            key={i}
            x={168 + i * 7}
            y={104 - h / 2}
            width="3.5"
            height={h}
            rx="1.75"
            fill="#1F4D3A"
            fillOpacity="0.65"
            animate={reduced ? { scaleY: 1 } : { scaleY: [0.55, 1.2, 0.65, 1] }}
            transition={reduced ? { duration: 0 } : { duration: 1.9, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
            style={{ transformOrigin: `${169.75 + i * 7}px 104px` }}
          />
        ))}
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
      <motion.circle
        cx="188"
        cy="82"
        r="10"
        stroke="#B91C1C"
        strokeWidth="1.5"
        initial={{ scale: 0.8, opacity: 0.4 }}
        animate={reduced ? { scale: 1, opacity: 0.4 } : { scale: [0.8, 1.6], opacity: [0.6, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        style={{ transformOrigin: '188px 82px' }}
      />
    </svg>
  )
}

const transparentCache = new Map<string, string>()

function TransparentIllustration({ src, alt }: { src: string; alt: string }) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => transparentCache.get(src) ?? src)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (transparentCache.has(src)) return
    let active = true
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const d = frame.data
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i]
          const g = d[i + 1]
          const b = d[i + 2]
          if (r > 245 && g > 245 && b > 245) {
            d[i + 3] = 0
          } else if (r > 232 && g > 232 && b > 232) {
            const minCh = Math.min(r, g, b)
            d[i + 3] = Math.round(((245 - minCh) / 13) * d[i + 3])
          }
        }
        ctx.putImageData(frame, 0, 0)
        const out = canvas.toDataURL('image/png')
        transparentCache.set(src, out)
        if (active) setResolvedSrc(out)
      } catch {
        /* fallback to original src with mix-blend-multiply */
      }
    }
    img.src = src
    return () => {
      active = false
    }
  }, [src])

  const displaySrc = transparentCache.get(src) ?? resolvedSrc

  if (failed) return <div className="h-44 w-full" aria-hidden="true" />

  return (
    <img
      src={displaySrc}
      alt={alt}
      onError={() => setFailed(true)}
      className="pointer-events-none relative z-10 mx-auto h-auto w-full max-w-[260px] object-contain mix-blend-multiply select-none"
    />
  )
}

export function CharacterStage({ src, alt, variant, className = '' }: CharacterStageProps) {
  const reduced = Boolean(useReducedMotion())

  return (
    <div className={`relative mx-auto w-full max-w-[260px] ${className}`}>
      <CharacterOverlay variant={variant} reduced={reduced} />
      <motion.div
        animate={reduced ? { y: 0 } : { y: [0, -4, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <TransparentIllustration src={src} alt={alt} />
      </motion.div>
    </div>
  )
}
