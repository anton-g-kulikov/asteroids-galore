import type { Game } from '../../game/types'
import type { ChainView, ChoiceView, StoryScreenView, TransmissionView } from '../../story/view'
import { glow, outlined, text } from '../text'
import { drawLantern, drawMark, LANTERN_HEIGHT, type PersonMark } from './lantern'
import { CARD, GREEN, groupedXs, LINE, ORANGE, PALE, SUIT, TAU, VOICE } from './look'

/** Text of a transmission starts here; its line of light stands at `BAR_X`. */
const TEXT_X = 30, BAR_X = 18
/** A line of a transmission: 14 px, 21 apart; 34 between transmissions. */
const LINE_SIZE = 14, LINE_STEP = 21, GAP = 34
/** A row holds 42 characters at 14 px: the font is fixed-width, and a row has 356 between x 30 and the margin. */
export const LINE_CHARS = 42
/** A card: 10 between paragraphs, twice that before a heading; a heading (the opening's years) is 20 px, 28 above the row after it. */
const PARA = 10, HEAD_SIZE = 20, HEAD_STEP = 28
/** On a card, a paragraph that starts with this is a heading. */
const HEADING = '# '
/** How far older rows take to fade out as the stack scrolls up under the head. */
const FADE = 36

/**
 * The chain of moons, centred on `y`: m00n to m05n always, 24 apart, and m06n once the story has named
 * it (the owner, 2026-12-04: "the moon counter should always show 6 moons, with 7th shown when story
 * introduces it"). The moon in play is lit. The moons behind are filled by how they were left, green with
 * everyone brought out and red with anyone left there or lost; the moons ahead, and the line to them, are
 * dashed: not reached yet (the owner, 2026-12-05).
 */
export function drawChain(ctx: CanvasRenderingContext2D, g: Game, v: ChainView, y: number): void {
  const { W, U } = g
  const moons = v.named.includes(6) || v.current === 6 ? 7 : 6, step = 24 * U
  const x0 = W / 2 - (moons - 1) * step / 2
  // where the solid line ends: at the moon in play, or on an ending at the last moon passed
  const reached = v.current ?? Math.max(0, v.passed.length - 1)
  ctx.save()
  ctx.lineWidth = U
  ctx.strokeStyle = 'rgba(143,196,204,.5)'
  if (reached > 0) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + reached * step, y); ctx.stroke() }
  if (reached < moons - 1) {
    ctx.setLineDash([3 * U, 3 * U])
    ctx.beginPath(); ctx.moveTo(x0 + reached * step, y); ctx.lineTo(x0 + (moons - 1) * step, y); ctx.stroke()
    ctx.setLineDash([])
  }
  for (let m = 0; m < moons; m++) {
    const lit = m === v.current, x = x0 + m * step, passed = lit ? undefined : v.passed[m]
    ctx.beginPath(); ctx.arc(x, y, (lit ? 6 : 4.5) * U, 0, TAU)
    ctx.fillStyle = '#000000'; ctx.fill()
    if (lit) { ctx.fillStyle = LINE; glow(ctx, LINE, 12 * U); ctx.fill(); glow(ctx) }
    else if (passed) { const col = passed === 'everyone' ? GREEN : ORANGE; ctx.fillStyle = col; glow(ctx, col, 6 * U); ctx.fill(); glow(ctx) }
    else {
      ctx.strokeStyle = PALE; ctx.lineWidth = 1.3 * U
      ctx.setLineDash([2.4 * U, 2.3 * U]); ctx.stroke(); ctx.setLineDash([])
    }
  }
  ctx.restore()
}

/**
 * The moon's people under its name, one mark each, as the stop has always shown them: aboard the
 * *Lantern* (green disc), still on the moon (the small figure that waves from the rocks), lost with a
 * wrecked boat (orange cross). On every screen of a moon (the owner, 2026-12-04: "under the m00n title
 * should always be the counter"), each kind in its own threes (the owner, 2026-12-05). Centred on `y`.
 */
