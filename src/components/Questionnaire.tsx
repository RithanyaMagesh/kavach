import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { Need } from '../engine/types'
import { useStore } from '../store'

interface Option {
  key: string
  patch: Partial<Record<Need, boolean>>
  label: string
  detail: string
  isSelected: (answers: Record<Need, boolean>) => boolean
}

interface Question {
  id: string
  prompt: string
  options: Option[]
}

const QUESTIONS: Question[] = [
  {
    id: 'hearing',
    prompt: 'If an emergency siren sounds right now, how should Kavach get your attention?',
    options: [
      {
        key: 'sound',
        patch: { deaf: false },
        label: 'Sound & visual alert (Standard)',
        detail: 'Plays an audible tone alongside on-screen warnings and call buttons.',
        isSelected: (a) => !a.deaf,
      },
      {
        key: 'deaf',
        patch: { deaf: true },
        label: 'Visual light pulse, vibration & live captions (Deaf / Hard of hearing)',
        detail: 'No siren audio. Uses pulsing screen border, vibration, visual cues, and Text SOS.',
        isSelected: (a) => a.deaf,
      },
    ],
  },
  {
    id: 'vision',
    prompt: 'How do you read or navigate best when stressed or outdoors?',
    options: [
      {
        key: 'standard',
        patch: { lowvision: false, blind: false },
        label: 'Standard text & dark crisis screen',
        detail: 'Balanced multi-column grid with standard typography.',
        isSelected: (a) => !a.lowvision && !a.blind,
      },
      {
        key: 'lowvision',
        patch: { lowvision: true, blind: false },
        label: 'Extra-large text, daylight high-contrast & read aloud (Low vision)',
        detail: 'Single-column layout, larger font scale, and spoken alerts.',
        isSelected: (a) => a.lowvision && !a.blind,
      },
      {
        key: 'blind',
        patch: { lowvision: false, blind: true },
        label: 'Audio-first narration & screen-reader linear layout (Blind / Screen reader)',
        detail: 'Spoken emergency briefings, text turn-by-turn route cues, and single-column structure.',
        isSelected: (a) => a.blind,
      },
    ],
  },
  {
    id: 'mobility',
    prompt: 'Do you need step-free routes and accessible transport?',
    options: [
      {
        key: 'any',
        patch: { wheelchair: false },
        label: 'Any safe route & shelter',
        detail: 'Shows all nearby open shelters including footbridge routes.',
        isSelected: (a) => !a.wheelchair,
      },
      {
        key: 'wheelchair',
        patch: { wheelchair: true },
        label: 'Step-free shelters, ramps & accessible transport only (Wheelchair / Mobility aid)',
        detail: 'Filters out stairs, promotes van pickup, and enlarges touch targets to 48px+.',
        isSelected: (a) => a.wheelchair,
      },
    ],
  },
  {
    id: 'pacing',
    prompt: 'During an emergency, how much information do you want on screen at once?',
    options: [
      {
        key: 'full',
        patch: { elderly: false },
        label: 'Full escape plan (all active steps + map)',
        detail: 'Displays all active evacuation steps and shelter details together.',
        isSelected: (a) => !a.elderly,
      },
      {
        key: 'elderly',
        patch: { elderly: true },
        label: 'One simple instruction at a time with big Done & Next buttons (Simplified / Elderly)',
        detail: 'Plain wording with one step visible at a time.',
        isSelected: (a) => a.elderly,
      },
    ],
  },
]

