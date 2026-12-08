import { toast } from 'sonner'
import { create } from 'zustand'
import {
  CHECKLIST,
  CHECKLIST_DEFAULT,
  CYCLONE,
  DEFAULT_DEMO_LOCATION,
  DO_THIS_NOW,
  FAMILY,
  matchingSheltersForLocation,
  recommendedShelterForLocation,
  SHELTERS,
  sheltersForLocation,
} from './data/seed'
import { aiEnabled, refineWithAI } from './engine/aiPlanner'
import { detectIntent, INTENT_LABEL } from './engine/intent'
import { buildPlan } from './engine/planner'
import type {
  AccessibilityNeeds,
  ConnectionStatus,
  ContrastMode,
  DeviceClass,
  FamilyContact,
  IntentId,
  InteractionEvent,
  LayoutPlan,
  Need,
  PlanContext,
  PlanSource,
  Prefs,
  ProfileId,
  ServerAlert,
  SosRecord,
  UserLocation,
  WidgetId,
} from './engine/types'
import { cancelSosRemote, checkinShelterRemote, fetchState, flushSosQueue, hasBackend, submitSos } from './lib/api'
import type { RemoteShelter } from './lib/api'
import { prefersReducedMotion, setSpeechMuted, siren, speak, stopSpeaking, unlockSenses, vibrate } from './lib/senses'

export type EntryStage = 'landing' | 'questionnaire' | 'app'

function pushNavHistory(entryStage: EntryStage, stepIndex: number) {
  if (typeof window === 'undefined') return
  try {
    const cur = window.history.state as { entryStage?: EntryStage; stepIndex?: number } | null
    if (cur?.entryStage === entryStage && cur?.stepIndex === stepIndex) return
    window.history.pushState({ entryStage, stepIndex }, '')
  } catch {
    /* ignore */
  }
}

export interface HistoryItem {
  at: number
  intent: IntentId
  label: string
  source: PlanSource
  query?: string
  widgets: number
}

interface AlertState {
  active: boolean
  issuedAt: number
  landfallAt: number
}

interface Store {
  entryStage: EntryStage
  questionnaireStep: number
  hasOnboarded: boolean
  voiceMuted: boolean
  plan: LayoutPlan
  profile: ProfileId
  contrast: ContrastMode
  blueprintEnabled: boolean
  demoBarOpen: boolean
  prefs: Prefs
  checklist: Record<string, boolean>
  alert: AlertState
  serverAlertId: string | null
  width: number
  device: DeviceClass
  history: HistoryItem[]
  blueprintAt: number
  inspectorOpen: boolean
  currentStep: number
  doneItems: number[]
  sosSentAt: number | null
  sosRecord: SosRecord | null
  selectedShelter: string
  liveShelters: Record<string, { occupied: number; open: boolean; note?: string }>
  walkedM: number
  walking: boolean
  interactions: InteractionEvent[]
  inferred: { intent: IntentId; title: string; body: string; action: string } | null
  inferredCooldown: number
  deafOverlay: boolean
  aiStatus: 'off' | 'idle' | 'thinking'
  checkedAt: number
  announcement: string
  connectionStatus: ConnectionStatus
  serverOffset: number
  familyContacts: FamilyContact[]
  userLocation: UserLocation
  locationStatus: 'idle' | 'detecting' | 'ready' | 'denied' | 'unavailable'
  locationError: string | null

  runQuery: (q: string) => void
  navigate: (intent: IntentId, source?: PlanSource) => void
  replan: (source: PlanSource) => void
  fireAlert: () => void
  endAlert: () => void
  setProfile: (p: ProfileId) => void
  setContrast: (c: ContrastMode) => void
  setBlueprintEnabled: (on: boolean) => void
  toggleDemoBar: () => void
  setWidth: (w: number) => void
  toggleCheck: (id: string) => void
  pin: (id: WidgetId) => void
  hide: (id: WidgetId) => void
  rate: (helpful: boolean) => void
  toggleNeed: (n: Need) => void
  record: (key: string, detail?: string) => void
  acceptInferred: () => void
  dismissInferred: () => void
  sendSOS: () => void
  cancelSOS: () => void
  checkinShelter: (id: string) => void
  nextStep: () => void
  setStep: (i: number) => void
  markDone: (i: number) => void
  selectShelter: (id: string) => void
  startWalking: () => void
  tickWalk: (m: number) => void
  replayBlueprint: () => void
  setInspector: (open: boolean) => void
  closeDeafOverlay: () => void
  setConnectionStatus: (status: ConnectionStatus) => void
  syncFromServer: () => Promise<void>
  applyServerEvent: (event: string, data: unknown) => void
  setEntryStage: (stage: EntryStage, stepIndex?: number) => void
  setQuestionnaireStep: (step: number) => void
  syncFromHistory: (stage: EntryStage, stepIndex: number) => void
  setVoiceMuted: (muted: boolean) => void
  toggleVoiceMuted: () => void
  completeOnboarding: (needs: Need[], armSenses: boolean) => void
  skipToApp: () => void
  resetToLanding: () => void
  addFamilyContact: (contact: Omit<FamilyContact, 'id'>) => void
  removeFamilyContact: (id: string) => void
  detectLocation: () => Promise<void>
  resetToDemoLocation: () => void
}

