// Glow is the first thing to go when a device cannot keep its frames (the owner, 2026-12-05). Every glowing
// shape is blurred afresh each frame by the graphics chip; measured on a Pixel 9 Pro and a Pixel 4a that was
// what cost the frames, and without it both drew every frame (_meta/performance-audit.md). A device that
// keeps up, such as the iPhone measured, keeps its glow.

export const GLOW_WATCH = {
  slow: 0.025,   // a frame longer than this, in seconds, was late: at 60 Hz a missed refresh makes it 33 ms
  window: 10,    // late frames are counted over this many seconds…
  frames: 25,    // …and this many of them switch glow off: 2.5 a second. The iPhone ran at 1, the Pixel 9 Pro at 3 to 7
  settle: 3,     // the page's first seconds are not judged: loading stutters on any device
}

export interface GlowWatch {
  /** Called once per frame drawn, with the real time since the frame before. */
  frame(dt: number): void
  /** False once the device has kept missing frames. It stays off for the visit, so the look does not flicker. */
  readonly on: boolean
}

export function createGlowWatch(): GlowWatch {
  let now = 0, on = true
  let late: number[] = []
  return {
    get on() { return on },
    frame(dt) {
      if (!on || !(dt > 0)) return
      now += dt
      if (now <= GLOW_WATCH.settle || dt <= GLOW_WATCH.slow) return
      late.push(now)
      late = late.filter(t => t > now - GLOW_WATCH.window)
      if (late.length >= GLOW_WATCH.frames) { on = false; late = [] }
    },
  }
}
