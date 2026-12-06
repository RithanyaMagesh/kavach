import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Need } from '../engine/types'
import { useStore } from '../store'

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
      return 'PLAN PREVIEW: STANDARD CALM DASHBOARD · AUDIO SIREN & FULL CRISIS CONTROLS'
    }
    const parts: string[] = []
    if (selected.includes('deaf')) parts.push('VISUAL PERIMETER ALERT + TEXT SOS')
    if (selected.includes('lowvision')) parts.push('LARGER TEXT + SINGLE-COLUMN LAYOUT')
    if (selected.includes('wheelchair')) parts.push('STEP-FREE SHELTERS & ROUTES ONLY · 48PX TARGETS')
    if (selected.includes('elderly')) parts.push('ONE STEP AT A TIME + SIMPLE WORDING')
    return `PLAN PREVIEW: ${parts.join(' · ')}`
  }, [selected])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    completeOnboarding(selected, armSenses)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1440px] flex-col border-x border-[#D8D3C8] bg-[#F5F3EE] text-[#141413]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#D8D3C8] px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-bold tracking-[-0.02em] text-[#141413]">
            KAVACH
            <span className="size-2 bg-[#B91C1C]" aria-hidden="true" />
          </span>
          <span className="h-4 w-px bg-[#D8D3C8]" aria-hidden="true" />
          <span className="font-mono text-[11px] tracking-wider text-[#57534E]">WARD 12 · KADALPURAM</span>
        </div>
        <button
          type="button"
          onClick={() => setEntryStage('landing')}
          className="font-mono text-xs text-[#4A4741] underline underline-offset-4 transition-colors hover:text-[#141413]"
        >
          &lt;- Back
        </button>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 py-10 lg:px-8">
        <form onSubmit={submit} className="border border-[#D8D3C8] bg-[#FFFFFF] p-6 sm:p-10">
          <p className="font-mono text-[11px] tracking-wider text-[#57534E]">STEP 1 OF 1 · ACCESSIBILITY PROFILE</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#141413] sm:text-4xl">
            How should Kavach adapt for you?
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A4741] sm:text-base">
            Select everything that applies. You can combine multiple needs and change them anytime in your Medical Card.
          </p>

          <div className="mt-6 grid grid-cols-1 border-t border-l border-[#D8D3C8] md:grid-cols-2" role="group" aria-label="Accessibility needs">
            {NEED_OPTIONS.map((opt) => {
              const on = selected.includes(opt.id)
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(opt.id)}
                  className={`flex min-h-14 w-full items-start gap-3.5 border-r border-b border-[#D8D3C8] p-5 text-left transition-colors ${on ? 'bg-[#F5F3EE]' : 'bg-[#FFFFFF] hover:bg-[#F5F3EE]/60'}`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 font-mono text-sm font-semibold ${on ? 'text-[#1F4D3A]' : 'text-[#6B6760]'}`}
                  >
                    {on ? '[x]' : '[ ]'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#141413] sm:text-[15px]">{opt.title}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#57534E] sm:text-[13px]">{opt.detail}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <div aria-live="polite" className="mt-5 border border-[#D8D3C8] bg-[#F5F3EE] px-4 py-3 font-mono text-xs leading-relaxed text-[#141413]">
            {preview}
          </div>

          <div className="mt-4 flex flex-col gap-3 border border-[#D8D3C8] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono text-xs text-[#57534E]">
              LOCATION: <strong className="font-semibold text-[#141413]">KADALPURAM, WARD 12</strong> (SIMULATED)
            </span>
            <button
              type="button"
              role="checkbox"
              aria-checked={armSenses}
              onClick={() => setArmSenses((v) => !v)}
              className="inline-flex min-h-8 items-center gap-2 text-left font-mono text-xs font-medium text-[#141413]"
            >
              <span aria-hidden="true" className={armSenses ? 'text-[#1F4D3A]' : 'text-[#6B6760]'}>
                {armSenses ? '[x]' : '[ ]'}
              </span>
              Arm audio &amp; vibration alerts
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              className="w-full rounded-[4px] bg-[#141413] px-6 py-3.5 text-sm font-medium text-[#F5F3EE] transition-colors hover:bg-[#1F4D3A] sm:w-auto"
            >
              Enter Kavach &amp; Arm Alerts -&gt;
            </button>
            <button
              type="button"
              onClick={() => setEntryStage('landing')}
              className="text-left font-mono text-xs text-[#57534E] underline underline-offset-4 hover:text-[#141413]"
            >
              Return to overview
            </button>
          </div>
        </form>
      </main>

      <footer className="flex flex-col justify-between gap-2 border-t border-[#D8D3C8] px-6 py-3 font-mono text-[11px] text-[#57534E] sm:flex-row lg:px-8">
        <span>SIMULATED PROTOTYPE · KADALPURAM WARD 12 · IN REAL EMERGENCIES CALL 112</span>
        <span>SNH&apos;26 · SNH-WD-02 WEBMORPH</span>
      </footer>
    </div>
  )
}
