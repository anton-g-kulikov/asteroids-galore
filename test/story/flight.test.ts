import { expect, test } from 'vitest'
import { createGame } from '../../src/game/game'
import { createRecords } from '../../src/game/records'
import { orbitAt, startStoryTrip, storyTripResult, update } from '../../src/game/simulation'
import { DILEMMA_EVERY, ESCAPE_LEAD, SPEED_GAIN, STEP, STORY_SPEED, STUCK_SECONDS, shieldDrops } from '../../src/game/tuning'
import type { Game } from '../../src/game/types'

const records = () => { const r = createRecords(null); let saves = 0; return { r: Object.assign(r, { saveBest: () => { saves++; return false } }), saves: () => saves } }
const trip = (over: Partial<Parameters<typeof startStoryTrip>[1]> = {}) => {
  const rec = records()
  const g = createGame(rec.r)
  startStoryTrip(g, { level: 2, boat: 1, people: 7, isReturn: false, shields: 3, startSpeed: 1, target: 750, captainAboard: false, ...over })
  return { g, saves: rec.saves }
}
const fly = (g: Game, seconds: number, steer = 0) => { for (let i = 0; i < seconds * 60 && (g.state === 'play' || g.state === 'launch'); i++) update(g, STEP, steer) }
const planetoidPeople = (g: Game, seen: Set<object>) => { let n = 0; for (const a of g.asteroids) if (a.planet && !seen.has(a)) { seen.add(a); n += a.people } return n }
const rock = (_g: Game, x: number, y: number, people = 0, planet = false) => ({ x, y, r: 20, shape: [1], craters: [], vx: 0, vy: 0, rot: 0, spin: 0, shade: 0, gy: 0, people, planet })
// Flies on untouched: never hit, never full, so what the orbit offers can be counted.
// A ship parked at one edge digs a well that would pull planetoids to it: kept flat.
const calm = (g: Game) => { for (const w of g.wells) { w.dwell = 0; w.depth = 0 } }
const untouched = (g: Game) => { g.shields = 9; g.grace = 9; g.onboard = 0 }

test('STORY-F1 a story flight flies in like a mission, in the boat given, with the shields given and the moon\'s people', () => {
  const { g } = trip({ boat: 2, shields: 1 })
  expect([g.state, g.level, g.shipType, g.shields, g.story?.onMoon, g.story?.gates]).toEqual(['launch', 2, 2, 1, 7, 0])
})

test('STORY-F2 crew come as arcade sends them, but only the moon\'s own people: none once the moon has nobody left in sight', () => {
  const { g } = trip({ people: 5, level: 3, target: 1250 })
  const seen = new Set<object>()
  let dealt = 0
  for (let i = 0; i < 400 * 60 && orbitAt(g).laps < 2; i++) {
    g.shields = 9; g.grace = 9; g.wormhole = null; calm(g)
    update(g, STEP, 0)
    dealt += planetoidPeople(g, seen)
    if (g.onboard >= 4) g.onboard = 0                               // never full: what the moon offers
  }
  expect([g.saved + g.onboard <= 5, g.story!.onMoon + g.asteroids.reduce((a, x) => a + (x.planet ? x.people : 0), 0) >= 0]).toEqual([true, true])
  expect(dealt).toBeGreaterThanOrEqual(5)                            // all five came, some more than once if they drifted past
  // a full boat is still sent the moon's people (STORY-F14), unlike arcade
})

test('STORY-F3 a hit costs a shield and nothing else: nobody is thrown off', () => {
  const { g } = trip()
  fly(g, 2)
  g.onboard = 3; g.grace = 0
  g.asteroids.push(rock(g, g.ship.x, g.ship.y))
  update(g, STEP, 0)
  expect([g.shields, g.onboard, g.castaways.length]).toEqual([2, 3, 0])
})