const STORAGE_KEY = 'kavach:v1'

interface Saved {
  hasOnboarded: boolean
  voiceMuted: boolean
  profile: ProfileId
  contrast: ContrastMode
  blueprintEnabled: boolean
  prefs: Prefs
  checklist: Record<string, boolean>
  familyContacts: FamilyContact[]
  userLocation: UserLocation
}

function load(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Partial<Saved>) : {}
  } catch {
    return {}
  }
}

function save(s: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {
    /* storage may be unavailable; the app still works */
  }
}

export function deviceFor(width: number): DeviceClass {
  if (width < 640) return 'phone'
  if (width < 1024) return 'tablet'
  return 'desktop'
}

export function readyScoreOf(checklist: Record<string, boolean>) {
  const done = CHECKLIST.filter((c) => checklist[c.id]).length
  const kit = Math.round((done / CHECKLIST.length) * 100)
  const medicines = checklist.c4 ? 90 : 40
  const contacts = checklist.c10 ? 95 : 70
  const route = 90
  const score = Math.round(kit * 0.4 + medicines * 0.2 + contacts * 0.2 + route * 0.2)
  return { score, kit, medicines, contacts, route, done, total: CHECKLIST.length }
}

export function needsOf(profile: ProfileId, prefs: Prefs): Need[] {
  const set = new Set<Need>(prefs.needs)
  if (profile === 'motor') set.add('wheelchair')
  if (profile === 'deaf') set.add('deaf')
  if (profile === 'lowvision') set.add('lowvision')
  if (profile === 'blind') set.add('blind')
  if (profile === 'elderly') set.add('elderly')
  return [...set]
}

export function accessibilityNeedsOf(profile: ProfileId, prefs: Prefs): AccessibilityNeeds {
  const list = needsOf(profile, prefs)
  return {
    deaf: list.includes('deaf'),
    lowVision: list.includes('lowvision'),
    blind: list.includes('blind'),
    wheelchair: list.includes('wheelchair'),
    elderly: list.includes('elderly'),
  }
}

function contextOf(
  s: Pick<Store, 'device' | 'width' | 'profile' | 'prefs' | 'alert' | 'checklist' | 'sosSentAt' | 'liveShelters' | 'userLocation'>,
): PlanContext {
  const r = readyScoreOf(s.checklist)
  const needList = needsOf(s.profile, s.prefs)
  const needs = accessibilityNeedsOf(s.profile, s.prefs)
  const rec = recommendedShelterForLocation(needList, s.userLocation, s.liveShelters)
  return {
    device: s.device,
    width: s.width,
    profile: s.profile,
    needs,
    prefs: { ...s.prefs, needs: needList },
    alertActive: s.alert.active,
    readyScore: r.score,
    checklistDone: r.done,
    checklistTotal: r.total,
    familySafe: FAMILY.filter((f) => f.status === 'safe').length,
    familyTotal: FAMILY.length,
    sosSent: s.sosSentAt !== null,
    matchingShelters: matchingSheltersForLocation(needList, s.userLocation, s.liveShelters).length,
    recommendedShelter: rec.short,
    recommendedDistance: rec.distanceM,
  }
}

const saved = load()
const initialWidth = typeof window === 'undefined' ? 1440 : window.innerWidth
const skipParam = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('skip') === '1'
const initialHasOnboarded = Boolean(saved.hasOnboarded)
const initialVoiceMuted = Boolean(saved.voiceMuted)
setSpeechMuted(initialVoiceMuted)
const initialEntryStage: EntryStage = skipParam || initialHasOnboarded ? 'app' : 'landing'
const initialPrefs: Prefs = { pinned: [], hidden: {}, ratings: [], needs: [], ...saved.prefs }
const initialProfile: ProfileId = saved.profile ?? 'default'
const initialContrast: ContrastMode = saved.contrast ?? 'auto'
const initialBlueprintEnabled = saved.blueprintEnabled ?? false
const initialChecklist = { ...CHECKLIST_DEFAULT, ...saved.checklist }
const initialFamilyContacts: FamilyContact[] = Array.isArray(saved.familyContacts) ? saved.familyContacts : []
const initialUserLocation: UserLocation =
  saved.userLocation && typeof saved.userLocation.lat === 'number' && typeof saved.userLocation.lng === 'number'
    ? saved.userLocation
    : DEFAULT_DEMO_LOCATION
