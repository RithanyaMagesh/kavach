import type { Need, UserLocation } from '../engine/types'

/* Fictional town and simulated data. Nothing here is a real alert. */

export const TOWN = {
  name: 'Kadalpuram',
  ward: 'Ward 12',
  zone: 'Flood zone B',
  distanceFromCoastKm: 1.8,
}

export const CYCLONE = {
  name: 'Cyclone Vela',
  severity: 'Severe cyclonic storm',
  windKmh: 110,
  leaveBy: '4:00 PM',
}

export interface Shelter {
  id: string
  name: string
  short: string
  distanceM: number
  walkMin: number
  stepFree: boolean
  accessibleToilet: boolean
  signInterpreter: boolean
  capacity: number
  occupied: number
  open: boolean
  note?: string
  x: number
  y: number
  route: [number, number][]
}

export const HOME_POS: [number, number] = [70, 236]

export const SHELTERS: Shelter[] = [
  {
    id: 's3',
    name: 'Community Hall, Anna Nagar',
    short: 'Community Hall',
    distanceM: 650,
    walkMin: 9,
    stepFree: true,
    accessibleToilet: true,
    signInterpreter: true,
    capacity: 300,
    occupied: 112,
    open: true,
    x: 336,
    y: 150,
    route: [HOME_POS, [300, 236], [300, 150], [336, 150]],
  },
  {
    id: 's1',
    name: 'Government Higher Secondary School',
    short: 'Govt. School',
    distanceM: 450,
    walkMin: 6,
    stepFree: false,
    accessibleToilet: false,
    signInterpreter: false,
    capacity: 500,
    occupied: 240,
    open: true,
    note: 'Footbridge with stairs on the way',
    x: 236,
    y: 96,
    route: [HOME_POS, [176, 236], [176, 150], [236, 96]],
  },
  {
    id: 's2',
    name: 'Kalyana Mandapam, Gandhi Road',
    short: 'Kalyana Mandapam',
    distanceM: 900,
    walkMin: 12,
    stepFree: true,
    accessibleToilet: false,
    signInterpreter: false,
    capacity: 250,
    occupied: 61,
    open: true,
    x: 432,
    y: 262,
    route: [HOME_POS, [432, 236], [432, 262]],
  },
  {
    id: 's4',
    name: 'Cyclone Shelter No. 4',
    short: 'Shelter No. 4',
    distanceM: 1200,
    walkMin: 16,
    stepFree: true,
    accessibleToilet: true,
    signInterpreter: true,
    capacity: 800,
    occupied: 410,
    open: true,
    x: 196,
    y: 52,
    route: [HOME_POS, [300, 236], [300, 52], [196, 52]],
  },
  {
    id: 's5',
    name: 'Primary Health Centre',
    short: 'Health Centre',
    distanceM: 1600,
    walkMin: 21,
    stepFree: true,
    accessibleToilet: true,
    signInterpreter: false,
    capacity: 80,
    occupied: 80,
    open: false,
    note: 'Full',
    x: 92,
    y: 70,
    route: [HOME_POS, [70, 70], [92, 70]],
  },
  {
    id: 's6',
    name: 'Beach Road Marriage Hall',
    short: 'Beach Road Hall',
    distanceM: 1100,
    walkMin: 15,
    stepFree: true,
    accessibleToilet: false,
    signInterpreter: false,
    capacity: 200,
    occupied: 0,
    open: false,
    note: 'Closed: inside the flood zone',
    x: 512,
    y: 120,
    route: [HOME_POS, [300, 236], [512, 236], [512, 120]],
  },
]

export type LiveShelterMap = Record<string, { occupied: number; open: boolean; note?: string }>

export function mergeShelters(live?: LiveShelterMap): Shelter[] {
  if (!live) return SHELTERS
  return SHELTERS.map((s) => {
    const ov = live[s.id]
    return ov ? { ...s, occupied: ov.occupied, open: ov.open, note: ov.note ?? s.note } : s
  })
}

export function matchingShelters(needs: Need[], live?: LiveShelterMap): Shelter[] {
  const wheelchair = needs.includes('wheelchair')
  const deaf = needs.includes('deaf')
  return mergeShelters(live)
    .filter((s) => s.open && (!wheelchair || s.stepFree))
    .sort((a, b) => {
      if (deaf && a.signInterpreter !== b.signInterpreter) return a.signInterpreter ? -1 : 1
      if (wheelchair && a.accessibleToilet !== b.accessibleToilet) return a.accessibleToilet ? -1 : 1
      return a.distanceM - b.distanceM
    })
}

