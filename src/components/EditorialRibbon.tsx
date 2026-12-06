import { motion, useReducedMotion } from 'motion/react'

function AnchorNode({ cx, cy, fill = '#1F4D3A', reduced }: { cx: number; cy: number; fill?: string; reduced: boolean }) {
  return (
    <motion.circle
      cx={cx}
      cy={cy}
      r="4.5"
      fill={fill}
      initial={reduced ? { scale: 1 } : { scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    />
  )
}

export function HeroRibbon() {
  const reduced = Boolean(useReducedMotion())
  const baseline = 'M 0 90 C 360 90, 440 135, 585 110 C 605 90, 625 110, 600 125 C 575 110, 595 90, 615 110 C 760 135, 840 90, 1200 90'
  const centerLoop = 'M 585 110 C 605 90, 625 110, 600 125 C 575 110, 595 90, 615 110'
  const branch = 'M 600 125 C 600 155, 650 170, 680 180'

  return (
    <svg
      viewBox="0 0 1200 180"
      preserveAspectRatio="none"
      className="pointer-events-none hidden h-32 w-full lg:block"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d={baseline}
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
      <motion.path
        d={branch}
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.15, ease: 'easeInOut' }}
      />

      <motion.path
        d={baseline}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
      <motion.path
        d={branch}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, delay: reduced ? 0 : 0.15, ease: 'easeInOut' }}
      />
      <motion.path
        d={centerLoop}
        stroke="#B91C1C"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 0.3, ease: 'easeInOut' }}
      />

      <AnchorNode cx={8} cy={90} reduced={reduced} />
      <AnchorNode cx={600} cy={125} fill="#B91C1C" reduced={reduced} />
      <AnchorNode cx={1192} cy={90} reduced={reduced} />
      <AnchorNode cx={676} cy={176} reduced={reduced} />
    </svg>
  )
}

export function StepConnector({ variant }: { variant: 'left-to-right' | 'right-to-left' }) {
  const reduced = Boolean(useReducedMotion())
  const isLtr = variant === 'left-to-right'
  const d = isLtr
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
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
      <motion.path
        d={d}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduced ? 0 : 0.9, ease: 'easeInOut' }}
      />
      <AnchorNode cx={isLtr ? 220 : 580} cy={4} reduced={reduced} />
      <AnchorNode cx={isLtr ? 410 : 390} cy={65} reduced={reduced} />
      <AnchorNode cx={isLtr ? 580 : 220} cy={116} reduced={reduced} />
    </svg>
  )
}
