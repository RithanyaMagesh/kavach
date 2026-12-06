import { ArrowRight, ShieldCheck } from 'lucide-react'
import { useStore } from '../store'
import { Button } from './ui'

const FACTS = [
  {
    figure: '20%',
    caption: 'People with disabilities who can evacuate a sudden disaster without difficulty (UN survey)',
  },
  {
    figure: '38%',
    caption: 'Share who can evacuate safely when given accessible early warning',
  },
  {
    figure: '3.7L+',
    caption: 'People evacuated in a single East Coast India cyclone—where sound-only sirens leave deaf residents behind',
  },
]

const MORPH_STEPS = [
  {
    num: '01 · Calm Day',
    body: 'Readiness overview, checklist, local weather & shelter status.',
  },
  {
    num: '02 · Live Alert',
    body: 'Server-pushed alert or user intent triggers a deterministic LayoutPlan.',
  },
  {
    num: '03 · Tailored Escape',
    body: 'Hierarchy, navigation, density, and controls rebuild for your exact accessibility needs.',
  },
]

export function Landing() {
  const setEntryStage = useStore((s) => s.setEntryStage)
  const skipToApp = useStore((s) => s.skipToApp)

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-line bg-bg">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight">Kavach</span>
            <span className="hidden rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-xs text-muted sm:inline-block">
              SNH-WD-02 · Simulated Prototype
            </span>
          </div>
          <Button size="sm" variant="secondary" onClick={skipToApp}>
            Launch live app <ArrowRight size={14} aria-hidden="true" />
          </Button>
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-8 px-4 py-8 sm:px-6 lg:py-10">
        <section className="max-w-3xl">
          <p className="font-mono text-xs tracking-wide text-muted uppercase">
            Adaptive disaster safety · Kadalpuram Ward 12
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
            When the siren sounds, a deaf person hears nothing.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            Kavach restructures its layout, controls, and sensory alerts around how you escape—turning sound-only warnings into visual, tactile, and step-free guidance.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" variant="primary" onClick={() => setEntryStage('onboarding')}>
              Set up your safety screen <ArrowRight size={16} aria-hidden="true" />
            </Button>
            <Button size="lg" variant="secondary" onClick={skipToApp}>
              Enter standard dashboard
            </Button>
          </div>
        </section>

        <section aria-label="Disability evacuation statistics" className="grid gap-4 md:grid-cols-3">
          {FACTS.map((f) => (
            <div key={f.figure} className="rounded-xl border border-line bg-surface p-5">
              <p className="font-mono text-3xl font-semibold tracking-tight text-ink tnum sm:text-4xl">{f.figure}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.caption}</p>
            </div>
          ))}
        </section>

        <section aria-label="How WebMorph adapts" className="grid gap-4 rounded-xl border border-line bg-surface p-5 md:grid-cols-3">
          {MORPH_STEPS.map((s) => (
            <div key={s.num} className="border-b border-line pb-3 last:border-b-0 last:pb-0 md:border-r md:border-b-0 md:pr-4 md:pb-0 md:last:border-r-0 md:last:pr-0">
              <p className="font-mono text-xs font-medium text-primary">{s.num}</p>
              <p className="mt-1.5 text-sm text-muted">{s.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-line bg-bg">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted sm:px-6">
          Simulated disaster data (Kadalpuram, Ward 12) for hackathon demonstration. In a real emergency in India, call 112.
        </div>
      </footer>
    </div>
  )
}
