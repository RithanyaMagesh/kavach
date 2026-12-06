import { z } from 'zod'
import { ALL_WIDGETS, REGISTRY } from './registry'
import type { LayoutPlan, PlanContext, WidgetId } from './types'

/*
  Optional AI refinement. The rules engine always answers first, instantly.
  If VITE_AI_PLANNER=on and the /api/plan route is deployed with an LLM key,
  the AI may reorder and reprioritise widgets. Its answer is validated, and
  safety and accessibility rules are re-applied in code afterwards.
*/

export const aiEnabled = import.meta.env.VITE_AI_PLANNER === 'on'

const WidgetIdSchema = z.enum(ALL_WIDGETS as [WidgetId, ...WidgetId[]])

const AiSchema = z.object({
  steps: z.array(z.object({ id: z.string().min(1).max(24), label: z.string().min(1).max(40) })).min(1).max(5),
  widgets: z
    .array(
      z.object({
        id: WidgetIdSchema,
        step: z.string().min(1).max(24),
        priority: z.number().min(0).max(1),
        size: z.enum(['sm', 'md', 'lg', 'xl', 'full']),
      }),
    )
    .min(1)
    .max(20),
  reason: z.string().min(1).max(400),
})

export async function refineWithAI(base: LayoutPlan, query: string, ctx: PlanContext): Promise<LayoutPlan | null> {
  if (!aiEnabled) return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4500)
  try {
    const res = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query,
        context: {
          device: ctx.device,
          width: ctx.width,
          profile: ctx.profile,
          needs: ctx.prefs.needs,
          alertActive: ctx.alertActive,
          urgency: base.urgency,
        },
        basePlan: { intent: base.intent, steps: base.steps, widgets: base.widgets },
        widgets: ALL_WIDGETS.map((id) => ({ id, title: REGISTRY[id].title, tags: REGISTRY[id].tags })),
      }),
    })
    if (!res.ok) return null
    const parsed = AiSchema.safeParse(await res.json())
    if (!parsed.success) return null
    const ai = parsed.data

    // Re-apply the rules the AI is not allowed to break.
    const stepIds = new Set(ai.steps.map((s) => s.id))
    let widgets = ai.widgets.filter((x, i, arr) => stepIds.has(x.step) && arr.findIndex((y) => y.id === x.id) === i)
    const maxCount = base.widgets.length
    for (const safe of base.widgets.filter((x) => REGISTRY[x.id].safety)) {
      if (!widgets.some((x) => x.id === safe.id)) widgets.unshift({ ...safe, step: ai.steps[0].id })
    }
    widgets = widgets.slice(0, Math.max(maxCount, 3))
    if (ctx.profile === 'lowvision') widgets = widgets.map((x) => ({ ...x, size: 'full' }))
    const shown = new Set(widgets.map((x) => x.id))

    return {
      ...base,
      steps: ai.steps.filter((s) => widgets.some((x) => x.step === s.id)),
      widgets,
      hidden: ALL_WIDGETS.filter((id) => !shown.has(id)),
      reason: ai.reason,
      source: 'ai',
      createdAt: Date.now(),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
