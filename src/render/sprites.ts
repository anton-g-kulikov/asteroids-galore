import { curvature, ringRadius, shipMass } from '../game/game'
import { GRACE, shipGrid, shipSeats } from '../game/tuning'
import type { Asteroid, Castaway, Drop, Game, Wormhole } from '../game/types'
import { glow, text } from './text'

// Vector glow: every body is a dark fill inside a bright, glowing outline.
// Each pair is [outline, fill].
const ROCK = [['#9fb4b0', '#2b3634'], ['#b4a898', '#37312b'], ['#93a6b8', '#29313a']]
// Planetoids are round and coloured, so they never read as one of the grey rocks.
const PLANET = [['#ff5fd2', '#5a1f4c'], ['#ff9a5f', '#5c3521'], ['#b48cff', '#3a2a66']]
const LINE = '#5ff5ff'   // the ship's own lines
const BLACK = '#000000'

// A planetoid: a banded disc in a glowing rim.
function drawPlanetBody(ctx: CanvasRenderingContext2D, a: Asteroid, U: number): void {
  const [light, dark] = PLANET[a.shade]
  const r = a.r
  ctx.save()
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fillStyle = dark
  ctx.fill()
  ctx.clip()
  ctx.fillStyle = light
  ctx.globalAlpha = 0.3
  ctx.fillRect(-r, -r * 0.5, r * 2, r * 0.26)
  ctx.fillRect(-r, r * 0.08, r * 2, r * 0.4)
  ctx.fillRect(-r, r * 0.72, r * 2, r * 0.3)
  ctx.restore()
  ctx.lineWidth = Math.max(1.5, 2 * U)
  ctx.strokeStyle = light
  glow(ctx, light, 10 * U)
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke()
  glow(ctx)
}

