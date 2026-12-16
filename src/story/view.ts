// What the story mode's drawing is given. src/story works these out from the story's state;
// src/render/story draws them and nothing else (the Game Designer's side). Hit areas live with
// the drawing and are exported from there, as shipCards and shareButtonRect are.

/** The moons, 0 to 6, named m00n to m06n. */
export type MoonIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Who speaks, which decides the colour (see "A colour per voice" in the design notes): the ship, the Pilot (later the Captain), and every miner. */
export type Voice = 'lantern' | 'pilot' | 'miner'

/** The chain of moons at the top of a story screen: m00n to m05n always, m06n once named. */
export interface ChainView {
  /** The moons the captain has been told about, in moon order: only whether m06n is among them changes the drawing. */
  named: MoonIndex[]
  /** The moon in play, lit; null on an ending, where none is lit. */
  current: MoonIndex | null
  /** The moons behind, from m00n in order: everyone brought out, or not. On an ending the moon it ended at is among them. */
  passed: MoonOutcome[]
}

/** How a moon was left: everyone brought out (green), or someone left there or lost (red). */
export type MoonOutcome = 'everyone' | 'notEveryone'

/**
 * One transmission, or a card, typed out. Script version 2: lines of any length, wrapped by the drawing
 * at 42 characters (`wrapLine` in src/render/story/screen.ts).
 */
export interface TransmissionView {
  /** The sender in capitals, moon names in lower case: `MINER 0117, m00n`. Null for a card: a block with no speaker (the opening, the endings). */
  sender: string | null
  /** The sender's colour; not used on a card. */
  voice: Voice
  /** Heard faintly: drawn at 0.6 with a broken line and one bar of three lit. */
  faint: boolean
  /** The paragraphs, any length, already filled in; each starts on a new line. On a card a paragraph `# 2047` is a heading. */
  lines: string[]
  /** After m06n, the next ship's Lantern or pilot: the same names as the hero's ship and the hero, drawn set apart from them. */
  next?: boolean
  /** Characters typed so far, counted across the paragraphs in order (`transmissionLength`); equal to their total once it is all shown. */
  typed: number
}

/** A choice made by holding one side. */
export interface ChoiceView {
  /** Each side's words in two lines: left is back or home, right is further in. */
  left: [string, string]
  right: [string, string]
  /** The side being held, if any, and how far the ring has filled, 0 to 1. */
  held: 'left' | 'right' | null
  progress: number
}

/** The *Lantern* drawn from above. */
export interface LanternView {
  /** People aboard: the green places, filled from the stern. */
  aboard: number
  /** 36 with the ore, 70 without. */
  room: number
  /** While the ore is aboard, the hold is drawn as one block of light0re and only the crew deck's 36 places show; once it is dropped, 34 more places stand in the hold beside the ore kept for the way home. */
  oreAboard: boolean
  /** The three boats on the rail, the four, the eight and the twelve: present or lost (a broken outline). */
  boats: [BoatState, BoatState, BoatState]
}

/** A boat on the rail: aboard and ready (all three are, from the start), or lost. */
export type BoatState = 'ready' | 'lost'

/** The story screen: after a trip, leaving a moon, a choice, the briefing or an ending. */
export interface StoryScreenView {
  /** Null on the opening cards, which stand before any moon: no chain and no title. */
  chain: ChainView | null
  /** The moon's name (30 px), or an ending's name (40 px) when `ending` is true. */
  title: string
  ending: boolean
  /** Shown so far, in order; the last may still be typing. */
  transmissions: TransmissionView[]
  /** The moon's people as one mark each (brought out, still there, lost, those in wrecked boats included): on every screen of a moon; null on an ending. */
  people: { aboard: number; still: number; lost: number } | null
  /** The *Lantern* and its counts, on the stop and on the two choices that can end the story; null elsewhere. */
  lantern: LanternView | null
  /** The three lines of count under the *Lantern*: on the *Lantern* n/room, still on the moon, lost. */
  counts: { lantern: number; room: number; moon: string; still: number; lost: number } | null
  /** The choice, once every transmission is shown; null when the screen ends with TAP TO CONTINUE or is still typing. */
  choice: ChoiceView | null
  /** TAP TO CONTINUE: every transmission shown and no choice to make. */
  tapToContinue: boolean
  /**
   * The drift after m06n's escape (2026-12-12): the window the boat got out through (1 to 3), and whether the next Lantern took it
   * aboard; the boat that flew (1 to 3) and the people in it, for its picture. Null on every other screen.
   */
  drift?: { window: number; pickedUp: boolean; boat?: 1 | 2 | 3; aboard?: number } | null
}

