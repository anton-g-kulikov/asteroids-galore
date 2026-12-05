import type { EffectsOut } from '../src/audio/player'
import { latencyFor } from '../src/audio/webAudio'
import type { createMusicEngine } from '../src/music/engine'

// The game's music engine and sound effects for the website's pages, loaded on the first tap that needs them.

export type Engine = ReturnType<typeof createMusicEngine>
export interface Sound { engine: Engine; fx: EffectsOut; context: AudioContext }

let loading: Promise<Sound> | null = null

/**
 * The music and the sound effects on one audio context. Call it inside a tap: the context is made and
 * resumed there, so the browser lets it play. Tone.js and the engine load once, on the first call.
 */
export function loadSound(): Promise<Sound> {
  if (loading) return loading
  const AC = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  const context = new AC({ latencyHint: latencyFor(navigator.userAgent) })
  void context.resume()
  loading = Promise.all([import('../src/music/engine'), import('../src/music/effects')]).then(([m, f]) => {
    const engine = m.createMusicEngine(context)
    engine.setOn(true)
    const fx = f.createEffects(context, (t, hold) => engine.duckBass(t, hold))
    fx.setOn?.(true)
    // the page out of sight: the sound stops with it, and goes on when it is back
    document.addEventListener('visibilitychange', () => { void (document.hidden ? context.suspend() : context.resume()) })
    return { engine, fx, context }
  })
  loading.catch(() => { loading = null })
  return loading
}
