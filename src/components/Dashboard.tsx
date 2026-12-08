import {
  Backpack,
  BellRing,
  Bus,
  CloudRain,
  HandHelping,
  History,
  IdCard,
  ListChecks,
  LifeBuoy,
  MapPin,
  Newspaper,
  Phone,
  Pill,
  Pin,
  PinOff,
  Route,
  ShieldCheck,
  Siren,
  Smartphone,
  TriangleAlert,
  Users,
  Zap,
  EyeOff,
  Gauge,
  ListOrdered,
} from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { REGISTRY } from '../engine/registry'
import type { PlanWidget, Size, WidgetId } from '../engine/types'
import { useStore } from '../store'
import { Badge, Button } from './ui'
import { WidgetBody } from './widgets'

const ICONS: Record<WidgetId, ReactNode> = {
  ready_score: <Gauge size={16} aria-hidden="true" />,
  alerts: <BellRing size={16} aria-hidden="true" />,
  weather: <CloudRain size={16} aria-hidden="true" />,
  shelters: <LifeBuoy size={16} aria-hidden="true" />,
  route_map: <Route size={16} aria-hidden="true" />,
  checklist: <ListChecks size={16} aria-hidden="true" />,
  transport: <Bus size={16} aria-hidden="true" />,
  my_location: <MapPin size={16} aria-hidden="true" />,
  family: <Users size={16} aria-hidden="true" />,
  contacts: <Phone size={16} aria-hidden="true" />,
  helplines: <ShieldCheck size={16} aria-hidden="true" />,
  neighbours: <HandHelping size={16} aria-hidden="true" />,
  medical_card: <IdCard size={16} aria-hidden="true" />,
  sos: <Siren size={16} aria-hidden="true" />,
  medicines: <Pill size={16} aria-hidden="true" />,
  kit: <Backpack size={16} aria-hidden="true" />,
  power_water: <Zap size={16} aria-hidden="true" />,
  device_status: <Smartphone size={16} aria-hidden="true" />,
  local_updates: <Newspaper size={16} aria-hidden="true" />,
  past_alerts: <History size={16} aria-hidden="true" />,
  crisis_alert: <TriangleAlert size={16} aria-hidden="true" />,
  do_this_now: <ListOrdered size={16} aria-hidden="true" />,
}

/* Static class lists so Tailwind can see every span it needs. */
const XL: Record<number, string> = {
  1: 'xl:col-span-1', 2: 'xl:col-span-2', 3: 'xl:col-span-3', 4: 'xl:col-span-4', 5: 'xl:col-span-5', 6: 'xl:col-span-6',
  7: 'xl:col-span-7', 8: 'xl:col-span-8', 9: 'xl:col-span-9', 10: 'xl:col-span-10', 11: 'xl:col-span-11', 12: 'xl:col-span-12',
}
const MD: Record<number, string> = {
  1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3', 4: 'md:col-span-4', 5: 'md:col-span-5', 6: 'md:col-span-6',
  7: 'md:col-span-7', 8: 'md:col-span-8', 9: 'md:col-span-9', 10: 'md:col-span-10', 11: 'md:col-span-11', 12: 'md:col-span-12',
}

const XL_BASE: Record<Size, number> = { sm: 3, md: 4, lg: 6, xl: 8, full: 12 }
const MD_BASE: Record<Size, number> = { sm: 6, md: 6, lg: 12, xl: 12, full: 12 }

/* Pack widgets into rows of 12 and stretch the last one in each row so rows never leave gaps. */
function justify(widgets: PlanWidget[], base: Record<Size, number>): number[] {
  const spans = widgets.map((w) => base[w.size])
  let sum = 0
  for (let i = 0; i < spans.length; i++) {
    if (sum + spans[i] > 12) {
      spans[i - 1] += 12 - sum
      sum = 0
    }
    sum += spans[i]
  }
  if (spans.length && sum < 12) spans[spans.length - 1] += 12 - sum
  return spans
}

function useDrawing() {
  const at = useStore((s) => s.blueprintAt)
  const [doneAt, setDoneAt] = useState(0)
  const drawing = at > 0 && at !== doneAt
  useEffect(() => {
    if (!drawing) return
    const left = Math.max(0, at + 340 - Date.now())
    const t = setTimeout(() => setDoneAt(at), left)
    return () => clearTimeout(t)
  }, [at, drawing])
  return drawing
}

