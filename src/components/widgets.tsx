import {
  BatteryMedium,
  Bus,
  Check,
  CircleCheck,
  Droplet,
  Footprints,
  HandHelping,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Pill,
  Plus,
  Share2,
  Siren,
  Trash2,
  TriangleAlert,
  Video,
  Volume2,
  Wifi,
  Wind,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { toast } from 'sonner'
import {
  CHECKLIST,
  CONTACTS,
  CYCLONE,
  DO_THIS_NOW,
  FAMILY,
  HOME_POS,
  KIT,
  LOCAL_UPDATES,
  matchingSheltersForLocation,
  MEDICINES,
  NEIGHBOURS,
  PAST_ALERTS,
  SHELTERS,
  sheltersForLocation,
  TOWN,
  WEATHER_CALM,
  WEATHER_CRISIS,
} from '../data/seed'
import type { FamilyStatus, Shelter } from '../data/seed'
import type { Size, WidgetId } from '../engine/types'
import { clock, speak } from '../lib/senses'
import { accessibilityNeedsOf, needsOf, readyScoreOf, useStore } from '../store'
import { Badge, Button, Meter } from './ui'

function readAloud(text: string) {
  if (!speak(text, { force: true })) {
    toast('Read aloud is not supported in this browser.')
  }
}

function useNeeds() {
  const profile = useStore((s) => s.profile)
  const prefs = useStore((s) => s.prefs)
  const needs = needsOf(profile, prefs)
  const a = accessibilityNeedsOf(profile, prefs)
  return {
    profile,
    needs,
    deaf: a.deaf,
    wheelchair: a.wheelchair,
    lowvision: a.lowVision,
    blind: a.blind,
    elderly: a.elderly,
  }
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

function Row({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0 ${className}`}>{children}</div>
}

/* ---------- Calm overview ---------- */

function ReadyScore() {
  const checklist = useStore((s) => s.checklist)
  const navigate = useStore((s) => s.navigate)
  const r = readyScoreOf(checklist)
  const status = r.score >= 80 ? 'Prepared' : r.score >= 60 ? 'Mostly prepared' : 'Not ready yet'
  const subs = [
    { label: 'Emergency bag', value: r.kit },
    { label: 'Medicines', value: r.medicines },
    { label: 'Contacts', value: r.contacts },
    { label: 'Route known', value: r.route },
  ]
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="relative mx-auto w-[200px] shrink-0 sm:mx-0">
        <svg viewBox="0 0 200 112" className="w-full" aria-hidden="true">
          <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--k-subtle)" strokeWidth="12" strokeLinecap="round" />
          <path
            d="M20 100 A80 80 0 0 1 180 100"
            fill="none"
            stroke="var(--k-primary)"
            strokeWidth="12"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${r.score} 100`}
            style={{ transition: 'stroke-dasharray 300ms ease-out' }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 text-center">
          <div className="font-mono text-5xl leading-none tnum" aria-label={`Ready score ${r.score} out of 100`}>
            {r.score}
          </div>
          <div className="mt-1 text-xs text-muted">out of 100</div>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">{status}</p>
        <p className="mb-3 text-sm text-muted">Finish {r.total - r.done} more checklist items to reach 80.</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {subs.map((x) => (
            <div key={x.label}>
              <div className="mb-1 flex justify-between text-[13px]">
                <span className="text-muted">{x.label}</span>
                <span className="font-mono tnum">{x.value}</span>
              </div>
              <Meter value={x.value} max={100} label={x.label} tone={x.value >= 75 ? 'primary' : 'warn'} />
            </div>
          ))}
        </div>
        <Button size="sm" className="mt-4" onClick={() => navigate('prepare')}>
          Improve my score
        </Button>
      </div>
    </div>
  )
}

function Alerts() {
  const mode = useStore((s) => s.plan.mode)
  if (mode === 'crisis') {
    return (
      <div className="space-y-2">
        <Badge tone="danger">
          <Siren size={13} aria-hidden="true" /> Cyclone warning
        </Badge>
        <p className="text-sm">{CYCLONE.name} is expected to reach the coast within the hour.</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <div>
        <Badge tone="warn">
          <TriangleAlert size={13} aria-hidden="true" /> Yellow alert
        </Badge>
        <p className="mt-1.5 text-sm">Heavy rain likely tomorrow from 6 AM.</p>
        <p className="text-xs text-muted">Issued 11:20 AM</p>
      </div>
      <p className="text-[13px] text-muted">No cyclone warnings for {TOWN.ward}.</p>
    </div>
  )
}

function Weather() {
  const mode = useStore((s) => s.plan.mode)
  const w = mode === 'crisis' ? WEATHER_CRISIS : WEATHER_CALM
  return (
    <div>
      <div className="font-mono text-4xl tnum">{w.temp}°C</div>
      <p className="mt-1 text-sm">{w.summary}</p>
      <div className="mt-3 flex gap-4 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1">
          <Droplet size={14} aria-hidden="true" /> Rain {w.rainChance}%
        </span>
        <span className="inline-flex items-center gap-1">
          <Wind size={14} aria-hidden="true" /> {w.windKmh} km/h
        </span>
      </div>
    </div>
  )
}

function ShelterBadges({ s, deaf }: { s: Shelter; deaf: boolean }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {s.stepFree ? <Badge tone="safe">Step-free</Badge> : <Badge tone="warn">Stairs on route</Badge>}
      {s.accessibleToilet && <Badge>Accessible toilet</Badge>}
      {s.signInterpreter && <Badge tone={deaf ? 'primary' : 'neutral'}>Sign interpreter</Badge>}
      {!s.open && <Badge tone="danger">{s.note ?? 'Closed'}</Badge>}
    </div>
  )
}

function Shelters({ size }: { size: Size }) {
  const { needs, deaf, wheelchair, elderly } = useNeeds()
  const mode = useStore((s) => s.plan.mode)
  const selected = useStore((s) => s.selectedShelter)
  const liveShelters = useStore((s) => s.liveShelters)
  const userLocation = useStore((s) => s.userLocation)
  const selectShelter = useStore((s) => s.selectShelter)
  const checkinShelter = useStore((s) => s.checkinShelter)
  const list = useMemo(() => {
    const all = sheltersForLocation(userLocation, liveShelters)
    const open = matchingSheltersForLocation(needs, userLocation, liveShelters)
    if (mode === 'crisis') {
      const sel = open.find((s) => s.id === selected)
      const ordered = sel ? [sel, ...open.filter((s) => s !== sel)] : open
      return ordered.slice(0, size === 'sm' || size === 'md' ? 2 : 4)
    }
    const closed = all.filter((s) => !open.some((o) => o.id === s.id) && (!wheelchair || s.stepFree))
    return [...open, ...closed].slice(0, size === 'sm' || size === 'md' ? 3 : 5)
  }, [needs, mode, size, wheelchair, selected, liveShelters, userLocation])
  return (
    <div>
      {wheelchair && <p className="mb-2 text-[13px] text-muted">Only step-free shelters are listed.</p>}
      {list.map((s) => {
        const isSel = s.id === selected
        const space = Math.max(0, s.capacity - s.occupied)
        return (
          <Row key={s.id}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className={`truncate font-medium ${s.open ? '' : 'text-muted'}`}>{elderly ? s.short : s.name}</p>
                {isSel && s.open && <Badge tone="primary">Selected</Badge>}
              </div>
              <p className="text-[13px] text-muted">
                <span className="font-mono tnum">{s.distanceM} m</span> · {s.walkMin} min walk
                {s.open && <> · {space} spaces left</>}
              </p>
              {!elderly && <ShelterBadges s={s} deaf={deaf} />}
            </div>
            {s.open && (
              <div className="flex shrink-0 items-center gap-1.5">
                {mode === 'crisis' && isSel && (
                  <Button size="sm" variant="secondary" onClick={() => checkinShelter(s.id)}>
                    Check in
                  </Button>
                )}
                <Button
                  size={mode === 'crisis' && isSel ? 'lg' : 'sm'}
                  variant={isSel ? 'primary' : 'secondary'}
                  onClick={() => {
                    selectShelter(s.id)
                    document.getElementById('widget-route_map')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }}
                >
                  {mode === 'crisis' && isSel ? 'Go here' : 'Route'}
                </Button>
              </div>
            )}
          </Row>
        )
      })}
    </div>
  )
}

function pointAt(route: [number, number][], frac: number): [number, number] {
  const segs = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]))
  const total = segs.reduce((a, b) => a + b, 0)
  let d = frac * total
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i]) {
      const t = segs[i] === 0 ? 0 : d / segs[i]
      return [route[i][0] + (route[i + 1][0] - route[i][0]) * t, route[i][1] + (route[i + 1][1] - route[i][1]) * t]
    }
    d -= segs[i]
  }
  return route[route.length - 1]
}

