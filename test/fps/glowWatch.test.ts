import { afterEach, expect, test } from 'vitest'
import { GLOW_WATCH, createGlowWatch } from '../../src/fps/glowWatch'
import { glow, glowIsOn, setGlow } from '../../src/render/text'

// Feeds `seconds` of frames at 60 a second, `slowPerSecond` of them taking two refreshes (33 ms).
const feed = (w: ReturnType<typeof createGlowWatch>, seconds: number, slowPerSecond: number) => {
  for (let s = 0; s < seconds; s++) {
    for (let i = 0; i < slowPerSecond; i++) w.frame(2 / 60)
    for (let i = 0; i < 60 - 2 * slowPerSecond; i++) w.frame(1 / 60)
  }
}

afterEach(() => setGlow(true))

test('FPS-06 glow stays on while frames keep up, and goes off for the rest of the visit when a device keeps missing them', () => {
  // a device that keeps up, with the odd late frame (the iPhone measured: about one a second with the music playing)
  const fine = createGlowWatch()
  feed(fine, 120, 1)
  expect(fine.on).toBe(true)
  // a device that misses three frames a second or more (the Pixel 9 Pro measured: 3 to 7 a second with glow on)
  const struggling = createGlowWatch()
  feed(struggling, GLOW_WATCH.settle, 0)
  feed(struggling, 8, 3)
  expect(struggling.on).toBe(true)                                  // 24 slow frames: not yet
  feed(struggling, 1, 3)
  expect(struggling.on).toBe(false)                                 // 25 within 10 seconds
  feed(struggling, 60, 0)
  expect(struggling.on).toBe(false)                                 // it does not come back: no flicker between the two looks
  // a device drawing every frame late (the Pixel 4a warm: about 30 a second) loses it within a second or so
  const slow = createGlowWatch()
  feed(slow, GLOW_WATCH.settle, 0)
  for (let i = 0; i < GLOW_WATCH.frames; i++) slow.frame(1 / 30)
  expect(slow.on).toBe(false)
  // slow frames far apart never add up: each is forgotten after the window
  const rare = createGlowWatch()
  for (let i = 0; i < 100; i++) { rare.frame(0.1); feed(rare, 1, 0) }
  expect(rare.on).toBe(true)
  // the page's first moments are not judged: loading stutters on any device
  const loading = createGlowWatch()
  for (let i = 0; i < 40; i++) loading.frame(GLOW_WATCH.settle / 41)
  feed(loading, 30, 0)
  expect(loading.on).toBe(true)
})

test('FPS-07 with glow switched off nothing is blurred: the colour is still set and the blur is none', () => {
  const state: Record<string, unknown> = {}
  const ctx = new Proxy({}, { set: (_t, p, v) => { state[p as string] = v; return true } }) as CanvasRenderingContext2D
  expect(glowIsOn()).toBe(true)
  glow(ctx, '#7fdcff', 12)
  expect([state.shadowColor, state.shadowBlur]).toEqual(['#7fdcff', 12])
  setGlow(false)
  glow(ctx, '#7fdcff', 12)
  expect([glowIsOn(), state.shadowColor, state.shadowBlur]).toEqual([false, '#7fdcff', 0])
  glow(ctx)
  expect([state.shadowColor, state.shadowBlur]).toEqual(['transparent', 0])
})
