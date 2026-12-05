// The shared reverb is the first thing to go when the sound starves (the owner, 2026-12-05: "Only when it
// starves"). On a hot Pixel 4a the reverb's work was what the phone could not do in real time; without it the
// sound held (_meta/performance-audit.md). The browser's own count of gaps says when the speaker went
// silent for want of sound (AudioContext.playbackStats, in Chrome; elsewhere there is none, and nothing
// changes). A device that keeps up keeps its reverb.

export const STARVE_WATCH = {
  window: 3,       // seconds of sound looked at together…
  starved: 0.15,   // …and this much silence for want of sound in them, 5%, switches the reverb off. Heard as broken
                   // sound; a cool Pixel 4a had none, a hot one 70–90% with the reverb
  settle: 3,       // the first seconds after the sound starts are not judged: the music loads and builds its instruments.
                   // Later runs are judged from their first moment, so a reverb that comes back on a hot phone goes again at once
}

export interface StarveWatch {
  /** Once per frame, with the real time since the frame before and the context's gap totals (null where none are counted). */
  frame(dt: number, stats: { underrunDuration: number } | null): void
  /** True once the sound has starved in this run. It stays so until `reset`, so the sound does not change back and forth. */
  readonly starving: boolean
  /** A new run: judge afresh, from its first moment. */
  reset(): void
}

export function createStarveWatch(): StarveWatch {
  let now = 0, starving = false, settled = false
  let seen: [number, number][] = []   // [run time, seconds starved so far]
  return {
    get starving() { return starving },
    reset() { now = 0; starving = false; seen = [] },
    frame(dt, stats) {
      if (starving || !(dt > 0) || !stats) return
      const total = Number(stats.underrunDuration)
      if (!Number.isFinite(total)) return
      now += dt
      if (!settled && now <= STARVE_WATCH.settle) { seen = [[now, total]]; return }
      settled = true
      seen.push([now, total])
      while (seen.length > 1 && seen[1][0] <= now - STARVE_WATCH.window) seen.shift()
      if (total - seen[0][1] >= STARVE_WATCH.starved) { starving = true; seen = [] }
    },
  }
}
