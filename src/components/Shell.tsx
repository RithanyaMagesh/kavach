import {
  Accessibility,
  Check,
  Cpu,
  House,
  IdCard,
  LifeBuoy,
  ListChecks,
  Mic,
  MicOff,
  RefreshCw,
  Route,
  ShieldCheck,
  Siren,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { toast } from 'sonner'
import { CYCLONE, TOWN } from '../data/seed'
import { SUGGESTIONS } from '../engine/intent'
import type { IntentId, PlanSource, ProfileId } from '../engine/types'
import { speakQuestionSync } from '../lib/questionSpeech'
import { clock, getSpeechRecognitionCtor, stopSpeaking } from '../lib/senses'
import type { SpeechRecognitionInstance } from '../lib/senses'
import { accessibilityNeedsOf, needsOf, useStore } from '../store'
import { Button } from './ui'

const VIEWS: { intent: IntentId; label: string; icon: ReactNode }[] = [
  { intent: 'home', label: 'Overview', icon: <House size={16} aria-hidden="true" /> },
  { intent: 'medical_card', label: 'Medical card', icon: <IdCard size={16} aria-hidden="true" /> },
  { intent: 'prepare', label: 'Prepare', icon: <ListChecks size={16} aria-hidden="true" /> },
  { intent: 'find_shelter', label: 'Shelters', icon: <LifeBuoy size={16} aria-hidden="true" /> },
  { intent: 'family_check', label: 'Family', icon: <Users size={16} aria-hidden="true" /> },
  { intent: 'emergency_help', label: 'Get help', icon: <Siren size={16} aria-hidden="true" /> },
]

const PROFILES: { id: ProfileId; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'deaf', label: 'Deaf' },
  { id: 'lowvision', label: 'Low vision' },
  { id: 'blind', label: 'Blind' },
  { id: 'motor', label: 'Wheelchair' },
  { id: 'elderly', label: 'Elderly' },
]

const SOURCE_LABEL: Record<PlanSource, string> = {
  rules: 'Understood from your words',
  alert: 'Triggered by an alert',
  nav: 'Opened from the menu',
  inferred: 'Inferred from your actions',
  ai: 'Refined by the AI planner',
  device: 'Adapted to this screen',
  profile: 'Adapted to your profile',
  feedback: 'Adapted to your feedback',
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary">
        <ShieldCheck size={18} aria-hidden="true" />
      </span>
      <div className="leading-tight">
        <p className="text-[15px] font-semibold">Kavach</p>
        <p className="text-xs text-muted">
          {TOWN.ward}, {TOWN.name}
        </p>
      </div>
    </div>
  )
}

function StepList() {
  const plan = useStore((s) => s.plan)
  const current = useStore((s) => s.currentStep)
  const setStep = useStore((s) => s.setStep)
  const crisis = plan.mode === 'crisis'
  return (
    <ol className="space-y-1">
      {plan.steps
        .filter((s) => s.id !== 'pinned')
        .map((s, i) => {
          const active = i === current
          const past = i < current
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={active ? 'step' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-2.5 text-left transition-colors ${crisis ? 'py-2.5 text-[15px]' : 'py-2 text-sm'} ${active ? 'bg-subtle font-semibold' : 'hover:bg-subtle'}`}
              >
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs ${active ? (crisis ? 'bg-danger text-white' : 'bg-primary text-on-primary') : past ? 'bg-safe text-white' : 'border border-line-strong text-muted'}`}
                >
                  {past ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : i + 1}
                </span>
                {s.label}
              </button>
            </li>
          )
        })}
    </ol>
  )
}

