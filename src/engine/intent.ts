import type { IntentId } from './types'

export interface IntentResult {
  intent: IntentId
  confidence: number
  matched: string[]
  understood: boolean
}

const RULES: { intent: IntentId; words: string[] }[] = [
  {
    intent: 'emergency_help',
    words: ['water is entering', 'water entering', 'flood', 'flooding', 'trapped', 'stuck', 'drown', 'rising', 'sos', 'help me', 'rescue', 'injured', 'emergency', 'water inside', 'roof'],
  },
  {
    intent: 'cyclone_evacuation',
    words: ['cyclone', 'storm', 'landfall', 'evacuate', 'evacuation', 'leave now', 'leave home', 'wind', 'siren', 'warning', 'alert'],
  },
  {
    intent: 'find_shelter',
    words: ['shelter', 'safe place', 'where can i go', 'where should i go', 'reach', 'route', 'nearest', 'wheelchair', 'step-free', 'step free', 'go to'],
  },
  {
    intent: 'family_check',
    words: ['family', 'amma', 'appa', 'mother', 'father', 'brother', 'sister', 'grandma', 'paati', 'parents', 'kids', 'children', 'is everyone', 'check on'],
  },
  {
    intent: 'prepare',
    words: ['prepare', 'monsoon', 'ready', 'kit', 'checklist', 'pack', 'bag', 'stock', 'medicine', 'medicines', 'tablets', 'supplies'],
  },
  {
    intent: 'home',
    words: ['home', 'overview', 'dashboard', 'everything', 'normal', 'reset', 'back'],
  },
]

export function detectIntent(text: string): IntentResult {
  const q = ` ${text.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ')} `
  let best: IntentResult = { intent: 'home', confidence: 0.4, matched: [], understood: false }
  for (const rule of RULES) {
    const matched = rule.words.filter((w) => q.includes(` ${w} `) || q.includes(` ${w}`))
    if (matched.length === 0) continue
    const longest = Math.max(...matched.map((m) => m.split(' ').length))
    const score = Math.min(0.97, 0.66 + matched.length * 0.09 + (longest - 1) * 0.06)
    if (score > best.confidence || (!best.understood && matched.length > 0)) {
      best = { intent: rule.intent, confidence: Number(score.toFixed(2)), matched, understood: true }
    }
  }
  return best
}

export const INTENT_LABEL: Record<IntentId, string> = {
  home: 'Overview',
  cyclone_evacuation: 'Cyclone evacuation',
  emergency_help: 'Get help now',
  find_shelter: 'Find a shelter',
  family_check: 'Family check-in',
  prepare: 'Prepare',
}

export const SUGGESTIONS: { text: string; intent: IntentId }[] = [
  { text: 'Prepare for the monsoon', intent: 'prepare' },
  { text: 'Find a shelter I can reach', intent: 'find_shelter' },
  { text: 'Is my family safe?', intent: 'family_check' },
  { text: 'Water is entering my house', intent: 'emergency_help' },
]
