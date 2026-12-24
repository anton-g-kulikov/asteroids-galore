// The story mode's numbers, in one place (see "Planned: story mode rules" in _meta/game-design.md).
// Confirmed by the owner: the people on each moon and the Lantern's room. The rest are the
// Engineer's proposal, flown in the headless check (sim/story) and used as starting values.

import { levelTarget, shipSeats, startSpeed } from '../game/tuning'

/** People on m00n to m06n (confirmed by the owner). */
export const MOON_PEOPLE = [6, 7, 11, 12, 16, 18, 20]

/** The Lantern's places: with its cargo of ore aboard (the first four moons), and with the ore dropped (the first six). */
export const ROOM_WITH_ORE = 36
export const ROOM = 70

/** The second freighter after "The commission" comes this often (the owner's 60 in 100). */
export const SECOND_FREIGHTER = 0.6
/** Of each moon's people still there, the share the second freighter brings out (the Engineer's proposal: the script says only "[N] of those still there"). */
export const SECOND_FREIGHTER_SHARE = 0.5
/** The Lantern sent home alone is lost this often (the owner's 2 in 10). */
export const LANTERN_LOST = 0.2

/**
 * Trips to a moon, m00n to m05n: at most three, the first and two back (the owner, 2026-12-05: the Lantern can
 * hold a wormhole open only so far from where it is). The third has a single wormhole, at the end of its first lap.
 */
export const MAX_TRIPS = 3

/**
 * m06n's way out (the owner, 2026-12-12: "Build it", the Engineer's rules as flown headless): no wormhole to Earth. Of its
 * 20 people only M06_REACHABLE can be reached (the owner: "only 8"); the rest are on the drill's brake bars. The miners hold
 * the drill for ESCAPE_WINDOWS escape windows; the boat that gets out drifts, and the next Lantern picks it up with the odds
 * of the window it took (PICKUP_ODDS, first to last), however many are aboard.
 */
export const M06_REACHABLE = 8
/** On m06n, those on the drill's brake bars: never reachable, neither left behind nor dead (a line of their own on the manifest). */
export const HELD_THE_DRILL = MOON_PEOPLE[6] - M06_REACHABLE
export const ESCAPE_WINDOWS = 3
export const PICKUP_ODDS = [0.9, 0.7, 0.5]

/** A return flight is the last part of the mission's target: this share of it (the Engineer's proposal). */
export const RETURN_SHARE = 1 / 3
/** Mission 06's target, in parsecs; its way out also opens as soon as the boat is full (the Engineer's proposal). */
export const M06_TARGET = 2000

/**
 * The Lantern's light0re, in recharges (the owner, 2026-12-05: "1 ore per recharge", and "much more than 8 ore at
 * the start (probably an amount of max crew we can potentially pick up + minimum to get to earth)"): it starts with
 * the 34 places the drop opens and the 4 it keeps to reach Earth. A recharge costs 1 while it has more than it keeps,
 * and fills a boat to SHIELDS; the drop takes it to ORE_KEPT, and no recharge comes after. With three trips to each
 * of four moons there are at most 12 recharges before the drop, so the cargo never runs out.
 */
export const ORE_START = 38
export const ORE_KEPT = 4
/** After the drop the only shields are pieces of light0re in flight: this many on every flight back, and on m06n (the Engineer's, agreed for the play test). */
export const ORE_PIECES_AFTER_DROP = 2

/** Seats of the four, the eight and the twelve. */
export const boatSeats = (boat: number): number => shipSeats(boat)

/** A story mission's starting speed: missions 04 and 05 start at mission 03's (the owner's decision). */
export const storyStartSpeed = (level: number): number => startSpeed(level === 5 || level === 6 ? 4 : level)

/** A story mission's target in parsecs: arcade's, but mission 06's own. */
export const storyTarget = (level: number): number => level === 7 ? M06_TARGET : levelTarget(level)

/**
 * Minutes until each moon m00n to m05n is out of the Lantern's range, as the hint before a second trip says them (the novel's
 * numbers; the owner, 2026-12-19: exact numbers every time, not "for long"). Fixed, said as the ship knows them, not a clock.
 */
export const OUT_OF_RANGE_MINUTES = [82, 33, 31, 44, 38, 35]

/** The same, as the warning before a third trip says them: fewer, because a trip has passed (m03n's 27 leaves the novel's "up to twenty minutes or so" to decide, less the one orbit the boat needs). */
export const OUT_OF_RANGE_MINUTES_LATER = [30, 13, 12, 27, 14, 17]
