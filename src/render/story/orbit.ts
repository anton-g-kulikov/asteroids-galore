import type { Game } from '../../game/types'
import { glow } from '../text'
import type { StoryFlightView } from '../../story/view'
import { BLUE, GREEN, LINE, TAU, VIOLET } from './look'

/**
 * The route meter of a story flight: a slight arc at the foot of the field, the near side of the orbit
 * (the owner's choice, 2026-11-22). It shows that the boat flies in circles
 * (the owner: "we need to show that the ship flys an orbit"):
 * - the arc is one lap. Its lit part grows from the left end to the boat's mark over the lap, as arcade's bar does;
 *   the flight begins with a violet ring at the left end, the wormhole the boat came out of, fading as it moves off;
 * - when the lap turns (its wormhole opens above the field), a lap pip is added and the mark waits near the right end;
 *   the wormhole comes over the right end and meets it as the boat reaches it in the field. If the boat flies past
 *   it, the lit part and the mark go back to the left end in RESET seconds, the wormhole slides left with them and
 *   fades, and the lit part grows again (the owner, 2026-12-05);
 * - under the arc, a ruler of the lap: a tick every 100 parsecs and a longer one every 500, sliding from right to left
 *   by the parsecs flown, one arc a lap. A longer orbit's ticks stand closer and move slower (the owner: the line
 *   should "represent parsecs and move quicly/slowly depended on the length of the orbit").
 * It does not show where people are: nobody knows that in advance.
 */
export interface OrbitView {
  /** How far round this lap the boat is, 0 to 1. */
  at: number
  /** Laps already flown in this flight: one small pip each. */
  laps: number
  /** Mission 06: the captain is in the boat, and its mark is green. */
  captainAboard: boolean
  /** Seconds since this lap began (0 at the flight's start), for the arc's reset after a wormhole is missed. */
  sinceLap: number
  /** Seconds since a wormhole last went by the boat untaken (its top edge past the boat); null until one has in this flight. */
  sincePassed: number | null
  /** The lap's length in parsecs: the ruler's ticks every 100 pc of it. */
  lapParsecs: number
}

/** How far the middle of the arc stands above its ends, in field units. */
export const ORBIT_RISE = 18
const MARGIN = 14, FOOT = 16, STEPS = 48
/** The gap between the end of the lit part and the boat, as part of the arc: about 10 field units. */
const BOAT_GAP = 0.028
/** The arc's own length, in field units: the ruler lays a lap along it. */
const ARC_LENGTH = 374
/** How much of each end fades, as things come over and go behind the horizon. */
const HORIZON = 0.09
/** Seconds the lit part and the mark take to go back to the left end after a missed wormhole. */
export const RESET = 0.4
/** The ring the flight began from, at the left end: full for START_HOLD seconds, gone by START_FADE. */
const START_HOLD = 0.6, START_FADE = 1.6
/** The ruler: a tick every 100 parsecs, a longer one every 500, and only the longer ones when ticks would stand closer than RULER_MIN. */
const RULER_MIN = 8

const clamp01 = (k: number): number => Math.max(0, Math.min(1, k))
const easeOut = (k: number): number => 1 - (1 - k) * (1 - k)

/** The point of the arc at a place along it, 0 at the left end to 1 at the right end. */
export function orbitPoint(g: Game, t: number): { x: number; y: number } {
  const { W, H, U } = g
  const half = W / 2 - MARGIN, rise = ORBIT_RISE * U
  const radius = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / radius) * (2 * t - 1)
  return { x: W / 2 + radius * Math.sin(a), y: H - FOOT * U - rise + radius * (1 - Math.cos(a)) }
}

/**
 * Where a lap ends on the arc: the mark grows to here over the lap, then waits here for the lap's wormhole, which
 * comes over the right end to meet it. The lap turns as its wormhole opens above the field, a few seconds before it
 * reaches the boat (the Engineer), so the mark stops short of the end and the ring has room to come in.
 */
export const LAP_END = 0.85

/**
 * Where the boat's mark stands on the arc, which is also how far the lit part reaches:
 * - over a lap, as far towards LAP_END as the boat is round it;
 * - once the lap has turned, at LAP_END until that lap's wormhole goes by;
 * - when it goes by untaken, back to the left end in RESET seconds, and then growing again (the owner: "after missing
 *   a wormhole, the trajectory progress should quickly 'reset' (together with a flying by wormhole) to the left").
 */
export function orbitBoatAt(v: Pick<OrbitView, 'at' | 'laps' | 'sinceLap' | 'sincePassed'>): number {
  const along = clamp01(v.at) * LAP_END
  const waiting = v.laps > 0 && (v.sincePassed === null || v.sincePassed > v.sinceLap)   // no wormhole has gone by since the lap turned
  if (waiting) return LAP_END
  if (v.sincePassed !== null && v.sincePassed < RESET) return Math.max(along, LAP_END * (1 - easeOut(clamp01(v.sincePassed / RESET))))
  return along
}

