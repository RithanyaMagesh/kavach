import type { IntentId, IntentMatch } from './types'

interface WeightedTerm {
  term: string
  weight: number
}

const RULES: { intent: IntentId; terms: WeightedTerm[] }[] = [
  {
    intent: 'emergency_help',
    terms: [
      { term: 'water is entering', weight: 3.4 },
      { term: 'water entering', weight: 3.2 },
      { term: 'water inside', weight: 3.0 },
      { term: 'help me', weight: 2.8 },
      { term: 'trapped', weight: 2.8 },
      { term: 'drowning', weight: 3.0 },
      { term: 'drown', weight: 2.6 },
      { term: 'flooding', weight: 2.4 },
      { term: 'flood', weight: 2.1 },
      { term: 'rising water', weight: 2.6 },
      { term: 'rising', weight: 1.5 },
      { term: 'stuck', weight: 2.0 },
      { term: 'sos', weight: 2.8 },
      { term: 'rescue', weight: 2.5 },
      { term: 'injured', weight: 2.6 },
      { term: 'emergency', weight: 2.2 },
      { term: 'roof', weight: 1.7 },
    ],
  },
  {
    intent: 'cyclone_evacuation',
    terms: [
      { term: 'leave now', weight: 3.0 },
      { term: 'leave home', weight: 2.8 },
      { term: 'cyclone', weight: 2.5 },
      { term: 'evacuate', weight: 2.6 },
      { term: 'evacuation', weight: 2.6 },
      { term: 'landfall', weight: 2.4 },
      { term: 'storm', weight: 2.0 },
      { term: 'siren', weight: 2.0 },
      { term: 'warning', weight: 1.7 },
      { term: 'alert', weight: 1.6 },
      { term: 'wind', weight: 1.4 },
    ],
  },
  {
    intent: 'find_shelter',
    terms: [
      { term: 'where can i go', weight: 3.0 },
      { term: 'where should i go', weight: 3.0 },
      { term: 'safe place', weight: 2.7 },
      { term: 'step-free', weight: 2.4 },
      { term: 'step free', weight: 2.4 },
      { term: 'shelter', weight: 2.5 },
      { term: 'wheelchair', weight: 2.2 },
      { term: 'nearest', weight: 1.8 },
      { term: 'route', weight: 2.0 },
      { term: 'reach', weight: 1.5 },
      { term: 'directions', weight: 2.0 },
      { term: 'map', weight: 1.7 },
    ],
  },
  {
    intent: 'family_check',
    terms: [
      { term: 'is everyone safe', weight: 3.0 },
      { term: 'check on', weight: 2.4 },
      { term: 'family', weight: 2.6 },
      { term: 'amma', weight: 2.3 },
      { term: 'appa', weight: 2.3 },
      { term: 'paati', weight: 2.3 },
      { term: 'mother', weight: 2.1 },
      { term: 'father', weight: 2.1 },
      { term: 'brother', weight: 2.0 },
      { term: 'sister', weight: 2.0 },
      { term: 'grandma', weight: 2.1 },
      { term: 'parents', weight: 2.1 },
      { term: 'kids', weight: 2.0 },
      { term: 'children', weight: 2.0 },
      { term: 'safe', weight: 1.3 },
    ],
  },
  {
    intent: 'medical_card',
    terms: [
      { term: 'medical card', weight: 3.0 },
      { term: 'blood group', weight: 2.8 },
      { term: 'allergies', weight: 2.6 },
      { term: 'allergy', weight: 2.4 },
      { term: 'medical', weight: 2.2 },
      { term: 'blood', weight: 2.0 },
      { term: 'accessibility needs', weight: 2.4 },
    ],
  },
  {
    intent: 'prepare',
    terms: [
      { term: 'monsoon', weight: 2.4 },
      { term: 'checklist', weight: 2.6 },
      { term: 'prepare', weight: 2.4 },
      { term: 'ready', weight: 1.9 },
      { term: 'medicines', weight: 2.2 },
      { term: 'medicine', weight: 2.2 },
      { term: 'tablets', weight: 2.0 },
      { term: 'supplies', weight: 2.1 },
      { term: 'kit', weight: 2.0 },
      { term: 'pack', weight: 1.8 },
      { term: 'bag', weight: 1.6 },
      { term: 'stock', weight: 1.6 },
    ],
  },
  {
    intent: 'home',
    terms: [
      { term: 'overview', weight: 2.4 },
      { term: 'dashboard', weight: 2.4 },
      { term: 'home', weight: 2.2 },
      { term: 'everything', weight: 1.8 },
      { term: 'normal', weight: 1.8 },
      { term: 'reset', weight: 1.8 },
      { term: 'back', weight: 1.4 },
    ],
  },
]

export function detectIntent(text: string): IntentMatch {
  const q = ` ${text.toLowerCase().replace(/[^a-z0-9\s'-]/g, ' ').replace(/\s+/g, ' ').trim()} `
  let best: IntentMatch = { intent: 'home', confidence: 0.32, matched: [], understood: false, score: 0 }

  for (const rule of RULES) {
    const matched: string[] = []
    let rawScore = 0
    for (const item of rule.terms) {
      if (q.includes(` ${item.term} `)) {
        matched.push(item.term)
        rawScore += item.weight
      }
    }
    if (matched.length === 0) continue

    // Logistic-like saturation from weighted score so confidence reflects signal strength without fake 0.99s.
    const confidence = Number(Math.min(0.94, 0.45 + 0.49 * (1 - Math.exp(-rawScore / 3.2))).toFixed(2))
    if (rawScore > best.score || (rawScore === best.score && confidence > best.confidence)) {
      best = {
        intent: rule.intent,
        confidence,
        matched,
        understood: rawScore >= 1.5,
        score: Number(rawScore.toFixed(2)),
      }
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
  medical_card: 'Medical card',
}

export const SUGGESTIONS: { text: string; intent: IntentId }[] = [
  { text: 'Prepare for the monsoon', intent: 'prepare' },
  { text: 'Find a shelter I can reach', intent: 'find_shelter' },
  { text: 'Is my family safe?', intent: 'family_check' },
  { text: 'Water is entering my house', intent: 'emergency_help' },
]
