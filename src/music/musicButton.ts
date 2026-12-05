import { iconStyle, muteButtonRect, showsMute } from '../audio/muteButton'
import type { Game } from '../game/types'

// The music switch: a note just left of the sound-effects speaker, on the
// same screens (the start screen, between missions, the end screens, every story screen that is not a flight). It is its own control: either can be off while the other plays.
// `N` on a keyboard toggles it anywhere.

export function musicButtonRect(g: Game, story = false): { x: number; y: number; w: number; h: number } {
  const m = muteButtonRect(g, story)
  return { x: m.x - m.w - 8, y: m.y, w: m.w, h: m.h }
}

export const showsMusicButton = (g: Game, audio: boolean, story = false): boolean => showsMute(g, audio, story)

/** True when a tap at (x, y), in play-field units, lands on the note: such a tap only toggles the music. */
export function onMusicButton(g: Game, x: number, y: number, audio: boolean, story = false): boolean {
  if (!showsMusicButton(g, audio, story)) return false
  const r = musicButtonRect(g, story)
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
}

/** An eighth note, lit when the music is on; crossed out when it is off. */
export function drawMusicButton(ctx: CanvasRenderingContext2D, g: Game, on: boolean, story = false): void {
  const { U } = g
  const r = musicButtonRect(g, story), cx = r.x + r.w / 2, cy = r.y + r.h / 2, s = 7 * U
  ctx.save()
  iconStyle(ctx, on)
  ctx.lineWidth = 1.6 * U
  ctx.lineCap = 'round'
  const hx = cx - s * 0.35, hy = cy + s * 0.7
  ctx.beginPath(); ctx.ellipse(hx, hy, s * 0.5, s * 0.36, -0.4, 0, Math.PI * 2); ctx.fill()   // the head
  ctx.beginPath(); ctx.moveTo(hx + s * 0.46, hy - s * 0.1); ctx.lineTo(hx + s * 0.46, cy - s * 1.1)   // the stem
  ctx.lineTo(hx + s * 1.2, cy - s * 0.55); ctx.stroke()                                               // the flag
  if (!on) {
    ctx.beginPath(); ctx.moveTo(cx - s * 1.1, cy + s * 1.1); ctx.lineTo(cx + s * 1.1, cy - s * 1.1); ctx.stroke()
  }
  ctx.restore()
}
