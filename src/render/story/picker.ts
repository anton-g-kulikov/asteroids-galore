import type { Game } from '../../game/types'
import { shipRadius } from '../../game/tuning'
import type { PickerView } from '../../story/view'
import { drawHull, drawOre, drawShields } from '../sprites'
import { glow, text } from '../text'
import { BLUE, GREEN, LINE, inRect, type Rect } from './look'

export interface StoryCard extends Rect { ship: 1 | 2 | 3; lost: boolean }

/** The boats are drawn at this many times their size in flight, so that five shield arcs fit over the biggest in its card. */
export const PICKER_SCALE = 1.1
const CARD_Y = 350, CARD_H = 120   // below a Lantern line of five lines, with room over the cards for the ore and the recharges
/** The recharge control's height, and the gap between it and its card. */
const RECHARGE_H = 24, RECHARGE_GAP = 12
/** The ore line's baseline, above the recharge controls. */
const ORE_Y = CARD_Y - RECHARGE_GAP - RECHARGE_H - 18

/**
 * Where the story's boats stand: side by side, smallest on the left, each in its own share of the
 * width, a lost boat keeping its place. A hold anywhere in a boat's share of the width chooses it,
 * except on its recharge control.
 */
export function storyCards(g: Game, v: PickerView): StoryCard[] {
  const { W, U } = g
  const share = W / Math.max(1, v.boats.length), w = Math.min(share - 10 * U, 150 * U), h = CARD_H * U
  return v.boats.map((b, i) => ({ ship: b.ship, lost: b.lost, x: share * (i + 0.5) - w / 2, y: CARD_Y * U, w, h }))
}

/** The recharge control above a card: as wide as the card less 6 on each side, `RECHARGE_GAP` above it. */
export function rechargeRect(g: Game, c: Rect): Rect {
  const { U } = g
  return { x: c.x + 6 * U, y: c.y - (RECHARGE_GAP + RECHARGE_H) * U, w: c.w - 12 * U, h: RECHARGE_H * U }
}

/** The boat whose recharge a touch at (x, y) holds: only on a control that is offered. */
export function storyRechargeAt(g: Game, v: PickerView, x: number, y: number): 1 | 2 | 3 | null {
  const cards = storyCards(g, v)
  const i = v.boats.findIndex((b, k) => b.recharge === 'offered' && inRect(rechargeRect(g, cards[k]), x, y))
  return i < 0 ? null : v.boats[i].ship
}

/** The boat a touch at `x` holds, or null over a lost one. */
export function storyCardAt(g: Game, v: PickerView, x: number): 1 | 2 | 3 | null {
  if (!v.boats.length) return null
  const i = Math.min(v.boats.length - 1, Math.max(0, Math.floor(x / (g.W / v.boats.length))))
  return v.boats[i].lost ? null : v.boats[i].ship
}

/**
 * The Lantern's ore over the cards, centred: a piece of light0re, `ORE 38`, and `· 4 KEPT FOR HOME` in the dimmer
 * blue of the Lantern's reserve block. The digits stand the same width, so the line does not shift as the load falls.
 */
function drawOreLine(ctx: CanvasRenderingContext2D, g: Game, ore: PickerView['ore']): void {
  const { W, U } = g
  const a = `ORE ${ore.load}`, b = ` · ${ore.kept} KEPT FOR HOME`, size = 13 * U, icon = 18 * U
  ctx.save()
  ctx.font = `700 ${Math.round(size)}px ui-monospace, SFMono-Regular, Menlo, Consolas, "Roboto Mono", monospace`
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width
  ctx.restore()
  const x0 = W / 2 - (icon + wa + wb) / 2 + icon, y = ORE_Y * U
  drawOre(ctx, g, { x: x0 - 10 * U, y: y - 4.5 * U, r: 6.5 * U })
  text(ctx, a, x0, y, size, BLUE, 'left', 700)
  text(ctx, b, x0 + wa, y, size, 'rgba(127,220,255,.5)', 'left', 700)
}

