import { Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Need } from '../engine/types'
import { buildQuestionSpeech, QUESTIONS, speakQuestionSync, wasJustSpokenSync } from '../lib/questionSpeech'
import type { QuestionOption } from '../lib/questionSpeech'
import { speakSync, speakText, stopSpeaking } from '../lib/senses'
import { useStore } from '../store'

export function Questionnaire() {
  const initialNeeds = useStore((s) => s.prefs.needs)
  const voiceMuted = useStore((s) => s.voiceMuted)
  const toggleVoiceMuted = useStore((s) => s.toggleVoiceMuted)
  const skipToApp = useStore((s) => s.skipToApp)
  const setEntryStage = useStore((s) => s.setEntryStage)
  const completeOnboarding = useStore((s) => s.completeOnboarding)
  const familyContacts = useStore((s) => s.familyContacts)
  const addFamilyContact = useStore((s) => s.addFamilyContact)
  const removeFamilyContact = useStore((s) => s.removeFamilyContact)
  const reduced = Boolean(useReducedMotion())
  const [contactName, setContactName] = useState('')
  const [contactRelation, setContactRelation] = useState('Mother')
  const [contactPhone, setContactPhone] = useState('')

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
    if (!voiceMuted && !wasJustSpokenSync(step)) {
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
    (opt: QuestionOption, fromClick = false) => {
      setAnswers((prev) => ({ ...prev, ...opt.patch }))
      if (!isLast) {
        if (fromClick && !useStore.getState().voiceMuted) speakQuestionSync(step + 1)
        goToStep(step + 1)
      } else if (!useStore.getState().voiceMuted) {
        const fn = fromClick ? speakSync : speakText
        fn(`Selected: ${opt.label}. Press Enter or Open my Kavach screen to continue.`, { rate: 1.0 })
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
      speakQuestionSync(step, true)
    }
  }, [step, toggleVoiceMuted])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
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
                    onClick={() => choose(opt, true)}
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
              <>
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

                <div className="mt-4 rounded-[8px] border border-[#E6E2D8] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#1A1A1A]">Family emergency contacts (optional)</p>
                      <p className="text-xs text-[#5C5852]">Auto-included when you send SOS or share your live GPS location.</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Name"
                      aria-label="Family contact name"
                      className="h-11 rounded-[6px] border border-[#C9C4B8] bg-[#FAF9F6] px-3 text-sm text-[#1A1A1A] placeholder:text-[#5C5852] sm:col-span-4"
                    />
                    <select
                      value={contactRelation}
                      onChange={(e) => setContactRelation(e.target.value)}
                      aria-label="Family contact relation"
                      className="h-11 rounded-[6px] border border-[#C9C4B8] bg-[#FAF9F6] px-2.5 text-sm text-[#1A1A1A] sm:col-span-3"
                    >
                      <option value="Mother">Mother</option>
                      <option value="Father">Father</option>
                      <option value="Spouse">Spouse</option>
                      <option value="Sibling">Sibling</option>
                      <option value="Caregiver">Caregiver</option>
                      <option value="Friend">Friend</option>
                    </select>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      aria-label="Family contact phone"
                      className="h-11 rounded-[6px] border border-[#C9C4B8] bg-[#FAF9F6] px-3 text-sm text-[#1A1A1A] placeholder:text-[#5C5852] sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!contactName.trim() || !contactPhone.trim()) return
                        addFamilyContact({ name: contactName, relation: contactRelation, phone: contactPhone })
                        setContactName('')
                        setContactPhone('')
                      }}
                      disabled={!contactName.trim() || !contactPhone.trim()}
                      className="h-11 rounded-[6px] border border-[#1F4D3A] bg-[#F2F7F4] px-3 text-sm font-medium text-[#1F4D3A] transition-colors hover:bg-[#E4EFE9] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2"
                    >
                      Add
                    </button>
                  </div>
                  {familyContacts.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {familyContacts.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 rounded-[6px] border border-[#E6E2D8] bg-[#FAF9F6] px-3 py-2 text-sm">
                          <span className="min-w-0 truncate">
                            <span className="font-medium text-[#1A1A1A]">{c.name}</span>{' '}
                            <span className="text-[#5C5852]">· {c.relation} · {c.phone}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => removeFamilyContact(c.id)}
                            aria-label={`Remove ${c.name}`}
                            className="shrink-0 text-xs font-medium text-[#991B1B] underline underline-offset-2 hover:text-[#7F1D1D]"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => {
                  if (step === 0) {
                    stopSpeaking()
                    setEntryStage('landing')
                  } else {
                    if (!voiceMuted) speakQuestionSync(step - 1)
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
                  onClick={() => {
                    if (!voiceMuted) speakQuestionSync(step + 1)
                    goToStep(step + 1)
                  }}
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
