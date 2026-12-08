import { CYCLONE } from '../data/seed'
import { INTENT_LABEL } from './intent'
import { ALL_WIDGETS, REGISTRY } from './registry'
import type { IntentId, LayoutPlan, Mode, PlanContext, PlanSource, PlanWidget, Size, Step, Urgency, WidgetId } from './types'

interface Template {
  steps: Step[]
  widgets: PlanWidget[]
  urgency: Urgency
  mode: Mode
  guided: boolean
  headline: string
  sub: string
  reason: string
}

const w = (id: WidgetId, step: string, priority: number, size: Size): PlanWidget => ({ id, step, priority, size })

const SAFETY: WidgetId[] = ALL_WIDGETS.filter((id) => REGISTRY[id].safetyFlag)

function template(intent: IntentId, c: PlanContext): Template {
  const crisis = c.alertActive
  const wheelchair = c.needs.wheelchair
  switch (intent) {
    case 'home': {
      const s = c.readyScore
      return {
        mode: 'calm',
        urgency: 'low',
        guided: false,
        headline: s >= 80 ? "You're prepared" : s >= 60 ? "You're mostly prepared" : "Let's get you ready",
        sub: `Ready score ${s} out of 100. Heavy rain is likely tomorrow.`,
        reason: 'No active alert, so everything is shown, grouped by what you usually check first.',
        steps: [
          { id: 'today', label: 'Today' },
          { id: 'plan', label: 'Your plan' },
          { id: 'people', label: 'People' },
          { id: 'status', label: 'Supplies and status' },
        ],
        widgets: [
          w('ready_score', 'today', 0.95, 'lg'),
          w('alerts', 'today', 0.9, 'sm'),
          w('weather', 'today', 0.7, 'sm'),
          w('shelters', 'plan', 0.8, 'lg'),
          w('route_map', 'plan', 0.75, 'lg'),
          w('checklist', 'plan', 0.78, 'md'),
          w('transport', 'plan', wheelchair ? 0.84 : 0.4, 'md'),
          w('my_location', 'plan', 0.55, 'md'),
          w('family', 'people', 0.76, 'lg'),
          w('contacts', 'people', 0.6, 'sm'),
          w('helplines', 'people', 0.58, 'sm'),
          w('neighbours', 'people', 0.5, 'md'),
          w('sos', 'people', 0.65, 'md'),
          w('medicines', 'status', 0.62, 'sm'),
          w('kit', 'status', 0.5, 'sm'),
          w('power_water', 'status', 0.45, 'sm'),
          w('device_status', 'status', 0.35, 'sm'),
          w('local_updates', 'status', 0.42, 'lg'),
          w('past_alerts', 'status', 0.3, 'lg'),
        ],
      }
    }
    case 'cyclone_evacuation':
      return {
        mode: 'crisis',
        urgency: 'critical',
        guided: true,
        headline: 'Leave now',
        sub: `${CYCLONE.name} reaches the coast in about 40 minutes. Go to ${c.recommendedShelter}, ${c.recommendedDistance} m away.`,
        reason: `A ${CYCLONE.severity.toLowerCase()} alert was issued for your area, so only what you need to leave safely is shown, in the order you need it.`,
        steps: [
          { id: 'what', label: "What's happening" },
          { id: 'now', label: 'Do this now' },
          { id: 'go', label: 'Go here' },
          { id: 'help', label: 'Get help' },
        ],
        widgets: [
          w('crisis_alert', 'what', 0.99, 'full'),
          w('do_this_now', 'now', 0.97, 'xl'),
          w('sos', 'now', 0.98, 'md'),
          w('shelters', 'go', 0.9, 'lg'),
          w('route_map', 'go', 0.92, 'lg'),
          w('transport', 'go', wheelchair ? 0.88 : 0.3, 'md'),
          w('family', 'help', 0.8, 'lg'),
          w('contacts', 'help', 0.6, 'lg'),
        ],
      }
    case 'emergency_help':
      return {
        mode: 'crisis',
        urgency: 'critical',
        guided: true,
        headline: c.sosSent ? 'Help is on the way' : 'Get help now',
        sub: c.sosSent
          ? 'Your SOS was sent with your location. Stay where rescuers can see you.'
          : 'Send an SOS first. Your location goes with it.',
        reason: 'You said water is coming in, so getting help comes first and everything else is hidden.',
        steps: [
          { id: 'help', label: 'Get help' },
          { id: 'now', label: 'Stay safe now' },
          { id: 'people', label: 'Tell your people' },
          { id: 'go', label: 'If you must move' },
        ],
        widgets: [
          w('sos', 'help', 0.99, 'lg'),
          w('do_this_now', 'now', 0.97, 'lg'),
          w('family', 'people', 0.82, 'lg'),
          w('neighbours', 'people', 0.78, 'lg'),
          w('route_map', 'go', 0.6, 'full'),
        ],
      }
    case 'find_shelter':
      return {
        mode: crisis ? 'crisis' : 'calm',
        urgency: crisis ? 'high' : 'elevated',
        guided: true,
        headline: 'Shelters you can reach',
        sub: `${c.matchingShelters} open shelters match your needs. Nearest suitable: ${c.recommendedShelter}, ${c.recommendedDistance} m.`,
        reason: 'You asked about shelters, so shelters and the route come first and everything else is hidden.',
        steps: [
          { id: 'pick', label: 'Pick a shelter' },
          { id: 'route', label: 'See the route' },
          { id: 'go', label: 'Get there' },
        ],
        widgets: [
          w('shelters', 'pick', 0.95, 'xl'),
          w('my_location', 'pick', 0.5, 'md'),
          w('route_map', 'route', 0.9, 'xl'),
          w('weather', 'route', 0.55, 'md'),
          w('transport', 'go', wheelchair ? 0.85 : 0.6, 'lg'),
          w('contacts', 'go', 0.45, 'lg'),
        ],
      }
    case 'family_check':
      return {
        mode: crisis ? 'crisis' : 'calm',
        urgency: crisis ? 'high' : 'elevated',
        guided: true,
        headline: `${c.familySafe} of ${c.familyTotal} family members are safe`,
        sub: 'Arjun has not replied. Meena Paati needs help to move.',
        reason: "You asked about your family, so everyone's status comes first, then ways to reach them.",
        steps: [
          { id: 'status', label: "Who's safe" },
          { id: 'reach', label: 'Reach them' },
          { id: 'meet', label: 'Where to meet' },
        ],
        widgets: [
          w('family', 'status', 0.96, 'xl'),
          w('contacts', 'status', 0.7, 'md'),
          w('neighbours', 'reach', 0.75, 'lg'),
          w('transport', 'reach', 0.6, 'lg'),
          w('route_map', 'meet', 0.65, 'full'),
        ],
      }
    case 'medical_card':
      return {
        mode: crisis ? 'crisis' : 'calm',
        urgency: crisis ? 'high' : 'low',
        guided: false,
        headline: 'Medical card & needs',
        sub: 'Blood group, allergies, medicines, and accessibility preferences that shape every Kavach screen.',
        reason: 'Your medical card and saved needs stay in one dedicated place so responders and your screen have what they need.',
        steps: [
          { id: 'card', label: 'Medical & needs' },
          { id: 'support', label: 'Medicines & contacts' },
        ],
        widgets: [
          w('medical_card', 'card', 0.98, 'lg'),
          w('medicines', 'card', 0.85, 'md'),
          w('contacts', 'support', 0.72, 'md'),
          w('helplines', 'support', 0.65, 'sm'),
        ],
      }
    case 'prepare':
      return {
        mode: crisis ? 'crisis' : 'calm',
        urgency: 'low',
        guided: true,
        headline: `${c.checklistDone} of ${c.checklistTotal} done`,
        sub: 'Finish the checklist and your Ready score goes up.',
        reason: 'You asked to prepare, so the checklist comes first, then supplies, then your plan.',
        steps: [
          { id: 'check', label: 'Checklist' },
          { id: 'stock', label: 'Supplies' },
          { id: 'plan', label: 'Know your plan' },
        ],
        widgets: [
          w('checklist', 'check', 0.96, 'xl'),
          w('ready_score', 'check', 0.85, 'md'),
          w('medicines', 'stock', 0.8, 'lg'),
          w('kit', 'stock', 0.75, 'lg'),
          w('shelters', 'plan', 0.6, 'lg'),
          w('contacts', 'plan', 0.55, 'lg'),
        ],
      }
  }
}

