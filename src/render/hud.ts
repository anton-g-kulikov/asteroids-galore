import { seedName } from '../game/random'
import { missedPercent, missionScore, pendingScore, scoreOf } from '../game/score'
import { isFleet, offer } from '../game/game'
import { LAST_LEVEL, levelTarget, shipRadius, shipSeats } from '../game/tuning'
import type { BoardRow, Game, LevelResult, RunEnd, SharedRun } from '../game/types'
import type { StartEntriesView, StoryFlightView } from '../story/view'
import { drawHull, drawPerson } from './sprites'
import { drawOrbit } from './story/orbit'
import type { OrbitView } from './story/orbit'
import { groupedXs } from './story/look'
import { drawStartEntries } from './story/start'
import { wrapLine } from './story/screen'
import { VOICE } from './story/look'
import { FONT, outlined, text } from './text'

/** Scores get long: 25680 reads better as 25,680. */
const fmt = (n: number): string => n.toLocaleString('en-US')

function drawTouchHints(ctx: CanvasRenderingContext2D, g: Game, alpha: number): void {
  const { W, H, U } = g
  ctx.save()
  ctx.globalAlpha = alpha
  const y = H * 0.8, s = 18 * U
  for (const dir of [-1, 1]) {
    const x = W / 2 + dir * W * 0.3
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2 * U
    ctx.beginPath(); ctx.arc(x, y, 34 * U, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(x + dir * s, y); ctx.lineTo(x - dir * s * 0.6, y - s); ctx.lineTo(x - dir * s * 0.6, y + s)
    ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

/**
 * What the story adds to the screens the HUD draws. `start`: the start screen's two entries, in
 * place of the prompt and the best score. `flight`: the story's own counters in flight. Left out,
 * every screen is arcade's.
 */
export interface StoryHud {
  start?: StartEntriesView | null
  flight?: StoryFlightView | null
  /** With a story flight: the orbit, drawn in place of arcade's straight bar. */
  orbit?: OrbitView | null
}

// The story's counters in flight. No score: top left the moon's name and under it the people still
// on that moon, as the small figures that wave from the rocks; top right the seats, as in arcade.
function drawStoryCounters(ctx: CanvasRenderingContext2D, g: Game, top: number, v: StoryFlightView): void {
  const { W, U } = g
  text(ctx, v.moon, 14, top - 8 * U, 14 * U, 'rgba(127,220,255,.95)', 'left', 700)
  const xs = groupedXs(Array(v.still).fill('still'), 10 * U, 4 * U)   // in threes, as under a moon's name
  for (let i = 0; i < v.still; i++) {
    ctx.save()
    ctx.translate(19 + xs[i], top + 14 * U)
    drawPerson(ctx, 2.7 * U, U * 0.6, i % 2 ? 0.3 : -0.3)
    ctx.restore()
  }
  if (v.escape?.call) drawFlightCall(ctx, g, v.escape.call, v.escape.sinceOpened)
  const full = v.aboard >= v.seats
  text(ctx, `ABOARD ${v.aboard}/${v.seats}`, W - 14, top - 8 * U, 13 * U, full ? '#5dffa0' : '#ffd166', 'right', 700)
  const step = 11 * U, pr = 3.6 * U, px = W - 14 - pr - (v.seats - 1) * step, py = top + 8 * U
  for (let i = 0; i < v.seats; i++) {
    ctx.beginPath(); ctx.arc(px + i * step, py, pr, 0, Math.PI * 2)
    if (i < v.aboard) { ctx.fillStyle = '#5dffa0'; ctx.fill() }
    else { ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.2 * U; ctx.stroke() }
  }
}

/** How long the miners' call at an escape window stands in flight, in seconds, with its fade in and out. */
export const CALL_SHOWN = 3.5
const CALL_IN = 0.3, CALL_OUT = 0.5
/** How dark the call's backing is: faint, so the climb lane shows through it. */
export const CALL_BACKING = 0.3

/**
 * The miners' call at m06n's escape window: the only words the game shows in flight. The sender in the miners' yellow and the
 * line in white, wrapped to 38, centred under the HUD, for CALL_SHOWN seconds from the window opening. Its backing is faint and its
 * letters are edged in black, so it reads over the field and the climb lane always shows through it (the Producer's playtest,
 * 2026-12-16: a dark box hid the lane as it came in).
 */
function drawFlightCall(ctx: CanvasRenderingContext2D, g: Game, call: { sender: string; lines: string[] }, since: number): void {
  const a = Math.max(0, Math.min(1, since / CALL_IN, (CALL_SHOWN - since) / CALL_OUT))
  if (a <= 0) return
  const { W, U } = g
  const rows = call.lines.flatMap(l => wrapLine(l, 38).map(r => r.trimEnd()))
  ctx.save()
  ctx.font = `600 ${Math.round(14 * U)}px ${FONT}`
  const w = Math.max(120 * U, ...rows.map(r => ctx.measureText(r).width)) + 28 * U, h = (30 + rows.length * 19) * U, y = 92 * U
  ctx.globalAlpha = a * CALL_BACKING; ctx.fillStyle = '#000000'
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, y, w, h, 10 * U); ctx.fill()
  ctx.globalAlpha = a
  const edged = (str: string, ty: number, size: number, colour: string, weight: number): void => {
    ctx.font = `${weight} ${Math.round(size)}px ${FONT}`; ctx.textAlign = 'center'
    ctx.lineJoin = 'round'; ctx.lineWidth = 4 * U; ctx.strokeStyle = '#000000'; ctx.strokeText(str, W / 2, ty)
    text(ctx, str, W / 2, ty, size, colour, 'center', weight)
  }
  edged(call.sender, y + 17 * U, 11 * U, VOICE.miner, 700)
  rows.forEach((r, i) => edged(r, y + (37 + i * 19) * U, 14 * U, 'rgba(255,255,255,.92)', 600))
  ctx.restore()
}

function drawPlayHud(ctx: CanvasRenderingContext2D, g: Game, top: number, flight?: StoryFlightView | null, orbit?: OrbitView | null): void {
  const { W, U } = g
  if (flight) { drawStoryCounters(ctx, g, top, flight); drawFoot(ctx, g, orbit, flight.escape); return }
  // Top left: the mission, and under it one number at a time. With crew on
  // board it is what they are worth, in green with a plus: banked at the next
  // wormhole, gone if the ship is lost first. With the seats empty it is the
  // score. Before anything is banked and with nobody aboard there is no number.
  text(ctx, `MISSION ${missionName(g.level)}/${missionName(LAST_LEVEL)}`, 14, top - 8 * U, 13 * U, 'rgba(127,220,255,.9)', 'left', 700)
  const score = scoreOf(g), pending = g.onboard ? pendingScore(g) : 0
  if (pending) text(ctx, `+${fmt(pending)}`, 14, top + 18 * U, 24 * U, 'rgba(93,255,160,.9)', 'left')
  else if (score) text(ctx, fmt(score), 14, top + 18 * U, 24 * U, '#ffffff', 'left')

  // Top right: the crew on board out of the seats, and one dot per seat under
  // it. Yellow means seats still free, green means crew: the count is yellow
  // until the ship is full and then green, like every seat. It swells for a
  // moment as it fills, so the change does not rest on colour alone.
  const cap = shipSeats(g.shipType)
  const full = g.onboard >= cap, pulse = full ? Math.max(0, 1 - g.fullFor / 0.5) : 0
  text(ctx, `CREW ${g.onboard}/${cap}`, W - 14, top - 8 * U, (13 + 5 * pulse) * U, full ? '#5dffa0' : '#ffd166', 'right', 700)
  const step = 11 * U, pr = 3.6 * U, px = W - 14 - pr - (cap - 1) * step, py = top + 8 * U
  for (let i = 0; i < cap; i++) {
    ctx.beginPath(); ctx.arc(px + i * step, py, pr, 0, Math.PI * 2)
    if (i < g.onboard) { ctx.fillStyle = '#5dffa0'; ctx.fill() }
    else { ctx.strokeStyle = 'rgba(255,209,102,.6)'; ctx.lineWidth = 1.2 * U; ctx.stroke() }
  }

  drawFoot(ctx, g)
}

// Along the foot of the field: how far the mission's target is. And for the first seconds, where to hold.
function drawFoot(ctx: CanvasRenderingContext2D, g: Game, orbit?: OrbitView | null, escape?: StoryFlightView['escape']): void {
  const { W, H, U } = g
  if (orbit) {
    drawOrbit(ctx, g, orbit, escape)
    if (g.time < 3.5) drawTouchHints(ctx, g, 0.35 * Math.min(1, 3.5 - g.time))
    return
  }
  const target = levelTarget(g.level), bw = W - 28, bh = 4 * U, bx = 14, by = H - 16 * U
  ctx.fillStyle = 'rgba(255,255,255,.18)'
  ctx.fillRect(bx, by, bw, bh)
  ctx.fillStyle = '#7fdcff'
  ctx.fillRect(bx, by, bw * Math.min(1, g.levelScore / target), bh)

  if (g.time < 3.5) drawTouchHints(ctx, g, 0.35 * Math.min(1, 3.5 - g.time))
}

function drawMenu(ctx: CanvasRenderingContext2D, g: Game, start?: StartEntriesView | null): void {
  const { W, H, U } = g
  const best = g.records.best
  // The title: the word outlined in the ship's line of light, black inside, with a digit zero for the O
  // (the owner's choices, 2026-11-21); everywhere else the name is spelt Lightboat
  outlined(ctx, 'LIGHTB0AT', W / 2, H * 0.3 + 26 * U, 58 * U)
  if (best && !start) text(ctx, `BEST ${fmt(best)}`, W / 2, H * 0.3 + 84 * U, 15 * U, '#ffd166', 'center', 700)
  drawTouchHints(ctx, g, 0.55)
  text(ctx, 'hold left', W / 2 - W * 0.3, H * 0.8 + 62 * U, 13 * U, 'rgba(255,255,255,.7)', 'center', 600)
  text(ctx, 'hold right', W / 2 + W * 0.3, H * 0.8 + 62 * U, 13 * U, 'rgba(255,255,255,.7)', 'center', 600)
  // which build this is and what the next run is dealt from, small, at the foot
  text(ctx, `v${__APP_VERSION__} · SEED ${seedName(g.seed)}`, W / 2, H - 14 * U, 10 * U, 'rgba(255,255,255,.4)', 'center', 600)
  // A shared run sits clear of the player's own best above it, and on short
  // screens pushes the prompt down rather than touching it.
  const sharedY = H * 0.3 + 124 * U
  if (g.shared) drawShared(ctx, g, g.shared, sharedY)
  // with story mode in, two entries stand where the prompt was, and the best score is gone (see above)
  if (start) { drawStartEntries(ctx, g, start); return }
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(g.stateTime * 4)
  text(ctx, 'TAP TO START', W / 2, g.shared ? Math.max(H * 0.58, sharedY + 86 * U) : H * 0.58, 20 * U, '#ffffff')
  ctx.globalAlpha = 1
}

// A blinking prompt, shown once the end screen has been up long enough to be read.
function drawPrompt(ctx: CanvasRenderingContext2D, g: Game, str: string, y: number): void {
  if (g.stateTime <= 0.7) return
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(g.stateTime * 4)
  text(ctx, str, g.W / 2, y, 20 * g.U, '#ffffff')
  ctx.globalAlpha = 1
}

// The run a share link points at: who flew it, what it scored, and the crew behind the score.
function drawShared(ctx: CanvasRenderingContext2D, g: Game, run: SharedRun, y: number): void {
  const { W, U } = g
  text(ctx, run.callsign, W / 2, y, 13 * U, '#ffd166', 'center', 700)
  text(ctx, fmt(run.score), W / 2, y + 30 * U, 28 * U, '#ffffff', 'center', 800)
  if (run.outcome === 'won') text(ctx, `MADE IT HOME · ${run.saved} SAVED`, W / 2, y + 48 * U, 12 * U, '#5dffa0', 'center', 700)
  else text(ctx, `${run.saved} SAVED · ${run.distance} pc`, W / 2, y + 48 * U, 12 * U, 'rgba(255,255,255,.65)', 'center', 600)
}

const LABEL = 'rgba(127,220,255,.85)'

// The score, under its label. Returns the y of the number's baseline.
function drawScore(ctx: CanvasRenderingContext2D, g: Game, y: number): number {
  const { W, U } = g
  text(ctx, 'SCORE', W / 2, y, 12 * U, LABEL, 'center', 700)
  text(ctx, fmt(scoreOf(g)), W / 2, y + 48 * U, 48 * U, '#ffffff', 'center', 800)
  return y + 48 * U
}

// The crew left behind, on a line of their own.
function drawMissed(ctx: CanvasRenderingContext2D, g: Game, missed: number, y: number): void {
  text(ctx, `${missed} MISSED`, g.W / 2, y, 13 * g.U, '#ff7b54', 'center', 700)
}

// The crew left behind and what they took off the mission's score: "4 (−20%)", or a dash for none.
const missedCut = (r: LevelResult): string => r.missed ? `${r.missed} (−${missedPercent(r.missed, r.ship)}%)` : '—'

const TABLE = [-150, -82, -18, 44, 122]   // column centres, in units from the middle
const ORANGE = '#ff7b54'

// One mission as a sum that reads left to right: distance, times the crew
// saved, less the share the missed crew cost, is its score. A mission that
// ended with the ship destroyed shows the crew who went down with it and no
// score: there is no sum to read.
function drawMissionRow(ctx: CanvasRenderingContext2D, g: Game, r: LevelResult, name: string, y: number, size: number, alpha: number): void {
  const { W, U } = g
  const cols = TABLE.map(dx => W / 2 + dx * U)
  const white = `rgba(255,255,255,${alpha})`, missedColor = r.missed ? `rgba(255,123,84,${Math.min(1, alpha + 0.2)})` : white
  const crashed = r.lost !== undefined
  text(ctx, name, cols[0], y, Math.min(size, 12 * U), white, 'center', 700)
  text(ctx, `${r.distance} pc`, cols[1], y, size, white, 'center', 600)
  if (r.lost) text(ctx, `−${r.lost}`, cols[2], y, size, 'rgba(255,154,60,.85)', 'center', 600)
  else text(ctx, `×${r.saved}`, cols[2], y, size, `rgba(93,255,160,${alpha})`, 'center', 600)
  text(ctx, crashed ? String(r.missed || '—') : missedCut(r), cols[3], y, size, missedColor, 'center', 600)
  text(ctx, crashed ? '—' : fmt(missionScore(r)), cols[4], y, size, white, 'center', 600)
}

function drawTableHead(ctx: CanvasRenderingContext2D, g: Game, first: string, y: number): void {
  ;[first, 'DISTANCE', 'SAVED', 'MISSED', 'SCORE'].forEach((h, i) => {
    if (h) text(ctx, h, g.W / 2 + TABLE[i] * g.U, y, 11 * g.U, LABEL, 'center', 700)
  })
}

// Between levels: the same table as the end screens, with a row per mission
// flown so far, the one just finished brightest, and under them the run's
// score so far: the missions added up.
function drawBetween(ctx: CanvasRenderingContext2D, g: Game): void {
  const { W, H, U } = g
  const top = H * 0.17, head = top + 48 * U, line = 24 * U, n = g.results.length
  text(ctx, `MISSION ${missionName(g.level)} COMPLETE`, W / 2, top, 30 * U, '#7fdcff', 'center', 800)
  drawTableHead(ctx, g, 'MISSION', head)
  g.results.forEach((r, i) => drawMissionRow(ctx, g, r, missionName(r.level), head + (i + 1) * line, 15 * U, i === n - 1 ? 0.95 : 0.6))
  const total = head + (n + 1) * line + 14 * U
  text(ctx, 'TOTAL', W / 2 + TABLE[0] * U, total, 12 * U, '#ffffff', 'center', 800)
  text(ctx, fmt(scoreOf(g)), W / 2 + TABLE[4] * U, total, 21 * U, '#ffffff', 'center', 800)
  // Ships on offer: the choice is the answer, so there is no prompt beside it.
  const cards = shipCards(g)
  if (cards.length) drawShipCards(ctx, g, cards)
  else drawPrompt(ctx, g, 'TAP TO CONTINUE', total + 62 * U)
}

export interface ShipCard { ship: number; x: number; y: number; w: number; h: number }

/**
 * Where the ships on offer between missions stand, in play-field units: side
 * by side under the table, smallest on the left, each in its own share of the
 * width. Empty when there is nothing to choose. A tap anywhere in a card's
 * share of the width chooses it (see `tryStart`); the cards only show where.
 */
export function shipCards(g: Game): ShipCard[] {
  const ships = offer(g)
  if (ships.length < 2) return []
  const { W, H, U } = g
  const share = W / ships.length, w = Math.min(share - 10 * U, 150 * U), h = 112 * U
  const y = H * 0.17 + 48 * U + (g.results.length + 1) * 24 * U + 14 * U + 26 * U   // under the total
  return ships.map((ship, i) => ({ ship, x: share * (i + 0.5) - w / 2, y, w, h }))
}

/** The one scale the ships on offer are drawn at: the biggest of them fits its frame, across and nose to tail. */
export function shipCardScale(g: Game, cards: ShipCard[]): number {
  const big = shipRadius(cards[cards.length - 1].ship) * g.U
  return Math.min(1.6, (cards[0].w - 12 * g.U) / (2.3 * big), (cards[0].h - 24 * g.U) / (2.3 * big))
}

// The ships on offer, drawn as what they are: a bigger hull with more seats.
// No caption. They share one scale and stand on one line, so the eye compares
// them. In the fleet the ship in use is marked; elsewhere both frames are
// alike. The frames breathe once a tap counts.
function drawShipCards(ctx: CanvasRenderingContext2D, g: Game, cards: ShipCard[]): void {
  const { U } = g
  const scale = shipCardScale(g, cards)
  const live = g.stateTime > 0.7, breathe = live ? 0.6 + 0.4 * Math.sin(g.stateTime * 4) : 0.3
  for (const c of cards) {
    const marked = isFleet(g) && c.ship === g.pick
    ctx.globalAlpha = marked ? 1 : breathe
    ctx.strokeStyle = marked ? '#ffffff' : 'rgba(255,255,255,.6)'
    ctx.lineWidth = (marked ? 2.4 : 1.5) * U
    ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, 12 * U); ctx.stroke()
    ctx.globalAlpha = 1
    const r = shipRadius(c.ship) * U * scale
    ctx.save()
    ctx.translate(c.x + c.w / 2, c.y + c.h - 14 * U - r * 0.95)   // every ship stands on the same line
    drawHull(ctx, r, c.ship, 0, false)
    ctx.restore()
  }
}

// Both end screens: a table with a row per mission played, each a sum of its
// own, then the score they add up to, the best, the crew who were not saved,
// the prompt and the leaderboard. After a crash the unfinished mission has a
// row too, with the crew who went down with the ship.
function drawEnd(ctx: CanvasRenderingContext2D, g: Game): void {
  const { W, H, U } = g
  const won = g.state === 'won', gold = '#ffd166'
  const top = H * 0.17, head = top + 48 * U, line = 24 * U
  text(ctx, won ? 'MADE IT HOME' : 'GAME OVER', W / 2, top, 30 * U, won ? '#5dffa0' : ORANGE, 'center', 800)
  drawTableHead(ctx, g, 'MISSION', head)
  g.results.forEach((r, i) => drawMissionRow(ctx, g, r, missionName(r.level), head + (i + 1) * line, 15 * U, 0.6))

  let y = drawScore(ctx, g, head + (g.results.length + 1) * line + 22 * U)
  // the best sits right under the score it is compared with
  if (g.newBest) { y += 24 * U; text(ctx, 'NEW BEST!', W / 2, y, 14 * U, gold) }
  else if (g.records.best) { y += 24 * U; text(ctx, `BEST ${fmt(g.records.best)}`, W / 2, y, 14 * U, gold) }   // no best yet: say nothing

  // A section of its own for the crew who were not saved.
  y += 38 * U
  text(ctx, 'NOT SAVED', W / 2, y, 12 * U, LABEL, 'center', 700)
  if (g.lost) { y += 23 * U; text(ctx, `${g.lost} WENT DOWN WITH THE SHIP`, W / 2, y, 14 * U, '#ff9a3c', 'center', 800) }
  y += 22 * U; drawMissed(ctx, g, g.missed, y)
  drawPrompt(ctx, g, won ? 'TAP TO PLAY AGAIN' : 'TAP TO RETRY', y + 44 * U)
  drawBoardButton(ctx, g)
  drawShareButton(ctx, g)
}

/** Where the share button is, in play-field pixels. Used to draw it and to tell a tap on it from a tap to restart. */
export function shareButtonRect(g: Game): { x: number; y: number; w: number; h: number } {
  const { W, U } = g
  const w = 92 * U, h = Math.max(40, 40 * U)
  return { x: W - 14 - w, y: 44 * U + 8 - h / 2, w, h }
}

// Shown on an end screen once the run has a link to share.
function drawShareButton(ctx: CanvasRenderingContext2D, g: Game): void {
  if (!g.shareReady) return
  const { U } = g
  const r = shareButtonRect(g)
  const copied = g.shareNote > 0
  ctx.strokeStyle = copied ? '#5dffa0' : 'rgba(255,255,255,.55)'
  ctx.lineWidth = 1.5 * U
  ctx.beginPath(); ctx.roundRect(r.x, r.y + 3 * U, r.w, r.h - 6 * U, (r.h - 6 * U) / 2); ctx.stroke()
  text(ctx, copied ? 'COPIED' : 'SHARE', r.x + r.w / 2, r.y + r.h / 2 + 4.5 * U, 13 * U, copied ? '#5dffa0' : '#ffffff', 'center', 700)
}

/** True when an end screen is up and there is a leaderboard to open from it. */
export const hasBoard = (g: Game): boolean => (g.state === 'over' || g.state === 'won') && !!g.board?.length

/** Where the leaderboard link is: top left, mirroring the share button. In play-field pixels. */
export function boardButtonRect(g: Game): { x: number; y: number; w: number; h: number } {
  const { U } = g
  const w = 122 * U, h = Math.max(40, 40 * U)
  return { x: 14, y: 44 * U + 8 - h / 2, w, h }
}

// The link to the leaderboard, on an end screen once the board has loaded.
function drawBoardButton(ctx: CanvasRenderingContext2D, g: Game): void {
  if (!hasBoard(g)) return
  const { U } = g
  const r = boardButtonRect(g)
  ctx.strokeStyle = 'rgba(255,255,255,.55)'
  ctx.lineWidth = 1.5 * U
  ctx.beginPath(); ctx.roundRect(r.x, r.y + 3 * U, r.w, r.h - 6 * U, (r.h - 6 * U) / 2); ctx.stroke()
  text(ctx, 'LEADERBOARD', r.x + r.w / 2, r.y + r.h / 2 + 4.5 * U, 13 * U, '#ffffff', 'center', 700)
}

/**
 * How a run ended, as the board says it: the mission it reached, and
 * for a run that reached the last one, whether it got home and how deep into
 * that mission it went.
 */
/**
 * The name a player sees for mission `level`: 00 to 06, to match the moons m00n to m06n (the owner's
 * word, 2026-11-22). Underneath, levels are still counted 1 to 7.
 */
export const missionName = (level: number): string => String(level - 1).padStart(2, '0')

export function endNote(end: RunEnd): string {
  const won = end.outcome === 'won'
  const finished = `REACHED ${missionName(end.level)}`   // the mission the run got to (the owner's choice)
  if (end.level < LAST_LEVEL) return finished
  // a run that reached the last mission also says which ship it chose for it
  const ship = end.ship ? ` · ${shipSeats(end.ship)} SEATS` : ''
  return `${finished} · ${won ? 'HOME' : 'LOST'} · ${fmt(end.finalDistance)} pc${ship}`
}

// The leaderboard screen, opened from the link on an end screen: a title, then
// rank, callsign and best score per row, and under the callsign how that run
// ended. The player's own row is gold.
function drawBoard(ctx: CanvasRenderingContext2D, g: Game, rows: BoardRow[]): void {
  const { W, H, U } = g
  const half = 150 * U, line = 38 * U, y = H * 0.14
  ctx.fillStyle = 'rgba(0,0,0,.8)'
  ctx.fillRect(0, 0, W, H)
  text(ctx, 'TOP SCORES', W / 2, y, 30 * U, '#7fdcff', 'center', 800)
  rows.forEach((row, i) => {
    const ry = y + 56 * U + i * line
    const color = row.me ? '#ffd166' : 'rgba(255,255,255,.78)'
    const weight = row.me ? 800 : 600
    text(ctx, String(row.rank), W / 2 - half, ry, 15 * U, row.me ? color : 'rgba(255,255,255,.45)', 'left', weight)
    text(ctx, row.callsign, W / 2 - half + 34 * U, ry, 15 * U, color, 'left', weight)
    text(ctx, fmt(row.value), W / 2 + half, ry, 15 * U, color, 'right', weight)
    if (row.end) text(ctx, endNote(row.end), W / 2 - half + 34 * U, ry + 14 * U, 10 * U, row.end.outcome === 'won' ? 'rgba(93,255,160,.8)' : 'rgba(255,255,255,.45)', 'left', 600)
  })
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(g.stateTime * 4)
  text(ctx, 'TAP TO GO BACK', W / 2, y + 56 * U + rows.length * line + 26 * U, 20 * U, '#ffffff')
  ctx.globalAlpha = 1
}

/** Everything drawn over the playfield: the in-run HUD, the menu, the results between levels, or an end screen. */
export function drawHud(ctx: CanvasRenderingContext2D, g: Game, story: StoryHud = {}): void {
  const { W, H, U } = g
  if (g.state === 'play' || g.state === 'launch') {
    drawPlayHud(ctx, g, 44 * U + 8, story.flight, story.orbit)
  } else if (g.state === 'menu') {
    drawMenu(ctx, g, story.start)
  } else if (g.state === 'between') {
    drawBetween(ctx, g)
  } else {
    if (g.state === 'over') {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.55, g.stateTime * 1.2)})`
      ctx.fillRect(0, 0, W, H)
    }
    if (g.boardOpen && g.board?.length) drawBoard(ctx, g, g.board)
    else drawEnd(ctx, g)
  }
}
