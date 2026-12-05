import type { Audio } from './player'
import { MASTER } from './sounds'
import { createSynth } from './synth'

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext }

const contextClass = (): typeof AudioContext | undefined =>
  typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as AudioWindow).webkitAudioContext

/** True where the browser can play sound at all; elsewhere there is no mute control to show. */
export const hasWebAudio = (): boolean => !!contextClass()

/**
 * How small an audio buffer to ask for. The smallest answers quickest but any late delivery is heard as a gap;
 * measured on a Pixel 9 Pro (2026-12-05) the smallest had gaps 1–5% of the time and 'balanced' (20 ms there) none.
 * The iPhone and desktops had no gaps to cure and keep the smallest. See _meta/performance-audit.md.
 */
export const latencyFor = (userAgent: string): AudioContextLatencyCategory => /Android/i.test(userAgent) ? 'balanced' : 'interactive'

/** The browser's audio output, with the overall loudness in front of it. */
export function createWebAudio(): Audio | null {
  const AC = contextClass()
  if (!AC) return null
  const ctx = new AC({ latencyHint: latencyFor(typeof navigator === 'undefined' ? '' : navigator.userAgent) })
  const master = ctx.createGain()
  master.gain.value = MASTER
  master.connect(ctx.destination)
  // Stopped by something else: it has run, and is not running now ('suspended', or Safari's 'interrupted'),
  // and the game is neither starting it nor has paused it itself (the page hidden).
  let ran = ctx.state === 'running', ours = false
  ctx.addEventListener('statechange', () => { if (ctx.state === 'running') { ran = true; ours = false } })
  return {
    synth: createSynth(ctx, master),
    resume: () => { ours = true; ctx.resume().catch(() => {}).finally(() => { ours = false }) },
    suspend: () => { ours = true; ctx.suspend().catch(() => {}) },
    stopped: () => ran && !ours && ctx.state !== 'running',
    context: ctx,
  }
}
