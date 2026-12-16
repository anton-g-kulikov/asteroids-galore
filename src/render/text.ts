export const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Roboto Mono", monospace'

let glowOn = true

/** Switches all glow off or on: off on a device that cannot keep its frames with it (src/fps/glowWatch.ts). */
export function setGlow(on: boolean): void { glowOn = on }
export const glowIsOn = (): boolean => glowOn

/** Makes what is drawn next glow in its own colour. `glow(ctx)` turns it off. */
export function glow(ctx: CanvasRenderingContext2D, color = '', blur = 0): void {
  ctx.shadowColor = color || 'transparent'
  ctx.shadowBlur = glowOn ? blur : 0
}

let plainZero: boolean | null = null

/** For checks: decide whether zeros need the game's slash, or `null` to look again. */
export function setPlainZero(v: boolean | null): void { plainZero = v }

/**
 * Whether this device's monospace draws its zero with nothing in the middle. Apple's and Windows' fonts
 * slash or dot it; Android's does not, so the game slashes it there itself (m00n, LIGHTB0AT). Checked
 * once, by drawing a zero and looking for ink at its centre. Without a page (the checks) it is false.
 */
export function zeroNeedsSlash(): boolean {
  if (plainZero !== null) return plainZero
  plainZero = false
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const x = c.getContext('2d', { willReadFrequently: true })
    if (!x) return plainZero
    x.font = `700 48px ${FONT}`
    x.textAlign = 'center'
    x.textBaseline = 'alphabetic'
    x.fillStyle = '#ffffff'
    x.fillText('0', 32, 50)
    const m = x.measureText('0'), top = 50 - (m.actualBoundingBoxAscent || 34), mid = Math.round((top + 50) / 2)
    const px = x.getImageData(28, mid - 4, 8, 8).data
    let ink = 0
    for (let i = 3; i < px.length; i += 4) ink = Math.max(ink, px[i])
    plainZero = ink < 40
  } catch { /* no canvas: leave the font alone */ }
  return plainZero
}

/** Draws a slash through every 0 in `str`, as just drawn with the context's font and alignment at (x, y). */
function slashZeros(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string, width: number): void {
  if (!str.includes('0') || !zeroNeedsSlash()) return
  const w = ctx.measureText(str).width, a = ctx.textAlign
  const left = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x
  const gw = ctx.measureText('0').width, h = size * 0.7
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  for (let i = str.indexOf('0'); i >= 0; i = str.indexOf('0', i + 1)) {
    const gx = left + ctx.measureText(str.slice(0, i)).width
    ctx.beginPath()
    ctx.moveTo(gx + gw * 0.28, y - h * 0.12)
    ctx.lineTo(gx + gw * 0.72, y - h * 0.88)
    ctx.stroke()
  }
  ctx.restore()
}

export function text(
  ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color: string,
  align: CanvasTextAlign = 'center', weight = 700,
): void {
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`
  ctx.textAlign = align
  ctx.fillStyle = color
  glow(ctx, color, size * 0.45)
  ctx.fillText(str, x, y)
  slashZeros(ctx, str, x, y, size, color, Math.max(1, size * 0.09 * weight / 700))
  glow(ctx)
}

/**
 * A word drawn the way the ship is: black inside, an outline of light with a
 * glow. Used for the title. Always centred on `x`.
 * Its zeros are drawn by the game, the same on every device: a plain ring, the font's letter O narrowed
 * to the zero's width, with one line of light across it. A font's own slashed zero, outlined, turns its
 * slash into a hollow capsule that reads as a shape of its own (the owner's LIGHTB0AT, 2026-12-04).
 */
export function outlined(
  ctx: CanvasRenderingContext2D, str: string, x: number, y: number, size: number, color = '#5ff5ff', weight = 800,
): void {
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  const lw = Math.max(1.5, size * 0.038)
  ctx.lineWidth = lw
  ctx.strokeStyle = color
  const word = str.replace(/0/g, ' ')
  // measured only with a zero to draw; a context that measures nothing (the checks' fakes) gives 0s
  const measure = (s: string): Partial<TextMetrics> => (ctx.measureText(s) as TextMetrics | undefined) ?? {}
  const wide = (s: string): number => measure(s).width ?? 0
  const zeros: number[] = []
  const left = str.includes('0') ? x - wide(str) / 2 : 0, advance = str.includes('0') ? wide('0') : 0
  for (let i = str.indexOf('0'); i >= 0; i = str.indexOf('0', i + 1)) zeros.push(left + wide(str.slice(0, i)) + advance / 2)
  const ink = (s: string): number => { const m = measure(s); return (m.actualBoundingBoxLeft ?? 0) + (m.actualBoundingBoxRight ?? 0) }
  const narrow = zeros.length && ink('O') > 0 ? Math.min(1, ink('0') / ink('O')) : 1
  const ring = (cx: number, paint: (s: string) => void): void => {
    ctx.save(); ctx.translate(cx, y); ctx.scale(narrow, 1); ctx.lineWidth = lw / narrow
    paint('O'); ctx.restore()
  }
  glow(ctx, color, size * 0.25)
  ctx.strokeText(word, x, y)       // the glow, from the outline
  for (const cx of zeros) ring(cx, s => ctx.strokeText(s, 0, 0))
  glow(ctx)
  ctx.fillStyle = '#000000'
  ctx.fillText(word, x, y)         // black inside, so the grid does not show through
  ctx.strokeText(word, x, y)       // the line again, crisp over the fill
  for (const cx of zeros) ring(cx, s => { ctx.fillText(s, 0, 0); ctx.strokeText(s, 0, 0) })
  if (!zeros.length) return
  // the slash: one line from low left to high right, ending on the ring's line so it reads as the zero's own
  const top = measure('O').actualBoundingBoxAscent || size * 0.7
  const a = Math.max(lw, (ink('0') || advance * 0.8) / 2 - lw / 2), b = top / 2 - lw / 2, k = 1 / Math.hypot(0.42 / a, 1 / b)
  ctx.save()
  ctx.lineCap = 'round'
  glow(ctx, color, size * 0.12)
  for (const cx of zeros) {
    ctx.beginPath(); ctx.moveTo(cx - k * 0.42, y - top / 2 + k); ctx.lineTo(cx + k * 0.42, y - top / 2 - k); ctx.stroke()
  }
  glow(ctx)
  ctx.restore()
}