// An asteroid: a jagged dark rock in a glowing outline, with craters.
function drawRockBody(ctx: CanvasRenderingContext2D, a: Asteroid, U: number): void {
  ctx.beginPath()
  const n = a.shape.length
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2, rr = a.r * a.shape[i]
    const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y)
  }
  ctx.closePath()
  const [light, dark] = ROCK[a.shade]
  ctx.fillStyle = dark
  ctx.fill()
  ctx.lineWidth = Math.max(1.5, 2 * U)
  ctx.strokeStyle = light
  glow(ctx, light, 10 * U)
  ctx.stroke()
  glow(ctx)
  ctx.lineWidth = Math.max(1, 1.2 * U)
  ctx.globalAlpha = 0.6
  for (const c of a.craters) {
    ctx.beginPath()
    ctx.arc(Math.cos(c.a) * c.d * a.r, Math.sin(c.a) * c.d * a.r, c.r * a.r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// One crew member: a yellow suit, a white helmet, and both arms waving.
// Drawn standing on the origin, `s` sets the size.
export function drawPerson(ctx: CanvasRenderingContext2D, s: number, U: number, wave: number): void {
  ctx.strokeStyle = ctx.fillStyle = '#ffe66b'
  glow(ctx, '#ffe66b', 6 * U)
  ctx.lineWidth = 1.6 * U
  ctx.lineCap = 'round'
  for (const d of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(d * s * 0.5, -s * 0.9)
    ctx.lineTo(d * s * (1.3 + wave * d * 0.5), -s * (1.9 + wave * d))
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.roundRect(-s * 0.6, -s * 1.5, s * 1.2, s * 1.7, s * 0.4)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(0, -s * 2.1, s * 0.75, 0, Math.PI * 2); ctx.fill()
  glow(ctx)
}

function drawCrew(ctx: CanvasRenderingContext2D, a: Asteroid, U: number, clock: number): void {
  // stranded crew, standing around the rim and waving
  for (let i = 0; i < a.people; i++) {
    ctx.save()
    ctx.rotate((i / a.people) * Math.PI * 2 + 0.4)
    ctx.translate(0, -a.r * 0.92)
    drawPerson(ctx, 4.6 * U, U, Math.sin(clock * 9 + i * 2) * 0.5)
    ctx.restore()
  }
}

// A crew member thrown off the ship by a hit: the same figure the player
// picked up, a little larger, tumbling away and fading.
export function drawCastaway(ctx: CanvasRenderingContext2D, g: Game, c: Castaway): void {
  const { U, clock } = g
  ctx.save()
  ctx.globalAlpha = Math.min(1, c.life / 0.8)
  ctx.translate(c.x, c.y)
  ctx.rotate(c.rot)
  ctx.translate(0, 6 * U)
  drawPerson(ctx, 6 * U, U, Math.sin(clock * 14) * 0.5)
  ctx.restore()
}

// The pickup ring around a body that still has crew on it.
function drawRing(ctx: CanvasRenderingContext2D, g: Game, a: Asteroid): void {
  const { U, clock } = g
  if (a.people) {
    const R = ringRadius(g, a)
    ctx.save()
    const full = g.onboard >= shipSeats(g.shipType)
    const col = full ? '#6a7574' : '#5dffa0'
    ctx.strokeStyle = col
    if (!full) glow(ctx, col, 10 * U)
    ctx.globalAlpha = 0.55 + 0.3 * Math.sin(clock * 6)
    ctx.lineWidth = 2 * U
    ctx.setLineDash([8 * U, 7 * U])
    ctx.lineDashOffset = -clock * 30 * U
    ctx.beginPath(); ctx.arc(a.x, a.y, R, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()
    if (!full) text(ctx, `SOS ×${a.people}`, a.x, a.y - R - 8 * U, 14 * U, col)   // a full ship just sees grey rings
  }
}

export function drawAsteroid(ctx: CanvasRenderingContext2D, g: Game, a: Asteroid): void {
  const { U, clock } = g
  ctx.save()
  ctx.translate(a.x, a.y)
  ctx.rotate(a.rot)
  if (a.planet) drawPlanetBody(ctx, a, U); else drawRockBody(ctx, a, U)
  drawCrew(ctx, a, U, clock)
  ctx.restore()
  drawRing(ctx, g, a)
}

export function drawWormhole(ctx: CanvasRenderingContext2D, g: Game, w: Wormhole): void {
  const { U, clock } = g
  ctx.save()
  ctx.translate(w.x, w.y)
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, w.r * 1.25)
  grad.addColorStop(0, '#000000')
  grad.addColorStop(0.45, '#2a1466')
  grad.addColorStop(0.8, 'rgba(127,90,255,.55)')
  grad.addColorStop(1, 'rgba(127,220,255,0)')
  ctx.fillStyle = grad
  ctx.beginPath(); ctx.arc(0, 0, w.r * 1.25, 0, Math.PI * 2); ctx.fill()
  ctx.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const rr = w.r * (1 - i * 0.2), a0 = clock * (2.5 + i * 1.3) + i * 1.7
    ctx.strokeStyle = i % 2 ? '#7fdcff' : '#c9a8ff'
    glow(ctx, i % 2 ? '#7fdcff' : '#c9a8ff', 12 * U)
    ctx.lineWidth = (3 - i * 0.5) * U
    for (let k = 0; k < 2; k++) {
      ctx.beginPath(); ctx.arc(0, 0, rr, a0 + k * Math.PI, a0 + k * Math.PI + 1.9); ctx.stroke()
    }
  }
  ctx.restore()
}

/**
 * On m06n a way out is a climb lane, not a wormhole (the Designer, 2026-12-12; the owner's decision of that day): a clear way up
 * between the rocks, edged in violet, the colour every way out has, with violet chevrons climbing it. It comes down the field
 * as a wormhole does. The rails stand `w.r` either side of its centre and run from its mouth, the foot of the circle it is
 * taken in, up past the top of the field; they fade in over the first 70 above the mouth, so the mouth reads as the way in.
 */
export function drawClimbLane(ctx: CanvasRenderingContext2D, g: Game, w: Wormhole): void {
  const { U, clock } = g
  const mouth = w.y + w.r, top = -20 * U, half = w.r
  laneAhead(ctx, g, w)
  if (mouth < top) return
  ctx.save()
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const fill = ctx.createLinearGradient(0, mouth, 0, mouth - 140 * U)
  fill.addColorStop(0, 'rgba(180,140,255,0)'); fill.addColorStop(1, 'rgba(180,140,255,.08)')
  ctx.fillStyle = fill; ctx.fillRect(w.x - half, top, half * 2, mouth - top)
  const rail = ctx.createLinearGradient(0, mouth, 0, mouth - 70 * U)
  rail.addColorStop(0, 'rgba(180,140,255,0)'); rail.addColorStop(1, '#b48cff')
  ctx.strokeStyle = rail; ctx.lineWidth = 2 * U; glow(ctx, '#b48cff', 8 * U)
  ctx.beginPath(); ctx.moveTo(w.x - half, mouth); ctx.lineTo(w.x - half, top); ctx.moveTo(w.x + half, mouth); ctx.lineTo(w.x + half, top); ctx.stroke()
  // the chevrons climb at 60 a second, 52 apart, from 30 above the mouth
  const gap = 52 * U, off = (clock * 60 * U) % gap, from = mouth - 30 * U
  ctx.lineWidth = 2.6 * U; ctx.strokeStyle = '#b48cff'
  for (let y = from - off + gap; y > top; y -= gap) {
    if (y > from) continue
    ctx.globalAlpha = 0.85 * Math.max(0, Math.min(1, (from - y) / (90 * U)))
    ctx.beginPath(); ctx.moveTo(w.x - 13 * U, y + 7 * U); ctx.lineTo(w.x, y - 6 * U); ctx.lineTo(w.x + 13 * U, y + 7 * U); ctx.stroke()
  }
  glow(ctx)
  ctx.restore()
}

/** How far into the field the lane's mouth has come when its warning on the top edge has gone, in field units. */
export const LANE_AHEAD_GONE = 90

/**
 * The lane's warning (the Producer's playtest, 2026-12-16: it came in with no warning, under the miners' call): while its
 * mouth is above the field or just in, the lane's two rails stand as short stubs on the top edge where it will come in, with a
 * pulsing bar between them, fading as the lane itself comes into view.
 */
function laneAhead(ctx: CanvasRenderingContext2D, g: Game, w: Wormhole): void {
  const { U, clock } = g
  const a = clamp01((LANE_AHEAD_GONE * U - (w.y + w.r)) / (40 * U))
  if (a <= 0) return
  const half = w.r, pulse = 0.55 + 0.45 * Math.sin(clock * Math.PI * 5)
  ctx.save()
  ctx.lineCap = 'round'; ctx.strokeStyle = '#b48cff'; glow(ctx, '#b48cff', 10 * U)
  ctx.globalAlpha = a
  ctx.lineWidth = 3 * U
  ctx.beginPath(); ctx.moveTo(w.x - half, 0); ctx.lineTo(w.x - half, 30 * U); ctx.moveTo(w.x + half, 0); ctx.lineTo(w.x + half, 30 * U); ctx.stroke()
  ctx.globalAlpha = a * pulse
  ctx.lineWidth = 4 * U
  ctx.beginPath(); ctx.moveTo(w.x - half + 6 * U, 2 * U); ctx.lineTo(w.x + half - 6 * U, 2 * U); ctx.stroke()
  glow(ctx)
  ctx.restore()
}

/** A level's first wormhole is as big as the one that ends it, in field units. */
export const START_WORMHOLE_R = 34
const clamp01 = (k: number): number => Math.max(0, Math.min(1, k))
const easeOut = (k: number): number => 1 - (1 - k) * (1 - k)

/**
 * Where a level's start stands, `p` from 0 to 1 through it (the owner, 2026-12-05: "each mission should start by flying
 * ship from a wormhole", and arcade's too): the wormhole opens over the first 0.3, the ship comes out of it from 0.2
 * to 0.7, and the wormhole closes behind it from 0.65. `r`: the wormhole's share of its full size. `ship`: the ship's
 * scale, which is also how far it is out: nothing before the wormhole opens, a quarter once it is open, then whole.
 */
export function startWormholeAt(p: number): { r: number; ship: number } {
  const open = easeOut(clamp01(p / 0.3)), close = easeOut(clamp01((p - 0.65) / 0.35)), out = easeOut(clamp01((p - 0.2) / 0.5))
  return { r: open * (1 - close), ship: open * (0.25 + 0.75 * out) }   // no ship before there is a wormhole
}

/** The wormhole a level starts from, where the ship stands, drawn as every wormhole is; nothing once it has closed. */
export function drawStartWormhole(ctx: CanvasRenderingContext2D, g: Game, p: number): void {
  const { r } = startWormholeAt(p)
  if (r > 0.01) drawWormhole(ctx, g, { x: g.ship.x, y: g.ship.y, r: START_WORMHOLE_R * g.U * r })
}

/**
 * A piece of light0re to pick up, in a story flight: in the Engineer's proposal every shield pickup in story becomes
 * one, and flying through it gives the boat a shield there and then. A faceted crystal in the ore's blue, with the
 * grain and the glint of the *Lantern*'s hold, so it reads as the same stuff and not as a rock or a person; it turns
 * slowly and its halo breathes as a shield's does, so it reads as something to take.
 */
export function drawOre(ctx: CanvasRenderingContext2D, g: Game, d: { x: number; y: number; r: number }): void {
  const { U, clock } = g, r = d.r
  const P: [number, number][] = [[0, -1], [0.55, -0.35], [0.45, 0.6], [0, 1], [-0.45, 0.6], [-0.55, -0.35]]
  ctx.save()
  ctx.translate(d.x, d.y)
  ctx.globalAlpha = 0.14 + 0.07 * Math.sin(clock * 6)
  ctx.fillStyle = SHIELD_COLOR
  ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1
  ctx.rotate(Math.sin(clock * 0.8) * 0.4)
  ctx.lineJoin = 'round'
  ctx.beginPath(); P.forEach(([a, b], i) => { if (i) ctx.lineTo(a * r, b * r); else ctx.moveTo(a * r, b * r) }); ctx.closePath()
  ctx.fillStyle = 'rgba(127,220,255,.22)'; ctx.fill()
  ctx.strokeStyle = SHIELD_COLOR; ctx.lineWidth = Math.max(1, r * 0.12); glow(ctx, SHIELD_COLOR, 10 * U); ctx.stroke(); glow(ctx)
  // the facets, meeting a little off the middle
  ctx.strokeStyle = 'rgba(127,220,255,.55)'; ctx.lineWidth = Math.max(0.7, r * 0.06); ctx.beginPath()
  ctx.moveTo(0, -r); ctx.lineTo(0.1 * r, 0.1 * r); ctx.lineTo(0, r)
  ctx.moveTo(-0.55 * r, -0.35 * r); ctx.lineTo(0.1 * r, 0.1 * r); ctx.lineTo(0.45 * r, 0.6 * r)
  ctx.moveTo(0.55 * r, -0.35 * r); ctx.lineTo(0.1 * r, 0.1 * r); ctx.lineTo(-0.45 * r, 0.6 * r)
  ctx.stroke()
  // the glint
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85
  ctx.beginPath(); ctx.arc(-0.18 * r, -0.45 * r, Math.max(0.8, r * 0.09), 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

/** Shields look the same ahead of the ship, in the HUD and drifting down the field. */
export const SHIELD_COLOR = '#7fdcff'
export const SHIELD_SPREAD = 0.8   // half-width of a shield arc, in radians

// A shield to pick up: the arc the player knows from the ship, glowing and
// doubled so it reads as something to take, not something worn.
export function drawDrop(ctx: CanvasRenderingContext2D, g: Game, d: Drop): void {
  const { U, clock } = g
  ctx.save()
  ctx.translate(d.x, d.y)
  ctx.globalAlpha = 0.16 + 0.08 * Math.sin(clock * 6)
  ctx.fillStyle = SHIELD_COLOR
  ctx.beginPath(); ctx.arc(0, 0, d.r * 1.35, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1
  ctx.lineCap = 'round'
  ctx.strokeStyle = SHIELD_COLOR
  glow(ctx, SHIELD_COLOR, 10 * U)
  for (const k of [1, 0.62]) {
    ctx.lineWidth = 3 * U * k
    ctx.beginPath(); ctx.arc(0, d.r * 0.55, d.r * k, -Math.PI / 2 - SHIELD_SPREAD, -Math.PI / 2 + SHIELD_SPREAD); ctx.stroke()
  }
  ctx.restore()
}

/**
 * A ship's body around the origin, nose up: wings, hull, cockpit and its seats,
 * `onboard` of them taken. `type` is the ship, 1 to 3, and decides the seats;
 * `r` is the size it is drawn at. The flame is left off a ship that is not flying.
 */
/** A seat nobody sits in. */
export const SEAT_FREE = '#8fc4cc'

/** `glass`: the cockpit's colour, the ship's own blue unless given. `lost`: only a broken trace of the boat. */
export interface HullLook { glass?: string; lost?: boolean }

export function drawHull(ctx: CanvasRenderingContext2D, r: number, type: number, onboard: number, flame = true, look: HullLook = {}): void {
  if (look.lost) {
    // a boat that is gone: where it stood, in a faint broken line, with no glass and no seats
    ctx.save()
    ctx.globalAlpha *= 0.38
    ctx.strokeStyle = SEAT_FREE; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(0, -r * 0.2); ctx.lineTo(r * 1.15, r * 0.95); ctx.lineTo(r * 0.3, r * 0.7)
    ctx.lineTo(-r * 0.3, r * 0.7); ctx.lineTo(-r * 1.15, r * 0.95)
    ctx.closePath(); ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, -r * 1.35)
    ctx.quadraticCurveTo(r * 0.55, -r * 0.2, r * 0.42, r * 0.85)
    ctx.lineTo(-r * 0.42, r * 0.85)
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.2, 0, -r * 1.35)
    ctx.stroke()
    ctx.restore()
    return
  }
  if (flame) {
    const f = r * (1.0 + Math.random() * 0.5)
    ctx.fillStyle = '#ffe66b'
    glow(ctx, '#ffe66b', r * 0.6)
    ctx.beginPath()
    ctx.moveTo(-r * 0.32, r * 0.75); ctx.lineTo(0, r * 0.75 + f); ctx.lineTo(r * 0.32, r * 0.75)
    ctx.fill()
  }
  // the ship is drawn in lines of light: black inside, so nothing shows through
  ctx.strokeStyle = LINE
  ctx.lineWidth = Math.max(1.5, r * 0.09)
  ctx.lineJoin = 'round'
  glow(ctx, LINE, r * 0.5)
  // wings
  ctx.fillStyle = BLACK
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.2); ctx.lineTo(r * 1.15, r * 0.95); ctx.lineTo(r * 0.3, r * 0.7)
  ctx.lineTo(-r * 0.3, r * 0.7); ctx.lineTo(-r * 1.15, r * 0.95)
  ctx.closePath(); ctx.fill(); ctx.stroke()
  // hull
  ctx.fillStyle = BLACK
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.35)
  ctx.quadraticCurveTo(r * 0.55, -r * 0.2, r * 0.42, r * 0.85)
  ctx.lineTo(-r * 0.42, r * 0.85)
  ctx.quadraticCurveTo(-r * 0.55, -r * 0.2, 0, -r * 1.35)
  ctx.fill(); ctx.stroke()
  glow(ctx)
  // cockpit: the glass follows the nose. It is the top third of the hull's own
  // outline at two-thirds size, set inside it, with a lower edge that sags
  // towards the seats.
  // blue unless told otherwise: the story turns it green when the captain is aboard
  ctx.fillStyle = look.glass ?? LINE
  if (look.glass) glow(ctx, look.glass, r * 0.5)
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.143)
  ctx.quadraticCurveTo(r * 0.12, -r * 0.892, r * 0.191, -r * 0.649)
  ctx.quadraticCurveTo(0, -r * 0.489, -r * 0.191, -r * 0.649)
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.892, 0, -r * 1.143)
  ctx.fill()
  if (look.glass) glow(ctx)
  // passenger deck: one seat per dot, filling from the back as crew come
  // aboard. Every ship's seats are a full rectangle, in rows of two or three.
  const [cols, rows] = shipGrid(type)
  // The seats keep clear of the hull's lines and of the cockpit glass: the
  // lowest row stops short of the tail, the highest short of the glass.
  const p = Math.min(0.72 * r / Math.max(2, cols), 1.0 * r / rows)
  // the block of seats sits midway between the glass and the tail
  const back = r * 0.17 + (rows - 1) * p / 2
  for (let i = 0; i < cols * rows; i++) {
    const cx = (i % cols - (cols - 1) / 2) * p
    const cy = back - Math.floor(i / cols) * p
    const taken = i < onboard
    // a free seat is an empty circle, a taken one a glowing green disc
    ctx.beginPath(); ctx.arc(cx, cy, p * (taken ? 0.4 : 0.32), 0, Math.PI * 2)
    if (taken) {
      ctx.fillStyle = '#5dffa0'
      glow(ctx, '#5dffa0', p * 0.6)
      ctx.fill()
    } else {
      ctx.strokeStyle = SEAT_FREE
      ctx.lineWidth = Math.max(1, p * 0.1)
      ctx.stroke()
    }
    glow(ctx)
  }
}