test('STORY-F4 people on a planetoid that drifts past wait for the next lap: they are back on the moon when the lap ends, not before; those in sight or waiting when the boat leaves are on the moon still', () => {
  const { g } = trip({ people: 3 })
  const quiet = () => { g.shields = 9; g.grace = 9; g.rescueTimer = 99; calm(g) }   // no crew sent but those put here
  fly(g, 2)
  g.story!.onMoon = 1
  g.asteroids.push({ ...rock(g, 30, g.H + 200, 2, true), dealt: true })
  update(g, STEP, 0)
  expect([g.story!.onMoon, g.story!.waiting]).toEqual([1, 2])          // left behind: not on the moon to be dealt again
  // a planetoid that comes later in the same lap carries the one still on the moon, and neither of the two
  const next = rock(g, 30, -50, 3, true)
  g.asteroids.push(next)
  quiet(); update(g, STEP, 0)
  expect([next.people, g.story!.onMoon, g.story!.waiting]).toEqual([1, 0, 2])
  // it drifts past too; all three wait out the lap, whatever its wormhole does (here it is too early for one)
  next.y = g.H + 200
  quiet(); update(g, STEP, 0)
  expect([g.story!.onMoon, g.story!.waiting, orbitAt(g).laps]).toEqual([0, 3, 0])
  g.levelScore = 750 - 0.01
  quiet(); update(g, STEP, 0)
  expect([g.story!.onMoon, g.story!.waiting, orbitAt(g).laps, g.wormhole]).toEqual([3, 0, 1, null])
  // leaving: those in sight and those waiting are on the moon still
  g.asteroids.push({ ...rock(g, 30, 100, 1, true), dealt: true })
  g.story!.onMoon = 0; g.story!.waiting = 2
  g.wormhole = { x: g.ship.x, y: g.ship.y, r: 30 }
  update(g, STEP, 0)
  expect([g.state, g.story!.onMoon, g.story!.waiting]).toEqual(['between', 3, 0])
})

test('STORY-F5 a flight back starts a lap at the mission\'s starting speed, with no shield drops', () => {
  const { g } = trip({ level: 1, isReturn: true, target: 500, startSpeed: 1, people: 1 })
  expect([g.levelScore, g.speed, g.dropCount]).toEqual([0, 1, shieldDrops(1)])
})

test('STORY-F6 missions 04 and 05 start at mission 03\'s speed in story; the speed keeps rising lap after lap, at half arcade\'s rate', () => {
  const { g } = trip({ level: 5, startSpeed: 1, target: 2500, people: 0 })
  fly(g, 1.5)
  expect(g.speed).toBeLessThan(1.1)
  g.levelScore = 2500 * 1.5
  update(g, STEP, 0)
  expect(g.speed).toBeCloseTo(1 + 1.5 * STORY_SPEED.gain, 1)
  expect(STORY_SPEED.gain).toBe(SPEED_GAIN / 2)                       // half of arcade's: a gentler ramp (the owner)
})

test('STORY-F7 the wormhole comes once a lap, at the lap\'s end; steered past, the next comes at the next lap\'s end; mission 06 also opens one when full', () => {
  const { g } = trip({ people: 0 })
  const opened: number[] = []
  for (let i = 0; i < 400 * 60 && orbitAt(g).laps < 3; i++) {
    untouched(g); g.ship.x = g.wormhole && g.wormhole.x > g.W / 2 ? 20 : g.W - 20   // keeps clear of it
    const had = !!g.wormhole
    update(g, STEP, 0)
    if (!had && g.wormhole) opened.push(Math.round(g.levelScore / 750 * 100) / 100)
  }
  expect(opened).toEqual([1, 2, 3])
  const m06 = trip({ level: 7, boat: 1, people: 20, startSpeed: 2.2, target: 2000, captainAboard: true })
  fly(m06.g, 2)
  m06.g.onboard = 4
  for (let i = 0; i < 40 * 60 && !m06.g.wormhole; i++) { m06.g.grace = 9; update(m06.g, STEP, 0) }
  expect(m06.g.wormhole).not.toBeNull()
  expect(m06.g.levelScore).toBeLessThan(2000)
})

test('STORY-F8 a story flight never touches arcade\'s bests, and its result is what was brought out or lost', () => {
  const { g, saves } = trip()
  fly(g, 2)
  g.onboard = 3
  g.wormhole = { x: g.ship.x, y: g.ship.y, r: 30 }
  update(g, STEP, 0)
  expect([g.state, storyTripResult(g)]).toEqual(['between', { picked: 3, destroyed: false, shieldsLeft: 3, stuck: false, window: 0 }])
  const lost = trip()
  fly(lost.g, 2)
  lost.g.onboard = 2; lost.g.shields = 0; lost.g.grace = 0
  lost.g.asteroids.push(rock(lost.g, lost.g.ship.x, lost.g.ship.y))
  update(lost.g, STEP, 0)
  expect([lost.g.state, storyTripResult(lost.g)]).toEqual(['over', { picked: 2, destroyed: true, shieldsLeft: 0, stuck: false, window: 0 }])
  expect(saves() + lost.saves()).toBe(0)
})