export function drawPeopleRow(ctx: CanvasRenderingContext2D, g: Game, p: { aboard: number; still: number; lost: number }, y: number): void {
  const { W, U } = g
  const kinds: PersonMark[] = [...Array<PersonMark>(p.aboard).fill('aboard'), ...Array<PersonMark>(p.still).fill('still'), ...Array<PersonMark>(p.lost).fill('lost')]
  const gap = 7 * U, gaps = groupedXs(kinds, 0, 1).at(-1) ?? 0   // how many gaps the row has
  const step = Math.min(13 * U, (340 * U - gaps * gap) / Math.max(1, kinds.length - 1))
  const xs = groupedXs(kinds, step, gap), x0 = W / 2 - (xs.at(-1) ?? 0) / 2
  kinds.forEach((k, i) => drawMark(ctx, g, x0 + xs[i], y, k))
}

/**
 * Breaks a paragraph at spaces so that no row shows more than `max` characters; a word longer than a row
 * is cut. Each row keeps the space it broke at, so the rows put together are the paragraph, character for
 * character, and the typing counts the same either way.
 */
export function wrapLine(line: string, max = LINE_CHARS): string[] {
  const rows: string[] = []
  let rest = line
  while (rest.length > max) {
    let cut = rest.lastIndexOf(' ', max)
    if (cut <= 0) cut = max - 1
    rows.push(rest.slice(0, cut + 1))
    rest = rest.slice(cut + 1)
  }
  rows.push(rest)
  return rows
}

/** What a paragraph shows: a card's heading without its mark. */
const shownText = (p: string): string => p.startsWith(HEADING) ? p.slice(HEADING.length) : p

interface Row { text: string; at: number; y: number; heading: boolean }

/** A block's rows, each with the characters before it and its baseline below the block's `y`; and where the next block starts. */
function layout(t: TransmissionView, U: number): { rows: Row[]; next: number } {
  const card = t.sender === null, rows: Row[] = []
  let y = card ? 0 : LINE_STEP * U, at = 0, last = 0
  t.lines.forEach((p, k) => {
    const heading = card && p.startsWith(HEADING), text = shownText(p)
    if (card && k) y += (heading ? 2 * PARA : PARA) * U
    if (heading) { rows.push({ text, at, y, heading }); at += text.length; last = y; y += HEAD_STEP * U; return }
    for (const r of wrapLine(text)) { rows.push({ text: r, at, y, heading }); at += r.length; last = y; y += LINE_STEP * U }
  })
  return { rows, next: last + GAP * U }
}

/** The characters of a transmission's paragraphs, all together, as they are typed (a heading's mark is not typed). */
export const transmissionLength = (t: Pick<TransmissionView, 'lines'>): number => t.lines.reduce((n, l) => n + shownText(l).length, 0)

/**
 * One transmission with its sender on `y`: the sender in the voice's colour, the rows typed so far
 * beside a line of light in the same colour. A card (no sender) has neither: its words in soft white,
 * its headings in the ship's line, the first row on `y`. Rows above `fadeTop` are faded out, as the
 * stack scrolls up under the head. Returns the y of the next block.
 */
