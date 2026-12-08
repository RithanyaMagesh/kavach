/* Sound, speech and vibration, each guarded because browser support varies. */

let speechMuted = false

export function isSpeechMuted(): boolean {
  return speechMuted
}

export function setSpeechMuted(muted: boolean) {
  speechMuted = muted
  if (muted) stopSpeaking()
}

export function speakSync(text: string, opts?: { rate?: number; force?: boolean }): boolean {
  if (speechMuted && !opts?.force) return false
  try {
    const synth = window.speechSynthesis
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false
    synth.cancel()
    if (synth.paused) synth.resume()
    const u = new SpeechSynthesisUtterance(text)
    u.rate = opts?.rate ?? 1.0
    u.lang = 'en-IN'
    const voices = synth.getVoices()
    const enVoice = voices.find((v) => v.lang.startsWith('en-IN')) ?? voices.find((v) => v.lang.startsWith('en'))
    if (enVoice) u.voice = enVoice
    synth.speak(u)
    return true
  } catch {
    return false
  }
}

export function speakText(text: string, opts?: { rate?: number; force?: boolean }): boolean {
  if (speechMuted && !opts?.force) return false
  try {
    const synth = window.speechSynthesis
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return false
    const wasBusy = synth.speaking || synth.pending
    if (wasBusy) synth.cancel()
    if (synth.paused) synth.resume()

    const run = () => {
      try {
        const u = new SpeechSynthesisUtterance(text)
        u.rate = opts?.rate ?? 1.0
        u.lang = 'en-IN'
        const voices = synth.getVoices()
        const enVoice = voices.find((v) => v.lang.startsWith('en-IN')) ?? voices.find((v) => v.lang.startsWith('en'))
        if (enVoice) u.voice = enVoice
        synth.speak(u)
      } catch {
        /* ignore */
      }
    }

    if (wasBusy) {
      setTimeout(run, 40)
    } else {
      run()
    }
    return true
  } catch {
    return false
  }
}

export function speak(text: string, opts?: { force?: boolean }): boolean {
  return speakText(text, { rate: 0.94, force: opts?.force })
}

export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* ignore */
  }
}

export interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error?: string }) => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function vibrate(pattern: number[]) {
  try {
    return typeof navigator.vibrate === 'function' ? navigator.vibrate(pattern) : false
  } catch {
    return false
  }
}

let audioUnlocked = false

export function unlockAudio() {
  if (audioUnlocked) return
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined)
    }
    const buf = ctx.createBuffer(1, 1, 22050)
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.connect(ctx.destination)
    src.start(0)
    src.onended = () => ctx.close().catch(() => undefined)
    audioUnlocked = true
  } catch {
    /* ignore */
  }
}

export function unlockSenses() {
  unlockAudio()
  vibrate([15])
}

export function siren(seconds = 1.6) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    gain.gain.value = 0.06
    osc.connect(gain).connect(ctx.destination)
    const t0 = ctx.currentTime
    for (let i = 0; i < seconds * 2; i++) osc.frequency.setValueAtTime(i % 2 ? 880 : 660, t0 + i * 0.5)
    osc.start(t0)
    osc.stop(t0 + seconds)
    osc.onended = () => ctx.close()
  } catch {
    /* ignore */
  }
}

export function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

export function clock(t: number) {
  return new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}