/** How brightly the ring the flight began from stands at the left end: only on the first lap, fading as the boat moves off. */
export function orbitStartAt(v: Pick<OrbitView, 'laps' | 'sinceLap'>): number {
  return v.laps > 0 ? 0 : 1 - clamp01((v.sinceLap - START_HOLD) / (START_FADE - START_HOLD))
}

/**
 * The ruler's ticks: where each stands along the arc (0 to 1) and whether it is a long one. A lap is the arc's
 * length, so the ticks stand ARC_LENGTH × 100 / lapParsecs apart and move one arc a lap.
 */
export function orbitTicks(v: Pick<OrbitView, 'at' | 'laps' | 'lapParsecs'>): { t: number; long: boolean }[] {
  const lap = Math.max(1, v.lapParsecs), per = ARC_LENGTH * 100 / lap, every = per < RULER_MIN ? 5 : 1, step = per * every
  const flown = (v.laps + clamp01(v.at)) * lap / 100 / every, base = Math.floor(flown), off = (flown - base) * step
  const ticks: { t: number; long: boolean }[] = []
  for (let k = 0; k * step - off <= ARC_LENGTH; k++) {
    const x = k * step - off
    if (x >= 0) ticks.push({ t: x / ARC_LENGTH, long: ((base + k) * every) % 5 === 0 })
  }
  return ticks
}

/**
 * Where the field's wormhole stands on the arc, and how brightly, or null with none. It comes over the far
 * end as it opens above the field and meets the boat's mark as it reaches the boat. Once passed it keeps
 * the same pace along the arc and fades as it goes behind, gone as it leaves the field.
 */
export function orbitWormholeAt(g: Game, boat: number): { t: number; alpha: number } | null {
  const w = g.wormhole
  if (!w) return null
  const ahead = g.ship.y - w.y
  const opened = g.ship.y + w.r + 30 * g.U, gone = g.H + 10 + w.r - g.ship.y
  const t = boat + (1 - boat) * Math.min(1, ahead / opened)
  return { t: Math.max(0, t), alpha: ahead >= 0 ? 1 : Math.max(0, 1 + ahead / gone) }
}

const horizon = (t: number): number => Math.max(0, Math.min(1, t / HORIZON, (1 - t) / HORIZON))

/**
 * How brightly the lap's wormhole shows at a place on the arc: it fades over the horizon at either end, except
 * within MEET of the boat's mark, so that the two meet in full view even at the arc's right end, where a lap ends.
 */
const MEET = 0.05
export const wormholeLight = (t: number, boat: number): number => Math.min(1, Math.max(horizon(t), 1 - Math.abs(t - boat) / MEET))

function path(ctx: CanvasRenderingContext2D, g: Game, from: number, to: number, down = 0): void {
  ctx.beginPath()
  for (let i = 0; i <= STEPS; i++) {
    const p = orbitPoint(g, from + (to - from) * i / STEPS)
    if (i) ctx.lineTo(p.x, p.y + down); else ctx.moveTo(p.x, p.y + down)
  }
}

/** A stroke that fades at both ends of the arc, over the horizon. */
function fading(ctx: CanvasRenderingContext2D, g: Game, colour: string): CanvasGradient {
  const { W } = g
  const fade = ctx.createLinearGradient(MARGIN, 0, W - MARGIN, 0)
  fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(HORIZON, colour)
  fade.addColorStop(1 - HORIZON, colour); fade.addColorStop(1, 'rgba(0,0,0,0)')
  return fade
}

/** m06n's escape windows, as the flight view gives them. */
export type EscapeView = NonNullable<StoryFlightView['escape']>

/**
 * How lit the climb lane's mark stands at the lap's end while no lane is in the field: dim from the flight's start, so the
 * three chances show before the first, and lit as the boat's mark comes up to it.
 */
export const laneRest = (boat: number): number => 0.45 + 0.55 * clamp01((boat - 0.62) / 0.2)