function RouteMap() {
  const { wheelchair, blind } = useNeeds()
  const mode = useStore((s) => s.plan.mode)
  const selectedId = useStore((s) => s.selectedShelter)
  const liveShelters = useStore((s) => s.liveShelters)
  const userLocation = useStore((s) => s.userLocation)
  const walked = useStore((s) => s.walkedM)
  const walking = useStore((s) => s.walking)
  const startWalking = useStore((s) => s.startWalking)
  const tickWalk = useStore((s) => s.tickWalk)
  const record = useStore((s) => s.record)
  const allShelters = useMemo(() => sheltersForLocation(userLocation, liveShelters), [userLocation, liveShelters])
  const shelter = allShelters.find((s) => s.id === selectedId) ?? allShelters[0]
  const frac = shelter.distanceM ? walked / shelter.distanceM : 0
  const pts = shelter.route.map((p) => p.join(',')).join(' ')
  const dot = pointAt(shelter.route, frac)
  const progressColor = mode === 'crisis' ? 'var(--k-safe)' : 'var(--k-primary)'

  useEffect(() => {
    if (!walking) return
    const t = setInterval(() => tickWalk(25), 400)
    return () => clearInterval(t)
  }, [walking, tickWalk])

  return (
    <div onClick={() => record('route')}>
      {blind ? (
        <ol className="space-y-2 rounded-lg border border-line bg-subtle p-4 text-sm">
          <li className="font-medium">1. Leave home onto Gandhi Road.</li>
          <li>
            2. Continue <span className="font-mono tnum">{shelter.distanceM} m</span> (about {shelter.walkMin} min walk).
            {!shelter.stepFree && ' Warning: footbridge with stairs on route.'}
          </li>
          <li>3. Arrive at {shelter.name}.</li>
        </ol>
      ) : (
        <svg viewBox="0 0 640 300" className="w-full rounded-lg border border-line" role="img" aria-label={`Map from your home to ${shelter.name}, ${shelter.distanceM} metres`}>
          <rect width="640" height="300" fill="var(--k-subtle)" />
          <path d="M560 0 C540 60 585 120 556 180 C530 235 575 270 560 300 L640 300 L640 0 Z" fill="var(--k-sea)" />
          <path d="M470 0 L560 0 C540 60 585 120 556 180 C530 235 575 270 560 300 L470 300 Z" fill="var(--k-zone)" />
          <text x="498" y="24" fontSize="11" fill="var(--k-muted)">Flood zone</text>
          <text x="590" y="150" fontSize="11" fill="var(--k-muted)" transform="rotate(90 590 150)">Bay of Bengal</text>
          <g stroke="var(--k-road)" strokeWidth="10" strokeLinecap="round" fill="none">
            <path d="M30 236 H540" />
            <path d="M300 30 V280" />
            <path d="M70 60 V236" />
            <path d="M176 236 V150 L236 96" />
            <path d="M150 52 H300" />
            <path d="M432 236 V270" />
            <path d="M512 120 V236" />
          </g>
          <text x="110" y="258" fontSize="11" fill="var(--k-muted)">Gandhi Road</text>
          <text x="306" y="44" fontSize="11" fill="var(--k-muted)">Market Street</text>
          <g>
            <rect x="166" y="180" width="20" height="14" rx="2" fill="var(--k-surface)" stroke="var(--k-warn)" />
            <text x="192" y="191" fontSize="10" fill="var(--k-warn)">Stairs</text>
          </g>
          <polyline points={pts} fill="none" stroke="var(--k-muted)" strokeWidth="3" strokeDasharray="6 6" strokeLinejoin="round" />
          <polyline
            points={pts}
            fill="none"
            stroke={progressColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={`${frac} 1`}
          />
          {allShelters.map((s) => {
            const sel = s.id === shelter.id
            const unusable = !s.open || (wheelchair && !s.stepFree)
            return (
              <g key={s.id}>
                <circle cx={s.x} cy={s.y} r={sel ? 9 : 6} fill={unusable ? 'var(--k-border-strong)' : sel ? progressColor : 'var(--k-surface)'} stroke={unusable ? 'var(--k-border-strong)' : progressColor} strokeWidth="2" />
                <text x={s.x + 12} y={s.y + 4} fontSize={sel ? 12 : 11} fontWeight={sel ? 600 : 400} fill={unusable ? 'var(--k-muted)' : 'var(--k-text)'}>
                  {s.short}
                </text>
              </g>
            )
          })}
          <circle cx={HOME_POS[0]} cy={HOME_POS[1]} r="8" fill="var(--k-text)" />
          <text x={HOME_POS[0] - 10} y={HOME_POS[1] + 26} fontSize="12" fontWeight="600" fill="var(--k-text)">
            {userLocation.source === 'gps' ? 'You (GPS)' : 'You'}
          </text>
          {walked > 0 && <circle cx={dot[0]} cy={dot[1]} r="7" fill={progressColor} stroke="var(--k-surface)" strokeWidth="2" />}
        </svg>
      )}
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            {shelter.short} · <span className="font-mono tnum">{shelter.distanceM} m</span>, about {shelter.walkMin} min
          </p>
          <div className="mt-1.5 flex items-center gap-3">
            <Meter value={walked} max={shelter.distanceM} tone={mode === 'crisis' ? 'safe' : 'primary'} label="Distance walked" />
            <span className="shrink-0 font-mono text-xs text-muted tnum">
              {Math.round(walked)} of {shelter.distanceM} m
            </span>
          </div>
          {!shelter.stepFree && <p className="mt-1.5 text-[13px] text-warn">This route has stairs at the footbridge.</p>}
          {blind && (
            <p className="mt-1.5 text-sm text-muted">
              Audio route: Leave home onto Gandhi Road, continue {shelter.distanceM} metres ({shelter.walkMin} minutes) to {shelter.name}.
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {blind && (
            <Button
              size={mode === 'crisis' ? 'lg' : 'md'}
              onClick={() =>
                readAloud(
                  `Route to ${shelter.name}. ${shelter.distanceM} metres, about ${shelter.walkMin} minutes walk. ${shelter.stepFree ? 'Step-free route.' : 'Warning: stairs at the footbridge.'}`,
                )
              }
            >
              <Volume2 size={16} aria-hidden="true" /> Read route
            </Button>
          )}
          <Button variant={mode === 'crisis' ? 'primary' : 'secondary'} size={mode === 'crisis' ? 'lg' : 'md'} onClick={startWalking} disabled={walking}>
            <Footprints size={16} aria-hidden="true" />
            {walking ? 'Tracking…' : walked >= shelter.distanceM ? 'Arrived' : "I'm on my way"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Checklist() {
  const checklist = useStore((s) => s.checklist)
  const toggle = useStore((s) => s.toggleCheck)
  const { elderly } = useNeeds()
  const done = CHECKLIST.filter((c) => checklist[c.id]).length
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <Meter value={done} max={CHECKLIST.length} label="Checklist progress" />
        <span className="shrink-0 font-mono text-sm tnum">
          {done} of {CHECKLIST.length}
        </span>
      </div>
      <ul className="grid gap-x-6 @lg:grid-cols-2">
        {CHECKLIST.map((c) => {
          const on = !!checklist[c.id]
          return (
            <li key={c.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(c.id)}
                className="flex w-full items-center gap-3 rounded-md py-2 text-left text-sm transition-colors hover:bg-subtle"
              >
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-[5px] border ${on ? 'border-primary bg-primary text-on-primary' : 'border-line-strong'}`}>
                  {on && <Check size={13} strokeWidth={3} aria-hidden="true" />}
                </span>
                <span className={on ? 'text-muted line-through' : ''}>{elderly ? c.simple : c.label}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Transport() {
  const [requested, setRequested] = useState<number | null>(null)
  const { wheelchair } = useNeeds()
  return (
    <div>
      <p className="font-medium">Wheelchair-accessible van</p>
      <p className="text-sm text-muted">Free during alerts. Pickup in about 15 minutes.</p>
      {wheelchair && <p className="mt-1 text-[13px] text-primary">Recommended for you.</p>}
      {requested ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-safe">
          <CircleCheck size={16} aria-hidden="true" /> Pickup requested at {clock(requested)} (simulated)
        </p>
      ) : (
        <Button
          className="mt-3"
          onClick={() => {
            setRequested(Date.now())
            toast.success('Pickup requested (simulated)', { description: 'The driver will text you before arriving.' })
          }}
        >
          <Bus size={16} aria-hidden="true" /> Request pickup
        </Button>
      )}
    </div>
  )
}

function MyLocation() {
  const userLocation = useStore((s) => s.userLocation)
  const locationStatus = useStore((s) => s.locationStatus)
  const locationError = useStore((s) => s.locationError)
  const detectLocation = useStore((s) => s.detectLocation)
  const resetToDemoLocation = useStore((s) => s.resetToDemoLocation)
  const isGps = userLocation.source === 'gps'
  const detecting = locationStatus === 'detecting'

  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        <MapPin size={20} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{userLocation.label}</p>
            <Badge tone={isGps ? 'safe' : 'neutral'}>{isGps ? 'Live GPS' : 'Demo fallback'}</Badge>
          </div>
          {isGps ? (
            <p className="mt-0.5 font-mono text-xs text-muted">
              {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              {userLocation.accuracyMeters ? ` · ±${userLocation.accuracyMeters} m accuracy` : ''}
            </p>
          ) : (
            <p className="text-sm text-muted">
              {TOWN.distanceFromCoastKm} km from the coast · {TOWN.zone}
            </p>
          )}
          {locationError && <p className="mt-1.5 text-xs text-warn">{locationError}</p>}
          <p className="mt-2 text-[13px] text-muted">Your location is shared only when you send an SOS or SMS family.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={isGps ? 'secondary' : 'primary'} onClick={() => void detectLocation()} disabled={detecting}>
          <Navigation size={14} aria-hidden="true" />
          {detecting ? 'Detecting GPS…' : isGps ? 'Refresh GPS' : 'Use my live location'}
        </Button>
        {isGps && (
          <Button size="sm" variant="ghost" onClick={resetToDemoLocation}>
            Use Kadalpuram demo
          </Button>
        )}
      </div>
    </div>
  )
}

const STATUS: Record<FamilyStatus, { label: string; tone: 'safe' | 'warn' | 'danger' | 'neutral' }> = {
  safe: { label: 'Safe', tone: 'safe' },
  no_response: { label: 'No reply', tone: 'warn' },
  needs_help: { label: 'Needs help', tone: 'danger' },
  on_the_way: { label: 'On the way', tone: 'neutral' },
}

function buildSmsLocationHref(phone: string, shelterName: string, lat: number, lng: number, label: string) {
  const body = `Kavach Alert: My location is ${label} (https://maps.google.com/?q=${lat.toFixed(5)},${lng.toFixed(5)}). Heading to ${shelterName}.`
  return `sms:${encodeURIComponent(phone)}?body=${encodeURIComponent(body)}`
}

function Family() {
  const { deaf } = useNeeds()
  const record = useStore((s) => s.record)
  const selected = useStore((s) => s.selectedShelter)
  const userLocation = useStore((s) => s.userLocation)
  const familyContacts = useStore((s) => s.familyContacts)
  const addFamilyContact = useStore((s) => s.addFamilyContact)
  const removeFamilyContact = useStore((s) => s.removeFamilyContact)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [relation, setRelation] = useState('Mother')
  const [phone, setPhone] = useState('')
  const shelter = SHELTERS.find((s) => s.id === selected) ?? SHELTERS[0]

  const submitAdd = () => {
    if (!name.trim() || !phone.trim()) return
    addFamilyContact({ name, relation, phone })
    setName('')
    setPhone('')
    setAdding(false)
  }

  return (
    <div onClickCapture={() => record('family')}>
      <div className="mb-3 rounded-lg border border-line bg-subtle p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Your emergency contacts ({familyContacts.length})
          </p>
          <Button size="sm" variant="secondary" onClick={() => setAdding((v) => !v)}>
            <Plus size={14} aria-hidden="true" /> {adding ? 'Cancel' : 'Add contact'}
          </Button>
        </div>

        {adding && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name"
              aria-label="Contact name"
              className="h-10 rounded-md border border-line bg-surface px-2.5 text-sm sm:col-span-4"
            />
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              aria-label="Contact relation"
              className="h-10 rounded-md border border-line bg-surface px-2 text-sm sm:col-span-3"
            >
              <option value="Mother">Mother</option>
              <option value="Father">Father</option>
              <option value="Spouse">Spouse</option>
              <option value="Sibling">Sibling</option>
              <option value="Caregiver">Caregiver</option>
              <option value="Friend">Friend</option>
            </select>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              aria-label="Contact phone"
              className="h-10 rounded-md border border-line bg-surface px-2.5 text-sm sm:col-span-3"
            />
            <Button size="sm" onClick={submitAdd} disabled={!name.trim() || !phone.trim()} className="sm:col-span-2">
              Save
            </Button>
          </div>
        )}

        {familyContacts.length === 0 ? (
          <p className="mt-2 text-xs text-muted">Add family or caregiver contacts to call, SMS your live GPS location, and auto-include in SOS.</p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {familyContacts.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-2.5 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {c.name} <span className="font-normal text-muted">· {c.relation}</span>
                  </p>
                  <p className="font-mono text-xs text-muted">{c.phone}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!deaf && (
                    <a
                      href={`tel:${c.phone}`}
                      onClick={() => toast(`Calling ${c.name} (${c.phone})`)}
                      aria-label={`Call ${c.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2 text-xs font-medium hover:bg-subtle"
                    >
                      <Phone size={13} aria-hidden="true" /> Call
                    </a>
                  )}
                  <a
                    href={buildSmsLocationHref(c.phone, shelter.short, userLocation.lat, userLocation.lng, userLocation.label)}
                    onClick={() => toast.success(`Prepared location SMS for ${c.name}`, { description: userLocation.label })}
                    aria-label={`SMS location to ${c.name}`}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-line px-2 text-xs font-medium hover:bg-subtle"
                  >
                    <Share2 size={13} aria-hidden="true" /> SMS location
                  </a>
                  <Button size="sm" variant="ghost" aria-label={`Remove ${c.name}`} onClick={() => removeFamilyContact(c.id)}>
                    <Trash2 size={14} aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {FAMILY.map((f) => {
        const st = STATUS[f.status]
        return (
          <Row key={f.id}>
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle text-[13px] font-medium" aria-hidden="true">
                {f.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {f.name} <span className="font-normal text-muted">· {f.relation}</span>
                </p>
                <p className="truncate text-[13px] text-muted">
                  {f.where} · {f.updated}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge tone={st.tone}>{st.label}</Badge>
              <Button
                size="sm"
                variant="ghost"
                aria-label={`${deaf ? 'Text' : 'Message'} ${f.name}`}
                onClick={() => toast(`Message sent to ${f.name} (simulated)`)}
              >
                <MessageSquare size={15} aria-hidden="true" />
              </Button>
            </div>
          </Row>
        )
      })}
      <Button
        className="mt-3 w-full sm:w-auto"
        onClick={() =>
          toast.success('Sent to everyone (simulated)', {
            description: `"I'm safe at ${userLocation.label} and going to ${shelter.short}."${familyContacts.length ? ` (${familyContacts.length} saved contact${familyContacts.length === 1 ? '' : 's'} included)` : ''}`,
          })
        }
      >
        <MessageSquare size={15} aria-hidden="true" /> Tell everyone I&apos;m going to {shelter.short}
      </Button>
    </div>
  )
}

function Contacts() {
  const { deaf } = useNeeds()
  const familyContacts = useStore((s) => s.familyContacts)
  const userLocation = useStore((s) => s.userLocation)
  const selected = useStore((s) => s.selectedShelter)
  const shelter = SHELTERS.find((s) => s.id === selected) ?? SHELTERS[0]
  return (
    <div>
      {familyContacts.map((c) => (
        <Row key={c.id}>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {c.name} <span className="font-normal text-muted">· {c.relation}</span>
            </p>
            <p className="font-mono text-xs text-muted">{c.phone}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            {!deaf && (
              <a
                href={`tel:${c.phone}`}
                onClick={() => toast(`Calling ${c.name} (${c.phone})`)}
                aria-label={`Call ${c.name}`}
                className="inline-flex size-8 items-center justify-center rounded-md hover:bg-subtle"
              >
                <Phone size={15} aria-hidden="true" />
              </a>
            )}
            <a
              href={buildSmsLocationHref(c.phone, shelter.short, userLocation.lat, userLocation.lng, userLocation.label)}
              onClick={() => toast.success(`Prepared location SMS for ${c.name}`, { description: userLocation.label })}
              aria-label={`SMS location to ${c.name}`}
              className="inline-flex size-8 items-center justify-center rounded-md hover:bg-subtle"
            >
              <MessageSquare size={15} aria-hidden="true" />
            </a>
          </div>
        </Row>
      ))}
      {CONTACTS.map((c) => (
        <Row key={c.name}>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{c.name}</p>
            <p className="font-mono text-xs text-muted">{c.detail}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            {!deaf && (
              <Button size="sm" variant="ghost" aria-label={`Call ${c.name}`} onClick={() => toast(`Calling ${c.name} (demo)`)}>
                <Phone size={15} aria-hidden="true" />
              </Button>
            )}
            <Button size="sm" variant="ghost" aria-label={`Text ${c.name}`} onClick={() => toast(`Text sent to ${c.name} (simulated)`)}>
              <MessageSquare size={15} aria-hidden="true" />
            </Button>
          </div>
        </Row>
      ))}
    </div>
  )
}

function Helplines() {
  const { deaf } = useNeeds()
  const navigate = useStore((s) => s.navigate)
  return (
    <div>
      <p className="font-mono text-4xl tnum">112</p>
      <p className="text-sm text-muted">National emergency number</p>
      {deaf ? (
        <Button className="mt-3" onClick={() => navigate('emergency_help')}>
          <MessageSquare size={15} aria-hidden="true" /> Use text SOS instead
        </Button>
      ) : (
        <Button className="mt-3" onClick={() => toast('In a real emergency this calls 112 (demo).')}>
          <Phone size={15} aria-hidden="true" /> Call 112
        </Button>
      )}
    </div>
  )
}

function Neighbours() {
  return (
    <div>
      {NEIGHBOURS.map((n) => (
        <Row key={n.name}>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {n.name} <span className="font-normal text-muted">· {n.distance}</span>
            </p>
            <p className="text-[13px] text-muted">{n.can}</p>
          </div>
          <Button size="sm" onClick={() => toast.success(`Request sent to ${n.name} (simulated)`)}>
            <HandHelping size={15} aria-hidden="true" /> Ask
          </Button>
        </Row>
      ))}
    </div>
  )
}

function MedicalCard() {
  const prefs = useStore((s) => s.prefs)
  const toggleNeed = useStore((s) => s.toggleNeed)
  const options = [
    { id: 'wheelchair' as const, label: 'I use a wheelchair' },
    { id: 'deaf' as const, label: "I'm deaf or hard of hearing" },
    { id: 'lowvision' as const, label: 'I have low vision' },
    { id: 'blind' as const, label: 'I am blind or use a screen reader' },
    { id: 'elderly' as const, label: 'I prefer simple, one-step instructions' },
  ]
  return (
    <div>
      <div className="flex gap-6 text-sm">
        <div>
          <p className="text-muted">Blood group</p>
          <p className="font-mono text-lg">O+</p>
        </div>
        <div>
          <p className="text-muted">Allergies</p>
          <p className="text-lg">None recorded</p>
        </div>
      </div>
      <p className="mt-3 mb-1 text-[13px] text-muted">Saved needs shape every screen Kavach shows you.</p>
      {options.map((o) => {
        const on = prefs.needs.includes(o.id)
        return (
          <button
            key={o.id}
            type="button"
            role="checkbox"
            aria-checked={on}
            onClick={() => toggleNeed(o.id)}
            className="flex w-full items-center gap-3 rounded-md py-1.5 text-left text-sm transition-colors hover:bg-subtle"
          >
            <span className={`flex size-5 shrink-0 items-center justify-center rounded-[5px] border ${on ? 'border-primary bg-primary text-on-primary' : 'border-line-strong'}`}>
              {on && <Check size={13} strokeWidth={3} aria-hidden="true" />}
            </span>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

const SOS_LABELS: Record<string, string> = {
  queued: 'Queued offline',
  received: 'Received by control room',
  dispatched: 'Help dispatched',
  acknowledged: 'Acknowledged by control room',
  resolved: 'Resolved',
  cancelled: 'Cancelled',
}

function SOS({ size }: { size: Size }) {
  const { deaf, elderly, profile } = useNeeds()
  const mode = useStore((s) => s.plan.mode)
  const sentAt = useStore((s) => s.sosSentAt)
  const sosRecord = useStore((s) => s.sosRecord)
  const userLocation = useStore((s) => s.userLocation)
  const familyContacts = useStore((s) => s.familyContacts)
  const selected = useStore((s) => s.selectedShelter)
  const send = useStore((s) => s.sendSOS)
  const cancel = useStore((s) => s.cancelSOS)
  const shelter = SHELTERS.find((s) => s.id === selected) ?? SHELTERS[0]
  const big = mode === 'crisis' || size === 'lg' || size === 'xl' || size === 'full'
  const label = elderly ? 'Press for help' : deaf ? 'Send text SOS' : 'Send SOS'
  if (sentAt) {
    const st = sosRecord?.status
    return (
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="inline-flex items-center gap-2 text-lg font-semibold text-safe">
            <CircleCheck size={22} aria-hidden="true" /> SOS sent at {clock(sentAt)}
          </p>
          {st && (
            <Badge tone={st === 'resolved' || st === 'acknowledged' ? 'safe' : st === 'dispatched' ? 'warn' : 'neutral'}>
              {SOS_LABELS[st] ?? st}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          Sent <span className="font-medium">{userLocation.label}</span> to ward volunteer Priya and the control room (simulated). Help usually arrives in 20 to 40 minutes.
        </p>
        {familyContacts.length > 0 && (
          <div className="mt-2 rounded-md border border-line bg-subtle p-2.5 text-xs">
            <p className="font-medium">
              Auto-included {familyContacts.length} family contact{familyContacts.length === 1 ? '' : 's'}:{' '}
              {familyContacts.map((c) => `${c.name} (${c.relation})`).join(', ')}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {familyContacts.map((c) => (
                <a
                  key={c.id}
                  href={buildSmsLocationHref(c.phone, shelter.short, userLocation.lat, userLocation.lng, userLocation.label)}
                  className="inline-flex items-center gap-1 rounded border border-line bg-surface px-2 py-1 font-medium hover:bg-subtle"
                >
                  <Share2 size={12} aria-hidden="true" /> SMS {c.name}
                </a>
              ))}
            </div>
          </div>
        )}
        <Button size="sm" variant="ghost" className="mt-3" onClick={cancel}>
          Cancel SOS
        </Button>
      </div>
    )
  }
  return (
    <div>
      <Button variant="danger" size={big ? 'xl' : 'lg'} className={`w-full ${big ? 'h-20' : ''}`} onClick={send}>
        <Siren size={big ? 28 : 18} aria-hidden="true" /> {label}
      </Button>
      <p className="mt-2 text-[13px] text-muted">
        {deaf ? 'Sends a text with your location. No call needed.' : 'Sends your location to the ward volunteer and the control room.'}
        {' '}Includes <span className="font-medium">{userLocation.label}</span>
        {familyContacts.length > 0 ? ` + ${familyContacts.length} family contact${familyContacts.length === 1 ? '' : 's'}` : ''}.
        {profile === 'motor' && (
          <>
            {' '}
            Or press <kbd className="rounded border border-line px-1 font-mono text-xs">S</kbd>.
          </>
        )}
      </p>
    </div>
  )
}

function Medicines() {
  return (
    <div>
      {MEDICINES.map((m) => {
        const low = m.perDay > 0 && m.left / m.perDay < 3
        return (
          <Row key={m.name}>
            <span className="inline-flex min-w-0 items-center gap-2 text-sm">
              <Pill size={15} className="shrink-0 text-muted" aria-hidden="true" />
              <span>{m.name}</span>
            </span>
            {m.perDay === 0 ? <Badge>{m.note}</Badge> : <Badge tone={low ? 'danger' : 'neutral'}>{low ? `${m.left} days, refill soon` : `${m.left} days left`}</Badge>}
          </Row>
        )
      })}
    </div>
  )
}

function Kit() {
  return (
    <ul>
      {KIT.map((k) => (
        <li key={k.label} className="flex items-center gap-2 py-1.5 text-sm">
          {k.ok ? <Check size={15} className="text-safe" aria-hidden="true" /> : <X size={15} className="text-danger-text" aria-hidden="true" />}
          <span className={k.ok ? '' : 'text-danger-text'}>{k.label}</span>
          <span className="sr-only">{k.ok ? 'packed' : 'missing'}</span>
        </li>
      ))}
    </ul>
  )
}

function PowerWater() {
  const mode = useStore((s) => s.plan.mode)
  const crisis = mode === 'crisis'
  return (
    <div>
      <Row>
        <span className="inline-flex items-center gap-2 text-sm">
          <Zap size={15} className="text-muted" aria-hidden="true" /> Power
        </span>
        <Badge tone={crisis ? 'warn' : 'safe'}>{crisis ? 'May be cut at 6 PM' : 'On'}</Badge>
      </Row>
      <Row>
        <span className="inline-flex items-center gap-2 text-sm">
          <Droplet size={15} className="text-muted" aria-hidden="true" /> Water supply
        </span>
        <Badge tone={crisis ? 'warn' : 'safe'}>{crisis ? 'Store water now' : 'Normal'}</Badge>
      </Row>
    </div>
  )
}

function DeviceStatus() {
  const [battery, setBattery] = useState<number | null>(null)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> }
    nav.getBattery?.().then((b) => setBattery(Math.round(b.level * 100))).catch(() => undefined)
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return (
    <div>
      <Row>
        <span className="inline-flex items-center gap-2 text-sm">
          <BatteryMedium size={15} className="text-muted" aria-hidden="true" /> Battery
        </span>
        <span className="font-mono text-sm tnum">{battery ?? 82}%</span>
      </Row>
      <Row>
        <span className="inline-flex items-center gap-2 text-sm">
          <Wifi size={15} className="text-muted" aria-hidden="true" /> Network
        </span>
        <Badge tone={online ? 'safe' : 'warn'}>{online ? 'Online' : 'Offline, still works'}</Badge>
      </Row>
    </div>
  )
}

function LocalUpdates() {
  return (
    <div>
      {LOCAL_UPDATES.map((u) => (
        <div key={u.time} className="flex gap-3 border-b border-line py-2.5 text-sm last:border-b-0">
          <span className="w-16 shrink-0 font-mono text-xs text-muted tnum">{u.time}</span>
          <span>{u.text}</span>
        </div>
      ))}
    </div>
  )
}

function PastAlerts() {
  return (
    <div>
      {PAST_ALERTS.map((a) => (
        <Row key={a.date}>
          <span className="flex min-w-0 gap-3 text-sm">
            <span className="w-12 shrink-0 font-mono text-xs leading-5 text-muted">{a.date}</span>
            <span className="truncate">{a.text}</span>
          </span>
          <Badge tone={a.level === 'Orange' ? 'warn' : 'neutral'}>{a.level}</Badge>
        </Row>
      ))}
    </div>
  )
}

/* ---------- Crisis ---------- */

function Countdown({ to }: { to: number }) {
  const now = useNow(1000)
  const serverOffset = useStore((s) => s.serverOffset)
  const left = Math.max(0, to - (now + serverOffset))
  const h = Math.floor(left / 3_600_000)
  const m = Math.floor((left % 3_600_000) / 60_000)
  const s = Math.floor((left % 60_000) / 1000)
  const parts = [
    { v: h, l: 'Hours' },
    { v: m, l: 'Minutes' },
    { v: s, l: 'Seconds' },
  ]
  return (
    <div className="flex gap-5 sm:gap-8" role="timer" aria-label={`Landfall in ${h} hours ${m} minutes`}>
      {parts.map((p) => (
        <div key={p.l}>
          <div className="font-mono text-5xl leading-none font-light tnum sm:text-7xl">{String(p.v).padStart(2, '0')}</div>
          <div className="mt-2 text-xs text-muted">{p.l}</div>
        </div>
      ))}
    </div>
  )
}

function SynchronizedISLCuePanel({ shelterName }: { shelterName: string }) {
  const [cueIndex, setCueIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const cues = useMemo(
    () => [
      { sign: 'ALERT', caption: `Cyclone warning: ${CYCLONE.name} (${CYCLONE.windKmh} km/h).` },
      { sign: 'POWER OFF', caption: 'Switch off main electricity before leaving.' },
      { sign: 'LEAVE NOW', caption: `Leave home before ${CYCLONE.leaveBy}.` },
      { sign: 'SHELTER', caption: `Go to ${shelterName}. Sign interpreter on site.` },
    ],
    [shelterName],
  )

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setCueIndex((i) => (i + 1) % cues.length), 3200)
    return () => clearInterval(t)
  }, [playing, cues.length])

  const active = cues[cueIndex]
  return (
    <div className="lg:col-span-2">
      <div className="max-w-md rounded-lg border border-line bg-subtle p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
            <Video size={15} aria-hidden="true" /> Synchronized ISL &amp; Visual Cue
          </span>
          <Button size="sm" variant="ghost" onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-md border border-line bg-surface p-3">
          <span className="flex h-12 min-w-20 shrink-0 items-center justify-center rounded-md bg-danger-soft px-2 font-mono text-xs font-semibold text-danger-text">
            {active.sign}
          </span>
          <p className="text-sm font-medium" aria-live="polite">
            {active.caption}
          </p>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          {cues.map((c, idx) => (
            <button
              key={c.sign}
              type="button"
              aria-label={`Cue ${idx + 1}: ${c.sign}`}
              onClick={() => {
                setPlaying(false)
                setCueIndex(idx)
              }}
              className={`h-2 flex-1 rounded-full transition-colors ${idx === cueIndex ? 'bg-primary' : 'bg-line-strong'}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function CrisisAlert() {
  const { deaf, lowvision, blind, elderly } = useNeeds()
  const alert = useStore((s) => s.alert)
  const plan = useStore((s) => s.plan)
  const [fallback] = useState(() => Date.now() + 40 * 60_000)
  const landfall = alert.active ? alert.landfallAt : fallback
  const shelterName = plan.sub.match(/Go to ([^,]+)/)?.[1] ?? 'the shelter'
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
      <div>
        <Badge tone="danger" className="kavach-pulse">
          <Siren size={13} aria-hidden="true" /> Cyclone warning · {CYCLONE.severity}
        </Badge>
        <h3 className="mt-3 text-2xl font-semibold">{CYCLONE.name}</h3>
        <p className="mt-1 max-w-xl text-base text-muted">
          {elderly ? 'A big storm is coming. Leave your house now.' : `Landfall expected near the ${TOWN.name} coast. Winds up to ${CYCLONE.windKmh} km/h. Leave by ${CYCLONE.leaveBy}.`}
        </p>
        {(lowvision || blind || elderly) && (
          <Button className="mt-3" onClick={() => readAloud(`${plan.headline}. ${plan.sub}`)}>
            <Volume2 size={16} aria-hidden="true" /> Read aloud
          </Button>
        )}
      </div>
      <div>
        <p className="mb-2 text-sm text-muted">Landfall in</p>
        <Countdown to={landfall} />
      </div>
      {deaf && <SynchronizedISLCuePanel shelterName={shelterName} />}
    </div>
  )
}

function DoThisNow() {
  const { elderly, lowvision } = useNeeds()
  const plan = useStore((s) => s.plan)
  const done = useStore((s) => s.doneItems)
  const markDone = useStore((s) => s.markDone)
  const nextStep = useStore((s) => s.nextStep)
  const key = plan.intent === 'emergency_help' ? 'emergency_help' : 'cyclone_evacuation'
  const items = DO_THIS_NOW[key]
  const readAll = () => readAloud(items.map((x, i) => `${i + 1}. ${elderly ? x.simple : x.text}.`).join(' '))

  if (elderly) {
    const i = items.findIndex((_, idx) => !done.includes(idx))
    const cur = i === -1 ? null : items[i]
    return (
      <div>
        {cur ? (
          <>
            <p className="text-sm text-muted">
              Step {i + 1} of {items.length}
            </p>
            <p className="mt-2 text-3xl font-semibold">{cur.simple}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button variant="primary" size="xl" onClick={() => markDone(i)}>
                <Check size={24} aria-hidden="true" /> Done
              </Button>
              <Button size="xl" onClick={() => readAloud(cur.simple)}>
                <Volume2 size={24} aria-hidden="true" /> Read
              </Button>
            </div>
          </>
        ) : (
          <p className="text-2xl font-semibold text-safe">All done. Go to the shelter now.</p>
        )}
      </div>
    )
  }

  return (
    <div>
      <ol className="space-y-2">
        {items.map((x, i) => {
          const on = done.includes(i)
          return (
            <li key={x.text}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => markDone(i)}
                className={`flex w-full items-center gap-4 rounded-lg border border-line px-4 py-3 text-left transition-colors hover:bg-subtle ${lowvision ? 'text-2xl' : 'text-lg'}`}
              >
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-sm ${on ? 'bg-safe text-white' : 'bg-subtle'}`}>
                  {on ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : i + 1}
                </span>
                <span className={on ? 'text-muted line-through' : 'font-medium'}>{x.text}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" size="lg" onClick={nextStep}>
          Next step
        </Button>
        <Button size="lg" onClick={readAll}>
          <Volume2 size={16} aria-hidden="true" /> Read aloud
        </Button>
      </div>
    </div>
  )
}

export function WidgetBody({ id, size }: { id: WidgetId; size: Size }) {
  switch (id) {
    case 'ready_score':
      return <ReadyScore />
    case 'alerts':
      return <Alerts />
    case 'weather':
      return <Weather />
    case 'shelters':
      return <Shelters size={size} />
    case 'route_map':
      return <RouteMap />
    case 'checklist':
      return <Checklist />
    case 'transport':
      return <Transport />
    case 'my_location':
      return <MyLocation />
    case 'family':
      return <Family />
    case 'contacts':
      return <Contacts />
    case 'helplines':
      return <Helplines />
    case 'neighbours':
      return <Neighbours />
    case 'medical_card':
      return <MedicalCard />
    case 'sos':
      return <SOS size={size} />
    case 'medicines':
      return <Medicines />
    case 'kit':
      return <Kit />
    case 'power_water':
      return <PowerWater />
    case 'device_status':
      return <DeviceStatus />
    case 'local_updates':
      return <LocalUpdates />
    case 'past_alerts':
      return <PastAlerts />
    case 'crisis_alert':
      return <CrisisAlert />
    case 'do_this_now':
      return <DoThisNow />
  }
}