const initialAlert: AlertState = { active: false, issuedAt: 0, landfallAt: 0 }

const initialPlan = buildPlan(
  'home',
  contextOf({
    device: deviceFor(initialWidth),
    width: initialWidth,
    profile: initialProfile,
    prefs: initialPrefs,
    alert: initialAlert,
    checklist: initialChecklist,
    sosSentAt: null,
    liveShelters: {},
    userLocation: initialUserLocation,
  }),
  { source: 'nav' },
)

export const useStore = create<Store>((set, get) => {
  const persist = () => {
    const s = get()
    save({
      hasOnboarded: s.hasOnboarded,
      voiceMuted: s.voiceMuted,
      profile: s.profile,
      contrast: s.contrast,
      blueprintEnabled: s.blueprintEnabled,
      prefs: s.prefs,
      checklist: s.checklist,
      familyContacts: s.familyContacts,
      userLocation: s.userLocation,
    })
  }

  const apply = (plan: LayoutPlan, opts: { blueprint?: boolean; keepStep?: boolean } = {}) => {
    const s = get()
    const blueprint = opts.blueprint && s.blueprintEnabled && plan.urgency !== 'critical' && !prefersReducedMotion()
    const sameIntent = s.plan.intent === plan.intent
    set({
      plan,
      currentStep: opts.keepStep && sameIntent ? Math.min(s.currentStep, Math.max(plan.steps.length - 1, 0)) : 0,
      doneItems: opts.keepStep && sameIntent ? s.doneItems : [],
      blueprintAt: blueprint ? Date.now() : s.blueprintAt,
      announcement: `${plan.label}: ${plan.headline}. ${plan.sub}`,
      history: [
        { at: Date.now(), intent: plan.intent, label: plan.label, source: plan.source, query: plan.query, widgets: plan.widgets.length },
        ...s.history,
      ].slice(0, 40),
    })
    if (typeof window !== 'undefined' && !opts.keepStep) window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }

  const build = (intent: IntentId, source: PlanSource, extra: { confidence?: number; query?: string } = {}) =>
    buildPlan(intent, contextOf(get()), { source, ...extra })

  const announceCrisis = () => {
    const s = get()
    const needs = accessibilityNeedsOf(s.profile, s.prefs)
    const steps = DO_THIS_NOW.cyclone_evacuation.map((x, i) => `${i + 1}. ${needs.elderly ? x.simple : x.text}.`).join(' ')
    if (needs.deaf) {
      set({ deafOverlay: true })
      vibrate([500, 250, 500, 250, 500])
    } else if (needs.blind || needs.lowVision || needs.elderly) {
      speak(`Cyclone warning. ${s.plan.headline}. ${s.plan.sub} ${steps}`)
    } else {
      siren()
    }
  }

  return {
    entryStage: initialEntryStage,
    questionnaireStep: 0,
    hasOnboarded: initialHasOnboarded,
    voiceMuted: initialVoiceMuted,
    plan: initialPlan,
    profile: initialProfile,
    contrast: initialContrast,
    blueprintEnabled: initialBlueprintEnabled,
    demoBarOpen: false,
    prefs: initialPrefs,
    checklist: initialChecklist,
    alert: initialAlert,
    serverAlertId: null,
    width: initialWidth,
    device: deviceFor(initialWidth),
    history: [{ at: Date.now(), intent: 'home', label: 'Overview', source: 'nav', widgets: initialPlan.widgets.length }],
    blueprintAt: 0,
    inspectorOpen: false,
    currentStep: 0,
    doneItems: [],
    sosSentAt: null,
    sosRecord: null,
    selectedShelter: recommendedShelterForLocation(needsOf(initialProfile, initialPrefs), initialUserLocation).id,
    liveShelters: {},
    walkedM: 0,
    walking: false,
    interactions: [],
    inferred: null,
    inferredCooldown: 0,
    deafOverlay: false,
    aiStatus: aiEnabled ? 'idle' : 'off',
    checkedAt: Date.now(),
    announcement: '',
    connectionStatus: hasBackend ? 'connecting' : 'local',
    serverOffset: 0,
    familyContacts: initialFamilyContacts,
    userLocation: initialUserLocation,
    locationStatus: initialUserLocation.source === 'gps' ? 'ready' : 'idle',
    locationError: null,

    runQuery: (q) => {
      const text = q.trim()
      if (!text) return
      const r = detectIntent(text)
      if (!r.understood) {
        toast("Kavach couldn't tell what you need", {
          description: 'Try "Find a shelter I can reach" or "Water is entering my house".',
        })
        return
      }
      const plan = build(r.intent, 'rules', { confidence: r.confidence, query: text })
      apply(plan, { blueprint: true })
      set({ inferred: null })
      const needs = accessibilityNeedsOf(get().profile, get().prefs)
      if (plan.urgency === 'critical' && needs.deaf) vibrate([300, 150, 300])
      if (plan.urgency === 'critical' && !needs.deaf && (needs.lowVision || needs.blind)) speak(`${plan.headline}. ${plan.sub}`)
      if (aiEnabled) {
        set({ aiStatus: 'thinking' })
        refineWithAI(plan, text, contextOf(get())).then((ai) => {
          set({ aiStatus: 'idle' })
          if (ai && get().plan.createdAt === plan.createdAt) {
            apply(ai, { keepStep: true })
            toast('Layout refined by the AI planner')
          }
        })
      }
    },

    navigate: (intent, source = 'nav') => {
      apply(build(intent, source), { blueprint: true })
      set({ inferred: null })
    },

    replan: (source) => {
      const s = get()
      const next = build(s.plan.intent, source, { confidence: s.plan.confidence, query: s.plan.query })
      apply(next, { keepStep: true })
    },

    fireAlert: () => {
      const now = Date.now()
      set({
        entryStage: 'app',
        alert: { active: true, issuedAt: now, landfallAt: now + 40 * 60 * 1000 },
        sosSentAt: null,
        walkedM: 0,
        walking: false,
        inferred: null,
        checkedAt: now,
      })
      apply(build('cyclone_evacuation', 'alert'), { blueprint: false })
      announceCrisis()
    },

    endAlert: () => {
      set({ alert: { active: false, issuedAt: 0, landfallAt: 0 }, sosSentAt: null, walkedM: 0, walking: false, deafOverlay: false })
      apply(build('home', 'nav'), { blueprint: true })
      toast('Alert ended (demo)')
    },

    setProfile: (p) => {
      const s = get()
      const syncedNeeds: Need[] =
        p === 'deaf'
          ? ['deaf']
          : p === 'lowvision'
            ? ['lowvision']
            : p === 'blind'
              ? ['blind']
              : p === 'motor'
                ? ['wheelchair']
                : p === 'elderly'
                  ? ['elderly']
                  : []
      const prefs = { ...s.prefs, needs: syncedNeeds }
      const contrast: ContrastMode = p === 'lowvision' ? 'daylight' : 'auto'
      set({
        profile: p,
        prefs,
        contrast,
        selectedShelter: recommendedShelterForLocation(syncedNeeds, s.userLocation, s.liveShelters).id,
      })
      persist()
      get().replan('profile')
      const cur = get()
      if (cur.alert.active && cur.plan.mode === 'crisis') announceCrisis()
    },

    setContrast: (contrast) => {
      set({ contrast })
      persist()
    },

    setBlueprintEnabled: (blueprintEnabled) => {
      set({ blueprintEnabled })
      persist()
    },

    toggleDemoBar: () => set({ demoBarOpen: !get().demoBarOpen }),

    setWidth: (w) => {
      const s = get()
      const device = deviceFor(w)
      const crossed = (s.width < 1180) !== (w < 1180)
      set({ width: w, device })
      if (device !== s.device || crossed) get().replan('device')
    },

    toggleCheck: (id) => {
      set({ checklist: { ...get().checklist, [id]: !get().checklist[id] } })
      persist()
      const s = get()
      if (s.plan.intent === 'home' || s.plan.intent === 'prepare') {
        const next = build(s.plan.intent, s.plan.source, { confidence: s.plan.confidence, query: s.plan.query })
        set({ plan: { ...s.plan, headline: next.headline, sub: next.sub } })
      }
    },

    pin: (id) => {
      const s = get()
      const pinned = s.prefs.pinned.includes(id) ? s.prefs.pinned.filter((x) => x !== id) : [...s.prefs.pinned, id]
      set({ prefs: { ...s.prefs, pinned } })
      persist()
      toast(pinned.includes(id) ? 'Pinned. It will follow you to other layouts.' : 'Unpinned')
    },

    hide: (id) => {
      const s = get()
      const list = s.prefs.hidden[s.plan.intent] ?? []
      const hidden = { ...s.prefs.hidden, [s.plan.intent]: [...new Set([...list, id])] }
      set({ prefs: { ...s.prefs, hidden } })
      persist()
      get().replan('feedback')
      toast(`Hidden from ${INTENT_LABEL[s.plan.intent]}`, {
        action: {
          label: 'Undo',
          onClick: () => {
            const cur = get()
            const h = { ...cur.prefs.hidden, [s.plan.intent]: (cur.prefs.hidden[s.plan.intent] ?? []).filter((x) => x !== id) }
            set({ prefs: { ...cur.prefs, hidden: h } })
            persist()
            get().replan('feedback')
          },
        },
      })
    },

    rate: (helpful) => {
      const s = get()
      set({ prefs: { ...s.prefs, ratings: [...s.prefs.ratings, { intent: s.plan.intent, helpful, at: Date.now() }].slice(-30) } })
      persist()
      if (helpful) toast('Thanks. Kavach will keep this layout for next time.')
      else {
        get().replan('feedback')
        toast('Got it. Showing less for this from now on.')
      }
    },

    toggleNeed: (n) => {
      const s = get()
      const current = needsOf(s.profile, s.prefs)
      const needs = current.includes(n) ? current.filter((x) => x !== n) : [...current, n]
      const nextProfile: ProfileId =
        needs.length === 0
          ? 'default'
          : needs.length > 1
            ? 'custom'
            : needs[0] === 'wheelchair'
              ? 'motor'
              : needs[0]
      const contrast: ContrastMode = needs.includes('lowvision') ? 'daylight' : 'auto'
      set({
        profile: nextProfile,
        contrast,
        prefs: { ...s.prefs, needs },
        selectedShelter: recommendedShelterForLocation(needs, s.userLocation, s.liveShelters).id,
      })
      persist()
      get().replan('feedback')
    },

    record: (key, detail) => {
      const now = Date.now()
      const s = get()
      const last = s.interactions[s.interactions.length - 1]
      if (last && now - last.at < 200) return
      const interactions = [...s.interactions.filter((x) => now - x.at < 60_000), { key, at: now, detail }]
      set({ interactions })
      if (s.inferred || now < s.inferredCooldown || s.plan.mode === 'crisis') return
      const count = (keys: string[]) => interactions.filter((x) => keys.includes(x.key)).length
      if (s.plan.intent !== 'find_shelter' && count(['shelters', 'route']) >= 2) {
        set({
          inferred: {
            intent: 'find_shelter',
            title: 'Planning to evacuate?',
            body: 'You opened shelters and routes twice in the last minute.',
            action: 'Switch to evacuation view',
          },
        })
      } else if (s.plan.intent !== 'family_check' && count(['family']) >= 2) {
        set({
          inferred: {
            intent: 'family_check',
            title: 'Checking on your family?',
            body: "You looked at your family twice in the last minute. Kavach can put everyone's status first.",
            action: 'Show family first',
          },
        })
      }
    },

    acceptInferred: () => {
      const inf = get().inferred
      if (!inf) return
      set({ inferred: null, interactions: [] })
      apply(build(inf.intent, 'inferred', { confidence: 0.81 }), { blueprint: true })
    },

    dismissInferred: () => set({ inferred: null, interactions: [], inferredCooldown: Date.now() + 120_000 }),

    sendSOS: () => {
      const now = Date.now()
      const s = get()
      const needs = accessibilityNeedsOf(s.profile, s.prefs)
      const idempotencyKey = `sos-${now}-${Math.random().toString(36).slice(2, 8)}`
      const loc = s.userLocation
      const contactsSummary =
        s.familyContacts.length > 0
          ? ` Family notified (${s.familyContacts.length}): ${s.familyContacts.map((c) => `${c.name} (${c.relation}: ${c.phone})`).join(', ')}`
          : ''
      const sosMessage = `Location: ${loc.label} (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}).${contactsSummary}`.slice(0, 390)
      const familyNote =
        s.familyContacts.length > 0 ? ` and ${s.familyContacts.length} family contact${s.familyContacts.length === 1 ? '' : 's'}` : ''
      set({
        sosSentAt: now,
        sosRecord: hasBackend
          ? {
              id: 'pending',
              clientId: '',
              idempotencyKey,
              status: 'queued',
              needs,
              shelterId: s.selectedShelter,
              message: sosMessage,
              createdAt: now,
              updatedAt: now,
            }
          : null,
        announcement: `SOS sent with your location (${loc.label}) to ward volunteer Priya, the control room${familyNote}.`,
      })
      vibrate([200])
      toast.success('SOS sent with your location (simulated)', {
        description: `Sent ${loc.label} to ward volunteer Priya, control room${familyNote}.`,
      })
      if (s.plan.intent === 'emergency_help') get().replan('rules')
      if (hasBackend) {
        submitSos({ idempotencyKey, needs, shelterId: s.selectedShelter, message: sosMessage, createdAt: now }).then((rec) => {
          if (rec) set({ sosRecord: rec })
        })
      }
    },

    cancelSOS: () => {
      const rec = get().sosRecord
      set({ sosSentAt: null, sosRecord: null, announcement: 'SOS cancelled.' })
      toast('SOS cancelled')
      if (get().plan.intent === 'emergency_help') get().replan('rules')
      if (rec && rec.id !== 'pending') {
        cancelSosRemote(rec.id)
      }
    },

    checkinShelter: (id) => {
      const s = get()
      const base = SHELTERS.find((x) => x.id === id)
      const cur = s.liveShelters[id]
      if (base) {
        const occupied = Math.min(base.capacity, (cur?.occupied ?? base.occupied) + 1)
        set({
          liveShelters: {
            ...s.liveShelters,
            [id]: { occupied, open: occupied < base.capacity, note: occupied >= base.capacity ? 'Full' : cur?.note ?? base.note },
          },
        })
      }
      toast.success('Checked in at shelter (simulated)')
      if (hasBackend) {
        checkinShelterRemote(id).then((remote) => {
          if (remote) {
            set({
              liveShelters: {
                ...get().liveShelters,
                [remote.id]: { occupied: remote.occupied, open: remote.open, note: remote.note },
              },
            })
          }
        })
      }
    },

    nextStep: () => {
      const s = get()
      const last = s.plan.steps.length - 1
      if (s.currentStep >= last) {
        toast('That was the last step. Stay with your group and keep your phone charged.')
        return
      }
      get().setStep(s.currentStep + 1)
    },

    setStep: (i) => {
      set({ currentStep: i })
      const id = get().plan.steps[i]?.id
      if (!id) return
      requestAnimationFrame(() => {
        document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
      })
    },

    markDone: (i) => {
      const s = get()
      const doneItems = s.doneItems.includes(i) ? s.doneItems.filter((x) => x !== i) : [...s.doneItems, i]
      set({ doneItems })
    },

    selectShelter: (id) => {
      set({ selectedShelter: id, walkedM: 0, walking: false })
      get().record('route', id)
    },

    startWalking: () => set({ walking: true, walkedM: 0 }),

    tickWalk: (m) => {
      const s = get()
      if (!s.walking) return
      const total = recommendedShelterDistance(s.selectedShelter, s.userLocation, s.liveShelters)
      const walkedM = Math.min(total, s.walkedM + m)
      set({ walkedM, walking: walkedM < total })
      if (walkedM >= total) toast.success('You have arrived. Check in at the front desk.')
    },

    replayBlueprint: () => {
      if (prefersReducedMotion()) {
        toast('Animations are off because your device asks for reduced motion.')
        return
      }
      set({ blueprintAt: Date.now() })
    },

    setInspector: (open) => set({ inspectorOpen: open }),
    closeDeafOverlay: () => set({ deafOverlay: false }),
    setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

    syncFromServer: async () => {
      const state = await fetchState()
      if (!state) return
      const offset = state.serverNow - Date.now()
      const liveShelters: Record<string, { occupied: number; open: boolean; note?: string }> = {}
      for (const sh of state.shelters) {
        liveShelters[sh.id] = { occupied: sh.occupied, open: sh.open, note: sh.note }
      }
      const prevActive = get().alert.active
      const prevId = get().serverAlertId
      const nextId = state.activeAlert?.active ? state.activeAlert.id : null
      const alertState = state.activeAlert?.active
        ? { active: true, issuedAt: state.activeAlert.issuedAt, landfallAt: state.activeAlert.landfallAt }
        : { active: false, issuedAt: 0, landfallAt: 0 }
      set({ serverOffset: offset, liveShelters, alert: alertState, serverAlertId: nextId, checkedAt: Date.now() })
      if (alertState.active && (!prevActive || prevId !== nextId)) {
        set({ entryStage: 'app' })
        apply(build('cyclone_evacuation', 'alert'), { blueprint: false })
        announceCrisis()
      } else if (prevActive && !alertState.active) {
        set({ deafOverlay: false })
        apply(build('home', 'nav'), { blueprint: true })
      }
      const flushed = await flushSosQueue()
      if (flushed) set({ sosRecord: flushed })
    },

    applyServerEvent: (event, data) => {
      if (event === 'connected') {
        const d = data as { serverNow?: number } | null
        if (d?.serverNow) set({ serverOffset: d.serverNow - Date.now() })
        get().syncFromServer()
      } else if (event === 'alert.issued' || event === 'alert.created') {
        const d = data as { alert?: ServerAlert; serverNow?: number } | null
        if (!d?.alert) return
        const s = get()
        if (s.alert.active && s.serverAlertId === d.alert.id) return
        set({
          entryStage: 'app',
          serverOffset: d.serverNow ? d.serverNow - Date.now() : s.serverOffset,
          alert: { active: true, issuedAt: d.alert.issuedAt, landfallAt: d.alert.landfallAt },
          serverAlertId: d.alert.id,
          sosSentAt: null,
          walkedM: 0,
          walking: false,
          inferred: null,
          checkedAt: Date.now(),
        })
        apply(build('cyclone_evacuation', 'alert'), { blueprint: false })
        announceCrisis()
      } else if (event === 'alert.ended') {
        set({ alert: { active: false, issuedAt: 0, landfallAt: 0 }, serverAlertId: null, deafOverlay: false, sosSentAt: null, sosRecord: null })
        apply(build('home', 'nav'), { blueprint: true })
        toast('Alert ended by control room')
      } else if (event === 'sos.created' || event === 'sos.updated') {
        const rec = data as SosRecord | null
        if (rec) {
          set({ sosRecord: rec, sosSentAt: rec.status === 'cancelled' ? null : rec.createdAt })
        }
      } else if (event === 'shelter.updated') {
        const sh = data as RemoteShelter | null
        if (sh) {
          set({
            liveShelters: {
              ...get().liveShelters,
              [sh.id]: { occupied: sh.occupied, open: sh.open, note: sh.note },
            },
          })
        }
      } else if (event === 'state.reset' || event === 'sync.required') {
        get().syncFromServer()
      }
    },

    setEntryStage: (entryStage, stepIndex = 0) => {
      if (entryStage === 'landing') {
        set({ entryStage, questionnaireStep: stepIndex, hasOnboarded: false })
        persist()
      } else {
        set({ entryStage, questionnaireStep: stepIndex })
      }
      pushNavHistory(entryStage, stepIndex)
    },

    setQuestionnaireStep: (questionnaireStep) => {
      set({ questionnaireStep })
      pushNavHistory('questionnaire', questionnaireStep)
    },

    syncFromHistory: (entryStage, questionnaireStep) => {
      if (entryStage === 'landing') {
        set({ entryStage, questionnaireStep, hasOnboarded: false })
        persist()
      } else {
        set({ entryStage, questionnaireStep })
      }
    },

    setVoiceMuted: (voiceMuted) => {
      setSpeechMuted(voiceMuted)
      if (voiceMuted) stopSpeaking()
      set({ voiceMuted })
      persist()
    },

    toggleVoiceMuted: () => {
      const next = !get().voiceMuted
      get().setVoiceMuted(next)
    },

    completeOnboarding: (selectedNeeds, armSenses) => {
      if (armSenses) unlockSenses()
      const s = get()
      const profile: ProfileId =
        selectedNeeds.length === 0
          ? 'default'
          : selectedNeeds.length > 1
            ? 'custom'
            : selectedNeeds[0] === 'wheelchair'
              ? 'motor'
              : selectedNeeds[0]
      const prefs = { ...s.prefs, needs: selectedNeeds }
      const contrast: ContrastMode = selectedNeeds.includes('lowvision') ? 'daylight' : 'auto'
        const nextShelter = recommendedShelterForLocation(needsOf(profile, prefs), s.userLocation, s.liveShelters).id
      const nextCtx = contextOf({
        device: s.device,
        width: s.width,
        profile,
        prefs,
        alert: s.alert,
        checklist: s.checklist,
        sosSentAt: s.sosSentAt,
        liveShelters: s.liveShelters,
        userLocation: s.userLocation,
      })
      const nextPlan = buildPlan(s.alert.active ? 'cyclone_evacuation' : 'home', nextCtx, { source: 'profile' })
      set({
        hasOnboarded: true,
        profile,
        contrast,
        prefs,
        selectedShelter: nextShelter,
        plan: nextPlan,
        currentStep: 0,
        doneItems: [],
        entryStage: 'app',
        announcement: `${nextPlan.label}: ${nextPlan.headline}. ${nextPlan.sub}`,
        history: [
          { at: Date.now(), intent: nextPlan.intent, label: nextPlan.label, source: nextPlan.source, widgets: nextPlan.widgets.length },
          ...s.history,
        ].slice(0, 40),
      })
      persist()
      if (selectedNeeds.includes('blind') && !selectedNeeds.includes('deaf')) {
        speak(`${nextPlan.headline}. ${nextPlan.sub} ${nextPlan.reason}`)
      }
      pushNavHistory('app', 3)
      requestAnimationFrame(() => {
        document.getElementById('dashboard-heading')?.focus()
      })
    },

    skipToApp: () => {
      unlockSenses()
      set({ hasOnboarded: true, entryStage: 'app' })
      persist()
      pushNavHistory('app', get().questionnaireStep)
      requestAnimationFrame(() => {
        document.getElementById('dashboard-heading')?.focus()
      })
    },

    resetToLanding: () => {
      set({ entryStage: 'landing', questionnaireStep: 0, hasOnboarded: false })
      persist()
      pushNavHistory('landing', 0)
    },

    addFamilyContact: (contact) => {
      const name = contact.name.trim()
      const phone = contact.phone.trim()
      const relation = contact.relation.trim() || 'Family'
      if (!name || !phone) return
      const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `fc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      set((s) => ({ familyContacts: [...s.familyContacts, { id, name, relation, phone }] }))
      persist()
      toast.success(`${name} added to emergency contacts`)
    },

    removeFamilyContact: (id) => {
      set((s) => ({ familyContacts: s.familyContacts.filter((c) => c.id !== id) }))
      persist()
      toast('Emergency contact removed')
    },

    detectLocation: async () => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        set({
          locationStatus: 'unavailable',
          locationError: 'Browser geolocation is unavailable. Using Kadalpuram demo location.',
        })
        toast('Geolocation unavailable — using Kadalpuram demo location')
        return
      }
      set({ locationStatus: 'detecting', locationError: null })
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 8000,
            maximumAge: 60_000,
          })
        })
        const { latitude, longitude, accuracy } = pos.coords
        const nextLoc: UserLocation = {
          lat: latitude,
          lng: longitude,
          label: `Live GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`,
          source: 'gps',
          accuracyMeters: Number.isFinite(accuracy) ? Math.round(accuracy) : undefined,
          updatedAt: Date.now(),
        }
        const s = get()
        const nextShelter = recommendedShelterForLocation(needsOf(s.profile, s.prefs), nextLoc, s.liveShelters).id
        set({
          userLocation: nextLoc,
          locationStatus: 'ready',
          locationError: null,
          selectedShelter: nextShelter,
          walkedM: 0,
          walking: false,
          announcement: `Location updated to ${nextLoc.label}. Shelter distances recalculated.`,
        })
        persist()
        get().replan('rules')
        toast.success('Live GPS location active', { description: nextLoc.label })
      } catch (err) {
        const geoErr = err as GeolocationPositionError | undefined
        const denied = geoErr?.code === 1
        set({
          locationStatus: denied ? 'denied' : 'unavailable',
          locationError: denied
            ? 'Location permission denied. Keeping Kadalpuram demo fallback.'
            : 'Could not read GPS signal. Keeping Kadalpuram demo fallback.',
        })
        toast(denied ? 'Location permission denied — using Kadalpuram fallback' : 'GPS unavailable — using Kadalpuram fallback')
      }
    },

    resetToDemoLocation: () => {
      const s = get()
      const nextShelter = recommendedShelterForLocation(needsOf(s.profile, s.prefs), DEFAULT_DEMO_LOCATION, s.liveShelters).id
      set({
        userLocation: DEFAULT_DEMO_LOCATION,
        locationStatus: 'idle',
        locationError: null,
        selectedShelter: nextShelter,
        walkedM: 0,
        walking: false,
      })
      persist()
      get().replan('rules')
      toast('Switched back to Kadalpuram, Ward 12 (Demo)')
    },
  }
})

function recommendedShelterDistance(id: string, userLocation: UserLocation, live?: Record<string, { occupied: number; open: boolean; note?: string }>) {
  const list = sheltersForLocation(userLocation, live)
  return list.find((s) => s.id === id)?.distanceM ?? SHELTERS.find((s) => s.id === id)?.distanceM ?? 650
}

export { CYCLONE }
