import { describe, expect, test } from 'vitest'
import { shieldDrops } from '../../src/game/tuning'
import { MOON_PEOPLE, ORE_KEPT, ORE_PIECES_AFTER_DROP, ORE_START, ROOM, ROOM_WITH_ORE } from '../../src/story/numbers'
import {
  afterLeaving, canGoBack, canRecharge, chooseLantern, chooseOre, endTrip, goBack, goOn, lanternAboard, newStory, oreToSpare, pickBoat, readyBoats, recharge, startFlying, still, tripSetup,
  type Boat, type StoryState,
} from '../../src/story/story'
import { storyStartSpeed } from '../../src/story/numbers'

const never = () => 0.99, always = () => 0
// Flies a trip: saves `picked` (or loses the boat with them aboard).
const trip = (s: StoryState, picked: number, destroyed = false, shields = 2) => endTrip(s, { picked, destroyed, shieldsLeft: shields }, never)
// The picker, when it is up: the boat given, or the one it offers first (the boat in use while it is ready, else the biggest).
const pick = (s: StoryState, b?: Boat) => s.phase === 'picker' ? pickBoat(s, b ?? s.boat) : s
const back = (s: StoryState, b?: Boat) => pick(goBack(s), b)
const begin = (b: Boat = 1) => pick(startFlying(newStory()), b)