function WidgetCard({ w, className }: { w: PlanWidget; className: string }) {
  const drawing = useDrawing()
  const mode = useStore((s) => s.plan.mode)
  const pinned = useStore((s) => s.prefs.pinned.includes(w.id))
  const pin = useStore((s) => s.pin)
  const hide = useStore((s) => s.hide)
  const meta = REGISTRY[w.id]
  const danger = w.id === 'crisis_alert'
  const canHide = !(meta.safetyFlag && mode === 'crisis')
  return (
    <motion.section
      layoutId={w.id}
      layout
      id={`widget-${w.id}`}
      aria-label={meta.title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`group relative col-span-12 min-w-0 rounded-xl border bg-surface p-4 sm:p-5 ${drawing ? 'border-dashed border-line-strong' : danger ? 'border-danger/50' : 'border-line'} ${className}`}
    >
      <header className="mb-3 flex items-center justify-between gap-2">
        <h3 className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-muted">
          <span className={danger ? 'text-danger-text' : ''}>{ICONS[w.id]}</span>
          <span className="truncate">{meta.title}</span>
        </h3>
        <div
          className={`-mr-1.5 flex shrink-0 items-center transition-opacity ${
            pinned ? 'opacity-100' : 'sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100'
          }`}
        >
          <Button
            size="sm"
            variant="ghost"
            className="!h-7 !px-1.5 text-muted"
            aria-label={pinned ? `Unpin ${meta.title}` : `Pin ${meta.title}`}
            aria-pressed={pinned}
            title={pinned ? 'Unpin' : 'Pin: keep it in other layouts'}
            onClick={() => pin(w.id)}
          >
            {pinned ? <PinOff size={15} aria-hidden="true" /> : <Pin size={15} aria-hidden="true" />}
          </Button>
          {canHide && (
            <Button size="sm" variant="ghost" className="!h-7 !px-1.5 text-muted" aria-label={`Hide ${meta.title} from this view`} title="Hide from this view" onClick={() => hide(w.id)}>
              <EyeOff size={15} aria-hidden="true" />
            </Button>
          )}
        </div>
      </header>
      <motion.div className="@container" animate={{ opacity: drawing ? 0 : 1 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
        <WidgetBody id={w.id} size={w.size} />
      </motion.div>
      <AnimatePresence>
        {drawing && (
          <motion.div
            className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl"
            initial={{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            aria-hidden="true"
          >
            <span className="rounded-md border border-dashed border-line-strong bg-surface px-2 py-1 font-mono text-xs text-muted">
              {w.id} · {w.size} · p {w.priority.toFixed(2)}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

export function Dashboard() {
  const plan = useStore((s) => s.plan)
  const current = useStore((s) => s.currentStep)
  const setStep = useStore((s) => s.setStep)
  const device = useStore((s) => s.device)
  const sosSent = useStore((s) => s.sosSentAt !== null)
  const [showAllCalm, setShowAllCalm] = useState(false)
  // On phones in a crisis the SOS button is pinned to the bottom of the screen instead.
  const stickySOS = plan.mode === 'crisis' && !sosSent && (device === 'phone' || plan.stepMode)

  const canCompactCalm = plan.intent === 'home' && plan.mode === 'calm' && plan.widgets.length > 10
  const secondarySteps = new Set(['people', 'status'])
  const secondaryCount = canCompactCalm ? plan.widgets.filter((w) => secondarySteps.has(w.step)).length : 0

  return (
    <LayoutGroup>
      <div className="space-y-8">
        {plan.steps.map((step, i) => {
          if (canCompactCalm && !showAllCalm && secondarySteps.has(step.id)) return null
          const items = plan.widgets.filter((w) => w.step === step.id && !(stickySOS && w.id === 'sos'))
          if (items.length === 0) return null
          const xl = justify(items, XL_BASE)
          const md = justify(items, MD_BASE)
          const numbered = plan.guided && step.id !== 'pinned'
          const isCurrent = plan.guided && i === current
          const collapsed = plan.stepMode && i !== current && step.id !== 'pinned'
          return (
            <section key={`${plan.intent}-${step.id}`} id={`step-${step.id}`} aria-labelledby={`h-${step.id}`} className="scroll-mt-40">
              <div className="mb-3 flex items-center gap-3">
                <h2 id={`h-${step.id}`} className={`font-semibold ${plan.mode === 'crisis' ? 'text-lg' : 'text-base'} ${isCurrent || !plan.guided ? '' : 'text-muted'}`}>
                  {numbered ? `${i + 1}. ${step.label}` : step.label}
                </h2>
                {isCurrent && <Badge tone={plan.mode === 'crisis' ? 'danger' : 'primary'}>Now</Badge>}
                {collapsed && (
                  <Button size="sm" variant="ghost" onClick={() => setStep(i)}>
                    Show
                  </Button>
                )}
              </div>
              {!collapsed && (
                <>
                  <div className="grid grid-cols-12 gap-4">
                    <AnimatePresence mode="popLayout">
                      {items.map((w, k) => (
                        <WidgetCard key={w.id} w={w} className={`${MD[md[k]]} ${XL[xl[k]]}`} />
                      ))}
                    </AnimatePresence>
                  </div>
                  {plan.stepMode && isCurrent && i < plan.steps.length - 1 && (
                    <Button variant="primary" size="xl" className="mt-4" onClick={() => setStep(i + 1)}>
                      Next: {plan.steps[i + 1].label}
                    </Button>
                  )}
                </>
              )}
            </section>
          )
        })}

        {canCompactCalm && secondaryCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div className="text-sm">
              <p className="font-medium text-ink">
                {showAllCalm
                  ? `Showing all ${plan.widgets.length} calm-mode widgets`
                  : `Focused on your top ${plan.widgets.length - secondaryCount} daily preparedness widgets`}
              </p>
              <p className="text-xs text-muted">
                {showAllCalm
                  ? 'People, contacts, supplies, utility status, and past alerts are expanded below.'
                  : `${secondaryCount} additional widgets (Family, Contacts, Helplines, Medicines, Kit, Utilities & Past Alerts) are tucked away to keep this screen calm.`}
              </p>
            </div>
            <Button size="md" variant="secondary" aria-expanded={showAllCalm} onClick={() => setShowAllCalm((v) => !v)}>
              {showAllCalm ? 'Show fewer widgets' : `Show all ${plan.widgets.length} widgets (+${secondaryCount} more)`}
            </Button>
          </div>
        )}
      </div>
    </LayoutGroup>
  )
}