test('STORY-F9 as in arcade, every third crew from mission 01 on is a two-crew pair; its people are the moon\'s, and a planetoid the moon has nobody for is taken away', () => {
  const run = (people: number) => {
    const { g } = trip({ people })
    const seen = new Set<object>()
    let pair: number[] = []
    for (let i = 0; i < 300 * 60 && g.rescueCount < DILEMMA_EVERY && orbitAt(g).laps < 2; i++) {
      g.shields = 9; g.grace = 9; g.ship.x = 20; g.wormhole = null; calm(g)
      update(g, STEP, 0)
      const fresh = g.asteroids.filter(a => a.planet && !seen.has(a))
      fresh.forEach(a => { seen.add(a); a.x = g.W - 20 })                 // never reached
      if (g.rescueCount === DILEMMA_EVERY && fresh.length) pair = fresh.filter(a => !a.dead).map(a => a.people)
    }
    return pair
  }
  expect(run(20)).toEqual([1, 2])                                          // arcade's pair: one on the open planetoid, two between the escorts
  const few = run(3)
  expect(few.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(3)
})

test('STORY-F10 as in arcade, every second shield drop is a choice row with crew beside it; with nobody on the moon it is a plain shield', () => {
  const run = (people: number) => {
    const { g } = trip({ level: 4, target: 2000, people })
    const seen = new Set<object>()
    let row: number[] = []
    for (let i = 0; i < 300 * 60 && g.dropCount < 2 && orbitAt(g).laps < 1; i++) {
      g.shields = 1; g.grace = 9; g.ship.x = 20; g.wormhole = null; g.rescueTimer = 99; calm(g)   // no other crew: only the row's
      update(g, STEP, 0)
      const fresh = g.asteroids.filter(a => !seen.has(a))
      fresh.forEach(a => { seen.add(a); a.x = g.W - 20 })
      if (g.dropCount === 2) row = fresh.filter(a => a.planet && !a.dead).map(a => a.people)
    }
    return { row, drops: g.drops.length }
  }
  expect(run(20).row).toEqual([2, 3])
  expect(run(0).row).toEqual([])
})

test('STORY-F11 the dev control\'s invincibility: rocks pass through the boat, and nothing else changes', () => {
  const { g } = trip()
  fly(g, 2)
  g.invincible = true; g.shields = 0; g.grace = 0
  g.asteroids.push(rock(g, g.ship.x, g.ship.y))
  update(g, STEP, 0)
  expect([g.state, g.shields]).toEqual(['play', 0])
  g.invincible = false
  update(g, STEP, 0)
  expect(g.state).toBe('over')
})

test('STORY-F12 a moon\'s third trip: one wormhole at the end of the first lap; missed, no other comes, and the flight ends on the orbit after STUCK_SECONDS', () => {
  const run = (oneWormhole: boolean) => {
    const { g } = trip({ oneWormhole, target: 300 })
    let wormholes = 0, had = false, missedAt = -1
    for (let i = 0; i < 120 * 60 && (g.state === 'play' || g.state === 'launch'); i++) {
      untouched(g); calm(g); g.onboard = 2
      if (g.wormhole && !had) { wormholes++; g.wormhole.x = g.ship.x > g.W / 2 ? 0 : g.W }   // put it where the boat is not
      had = !!g.wormhole
      update(g, STEP, 0)
      if (missedAt < 0 && g.story?.stranded === 0) missedAt = g.time
    }
    return { g, wormholes, missedAt }
  }
  const third = run(true)
  expect(third.wormholes).toBe(1)
  expect(third.g.state).toBe('between')
  expect(third.g.time - third.missedAt).toBeCloseTo(STUCK_SECONDS, 0)
  expect(storyTripResult(third.g)).toMatchObject({ picked: 2, destroyed: false, stuck: true })
  const first = run(false)
  expect(first.wormholes).toBeGreaterThan(1)                         // laps as before: another comes each lap
  expect(storyTripResult(first.g).stuck).toBe(false)
})

test('STORY-F13 nobody comes twice in a lap: a moon of two, never picked up, sends each of them once in the first lap and again in the second; a pair nobody is left for does not hold back the wormhole\'s slow motion', () => {
  const { g } = trip({ people: 2 })
  const seen = new Set<object>()
  const dealt = [0, 0]
  for (let i = 0; i < 300 * 60 && orbitAt(g).laps < 2; i++) {
    g.shields = 9; g.grace = 9; g.ship.x = 20; g.wormhole = null; calm(g)
    update(g, STEP, 0)
    const fresh = g.asteroids.filter(a => a.planet && !seen.has(a))
    fresh.forEach(a => { seen.add(a); a.x = g.W - 20; dealt[Math.min(1, orbitAt(g).laps)] += a.people })   // never reached
  }
  expect(g.onboard).toBe(0)
  expect(dealt[0]).toBe(2)                                             // each came once in the first lap, and not again in it
  expect(dealt[1]).toBeGreaterThanOrEqual(1)                           // and they come round on the second
  expect(dealt[1]).toBeLessThanOrEqual(2)
  // with nobody on the moon a pair is taken away as it is sent: the slow motion is free for the wormhole that follows
  const empty = trip({ people: 0 })
  for (let i = 0; i < 80 * 60 && empty.g.rescueCount < DILEMMA_EVERY; i++) { empty.g.shields = 9; empty.g.grace = 9; empty.g.wormhole = null; update(empty.g, STEP, 0) }
  expect([empty.g.rescueCount, empty.g.slowWatch]).toEqual([DILEMMA_EVERY, null])
})

test('STORY-F14 a full boat still sees the moon\'s people: their planetoids come past it, nobody gets aboard, and they wait for the next lap', () => {
  const { g } = trip({ people: 10 })
  const seen = new Set<object>()
  let dealt = 0, most = 0
  for (let i = 0; i < 60 * 60 && orbitAt(g).laps < 1; i++) {
    g.shields = 9; g.grace = 9; g.wormhole = null; g.onboard = 4; calm(g)   // the four-seater, full
    update(g, STEP, 0)
    dealt += planetoidPeople(g, seen)
    most = Math.max(most, g.onboard)
  }
  expect(dealt).toBeGreaterThan(0)                                     // they come, as they would to a boat with room
  expect(most).toBe(4)                                                 // nobody gets aboard a full boat
  expect(g.story!.onMoon + g.story!.waiting + g.asteroids.reduce((a, x) => a + (x.planet ? x.people : 0), 0)).toBe(10)   // nobody is lost: on the moon, waiting or in sight
})

test('STORY-F15 a story flight brings the drops it is given, each a piece of light0re: taken, it is a shield (up to 5) and says it is ore; the lap\'s start is kept for the orbit view', () => {
  const { g } = trip({ level: 5, drops: 2, isReturn: true, shields: 1 })
  expect(g.story!.drops).toBe(2)
  const none = trip({ level: 5, isReturn: true }).g
  expect(none.story!.drops).toBe(0)                                     // a flight back with nothing set: none
  expect(trip({ level: 5 }).g.story!.drops).toBe(shieldDrops(5))        // a first flight: the mission's own
  fly(g, 1)
  g.drops.push({ x: g.ship.x, y: g.ship.y, r: 16, fall: 0 })
  g.events.length = 0
  update(g, STEP, 0)
  expect(g.shields).toBe(2)
  expect(g.events).toContainEqual({ kind: 'shield', ore: true })
  expect(g.story!.lapAt).toBe(0)
  while (g.story!.lap < 1 && g.state === 'play') { untouched(g); calm(g); update(g, STEP, 0) }
  expect(g.story!.lap).toBe(1)
  expect(g.story!.lapAt).toBeCloseTo(g.levelTime, 1)                   // the lap turns as its wormhole opens above the field
  expect(g.story!.passedAt).toBeNull()
  const w = g.wormhole!
  expect(w).not.toBeNull()
  g.ship.x = w.x < g.W / 2 ? g.W - 20 : 20                              // well clear of it
  while (g.story!.passedAt === null && g.state === 'play') { untouched(g); calm(g); g.ship.x = w.x < g.W / 2 ? g.W - 20 : 20; update(g, STEP, 0) }
  expect(g.wormhole).not.toBeNull()                                     // still in the field
  expect(g.wormhole!.y - g.wormhole!.r).toBeGreaterThan(g.ship.y)       // gone by the boat, untaken: the moment is kept
  expect(g.story!.passedAt).toBeCloseTo(g.levelTime, 1)
  const at = g.story!.passedAt
  while (g.wormhole && g.state === 'play') { untouched(g); calm(g); update(g, STEP, 0) }
  expect(g.story!.passedAt).toBe(at)                                    // once per wormhole
  expect(g.levelTime - g.story!.lapAt).toBeGreaterThan(1)               // seconds after the lap turned                   // the new lap began just now
})

// m06n (2026-12-12): its way out is an escape window, a climb lane; the miners hold the drill for three of them.
const m06 = (over: Partial<Parameters<typeof startStoryTrip>[1]> = {}) => trip({ level: 7, boat: 3, people: 8, startSpeed: 2.2, target: 300, captainAboard: true, escapeWindows: 3, drops: 0, ...over })

test('STORY-F16 m06n: three escape windows, each a climb lane 100 wide and alone; the one taken is the one reported; the third missed, the moon pulls the boat in with those aboard', () => {
  const run = (take: number) => {
    const { g } = m06()
    const lanes: { r: number; lane: boolean; drops: number }[] = [], kinds: string[] = []
    let had = false
    for (let i = 0; i < 240 * 60 && (g.state === 'play' || g.state === 'launch'); i++) {
      untouched(g); calm(g); g.onboard = 2
      if (g.wormhole && !had) {
        lanes.push({ r: g.wormhole.r / g.U, lane: !!g.wormhole.lane, drops: g.drops.length })
        g.wormhole.x = lanes.length === take ? g.ship.x : g.ship.x > g.W / 2 ? 0 : g.W    // into this one, or where the boat is not
      }
      had = !!g.wormhole
      g.events.length = 0
      update(g, STEP, 0)
      kinds.push(...g.events.map(e => e.kind === 'escape' ? `escape ${e.window}` : e.kind))
    }
    return { g, lanes, kinds }
  }
  const missed = run(0)
  expect(missed.lanes).toEqual([1, 2, 3].map(() => ({ r: 50, lane: true, drops: 0 })))   // 100 wide, no shield beside it
  expect([missed.g.story!.windows, missed.g.story!.missed, missed.g.story!.pulledIn, missed.g.state]).toEqual([3, 3, true, 'over'])
  expect(missed.kinds).toContain('pulledIn')
  expect(storyTripResult(missed.g)).toMatchObject({ picked: 2, destroyed: true, window: 0 })
  const second = run(2)
  expect([second.lanes.length, second.g.story!.missed, second.g.story!.escaped, second.g.state]).toEqual([2, 1, 2, 'won'])
  expect(second.kinds).toContain('escape 2')
  expect(storyTripResult(second.g)).toMatchObject({ picked: 2, destroyed: false, window: 2 })
})

test('STORY-F17 m06n: a window opens early once everyone the boat can reach is aboard, and counts as one of the three; other moons have no escape windows', () => {
  const early = (escapeWindows: number) => {
    const { g } = m06({ escapeWindows, captainAboard: escapeWindows > 0, target: 2000 })
    fly(g, 2)
    for (let i = 0; i < 40 * 60 && !g.wormhole; i++) {
      g.grace = 9; calm(g)
      g.onboard = 2; g.story!.onMoon = 0; g.story!.waiting = 0
      for (const a of g.asteroids) if (a.planet) a.people = 0
      update(g, STEP, 0)
    }
    return g
  }
  const g = early(3)
  expect(g.wormhole).not.toBeNull()
  expect(g.levelScore).toBeLessThan(2000)                            // before the lap's end
  expect([g.wormhole!.lane, g.story!.windows, g.story!.open]).toEqual([true, 1, true])
  expect(early(0).wormhole).toBeNull()                                // without escape windows, not full is not a way out
})

test('STORY-F18 m06n: the climb lane starts ESCAPE_LEAD seconds of its own drift above the field, the window and the call counted from then, so the call comes first and the lane about two seconds after', () => {
  const { g } = m06({ target: 2000 })
  fly(g, 2)
  let opened = -1, inView = -1
  for (let i = 0; i < 120 * 60 && inView < 0; i++) {
    untouched(g); calm(g)
    g.onboard = 2; g.story!.onMoon = 0; g.story!.waiting = 0
    for (const a of g.asteroids) if (a.planet) a.people = 0
    update(g, STEP, 0)
    if (opened < 0 && g.wormhole) { opened = g.levelTime; expect([g.story!.windows, g.story!.open]).toEqual([1, true]) }
    if (opened >= 0 && g.wormhole && g.wormhole.y + g.wormhole.r > 0) inView = g.levelTime
  }
  expect(inView - opened).toBeGreaterThan(ESCAPE_LEAD * 0.8)          // a little under, as the boat speeds up on the way
  expect(inView - opened).toBeLessThan(ESCAPE_LEAD + 0.6)              // the last 30 above the edge, and the slow motion as it comes in
})
