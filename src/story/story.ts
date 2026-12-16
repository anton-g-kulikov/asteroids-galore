// The story mode's state and its moves, as pure functions: every move returns a new state and
// never changes the one it is given. Chance (the second freighter, the Lantern sent home alone)
// comes from `rand`, which the caller passes in: never the run's seeded numbers.

import { SHIELDS, shieldDrops } from '../game/tuning'
import {
  ESCAPE_WINDOWS, LANTERN_LOST, M06_REACHABLE, MAX_TRIPS, MOON_PEOPLE, PICKUP_ODDS, ORE_KEPT, ORE_PIECES_AFTER_DROP, ORE_START, ROOM, SECOND_FREIGHTER, SECOND_FREIGHTER_SHARE, boatSeats, storyStartSpeed, storyTarget,
} from './numbers'
import type { BoatState, MoonIndex } from './view'

export type Phase = 'briefing' | 'flying' | 'stop' | 'leaving' | 'oreChoice' | 'picker' | 'lanternChoice' | 'ending'
export type Ending = 'commission' | 'pastTheList' | 'fullShip' | 'emptyRail' | 'home' | 'lightThatStayed' | 'lightboat' | 'lostAtTheHeart' | 'noAnswer'
/** The endings, in the order of their lamps. "No answer" (the boat got out and no Lantern took it aboard) is the ninth (2026-12-12). */
export const ENDINGS: Ending[] = ['commission', 'pastTheList', 'fullShip', 'emptyRail', 'home', 'lightThatStayed', 'lightboat', 'lostAtTheHeart', 'noAnswer']
export type Boat = 1 | 2 | 3
/** The moons the second freighter goes to: m04n to m06n only (the owner: "it's a narrative device, and yes, it shouldn't save all crew"). */
export const SECOND_FREIGHTER_REACH: MoonIndex[] = [4, 5, 6]
/** The hero is the pilot until the ore choice is made, whichever way, and the captain after (the owner's arc). */
export const isCaptain = (s: StoryState): boolean => !s.oreAboard || (s.ending === 'commission' && readyBoats(s).length > 0)

export interface StoryState {
  phase: Phase
  moon: MoonIndex
  /** Trips flown to this moon so far: 0 before the first. */
  trips: number
  /** Per moon: people brought aboard (to the Lantern, or for m06n into the last boat), and people who died in lost boats. */
  saved: number[]
  dead: number[]
  oreAboard: boolean
  boats: [BoatState, BoatState, BoatState]
  /** The boat in use. */
  boat: Boat
  /** Each boat's own shields, kept between flights (the owner, 2026-12-05): the four, the eight, the twelve. */
  boatShields: [number, number, number]
  /** The Lantern's light0re, in recharges: ORE_START, less the recharges taken; ORE_KEPT once the ore is dropped. */
  ore: number
  /** Recharges taken: the commission is paid less the light0re spent on shields. */
  oreSpent: number
  /** Moons the captain has been told about, in moon order. */
  named: MoonIndex[]
  /** What the last trip did, for the story's lines. */
  lastTrip: { picked: number; destroyed: boolean; boat: Boat; stuck?: boolean } | null
  /** Boats lost so far, for the lines ("I have marked them too"). */
  boatsLost: number
  /** The captain chose to stay: mission 06 is committed and cannot be flown again. */
  m06Committed: boolean
  ending: Ending | null
  /** The commission's two tellings: did the second freighter come, and how many it brought out of each moon. */
  secondFreighter: boolean | null
  anotherShip: number[]
  /** After mission 06: was the Lantern, sent home alone, lost. */
  lanternLost: boolean | null
  /** After mission 06, when the boat got out: the window it took (1 to 3) and whether the next Lantern took it aboard. */
  escape: { window: number; pickedUp: boolean } | null
  /** Per moon: has its miner spoken (once, at the first stop with someone from their moon aboard). */
  spoke: boolean[]
  /** Has the faint voice from m06n been heard (leaving m04n). */
  m06nHeard: boolean
  /** Has the Lantern explained going back (at the first stop with people still on the moon). */
  goingBackTold: boolean
}