/**
 * Above a boat with fewer than 3 shields: `RECHARGE · 1 ORE`, a pill held like every choice in the story, which fills
 * as it is held; or, with no ore to spare, `NO ORE TO SPARE` in the pale of an empty place, which cannot be held.
 */
function drawRecharge(ctx: CanvasRenderingContext2D, g: Game, r: Rect, state: 'offered' | 'noOre', p: number): void {
  const { U } = g
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, size = 10 * U
  if (state === 'noOre') { text(ctx, 'NO ORE TO SPARE', cx, cy + 3.5 * U, size, 'rgba(143,196,204,.55)', 'center', 700); return }
  ctx.save()
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2)
  if (p > 0) {
    ctx.save(); ctx.clip()
    ctx.fillStyle = 'rgba(127,220,255,.3)'; ctx.fillRect(r.x, r.y, r.w * Math.min(1, p), r.h)
    ctx.restore()
  }
  ctx.strokeStyle = BLUE; ctx.globalAlpha = p > 0 ? 1 : 0.75; ctx.lineWidth = (p > 0 ? 2 : 1.4) * U
  if (p > 0) glow(ctx, BLUE, 8 * U)
  ctx.stroke()
  ctx.restore()
  text(ctx, 'RECHARGE · 1 ORE', cx, cy + 3.5 * U, size, BLUE, 'center', 700)
}

/**
 * The boat picker in story: arcade's cards, with a lost boat as a broken outline in a dashed frame
 * and a bar that fills under the boat being held. Each boat carries its own shields as it does in flight
 * (the owner: "Shields on the ship selection screen should look exactly how they look in flight mode"),
 * a recharge control stands above a boat with fewer than 3, and the Lantern's ore is over them all.
 * Drawn over a story screen, under its transmissions.
 */
export function drawStoryPicker(ctx: CanvasRenderingContext2D, g: Game, v: PickerView): void {
  const { W, U } = g
  const cards = storyCards(g, v)
  if (!cards.length) return
  drawOreLine(ctx, g, v.ore)
  cards.forEach((c, i) => {
    const b = v.boats[i], held = v.held === c.ship
    if (b.recharge) drawRecharge(ctx, g, rechargeRect(g, c), b.recharge, v.recharging === c.ship ? v.progress : 0)
    ctx.save()
    ctx.strokeStyle = held ? '#ffffff' : 'rgba(255,255,255,.6)'
    ctx.lineWidth = (held ? 2.4 : 1.5) * U
    if (c.lost) { ctx.globalAlpha = 0.3; ctx.setLineDash([4 * U, 6 * U]) }
    ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 12 * U); ctx.stroke()
    ctx.restore()
    if (held && v.progress > 0) {
      ctx.save()
      ctx.strokeStyle = LINE; ctx.lineWidth = 4 * U; ctx.lineCap = 'round'; glow(ctx, LINE, 12 * U)
      ctx.beginPath(); ctx.moveTo(c.x + 12 * U, c.y + c.h + 12 * U)
      ctx.lineTo(c.x + 12 * U + (c.w - 24 * U) * Math.min(1, v.progress), c.y + c.h + 12 * U); ctx.stroke()
      ctx.restore()
    }
    const r = shipRadius(c.ship) * U * PICKER_SCALE
    ctx.save()
    ctx.translate(c.x + c.w / 2, c.y + c.h - 14 * U - r * 0.95)
    // the boat the captain will fly lights its glass green while it is held
    drawHull(ctx, r, c.ship, 0, false, { lost: c.lost, glass: held && v.captainAboard ? GREEN : undefined })
    if (!c.lost) drawShields(ctx, r, b.shields)   // used shields are not drawn, as in flight; a lost boat has none
    ctx.restore()
  })
  text(ctx, 'HOLD TO CHOOSE', W / 2, cards[0].y + cards[0].h + 58 * U, 11 * U, 'rgba(255,255,255,.55)', 'center', 700)
}
