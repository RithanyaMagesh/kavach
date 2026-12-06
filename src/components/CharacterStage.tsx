import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'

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

export function CharacterStage({ src, alt, variant, className = '' }: CharacterStageProps) {
  const reduced = Boolean(useReducedMotion())
  const [failed, setFailed] = useState(false)

  return (
    <motion.div
      initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: reduced ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`relative mx-auto w-full max-w-[260px] ${className}`}
    >
      <CharacterOverlay variant={variant} reduced={reduced} />
      <motion.div
        animate={reduced ? { y: 0 } : { y: [0, -4, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        {!failed ? (
          <img
            src={src}
            alt={alt}
            onError={() => setFailed(true)}
            className="pointer-events-none relative z-10 mx-auto h-auto w-full max-w-[260px] object-contain mix-blend-multiply select-none"
          />
        ) : (
          <div className="h-44 w-full" aria-hidden="true" />
        )}
      </motion.div>
    </motion.div>
  )
}