/** What a screen's transmissions did to the story: moons they named, and who has now spoken. */
export interface Heard { names?: MoonIndex[]; spoke?: MoonIndex; m06nHeard?: boolean; goingBackTold?: boolean }

/** Records what a story screen said: the chain grows only when a line names a moon (see "When each moon is named"). */
export function heard(s: StoryState, h: Heard): StoryState {
  const n = copy(s)
  for (const m of h.names ?? []) name(n, m)
  if (h.spoke !== undefined) n.spoke[h.spoke] = true
  if (h.m06nHeard) n.m06nHeard = true
  if (h.goingBackTold) n.goingBackTold = true
  return n
}

export function newStory(): StoryState {
  return {
    phase: 'briefing', moon: 0, trips: 0, saved: [0, 0, 0, 0, 0, 0, 0], dead: [0, 0, 0, 0, 0, 0, 0], oreAboard: true,
    boats: ['ready', 'ready', 'ready'], boat: 1, boatShields: [SHIELDS, SHIELDS, SHIELDS], ore: ORE_START, oreSpent: 0, named: [0], lastTrip: null, boatsLost: 0,
    m06Committed: false, ending: null, secondFreighter: null, anotherShip: [0, 0, 0, 0, 0, 0, 0], lanternLost: null, escape: null,
    spoke: [false, false, false, false, false, false, false], m06nHeard: false, goingBackTold: false,
  }
}

const copy = (s: StoryState): StoryState => ({ ...s, saved: [...s.saved], dead: [...s.dead], boats: [...s.boats] as StoryState['boats'], boatShields: [...s.boatShields] as StoryState['boatShields'], named: [...s.named], anotherShip: [...s.anotherShip], spoke: [...s.spoke] })
const name = (s: StoryState, m: MoonIndex) => { if (!s.named.includes(m)) s.named = [...s.named, m].sort((a, b) => a - b) }
const need = (ok: boolean, what: string) => { if (!ok) throw new Error(`story: ${what}`) }

/** People still on the moon in play. */
export const still = (s: StoryState, m: number = s.moon): number => MOON_PEOPLE[m] - s.saved[m] - s.dead[m]
/**
 * People a boat can reach on a moon: everyone still there, but on m06n only M06_REACHABLE of its people, less those already
 * brought out or lost (the owner, 2026-12-12: "only 8"). The rest hold the drill.
 */
export const reachable = (s: StoryState, m: number = s.moon): number => m === 6 ? Math.max(0, M06_REACHABLE - s.saved[6] - s.dead[6]) : still(s, m)
/** Can the boat go back to this moon: people are still there and it has had fewer than three trips (mission 06 is one flight). */
export const canGoBack = (s: StoryState): boolean => still(s) > 0 && s.trips < MAX_TRIPS
/** People aboard the Lantern. */
export const lanternAboard = (s: StoryState): number => s.saved.slice(0, 6).reduce((a, b) => a + b, 0)
/** The Lantern's room now. */
export const lanternRoom = (s: StoryState): number => s.oreAboard ? 36 : ROOM
/** The boats aboard and ready, smallest first. */
export const readyBoats = (s: StoryState): Boat[] => ([1, 2, 3] as Boat[]).filter(b => s.boats[b - 1] === 'ready')
/** The Lantern has light0re to spare for shields: the ore is aboard and it has more than it keeps for Earth. */
export const oreToSpare = (s: StoryState): boolean => s.oreAboard && s.ore > ORE_KEPT
/** A recharge is offered on this boat: it is ready, has fewer than a full set, and the Lantern has ore to spare. */
export const canRecharge = (s: StoryState, boat: Boat): boolean =>
  s.phase === 'picker' && s.boats[boat - 1] === 'ready' && s.boatShields[boat - 1] < SHIELDS && oreToSpare(s)

/** The briefing has been read: the boat for m00n is chosen, then the first flight. */
export function startFlying(s: StoryState): StoryState {
  need(s.phase === 'briefing', 'not on the briefing')
  return chooseOrFly(copy(s))
}

