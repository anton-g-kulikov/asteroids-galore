import type { Game } from '../../game/types'
import type { StartEntriesView } from '../../story/view'
import { glow, text } from '../text'
import { BLUE, GREEN, inRect, type Rect } from './look'

/**
 * Where the start screen's two entries stand: STORY on the left, ARCADE on the right (swapped by the
 * owner, 2026-12-05), where the prompt was. With a shared run on the screen they move down with it, as
 * the prompt does. The small line under each is not part of what can be tapped.
 */
export function startEntryRects(g: Game): { story: Rect; arcade: Rect } {
  const { W, H, U } = g
  const cy = g.shared ? Math.max(H * 0.58, H * 0.3 + (124 + 86) * U) : H * 0.58
  const w = 156 * U, h = 52 * U
  return { story: { x: W / 2 - 90 * U - w / 2, y: cy - h / 2, w, h }, arcade: { x: W / 2 + 90 * U - w / 2, y: cy - h / 2, w, h } }
}

/** The entry a tap at (x, y) lands on. A tap that misses both is nothing. */
export function startEntryAt(g: Game, x: number, y: number): 'arcade' | 'story' | null {
  const r = startEntryRects(g)
  return inRect(r.arcade, x, y) ? 'arcade' : inRect(r.story, x, y) ? 'story' : null
}

/** The small line under each entry: what the mode is for (the owner's, 2026-12-05, in the Producer's words). */
export const ENTRY_LINES = { story: 'EXPLORE ALL OUTCOMES', arcade: 'SET A HIGH SCORE' }

function drawEntry(ctx: CanvasRenderingContext2D, g: Game, r: Rect, label: string, line: string, color: string): void {
  const { U } = g
  ctx.save()
  ctx.strokeStyle = color; ctx.lineWidth = 2 * U; glow(ctx, color, 10 * U)
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, r.h / 2); ctx.stroke()
  ctx.restore()
  text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 6 * U, (label.length > 8 ? 14 : 17) * U, color, 'center', 800)
  ctx.globalAlpha = 0.7
  text(ctx, line, r.x + r.w / 2, r.y + r.h + 20 * U, 11 * U, color, 'center', 700)
  ctx.globalAlpha = 1
}

/** The two ways in: story in the green of a person aboard, arcade in the HUD's blue, each with its line under it. */
export function drawStartEntries(ctx: CanvasRenderingContext2D, g: Game, v: StartEntriesView): void {
  const r = startEntryRects(g)
  drawEntry(ctx, g, r.story, v.storyLabel, ENTRY_LINES.story, GREEN)
  drawEntry(ctx, g, r.arcade, 'ARCADE', ENTRY_LINES.arcade, BLUE)
}