export function drawTransmission(ctx: CanvasRenderingContext2D, g: Game, t: TransmissionView, y: number, fadeTop = -Infinity): number {
  const { U } = g
  const { rows, next } = layout(t, U)
  const base = t.faint ? 0.6 : 1
  const fade = (at: number): number => base * Math.max(0, Math.min(1, (at - fadeTop) / (FADE * U)))
  ctx.save()
  if (t.sender !== null) {
    const color = VOICE[t.voice]
    ctx.globalAlpha = fade(y)
    text(ctx, t.sender, TEXT_X, y, 12 * U, color, 'left', 700)
    if (t.faint) {
      // a weak signal: three bars after the name, one lit
      const sw = ctx.measureText(t.sender).width, a = ctx.globalAlpha
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = color; ctx.globalAlpha = a * (i ? 0.33 : 1.17)
        ctx.fillRect(TEXT_X + sw + (10 + i * 5) * U, y - (3 + i * 3) * U, 3 * U, (3 + i * 3) * U)
      }
    }
    ctx.globalAlpha = base
    ctx.lineWidth = 2 * U; glow(ctx, color, 8 * U)
    ctx.strokeStyle = color
    const from = Math.max(y - 10 * U, fadeTop), end = y + (rows.length ? rows[rows.length - 1].y : 0) + 4 * U
    if (from < fadeTop + FADE * U) {
      // the line fades with the rows beside it
      const g = ctx.createLinearGradient(0, fadeTop, 0, fadeTop + FADE * U)
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, color)
      ctx.strokeStyle = g
    }
    if (t.faint) ctx.setLineDash([3 * U, 5 * U])
    ctx.beginPath(); ctx.moveTo(BAR_X, from); ctx.lineTo(BAR_X, end); ctx.stroke()
    glow(ctx); ctx.setLineDash([])
  }
  const words = t.sender === null ? CARD : t.faint ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.92)'
  for (const r of rows) {
    const left = t.typed - r.at
    if (left <= 0) break
    const shown = left < r.text.length ? r.text.slice(0, left) + '▌' : r.text.trimEnd()   // a block where the typing has got to
    ctx.globalAlpha = fade(y + r.y)
    if (r.heading) text(ctx, shown, TEXT_X, y + r.y, HEAD_SIZE * U, LINE, 'left', 800)
    else text(ctx, shown, TEXT_X, y + r.y, LINE_SIZE * U, words, 'left', 600)
  }
  ctx.restore()
  return y + next
}

/**
 * The blocks of a screen from `y`, their last row no lower than `limit`. While they fit they stand from
 * `y` down; once they do not, the whole stack rides up so the newest row stays on `limit`, and older rows
 * fade out as they go up under the head. Returns the y under the last block.
 */
function drawStack(ctx: CanvasRenderingContext2D, g: Game, blocks: TransmissionView[], y: number, limit: number): number {
  const { W, H, U } = g
  let bottom = y
  for (const t of blocks) bottom += layout(t, U).next
  const over = Math.max(0, bottom - GAP * U - limit)
  if (!over) { for (const t of blocks) y = drawTransmission(ctx, g, t, y); return y }
  // nothing is drawn above `top`; a row is fully faded with its baseline at `top` + 12, so no letter is cut
  const top = y - 24 * U
  ctx.save()
  ctx.beginPath(); ctx.rect(0, top, W, H); ctx.clip()
  let at = y - over
  for (const t of blocks) at = drawTransmission(ctx, g, t, at, top + 12 * U)
  ctx.restore()
  return at
}

/** Where the two circles of a choice stand: at the same places as the start screen's hold hints. */
const sideX = (g: Game, side: 'left' | 'right'): number => g.W / 2 + (side === 'left' ? -1 : 1) * g.W * 0.3

/** The side of the field a touch at `x` holds. A choice is held anywhere on its half, as the ship is steered. */
export const choiceSideAt = (g: Game, x: number): 'left' | 'right' => x < g.W / 2 ? 'left' : 'right'

// One side of a choice: the hold hint's circle and arrow, its two lines of words, and the ring that fills while it is held.
function drawSide(ctx: CanvasRenderingContext2D, g: Game, v: ChoiceView, side: 'left' | 'right', y: number): void {
  const { U } = g
  const x = sideX(g, side), dir = side === 'left' ? -1 : 1, s = 18 * U
  const mine = v.held === side, other = v.held !== null && !mine
  ctx.save()
  ctx.globalAlpha = other ? 0.2 : mine ? 1 : 0.7
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * U
  ctx.beginPath(); ctx.arc(x, y, 34 * U, 0, TAU); ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.moveTo(x + dir * s, y); ctx.lineTo(x - dir * s * 0.6, y - s); ctx.lineTo(x - dir * s * 0.6, y + s); ctx.closePath(); ctx.fill()
  ctx.restore()
  if (mine && v.progress > 0) {
    ctx.save()
    ctx.strokeStyle = LINE; ctx.lineWidth = 5 * U; ctx.lineCap = 'round'; glow(ctx, LINE, 12 * U)
    ctx.beginPath(); ctx.arc(x, y, 41 * U, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, v.progress)); ctx.stroke()
    ctx.restore()
  }
  const words = side === 'left' ? v.left : v.right
  words.forEach((l, k) => text(ctx, l, x, y + (62 + k * 19) * U, 14 * U, `rgba(255,255,255,${other ? 0.3 : 0.95})`, 'center', 800))
}