/**
 * Shield `n` (from 0, nearest the nose) of a ship drawn at size `r` around the origin: one arc ahead of the nose, in the
 * stroke style already set. The ship in flight and the boats on the story's picker draw their shields with it, so they
 * look the same (the owner, 2026-12-05: "Shields on the ship selection screen should look exactly how they look in flight mode").
 */
export function drawShieldArc(ctx: CanvasRenderingContext2D, r: number, n: number): void {
  ctx.lineWidth = r * 0.14
  ctx.beginPath()
  ctx.arc(0, -r * 0.2, r * (1.75 + n * 0.34), -Math.PI / 2 - SHIELD_SPREAD, -Math.PI / 2 + SHIELD_SPREAD)
  ctx.stroke()
}

/** A ship's shields as in flight, all lit: `count` arcs ahead of the nose of a ship drawn at size `r` around the origin. */
export function drawShields(ctx: CanvasRenderingContext2D, r: number, count: number): void {
  ctx.save()
  ctx.lineCap = 'round'; ctx.strokeStyle = SHIELD_COLOR; glow(ctx, SHIELD_COLOR, r * 0.5)
  for (let n = 0; n < count; n++) drawShieldArc(ctx, r, n)
  ctx.restore()
}

/** The ship with its shields; `alpha` fades all of it, `look` changes its glass, and `scale` grows it out of a level's first wormhole. */
export function drawShip(ctx: CanvasRenderingContext2D, g: Game, alpha = 1, look: HullLook = {}, scale = 1): void {
  const { ship, W, clock } = g
  const r = ship.r
  ctx.save()
  ctx.translate(ship.x, ship.y)
  if (scale !== 1) ctx.scale(scale, scale)
  ctx.rotate(Math.max(-0.45, Math.min(0.45, ship.vx / (W * 1.4) * 0.45)))
  ctx.globalAlpha = alpha
  drawHull(ctx, r, g.shipType, g.onboard, true, look)
  // shields: one arc per shield left, stacked ahead of the nose
  ctx.lineCap = 'round'
  ctx.strokeStyle = SHIELD_COLOR
  glow(ctx, SHIELD_COLOR, r * 0.5)
  // After a hit the shields blink while the ship cannot be hit, and the arc
  // that was just burnt flickers out beyond them.
  const safe = g.grace > 0 && g.state === 'play'
  const blink = safe ? (Math.sin(clock * 28) > 0 ? 0.95 : 0.25) : 1
  for (let n = 0; n < g.shields + (safe ? 1 : 0); n++) {
    ctx.globalAlpha = alpha * (n < g.shields ? blink : blink * 0.6 * Math.min(1, g.grace / GRACE * 1.5))
    drawShieldArc(ctx, r, n)
  }
  ctx.restore()
}

