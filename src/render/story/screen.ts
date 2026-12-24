import { shipRadius } from '../../game/tuning'
import type { Game } from '../../game/types'
import type { ChainView, ChoiceView, StoryScreenView, TransmissionView } from '../../story/view'
import { drawHull, drawWormhole } from '../sprites'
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
/** Between the drift's blocks: 24, so that its six fit above its picture. */
const DRIFT_GAP = 24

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

/**
 * How a block is set. The next ship's Lantern and pilot (after m06n) sign with the same names as the hero's ship and the hero,
 * on purpose, so they are set apart by their place and not their colour: 14 further in, a little smaller and closer, with a
 * double line of light in place of the one.
 */
const PLAIN = { indent: 0, size: LINE_SIZE, step: LINE_STEP, sender: 12 }
const NEXT = { indent: 14, size: 13, step: 18, sender: 11 }
const setOf = (t: Pick<TransmissionView, 'next'>): typeof PLAIN => t.next ? NEXT : PLAIN

/** A block's rows, each with the characters before it and its baseline below the block's `y`; and where the next block starts, `gap` below its last row. */
function layout(t: TransmissionView, U: number, gap = GAP): { rows: Row[]; next: number } {
  const card = t.sender === null, rows: Row[] = [], set = setOf(t)
  let y = card ? 0 : set.step * U, at = 0, last = 0
  t.lines.forEach((p, k) => {
    const heading = card && p.startsWith(HEADING), text = shownText(p)
    if (card && k) y += (heading ? 2 * PARA : PARA) * U
    if (heading) { rows.push({ text, at, y, heading }); at += text.length; last = y; y += HEAD_STEP * U; return }
    for (const r of wrapLine(text)) { rows.push({ text: r, at, y, heading }); at += r.length; last = y; y += set.step * U }
  })
  return { rows, next: last + gap * U }
}

/** The characters of a transmission's paragraphs, all together, as they are typed (a heading's mark is not typed). */
export const transmissionLength = (t: Pick<TransmissionView, 'lines'>): number => t.lines.reduce((n, l) => n + shownText(l).length, 0)

/**
 * One transmission with its sender on `y`: the sender in the voice's colour, the rows typed so far
 * beside a line of light in the same colour. A card (no sender) has neither: its words in soft white,
 * its headings in the ship's line, the first row on `y`. Rows above `fadeTop` are faded out, as the
 * stack scrolls up under the head. Returns the y of the next block.
 */
export function drawTransmission(ctx: CanvasRenderingContext2D, g: Game, t: TransmissionView, y: number, fadeTop = -Infinity, gap = GAP): number {
  const { U } = g
  const { rows, next } = layout(t, U, gap)
  const set = setOf(t), textX = TEXT_X + set.indent * U, barX = BAR_X + set.indent * U   // the margins, as everywhere, unscaled
  const base = t.faint ? 0.6 : 1
  const fade = (at: number): number => base * Math.max(0, Math.min(1, (at - fadeTop) / (FADE * U)))
  ctx.save()
  if (t.sender !== null) {
    const color = VOICE[t.voice]
    ctx.globalAlpha = fade(y)
    text(ctx, t.sender, textX, y, set.sender * U, color, 'left', 700)
    if (t.faint) {
      // a weak signal: three bars after the name, one lit
      const sw = ctx.measureText(t.sender).width, a = ctx.globalAlpha
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = color; ctx.globalAlpha = a * (i ? 0.33 : 1.17)
        ctx.fillRect(textX + sw + (10 + i * 5) * U, y - (3 + i * 3) * U, 3 * U, (3 + i * 3) * U)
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
    ctx.beginPath()
    if (t.next) {
      // the next ship's: two thin lines, 3 apart
      ctx.lineWidth = U
      for (const dx of [-1.5, 1.5]) { ctx.moveTo(barX + dx * U, from); ctx.lineTo(barX + dx * U, end) }
    } else { ctx.moveTo(barX, from); ctx.lineTo(barX, end) }
    ctx.stroke()
    glow(ctx); ctx.setLineDash([])
  }
  const words = t.sender === null ? CARD : t.faint ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.92)'
  for (const r of rows) {
    const left = t.typed - r.at
    if (left <= 0) break
    const shown = left < r.text.length ? r.text.slice(0, left) + '▌' : r.text.trimEnd()   // a block where the typing has got to
    ctx.globalAlpha = fade(y + r.y)
    if (r.heading) text(ctx, shown, textX, y + r.y, HEAD_SIZE * U, LINE, 'left', 800)
    else text(ctx, shown, textX, y + r.y, set.size * U, words, 'left', 600)
  }
  ctx.restore()
  return y + next
}

