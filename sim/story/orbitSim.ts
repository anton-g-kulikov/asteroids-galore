// Headless check of story mode as built for the play test (2026-11-22; see "The orbit (2026-11-22)"
// in _meta/game-design.md): the real story moves (src/story/story.ts) and the real story flight
// (startStoryTrip), flown by storySim's scripted pilot. Not part of the game; `npm run sim:story` runs
// orbit.sim.ts beside this file. Only the pilot's choices are added here:
// - which boat: the biggest ready, or the four while it lasts;
// - in flight: stay for another lap (steer past the wormhole) while the boat has seats, people are on
//   the orbit and it has `stayAtShields` shields; or take every wormhole;
// - at the stop: go back while people are left and the next flight would have `stayAtShields` shields (or a new boat).
// The ore is always dropped and the captain always stays for mission 06.
import { createGame, seats } from '../../src/game/game'
import { seedRandom } from '../../src/game/random'
import { orbitAt, startStoryTrip, storyTripResult, update } from '../../src/game/simulation'
import { SHIELDS, STEP, STORY_SPEED, shieldDrops } from '../../src/game/tuning'
import { ORE_KEPT } from '../../src/story/numbers'
import type { Game } from '../../src/game/types'
import {
  afterLeaving, canGoBack, canRecharge, chooseLantern, chooseOre, endTrip, goBack, goOn, lanternAboard, newStory, pickBoat, readyBoats, recharge, startFlying, still, tripSetup,
  type Boat, type StoryState,
} from '../../src/story/story'
import { decide, records, type Skill } from './storySim'

/** `m06`: the latest escape window the pilot means to take at m06n (it takes an earlier one when full, out of people or low on shields). */
export interface Pilot { takeEvery: boolean; stayAtShields: number; boat: 'biggest' | 'four'; m06?: number }
export const STAYS: Pilot = { takeEvery: false, stayAtShields: 2, boat: 'biggest' }

/**
 * The rules flown: the speed gained a lap, and the shields. `ore`: the rules as built (2026-12-05, shields cost ore; src/story), with the
 * pilot recharging whenever it can ('always') or only a boat at 1 shield or none ('low'). Without it, the rules before: a flight back
 * starts with full shields (0.6.1, `recharge`) or keeps those left (as play tested 2026-11-22).
 */
export interface Rules { gain: number; recharge: boolean; ore?: 'always' | 'low' }
export const BUILT: Rules = { gain: STORY_SPEED.gain, recharge: false, ore: 'always' }

function prng(seed: number) {
  let rs = seed >>> 0
  return () => { rs = (rs + 0x6d2b79f5) >>> 0; let x = rs; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296 }
}

/** For proposals, from the environment: SEEN=1, the pilot steers for a way out only once it is on screen; LANE_FALL, m06n's lane drifting slower. */
const SEEN = !!process.env.SEEN, LANE_FALL = Number(process.env.LANE_FALL) || 0

/** One flight of the built game. */
function flight(t: ReturnType<typeof tripSetup>, sk: Skill, p: Pilot, seed: number) {
  const lastTrip = t.oneWormhole                       // a moon's third trip: the pilot takes its one wormhole
  const windows = t.escapeWindows                       // m06n: its escape windows, as built (2026-12-12)
  const g: Game = createGame(records)
  startStoryTrip(g, t)
  seedRandom(seed)                                      // the flight's own numbers, the same for every pilot
  const prnd = prng(seed ^ 0x9e3779b9)
  let want = 0, lapseLeft = 0, frame = 0, stays = 0
  const queue: number[] = []
  while ((g.state === 'play' || g.state === 'launch') && frame < 60 * 60 * 20) {
    const onOrbit = g.story!.onMoon + g.story!.waiting + g.asteroids.reduce((a, x) => a + (x.planet ? x.people : 0), 0)
    const leaving = lastTrip || p.takeEvery || g.onboard >= seats(g) || onOrbit <= 0 || g.shields < p.stayAtShields
      || (windows > 0 && g.story!.windows >= Math.min(windows, p.m06 ?? windows))
    if (lapseLeft > 0) lapseLeft -= STEP
    else if (frame % sk.react === 0) {
      const w = g.wormhole
      if (!leaving) g.wormhole = null                    // staying: the pilot pays the wormhole no mind
      if (SEEN && w && w.y + w.r < 0) g.wormhole = null   // SEEN: the pilot knows of a way out only once it is on screen
      want = decide(g, sk, want)
      g.wormhole = w
      if (prnd() < sk.lapse) lapseLeft = sk.lapseFor
    }
    queue.push(want); const steer = queue.length > sk.delay ? queue.shift()! : 0
    const had = !!g.wormhole
    const lane = g.wormhole?.lane ? g.wormhole : null, y0 = lane?.y ?? 0
    update(g, STEP, steer)
    if (lane && g.wormhole === lane && LANE_FALL) lane.y = y0 + (lane.y - y0) * LANE_FALL / 0.75   // LANE_FALL: the lane drifts at this share of the scroll, not 0.75
    if (had && !g.wormhole && g.state === 'play' && !leaving) stays++
    frame++
  }
  const result = storyTripResult(g)
  return { result, seconds: g.time, stays, laps: orbitAt(g).laps, window: result.window, pulledIn: !!g.story?.pulledIn }
}

