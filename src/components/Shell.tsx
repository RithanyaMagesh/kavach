import {
  Accessibility,
  Braces,
  Check,
  Cpu,
  House,
  Layers,
  LifeBuoy,
  Lightbulb,
  ListChecks,
  Mic,
  MicOff,
  RefreshCw,
  Route,
  ShieldCheck,
  Siren,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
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
import { clock } from '../lib/senses'
import { accessibilityNeedsOf, needsOf, useStore } from '../store'
import { Badge, Button } from './ui'

const VIEWS: { intent: IntentId; label: string; icon: ReactNode }[] = [
  { intent: 'home', label: 'Overview', icon: <House size={16} aria-hidden="true" /> },
  { intent: 'prepare', label: 'Prepare', icon: <ListChecks size={16} aria-hidden="true" /> },
  { intent: 'find_shelter', label: 'Shelters', icon: <LifeBuoy size={16} aria-hidden="true" /> },
  { intent: 'family_check', label: 'Family', icon: <Users size={16} aria-hidden="true" /> },
  { intent: 'emergency_help', label: 'Get help', icon: <Siren size={16} aria-hidden="true" /> },
]

const PROFILES: { id: ProfileId; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'deaf', label: 'Deaf' },
  { id: 'lowvision', label: 'Low vision' },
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
      <div className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 lg:hidden" aria-label="Steps">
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
      </div>
    )
  }
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-line px-4 py-2 lg:hidden" aria-label="Views">
      {VIEWS.map((v) => (
        <Button key={v.intent} size="sm" variant={plan.intent === v.intent ? 'primary' : 'secondary'} onClick={() => navigate(v.intent)}>
          {v.icon}
          {v.label}
        </Button>
      ))}
    </div>
  )
}

type Recognition = {
  lang: string
  interimResults: boolean
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void
  onend: () => void
  onerror: () => void
  start: () => void
  stop: () => void
}