/**
 * The blocks of a screen from `y`, their last row no lower than `limit`. While they fit they stand from
 * `y` down; once they do not, the whole stack rides up so the newest row stays on `limit`, and older rows
 * fade out as they go up under the head. Returns the y under the last block.
 */
function drawStack(ctx: CanvasRenderingContext2D, g: Game, blocks: TransmissionView[], y: number, limit: number, gap = GAP): number {
  const { W, H, U } = g
  let bottom = y
  for (const t of blocks) bottom += layout(t, U, gap).next
  const over = Math.max(0, bottom - gap * U - limit)
  if (!over) { for (const t of blocks) y = drawTransmission(ctx, g, t, y, -Infinity, gap); return y }
  // nothing is drawn above `top`; a row is fully faded with its baseline at `top` + 12, so no letter is cut
  const top = y - 24 * U
  ctx.save()
  ctx.beginPath(); ctx.rect(0, top, W, H); ctx.clip()
  let at = y - over
  for (const t of blocks) at = drawTransmission(ctx, g, t, at, top + 12 * U, gap)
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

// ---- The drift, after m06n's escape (the Designer's section 20, 2026-12-12) ----

/** The highway, the Lanterns' road home, across the drift's picture; the boat lies `DRIFT_DEPTH[window - 1]` below it. */
export const HIGHWAY_Y = 530
/** The boat's call reaches `CALL_R` round it: the later the window, the further from the highway, and the shorter the stretch it lights. */
export const CALL_R = 76
export const DRIFT_DEPTH = [40, 54, 68]
/** Where the call meets the highway, in field units from the left: the stretch a passing *Lantern* can hear it on. */
export function reachOf(window: number): { depth: number; x0: number; x1: number } {
  const depth = DRIFT_DEPTH[Math.min(3, Math.max(1, window)) - 1], h = Math.sqrt(CALL_R * CALL_R - depth * depth)
  return { depth, x0: 200 - h, x1: 200 + h }
}
/** After the last block, on a yes: the wormhole opens, the boat goes in, it closes; on a no, the next *Lantern* passes at this pace. */
const INTO = { open: 0.4, start: 0.5, go: 0.7, close: 1.3, shut: 0.4 }, PASS = 90
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k))
const easeOut = (k: number): number => 1 - (1 - k) * (1 - k)

/**
 * Where the drift's picture stands. Everything but its last part follows the blocks shown, so it keeps pace with the reading:
 * `shown` blocks with `frac` of the last typed, and `after` seconds since the last was typed out (null until then).
 * - On a yes, the next *Lantern* comes along the highway as its first block is typed, into the lit stretch, and its ring fills
 *   while its four blocks are read: its pilot's decision, the ring every choice in the story fills, held by someone else. With
 *   the last typed it is full and green, and a wormhole opens round the boat; the boat goes in, and it closes.
 * - On a no nothing more is said: once the Captain's call is typed the next *Lantern* passes along the highway, its ring filling
 *   too slowly while it is in reach, and goes out of reach before it has filled. Never a pilot saying no.
 * `done`: the picture has come to its end, and the prompt may show.
 */
export function driftAt(d: { window: number; pickedUp: boolean }, shown: number, frac: number, after: number | null): {
  lantern: number | null; ring: number; yes: boolean; lit: number; wormhole: number; into: number; done: boolean
} {
  const r = reachOf(d.window)
  if (d.pickedUp) {
    const q = clamp01((shown - 3 + frac) / 4), enter = shown > 3 ? 1 : shown === 3 ? clamp01(frac * 1.6) : 0
    const at = r.x0 + 12 + (r.x1 - r.x0 - 24) * 0.8 * q
    const lantern = shown < 3 ? null : enter < 1 ? -40 + (r.x0 + 12 + 40) * easeOut(enter) : at
    const k = after ?? -1
    const open = easeOut(clamp01(k / INTO.open)), into = easeOut(clamp01((k - INTO.start) / INTO.go)), close = easeOut(clamp01((k - INTO.close) / INTO.shut))
    return { lantern, ring: enter >= 1 ? q : 0, yes: after !== null, lit: 1 - open, wormhole: k >= 0 ? open * (1 - close) : 0, into, done: k >= INTO.close + INTO.shut + 0.2 }
  }
  if (after === null) return { lantern: null, ring: 0, yes: false, lit: 1, wormhole: 0, into: 0, done: false }
  const x = -40 + after * PASS, tIn = (r.x0 + 40) / PASS, tOut = (r.x1 + 40) / PASS
  // filling at a pace that would need longer than the stretch lasts: it is out of reach first
  const ring = after < tIn ? 0 : clamp01((Math.min(after, tOut) - tIn) / ((tOut - tIn) * 1.45))
  const gone = clamp01((after - tOut) / 0.6)
  return { lantern: x, ring: ring * (1 - gone), yes: false, lit: 1 - 0.6 * clamp01((after - tOut) / 1.2), wormhole: 0, into: 0, done: after > tOut + 1.2 }
}