/** A whole story, under the built rules. */
export function flyBuiltStory(seed: number, sk: Skill, p: Pilot, rules: Rules = BUILT) {
  const built = STORY_SPEED.gain
  STORY_SPEED.gain = rules.gain
  try { return fly(seed, sk, p, rules) } finally { STORY_SPEED.gain = built }
}

function fly(seed: number, sk: Skill, p: Pilot, rules: Rules) {
  const rand = prng(seed * 7919 + 13)
  let s: StoryState = startFlying(newStory())
  let seconds = 0, flights = 0, stays = 0, n = 0, oneFlight = 0, lapSeconds = 0, laps = 0, lastTrips = 0, stuckBoats = 0, stuckAboard = 0, oreAtDrop = -1
  /** m06n: the window taken (0: none), those aboard, the boat's seats, pulled in by the moon, destroyed. */
  let m06: { window: number; aboard: number; seats: number; pulledIn: boolean; destroyed: boolean; seconds: number } | null = null
  // the rules before shields cost ore: one count of shields left, kept for a flight back, full again at a new moon or a new boat
  let kept = SHIELDS
  const pickFrom = (ready: Boat[]) => (p.boat === 'four' && ready.includes(1) ? 1 : ready[ready.length - 1]) as Boat
  const wouldRecharge = (x: StoryState, b: Boat) => !!rules.ore && canRecharge({ ...x, phase: 'picker' }, b) && (rules.ore === 'always' || x.boatShields[b - 1] <= 1)
  /** The shields the next flight would go out with: what the stop shows the pilot. */
  const nextShields = (x: StoryState) => {
    if (!rules.ore) return rules.recharge ? SHIELDS : kept
    const b = pickFrom(readyBoats(x))
    return wouldRecharge(x, b) ? SHIELDS : x.boatShields[b - 1]
  }
  for (let guard = 0; guard < 300 && s.phase !== 'ending'; guard++) {
    if (s.phase === 'picker') {
      const b = pickFrom(readyBoats(s))
      if (wouldRecharge(s, b)) s = recharge(s, b)
      s = pickBoat(s, b)
    } else if (s.phase === 'flying') {
      const t = tripSetup(s)
      if (!rules.ore) {                                              // the free recharge (0.6.1), or as play tested: a flight back keeps the shields left
        t.shields = rules.recharge ? Math.max(kept, SHIELDS) : t.isReturn ? kept : SHIELDS
        t.drops = t.isReturn ? 0 : shieldDrops(t.level)
      }
      if (t.oneWormhole) lastTrips++
      const f = flight(t, sk, p, (seed * 104729 + (n++) * 7907) >>> 0)
      if (t.captainAboard) m06 = { window: f.window, aboard: f.result.picked, seats: t.seats, pulledIn: f.pulledIn, destroyed: f.result.destroyed && !f.pulledIn, seconds: f.seconds }
      seconds += f.seconds; flights++; stays += f.stays
      if (!f.result.destroyed && f.laps > 0) { lapSeconds += f.seconds; laps += f.laps }
      const moon = s.moon
      s = endTrip(s, f.result, rand)
      kept = f.result.destroyed || f.result.stuck ? SHIELDS : f.result.shieldsLeft
      if (s.moon !== moon) kept = SHIELDS
      if (s.lastTrip?.stuck) { stuckBoats++; stuckAboard += s.lastTrip.picked }
    } else if (s.phase === 'stop') {
      if (s.trips === 1 && still(s) === 0 && s.moon <= 3) oneFlight++
      const back = canGoBack(s) && (s.lastTrip!.destroyed || nextShields(s) >= p.stayAtShields)
      if (!back) kept = SHIELDS
      s = back ? goBack(s) : afterLeaving(goOn(s))
    } else if (s.phase === 'oreChoice') { oreAtDrop = s.ore; s = chooseOre(s, 'drop', rand) }
    else if (s.phase === 'lanternChoice') s = chooseLantern(s, 'stay')
  }
  const left = [0, 1, 2, 3, 4, 5].reduce((a, m) => a + still(s, m), 0)
  return {
    m06, ending: s.ending, lanternLost: s.lanternLost, lanternAboard: lanternAboard(s),
    lantern: lanternAboard(s), dead: s.dead.reduce((a, b) => a + b, 0), left,
    home06: s.ending === 'home' || s.ending === 'lightThatStayed' || s.ending === 'lightboat' ? s.saved[6] : 0,
    out: s.moon < 6, boatsLost: s.boatsLost, full: lanternAboard(s) >= 70, flights, stays, minutes: seconds / 60, oneFlight,
    lapSeconds, laps, lastTrips, stuckBoats, stuckAboard,
    recharges: s.oreSpent, oreAtDrop, reachedDrop: oreAtDrop >= 0, nothingToDrop: !!rules.ore && oreAtDrop >= 0 && oreAtDrop <= ORE_KEPT,
  }
}
