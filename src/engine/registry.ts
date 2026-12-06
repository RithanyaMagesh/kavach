import type { Size, WidgetId } from './types'

export interface WidgetMeta {
  id: WidgetId
  title: string
  tags: string[]
  safetyFlag?: boolean
  defaultSize: Size
}

export const REGISTRY: Record<WidgetId, WidgetMeta> = {
  ready_score: { id: 'ready_score', title: 'Ready score', tags: ['prepare', 'overview', 'score'], defaultSize: 'lg' },
  alerts: { id: 'alerts', title: 'Alerts near you', tags: ['alert', 'warning', 'overview'], defaultSize: 'sm' },
  weather: { id: 'weather', title: 'Weather now', tags: ['weather', 'rain', 'wind'], defaultSize: 'sm' },
  shelters: { id: 'shelters', title: 'Shelters you can reach', tags: ['shelter', 'evacuate', 'accessible'], defaultSize: 'lg' },
  route_map: { id: 'route_map', title: 'Route', tags: ['route', 'map', 'evacuate', 'directions'], defaultSize: 'lg' },
  checklist: { id: 'checklist', title: 'Monsoon checklist', tags: ['prepare', 'checklist', 'kit'], defaultSize: 'md' },
  transport: { id: 'transport', title: 'Accessible transport', tags: ['wheelchair', 'transport', 'pickup'], defaultSize: 'md' },
  my_location: { id: 'my_location', title: 'Your location', tags: ['location', 'zone'], defaultSize: 'md' },
  family: { id: 'family', title: 'Family check-in', tags: ['family', 'safe', 'people'], defaultSize: 'lg' },
  contacts: { id: 'contacts', title: 'Emergency contacts', tags: ['contacts', 'people', 'message'], defaultSize: 'sm' },
  helplines: { id: 'helplines', title: 'Helplines', tags: ['help', 'emergency number'], defaultSize: 'sm' },
  neighbours: { id: 'neighbours', title: 'Neighbours who can help', tags: ['people', 'help', 'car', 'boat'], defaultSize: 'md' },
  medical_card: { id: 'medical_card', title: 'Medical card and needs', tags: ['medical', 'needs', 'profile'], defaultSize: 'md' },
  sos: { id: 'sos', title: 'SOS', tags: ['sos', 'help', 'rescue'], safetyFlag: true, defaultSize: 'md' },
  medicines: { id: 'medicines', title: 'Medicines', tags: ['medicines', 'stock', 'prepare'], defaultSize: 'sm' },
  kit: { id: 'kit', title: 'Emergency bag', tags: ['kit', 'bag', 'prepare'], defaultSize: 'sm' },
  power_water: { id: 'power_water', title: 'Power and water', tags: ['power', 'water', 'status'], defaultSize: 'sm' },
  device_status: { id: 'device_status', title: 'This device', tags: ['battery', 'network'], defaultSize: 'sm' },
  local_updates: { id: 'local_updates', title: 'Local updates', tags: ['news', 'ward'], defaultSize: 'lg' },
  past_alerts: { id: 'past_alerts', title: 'Past alerts', tags: ['history', 'alert'], defaultSize: 'lg' },
  crisis_alert: { id: 'crisis_alert', title: 'Active alert', tags: ['alert', 'countdown', 'cyclone'], safetyFlag: true, defaultSize: 'full' },
  do_this_now: { id: 'do_this_now', title: 'Do this now', tags: ['steps', 'instructions'], safetyFlag: true, defaultSize: 'xl' },
}

export const ALL_WIDGETS = Object.keys(REGISTRY) as WidgetId[]
