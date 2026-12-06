import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'

export type VignetteVariant = 'siren' | 'deaf' | 'blind' | 'morph'

interface AnimatedVignetteProps {
  imageSrc?: string
  fallbackArt?: ReactNode
  variant: VignetteVariant
  alt?: string
  className?: string
}

function MicroEffects({ variant, reduced }: { variant: VignetteVariant; reduced: boolean }) {
  if (variant === 'siren') {
    return (
      <svg viewBox="0 0 160 160" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <motion.circle
            key={i}
            cx="80"
            cy="80"
            r="26"
            stroke="#B91C1C"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            initial={{ scale: 0.7, opacity: reduced ? 0.25 : 0.45 }}
            animate={
              reduced
                ? { scale: 1 + i * 0.35, opacity: 0.22 - i * 0.05 }
                : { scale: [0.7, 1.9], opacity: [0.45, 0] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 2.8, repeat: Infinity, delay: i * 0.9, ease: 'easeOut' }
            }
            style={{ transformOrigin: '80px 80px' }}
          />
        ))}
      </svg>
    )
  }

  if (variant === 'deaf') {
    return (
      <svg viewBox="0 0 180 140" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {[0, 1].map((i) => (
          <motion.path
            key={i}
            d="M34 46C25 60 25 80 34 94"
            stroke="#B91C1C"
            strokeWidth="1.5"
            strokeLinecap="round"
            initial={{ opacity: 0.2 }}
            animate={reduced ? { opacity: 0.45 } : { opacity: [0.15, 0.75, 0.15], x: [-2 * i, -6 - 2 * i, -2 * i] }}
            transition={reduced ? { duration: 0 } : { duration: 2.2, repeat: Infinity, delay: i * 0.5, ease: 'easeInOut' }}
          />
        ))}
        <motion.rect
          x="114"
          y="22"
          width="50"
          height="10"
          rx="2"
          fill="#B91C1C"
          fillOpacity="0.16"
          stroke="#B91C1C"
          strokeWidth="1"
          initial={{ x: 0, opacity: 0.85 }}
          animate={reduced ? { x: 0, opacity: 0.9 } : { x: [6, 0, 0, 6], opacity: [0, 1, 1, 0] }}
          transition={reduced ? { duration: 0 } : { duration: 4, repeat: Infinity, ease: 'easeOut' }}
        />
      </svg>
    )
  }

  if (variant === 'blind') {
    const heights = [14, 26, 18, 30, 16]
    return (
      <svg viewBox="0 0 180 140" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        {heights.map((h, i) => (
          <motion.rect
            key={i}
            x={136 + i * 7}
            y={70 - h / 2}
            width="3.5"
            height={h}
            rx="1.75"
            fill="#1F4D3A"
            fillOpacity="0.7"
            animate={
              reduced
                ? { scaleY: 1 }
                : { scaleY: [0.55, 1.15, 0.65, 1, 0.55] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 1.8, repeat: Infinity, delay: i * 0.16, ease: 'easeInOut' }
            }
            style={{ transformOrigin: `${137.75 + i * 7}px 70px` }}
          />
        ))}
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 180 140" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <motion.rect
            key={`${r}-${c}`}
            x={22 + c * 14}
            y={42 + r * 14}
            width="10"
            height="10"
            rx="1.5"
            stroke="#1F4D3A"
            strokeWidth="1"
            strokeOpacity="0.45"
            animate={
              reduced
                ? { opacity: 0.45 }
                : { opacity: [0.25, 0.7, 0.25] }
            }
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 3, repeat: Infinity, delay: (r + c) * 0.25, ease: 'easeInOut' }
            }
          />
        )),
      )}
    </svg>
  )
}

export function AnimatedVignette({ imageSrc, fallbackArt, variant, alt = '', className = '' }: AnimatedVignetteProps) {
  const reduced = Boolean(useReducedMotion())
  const [imgFailed, setImgFailed] = useState(false)
  const showImage = Boolean(imageSrc) && !imgFailed

  return (
    <motion.div
      initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: reduced ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <MicroEffects variant={variant} reduced={reduced} />
      <motion.div
        animate={reduced ? { y: 0 } : { y: [0, -5, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 flex items-center justify-center"
      >
        {showImage ? (
          <img src={imageSrc} alt={alt} className="h-32 w-auto object-contain" onError={() => setImgFailed(true)} />
        ) : (
          fallbackArt
        )}
      </motion.div>
    </motion.div>
  )
}