describe('story rules', () => {
  test('STORY-01 a story starts at m00n with the briefing, all three boats ready, m00n named', () => {
    const s = newStory()
    expect([s.phase, s.moon, s.boats, s.named, s.oreAboard]).toEqual(['briefing', 0, ['ready', 'ready', 'ready'], [0], true])
    expect(MOON_PEOPLE).toEqual([6, 7, 11, 12, 16, 18, 20])
    expect([ROOM_WITH_ORE, ROOM]).toEqual([36, 70])
    expect(still(s)).toBe(6)
  })

  test('STORY-02 a trip saves people to the Lantern; going back flies a return for those still there, the boat with the shields it came back with', () => {
    let s = begin()
    expect(tripSetup(s)).toMatchObject({ level: 1, boat: 1, people: 6, isReturn: false, shields: 3 })
    s = trip(s, 4, false, 1)
    expect([s.phase, still(s), lanternAboard(s)]).toEqual(['stop', 2, 4])
    s = back(s)
    expect(tripSetup(s)).toMatchObject({ level: 1, boat: 1, people: 2, isReturn: true, shields: 1, startSpeed: storyStartSpeed(1) })   // the same boat; speed starts again; no free recharge
    s = trip(s, 2)
    expect([still(s), lanternAboard(s)]).toEqual([0, 6])
    expect(() => goBack(s)).toThrow()                                 // nobody left: no going back
  })

  test('STORY-03 the chain grows only when a screen\'s lines name a moon (see STORY-L03 to L05)', () => {
    const s = begin()
    expect(trip(s, 4).named).toEqual([0])                         // the stop itself names nothing until its lines are shown
  })

  test('STORY-04 boats: all three ready from m00n, chosen before each moon\'s first flight; a lost boat is gone; after a loss the picker comes back', () => {
    const at0 = startFlying(newStory())
    expect([at0.phase, readyBoats(at0)]).toEqual(['picker', [1, 2, 3]])
    let s = pick(at0, 3)
    expect(tripSetup(s)).toMatchObject({ boat: 3, seats: 12 })
    s = trip(s, 2, true)                                              // the twelve lost with two aboard
    expect([s.boats, s.dead[0], s.phase]).toEqual([['ready', 'ready', 'lost'], 2, 'stop'])
    s = goBack(s)
    expect([s.phase, readyBoats(s), s.boat]).toEqual(['picker', [1, 2], 2])   // two left: choose again, the biggest offered first
    s = pick(s, 1)
    expect(tripSetup(s)).toMatchObject({ boat: 1, shields: 3, people: 4, isReturn: true })   // a boat not yet flown has its full set
    s = goBack(trip(s, 1))
    expect([s.phase, s.boat]).toEqual(['picker', 1])                  // the picker before every flight, the boat in use offered first
    s = afterLeaving(goOn(trip(pick(s), 3)))
    expect([s.phase, s.moon]).toEqual(['picker', 1])                  // the next moon: choose again
    expect([pick(s, 2).phase, pick(s, 2).boat, pick(s, 2).moon]).toEqual(['flying', 2, 1])
    // one boat left: the picker still comes, for its shields (the owner, 2026-12-05)
    let one = pick(startFlying(newStory()), 1)
    one = pick(goBack(trip(one, 0, true)), 2)
    one = goBack(trip(one, 0, true))
    expect([one.phase, one.boat, readyBoats(one)]).toEqual(['picker', 3, [3]])
  })

  test('STORY-05 losing the last boat ends the story: the empty rail, or the commission with the ore still aboard', () => {
    let s = begin(1)
    s = trip(s, 0, true); s = trip(pick(goBack(s), 2), 0, true)
    expect(s.boats).toEqual(['lost', 'lost', 'ready'])
    s = trip(back(s), 1, true)
    expect([s.phase, s.ending]).toEqual(['ending', 'commission'])     // the ore is still aboard before m03n
  })

  test('STORY-06 leaving m03n puts the ore choice whatever the count; going home is the commission, with its chance outside the run', () => {
    let s = begin()
    for (let m = 0; m < 3; m++) { s = trip(s, 3); s = pick(afterLeaving(goOn(s))) }
    s = afterLeaving(goOn(trip(s, 3)))
    expect(s.phase).toBe('oreChoice')                                 // only 12 aboard, the choice is still put
    const yes = chooseOre(s, 'home', always), no = chooseOre(s, 'home', never)
    expect([yes.ending, yes.secondFreighter, no.secondFreighter]).toEqual(['commission', true, false])
    expect(yes.anotherShip.some(n => n > 0)).toBe(true)
    expect(no.anotherShip.every(n => n === 0)).toBe(true)
    const dropped = chooseOre(s, 'drop', never)
    expect([dropped.oreAboard, dropped.boats[2]]).toEqual([false, 'ready'])
  })

  test('STORY-07 leaving m05n: home is past the list, or a full ship with every place taken; staying commits mission 06 at once', () => {
    let s = begin()
    for (let m = 0; m < 5; m++) {
      s = trip(s, still(s)); s = afterLeaving(goOn(s))
      if (s.phase === 'oreChoice') s = chooseOre(s, 'drop', never)
      s = pick(s)
    }
    const full = afterLeaving(goOn(trip(s, still(s))))
    expect([full.phase, lanternAboard(full)]).toEqual(['lanternChoice', ROOM])
    expect(chooseLantern(full, 'home').ending).toBe('fullShip')
    const short = afterLeaving(goOn(trip(s, 3)))
    expect(chooseLantern(short, 'home').ending).toBe('pastTheList')
    const stay = chooseLantern(full, 'stay')
    expect([stay.m06Committed, stay.phase]).toEqual([true, 'picker'])
    const flying = pickBoat(stay, 3)
    // m06n: only 8 of its 20 can be reached, and its way out is three escape windows (2026-12-12)
    expect([flying.moon, flying.phase, tripSetup(flying)]).toEqual([6, 'flying', expect.objectContaining({ level: 7, people: 8, boat: 3, isReturn: false, escapeWindows: 3 })])
    // mission 06 is one trip: out with all the boat could carry and a full ship, out, or lost; then picked up (always) or not
    const out = (picked: number, lantern: () => number = never, window = 1) => endTrip(flying, { picked, destroyed: false, shieldsLeft: 1, window }, lantern, always)
    expect(out(8).ending).toBe('lightThatStayed')                       // a twelve with all 8 reachable aboard
    expect(out(5).ending).toBe('home')
    expect(out(8, always).ending).toBe('lightboat')                     // the ship lost on automatic, 2 in 10
    expect(endTrip(flying, { picked: 7, destroyed: true, shieldsLeft: 0 }, never).ending).toBe('lostAtTheHeart')
    expect(() => goBack(out(5))).toThrow()
  })

  test('STORY-07b m06n: the pickup comes at the odds of the window the boat got out through, however many are aboard; not picked up is No answer', () => {
    let s = begin()
    for (let m = 0; m < 5; m++) {
      s = trip(s, still(s)); s = afterLeaving(goOn(s))
      if (s.phase === 'oreChoice') s = chooseOre(s, 'drop', never)
      s = pick(s)
    }
    const flying = pickBoat(chooseLantern(afterLeaving(goOn(trip(s, still(s)))), 'stay'), 3)
    const at = (window: number, roll: number, picked = 6) => endTrip(flying, { picked, destroyed: false, shieldsLeft: 1, window }, never, () => roll)
    // 9, 7 and 5 in 10: a roll just under the odds is picked up, just over is not
    for (const [w, odds] of [[1, 0.9], [2, 0.7], [3, 0.5]]) {
      expect([at(w, odds - 0.01).escape, at(w, odds - 0.01).ending]).toEqual([{ window: w, pickedUp: true }, 'home'])
      expect([at(w, odds + 0.01).escape, at(w, odds + 0.01).ending]).toEqual([{ window: w, pickedUp: false }, 'noAnswer'])
      expect(at(w, odds + 0.01, 1).ending).toBe('noAnswer')            // however many are aboard
    }
    const lost = at(2, 0.99, 6)
    expect([lost.saved[6], lost.dead[6]]).toEqual([0, 6])              // not picked up: those aboard die with the Captain
    // a boat that did not get out has no pickup: destroyed, or pulled in after the last window
    expect(endTrip(flying, { picked: 4, destroyed: true, shieldsLeft: 0 }, never, () => 0).escape).toBeNull()
    // a four leaving with 4, every seat taken, and the Lantern full: the light that stayed
    const four = pickBoat(chooseLantern(afterLeaving(goOn(trip(s, still(s)))), 'stay'), 1)
    expect(endTrip(four, { picked: 4, destroyed: false, shieldsLeft: 1, window: 3 }, never, always).ending).toBe('lightThatStayed')
    expect(endTrip(four, { picked: 3, destroyed: false, shieldsLeft: 1, window: 3 }, never, always).ending).toBe('home')
  })

  test('STORY-08 moves are pure: the state given is never changed', () => {
    const s = begin()
    const copy = JSON.stringify(s)
    trip(s, 3); goBack(trip(s, 3)); goBack(trip(s, 2, true))
    expect(JSON.stringify(s)).toBe(copy)
  })

  test('STORY-09 three trips to a moon at most: the third has one wormhole, and missing it loses the boat on the orbit', () => {
    let s = begin(1)                                                  // m00n: 6 people, the four
    expect(tripSetup(s).oneWormhole).toBe(false)
    s = back(trip(s, 1))
    expect(tripSetup(s).oneWormhole).toBe(false)                     // the second trip: laps as before
    s = back(trip(s, 1))
    expect(tripSetup(s).oneWormhole).toBe(true)                      // the third: one wormhole
    const out = trip(s, 2)
    expect([out.trips, still(out), canGoBack(out)]).toEqual([3, 2, false])
    expect(() => goBack(out)).toThrow()                               // no fourth trip; going on is still there
    expect(goOn(out).phase).toBe('leaving')
    const lostThird = trip(s, 1, true)                                // a boat lost on the third trip counts as a trip too
    expect(canGoBack(lostThird)).toBe(false)
    // the third trip's wormhole missed with 3 aboard: a lost boat, those aboard with it, and the story goes on
    const stuck = endTrip(s, { picked: 3, destroyed: false, shieldsLeft: 2, stuck: true }, never)
    expect([stuck.phase, stuck.boats[0], stuck.boatsLost, stuck.dead[0], lanternAboard(stuck), still(stuck), stuck.lastTrip]).toEqual(['stop', 'lost', 1, 3, 2, 1, { picked: 3, destroyed: true, boat: 1, stuck: true }])
    const last = endTrip({ ...s, boats: ['ready', 'lost', 'lost'] }, { picked: 3, destroyed: false, shieldsLeft: 2, stuck: true }, never)
    expect([last.phase, last.ending]).toEqual(['ending', 'commission'])   // the last boat stuck: as when the last boat is lost
    // mission 06 is one flight: the limit does not reach it
    let m6 = newStory(); m6 = { ...m6, phase: 'flying', moon: 6, trips: 0 }
    expect(tripSetup(m6).oneWormhole).toBe(false)
  })

  test('STORY-10 shields cost ore: each boat keeps its own; a recharge on the picker costs 1 and fills a boat to 3, while the ore is aboard and above what is kept', () => {
    let s = begin(1)
    expect([s.ore, s.oreSpent, s.boatShields]).toEqual([ORE_START, 0, [3, 3, 3]])
    expect([ORE_START, ORE_KEPT]).toEqual([38, 4])
    s = goBack(trip(s, 1, false, 1))                                   // back with 1 shield: the picker offers a recharge on the four only
    expect([canRecharge(s, 1), canRecharge(s, 2), canRecharge(s, 3)]).toEqual([true, false, false])
    const r = recharge(s, 1)
    expect([r.boatShields, r.ore, r.oreSpent, r.phase]).toEqual([[3, 3, 3], ORE_START - 1, 1, 'picker'])   // still choosing
    expect(canRecharge(r, 1)).toBe(false)                                // full: not offered again
    expect(() => recharge(r, 1)).toThrow()
    expect(tripSetup(pickBoat(r, 1)).shields).toBe(3)
    expect(tripSetup(pickBoat(s, 1)).shields).toBe(1)                   // not recharged: flies with what it has
    // a boat keeps its own shields to the next moon; the others are untouched
    let on = afterLeaving(goOn(trip(pickBoat(s, 1), 0, false, 2)))
    expect([on.moon, on.boatShields]).toEqual([1, [2, 3, 3]])
    on = { ...on, boatShields: [5, 3, 3] }                              // spares picked up in flight are kept, and no recharge is offered
    expect(canRecharge(on, 1)).toBe(false)
    // no ore to spare: none offered
    expect(canRecharge({ ...s, ore: ORE_KEPT }, 1)).toBe(false)
    expect(oreToSpare({ ...s, ore: ORE_KEPT + 1 })).toBe(true)
  })

  test('STORY-11 the drop takes the ore to what is kept and ends recharging; pieces of ore in flight come where shield drops do, then on every flight back and on m06n', () => {
    let s = begin(1)
    expect(tripSetup(s).drops).toBe(shieldDrops(1))                     // a first flight: the mission's own
    s = back(trip(s, 1))
    expect(tripSetup(s).drops).toBe(0)                                  // a flight back, ore aboard: none
    for (let m = 0; m < 3; m++) { s = trip(s, still(s)); s = pick(afterLeaving(goOn(s))) }
    expect(tripSetup(s)).toMatchObject({ level: 4, drops: shieldDrops(4) })
    s = afterLeaving(goOn(trip(s, still(s) - 2, false, 0)))
    const dropped = chooseOre(s, 'drop', never)
    expect([dropped.oreAboard, dropped.ore, dropped.phase, dropped.boatShields[0]]).toEqual([false, ORE_KEPT, 'picker', 0])
    expect(canRecharge(dropped, 1)).toBe(false)                         // the only shields now are found in flight
    let m4 = pick(dropped)
    expect(tripSetup(m4)).toMatchObject({ level: 5, shields: 0, drops: shieldDrops(5) })   // the moon's first flight: as before
    m4 = back(trip(m4, 1, false, 1))
    expect(tripSetup(m4)).toMatchObject({ isReturn: true, shields: 1, drops: ORE_PIECES_AFTER_DROP })
    const m6: StoryState = { ...dropped, phase: 'flying', moon: 6, trips: 0 }
    expect(tripSetup(m6).drops).toBe(ORE_PIECES_AFTER_DROP)
    expect(ORE_PIECES_AFTER_DROP).toBe(2)
    // with three trips to each of four moons, at most 12 recharges come before the drop: the cargo never runs out
    expect(ORE_START - 12).toBeGreaterThan(ORE_KEPT)
  })
})

