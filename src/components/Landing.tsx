import { motion } from 'motion/react'
import { useState } from 'react'
import { useStore } from '../store'

type PreviewState = 'calm' | 'crisis' | 'deaf'

const SPEC_READOUT: Record<PreviewState, string> = {
  calm: 'DENSITY: FULL · WIDGETS: 16 · NAV: FREE BROWSE · AUDIO: IDLE',
  crisis: 'DENSITY: MINIMAL · WIDGETS: 4 · NAV: GUIDED STEPS · AUDIO: SIREN',
  deaf: 'DENSITY: MINIMAL · ALERT: VISUAL + HAPTICS · CALLS -> TEXT SOS',
}

export function Landing() {
  const setEntryStage = useStore((s) => s.setEntryStage)
  const skipToApp = useStore((s) => s.skipToApp)
  const [preview, setPreview] = useState<PreviewState>('deaf')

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
          onClick={skipToApp}
          className="font-mono text-xs text-[#4A4741] underline underline-offset-4 transition-colors hover:text-[#141413]"
        >
          Skip to dashboard -&gt;
        </button>
      </header>

      <main id="main" className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        <section className="flex flex-col justify-between border-b border-[#D8D3C8] bg-[#F5F3EE] p-8 lg:col-span-7 lg:border-r lg:border-b-0 lg:p-14">
          <div>
            <h1 className="max-w-2xl text-[clamp(2.6rem,4.8vw,4.5rem)] leading-[0.98] font-semibold tracking-[-0.04em] text-[#141413]">
              When the siren sounds, a deaf person hears nothing.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4A4741]">
              Kavach rebuilds its screen around how you escape. Sound becomes visual pulse, vibration, live captions, and step-free routes.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => setEntryStage('onboarding')}
                className="rounded-[4px] bg-[#141413] px-6 py-3.5 text-sm font-medium text-[#F5F3EE] transition-colors hover:bg-[#1F4D3A]"
              >
                Set up your safety screen -&gt;
              </button>
              <button
                type="button"
                onClick={skipToApp}
                className="text-sm text-[#4A4741] underline underline-offset-4 transition-colors hover:text-[#141413]"
              >
                Use default layout
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#D8D3C8] pt-8 sm:grid-cols-3">
            <div>
              <p className="font-mono text-3xl font-medium tracking-tight text-[#141413] tnum lg:text-4xl">20%</p>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                Disabled residents who can evacuate without difficulty (UN).
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-medium tracking-tight text-[#1F4D3A] tnum lg:text-4xl">38%</p>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                Share who evacuate safely with accessible early warning.
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-medium tracking-tight text-[#B91C1C] tnum lg:text-4xl">3.7L</p>
              <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
                Evacuated in one East Coast cyclone (Cyclone Akvan, 2026).
              </p>
            </div>
          </div>
        </section>

        <aside
          aria-label="Live interface morph preview"
          className="flex flex-col justify-between bg-[#111113] p-6 text-[#F5F5F4] lg:col-span-5 lg:p-10"
        >
          <div>
            <p className="font-mono text-[11px] tracking-wider text-[#A1A1AA]">LIVE INTERFACE MORPH PREVIEW</p>
            <div role="tablist" aria-label="Interface mode preview" className="mt-3 grid grid-cols-3 rounded-[4px] border border-[#2A2A2E] font-mono text-xs">
              {(
                [
                  { id: 'calm', label: '01 CALM' },
                  { id: 'crisis', label: '02 CRISIS' },
                  { id: 'deaf', label: '03 DEAF' },
                ] as const
              ).map((tab, idx) => {
                const active = preview === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setPreview(tab.id)}
                    className={`py-2.5 text-center transition-colors ${idx > 0 ? 'border-l border-[#2A2A2E]' : ''} ${active ? 'bg-[#F5F5F4] font-semibold text-[#111113]' : 'text-[#A1A1AA] hover:text-[#F5F5F4]'}`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          <motion.div
            key={preview}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="my-6"
          >
            {preview === 'calm' && (
              <div className="rounded-[4px] border border-[#D8D3C8] bg-[#F5F3EE] p-5 text-[#141413]">
                <div className="flex items-center justify-between border-b border-[#D8D3C8] pb-3 font-mono text-[11px] text-[#57534E]">
                  <span>4-SECTION NAV</span>
                  <span>NO ACTIVE ALERTS</span>
                </div>
                <div className="mt-4">
                  <p className="font-mono text-xs text-[#57534E]">READY SCORE</p>
                  <p className="mt-1 font-mono text-4xl font-semibold tracking-tight tnum">78/100</p>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#D8D3C8] pt-4 font-mono text-xs">
                  <div className="border border-[#D8D3C8] bg-[#FFFFFF] p-3">
                    <p className="text-[#57534E]">SHELTERS</p>
                    <p className="mt-1 font-medium text-[#1F4D3A]">6 shelters open</p>
                  </div>
                  <div className="border border-[#D8D3C8] bg-[#FFFFFF] p-3">
                    <p className="text-[#57534E]">CHECKLIST</p>
                    <p className="mt-1 font-medium">6 of 10 packed</p>
                  </div>
                </div>
              </div>
            )}

            {preview === 'crisis' && (
              <div className="rounded-[4px] border border-[#2A2A2D] bg-[#0C0C0D] p-5 text-[#F5F5F4]">
                <div className="flex items-center justify-between bg-[#B91C1C] px-3 py-2 font-mono text-xs font-semibold text-white">
                  <span>CYCLONE VELA</span>
                  <span className="tnum">40:00</span>
                </div>
                <div className="mt-4 border-b border-[#2A2A2D] pb-4">
                  <p className="font-mono text-[11px] text-[#A1A1AA]">STEP 1 OF 4: LEAVE NOW</p>
                  <p className="mt-1.5 text-lg font-semibold">Go to Community Hall</p>
                  <p className="mt-1 font-mono text-xs text-[#A1A1AA]">Community Hall · 650m · Step-free</p>
                </div>
                <div className="mt-4 rounded-[2px] bg-[#B91C1C] py-3 text-center font-mono text-sm font-semibold tracking-wider text-white">
                  SOS
                </div>
              </div>
            )}

            {preview === 'deaf' && (
              <div className="kavach-pulse rounded-[4px] border-4 border-[#B91C1C] bg-[#0C0C0D] p-5 text-[#F5F5F4]">
                <div className="flex items-center justify-between border-b border-[#2A2A2D] pb-3">
                  <span className="font-mono text-[11px] font-semibold text-[#FF6369]">SIREN OFF · HAPTICS ON</span>
                  <span className="font-mono text-[11px] text-[#A1A1AA]">VISUAL + ISL</span>
                </div>
                <div className="mt-4 border border-[#2A2A2D] bg-[#18181B] p-3">
                  <p className="font-mono text-[10px] text-[#A1A1AA]">LIVE CAPTION</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#F5F5F4]">
                    &quot;LEAVE HOME NOW · COMMUNITY HALL 650M&quot;
                  </p>
                </div>
                <div className="mt-4 rounded-[2px] bg-[#B91C1C] py-3 text-center font-mono text-sm font-semibold tracking-wider text-white">
                  TEXT SOS
                </div>
              </div>
            )}
          </motion.div>

          <p className="border-t border-[#27272A] pt-4 font-mono text-[11px] leading-relaxed text-[#A1A1AA]">
            {SPEC_READOUT[preview]}
          </p>
        </aside>
      </main>

      <footer className="flex flex-col justify-between gap-2 border-t border-[#D8D3C8] px-6 py-3 font-mono text-[11px] text-[#57534E] sm:flex-row lg:px-8">
        <span>SIMULATED PROTOTYPE · KADALPURAM WARD 12 · IN REAL EMERGENCIES CALL 112</span>
        <span>SNH&apos;26 · SNH-WD-02 WEBMORPH</span>
      </footer>
    </div>
  )
}
