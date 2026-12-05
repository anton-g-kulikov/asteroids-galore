// When the sound starves, the music steps down, one stage at a time (the owner, 2026-12-05: "Only when it
// starves", then "Yes, ship it" for the pad). On a hot Pixel 4a the shared reverb's work was what the phone could
// not do in real time; with it gone, the pad's chorus was most of what was left (_meta/performance-audit.md).
// The browser's own count of gaps says when the speaker went silent for want of sound
// (AudioContext.playbackStats, in Chrome; elsewhere there is none, and nothing changes). A device that keeps
// up keeps the whole sound.

export const STARVE_WATCH = {
  window: 3,       // seconds of sound looked at together…
  starved: 0.15,   // …and this much silence for want of sound in them, 5%, takes the next stage. Heard as broken
                   // sound; a cool Pixel 4a had none, a hot one 70–90% with the reverb
  settle: 3,       // the first seconds after the sound starts are not judged: the music loads and builds its instruments.
                   // Later runs are judged from their first moment, so a reverb that comes back on a hot phone goes again at once
  after: 1.5,      // after a stage, this long is not judged: the reverb's fade and cut (1.05 s) are still working
  stages: 2,       // 1: the reverb steps down; 2: the pad goes to one plain saw without its chorus
}

export interface StarveWatch {
  /** Once per frame, with the real time since the frame before and the context's gap totals (null where none are counted). */
  frame(dt: number, stats: { underrunDuration: number } | null): void
  /** How far the sound has stepped down in this run: 0 not at all, up to STARVE_WATCH.stages. It only grows until `reset`. */
  readonly stage: number
  /** A new run: the whole sound again, judged afresh from its first moment. */
  reset(): void
}

export function createStarveWatch(): StarveWatch {
  let now = 0, stage = 0, settled = false, quietUntil = 0
  let seen: [number, number][] = []   // [run time, seconds starved so far]
  return {
    get stage() { return stage },
    reset() { now = 0; stage = 0; seen = []; quietUntil = 0 },
    frame(dt, stats) {
      if (stage >= STARVE_WATCH.stages || !(dt > 0) || !stats) return
      const total = Number(stats.underrunDuration)
      if (!Number.isFinite(total)) return
      now += dt
      if ((!settled && now <= STARVE_WATCH.settle) || now <= quietUntil) { seen = [[now, total]]; return }
      settled = true
      seen.push([now, total])
      while (seen.length > 1 && seen[1][0] <= now - STARVE_WATCH.window) seen.shift()
      if (total - seen[0][1] >= STARVE_WATCH.starved) { stage++; seen = [[now, total]]; quietUntil = now + STARVE_WATCH.after }
    },
  }
}
