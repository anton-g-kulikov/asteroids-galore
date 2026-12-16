import type { SoundEvent } from './events'
import type { Records } from './records'

/** `between`: the results screen shown after a wormhole, before the next level starts. */
/** `launch`: the ship flying in from below as a run starts, before anything of the run is dealt. */
export type GameState = 'menu' | 'launch' | 'play' | 'between' | 'over' | 'won'

export interface Ship { x: number; y: number; vx: number; r: number }

export interface Crater { a: number; d: number; r: number }

export interface Asteroid {
  x: number
  y: number
  r: number
  shape: number[]       // rim radius at each vertex, as a fraction of r
  craters: Crater[]
  vx: number            // px/s
  vy: number            // multiplied by the scroll speed
  rot: number
  spin: number
  shade: number         // index into the rock palette
  gy: number            // extra fall speed picked up from the ship's gravity (px/s)
  people: number        // stranded crew waiting for pickup
  planet?: boolean      // a planetoid: round and coloured, where stranded crew are found
  dead?: boolean        // destroyed by hitting the ship
  dealt?: boolean       // story: its people have been taken from the moon's
}

export interface Particle {
  x: number; y: number; vx: number; vy: number
  life: number; max: number; size: number; color: string
}

/** A crew member thrown off the ship by a hit, drifting away. */
export interface Castaway { x: number; y: number; vx: number; vy: number; rot: number; spin: number; life: number }

export interface Floater { x: number; y: number; str: string; life: number }

export interface Star { x: number; y: number; z: number }   // x, y as fractions of the field

/** What one finished level added to the run. */
export interface LevelResult {
  level: number
  ship: number       // the ship it was flown in, 1 to 3
  saved: number      // crew delivered at the wormhole that ended it
  missed: number     // crew who drifted past during it
  distance: number   // whole parsecs flown in it
  lost?: number      // crew who went down with the ship, when the level ended in its destruction
}

export interface Well { x: number; y: number; dwell: number; depth: number }

/** A wormhole, or on m06n a climb lane (`lane`): taken when the ship's centre comes within `r` of (x, y). */
export interface Wormhole { x: number; y: number; r: number; lane?: boolean }

/** A shield arc drifting down the field; flying through it adds a shield. `fall` is its share of the scroll speed. */
export interface Drop { x: number; y: number; r: number; fall: number }

/** How a run ended: what a row of the board says besides the score. */
export interface RunEnd {
  /** `won`: went home through the last wormhole. `over`: ship destroyed. */
  outcome: 'won' | 'over'
  /** Mission the run ended on. */
  level: number
  /** Whole parsecs flown in the last mission; 0 when the run never reached it. */
  finalDistance: number
  /** The ship the run ended in, 1 to 3; 0 when it was not recorded. */
  ship: number
}

/** One line of a leaderboard, ready to draw. */
export interface BoardRow { rank: number; callsign: string; value: number; me: boolean; end: RunEnd | null }

/** Someone else's run, opened from a share link. */
export interface SharedRun {
  callsign: string
  outcome: 'won' | 'over'
  score: number
  saved: number
  distance: number
}

export interface Game {
  // Field size and base unit: fixed (see FIELD_W, FIELD_H); the window only scales the picture
  W: number
  H: number
  U: number
  /** The dev control's invincibility, for play testing in a local build: rocks pass through the ship. */
  invincible?: boolean

  state: GameState
  stateTime: number      // seconds since the state began
  clock: number          // seconds since load; drives animations
  /** What the next run, or the one in flight, is dealt from. Shown on the start screen. */
  seed: number

  time: number
  speed: number
  distance: number       // parsecs flown; the score is this times the crew saved
  spawnTimer: number
  shake: number
  flash: number

  level: number
  /** The ship in use, 1 to 3: see SHIPS. Chosen between missions. */
  shipType: number
  /** The ship marked in the fleet before the last mission; a key press moves it. */
  pick: number
  levelTime: number
  levelScore: number
  onboard: number        // crew in the seats right now: not saved until the next wormhole
  /** Seconds the ship has had every seat taken; 0 while a seat is free. */
  /** What happened since the sound last looked: appended by the simulation, emptied by the player. */
  events: SoundEvent[]
  fullFor: number
  saved: number          // crew delivered through a wormhole; safe for good
  lost: number           // crew who were on board when the ship was destroyed
  missed: number         // crew that drifted past without being picked up
  rescueTimer: number
  rescueCount: number
  /** One entry per level finished so far in this run. */
  results: LevelResult[]
  /** The distance and missed count when the current level began, to work out its result. */
  levelFrom: { distance: number; missed: number }

