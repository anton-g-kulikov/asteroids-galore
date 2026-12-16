import type { Mark, Voice } from '../../story/view'

// The story's colours. Each is one the game already uses for the same thing.
export const LINE = '#5ff5ff'     // the ship's own line of light
export const BLUE = '#7fdcff'     // the HUD's blue; light0re
export const GOLD = '#ffd166'
export const GREEN = '#5dffa0'    // a person aboard
export const ORANGE = '#ff7b54'   // a person lost
export const PALE = '#8fc4cc'     // an empty place
export const SUIT = '#ffe66b'     // the figures on the rocks
export const VIOLET = '#b48cff'   // the wormholes
/** The dev control's amber: no control of the game itself uses it. */
export const DEV = '#ff9a3c'

/**
 * A colour per voice. Script version 2 has three: the *Lantern* in the ship's line, the Pilot (later the
 * Captain) in the green of a person aboard, as the boat's glass when the Captain flies, and every miner in
 * the figures' yellow.
 */
export const VOICE: Record<Voice, string> = { lantern: LINE, pilot: GREEN, miner: SUIT }
/** A card's words: white, a little softer than a transmission's; its headings (the opening's years) in the ship's line. */
export const CARD = 'rgba(255,255,255,.86)'

/** The colour a mark on the manifest, and its count, is drawn in. */
export const MARK: Record<Mark, string> = { earth: GREEN, left: PALE, dead: ORANGE, anotherShip: BLUE, missing: GREEN, onTheirWay: BLUE, notReached: VIOLET, drill: SUIT, notPickedUp: ORANGE }   // drill, notPickedUp: the Engineer's stand-ins for the Designer

export interface Rect { x: number; y: number; w: number; h: number }
export const inRect = (r: Rect, x: number, y: number): boolean => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h

export const TAU = Math.PI * 2

/** People in a row are counted in threes (the owner, 2026-12-05: "always group them"): a gap after every third mark. */
export const GROUP = 3
/**
 * Where each mark of a row stands from the first: `step` apart, and `gap` more after every third of a kind
 * and wherever the kind changes, so each kind is counted in its own threes (aboard, still there, lost).
 */
export function groupedXs(kinds: readonly unknown[], step: number, gap: number): number[] {
  const xs: number[] = []
  let x = 0, run = 0
  kinds.forEach((k, i) => {
    if (i) { run = k === kinds[i - 1] ? run + 1 : 0; x += step + (run % GROUP === 0 ? gap : 0) }
    xs.push(x)
  })
  return xs
}
