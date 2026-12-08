export type Urgency = 'low' | 'elevated' | 'high' | 'critical'
export type Mode = 'calm' | 'crisis'
export type ContrastMode = 'auto' | 'daylight'
export type Size = 'sm' | 'md' | 'lg' | 'xl' | 'full'
export type DeviceClass = 'phone' | 'tablet' | 'desktop'
export type ProfileId = 'default' | 'deaf' | 'lowvision' | 'blind' | 'motor' | 'elderly' | 'custom'
export type Need = 'wheelchair' | 'deaf' | 'lowvision' | 'blind' | 'elderly'

export interface AccessibilityNeeds {
  deaf: boolean
  lowVision: boolean
  blind: boolean
  wheelchair: boolean
  elderly: boolean
}

export type WidgetId =
  | 'ready_score'
  | 'alerts'
  | 'weather'
  | 'shelters'
  | 'route_map'
  | 'checklist'
  | 'transport'
  | 'my_location'
  | 'family'
  | 'contacts'
  | 'helplines'
  | 'neighbours'
  | 'medical_card'
  | 'sos'
  | 'medicines'
  | 'kit'
  | 'power_water'
  | 'device_status'
  | 'local_updates'
  | 'past_alerts'
  | 'crisis_alert'
  | 'do_this_now'

export type IntentId =
  | 'home'
  | 'cyclone_evacuation'
  | 'emergency_help'
  | 'find_shelter'
  | 'family_check'
  | 'prepare'

export type PlanSource = 'rules' | 'alert' | 'nav' | 'inferred' | 'ai' | 'device' | 'profile' | 'feedback'

export interface Step {
  id: string
  label: string
}

export interface PlanWidget {
  id: WidgetId
  step: string
  priority: number
  size: Size
}

export interface LayoutPlan {
  intent: IntentId
  label: string
  confidence: number
  urgency: Urgency
  mode: Mode
  density: 'full' | 'focused' | 'minimal'
  steps: Step[]
  widgets: PlanWidget[]
  hidden: WidgetId[]
  headline: string
  sub: string
  reason: string
  source: PlanSource
  query?: string
  guided: boolean
  stepMode: boolean
  device: DeviceClass
  createdAt: number
}

export interface Prefs {
  pinned: WidgetId[]
  hidden: Partial<Record<IntentId, WidgetId[]>>
  ratings: { intent: IntentId; helpful: boolean; at: number }[]
  needs: Need[]
}

export interface IntentMatch {
  intent: IntentId
  confidence: number
  matched: string[]
  understood: boolean
  score: number
}

export interface InteractionEvent {
  key: string
  at: number
  detail?: string
}

export type ConnectionStatus = 'local' | 'connecting' | 'live' | 'offline'

export interface ServerAlert {
  id: string
  cycloneName: string
  severity: string
  windKmh: number
  leaveBy: string
  issuedAt: number
  landfallAt: number
  active: boolean
  endedAt: number | null
}

export type SosStatus = 'queued' | 'received' | 'dispatched' | 'acknowledged' | 'resolved' | 'cancelled'

export interface SosRecord {
  id: string
  clientId: string
  idempotencyKey: string
  status: SosStatus
  needs: Partial<AccessibilityNeeds>
  shelterId: string | null
  message: string | null
  createdAt: number
  updatedAt: number
}

export interface FamilyContact {
  id: string
  name: string
  relation: string
  phone: string
}

export interface UserLocation {
  lat: number
  lng: number
  label: string
  source: 'gps' | 'demo'
  accuracyMeters?: number
  updatedAt: number
}

export interface PlanContext {
  device: DeviceClass
  width: number
  profile: ProfileId
  needs: AccessibilityNeeds
  prefs: Prefs
  alertActive: boolean
  readyScore: number
  checklistDone: number
  checklistTotal: number
  familySafe: number
  familyTotal: number
  sosSent: boolean
  matchingShelters: number
  recommendedShelter: string
  recommendedDistance: number
}