export const DEFAULT_DEMO_LOCATION: UserLocation = {
  lat: 11.748,
  lng: 79.7714,
  label: 'Kadalpuram, Ward 12 (Demo)',
  source: 'demo',
  updatedAt: 0,
}

export function haversineMeters(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6_371_000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(bLat - aLat)
  const dLng = toRad(bLng - aLng)
  const s1 = Math.sin(dLat / 2)
  const s2 = Math.sin(dLng / 2)
  const a = s1 * s1 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * s2 * s2
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

function shelterOffsets(s: Shelter): { dLat: number; dLng: number } {
  const dx = s.x - HOME_POS[0]
  const dy = HOME_POS[1] - s.y
  return {
    dLat: dy * 0.000032,
    dLng: dx * 0.000032,
  }
}

export function sheltersForLocation(userLocation: UserLocation, live?: LiveShelterMap): Shelter[] {
  const merged = mergeShelters(live)
  if (userLocation.source === 'demo') return merged
  const distFromDemo = haversineMeters(userLocation.lat, userLocation.lng, DEFAULT_DEMO_LOCATION.lat, DEFAULT_DEMO_LOCATION.lng)
  const anchorLat = distFromDemo > 15_000 ? userLocation.lat : DEFAULT_DEMO_LOCATION.lat
  const anchorLng = distFromDemo > 15_000 ? userLocation.lng : DEFAULT_DEMO_LOCATION.lng
  return merged.map((s) => {
    const { dLat, dLng } = shelterOffsets(s)
    const sLat = anchorLat + dLat
    const sLng = anchorLng + dLng
    const distanceM = Math.max(80, haversineMeters(userLocation.lat, userLocation.lng, sLat, sLng))
    const walkMin = Math.max(1, Math.round(distanceM / 75))
    return { ...s, distanceM, walkMin }
  })
}

export function matchingSheltersForLocation(needs: Need[], userLocation: UserLocation, live?: LiveShelterMap): Shelter[] {
  const wheelchair = needs.includes('wheelchair')
  const deaf = needs.includes('deaf')
  return sheltersForLocation(userLocation, live)
    .filter((s) => s.open && (!wheelchair || s.stepFree))
    .sort((a, b) => {
      if (deaf && a.signInterpreter !== b.signInterpreter) return a.signInterpreter ? -1 : 1
      if (wheelchair && a.accessibleToilet !== b.accessibleToilet) return a.accessibleToilet ? -1 : 1
      return a.distanceM - b.distanceM
    })
}

export function recommendedShelterForLocation(needs: Need[], userLocation: UserLocation, live?: LiveShelterMap): Shelter {
  const list = matchingSheltersForLocation(needs, userLocation, live)
  const best = list.find((s) => s.stepFree && s.accessibleToilet) ?? list[0]
  return best ?? sheltersForLocation(userLocation, live)[0]
}

export function recommendedShelter(needs: Need[], live?: LiveShelterMap): Shelter {
  // The recommended shelter is the nearest open one that is step-free and has an
  // accessible toilet, so it works for most people in a hurry.
  const list = matchingShelters(needs, live)
  const best = list.find((s) => s.stepFree && s.accessibleToilet) ?? list[0]
  return best ?? mergeShelters(live)[0]
}

export type FamilyStatus = 'safe' | 'no_response' | 'needs_help' | 'on_the_way'

export interface FamilyMember {
  id: string
  name: string
  relation: string
  status: FamilyStatus
  updated: string
  where: string
}

export const FAMILY: FamilyMember[] = [
  { id: 'f1', name: 'Amma', relation: 'Mother', status: 'safe', updated: '12 min ago', where: 'At home with you' },
  { id: 'f2', name: 'Appa', relation: 'Father', status: 'safe', updated: '8 min ago', where: 'At work, Ward 3' },
  { id: 'f3', name: 'Arjun', relation: 'Brother', status: 'no_response', updated: '1 h ago', where: 'College, last seen' },
  { id: 'f4', name: 'Meena Paati', relation: 'Grandmother', status: 'needs_help', updated: '20 min ago', where: 'Next street, uses a wheelchair' },
]

export const CHECKLIST: { id: string; label: string; simple: string }[] = [
  { id: 'c1', label: 'Torch with spare batteries', simple: 'Torch' },
  { id: 'c2', label: 'Drinking water for 3 days', simple: 'Water' },
  { id: 'c3', label: 'Power bank, fully charged', simple: 'Power bank' },
  { id: 'c4', label: 'Medicines for 7 days', simple: 'Medicines' },
  { id: 'c5', label: 'ID copies in a waterproof bag', simple: 'ID papers' },
  { id: 'c6', label: 'Cash in small notes', simple: 'Cash' },
  { id: 'c7', label: 'Dry food for 3 days', simple: 'Dry food' },
  { id: 'c8', label: 'First-aid kit', simple: 'First aid' },
  { id: 'c9', label: 'Whistle to call for help', simple: 'Whistle' },
  { id: 'c10', label: 'Emergency contacts saved offline', simple: 'Contacts saved' },
]

export const CHECKLIST_DEFAULT: Record<string, boolean> = {
  c1: true,
  c2: true,
  c3: true,
  c4: false,
  c5: true,
  c6: true,
  c7: false,
  c8: true,
  c9: false,
  c10: false,
}

export const MEDICINES = [
  { name: 'Blood pressure tablets', left: 8, perDay: 1 },
  { name: 'Inhaler', left: 1, perDay: 0, note: '1 spare' },
  { name: 'Eye drops', left: 2, perDay: 1 },
]

export const KIT = [
  { label: 'Raincoat', ok: true },
  { label: 'Spare clothes', ok: true },
  { label: 'Phone charger', ok: true },
  { label: 'Plastic bags', ok: false },
  { label: 'Candles and matches', ok: true },
]

export const CONTACTS = [
  { name: 'Amma', detail: '+91 98•• ••• 210' },
  { name: 'Appa', detail: '+91 94•• ••• 118' },
  { name: 'Ravi (neighbour)', detail: '+91 99•• ••• 402' },
  { name: 'Priya, ward volunteer', detail: '+91 90•• ••• 777' },
]

export const NEIGHBOURS = [
  { name: 'Ravi', can: 'Has a car with 3 free seats', distance: '200 m' },
  { name: 'Lakshmi', can: 'Nurse, can help with first aid', distance: '350 m' },
  { name: 'Selvam', can: 'Has a boat on Canal Street', distance: '600 m' },
]

export const LOCAL_UPDATES = [
  { time: '1:40 PM', text: 'Ward 12 storm drains cleared ahead of the rain.' },
  { time: '12:15 PM', text: 'Ration shop on Gandhi Road open until 8 PM today.' },
  { time: '10:05 AM', text: 'Fishermen advised not to go to sea for 3 days.' },
]

export const PAST_ALERTS = [
  { date: '20 Nov', text: 'Heavy rain warning', level: 'Yellow' },
  { date: '28 Oct', text: 'Flood watch, Canal Street', level: 'Orange' },
  { date: '14 Oct', text: 'Strong wind advisory', level: 'Yellow' },
]

export const WEATHER_CALM = { temp: 29, rainChance: 60, windKmh: 18, summary: 'Cloudy, rain likely tomorrow' }
export const WEATHER_CRISIS = { temp: 26, rainChance: 100, windKmh: 85, summary: 'Very heavy rain, winds rising' }

export const DO_THIS_NOW: Record<'cyclone_evacuation' | 'emergency_help', { text: string; simple: string }[]> = {
  cyclone_evacuation: [
    { text: 'Take your medicines, ID papers and phone', simple: 'Take medicines, papers, phone' },
    { text: 'Switch off power at the main switch', simple: 'Switch off the power' },
    { text: 'Lock the door and leave before 4:00 PM', simple: 'Lock the door, leave now' },
    { text: 'Walk to the shelter by Gandhi Road', simple: 'Walk to the shelter' },
  ],
  emergency_help: [
    { text: 'Move to the highest floor you can reach', simple: 'Go upstairs' },
    { text: 'Switch off power only if it is safe to reach', simple: 'Power off, if safe' },
    { text: 'Do not walk through moving water', simple: 'Stay out of the water' },
    { text: 'Hang a bright cloth where rescuers can see it', simple: 'Hang a bright cloth' },
  ],
}