/** The drift's last block typed out: when, by the game's clock. The one thing the drawing keeps, so the end of the picture can play out. */
let driftDone: { at: number } | null = null

/** The next Lantern on the drift: drawn at 0.2 of its size, with its pilot's ring 27 round it, so it passes over the stretch without
 * covering the boat (the Producer's playtest, 2026-12-16: midway it sat on the bracket and the boat). */
const NEXT_SCALE = 0.2, NEXT_RING = 27
/** The next Lantern's people: full, as a Lantern coming home is (70, after its ore is dropped). */
const NEXT_ABOARD = 70

function drawHighway(ctx: CanvasRenderingContext2D, g: Game, window: number, lit: number, passing: boolean): void {
  const { W, U } = g, y = HIGHWAY_Y * U, r = reachOf(window)
  ctx.save(); ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(143,196,204,.32)'; ctx.lineWidth = U
  ctx.beginPath(); ctx.moveTo(0, y - 6 * U); ctx.lineTo(W, y - 6 * U); ctx.moveTo(0, y + 6 * U); ctx.lineTo(W, y + 6 * U); ctx.stroke()
  // chevrons pointing home
  ctx.strokeStyle = 'rgba(143,196,204,.3)'; ctx.lineWidth = 1.2 * U
  for (let x = 20 * U; x < W; x += 40 * U) { ctx.beginPath(); ctx.moveTo(x - 2 * U, y - 3 * U); ctx.lineTo(x + 2 * U, y); ctx.lineTo(x - 2 * U, y + 3 * U); ctx.stroke() }
  text(ctx, 'HIGHWAY · TO EARTH', 14, y - 16 * U, 10 * U, 'rgba(143,196,204,.6)', 'left', 700)
  if (lit > 0) {
    // the stretch the call reaches, lit in the call's green
    // while the next Lantern passes, the stretch steps back under it and its label gives way to the Lantern's ring
    ctx.globalAlpha = lit * (passing ? 0.45 : 1)
    ctx.fillStyle = 'rgba(93,255,160,.12)'; ctx.fillRect(r.x0 * U, y - 6 * U, (r.x1 - r.x0) * U, 12 * U)
    ctx.strokeStyle = GREEN; ctx.lineWidth = 2 * U; glow(ctx, GREEN, 8 * U)
    ctx.beginPath()
    ctx.moveTo(r.x0 * U, y - 6 * U); ctx.lineTo(r.x1 * U, y - 6 * U); ctx.moveTo(r.x0 * U, y + 6 * U); ctx.lineTo(r.x1 * U, y + 6 * U)
    ctx.moveTo(r.x0 * U, y - 10 * U); ctx.lineTo(r.x0 * U, y + 10 * U); ctx.moveTo(r.x1 * U, y - 10 * U); ctx.lineTo(r.x1 * U, y + 10 * U)
    ctx.stroke(); glow(ctx)
    if (!passing) text(ctx, 'IN REACH', (r.x0 + r.x1) / 2 * U, y - 16 * U, 10 * U, GREEN, 'center', 700)
  }
  ctx.restore()
}

/**
 * The drift's picture, under its blocks: the highway across, the boat adrift below it with its call, and the next *Lantern*.
 * Seen from above. The call is the dashed green ring a moon's call has had since the first mission, with a pulse going out to it.
 */