function capFor(c: PlanContext, mode: Mode): number {
  const crisis = mode === 'crisis'
  let cap: number
  if (c.device === 'phone') cap = crisis ? 3 : 6
  else if (c.device === 'tablet') cap = crisis ? 4 : 12
  else cap = crisis ? (c.width < 1180 ? 5 : 6) : 20
  if (c.needs.lowVision || c.needs.blind) cap = Math.min(cap, crisis ? 3 : 6)
  if (c.needs.elderly) cap = Math.min(cap, crisis ? 3 : 8)
  return cap
}

export function buildPlan(
  intent: IntentId,
  c: PlanContext,
  opts: { source: PlanSource; confidence?: number; query?: string },
): LayoutPlan {
  // During an active alert the overview is the alert itself.
  const effective: IntentId = c.alertActive && intent === 'home' ? 'cyclone_evacuation' : intent
  const t = template(effective, c)
  const notes: string[] = []

  let widgets = [...t.widgets]

  // 1. The person's own feedback: hidden widgets go, pinned widgets come along.
  const hidden = c.prefs.hidden[effective] ?? []
  if (hidden.length) {
    widgets = widgets.filter((x) => SAFETY.includes(x.id) || !hidden.includes(x.id))
    notes.push(`${hidden.length} widget${hidden.length > 1 ? 's' : ''} you hid stay hidden.`)
  }
  const pinned = c.prefs.pinned.filter((id) => !widgets.some((x) => x.id === id))
  if (pinned.length && t.urgency !== 'critical') {
    pinned.forEach((id) => widgets.push(w(id, 'pinned', 0.86, REGISTRY[id].defaultSize)))
    notes.push('Your pinned widgets are added at the end.')
  }

  // 2. Composable accessibility needs.
  const { wheelchair, deaf, lowVision, blind, elderly } = c.needs
  if (wheelchair && widgets.some((x) => x.id === 'shelters' || x.id === 'route_map')) {
    notes.push('Only step-free shelters and routes are shown because you use a wheelchair.')
  }
  if (deaf) notes.push('Call buttons are replaced with text, and alerts are visual.')
  if (lowVision) notes.push('Text is larger and fewer things are on screen for low vision.')
  if (blind) notes.push('Audio-first narration is on and layout is simplified to a single linear column for screen readers.')
  if (elderly) notes.push('Instructions use simple words, one step at a time.')

  // 3. Was the last layout for this intent helpful?
  const lastRating = [...c.prefs.ratings].reverse().find((r) => r.intent === effective)
  let cap = capFor(c, t.mode)
  if (lastRating && !lastRating.helpful && t.mode === 'calm') {
    cap = Math.max(4, Math.min(cap, widgets.length) - 3)
    notes.push("Showing less, because you said the last layout wasn't helpful.")
  }

  // 4. Device and screen space.
  const total = widgets.length
  if (total > cap) {
    const keep = new Set(
      [...widgets]
        .sort((a, b) => b.priority - a.priority)
        .slice(0, cap)
        .map((x) => x.id),
    )
    SAFETY.forEach((id) => widgets.some((x) => x.id === id) && keep.add(id))
    widgets = widgets.filter((x) => keep.has(x.id))
    if (!lowVision && !blind && !elderly) {
      if (c.device === 'phone') notes.push(`Showing ${widgets.length} of ${total} because you're on a phone.`)
      else if (c.device === 'tablet') notes.push(`Showing ${widgets.length} of ${total} because you're on a tablet.`)
      else if (t.mode === 'crisis' && c.width < 1180) notes.push(`Showing ${widgets.length} of ${total} because the window is narrow.`)
      else if (t.mode === 'crisis') notes.push(`Showing the ${widgets.length} most important of ${total}.`)
    }
  }

  // 5. Big, simple layouts for low vision, blind, and elderly users.
  if (lowVision || blind) widgets = widgets.map((x) => ({ ...x, size: 'full' as Size }))
  if (elderly) widgets = widgets.map((x) => ({ ...x, size: x.size === 'sm' || x.size === 'md' ? 'lg' : x.size }))

  const steps = [...t.steps]
  if (widgets.some((x) => x.step === 'pinned')) steps.push({ id: 'pinned', label: 'Pinned by you' })
  const usedSteps = steps.filter((s) => widgets.some((x) => x.step === s.id))

  const shown = new Set(widgets.map((x) => x.id))
  return {
    intent: effective,
    label: INTENT_LABEL[effective],
    confidence: opts.confidence ?? 1,
    urgency: t.urgency,
    mode: t.mode,
    density: t.mode === 'crisis' ? 'minimal' : widgets.length > 10 ? 'full' : 'focused',
    steps: usedSteps,
    widgets,
    hidden: ALL_WIDGETS.filter((id) => !shown.has(id)),
    headline: t.headline,
    sub: t.sub,
    reason: [t.reason, ...notes].join(' '),
    source: opts.source,
    query: opts.query,
    guided: t.guided,
    stepMode: t.mode === 'crisis' && (elderly || lowVision || blind),
    device: c.device,
    createdAt: Date.now(),
  }
}

export function widgetTitle(id: WidgetId): string {
  return REGISTRY[id].title
}