export function Questionnaire() {
  const initialNeeds = useStore((s) => s.prefs.needs)
  const skipToApp = useStore((s) => s.skipToApp)
  const setEntryStage = useStore((s) => s.setEntryStage)
  const completeOnboarding = useStore((s) => s.completeOnboarding)

  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<Need, boolean>>({
    deaf: initialNeeds.includes('deaf'),
    lowvision: initialNeeds.includes('lowvision'),
    blind: initialNeeds.includes('blind'),
    wheelchair: initialNeeds.includes('wheelchair'),
    elderly: initialNeeds.includes('elderly'),
  })

  const current = QUESTIONS[step]
  const isLast = step === QUESTIONS.length - 1

  const selectedNeeds = useMemo(() => {
    return (Object.keys(answers) as Need[]).filter((k) => answers[k])
  }, [answers])

  const summary = useMemo(() => {
    if (selectedNeeds.length === 0) {
      return 'Your Kavach screen will use: Standard Calm dashboard, audible alerts, and full crisis controls.'
    }
    const items: string[] = []
    if (answers.deaf) items.push('Visual perimeter pulse + Text SOS')
    if (answers.lowvision) items.push('Daylight high-contrast + extra-large text')
    if (answers.blind) items.push('Audio-first narration + screen-reader linear layout')
    if (answers.wheelchair) items.push('Step-free shelters only + 48px targets')
    if (answers.elderly) items.push('One simple step at a time')
    return `Your Kavach screen will use: ${items.join(', ')}.`
  }, [answers, selectedNeeds.length])

  const choose = (patch: Partial<Record<Need, boolean>>) => {
    setAnswers((prev) => ({ ...prev, ...patch }))
    if (!isLast) {
      setStep((s) => s + 1)
    }
  }

  const finish = () => {
    completeOnboarding(selectedNeeds, true)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < current.options.length) {
        const opt = current.options[idx]
        setAnswers((prev) => ({ ...prev, ...opt.patch }))
        if (!isLast) setStep((s) => s + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, isLast])

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF9F6] text-[#1A1A1A]">
      <header className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="#1A1A1A" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3" fill="#1F4D3A" />
          </svg>
          <span className="text-base font-semibold tracking-tight">Kavach</span>
        </div>
        <span className="font-mono text-xs text-[#5C5852]">Step {step + 1} of 4</span>
        <button
          type="button"
          onClick={skipToApp}
          className="text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
        >
          Skip to dashboard
        </button>
      </header>

      <div className="mx-auto w-full max-w-3xl px-6">
        <div className="h-[2px] w-full bg-[#E6E2D8]" role="progressbar" aria-label="Questionnaire progress" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={4}>
          <div className="h-full bg-[#1F4D3A] transition-[width] duration-200 ease-out" style={{ width: `${((step + 1) / 4) * 100}%` }} />
        </div>
      </div>

      <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-10">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <p className="font-mono text-xs text-[#5C5852]">Question {step + 1} of 4</p>
          <h1 className="mt-2 text-2xl leading-snug font-semibold tracking-tight text-[#1A1A1A] sm:text-3xl">
            {current.prompt}
          </h1>

          <div className="mt-6 space-y-3" role="radiogroup" aria-label={current.prompt}>
            {current.options.map((opt, idx) => {
              const selected = opt.isSelected(answers)
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(opt.patch)}
                  className={`flex min-h-14 w-full items-start gap-3.5 rounded-[8px] border-2 p-4 text-left transition-colors ${selected ? 'border-[#1F4D3A] bg-[#F2F7F4]' : 'border-[#E6E2D8] bg-[#FFFFFF] hover:border-[#C9C4B8]'}`}
                >
                  <span className="mt-0.5 shrink-0 font-mono text-xs text-[#5C5852]">{idx + 1}.</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[#1A1A1A] sm:text-base">{opt.label}</span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#5C5852] sm:text-sm">{opt.detail}</span>
                  </span>
                </button>
              )
            })}
          </div>

          {isLast && (
            <div aria-live="polite" className="mt-5 rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF] p-4 text-sm text-[#1A1A1A]">
              {summary}
            </div>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => (step === 0 ? setEntryStage('landing') : setStep((s) => s - 1))}
              className="text-left text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
            >
              &lt;- Back
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={finish}
                className="w-full rounded-[6px] bg-[#1F4D3A] px-8 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#173B2C] sm:w-auto"
              >
                Open my Kavach screen -&gt;
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="w-full rounded-[6px] bg-[#1F4D3A] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#173B2C] sm:w-auto"
              >
                Continue -&gt;
              </button>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  )
}
