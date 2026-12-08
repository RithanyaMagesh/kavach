import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

function useScrollDrawPath(
  svgRef: React.RefObject<SVGSVGElement | null>,
  pathRefs: React.RefObject<(SVGPathElement | null)[]>,
  reduced: boolean,
  startRatio = 0.92,
  endRatio = 0.45,
) {
  useEffect(() => {
    const svg = svgRef.current
    const paths = pathRefs.current.filter((p): p is SVGPathElement => p !== null)
    if (!svg || paths.length === 0) return

    const lengths = paths.map((p) => {
      const len = p.getTotalLength()
      p.style.strokeDasharray = `${len}`
      p.style.strokeDashoffset = reduced ? '0' : `${len}`
      return len
    })

    if (reduced) return

    let raf = 0
    const update = () => {
      raf = 0
      const rect = svg.getBoundingClientRect()
      const vh = window.innerHeight || 900
      const atPageBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 24
      const startY = vh * startRatio
      const endY = vh * endRatio
      const progress = atPageBottom
        ? 1
        : Math.max(0, Math.min(1, (startY - rect.top) / Math.max(1, startY - endY)))
      paths.forEach((p, idx) => {
        p.style.strokeDashoffset = `${lengths[idx] * (1 - progress)}`
      })
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [svgRef, pathRefs, reduced, startRatio, endRatio])
}

function AnchorNode({ cx, cy, fill = '#1F4D3A', reduced }: { cx: number; cy: number; fill?: string; reduced: boolean }) {
  return (
    <motion.circle
      cx={cx}
      cy={cy}
      r="4.5"
      fill={fill}
      initial={reduced ? { scale: 1 } : { scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: reduced ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: `${cx}px ${cy}px` }}
    />
  )
}

export function HeroRibbon() {
  const reduced = Boolean(useReducedMotion())
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRefs = useRef<(SVGPathElement | null)[]>([])

  const baseline = 'M 0 90 C 360 90, 440 135, 585 110 C 605 90, 625 110, 600 125 C 575 110, 595 90, 615 110 C 760 135, 840 90, 1200 90'
  const centerLoop = 'M 585 110 C 605 90, 625 110, 600 125 C 575 110, 595 90, 615 110'
  const branch = 'M 600 125 C 600 155, 650 170, 680 180'

  useScrollDrawPath(svgRef, pathRefs, reduced, 0.95, 0.45)

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 180"
      preserveAspectRatio="none"
      className="pointer-events-none relative z-0 -mt-8 hidden h-32 w-full lg:block"
      fill="none"
      aria-hidden="true"
    >
      <path
        ref={(el) => {
          pathRefs.current[0] = el
        }}
        d={baseline}
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={(el) => {
          pathRefs.current[1] = el
        }}
        d={branch}
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={(el) => {
          pathRefs.current[2] = el
        }}
        d={baseline}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={(el) => {
          pathRefs.current[3] = el
        }}
        d={branch}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={(el) => {
          pathRefs.current[4] = el
        }}
        d={centerLoop}
        stroke="#B91C1C"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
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
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRefs = useRef<(SVGPathElement | null)[]>([])

  const isLtr = variant === 'left-to-right'
  const d = isLtr
    ? 'M 220 0 C 220 65, 440 25, 410 65 C 385 95, 450 95, 580 120'
    : 'M 580 0 C 580 65, 360 25, 390 65 C 415 95, 350 95, 220 120'

  useScrollDrawPath(svgRef, pathRefs, reduced, 0.92, 0.45)

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 800 120"
      preserveAspectRatio="none"
      className="pointer-events-none relative z-0 -my-4 hidden h-28 w-full md:block"
      fill="none"
      aria-hidden="true"
    >
      <path
        ref={(el) => {
          pathRefs.current[0] = el
        }}
        d={d}
        stroke="#D4E4DC"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={(el) => {
          pathRefs.current[1] = el
        }}
        d={d}
        stroke="#1F4D3A"
        strokeOpacity={0.85}
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <AnchorNode cx={isLtr ? 220 : 580} cy={4} reduced={reduced} />
      <AnchorNode cx={isLtr ? 410 : 390} cy={65} reduced={reduced} />
      <AnchorNode cx={isLtr ? 580 : 220} cy={116} reduced={reduced} />
    </svg>
  )
}
