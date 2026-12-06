import type { WidgetId } from './types'

export interface WidgetMeta {
  title: string
  tags: string[]
  safety?: boolean
}

export const REGISTRY: Record<WidgetId, WidgetMeta> = {
  ready_score: { title: 'Ready score', tags: ['prepare', 'overview', 'score'] },
  alerts: { title: 'Alerts near you', tags: ['alert', 'warning', 'overview'] },
  weather: { title: 'Weather now', tags: ['weather', 'rain', 'wind'] },
  shelters: { title: 'Shelters you can reach', tags: ['shelter', 'evacuate', 'accessible'] },
  route_map: { title: 'Route', tags: ['route', 'map', 'evacuate', 'directions'] },
  checklist: { title: 'Monsoon checklist', tags: ['prepare', 'checklist', 'kit'] },
  transport: { title: 'Accessible transport', tags: ['wheelchair', 'transport', 'pickup'] },
  my_location: { title: 'Your location', tags: ['location', 'zone'] },
  family: { title: 'Family check-in', tags: ['family', 'safe', 'people'] },
  contacts: { title: 'Emergency contacts', tags: ['contacts', 'people', 'message'] },
  helplines: { title: 'Helplines', tags: ['help', 'emergency number'] },
  neighbours: { title: 'Neighbours who can help', tags: ['people', 'help', 'car', 'boat'] },
  medical_card: { title: 'Medical card and needs', tags: ['medical', 'needs', 'profile'] },
  sos: { title: 'SOS', tags: ['sos', 'help', 'rescue'], safety: true },
  medicines: { title: 'Medicines', tags: ['medicines', 'stock', 'prepare'] },
  kit: { title: 'Emergency bag', tags: ['kit', 'bag', 'prepare'] },
  power_water: { title: 'Power and water', tags: ['power', 'water', 'status'] },
  device_status: { title: 'This device', tags: ['battery', 'network'] },
  local_updates: { title: 'Local updates', tags: ['news', 'ward'] },
  past_alerts: { title: 'Past alerts', tags: ['history', 'alert'] },
  crisis_alert: { title: 'Active alert', tags: ['alert', 'countdown', 'cyclone'], safety: true },
  do_this_now: { title: 'Do this now', tags: ['steps', 'instructions'], safety: true },
}

export const ALL_WIDGETS = Object.keys(REGISTRY) as WidgetId[]
