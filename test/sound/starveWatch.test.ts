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
  expect(fine.starving).toBe(false)
  // the fly-in's stutter is not judged
  const start = createStarveWatch(), b = { starved: 0 }
  feed(start, b, STARVE_WATCH.settle, 0.5)
  expect(start.starving).toBe(false)
  feed(start, b, 1, 0)
  expect(start.starving).toBe(false)
  // a hot Pixel 4a with the reverb: 70–90% starved; it goes within a fraction of a second
  const hot = createStarveWatch(), c = { starved: 0 }
  feed(hot, c, STARVE_WATCH.settle, 0)
  feed(hot, c, 0.25, 0.8)
  expect(hot.starving).toBe(true)
  // at the edge: 4% does not, 6% does
  const four = createStarveWatch(), d = { starved: 0 }
  feed(four, d, STARVE_WATCH.settle + 30, 0.04)
  expect(four.starving).toBe(false)
  const six = createStarveWatch(), e = { starved: 0 }
  feed(six, e, STARVE_WATCH.settle, 0); feed(six, e, 4, 0.06)
  expect(six.starving).toBe(true)
  // it stays so for the run, and a new run judges afresh
  feed(hot, c, 30, 0)
  expect(hot.starving).toBe(true)
  hot.reset()
  expect(hot.starving).toBe(false)
  feed(hot, c, 30, 0)
  expect(hot.starving).toBe(false)
  // a later run is judged from its first moment: a reverb back on a phone still hot goes again at once
  hot.reset()
  feed(hot, c, 0.25, 0.8)
  expect(hot.starving).toBe(true)
  // where the browser counts no gaps (Safari), nothing changes
  const none = createStarveWatch()
  for (let i = 0; i < 600; i++) none.frame(1 / 60, null)
  expect(none.starving).toBe(false)
})