/**
 * All three boats are on the ship and ready (the owner, 2026-11-22). The picker comes before every flight, a
 * flight back included, even with one boat left: it is where a boat's shields are recharged (the owner, 2026-12-05).
 */
function chooseOrFly(n: StoryState): StoryState {
  const ready = readyBoats(n)
  return { ...n, boat: ready.includes(n.boat) ? n.boat : ready[ready.length - 1], phase: 'picker' }
}

/** What the next flight is: the mission, the boat, the moon's people, a flight back or not, and its shields. */
export function tripSetup(s: StoryState) {
  need(s.phase === 'flying', 'not flying')
  const level = s.moon + 1, isReturn = s.trips > 0
  return {
    level, boat: s.boat, seats: boatSeats(s.boat), people: reachable(s), isReturn,
    /** The boat's own shields: what it came back with, or a full set after a recharge (the owner, 2026-12-05). */
    shields: s.boatShields[s.boat - 1],
    /**
     * Pieces of light0re in flight, each a shield: where shield drops come on a moon's first flight, none on a flight back
     * while the ore is aboard; after the drop, the only way to get shields back, a few on every flight back and on m06n.
     */
    drops: !s.oreAboard && (isReturn || s.moon === 6) ? ORE_PIECES_AFTER_DROP : isReturn ? 0 : shieldDrops(level),
    /** Every flight starts at the mission's starting speed: going back to the Lantern resets it (the owner). */
    startSpeed: storyStartSpeed(level), target: storyTarget(level),
    captainAboard: s.moon === 6,
    /** The last trip a moon allows: one wormhole, at the end of the first lap; missing it loses the boat on the orbit. */
    oneWormhole: s.moon < 6 && s.trips === MAX_TRIPS - 1,
    /** m06n: the way out is an escape window, and the miners hold the drill for this many (none elsewhere). */
    escapeWindows: s.moon === 6 ? ESCAPE_WINDOWS : 0,
  }
}

/**
 * A trip has ended: `picked` people brought out (or aboard a boat that was destroyed, or left on the orbit).
 * On m06n `window` is the escape window the boat took (1 to 3); a boat that did not get out (destroyed, or pulled in after
 * the last window) is `destroyed`. The boat that got out drifts: the Lantern's loss is rolled first, then the pickup, at the
 * odds of its window. Not picked up, the Captain and those aboard die: "No answer", with no card.
 * `stuck`: the third trip's wormhole was missed. The boat stays on the orbit with those aboard: a lost boat like a
 * destroyed one, and the story goes on (the owner, 2026-12-05: "Only the rescued; story goes on"). Those aboard
 * are counted with the dead in lost boats for now (the Writer's proposal, the owner's to decide).
 */
export function endTrip(s: StoryState, out: { picked: number; destroyed: boolean; shieldsLeft: number; stuck?: boolean; window?: number }, rand: () => number, pickupRand: () => number = rand): StoryState {
  need(s.phase === 'flying', 'not flying')
  const n = copy(s), m = s.moon
  n.trips++
  const lost = out.destroyed || (!!out.stuck && m < 6)
  n.lastTrip = { picked: out.picked, destroyed: lost, boat: s.boat, ...(out.stuck && m < 6 ? { stuck: true } : {}) }
  if (m === 6) {                                      // mission 06: one trip, then an ending
    if (out.destroyed) { n.dead[6] += out.picked; return end(n, 'lostAtTheHeart') }
    const window = Math.min(ESCAPE_WINDOWS, Math.max(1, out.window ?? 1))
    n.lanternLost = rand() < LANTERN_LOST
    n.escape = { window, pickedUp: pickupRand() < PICKUP_ODDS[window - 1] }
    if (!n.escape.pickedUp) { n.dead[6] += out.picked; return end(n, 'noAnswer') }
    n.saved[6] += out.picked
    if (n.lanternLost) return end(n, 'lightboat')
    return end(n, lanternAboard(n) >= ROOM && allItCould(s, out.picked) ? 'lightThatStayed' : 'home')
  }
  if (lost) {
    n.dead[m] += out.picked
    n.boats[s.boat - 1] = 'lost'
    n.boatsLost++
    const ready = readyBoats(n)
    if (!ready.length) return n.oreAboard ? commission(n, rand) : end(n, 'emptyRail')
    n.boat = ready[ready.length - 1]
  } else {
    n.saved[m] += out.picked
    n.boatShields[s.boat - 1] = out.shieldsLeft     // the boat keeps what it came back with
  }
  n.phase = 'stop'
  return n
}

