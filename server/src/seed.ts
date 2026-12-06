export interface SeedShelter {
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
}

export const SEED_SHELTERS: SeedShelter[] = [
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
  },
]
