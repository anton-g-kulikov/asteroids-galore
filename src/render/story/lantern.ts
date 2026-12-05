import type { Game } from '../../game/types'
import type { LanternView } from '../../story/view'
import { drawHull, drawPerson } from '../sprites'
import { glow } from '../text'
import { BLUE, GREEN, LINE, ORANGE, PALE, TAU, VIOLET } from './look'

/** How tall the *Lantern* is drawn, nose to stern, in field units. */
export const LANTERN_HEIGHT = 198
/** Every place the *Lantern* has once the ore is dropped. */
export const LANTERN_PLACES = 70

/** The marks people are counted with: aboard, still on the moon, lost, left behind, missing. */
export type PersonMark = 'aboard' | 'still' | 'lost' | 'left' | 'missing' | 'away' | 'unreached'

/** One person, as a mark `r` across, centred on (x, y). Form as well as colour tells them apart. */
export function drawMark(ctx: CanvasRenderingContext2D, g: Game, x: number, y: number, kind: PersonMark, r = 4 * g.U): void {
  const { U } = g
  ctx.save()
  if (kind === 'aboard' || kind === 'away') {
    const col = kind === 'aboard' ? GREEN : BLUE
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; glow(ctx, col, 6 * U); ctx.fill()
  } else if (kind === 'still') {
    ctx.translate(x, y + r + U); drawPerson(ctx, r * 0.72, U, 0.3)
  } else if (kind === 'left' || kind === 'missing' || kind === 'unreached') {
    // a ring: left behind in pale, missing in green, and in violet the people the second freighter did not reach
    ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, TAU)
    ctx.strokeStyle = kind === 'left' ? PALE : kind === 'missing' ? GREEN : VIOLET; ctx.lineWidth = (kind === 'left' ? 1.1 : 1.7) * U; ctx.stroke()
  } else {
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 1.8 * U; ctx.lineCap = 'round'; glow(ctx, ORANGE, 6 * U)
    ctx.beginPath(); ctx.moveTo(x - r * 0.8, y - r * 0.8); ctx.lineTo(x + r * 0.8, y + r * 0.8)
    ctx.moveTo(x + r * 0.8, y - r * 0.8); ctx.lineTo(x - r * 0.8, y + r * 0.8); ctx.stroke()
  }
  glow(ctx)
  ctx.restore()
}

/** The crew deck's places, kept whether or not the ore is aboard. */
export const LANTERN_DECK = 36
/** Where the crew deck and the hold stand inside the hull, in the hull's own units (198 from nose to stern). */
const DECK = { top: 44, bottom: 88 }
const HOLD = { x: 44, top: 96, bottom: 184 }
/** Where the hold's 34 places end once the ore is dropped, and the ore kept for the way home begins. */
const RESERVE_TOP = 142

/** A block of light0re filling the hold's width from `top` to `bottom`: pale blue, with a lattice of facets too fine to count. */
function oreBlock(ctx: CanvasRenderingContext2D, U: number, top: number, bottom: number): void {
  const w = HOLD.x * 2, h = bottom - top
  ctx.beginPath(); ctx.rect(-HOLD.x, top, w, h)
  ctx.fillStyle = 'rgba(127,220,255,.22)'; ctx.fill()
  ctx.strokeStyle = 'rgba(127,220,255,.55)'; ctx.lineWidth = 0.8; glow(ctx, BLUE, 4 * U)
  ctx.beginPath()
  for (let a = 0; a <= w + h; a += 9) {
    for (const dir of [-1, 1]) {
      // from (x, top) going down at 45 degrees, left or right, cut to the block; t is how far down
      const x = dir < 0 ? -HOLD.x + a : HOLD.x - a
      const t0 = Math.max(0, dir < 0 ? x - HOLD.x : -HOLD.x - x), t1 = Math.min(h, dir < 0 ? x + HOLD.x : HOLD.x - x)
      if (t1 <= t0) continue
      ctx.moveTo(x + dir * t0, top + t0); ctx.lineTo(x + dir * t1, top + t1)
    }
  }
  ctx.stroke()
  ctx.strokeStyle = BLUE; ctx.lineWidth = 1.6; glow(ctx, BLUE, 8 * U)
  ctx.strokeRect(-HOLD.x, top, w, h); glow(ctx)
}

