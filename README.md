# Kavach

A disaster safety website that rebuilds its own interface around what you're trying to do, how urgent it is, the screen you're on and how you see, hear and move.

Built for SNH'26, problem statement **SNH-WD-02: WebMorph, Interfaces That Reconfigure Around User Intent**.

> Hackathon prototype. The town (Kadalpuram), Cyclone Vela, shelters, people and messages are all simulated. In a real emergency, call 112.

## The problem

When a cyclone or flood comes, warnings are loud sirens and busy screens. That fails the people who need them most:

- In a sudden disaster, only 20% of people with disabilities can evacuate immediately without difficulty, and 6% cannot evacuate at all ([UN survey](https://news.un.org/en/node/452852)).
- With enough warning time, that 20% almost doubles to 38% ([UN DESA](https://www.un.org/en/development/desa/news/social/disasters.html)).
- A warning delivered only through sound leaves a deaf person uninformed ([Mongabay](https://news.mongabay.com/2026/09/when-climate-related-hazards-rise-so-do-barriers-for-people-with-disabilities/)).
- India has about 28.6 million people with disabilities facing more frequent disasters ([Mongabay India](https://india.mongabay.com/2025/08/is-indias-disaster-preparedness-inclusive-enough/)).
- Three cyclones hit India's east coast in under a month in late 2026; about 3.72 lakh people were evacuated for Cyclone Akvan alone ([Down To Earth](https://www.downtoearth.org.in/natural-disasters/odisha-escapes-major-damage-as-cyclone-akvan-makes-landfall)).

## What Kavach does

On a normal day it's a calm safety home with 20 widgets. When an alert arrives, or you say what's happening, the whole interface restructures: what's shown, in what order, how big, how you navigate and which controls you get.

Try it:

1. Click **Simulate cyclone alert**. The screen switches to crisis mode: alert and countdown, then "Do this now", then the shelter and route, then help.
2. Switch **View as** to **Deaf** (or select Deaf in the 4-question setup): the siren becomes a full-screen visual alert with vibration, a synchronized visual cue & live-caption guidance panel (structured to host ISL video streams in production), and every call button becomes text.
3. Switch to **Wheelchair**: only step-free shelters and routes, and accessible transport appears.
4. Switch to **Elderly** or **Low vision**: fewer, larger widgets, simple words, one step at a time, read aloud.
5. Narrow the window to phone width: crisis mode shrinks to the alert, the next step and a fixed SOS button.
6. Type "Water is entering my house", "Find a shelter I can reach" or "Is my family safe?".
7. In the overview, click **Route** on two shelters: Kavach infers you're planning to evacuate and offers to switch.

## PS 2 checklist

| Expected output | Where it is |
| --- | --- |
| Intent detection | Command bar (type or speak) and alerts. Chips show intent, confidence, urgency and source. Behaviour-based inference card. |
| Dynamic UI generation | Each change produces a **layout plan** (JSON) that the renderer draws. Open **Layout plan** to see it. |
| Component prioritization | Every widget has a priority; device, profile and urgency decide how many survive. |
| Task-specific navigation | The sidebar becomes the task's steps (What's happening, Do this now, Go here, Get help). |
| Real-time interface transformation | Calm-to-crisis switch, theme change and animated rearrangement, plus a "blueprint reveal" that shows the plan becoming the UI. |
| User feedback and adaptation | Pin, hide, "Was this helpful?", saved needs. All persist and change future layouts. Action trail in the Layout plan panel. |

Inputs the interface adapts to: task, device, available screen space, interaction history, urgency, user workflow and accessibility requirements.

## How it works

```
User words / alert / behaviour
        │
        ▼
Intent detection (src/engine/intent.ts)
        │
        ▼
Rules planner (src/engine/planner.ts) ──► optional AI refinement (src/engine/aiPlanner.ts → /api/plan)
        │                                        │  validated with Zod, safety rules re-applied in code
        ▼                                        ▼
Layout plan JSON: steps, widgets (id, step, priority, size), hidden, reason
        │
        ▼
Profile + device rules applied in code (deaf, wheelchair, low vision, elderly; phone, tablet, desktop)
        │
        ▼
Renderer (src/components/Dashboard.tsx) with Motion layout animations
        │
        ▼
Feedback (pin, hide, rate, saved needs) ──► stored, fed into the next plan
```

Design rule: **an emergency screen never waits for an AI.** The rules planner answers instantly; the AI planner can only refine.

## Run it

```bash
npm install
npm run dev
```

Build: `npm run build` (output in `dist/`).

## Deployment

- **Frontend (`/`)**: Deploys as a static Vite SPA on **Vercel** (set `VITE_API_URL` if connecting to a live backend; works 100% offline when unset).
- **Backend (`/server`)**: Runs as a long-lived Node.js + Fastify + SSE service on **Render / Railway / Fly.io** connected to **Neon / Lakebase Postgres** (`DATABASE_URL`, `ADMIN_TOKEN`, `FRONTEND_ORIGIN`, `PORT`). The static Control Room is served at `/admin/`.

## Optional AI planner

The app works fully without an AI key. To let an LLM refine layouts, deploy to Vercel and set:

| Variable | Value |
| --- | --- |
| `VITE_AI_PLANNER` | `on` |
| `LLM_API_KEY` | your key (never commit it) |
| `LLM_BASE_URL` | any OpenAI-compatible endpoint, for example `https://api.openai.com/v1` |
| `LLM_MODEL` | a model available at that endpoint |

The route is `api/plan.ts`.

## Accessibility

- Automated check built in: press `Shift+D` to open Demo controls and click **Run axe-core**. Landing, Questionnaire, Calm, Crisis, Deaf, Blind, and Multi-Need screens pass with 0 violations.
- The deaf alert pulses once per second, under the 3 flashes per second limit (WCAG 2.3.1).
- Respects `prefers-reduced-motion`.
- Keyboard: `/` focus the command bar, `N` next step, `S` send SOS in a crisis.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Zustand, Zod, Sonner, Lucide, Inter and Geist Mono, axe-core. UI follows the [no-slop-ui](https://github.com/LeoStehlik/no-slop-ui) rules.