  wormhole: Wormhole | null   // exit to the next level, once the level's goals are met
  wormTimer: number
  /** Waits still to be dealt to missed wormholes: see WORM_WAITS. */
  wormWaits: number[]
  /** Wormholes that have appeared on this level. */
  wormCount: number
  drops: Drop[]
  /** Shield drops that have appeared on this level. */
  dropCount: number

  // Gravity: the longer the ship sits in one place, the deeper the well it digs.
  // Wells stay where they were dug. When the ship leaves one it is left behind,
  // still pulling asteroids in while it slowly relaxes, and a fresh well starts
  // at the ship. wells[0] is always the one the ship is sitting in.
  wells: Well[]
  gridOff: number

  shields: number             // shields left; a hit with none destroys the ship
  grace: number               // seconds of protection left after a hit
  slowmo: number              // slow-motion seconds left
  slowWatch: { y: number } | null   // the rock or wormhole whose arrival triggers the slow motion

  newBest: boolean
  records: Records
  /** The leaderboard from the cloud; null until loaded (or for good, when there is no cloud). */
  board: BoardRow[] | null
  /** True while the leaderboard screen is open over an end screen. */
  boardOpen: boolean
  /** True once the run on the end screen has a link to share. */
  shareReady: boolean
  /** Seconds left of the "copied" note on the share button. */
  shareNote: number
  /** The run from the share link this page was opened with, shown on the start screen. */
  shared: SharedRun | null
  /** A story-mode flight (see src/story); null in arcade, where none of it applies. */
  story: StoryFlight | null

  ship: Ship
  asteroids: Asteroid[]
  particles: Particle[]
  floaters: Floater[]
  castaways: Castaway[]
  stars: Star[]
}

/**
 * What a story-mode flight needs from the simulation: the moon's people, its own target, which is one
 * lap, and its speed. The owner's orbit (2026-11-22): the wormhole comes once a lap, at the lap's end;
 * steering past it is staying for another lap, and the speed keeps rising. Crew are dealt as arcade
 * deals them, from the moon's people; nobody knows in advance where they are.
 */
export interface StoryFlight {
  /** The moon's people who can still be sent this lap: not on a planetoid in sight, and not left behind in this lap. */
  onMoon: number
  /** People left behind this lap (their planetoid drifted past): they are on the moon again when the lap ends (the owner, 2026-12-05). */
  waiting: number
  /** Laps flown: the count at which `waiting` was last given back to the moon. */
  lap: number
  /** One lap, in parsecs: the mission's target (mission 06 has its own). */
  target: number
  /** The mission's starting speed (missions 04 and 05 start at mission 03's). A flight back starts at it again. */
  startSpeed: number
  /** Mission 06: the way out also opens as soon as the boat is full. */
  wayOutWhenFull: boolean
  /** When the lap in progress began, in the flight's seconds (`levelTime`): the moment its wormhole opened above the field, if one did. */
  lapAt: number
  /** When a wormhole last went by the boat untaken (its top edge past the boat), in the flight's seconds; null until one has. */
  passedAt: number | null
  /** When the wormhole now in the field opened, in the flight's seconds: a wormhole goes by once. */
  openedAt: number
  /** Laps whose wormhole has come. */
  gates: number
  /** A moon's third trip: one wormhole only, at the end of the first lap (the owner, 2026-12-05). */
  oneWormhole: boolean
  /** Seconds since that one wormhole was missed: the boat is on the orbit with no way out; null until then. */
  stranded: number | null
  /** The shield drops this flight brings, spread as a mission's are: the mission's own on a first flight, none on a flight back unless set. */
  drops: number
  /**
   * m06n (2026-12-12): its way out is an escape window, a climb lane, and the miners hold the drill for this many; 0 elsewhere.
   * A window opens at each lap's end, and early when the boat is full or everyone it can reach is aboard.
   */
  escapeWindows: number
  /** Escape windows opened so far (0 to escapeWindows), the early ones counted. */
  windows: number
  /** Escape windows gone by untaken (left the foot of the field). The last one missed, the moon pulls the boat in. */
  missed: number
  /** An escape window is open now: its lane is in the field. */
  open: boolean
  /** The window the boat escaped through (1 to escapeWindows); 0 until it has. */
  escaped: number
  /** The last window went by untaken: the moon has the boat, and those aboard are lost. */
  pulledIn: boolean
}
