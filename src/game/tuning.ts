// The numbers that shape the game. What each one does for the player is
// described in _meta/game-design.md.

// The play field has one fixed shape on every device; the window only scales it.
export const FIELD_W = 400
export const FIELD_H = 720
export const STEP = 1 / 60           // seconds per simulation step, on every device
export const LAUNCH_TIME = 0.6       // seconds the ship takes to come out of a wormhole at the start of every mission (the owner, 2026-12-05)

export const SPEED_GAIN = 1.3        // speed multiplier gained over a level's parsec target, whatever its length
/**
 * Story flights: the speed multiplier gained over each lap of the orbit. Half of arcade's, so a lap lasts
 * longer and the orbit gets fast later (the owner, 2026-12-04: "the curve is too steep, the levels are too
 * short because of it"). An object so the headless check can fly other values; the game never changes it.
 */
export const STORY_SPEED = { gain: 0.65 }
/** Story: seconds the boat flies on after missing a moon's third and last wormhole, before the story ends on the orbit (the Engineer's choice, 2026-12-05). */
export const STUCK_SECONDS = 5
/** Story, m06n: the climb lane's width, an escape window's way out (the Designer's 100, 2026-12-12). It is taken when the boat's centre comes within half of it. */
export const ESCAPE_LANE = 100
/** Story, m06n: seconds of its own drift the climb lane starts above the field, so the miners' call and the Designer's marker on the top edge come first (the owner, 2026-12-19: "Make all four m06n fixes."). */
export const ESCAPE_LEAD = 2

export const LEVEL_MIN_TIME = 20     // seconds of dodging before a level can end
export const LAST_LEVEL = 7          // the wormhole of this level is the way home
export const WELL_TIME = 6           // seconds an empty ship parks in one spot for the deepest gravity well; crew shorten it
export const WELL_AHEAD = 4          // well centre sits this many ship radii above the ship's centre
export const WELL_PULL = 780         // how hard a well pulls rocks in, before ship mass and speed
export const DILEMMA_EVERY = 3       // every Nth rescue is a "save these or those" choice
export const SHIELDS = 3             // every level starts with at least this many
export const MAX_SHIELDS = 5         // a ship holds no more than this
export const GRACE = 2               // seconds the ship cannot be hit after losing a life
export const SEAT_WAIT = 4            // seconds from a seat opening on a full ship to the next planetoid
export const SLOW_TIME = 1.4         // real seconds of slow motion when a two-crew pair comes into view
export const SLOW_SCALE = 0.3        // game speed at the depth of the slow motion

const at = <T>(list: T[], l: number): T => list[Math.max(1, Math.min(l, list.length)) - 1]

/** Parsecs to fly within the level. */
export const levelTarget = (l: number): number => at([500, 750, 1250, 2000, 2500, 3000, 3500], l)

/** Speed multiplier a level starts at. */
export const startSpeed = (l: number): number => at([1, 1, 1, 1, 1.4, 1.8, 2.2], l)

/**
 * Speed multiplier for a level. It follows progress, not the clock: `progress`
 * is the share of the level's target flown, and speed rises in a straight line
 * by SPEED_GAIN over the target, whatever the level's length, and keeps rising
 * at the same rate for as long as the ship stays on. There is no ceiling.
 */
export const speedAt = (l: number, progress: number): number => startSpeed(l) + progress * SPEED_GAIN

/** Shield arcs that drift down the field during the level, evenly spaced over its first DROPS_WITHIN. */
export const shieldDrops = (l: number): number => at([0, 0, 0, 2, 6, 4, 0], l)
export const DROPS_WITHIN = 2 / 3
export const CHOICE_EVERY = 2        // every Nth shield drop arrives as "2 crew, 3 crew or a shield"

/** Seconds until a missed wormhole returns: dealt in a random order, reshuffled when all are used. */
export const WORM_WAITS = [16, 19, 22, 25, 28]

// There are three ships, numbered 1 to 3. Seats, size, steering and what a crew
// member left behind costs all belong to the ship, not to the mission: the
// player chooses the ship between missions. Every run starts in ship 1.
export const SHIPS = 3
/** The missions after which the next ship up is offered. One step per stop, and a declined step is not offered twice. */
export const CHOICES = [2, 4]

/** Seats: 4, 8, 12. */
export const shipSeats = (s: number): number => at([4, 8, 12], s)

/** The seats as a full rectangle: [seats across, rows]. */
export const shipGrid = (s: number): [number, number] => at<[number, number]>([[2, 2], [2, 4], [3, 4]], s)

/** Ship radius, in field units. */
export const shipRadius = (s: number): number => at([13, 17.5, 20], s)

/** Steering speed: the smallest ship is the quickest. */
export const handling = (s: number): number => at([1, 0.8, 0.7], s)

/**
 * The share of a mission's score that each crew member left behind takes.
 * It is the same 5% in every ship; it is kept per ship so that it can be tuned.
 */
export const missCost = (s: number): number => at([0.05, 0.05, 0.05], s)

/** How much each crew member on board adds to the ship's mass, which deepens the well dug while parked and digs it sooner. */
export const CREW_MASS = 0.05

/** Parsecs into a run before the first planetoid appears: the opening is rocks alone. */
export const FIRST_RESCUE = 200

/**
 * Seconds between stranded crews, [min, max] per level. Kept sparse so the seats
 * fill over the whole level instead of in its first moments. Level 1 is shorter
 * and starts its crews late, so its gap is tighter.
 */
export const rescueGap = (l: number): [number, number] => l === 1 ? [11, 15] : [15, 20]
