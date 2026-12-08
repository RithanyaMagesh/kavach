import type { VercelRequest, VercelResponse } from '@vercel/node'

/*
  Vercel serverless route: POST /api/plan
  Turns the user's words + context into a layout plan (JSON only).

  Environment variables (set in Vercel, never in the repo):
    LLM_API_KEY   required
    LLM_BASE_URL  optional, any OpenAI-compatible endpoint (default https://api.openai.com/v1)
    LLM_MODEL     optional, model name for that endpoint
  Also set VITE_AI_PLANNER=on so the frontend calls this route.
*/

const SYSTEM = `You plan the layout of Kavach, a disaster safety website for people with and without disabilities.
Given the user's words, their context and the available widgets, return JSON only:
{"steps":[{"id":"short_id","label":"Step label"}],"widgets":[{"id":"widget_id","step":"short_id","priority":0.0-1.0,"size":"sm|md|lg|xl|full"}],"reason":"One or two plain sentences telling the user why the screen looks like this."}
Rules:
- Use only widget ids from the list. 2 to 5 steps, in the order the user should act.
- Urgency "critical": at most 6 widgets, always include sos and do_this_now, highest priorities first.
- Phones: at most 3 widgets in a crisis. Low vision or elderly: fewer, larger widgets.
- Wheelchair users: prefer shelters, route_map and transport. Deaf users: never rely on calls or sound.
- The reason is written to the user, in plain words, no jargon.`

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const key = process.env.LLM_API_KEY
  if (!key) return res.status(501).json({ error: 'AI planner not configured' })

  const base = process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1'
  const model = process.env.LLM_MODEL ?? 'gpt-4o-mini'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const r = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM },
          {
            role: 'user',
            content: JSON.stringify({
              userSaid: String(body?.query ?? '').slice(0, 300),
              context: body?.context ?? {},
              rulesEnginePlan: body?.basePlan ?? {},
              widgets: body?.widgets ?? [],
            }),
          },
        ],
      }),
    })
    if (!r.ok) return res.status(502).json({ error: 'LLM request failed' })
    const data = await r.json()
    const text = data?.choices?.[0]?.message?.content ?? '{}'
    return res.status(200).json(JSON.parse(text))
  } catch {
    return res.status(500).json({ error: 'Planner error' })
  } finally {
    clearTimeout(timer)
  }
}
