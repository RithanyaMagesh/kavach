import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { Dashboard } from './components/Dashboard'
import { Landing } from './components/Landing'
import { Questionnaire } from './components/Questionnaire'
import { DeafOverlay, InferredCard, Inspector, MobileNav, PlanHeader, Sidebar, StickySOS, TopBar } from './components/Shell'
import { hasBackend } from './lib/api'
import { speak, unlockAudio } from './lib/senses'
import { connectStream } from './lib/stream'
import { accessibilityNeedsOf, useStore } from './store'
import type { EntryStage } from './store'

export default function App() {
  const entryStage = useStore((s) => s.entryStage)
  const mode = useStore((s) => s.plan.mode)
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const contrast = useStore((s) => s.contrast)
  const headline = useStore((s) => s.plan.headline)
  const announcement = useStore((s) => s.announcement)
  const setWidth = useStore((s) => s.setWidth)
  const toggleDemoBar = useStore((s) => s.toggleDemoBar)
  const needs = accessibilityNeedsOf(profile, prefs)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.mode = entryStage === 'app' ? mode : 'calm'
    root.dataset.profile = profile
    root.dataset.contrast = contrast
    root.dataset.lowvision = String(needs.lowVision)
    root.dataset.blind = String(needs.blind)
    root.dataset.wheelchair = String(needs.wheelchair)
    root.dataset.deaf = String(needs.deaf)
    root.dataset.elderly = String(needs.elderly)
    root.style.fontSize = entryStage === 'app' && needs.lowVision ? '20px' : entryStage === 'app' && needs.elderly ? '18px' : ''
    document.title = entryStage === 'app' && mode === 'crisis' ? `${headline} · Kavach` : 'Kavach'
  }, [entryStage, mode, profile, contrast, needs.lowVision, needs.blind, needs.wheelchair, needs.deaf, needs.elderly, headline])

  useEffect(() => {
    if (!hasBackend) return
    const { syncFromServer, applyServerEvent, setConnectionStatus } = useStore.getState()
    syncFromServer()
    const stop = connectStream(applyServerEvent, setConnectionStatus)
    const onOnline = () => syncFromServer()
    window.addEventListener('online', onOnline)
    return () => {
      stop()
      window.removeEventListener('online', onOnline)
    }
  }, [])

  useEffect(() => {
    const unlock = () => unlockAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(() => setWidth(window.innerWidth), 120)
    }
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', onResize)
    }
  }, [setWidth])

  useEffect(() => {
    const s = useStore.getState()
    try {
      window.history.replaceState({ entryStage: s.entryStage, stepIndex: s.questionnaireStep }, '')
    } catch {
      /* ignore */
    }
    const onPopState = (e: PopStateEvent) => {
      const cur = useStore.getState()
      if (cur.plan.mode === 'crisis' || cur.alert.active) {
        try {
          window.history.pushState({ entryStage: 'app', stepIndex: cur.questionnaireStep }, '')
        } catch {
          /* ignore */
        }
        return
      }
      const st = e.state as { entryStage?: EntryStage; stepIndex?: number } | null
      if (st?.entryStage) {
        cur.syncFromHistory(st.entryStage, st.stepIndex ?? 0)
      } else {
        cur.syncFromHistory('landing', 0)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const s = useStore.getState()
      if (s.entryStage !== 'app') return
      if (e.key === 'D' && e.shiftKey) {
        e.preventDefault()
        s.toggleDemoBar()
      } else if (e.key === '/') {
        e.preventDefault()
        document.getElementById('command-input')?.focus()
      } else if ((e.key === 's' || e.key === 'S') && s.plan.mode === 'crisis' && !s.sosSentAt) {
        s.sendSOS()
      } else if ((e.key === 'n' || e.key === 'N') && s.plan.guided) {
        s.nextStep()
      } else if ((e.key === 'r' || e.key === 'R') && accessibilityNeedsOf(s.profile, s.prefs).blind) {
        e.preventDefault()
        const activeStep = s.plan.steps[s.currentStep]?.label
        speak(`${s.plan.headline}. ${s.plan.sub}${activeStep ? ` Current step: ${activeStep}.` : ''}`, { force: true })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      {entryStage === 'landing' ? (
        <Landing />
      ) : entryStage === 'questionnaire' ? (
        <Questionnaire />
      ) : (
        <div id="app-root" className="min-h-dvh bg-bg text-ink">
          <Sidebar />
          <div className="lg:pl-[248px]">
            <TopBar />
            <MobileNav />
            <main id="main" className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 pb-28 sm:px-6">
              <PlanHeader />
              <InferredCard />
              <Dashboard />
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs text-muted">
                <span>Kavach is a hackathon prototype. Alerts, shelters, people and messages are simulated. In a real emergency, call 112.</span>
                <button type="button" onClick={toggleDemoBar} className="font-mono text-[11px] underline underline-offset-4 hover:text-ink">
                  Demo controls
                </button>
              </footer>
            </main>
          </div>
          <Inspector />
          <StickySOS />
          <DeafOverlay />
        </div>
      )}
      <Toaster theme={entryStage === 'app' && mode === 'crisis' && contrast !== 'daylight' ? 'dark' : 'light'} position="bottom-right" closeButton toastOptions={{ style: { borderRadius: 10 } }} />
    </MotionConfig>
  )
}