export function Sidebar() {
  const plan = useStore((s) => s.plan)
  const navigate = useStore((s) => s.navigate)
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const needs = needsOf(profile, prefs)
  const crisis = plan.mode === 'crisis'
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-line bg-surface lg:flex" aria-label="Main">
      <div className="border-b border-line px-5 py-4">
        <Logo />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {plan.guided && (
          <div>
            <p className="mb-2 px-2.5 text-xs font-medium text-muted">{plan.label}: steps</p>
            <StepList />
          </div>
        )}
        <div>
          {plan.guided && <p className="mb-2 px-2.5 text-xs font-medium text-muted">Other views</p>}
          <ul className="space-y-0.5">
            {VIEWS.map((v) => {
              const active = plan.intent === v.intent || (v.intent === 'home' && plan.intent === 'cyclone_evacuation')
              return (
                <li key={v.intent}>
                  <button
                    type="button"
                    onClick={() => navigate(v.intent)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${active ? 'bg-subtle font-medium text-ink' : 'text-muted hover:bg-subtle hover:text-ink'}`}
                  >
                    {v.icon}
                    {v.intent === 'home' && crisis ? 'Alert overview' : v.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>
      <div className="space-y-1 border-t border-line px-5 py-4 text-xs text-muted">
        <p>
          Viewing as <span className="font-medium text-ink">{PROFILES.find((p) => p.id === profile)?.label ?? 'Custom'}</span>
        </p>
        {needs.length > 0 && <p>Saved needs: {needs.join(', ').replace('lowvision', 'low vision')}</p>}
        <p>Demo with simulated alerts and data.</p>
      </div>
    </aside>
  )
}

export function MobileNav() {
  const plan = useStore((s) => s.plan)
  const navigate = useStore((s) => s.navigate)
  const current = useStore((s) => s.currentStep)
  const setStep = useStore((s) => s.setStep)
  if (plan.guided) {
    return (
      <nav className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 lg:hidden" aria-label="Steps">
        {plan.steps
          .filter((s) => s.id !== 'pinned')
          .map((s, i) => (
            <Button key={s.id} size="sm" variant={i === current ? 'primary' : 'secondary'} onClick={() => setStep(i)}>
              {i + 1}. {s.label}
            </Button>
          ))}
        <Button size="sm" variant="ghost" onClick={() => navigate('home')}>
          Overview
        </Button>
      </nav>
    )
  }
  return (
    <nav className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 lg:hidden" aria-label="Views">
      {VIEWS.map((v) => (
        <Button key={v.intent} size="sm" variant={plan.intent === v.intent ? 'primary' : 'secondary'} onClick={() => navigate(v.intent)}>
          {v.icon}
          {v.label}
        </Button>
      ))}
    </nav>
  )
}

function CommandBar() {
  const runQuery = useStore((s) => s.runQuery)
  const aiStatus = useStore((s) => s.aiStatus)
  const alert = useStore((s) => s.alert)
  const fireAlert = useStore((s) => s.fireAlert)
  const endAlert = useStore((s) => s.endAlert)
  const mode = useStore((s) => s.plan.mode)
  const widgetCount = useStore((s) => s.plan.widgets.length)
  const inspectorOpen = useStore((s) => s.inspectorOpen)
  const setInspector = useStore((s) => s.setInspector)
  const demoBarOpen = useStore((s) => s.demoBarOpen)
  const toggleDemoBar = useStore((s) => s.toggleDemoBar)
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const recRef = useRef<SpeechRecognitionInstance | null>(null)

  useEffect(() => {
    return () => {
      recRef.current?.abort?.()
      recRef.current = null
    }
  }, [])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    runQuery(text)
  }

  const toggleVoice = () => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      toast('Voice input is not supported in this browser. Try Chrome, Edge, or Safari, or type below.')
      return
    }
    if (listening) {
      try {
        recRef.current?.stop()
      } catch {
        setListening(false)
      }
      return
    }
    stopSpeaking()
    const rec = new Ctor()
    rec.lang = 'en-IN'
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    rec.onresult = (e) => {
      let transcript = ''
      let isFinal = false
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]
        transcript += res[0]?.transcript ?? ''
        if (res.isFinal) isFinal = true
      }
      const clean = transcript.trim()
      if (clean) setText(clean)
      if (isFinal && clean) {
        runQuery(clean)
      }
    }
    rec.onend = () => {
      setListening(false)
      recRef.current = null
    }
    rec.onerror = (e) => {
      setListening(false)
      recRef.current = null
      const err = e?.error ?? ''
      if (err === 'aborted') return
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        toast.error('Microphone permission blocked', { description: 'Allow microphone access in browser settings or type your request.' })
      } else if (err === 'audio-capture') {
        toast.error('No microphone found', { description: 'Connect a microphone or type your request.' })
      } else if (err === 'no-speech') {
        toast("Didn't catch any speech. Tap the mic and try again.")
      } else if (err === 'network') {
        toast.error('Voice recognition requires an internet connection in this browser.')
      } else {
        toast("Couldn't hear that. Try again or type it.")
      }
    }
    recRef.current = rec
    try {
      setListening(true)
      rec.start()
    } catch {
      setListening(false)
      recRef.current = null
      toast.error('Could not start microphone. Try again or type your request.')
    }
  }

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={submit} className="flex min-w-[240px] flex-1 gap-2" role="search">
          <label htmlFor="command-input" className="sr-only">
            Tell Kavach what&apos;s happening
          </label>
          <div className="relative min-w-0 flex-1">
            <Sparkles size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="command-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={listening ? 'Listening… speak now' : 'Describe your situation (e.g., "Water is entering my house")'}
              autoComplete="off"
              className="h-10 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-primary"
            />
          </div>
          <Button
            size="md"
            variant={listening ? 'danger' : 'secondary'}
            className="!h-10 !px-3"
            onClick={toggleVoice}
            aria-label={listening ? 'Stop listening' : 'Speak instead of typing'}
            aria-pressed={listening}
            title={listening ? 'Stop listening' : 'Speak your request'}
          >
            {listening ? <MicOff size={17} aria-hidden="true" /> : <Mic size={17} aria-hidden="true" />}
          </Button>
          <Button size="md" variant="primary" type="submit" className="!h-10">
            Go
          </Button>
        </form>

        <div className="flex shrink-0 items-center gap-1.5">
          {alert.active ? (
            <Button size="md" variant="secondary" className="!h-10" onClick={endAlert}>
              End alert
            </Button>
          ) : (
            <Button size="md" variant="outline-danger" className="!h-10" onClick={fireAlert}>
              <Siren size={16} aria-hidden="true" />
              <span>Simulate cyclone alert</span>
            </Button>
          )}
          <Button
            size="md"
            variant="secondary"
            className="!h-10"
            aria-expanded={inspectorOpen}
            onClick={() => setInspector(!inspectorOpen)}
            title="Inspect the generated layout plan JSON and action trail"
          >
            <Cpu size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Layout plan</span>
            <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-muted tnum">{widgetCount}</span>
          </Button>
          <Button
            size="md"
            variant="ghost"
            className="!h-10"
            aria-expanded={demoBarOpen}
            onClick={toggleDemoBar}
            title="Toggle profile switcher and accessibility check (Shift+D)"
          >
            <Accessibility size={16} aria-hidden="true" />
            <span className="hidden md:inline">Profiles &amp; test</span>
          </Button>
        </div>
      </div>

      {mode !== 'crisis' && (
        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="shrink-0 text-xs text-muted">Try:</span>
          {SUGGESTIONS.map((s) => (
            <Button
              key={s.text}
              size="sm"
              className="!h-7 !px-2.5 !text-xs"
              onClick={() => {
                setText(s.text)
                runQuery(s.text)
              }}
            >
              {s.text}
            </Button>
          ))}
          {aiStatus === 'thinking' && (
            <span className="inline-flex items-center gap-1.5 px-2 text-xs text-muted">
              <Cpu size={14} aria-hidden="true" /> AI planner refining…
            </span>
          )}
        </div>
      )}
    </div>
  )
}

function ProfilePicker() {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p id="profile-label" className="text-xs font-medium text-muted">
        View as:
      </p>
      <div role="radiogroup" aria-labelledby="profile-label" className="hidden rounded-lg border border-line bg-surface p-0.5 md:inline-flex">
        {PROFILES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={profile === p.id}
            onClick={() => setProfile(p.id)}
            className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${profile === p.id ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <select
        aria-labelledby="profile-label"
        value={profile}
        onChange={(e) => setProfile(e.target.value as ProfileId)}
        className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-ink md:hidden"
      >
        {PROFILES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
    </div>
  )
}

function ActiveAdaptationStrip() {
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const navigate = useStore((s) => s.navigate)
  const setEntryStage = useStore((s) => s.setEntryStage)
  const a = accessibilityNeedsOf(profile, prefs)
  const active: string[] = []
  if (a.deaf) active.push('Deaf')
  if (a.lowVision) active.push('Low vision')
  if (a.blind) active.push('Blind')
  if (a.wheelchair) active.push('Wheelchair')
  if (a.elderly) active.push('Elderly')
  const label = active.length > 0 ? active.join(' + ') : 'Standard'

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 px-4 py-1.5 text-xs text-muted sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Tailored for: <strong className="font-medium text-ink">{label}</strong>
        </span>
        {(a.wheelchair || a.blind) && (
          <span className="hidden sm:inline">
            · Keys: <kbd className="font-mono">/</kbd> type, <kbd className="font-mono">N</kbd> next, <kbd className="font-mono">S</kbd> SOS
            {a.blind ? (
              <>
                , <kbd className="font-mono">R</kbd> read aloud
              </>
            ) : null}
          </span>
        )}
      </div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            speakQuestionSync(0)
            setEntryStage('questionnaire', 0)
          }}
          className="underline underline-offset-4 transition-colors hover:text-ink"
        >
          Change setup
        </button>
        <button type="button" onClick={() => navigate('medical_card')} className="underline underline-offset-4 transition-colors hover:text-ink">
          Medical card
        </button>
      </div>
    </div>
  )
}

export function TopBar() {
  const checkedAt = useStore((s) => s.checkedAt)
  const contrast = useStore((s) => s.contrast)
  const setContrast = useStore((s) => s.setContrast)
  const demoBarOpen = useStore((s) => s.demoBarOpen)
  const resetToLanding = useStore((s) => s.resetToLanding)
  const connectionStatus = useStore((s) => s.connectionStatus)
  const mode = useStore((s) => s.plan.mode)
  const [axeViolations, setAxeViolations] = useState<number | null>(null)
  const [axeRunning, setAxeRunning] = useState(false)

  const runAxeCheck = async () => {
    setAxeRunning(true)
    const id = toast.loading('Running axe-core accessibility check…')
    try {
      const axe = (await import('axe-core')).default
      const results = await axe.run(document.body)
      const count = results.violations.reduce((n, v) => n + v.nodes.length, 0)
      setAxeViolations(count)
      if (count === 0) {
        toast.success('axe: 0 violations', { id, description: `${results.passes.length} automated WCAG rules passed.` })
      } else {
        toast.error(`axe: ${count} violation${count > 1 ? 's' : ''}`, {
          id,
          description: results.violations
            .slice(0, 3)
            .map((v) => v.help)
            .join(' · '),
        })
      }
    } catch {
      toast.error('axe-core check failed', { id })
    } finally {
      setAxeRunning(false)
    }
  }
  const connLabel =
    connectionStatus === 'live'
      ? 'Live'
      : connectionStatus === 'connecting'
        ? 'Connecting'
        : connectionStatus === 'offline'
          ? 'Offline queue active'
          : 'Local offline mode'
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg">
      {demoBarOpen && (
        <div className="border-b border-line bg-subtle/60 px-4 py-2 text-xs text-muted sm:px-6" role="region" aria-label="Demo controls">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ProfilePicker />
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <span className="hidden items-center gap-1.5 pr-1 text-xs text-muted xl:inline-flex">
                <RefreshCw size={12} aria-hidden="true" />
                {connLabel} · {clock(checkedAt)}
              </span>
              {mode === 'crisis' && (
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={contrast === 'daylight' ? 'Switch to dark crisis' : 'Switch to daylight contrast'}
                  aria-pressed={contrast === 'daylight'}
                  onClick={() => setContrast(contrast === 'daylight' ? 'auto' : 'daylight')}
                >
                  <Sun size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">{contrast === 'daylight' ? 'Dark crisis' : 'Daylight contrast'}</span>
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={runAxeCheck} disabled={axeRunning}>
                <Accessibility size={15} aria-hidden="true" />
                <span>{axeViolations === null ? 'Run axe-core' : `axe: ${axeViolations} violation${axeViolations === 1 ? '' : 's'}`}</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={resetToLanding}>
                Landing page
              </Button>
            </div>
          </div>
        </div>
      )}
      <div className="px-4 py-2.5 sm:px-6">
        <CommandBar />
      </div>
      <ActiveAdaptationStrip />
    </header>
  )
}

export function PlanHeader() {
  const plan = useStore((s) => s.plan)
  const rate = useStore((s) => s.rate)
  const setInspector = useStore((s) => s.setInspector)
  const crisis = plan.mode === 'crisis'
  return (
    <div className="min-w-0 space-y-2">
      <div>
        {plan.query && <p className="mb-1 text-sm text-muted">You said: “{plan.query}”</p>}
        <h1 id="dashboard-heading" tabIndex={-1} className={`font-semibold tracking-tight outline-none ${crisis ? 'text-4xl text-ink sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>
          {plan.headline}
        </h1>
        <p className={`mt-1.5 max-w-2xl ${crisis ? 'text-lg' : 'text-base'} text-muted`}>{plan.sub}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface/70 px-3 py-2 text-xs text-muted">
        <p className="min-w-0 flex-1">
          <strong className="font-medium text-ink">Why this layout:</strong> {plan.reason}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {!crisis && (
            <span className="inline-flex items-center gap-1">
              <span>Helpful?</span>
              <button
                type="button"
                onClick={() => rate(true)}
                className="rounded px-1.5 py-0.5 font-medium text-ink underline-offset-2 hover:bg-subtle hover:underline"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => rate(false)}
                className="rounded px-1.5 py-0.5 font-medium text-ink underline-offset-2 hover:bg-subtle hover:underline"
              >
                Too busy
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={() => setInspector(true)}
            className="font-mono text-xs text-ink underline underline-offset-4 hover:opacity-80"
          >
            View JSON ({plan.widgets.length})
          </button>
        </div>
      </div>
    </div>
  )
}

export function InferredCard() {
  const inferred = useStore((s) => s.inferred)
  const accept = useStore((s) => s.acceptInferred)
  const dismiss = useStore((s) => s.dismissInferred)
  return (
    <AnimatePresence>
      {inferred && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-surface p-4 sm:flex-row sm:items-center"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Route size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {inferred.title} <span className="ml-1 text-xs font-normal text-muted">Detected from what you did</span>
            </p>
            <p className="text-sm text-muted">{inferred.body}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="primary" onClick={accept}>
              {inferred.action}
            </Button>
            <Button variant="ghost" onClick={dismiss}>
              Not now
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Inspector() {
  const open = useStore((s) => s.inspectorOpen)
  const setInspector = useStore((s) => s.setInspector)
  const plan = useStore((s) => s.plan)
  const history = useStore((s) => s.history)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setInspector(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setInspector])
  const json = {
    intent: plan.intent,
    confidence: plan.confidence,
    urgency: plan.urgency,
    mode: plan.mode,
    density: plan.density,
    device: plan.device,
    steps: plan.steps,
    widgets: plan.widgets,
    hidden: plan.hidden,
    reason: plan.reason,
    source: plan.source,
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-y-0 right-0 z-40 flex w-full flex-col border-l border-line bg-surface shadow-[0_2px_8px_rgba(0,0,0,0.08)] sm:w-[440px]"
          role="dialog"
          aria-label="Layout plan"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <div>
              <p className="font-semibold">Layout plan</p>
              <p className="text-xs text-muted">What the planner decided, and why</p>
            </div>
            <Button ref={closeRef} size="sm" variant="ghost" onClick={() => setInspector(false)} aria-label="Close layout plan">
              <X size={16} aria-hidden="true" />
            </Button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            <section>
              <p className="mb-2 text-sm font-medium">
                {plan.widgets.length} shown · {plan.hidden.length} hidden
              </p>
              <pre className="max-h-[46vh] overflow-auto rounded-lg border border-line bg-subtle p-3 font-mono text-[11.5px] leading-relaxed">{JSON.stringify(json, null, 2)}</pre>
            </section>
            <section>
              <p className="mb-2 text-sm font-medium">Action trail</p>
              <ol className="space-y-0">
                {history.map((h) => (
                  <li key={h.at + h.intent + h.source} className="flex gap-3 border-b border-line py-2 text-[13px] last:border-b-0">
                    <span className="w-16 shrink-0 font-mono text-xs text-muted tnum">{clock(h.at)}</span>
                    <span className="min-w-0">
                      <span className="font-medium">{h.label}</span> · {SOURCE_LABEL[h.source].toLowerCase()} · {h.widgets} widgets
                      {h.query && <span className="block truncate text-muted">“{h.query}”</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export function DeafOverlay() {
  const show = useStore((s) => s.deafOverlay)
  const close = useStore((s) => s.closeDeafOverlay)
  const plan = useStore((s) => s.plan)
  const alertActive = useStore((s) => s.alert.active)
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const deaf = accessibilityNeedsOf(profile, prefs).deaf
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!show) return
    btn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [show, close])
  if (!show) {
    if (alertActive && deaf) {
      return (
        <div
          aria-hidden="true"
          className="kavach-pulse pointer-events-none fixed inset-0 z-40 border-[6px] border-danger"
        />
      )
    }
    return null
  }
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="deaf-alert-title" className="fixed inset-0 z-50 flex items-center justify-center bg-[#a51d24] p-6 text-white">
      <div className="kavach-pulse max-w-2xl text-center">
        <Siren size={56} className="mx-auto" aria-hidden="true" />
        <h2 id="deaf-alert-title" className="mt-4 text-4xl font-semibold sm:text-6xl">
          Cyclone warning
        </h2>
        <p className="mt-4 text-xl sm:text-2xl">{plan.sub}</p>
        <p className="mt-3 text-base">
          {CYCLONE.name}. Leave by {CYCLONE.leaveBy}. This screen replaces the siren.
        </p>
        <button ref={btn} type="button" onClick={close} className="mt-8 h-14 rounded-lg bg-white px-8 text-lg font-semibold text-[#9f1d24] transition-opacity hover:opacity-90">
          Show me what to do
        </button>
      </div>
    </div>
  )
}

export function StickySOS() {
  const plan = useStore((s) => s.plan)
  const device = useStore((s) => s.device)
  const sent = useStore((s) => s.sosSentAt)
  const send = useStore((s) => s.sendSOS)
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const needs = accessibilityNeedsOf(profile, prefs)
  const show = plan.mode === 'crisis' && !sent && (device === 'phone' || plan.stepMode)
  if (!show) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface p-3 lg:left-[248px]">
      <Button variant="danger" size="xl" className="h-14 w-full" onClick={send}>
        <Siren size={20} aria-hidden="true" /> {needs.deaf ? 'Send text SOS' : needs.elderly ? 'Press for help' : 'Send SOS'}
      </Button>
    </div>
  )
}