/** A choice, with its circles centred on `y`: held, not tapped. */
export function drawChoice(ctx: CanvasRenderingContext2D, g: Game, v: ChoiceView, y: number): void {
  text(ctx, 'HOLD TO CHOOSE', g.W / 2, y - 56 * g.U, 11 * g.U, 'rgba(255,255,255,.55)', 'center', 700)
  drawSide(ctx, g, v, 'left', y)
  drawSide(ctx, g, v, 'right', y)
}

/**
 * A story screen, drawn over the backdrop: the chain and the title, then either the stop after a
 * trip (the moon's people, the *Lantern*, the counts) or the transmissions, with the *Lantern*
 * under them on the two choices that can end the story; and at the foot a choice or the prompt.
 */
export function drawStoryScreen(ctx: CanvasRenderingContext2D, g: Game, v: StoryScreenView): void {
  const { W, U } = g
  // the head sits higher on the screens that also carry the *Lantern*; the opening's cards have none
  const chainY = (v.ending ? 52 : v.lantern ? 44 : 58) * U
  if (v.chain) drawChain(ctx, g, v.chain, chainY)
  if (v.ending) outlined(ctx, v.title, W / 2, 112 * U, Math.min(40, 600 / Math.max(1, v.title.length)) * U)   // a long name is drawn smaller
  else if (v.title) outlined(ctx, v.title, W / 2, chainY + 50 * U, 30 * U)

  // the moon's people, under its name on every screen of the moon
  if (v.people && !v.ending) drawPeopleRow(ctx, g, v.people, chainY + 76 * U)

  let footY = 580 * U
  if (v.counts) {
    // the stop after a trip: the *Lantern* and three lines of count
    if (v.lantern) drawLantern(ctx, g, v.lantern, W / 2 - 22 * U, 156 * U)
  } else {
    // the lowest a row may stand: above the *Lantern*, above a choice, or, with no choice to come
    // (the opening's cards, an ending), above the prompt
    const head = !v.chain && !v.title
    // the opening's cards, with no head, stand in the middle of the field (by their whole text, so they keep still while typed)
    const tall = v.transmissions.reduce((h, t) => h + layout(t, U).next, -GAP * U)
    const y = head ? Math.max(110 * U, 345 * U - tall / 2) : (v.lantern ? (v.people ? 150 : 142) : 172) * U
    const limit = (v.lantern ? 300 : head || v.ending ? 580 : 484) * U   // over the Lantern: seven rows, the longest block of stakes
    const end = drawStack(ctx, g, v.transmissions, y, limit)
    if (v.lantern) {
      const top = end - (GAP - 14) * U
      drawLantern(ctx, g, v.lantern, W / 2 - 22 * U, top)
      footY = Math.min(580 * U, top + (LANTERN_HEIGHT + 114) * U)
    }
  }
  if (v.counts) {
    const c = v.counts
    text(ctx, `ON THE LANTERN ${c.lantern}/${c.room}`, W / 2, 392 * U, 15 * U, GREEN, 'center', 700)
    text(ctx, `STILL ON ${c.moon} ${c.still}`, W / 2, 416 * U, 15 * U, SUIT, 'center', 700)
    text(ctx, `LOST ${c.lost}`, W / 2, 440 * U, 15 * U, ORANGE, 'center', 700)
  }
  if (v.choice) drawChoice(ctx, g, v.choice, footY)
  else if (v.tapToContinue) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(g.stateTime * 4)
    text(ctx, 'TAP TO CONTINUE', W / 2, 630 * U, 20 * U, '#ffffff')
    ctx.globalAlpha = 1
  }
}
