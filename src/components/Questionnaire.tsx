import { Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Need } from '../engine/types'
import { speakText, stopSpeaking } from '../lib/senses'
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

function buildQuestionSpeech(stepIndex: number, q: Question): string {
  const opts = q.options.map((o, i) => `Press ${i + 1} for ${o.label}.`).join(' ')
  return `Question ${stepIndex + 1} of 4. ${q.prompt} ${opts}`
}

export function Questionnaire() {
  const initialNeeds = useStore((s) => s.prefs.needs)
  const voiceMuted = useStore((s) => s.voiceMuted)
  const toggleVoiceMuted = useStore((s) => s.toggleVoiceMuted)
  const skipToApp = useStore((s) => s.skipToApp)
  const setEntryStage = useStore((s) => s.setEntryStage)
  const completeOnboarding = useStore((s) => s.completeOnboarding)
  const reduced = Boolean(useReducedMotion())

  const step = useStore((s) => s.questionnaireStep)
  const setStep = useStore((s) => s.setQuestionnaireStep)
  const [direction, setDirection] = useState(1)
  const prevStepRef = useRef(step)
  useEffect(() => {
    if (prevStepRef.current !== step) {
      setDirection(step > prevStepRef.current ? 1 : -1)
      prevStepRef.current = step
    }
  }, [step])
  const [answers, setAnswers] = useState<Record<Need, boolean>>({
    deaf: initialNeeds.includes('deaf'),
    lowvision: initialNeeds.includes('lowvision'),
    blind: initialNeeds.includes('blind'),
    wheelchair: initialNeeds.includes('wheelchair'),
    elderly: initialNeeds.includes('elderly'),
  })

  const containerRef = useRef<HTMLDivElement>(null)
  const interactedRef = useRef(false)

  const current = QUESTIONS[step]
  const isLast = step === QUESTIONS.length - 1

  const selectedNeeds = useMemo(() => {
    return (Object.keys(answers) as Need[]).filter((k) => answers[k])
  }, [answers])

  const summaryPills = useMemo(() => {
    const items: string[] = []
    if (answers.deaf) items.push('Visual perimeter pulse + Text SOS')
    if (answers.lowvision) items.push('Daylight high-contrast + extra-large text')
    if (answers.blind) items.push('Audio-first narration + linear layout')
    if (answers.wheelchair) items.push('Step-free shelters only + 48px targets')
    if (answers.elderly) items.push('One simple step at a time')
    if (items.length === 0) items.push('Standard Calm dashboard + audible alerts')
    return items
  }, [answers])

  const readCurrent = useCallback(
    (idx = step) => {
      if (useStore.getState().voiceMuted) return
      const q = QUESTIONS[idx]
      if (q) speakText(buildQuestionSpeech(idx, q), { rate: 1.0 })
    },
    [step],
  )

  useEffect(() => {
    if (!voiceMuted) {
      readCurrent(step)
    }
  }, [step, voiceMuted, readCurrent])

  useEffect(() => {
    const node = containerRef.current
    if (!node) return
    const onFirstGesture = () => {
      if (interactedRef.current) return
      interactedRef.current = true
      const s = useStore.getState()
      if (!s.voiceMuted && typeof window !== 'undefined' && window.speechSynthesis && !window.speechSynthesis.speaking) {
        readCurrent(step)
      }
    }
    node.addEventListener('pointerdown', onFirstGesture, { once: true })
    node.addEventListener('keydown', onFirstGesture, { once: true })
    return () => {
      node.removeEventListener('pointerdown', onFirstGesture)
      node.removeEventListener('keydown', onFirstGesture)
    }
  }, [readCurrent, step])

  useEffect(() => {
    return () => {
      stopSpeaking()
    }
  }, [])

  const goToStep = useCallback(
    (next: number) => {
      setDirection(next > step ? 1 : -1)
      setStep(next)
    },
    [step, setStep],
  )

  const choose = useCallback(
    (opt: Option) => {
      setAnswers((prev) => ({ ...prev, ...opt.patch }))
      if (!isLast) {
        goToStep(step + 1)
      } else if (!useStore.getState().voiceMuted) {
        speakText(`Selected: ${opt.label}. Press Enter or Open my Kavach screen to continue.`, { rate: 1.0 })
      }
    },
    [goToStep, isLast, step],
  )

  const finish = useCallback(() => {
    stopSpeaking()
    completeOnboarding(selectedNeeds, true)
  }, [completeOnboarding, selectedNeeds])

  const handleToggleMute = useCallback(() => {
    const willUnmute = useStore.getState().voiceMuted
    toggleVoiceMuted()
    if (willUnmute) {
      const q = QUESTIONS[step]
      if (q) speakText(buildQuestionSpeech(step, q), { rate: 1.0 })
    }
  }, [step, toggleVoiceMuted])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        handleToggleMute()
        return
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        readCurrent(step)
        return
      }
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < current.options.length) {
        choose(current.options[idx])
        return
      }
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault()
        if (isLast) finish()
        else goToStep(step + 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, current, finish, goToStep, handleToggleMute, isLast, readCurrent, step])

  return (
    <div ref={containerRef} className="flex min-h-dvh flex-col overflow-x-hidden bg-[#FAF9F6] text-[#1A1A1A]">
      <header className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-6">
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="#1A1A1A" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3" fill="#1F4D3A" />
          </svg>
          <span className="text-base font-semibold tracking-tight">Kavach</span>
        </div>

        <span className="font-mono text-xs text-[#5C5852]">Step {step + 1} of 4</span>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-pressed={voiceMuted}
            onClick={handleToggleMute}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E6E2D8] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1A1A1A] transition-colors hover:border-[#C9C4B8]"
          >
            {voiceMuted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
            <span>{voiceMuted ? 'Voice muted' : 'Mute voice'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeaking()
              skipToApp()
            }}
            className="hidden text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A] sm:inline"
          >
            Skip to dashboard
          </button>
        </div>
      </header>

      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-start px-6 pt-2 pb-14">
        <div className="mb-8 sm:mb-10">
          <div
            className="h-[2px] w-full overflow-hidden bg-[#E6E2D8]"
            role="progressbar"
            aria-label="Questionnaire progress"
            aria-valuenow={step + 1}
            aria-valuemin={1}
            aria-valuemax={4}
          >
            <motion.div
              className="h-full origin-left bg-[#1F4D3A]"
              initial={false}
              animate={{ scaleX: (step + 1) / 4 }}
              transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 28 }}
            />
          </div>
          <p className="mt-2 font-mono text-[11px] text-[#5C5852]" aria-live="polite">
            {voiceMuted ? 'Voice muted · Press M to unmute' : 'Auto-reading active · Press R to repeat, M to mute'}
          </p>
        </div>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: direction * -24 }}
            transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="font-mono text-xs tracking-wide text-[#5C5852]">Question {step + 1} of 4</p>
            <h1 className="mt-2.5 text-3xl leading-[1.15] font-semibold tracking-tight text-[#1A1A1A] sm:text-4xl">
              {current.prompt}
            </h1>

            <div className="mt-7 space-y-4" role="radiogroup" aria-label={current.prompt}>
              {current.options.map((opt, idx) => {
                const selected = opt.isSelected(answers)
                return (
                  <motion.button
                    key={opt.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    whileTap={reduced ? undefined : { scale: 0.99 }}
                    onClick={() => choose(opt)}
                    className={`flex min-h-16 w-full items-start gap-4 rounded-[8px] border-2 p-5 text-left transition-colors sm:p-6 ${selected ? 'border-[#1F4D3A] bg-[#F2F7F4]' : 'border-[#E6E2D8] bg-[#FFFFFF] hover:border-[#C9C4B8]'}`}
                  >
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[4px] border border-[#C9C4B8] bg-[#FFFFFF] font-mono text-xs font-medium text-[#5C5852]">
                      {selected ? (
                        <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden="true">
                          <motion.path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke="#1F4D3A"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: reduced ? 1 : 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: reduced ? 0 : 0.2, ease: 'easeOut' }}
                          />
                        </svg>
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-semibold text-[#1A1A1A] sm:text-lg">{opt.label}</span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-[#5C5852] sm:text-[15px]">{opt.detail}</span>
                    </span>
                  </motion.button>
                )
              })}
            </div>

            {isLast && (
              <div aria-live="polite" className="mt-5 rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF] p-4">
                <p className="text-xs font-medium text-[#5C5852]">Your Kavach screen will use:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <AnimatePresence>
                    {summaryPills.map((pill) => (
                      <motion.span
                        key={pill}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.18 }}
                        className="rounded-md border border-[#1F4D3A]/25 bg-[#F2F7F4] px-2.5 py-1 font-mono text-xs text-[#1F4D3A]"
                      >
                        {pill}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  if (step === 0) {
                    stopSpeaking()
                    setEntryStage('landing')
                  } else {
                    goToStep(step - 1)
                  }
                }}
                className="text-left text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
              >
                &lt;- Back
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={finish}
                  className="w-full rounded-[6px] bg-[#1F4D3A] px-8 py-4 text-base font-medium text-white transition-colors hover:bg-[#173B2C] sm:w-auto"
                >
                  Open my Kavach screen -&gt;
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToStep(step + 1)}
                  className="w-full rounded-[6px] bg-[#1F4D3A] px-7 py-3.5 text-base font-medium text-white transition-colors hover:bg-[#173B2C] sm:w-auto"
                >
                  Continue -&gt;
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
