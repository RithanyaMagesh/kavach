import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Need } from '../engine/types'
import { useStore } from '../store'
import { Button } from './ui'

const NEED_OPTIONS: { id: Need; title: string; detail: string }[] = [
  {
    id: 'deaf',
    title: 'Deaf or hard of hearing',
    detail: 'No siren audio. Pulsing screen perimeter, vibration, visual ISL & live captions, Text SOS.',
  },
  {
    id: 'lowvision',
    title: 'Low vision',
    detail: 'Daylight high-contrast crisis theme, larger text, single-column layout, read aloud.',
  },
  {
    id: 'wheelchair',
    title: 'Wheelchair / mobility aid',
    detail: 'Step-free shelters and routes only, accessible transport prioritized, 48px+ targets.',
  },
  {
    id: 'elderly',
    title: 'Elderly / simplified pacing',
    detail: 'One instruction at a time, plain wording, oversized Done and Next Step buttons.',
  },
]

export function Onboarding() {
  const initialNeeds = useStore((s) => s.prefs.needs)
  const setEntryStage = useStore((s) => s.setEntryStage)
  const completeOnboarding = useStore((s) => s.completeOnboarding)

  const [selected, setSelected] = useState<Need[]>(initialNeeds)
  const [armSenses, setArmSenses] = useState(true)

  const toggle = (id: Need) => {
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  }

  const preview = useMemo(() => {
    if (selected.length === 0) {
      return 'Plan preview: Standard Calm dashboard · Audio siren & full crisis controls'
    }
    const parts: string[] = []
    if (selected.includes('deaf')) parts.push('Visual perimeter alert + Text SOS')
    if (selected.includes('lowvision')) parts.push('Larger text + single-column layout')
    if (selected.includes('wheelchair')) parts.push('Step-free shelters & routes only · 48px targets')
    if (selected.includes('elderly')) parts.push('One step at a time + simple wording')
    return `Plan preview: ${parts.join(' · ')}`
  }, [selected])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    completeOnboarding(selected, armSenses)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink">
      <header className="border-b border-line bg-bg">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Button size="sm" variant="ghost" onClick={() => setEntryStage('landing')}>
            <ArrowLeft size={15} aria-hidden="true" /> Back
          </Button>
          <span className="inline-flex items-center gap-2 text-sm font-medium text-muted">
            <ShieldCheck size={16} className="text-primary" aria-hidden="true" /> Kavach
          </span>
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-5 sm:p-7">
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            How should Kavach adapt for you?
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Select everything that applies. You can combine multiple needs and change them anytime in your Medical Card.
          </p>

          <div className="mt-5 grid gap-3" role="group" aria-label="Accessibility needs">
            {NEED_OPTIONS.map((opt) => {
              const on = selected.includes(opt.id)
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(opt.id)}
                  className={`flex min-h-12 w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${on ? 'border-primary bg-subtle' : 'border-line bg-surface hover:bg-subtle/60'}`}
                >
                  <span
                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[5px] border ${on ? 'border-primary bg-primary text-on-primary' : 'border-line-strong bg-surface'}`}
                  >
                    {on && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink sm:text-[15px]">{opt.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted sm:text-[13px]">{opt.detail}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div
            aria-live="polite"
            className="mt-4 rounded-lg border border-line bg-subtle px-3.5 py-2.5 font-mono text-xs leading-relaxed text-ink"
          >
            {preview}
          </div>

          <div className="mt-4 flex flex-col gap-2 rounded-lg border border-line px-3.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted">
              Location: <strong className="font-medium text-ink">Kadalpuram, Ward 12</strong> (Simulated)
            </span>
            <button
              type="button"
              role="checkbox"
              aria-checked={armSenses}
              onClick={() => setArmSenses((v) => !v)}
              className="inline-flex min-h-8 items-center gap-2 text-left text-xs font-medium text-ink"
            >
              <span
                className={`flex size-4 shrink-0 items-center justify-center rounded-[4px] border ${armSenses ? 'border-primary bg-primary text-on-primary' : 'border-line-strong bg-surface'}`}
              >
                {armSenses && <Check size={11} strokeWidth={3} aria-hidden="true" />}
              </span>
              Arm audio &amp; vibration alerts
            </button>
          </div>

          <div className="mt-6">
            <Button type="submit" size="lg" variant="primary" className="w-full">
              Enter Kavach &amp; Arm Alerts
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}
