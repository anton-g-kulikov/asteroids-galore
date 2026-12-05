import { expect, test } from 'vitest'
import { STARVE_WATCH, createStarveWatch } from '../../src/audio/starveWatch'

// Feeds `seconds` of frames at 60 a second, the sound starved for `share` of that time.
const feed = (w: ReturnType<typeof createStarveWatch>, at: { starved: number }, seconds: number, share: number) => {
  for (let i = 0; i < seconds * 60; i++) { at.starved += share / 60; w.frame(1 / 60, { underrunDuration: at.starved }) }
}

test('SFX-14 the reverb steps down when the sound starves 5% over 3 seconds, not for the odd gap, not in the first seconds after the sound starts; a new run judges afresh from its first moment', () => {
  // a phone that keeps up, with the odd gap (a cool Pixel 4a: under 1%)
  const fine = createStarveWatch(), a = { starved: 0 }
  feed(fine, a, 120, 0.01)
  expect(fine.stage).toBe(0)
  // the fly-in's stutter is not judged
  const start = createStarveWatch(), b = { starved: 0 }
  feed(start, b, STARVE_WATCH.settle, 0.5)
  expect(start.stage).toBe(0)
  feed(start, b, 1, 0)
  expect(start.stage).toBe(0)
  // a hot Pixel 4a with the reverb: 70–90% starved; it goes within a fraction of a second
  const hot = createStarveWatch(), c = { starved: 0 }
  feed(hot, c, STARVE_WATCH.settle, 0)
  feed(hot, c, 0.25, 0.8)
  expect(hot.stage).toBe(1)
  // at the edge: 4% does not, 6% does
  const four = createStarveWatch(), d = { starved: 0 }
  feed(four, d, STARVE_WATCH.settle + 30, 0.04)
  expect(four.stage).toBe(0)
  const six = createStarveWatch(), e = { starved: 0 }
  feed(six, e, STARVE_WATCH.settle, 0); feed(six, e, 4, 0.06)
  expect(six.stage).toBe(1)
  // it stays so for the run, and a new run judges afresh
  feed(hot, c, 30, 0)
  expect(hot.stage).toBe(1)
  hot.reset()
  expect(hot.stage).toBe(0)
  feed(hot, c, 30, 0)
  expect(hot.stage).toBe(0)
  // a later run is judged from its first moment: a reverb back on a phone still hot goes again at once
  hot.reset()
  feed(hot, c, 0.25, 0.8)
  expect(hot.stage).toBe(1)
  // where the browser counts no gaps (Safari), nothing changes
  const none = createStarveWatch()
  for (let i = 0; i < 600; i++) none.frame(1 / 60, null)
  expect(none.stage).toBe(0)
})

test('SFX-15 if the sound still starves once the reverb has stepped down, the pad goes light: not while the reverb is fading, at most two stages, and a new run has the whole sound again', () => {
  const w = createStarveWatch(), at = { starved: 0 }
  feed(w, at, STARVE_WATCH.settle, 0)
  feed(w, at, 0.25, 0.8)
  expect(w.stage).toBe(1)                                             // the reverb steps down
  feed(w, at, STARVE_WATCH.after - 0.1, 0.8)
  expect(w.stage).toBe(1)                                             // its fade and cut are not judged
  feed(w, at, 0.5, 0.8)
  expect(w.stage).toBe(2)                                             // still starving: the light pad
  feed(w, at, 30, 0.8)
  expect(w.stage).toBe(STARVE_WATCH.stages)                           // nothing more to take away
  w.reset()
  expect(w.stage).toBe(0)
  // a phone that recovers once the reverb has gone keeps the full pad
  const ok = createStarveWatch(), b = { starved: 0 }
  feed(ok, b, STARVE_WATCH.settle, 0); feed(ok, b, 0.25, 0.8); feed(ok, b, 60, 0.01)
  expect(ok.stage).toBe(1)
})