/**
 * The light that stayed asks the boat to leave m06n with all it could carry: every seat, or every one of the 8 who can be
 * reached, whichever is fewer (2026-12-12; a full boat before, which a twelve can no longer be from 8).
 */
export const allItCould = (s: StoryState, picked: number): boolean => picked >= Math.min(boatSeats(s.boat), M06_REACHABLE)

/** On the stop: go back for those still there, by way of the picker. */
export function goBack(s: StoryState): StoryState {
  need(s.phase === 'stop' && canGoBack(s), 'cannot go back')
  return chooseOrFly(copy(s))
}

/** On the stop: go on (those still there are left behind). The leaving screen follows. */
export function goOn(s: StoryState): StoryState {
  need(s.phase === 'stop', 'not on the stop')
  return { ...copy(s), phase: 'leaving' as Phase }
}

/** After the leaving screen: the turns at m03n and m05n; otherwise the next moon. */
export function afterLeaving(s: StoryState): StoryState {
  need(s.phase === 'leaving', 'not leaving')
  const n = copy(s)
  if (s.moon === 3) return { ...n, phase: 'oreChoice' }
  if (s.moon === 5) return { ...n, phase: 'lanternChoice' }
  return toNextMoon(n)
}

/** To the next moon, by way of the picker. */
function toNextMoon(n: StoryState): StoryState {
  return chooseOrFly({ ...n, moon: (n.moon + 1) as MoonIndex, trips: 0 })
}

/** On the picker: recharge a boat's shields to a full set, for 1 of the Lantern's light0re (the owner, 2026-12-05). */
export function recharge(s: StoryState, boat: Boat): StoryState {
  need(canRecharge(s, boat), 'no recharge for that boat')
  const n = copy(s)
  n.boatShields[boat - 1] = SHIELDS
  n.ore--; n.oreSpent++
  return n
}

/** The choice of boat, for the flight about to start. */
export function pickBoat(s: StoryState, boat: Boat): StoryState {
  need(s.phase === 'picker' && s.boats[boat - 1] === 'ready', 'that boat is not ready')
  return { ...copy(s), boat, phase: 'flying' }
}

/** Leaving m03n: go home with the ore (the commission), or drop it (room for all six moons; the twelve is ready). */
export function chooseOre(s: StoryState, choice: 'home' | 'drop', rand: () => number): StoryState {
  need(s.phase === 'oreChoice', 'no ore choice now')
  const n = copy(s)
  if (choice === 'home') return commission(n, rand)
  n.oreAboard = false
  n.ore = ORE_KEPT                                    // the cargo goes; what opens wormholes and reaches Earth stays
  return toNextMoon(n)
}

/** Leaving m05n: go home with the Lantern, or stay with the last boat (mission 06 is committed now). */
export function chooseLantern(s: StoryState, choice: 'home' | 'stay'): StoryState {
  need(s.phase === 'lanternChoice', 'no last choice now')
  const n = copy(s)
  if (choice === 'home') return end(n, lanternAboard(n) >= ROOM ? 'fullShip' : 'pastTheList')
  n.m06Committed = true
  return chooseOrFly({ ...n, moon: 6, trips: 0 })
}

function end(n: StoryState, ending: Ending): StoryState {
  return { ...n, phase: 'ending', ending }
}

/** Home with the ore. The second freighter comes 60 times in 100 and brings out a share of the people on m04n to m06n, never all (the owner). */
function commission(n: StoryState, rand: () => number): StoryState {
  n.secondFreighter = rand() < SECOND_FREIGHTER
  if (n.secondFreighter) for (const m of SECOND_FREIGHTER_REACH) n.anotherShip[m] = Math.ceil(reachable(n, m) * SECOND_FREIGHTER_SHARE)   // on m06n, of the 8 it can reach
  return end(n, 'commission')
}