// Spacetime grid: barely visible when flat, brighter and pinched towards the
// ship as the gravity well deepens.
export function drawGrid(ctx: CanvasRenderingContext2D, g: Game): void {
  const { W, H, U } = g
  const c = curvature(g), step = 40 * U, seg = 20 * U, R2 = (130 * U) ** 2
  const k = 0.62 * Math.min(1.4, shipMass(g))
  const live = g.wells.filter(w => w.depth > 0.004)
  const warp = (x: number, y: number) => {
    let ox = 0, oy = 0
    for (const w of live) {
      const dx = w.x - x, dy = w.y - y, s = k * w.depth / (1 + (dx * dx + dy * dy) / R2)
      ox += dx * s; oy += dy * s
    }
    return [x + ox, y + oy]
  }
  ctx.beginPath()
  const x0 = (W / 2) % step - step
  for (let x = x0; x <= W + step; x += step) {
    for (let y = -seg; y <= H + seg * 2; y += seg) {
      const [px, py] = warp(x, y)
      if (y === -seg) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
  }
  for (let y = g.gridOff - step; y <= H + step; y += step) {
    for (let x = -seg; x <= W + seg * 2; x += seg) {
      const [px, py] = warp(x, y)
      if (x === -seg) ctx.moveTo(px, py); else ctx.lineTo(px, py)
    }
  }
  ctx.strokeStyle = `rgba(${Math.round(110 + 90 * c)},${Math.round(160 - 30 * c)},255,${0.07 + 0.38 * c})`
  ctx.lineWidth = 1 + c * 0.6
  ctx.stroke()
}
