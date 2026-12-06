import { motion, useReducedMotion } from 'motion/react'

export function HeroRibbon() {
  const reduced = Boolean(useReducedMotion())

  return (
    <svg
      viewBox="0 0 1200 180"
      preserveAspectRatio="none"
      className="pointer-events-none hidden h-32 w-full lg:block"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="M 0 90 C 360 90, 440 135, 585 110 C 605 90, 625 110, 600 125 C 575 110, 595 90, 615 110 C 760 135, 840 90, 1200 90"
        stroke="#B8B3A8"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
      <motion.path
        d="M 600 125 C 600 155, 650 170, 680 180"
        stroke="#B8B3A8"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.2, ease: 'easeInOut' }}
      />
    </svg>
  )
}

export function StepConnector({ variant }: { variant: 'left-to-right' | 'right-to-left' }) {
  const reduced = Boolean(useReducedMotion())
  const d =
    variant === 'left-to-right'
      ? 'M 220 0 C 220 65, 440 25, 410 65 C 385 95, 450 95, 580 120'
      : 'M 580 0 C 580 65, 360 25, 390 65 C 415 95, 350 95, 220 120'

  return (
    <svg
      viewBox="0 0 800 120"
      preserveAspectRatio="none"
      className="pointer-events-none hidden h-24 w-full md:block"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d={d}
        stroke="#B8B3A8"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
    </svg>
  )
}