function drawDrift(ctx: CanvasRenderingContext2D, g: Game, v: StoryScreenView, d: NonNullable<StoryScreenView['drift']>): boolean {
  const { U } = g
  if (!v.tapToContinue) driftDone = null
  else if (!driftDone) driftDone = { at: g.clock }
  const last = v.transmissions[v.transmissions.length - 1]
  const frac = last ? Math.min(1, last.typed / Math.max(1, transmissionLength(last))) : 0
  const p = driftAt(d, v.transmissions.length, frac, driftDone ? g.clock - driftDone.at : null)
  const r = reachOf(d.window), bx = 200 * U, by = (HIGHWAY_Y + r.depth) * U

  drawHighway(ctx, g, d.window, p.lit, p.lantern !== null)
  // the call: the dashed ring and a pulse, while the boat is still calling
  if (p.lit > 0) {
    ctx.save()
    ctx.strokeStyle = GREEN; ctx.lineWidth = 1.6 * U; glow(ctx, GREEN, 8 * U); ctx.globalAlpha = 0.65 * p.lit; ctx.setLineDash([8 * U, 7 * U])
    ctx.beginPath(); ctx.arc(bx, by, CALL_R * U, 0, TAU); ctx.stroke(); ctx.setLineDash([])
    if (!p.yes) {
      const k = (g.clock / 1.8) % 1
      ctx.globalAlpha = (1 - k) * 0.5 * p.lit; ctx.lineWidth = 1.2 * U
      ctx.beginPath(); ctx.arc(bx, by, (14 + k * (CALL_R - 14)) * U, 0, TAU); ctx.stroke()
    }
    glow(ctx); ctx.restore()
  }
  // a yes: a wormhole opens round the boat, the only one after the ship's own, and the boat goes into it
  if (p.wormhole > 0.01) drawWormhole(ctx, g, { x: bx, y: by, r: 24 * U * p.wormhole })
  if (p.into < 1) {
    ctx.save()
    ctx.translate(bx, by); ctx.scale(1 - p.into * 0.8, 1 - p.into * 0.8); ctx.globalAlpha = 1 - p.into
    const boat = d.boat ?? 3
    drawHull(ctx, shipRadius(boat) * U * 0.8, boat, d.aboard ?? 0, false, { glass: GREEN })
    ctx.restore()
  }
  // the next Lantern on the highway, small, nose to Earth, with its pilot's ring
  if (p.lantern !== null && p.lantern < 460) {
    const lx = p.lantern * U, ly = HIGHWAY_Y * U
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.PI / 2); ctx.scale(NEXT_SCALE, NEXT_SCALE)
    // homeward, as ours was to be: its ore dropped but for the bay it needs to get home, and full (the owner, 2026-12-19: "the
    // second Lantern is empty, only holds ore"). Its three boats are on its rail: there is no place for ours.
    drawLantern(ctx, g, { aboard: NEXT_ABOARD, room: NEXT_ABOARD, oreAboard: false, boats: ['ready', 'ready', 'ready'] }, 0, -LANTERN_HEIGHT / 2 * U)
    ctx.restore()
    if (p.ring > 0) {
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2 * U; ctx.beginPath(); ctx.arc(lx, ly, NEXT_RING * U, 0, TAU); ctx.stroke()
      const col = p.yes ? GREEN : LINE
      ctx.strokeStyle = col; ctx.lineWidth = 3.5 * U; ctx.lineCap = 'round'; glow(ctx, col, 10 * U)
      ctx.beginPath(); ctx.arc(lx, ly, NEXT_RING * U, -Math.PI / 2, -Math.PI / 2 + TAU * p.ring); ctx.stroke()
      ctx.restore()
    }
  }
  return p.done
}

/**
 * A story screen, drawn over the backdrop: the chain and the title, then either the stop after a
 * trip (the moon's people, the *Lantern*, the counts) or the transmissions, with the *Lantern*
 * under them on the two choices that can end the story; and at the foot a choice or the prompt.
 */
export function drawStoryScreen(ctx: CanvasRenderingContext2D, g: Game, v: StoryScreenView): void {
  const { W, U } = g
  if (v.drift) { drawDriftScreen(ctx, g, v, v.drift); return }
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

/**
 * The drift after m06n's escape: no flying, and no moon's name, since the boat is clear of it. The chain, the blocks from just
 * under it (24 between them, not 34, so the six of a yes fit above the picture), and the picture under them. The
 * prompt waits for the picture's end, and stands lower, under the call's ring.
 */
function drawDriftScreen(ctx: CanvasRenderingContext2D, g: Game, v: StoryScreenView, d: NonNullable<StoryScreenView['drift']>): void {
  const { W, U } = g
  if (v.chain) drawChain(ctx, g, v.chain, 58 * U)
  const below = drawStack(ctx, g, v.transmissions, 100 * U, (HIGHWAY_Y - 32) * U, DRIFT_GAP)
  // between blocks, a block fully typed waits for a tap: say so under it (the Producer's playtest, 2026-12-16: nothing did)
  const last = v.transmissions[v.transmissions.length - 1]
  if (last && !v.tapToContinue && !v.choice && last.typed >= transmissionLength(last)) {
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(g.stateTime * 4)
    text(ctx, 'TAP ▸', W - TEXT_X, below - (DRIFT_GAP - 8) * U, 11 * U, '#ffffff', 'right', 700)
    ctx.globalAlpha = 1
  }
  const done = drawDrift(ctx, g, v, d)
  if (v.tapToContinue && done) {
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(g.stateTime * 4)
    text(ctx, 'TAP TO CONTINUE', W / 2, 698 * U, 20 * U, '#ffffff')
    ctx.globalAlpha = 1
  }
}