/**
 * The *Lantern* from above, nose up, its hull centred on `cx` with the nose at `top`. It is drawn as
 * mostly hold (the owner, 2026-12-05: "it shouldn't take half of the freighter capacity"), and never
 * with room to spare:
 * - behind the bridge, a small crew deck of 36 places in four rows of nine;
 * - behind that, the hold, over twice the deck's size: while the ore is aboard, one block of light0re;
 *   once the ore is dropped, 34 places packed in its forward part and, at its stern, the ore the ship
 *   keeps to get home, which cannot be dropped (the owner: "empty space removes the reason to send
 *   Pilot on the last lightboat to m06n");
 * - places fill in green from the stern, the deck first, then the hold;
 * - its three boats on a rail to the right, a lost one as a broken outline.
 */
export function drawLantern(ctx: CanvasRenderingContext2D, g: Game, v: LanternView, cx: number, top: number): void {
  const { U } = g
  ctx.save()
  ctx.translate(cx, top)
  ctx.scale(U, U)
  ctx.beginPath()
  ctx.moveTo(0, 0); ctx.quadraticCurveTo(52, 12, 52, 50); ctx.lineTo(52, 186); ctx.lineTo(34, 198)
  ctx.lineTo(-34, 198); ctx.lineTo(-52, 186); ctx.lineTo(-52, 50); ctx.quadraticCurveTo(-52, 12, 0, 0)
  ctx.fillStyle = '#000000'; ctx.fill()
  ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.lineJoin = 'round'; glow(ctx, LINE, 10 * U); ctx.stroke(); glow(ctx)
  // the bridge, where the captain is
  ctx.beginPath(); ctx.moveTo(0, 9); ctx.quadraticCurveTo(15, 15, 19, 30); ctx.quadraticCurveTo(0, 39, -19, 30); ctx.quadraticCurveTo(-15, 15, 0, 9)
  ctx.fillStyle = LINE; ctx.fill()

  // the bulkhead between the deck and the hold
  ctx.strokeStyle = 'rgba(143,196,204,.55)'; ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(-48, (DECK.bottom + HOLD.top) / 2); ctx.lineTo(48, (DECK.bottom + HOLD.top) / 2); ctx.stroke()

  // the hold: all ore, or the ore kept for the way home at its stern
  if (v.oreAboard) oreBlock(ctx, U, HOLD.top, HOLD.bottom)
  else {
    ctx.strokeStyle = 'rgba(143,196,204,.5)'; ctx.lineWidth = 1
    ctx.strokeRect(-HOLD.x, HOLD.top, HOLD.x * 2, HOLD.bottom - HOLD.top)
    oreBlock(ctx, U, RESERVE_TOP, HOLD.bottom)
  }

  // the places: the deck's 36, then once the ore is dropped the hold's 34, each filled from the stern
  const place = (x: number, y: number, full: boolean): void => {
    ctx.beginPath()
    if (full) { ctx.arc(x, y, 3.4, 0, TAU); ctx.fillStyle = GREEN; glow(ctx, GREEN, 6 * U); ctx.fill(); glow(ctx) }
    else { ctx.arc(x, y, 2.6, 0, TAU); ctx.strokeStyle = PALE; ctx.lineWidth = 1; ctx.stroke() }
  }
  for (let i = 0; i < LANTERN_DECK; i++) place((i % 9 - 4) * 9.8, DECK.bottom - 7 - Math.floor(i / 9) * 10, i < v.aboard)
  if (!v.oreAboard) {
    // packed as the deck's are, from the ore kept for home forward, the short row last
    const n = LANTERN_PLACES - LANTERN_DECK
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 9), inRow = Math.min(9, n - row * 9)
      place((i % 9 - (inRow - 1) / 2) * 9.8, RESERVE_TOP - 9 - row * 10, LANTERN_DECK + i < v.aboard)
    }
  }
  // the rail, and at each of its three places a boat or the trace of one
  ctx.strokeStyle = 'rgba(143,196,204,.6)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(74, 46); ctx.lineTo(74, 190)
  for (const y of [74, 122, 170]) { ctx.moveTo(52, y); ctx.lineTo(74, y) }
  ctx.stroke()
  ;[[74, 8.5], [122, 10.5], [170, 12]].forEach(([y, r], i) => {
    const state = v.boats[i]
    ctx.save(); ctx.translate(96, y)
    drawHull(ctx, r, i + 1, 0, false, { lost: state === 'lost' })
    ctx.restore()
  })
  ctx.restore()
}
