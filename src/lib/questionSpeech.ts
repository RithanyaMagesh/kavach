import type { Need } from '../engine/types'
import { speakSync } from './senses'

export interface QuestionOption {
  key: string
  patch: Partial<Record<Need, boolean>>
  label: string
  detail: string
  isSelected: (answers: Record<Need, boolean>) => boolean
}

export interface QuestionItem {
  id: string
  prompt: string
  options: QuestionOption[]
}

export const QUESTIONS: QuestionItem[] = [
  {
    id: 'hearing',
    prompt: 'If an emergency siren sounds right now, how should Kavach get your attention?',
    options: [
      {
        key: 'sound',
        patch: { deaf: false },
        label: 'Sound & visual alert (Standard)',
        detail: 'Plays an audible tone alongside on-screen warnings and call buttons.',
        isSelected: (a) => !a.deaf,
      },
      {
        key: 'deaf',
        patch: { deaf: true },
        label: 'Visual light pulse, vibration & live captions (Deaf / Hard of hearing)',
        detail: 'No siren audio. Uses pulsing screen border, vibration, visual cues, and Text SOS.',
        isSelected: (a) => a.deaf,
      },
    ],
  },
  {
    id: 'vision',
    prompt: 'How do you read or navigate best when stressed or outdoors?',
    options: [
      {
        key: 'standard',
        patch: { lowvision: false, blind: false },
        label: 'Standard text & dark crisis screen',
        detail: 'Balanced multi-column grid with standard typography.',
        isSelected: (a) => !a.lowvision && !a.blind,
      },
      {
        key: 'lowvision',
        patch: { lowvision: true, blind: false },
        label: 'Extra-large text, daylight high-contrast & read aloud (Low vision)',
        detail: 'Single-column layout, larger font scale, and spoken alerts.',
        isSelected: (a) => a.lowvision && !a.blind,
      },
      {
        key: 'blind',
        patch: { lowvision: false, blind: true },
        label: 'Audio-first narration & screen-reader linear layout (Blind / Screen reader)',
        detail: 'Spoken emergency briefings, text turn-by-turn route cues, and single-column structure.',
        isSelected: (a) => a.blind,
      },
    ],
  },
  {
    id: 'mobility',
    prompt: 'Do you need step-free routes and accessible transport?',
    options: [
      {
        key: 'any',
        patch: { wheelchair: false },
        label: 'Any safe route & shelter',
        detail: 'Shows all nearby open shelters including footbridge routes.',
        isSelected: (a) => !a.wheelchair,
      },
      {
        key: 'wheelchair',
        patch: { wheelchair: true },
        label: 'Step-free shelters, ramps & accessible transport only (Wheelchair / Mobility aid)',
        detail: 'Filters out stairs, promotes van pickup, and enlarges touch targets to 48px+.',
        isSelected: (a) => a.wheelchair,
      },
    ],
  },
  {
    id: 'pacing',
    prompt: 'During an emergency, how much information do you want on screen at once?',
    options: [
      {
        key: 'full',
        patch: { elderly: false },
        label: 'Full escape plan (all active steps + map)',
        detail: 'Displays all active evacuation steps and shelter details together.',
        isSelected: (a) => !a.elderly,
      },
      {
        key: 'elderly',
        patch: { elderly: true },
        label: 'One simple instruction at a time with big Done & Next buttons (Simplified / Elderly)',
        detail: 'Plain wording with one step visible at a time.',
        isSelected: (a) => a.elderly,
      },
    ],
  },
]

export function buildQuestionSpeech(stepIndex: number, q: QuestionItem): string {
  const opts = q.options.map((o, i) => `Press ${i + 1} for ${o.label}.`).join(' ')
  return `Question ${stepIndex + 1} of 4. ${q.prompt} ${opts}`
}

let lastSyncSpoken: { step: number; at: number } = { step: -1, at: 0 }

export function speakQuestionSync(stepIndex: number, force = false): boolean {
  const q = QUESTIONS[stepIndex]
  if (!q) return false
  const ok = speakSync(buildQuestionSpeech(stepIndex, q), { rate: 1.0, force })
  if (ok) lastSyncSpoken = { step: stepIndex, at: Date.now() }
  return ok
}

export function wasJustSpokenSync(stepIndex: number): boolean {
  return lastSyncSpoken.step === stepIndex && Date.now() - lastSyncSpoken.at < 600
}