function CommandBar() {
  const runQuery = useStore((s) => s.runQuery)
  const aiStatus = useStore((s) => s.aiStatus)
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const recRef = useRef<Recognition | null>(null)

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    runQuery(text)
  }

  const toggleVoice = () => {
    const W = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition
    if (!Ctor) {
      toast('Voice input works in Chrome and Edge.')
      return
    }
    if (listening) {
      recRef.current?.stop()
      return
    }
    const rec = new Ctor()
    rec.lang = 'en-IN'
    rec.interimResults = false
    rec.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? ''
      setText(said)
      runQuery(said)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => {
      setListening(false)
      toast("Couldn't hear that. Try again or type it.")
    }
    recRef.current = rec
    setListening(true)
    rec.start()
  }

  return (
    <div className="min-w-0 flex-1">
      <form onSubmit={submit} className="flex gap-2" role="search">
        <label htmlFor="command-input" className="sr-only">
          Tell Kavach what's happening
        </label>
        <div className="relative min-w-0 flex-1">
          <Sparkles size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            id="command-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Water is entering my house"
            autoComplete="off"
            className="h-11 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-[15px] text-ink placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-primary"
          />
        </div>
        <Button size="lg" variant="ghost" className="!px-3" onClick={toggleVoice} aria-label={listening ? 'Stop listening' : 'Speak instead of typing'} aria-pressed={listening}>
          {listening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
        </Button>
        <Button size="lg" variant="primary" type="submit">
          Go
        </Button>
      </form>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-0.5">
        {SUGGESTIONS.map((s) => (
          <Button
            key={s.text}
            size="sm"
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
    </div>
  )
}

function ProfilePicker() {
  const profile = useStore((s) => s.profile)
  const setProfile = useStore((s) => s.setProfile)
  return (
    <div className="shrink-0">
      <p id="profile-label" className="mb-1 text-xs font-medium text-muted">
        View as
      </p>
      <div role="radiogroup" aria-labelledby="profile-label" className="hidden rounded-lg border border-line bg-surface p-0.5 md:inline-flex">
        {PROFILES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={profile === p.id}
            onClick={() => setProfile(p.id)}
            className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${profile === p.id ? 'bg-primary text-on-primary' : 'text-muted hover:text-ink'}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <select
        aria-labelledby="profile-label"
        value={profile}
        onChange={(e) => setProfile(e.target.value as ProfileId)}
        className="h-9 rounded-lg border border-line bg-surface px-2 text-sm text-ink md:hidden"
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

async function runAxe() {
  const id = toast.loading('Running accessibility check…')
  try {
    const axe = (await import('axe-core')).default
    const root = document.getElementById('app-root')
    if (!root) return
    const res = await axe.run(root, { resultTypes: ['violations'] })
    const issues = res.violations.reduce((n, v) => n + v.nodes.length, 0)
    if (issues === 0) {
      toast.success('No accessibility issues found', { id, description: `${res.passes.length} automated WCAG rules passed on this screen.` })
    } else {
      toast.error(`${issues} accessibility issue${issues > 1 ? 's' : ''} found`, {
        id,
        description: res.violations
          .slice(0, 3)
          .map((v) => v.help)
          .join(' · '),
      })
      console.table(res.violations.map((v) => ({ rule: v.id, impact: v.impact, nodes: v.nodes.length })))
    }
  } catch {
    toast.error('Accessibility check could not run', { id })
  }
}

export function TopBar() {
  const alert = useStore((s) => s.alert)
  const checkedAt = useStore((s) => s.checkedAt)
  const fireAlert = useStore((s) => s.fireAlert)
  const endAlert = useStore((s) => s.endAlert)
  const setInspector = useStore((s) => s.setInspector)
  const inspectorOpen = useStore((s) => s.inspectorOpen)
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const contrast = useStore((s) => s.contrast)
  const setContrast = useStore((s) => s.setContrast)
  const blueprintEnabled = useStore((s) => s.blueprintEnabled)
  const setBlueprintEnabled = useStore((s) => s.setBlueprintEnabled)
  const demoBarOpen = useStore((s) => s.demoBarOpen)
  const connectionStatus = useStore((s) => s.connectionStatus)
  const mode = useStore((s) => s.plan.mode)
  const needs = accessibilityNeedsOf(profile, prefs)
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle/60 px-4 py-2 text-xs text-muted sm:px-6" role="region" aria-label="Demo controls">
          <div className="flex min-w-0 items-center gap-2">
            <span className="lg:hidden">
              <ShieldCheck size={16} className="text-ink" aria-hidden="true" />
            </span>
            <RefreshCw size={13} aria-hidden="true" className="hidden sm:block" />
            <span className="truncate">
              Demo controls · {connLabel} · Checked {clock(checkedAt)}
            </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {mode === 'crisis' && (
              <Button
                size="sm"
                variant="ghost"
                aria-pressed={contrast === 'daylight'}
                onClick={() => setContrast(contrast === 'daylight' ? 'auto' : 'daylight')}
              >
                <Sun size={15} aria-hidden="true" />
                <span className="hidden sm:inline">{contrast === 'daylight' ? 'Dark crisis' : 'Daylight contrast'}</span>
              </Button>
            )}
            <Button size="sm" variant="ghost" aria-pressed={blueprintEnabled} onClick={() => setBlueprintEnabled(!blueprintEnabled)}>
              <Layers size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Blueprint {blueprintEnabled ? 'on' : 'off'}</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setInspector(!inspectorOpen)} aria-pressed={inspectorOpen}>
              <Braces size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Layout plan</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={runAxe}>
              <Accessibility size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Accessibility check</span>
            </Button>
            {alert.active ? (
              <Button size="sm" onClick={endAlert}>
                End alert (demo)
              </Button>
            ) : (
              <Button size="sm" variant="outline-danger" onClick={fireAlert}>
                <Siren size={15} aria-hidden="true" />
                <span className="hidden sm:inline">Simulate cyclone alert</span>
                <span className="sm:hidden">Alert</span>
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-start">
        <CommandBar />
        <ProfilePicker />
      </div>
      {needs.wheelchair && (
        <p className="px-4 pb-2 text-xs text-muted sm:px-6">
          Keyboard: <kbd className="font-mono">/</kbd> type, <kbd className="font-mono">N</kbd> next step, <kbd className="font-mono">S</kbd> send SOS, <kbd className="font-mono">Shift+D</kbd> demo bar
        </p>
      )}
    </header>
  )
}

function urgencyTone(u: string): 'neutral' | 'warn' | 'danger' {
  return u === 'critical' ? 'danger' : u === 'high' || u === 'elevated' ? 'warn' : 'neutral'
}

function WhyCard() {
  const plan = useStore((s) => s.plan)
  const rate = useStore((s) => s.rate)
  const replay = useStore((s) => s.replayBlueprint)
  const setInspector = useStore((s) => s.setInspector)
  const [voted, setVoted] = useState<number | null>(null)
  return (
    <aside className="rounded-xl border border-line bg-surface p-4 xl:w-[400px] xl:shrink-0" aria-label="Why this screen">
      <p className="mb-1.5 inline-flex items-center gap-2 text-sm font-medium">
        <Lightbulb size={16} className="text-warn" aria-hidden="true" /> Why this screen
      </p>
      <p className="text-sm text-muted">{plan.reason}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
        <span className="mr-1 text-xs text-muted">Helpful?</span>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Yes, this layout helped"
          aria-pressed={voted === plan.createdAt}
          onClick={() => {
            setVoted(plan.createdAt)
            rate(true)
          }}
        >
          <ThumbsUp size={15} aria-hidden="true" />
        </Button>
        <Button size="sm" variant="ghost" aria-label="No, show me less" onClick={() => rate(false)}>
          <ThumbsDown size={15} aria-hidden="true" />
        </Button>
        <span className="flex-1" />
        <Button size="sm" variant="ghost" onClick={replay}>
          <Layers size={15} aria-hidden="true" /> How it was built
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setInspector(true)}>
          <Braces size={15} aria-hidden="true" /> Plan
        </Button>
      </div>
    </aside>
  )
}

export function PlanHeader() {
  const plan = useStore((s) => s.plan)
  const width = useStore((s) => s.width)
  const crisis = plan.mode === 'crisis'
  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Badge tone="primary">
            <Sparkles size={12} aria-hidden="true" /> Intent: {plan.label} · {Math.round(plan.confidence * 100)}%
          </Badge>
          <Badge tone={urgencyTone(plan.urgency)}>Urgency: {plan.urgency}</Badge>
          <Badge>{SOURCE_LABEL[plan.source]}</Badge>
          <Badge>
            {plan.device === 'phone' ? 'Phone' : plan.device === 'tablet' ? 'Tablet' : 'Desktop'} · {width}px
          </Badge>
        </div>
        {plan.query && <p className="mb-1 text-sm text-muted">You said: “{plan.query}”</p>}
        <h1 className={`font-semibold tracking-tight ${crisis ? 'text-4xl text-ink sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>{plan.headline}</h1>
        <p className={`mt-2 max-w-2xl ${crisis ? 'text-lg' : 'text-base'} text-muted`}>{plan.sub}</p>
      </div>
      <WhyCard />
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
