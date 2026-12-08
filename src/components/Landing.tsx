import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { speakQuestionSync } from '../lib/questionSpeech'
import { useStore } from '../store'
import { CharacterStage } from './CharacterStage'
import { HeroRibbon, StepConnector } from './EditorialRibbon'

function ScrollReveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduced = Boolean(useReducedMotion())
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(reduced)

  useEffect(() => {
    if (reduced) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduced])

  return (
    <div
      ref={ref}
      className={`transition-[opacity,transform] duration-500 ease-out ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'} ${className}`}
    >
      {children}
    </div>
  )
}

export function Landing() {
  const setEntryStage = useStore((s) => s.setEntryStage)
  const skipToApp = useStore((s) => s.skipToApp)
  const reduced = Boolean(useReducedMotion())
  const startQuestionnaire = () => {
    speakQuestionSync(0)
    setEntryStage('questionnaire')
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#FAF9F6] text-[#1A1A1A]">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-6 md:grid md:grid-cols-3">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="#1A1A1A" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3" fill="#1F4D3A" />
          </svg>
          <span className="text-lg font-semibold tracking-tight text-[#1A1A1A]">Kavach</span>
        </div>

        <nav aria-label="Page sections" className="hidden justify-center gap-10 text-base font-medium text-[#4A4741] md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-[#1A1A1A]">
            How it works
          </a>
          <a href="#accessibility" className="transition-colors hover:text-[#1A1A1A]">
            Accessibility
          </a>
        </nav>

        <div className="flex items-center justify-end gap-4">
          <button
            type="button"
            onClick={skipToApp}
            className="text-base font-medium text-[#4A4741] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
          >
            Skip to app
          </button>
        </div>
      </header>

      <main id="main">
        <section className="mx-auto max-w-6xl px-6 pt-8 pb-4">
          <div className="relative z-10 mx-auto max-w-xl text-center">
            <motion.h1
              initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, delay: 0, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl leading-[1.08] font-semibold tracking-tight text-[#1A1A1A] sm:text-5xl"
            >
              Forget everything you know about disaster alerts.
            </motion.h1>
            <motion.p
              initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="mt-4 text-base leading-relaxed text-[#5C5852]"
            >
              When a siren sounds, a deaf person hears nothing. Kavach reshapes your screen around how you see, hear, and move.
            </motion.p>
            <motion.div
              initial={reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 flex justify-center"
            >
              <button
                type="button"
                onClick={startQuestionnaire}
                className="rounded-[6px] bg-[#1F4D3A] px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#173B2C]"
              >
                Set up the app -&gt;
              </button>
            </motion.div>
          </div>

          <div className="relative z-10 -mt-6 grid grid-cols-1 items-end gap-6 md:grid-cols-12 lg:-mt-20">
            <div className="md:col-span-4">
              <CharacterStage
                src="/art/hero-siren.png"
                alt="Woman sitting calmly reading while an audible ceiling siren blares"
                variant="siren"
              />
            </div>
            <div className="hidden md:col-span-4 md:block" />
            <div className="md:col-span-4">
              <CharacterStage
                src="/art/hero-deaf.png"
                alt="Person receiving visual phone pulse alerts and live captions"
                variant="deaf"
              />
            </div>
          </div>

          <HeroRibbon />
        </section>

        <section id="how-it-works" className="mx-auto max-w-4xl px-6 py-12">
          <div className="mb-12">
            <h2 className="text-3xl font-semibold tracking-tight text-[#1A1A1A]">
              How <span className="text-[#1F4D3A]">Kavach</span> works
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#5C5852]">
              One cyclone alert, completely different interfaces. See how your screen rebuilds itself in under a second.
            </p>
          </div>

          <div className="relative pl-7 md:pl-0">
            <div className="absolute top-2 bottom-2 left-0 w-[3px] bg-[#1F4D3A]/75 md:hidden" aria-hidden="true" />
            <ScrollReveal>
              <div id="accessibility" className="relative z-10 grid items-center gap-8 md:grid-cols-2">
                <span className="absolute top-2 -left-[32.5px] size-3 rounded-full bg-[#1F4D3A] ring-4 ring-[#FAF9F6] md:hidden" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-[#1A1A1A]">1. Sound becomes sight and touch</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C5852]">
                    Only 20% of people with disabilities evacuate sudden disasters easily; accessible warning raises that to 38%. For deaf residents, sirens become pulsing screen borders, vibration, live captions, and Text SOS.
                  </p>
                </div>
                <div>
                  <CharacterStage
                    src="/art/hero-deaf.png"
                    alt="Visual phone pulse alert and caption bubbles"
                    variant="deaf"
                  />
                </div>
              </div>
            </ScrollReveal>

            <StepConnector variant="right-to-left" />

            <ScrollReveal>
              <div className="relative z-10 mt-12 grid items-center gap-8 md:mt-0 md:grid-cols-2">
                <span className="absolute top-2 -left-[32.5px] size-3 rounded-full bg-[#1F4D3A] ring-4 ring-[#FAF9F6] md:hidden" aria-hidden="true" />
                <div className="order-2 md:order-1">
                  <CharacterStage
                    src="/art/beat-blind.png"
                    alt="Blind resident listening to spoken evacuation directions"
                    variant="blind"
                  />
                </div>
                <div className="order-1 md:order-2">
                  <h3 className="text-xl font-semibold tracking-tight text-[#1A1A1A]">2. Maps become spoken guidance</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C5852]">
                    For blind residents, Kavach automatically speaks every question and alert aloud, strips visual clutter, and converts the evacuation map into step-by-step spoken landmark directions.
                  </p>
                </div>
              </div>
            </ScrollReveal>

            <StepConnector variant="left-to-right" />

            <ScrollReveal>
              <div className="relative z-10 mt-12 grid items-center gap-8 md:mt-0 md:grid-cols-2">
                <span className="absolute top-2 -left-[32.5px] size-3 rounded-full bg-[#1F4D3A] ring-4 ring-[#FAF9F6] md:hidden" aria-hidden="true" />
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-[#1A1A1A]">3. Routes filter to step-free access</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5C5852]">
                    Need a wheelchair-accessible shelter or simplified one-step instructions? Kavach hides stairs-only buildings, prioritizes accessible transport, and enlarges every control.
                  </p>
                </div>
                <div>
                  <CharacterStage
                    src="/art/beat-wheelchair.png"
                    alt="Wheelchair user following a step-free ramp to a shelter"
                    variant="wheelchair"
                  />
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        <ScrollReveal>
          <section id="simulated-demo" className="border-t border-[#E6E2D8] py-14 text-center">
            <div className="mx-auto max-w-xl px-6">
              <h2 className="text-2xl font-semibold tracking-tight text-[#1A1A1A]">Personalize your screen in 20 seconds.</h2>
              <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <button
                  type="button"
                  onClick={startQuestionnaire}
                  className="rounded-[6px] bg-[#1F4D3A] px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#173B2C]"
                >
                  Start questionnaire -&gt;
                </button>
                <button
                  type="button"
                  onClick={skipToApp}
                  className="text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
                >
                  Open default dashboard
                </button>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </main>

      <footer className="border-t border-[#E6E2D8] py-5 text-center font-mono text-xs text-[#5C5852]">
        <div className="mx-auto max-w-6xl px-6">
          Simulated prototype for Kadalpuram (Ward 12) · SNH&apos;26 (SNH-WD-02) · In real emergencies in India, call 112.
        </div>
      </footer>
    </div>
  )
}