/** The orbit, in place of arcade's straight bar. On m06n (`escape`), the climb lane's mark stands where a wormhole's ring would. */
export function drawOrbit(ctx: CanvasRenderingContext2D, g: Game, v: OrbitView, escape?: EscapeView | null): void {
  const { U } = g
  const boat = orbitBoatAt(v)
  ctx.save()
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'

  // the ruler of the lap, under the arc: ticks sliding right to left by the parsecs flown
  ctx.lineWidth = 1.3 * U
  for (const k of orbitTicks(v)) {
    const p = orbitPoint(g, k.t)
    ctx.globalAlpha = horizon(k.t)
    ctx.strokeStyle = k.long ? 'rgba(143,196,204,.8)' : 'rgba(143,196,204,.4)'
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 7 * U); ctx.lineTo(p.x, p.y + (k.long ? 15 : 11) * U); ctx.stroke()
  }
  ctx.globalAlpha = 1

  // the orbit, faint, and lit behind the boat as arcade's bar is
  ctx.lineWidth = 3 * U
  ctx.strokeStyle = fading(ctx, g, 'rgba(255,255,255,.2)'); path(ctx, g, 0, 1); ctx.stroke()
  if (boat - BOAT_GAP > 0) { ctx.strokeStyle = fading(ctx, g, BLUE); glow(ctx, BLUE, 5 * U); path(ctx, g, 0, boat - BOAT_GAP); ctx.stroke(); glow(ctx) }

  // laps already flown: one pip each, above where the arc begins
  const left = orbitPoint(g, 0)
  ctx.fillStyle = BLUE
  for (let i = 0; i < v.laps; i++) { ctx.beginPath(); ctx.arc(left.x + (2 + i * 8) * U, left.y - 11 * U, 2.4 * U, 0, TAU); ctx.fill() }

  // the ring the flight began from, at the left end; then the lap's wormhole, only while the field has one:
  // coming over the far end, and if missed, going back with the mark and fading
  const start = orbitStartAt(v)
  if (start > 0) ring(ctx, g, 0, start)
  const worm = orbitWormholeAt(g, boat)
  if (escape) {
    // m06n: the lane's mark, at the lap's end until a lane is in the field, then where its lane is, as a ring would be
    const left = Math.max(0, escape.of - escape.missed)
    // while the lane is still above the field (its lead, the Engineer's ESCAPE_LEAD) the mark stands lit at the lap's end, as
    // the window is open; it moves only once the lane is in view, as a ring does (else it would sit past the arc's end, unseen)
    const lane = g.wormhole?.lane ? g.wormhole : null
    if (worm && lane && lane.y + lane.r >= 0) laneMark(ctx, g, worm.t, wormholeLight(worm.t, boat) * worm.alpha, left, escape.of)
    else laneMark(ctx, g, LAP_END, lane ? 1 : laneRest(boat), left, escape.of)
  } else if (worm) ring(ctx, g, worm.t, wormholeLight(worm.t, boat) * worm.alpha)

  // the boat: an open chevron, ">", pointing the way it flies (the owner: "use only > shape, just not the
  // arrow"). In the ship's line of light, green with the captain aboard.
  const p = orbitPoint(g, boat), q = orbitPoint(g, boat + 0.004)
  ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x))
  drawOrbitBoat(ctx, U, v.captainAboard ? GREEN : LINE)
  ctx.restore()
}

/** A wormhole on the arc, as on the field: violet, black inside, `alpha` bright. */
function ring(ctx: CanvasRenderingContext2D, g: Game, t: number, alpha: number): void {
  const { U } = g, p = orbitPoint(g, t)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.beginPath(); ctx.arc(p.x, p.y, 5.5 * U, 0, TAU); ctx.fillStyle = '#000'; ctx.fill()
  ctx.strokeStyle = VIOLET; ctx.lineWidth = 2 * U; glow(ctx, VIOLET, 8 * U); ctx.stroke()
  ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * U, 0, TAU); ctx.fillStyle = VIOLET; ctx.fill()
  ctx.restore()
}

/**
 * The climb lane on the arc (m06n): two short violet rails standing on the arc, with a chevron between them for each window
 * the miners hold. A missed window's chevron goes out, from the top, so the lane shortens as it closes: two lit of three
 * reads as the second window of three. `alpha`: how lit it is; `left`: windows still to come, of `of`.
 */
export function laneMark(ctx: CanvasRenderingContext2D, g: Game, t: number, alpha: number, left: number, of: number): void {
  const { U } = g, p = orbitPoint(g, t)
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = VIOLET
  ctx.globalAlpha = alpha; ctx.lineWidth = 1.5 * U; glow(ctx, VIOLET, (4 + 8 * alpha) * U)
  const tall = (8 + of * 9) * U
  ctx.beginPath(); ctx.moveTo(-7 * U, -5 * U); ctx.lineTo(-7 * U, -tall); ctx.moveTo(7 * U, -5 * U); ctx.lineTo(7 * U, -tall); ctx.stroke()
  for (let i = 0; i < of; i++) {
    const cy = (-12 - i * 9) * U, gone = i >= left
    ctx.globalAlpha = gone ? 0.18 * alpha : alpha; ctx.lineWidth = (gone ? 1 : 2.2) * U
    ctx.beginPath(); ctx.moveTo(-4 * U, cy + 3 * U); ctx.lineTo(0, cy - 1.5 * U); ctx.lineTo(4 * U, cy + 3 * U); ctx.stroke()
  }
  glow(ctx)
  ctx.restore()
}

/** The boat on the arc: an open ">", 10 long and 12 across, pointing along +x, centred on the arc. */
export function drawOrbitBoat(ctx: CanvasRenderingContext2D, U: number, colour: string): void {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(-4 * U, -6 * U); ctx.lineTo(5 * U, 0); ctx.lineTo(-4 * U, 6 * U)
  ctx.strokeStyle = colour; ctx.lineWidth = 2.4 * U; glow(ctx, colour, 7 * U); ctx.stroke()
  glow(ctx)
}
