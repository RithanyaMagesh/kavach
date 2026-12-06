import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { useRef } from 'react'
import { useStore } from '../store'
import { AnimatedVignette } from './AnimatedVignette'

function SirenSlashVignette() {
  return (
    <svg viewBox="0 0 120 120" className="h-28 w-28" fill="none" aria-hidden="true">
      <circle cx="52" cy="60" r="24" fill="#B91C1C" fillOpacity="0.1" />
      <path d="M26 52H42L66 36V84L42 68H26V52Z" stroke="#1A1A1A" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M76 47C82 54 82 66 76 73" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M86 39C95 50 95 70 86 81" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22 92L96 28" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function PhonePulseVignette() {
  return (
    <svg viewBox="0 0 120 120" className="h-28 w-28" fill="none" aria-hidden="true">
      <rect x="38" y="22" width="44" height="76" rx="6" fill="#1F4D3A" fillOpacity="0.08" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="44" y="30" width="32" height="54" rx="2" stroke="#B91C1C" strokeWidth="1.75" />
      <path d="M50 48H70M50 58H64" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M26 44C21 53 21 67 26 76" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M94 44C99 53 99 67 94 76" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ChecklistArt() {
  return (
    <svg viewBox="0 0 180 140" className="h-32 w-44 shrink-0" fill="none" aria-hidden="true">
      <rect x="28" y="18" width="124" height="104" rx="4" fill="#1F4D3A" fillOpacity="0.07" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="44" y="38" width="14" height="14" rx="2" stroke="#1F4D3A" strokeWidth="1.5" />
      <path d="M47 45L50 48L55 42" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M68 45H132" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="44" y="64" width="14" height="14" rx="2" stroke="#1F4D3A" strokeWidth="1.5" />
      <path d="M47 71L50 74L55 68" stroke="#1F4D3A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M68 71H124" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="44" y="90" width="14" height="14" rx="2" stroke="#1A1A1A" strokeWidth="1.5" />
      <path d="M68 97H116" stroke="#5C5852" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function SightTouchArt() {
  return (
    <svg viewBox="0 0 180 140" className="h-32 w-44 shrink-0" fill="none" aria-hidden="true">
      <rect x="58" y="14" width="64" height="112" rx="6" fill="#B91C1C" fillOpacity="0.08" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="65" y="24" width="50" height="84" rx="2" stroke="#B91C1C" strokeWidth="1.75" />
      <path d="M73 42H107M73 52H99" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="73" y="84" width="34" height="14" rx="2" fill="#B91C1C" />
    </svg>
  )
}

function MorphGridArt() {
  return (
    <svg viewBox="0 0 180 140" className="h-32 w-44 shrink-0" fill="none" aria-hidden="true">
      <path d="M74 70H98M92 64L98 70L92 76" stroke="#1A1A1A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="108" y="24" width="56" height="92" rx="4" fill="#1F4D3A" fillOpacity="0.08" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="116" y="34" width="40" height="18" rx="2" stroke="#1F4D3A" strokeWidth="1.5" />
      <rect x="116" y="58" width="40" height="22" rx="2" stroke="#1A1A1A" strokeWidth="1.5" />
      <rect x="116" y="86" width="40" height="18" rx="2" fill="#1F4D3A" />
    </svg>
  )
}

function BeatAnchor({ reduced }: { reduced: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={reduced ? { scale: 1 } : { scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="hidden size-3 rounded-full border-2 border-[#FAF9F6] bg-[#1F4D3A] md:block"
    />
  )
}

export function Landing() {
  const setEntryStage = useStore((s) => s.setEntryStage)
  const skipToApp = useStore((s) => s.skipToApp)
  const reduced = Boolean(useReducedMotion())
  const storyRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: storyRef, offset: ['start 70%', 'end 80%'] })
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#FAF9F6] text-[#1A1A1A]">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3" stroke="#1A1A1A" strokeWidth="1.5" />
            <circle cx="12" cy="12" r="3" fill="#1F4D3A" />
          </svg>
          <span className="text-base font-semibold tracking-tight text-[#1A1A1A]">Kavach</span>
        </div>

        <nav aria-label="Page sections" className="hidden items-center gap-7 text-sm text-[#5C5852] md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-[#1A1A1A]">
            How it works
          </a>
          <a href="#who-its-for" className="transition-colors hover:text-[#1A1A1A]">
            Who it&apos;s for
          </a>
          <a href="#simulated-demo" className="transition-colors hover:text-[#1A1A1A]">
            Simulated demo
          </a>
        </nav>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={skipToApp}
            className="text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
          >
            Skip to app
          </button>
          <button
            type="button"
            onClick={() => setEntryStage('questionnaire')}
            className="rounded-[6px] bg-[#1F4D3A] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#173B2C]"
          >
            Start questionnaire
          </button>
        </div>
      </header>

      <main id="main">
        <section className="relative mx-auto max-w-6xl px-6 pt-12 pb-16 md:pt-16 md:pb-20">
          <div className="flex items-center justify-center gap-8 lg:gap-14">
            <div className="hidden shrink-0 lg:block">
              <AnimatedVignette variant="siren" fallbackArt={<SirenSlashVignette />} className="h-32 w-32" />
            </div>

            <div className="max-w-2xl text-center">
              <h1 className="mx-auto max-w-2xl text-4xl leading-[1.1] font-semibold tracking-tight text-[#1A1A1A] md:text-5xl">
                Forget everything you know about disaster alerts.
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#5C5852] md:text-lg">
                When a siren sounds, a deaf person hears nothing. Kavach reshapes your entire screen around how you see, hear, and move.
              </p>
              <div className="mt-7 flex justify-center">
                <button
                  type="button"
                  onClick={() => setEntryStage('questionnaire')}
                  className="rounded-[6px] bg-[#1F4D3A] px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#173B2C]"
                >
                  Build your safety screen -&gt;
                </button>
              </div>
            </div>

            <div className="hidden shrink-0 lg:block">
              <AnimatedVignette variant="blind" fallbackArt={<PhonePulseVignette />} className="h-32 w-36" />
            </div>
          </div>

          <svg
            viewBox="0 0 800 88"
            className="mx-auto mt-8 hidden h-20 w-full max-w-3xl md:block"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M90 4 C140 62, 320 18, 400 44 C480 70, 620 26, 400 86"
              stroke="#C9C4B8"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </section>

        <section id="how-it-works" ref={storyRef} className="relative mx-auto max-w-4xl px-6 py-10 md:py-16">
          <div className="mb-14 max-w-md md:mx-auto md:text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-[#1A1A1A] md:text-3xl">
              How <span className="text-[#1F4D3A] underline decoration-[#1F4D3A]/40 underline-offset-4">Kavach</span> works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5C5852]">
              One emergency, completely different interfaces. Here is how your screen adapts in under a second.
            </p>
          </div>

          <div className="relative border-l border-[#C9C4B8] pl-6 md:border-l-0 md:pl-0">
            <svg
              viewBox="0 0 800 740"
              className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M400 0 C540 90, 560 190, 400 260 C240 330, 240 440, 400 510 C560 580, 520 670, 400 740"
                stroke="#E6E2D8"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <motion.path
                d="M400 0 C540 90, 560 190, 400 260 C240 330, 240 440, 400 510 C560 580, 520 670, 400 740"
                stroke="#1F4D3A"
                strokeWidth="1.5"
                strokeLinecap="round"
                pathLength={reduced ? 1 : undefined}
                style={reduced ? undefined : { pathLength: smoothProgress }}
              />
            </svg>

            <div className="relative space-y-16 md:space-y-24">
              <div className="relative grid items-center gap-8 md:grid-cols-2">
                <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                  <BeatAnchor reduced={reduced} />
                </div>
                <div className="flex justify-start md:justify-end md:pr-8">
                  <AnimatedVignette variant="blind" fallbackArt={<ChecklistArt />} className="h-32 w-44" />
                </div>
                <div className="md:pl-8">
                  <p className="font-mono text-xs text-[#1F4D3A]">01</p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1A1A1A]">Tell us how you escape</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5852]">
                    Answer 4 quick questions about hearing, vision, mobility, and reading pace. Kavach saves your needs locally on your device, with no account required.
                  </p>
                </div>
              </div>

              <div id="who-its-for" className="relative grid items-center gap-8 md:grid-cols-2">
                <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                  <BeatAnchor reduced={reduced} />
                </div>
                <div className="order-2 md:order-1 md:pr-8 md:text-right">
                  <p className="font-mono text-xs text-[#B91C1C]">02</p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1A1A1A]">Alerts turn into sight and touch</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5852]">
                    Only 20% of people with disabilities can evacuate sudden disasters easily; accessible warning nearly doubles that to 38%. When Cyclone Vela hits, sound-only sirens become perimeter light pulses, vibration, live captions, and Text SOS.
                  </p>
                </div>
                <div className="order-1 flex justify-start md:order-2 md:pl-8">
                  <AnimatedVignette variant="deaf" fallbackArt={<SightTouchArt />} className="h-32 w-44" />
                </div>
              </div>

              <div className="relative grid items-center gap-8 md:grid-cols-2">
                <div className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                  <BeatAnchor reduced={reduced} />
                </div>
                <div className="flex justify-start md:justify-end md:pr-8">
                  <AnimatedVignette variant="morph" fallbackArt={<MorphGridArt />} className="h-32 w-44" />
                </div>
                <div className="md:pl-8">
                  <p className="font-mono text-xs text-[#1F4D3A]">03</p>
                  <h3 className="mt-1.5 text-xl font-semibold tracking-tight text-[#1A1A1A]">Your screen rebuilds itself</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5852]">
                    Menus disappear. Clutter clears out. Whether you need step-free shelters, daylight high-contrast text, or one instruction at a time, Kavach rewires navigation and controls around you.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="simulated-demo" className="border-t border-[#E6E2D8] py-14 text-center">
          <div className="mx-auto max-w-xl px-6">
            <h2 className="text-2xl font-semibold tracking-tight text-[#1A1A1A]">Takes 20 seconds to personalize.</h2>
            <p className="mt-2 text-sm text-[#5C5852]">
              Simulated for Kadalpuram (Ward 12). Works completely offline once loaded.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button
                type="button"
                onClick={() => setEntryStage('questionnaire')}
                className="rounded-[6px] bg-[#1F4D3A] px-7 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#173B2C]"
              >
                Start the 4-question setup -&gt;
              </button>
              <button
                type="button"
                onClick={skipToApp}
                className="text-sm text-[#5C5852] underline underline-offset-4 transition-colors hover:text-[#1A1A1A]"
              >
                Or open default dashboard
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E6E2D8] py-5 text-center font-mono text-xs text-[#5C5852]">
        <div className="mx-auto max-w-6xl px-6">
          Simulated prototype for SNH&apos;26 (SNH-WD-02 WebMorph) · In a real emergency in India, call 112.
        </div>
      </footer>
    </div>
  )
}