/** The boat picker: arcade's, with lost boats as broken outlines and a hold bar under the one held. */
export interface PickerView {
  /**
   * The boats in order, 1 to 3, as arcade's ship numbers: on offer, or lost (kept in place, cannot be chosen). Stowed boats are not shown.
   * `shields`: the boat's own, drawn as in flight (up to 5). `recharge`, above a ready boat with fewer than 3: `offered` while the
   * Lantern has ore to spare, `noOre` once it has none (NO ORE TO SPARE); null above a boat with 3 or more, or a lost one.
   */
  boats: { ship: 1 | 2 | 3; lost: boolean; shields: number; recharge: 'offered' | 'noOre' | null }[]
  /** The boat being held to choose it, and how far its bar has filled, 0 to 1. */
  held: 1 | 2 | 3 | null
  /** The boat whose recharge is being held (its own small bar fills with `progress`); a recharge and a choice are never held at once. */
  recharging: 1 | 2 | 3 | null
  progress: number
  /** The Lantern's light0re, in recharges, and the least it keeps for Earth: `ORE 38 · 4 KEPT FOR HOME`. A recharge costs 1. */
  ore: { load: number; kept: number }
  /** Leaving m05n: the boat held turns its glass green (it is the one the captain flies). */
  captainAboard: boolean
}

/** One mark on the manifest. */
/** `notReached`: after "The commission", someone on m04n to m06n whom no ship brought out. */
/** `drill`: on m06n, those on the drill's brake bars, whom no boat can reach (2026-12-12). */
export type Mark = 'earth' | 'left' | 'dead' | 'anotherShip' | 'missing' | 'onTheirWay' | 'notReached' | 'drill' | 'notPickedUp'

/** The manifest, at a story's ending only. */
export interface ManifestView {
  callsign: string
  /** Under THE MANIFEST: `CAPTAIN [CALLSIGN]`, or `PILOT [CALLSIGN]` when the story ended before the ore choice; with no callsign the one word alone. */
  heading: string
  /** One row per moon the captain was told about, in moon order, one mark per person; a missing number is drawn as three dots. */
  rows: { moon: MoonIndex; marks: Mark[] }[]
  /** Three or four counts, each a number over its label in the mark's colour. */
  counts: { mark: Mark; label: string; value: number }[]
  /** How many of the counts are showing yet: they appear one after another, 0.9 s apart, each keeping its place. */
  countsShown: number
  /** `COMMISSION PAID`, `COMMISSION PAID, LESS THREE BOATS` (gold) or `NO COMMISSION` (dim). */
  cargo: string
  /** The eight endings in order: reached in any story so far, and the one just reached. */
  lamps: { name: string; lit: boolean; justReached: boolean }[]
}

/** The story's in-flight HUD, in place of arcade's mission counter and score. */
export interface StoryFlightView {
  /** `m02n`, in the HUD's blue. */
  moon: string
  /** The people still on the moon, as a row of small figures; one leaves when someone is picked up. */
  still: number
  aboard: number
  seats: number
  /** Mission 06: the captain is in the boat, and its glass is green. */
  captainAboard: boolean
  /**
   * m06n's escape windows (2026-12-12), for the lane mark and the miners' call; null on every other flight. The game state
   * (g.story) has the same: `windows` opened, `missed`, `open`, `openedAt`.
   */
  escape?: { windows: number; of: number; missed: number; open: boolean; sinceOpened: number; call: { sender: string; lines: string[] } | null } | null
}

/** The places within a moon the dev control can jump to. */
export type DevPlace = 'trip' | 'afterTrip' | 'stop' | 'leaving' | 'choice' | 'boats'

/** The dev control's panel (amber, dashed: never like the game). */
export interface DevPanelView {
  moon: MoonIndex
  place: DevPlace
  /** The places that exist at that moon (`choice` only at m03n and m05n). */
  places: DevPlace[]
  /** State steppers, or This trip's steppers when opened in flight. */
  inFlight: boolean
  state: { lantern: number; still: number; lost: number; boats: [boolean, boolean, boolean]; oreAboard: boolean }
  trip: { aboard: number; shields: number }
  chance: { secondFreighter: 'chance' | 'yes' | 'no'; lanternHome: 'chance' | 'yes' | 'no'; pickup: 'chance' | 'yes' | 'no' }
  /** The eight endings by name, for "Show an ending". */
  endings: string[]
  feel: { typingPerSecond: number; holdSeconds: number }
  /** Rocks pass through the boat (play testing only). */
  invincible: boolean
}

/** The start screen's two entries. */
export interface StartEntriesView {
  /** `STORY`, or `STORY · m02n` with a story under way. */
  storyLabel: string
}
