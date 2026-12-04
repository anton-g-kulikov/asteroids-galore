import { afterEach, expect, test } from 'vitest'
import { outlined, setPlainZero, text, zeroNeedsSlash } from '../../src/render/text'

// A context that records what is drawn; every character is 10 px wide.
function recorder() {
  const lines: number[][] = [], drawn: string[] = []
  let path: number[] = []
  const ctx = {
    font: '', textAlign: 'left' as CanvasTextAlign, fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', shadowColor: '', shadowBlur: 0,
    fillText(s: string) { drawn.push(s) }, strokeText(s: string) { drawn.push(s) }, save() {}, restore() {}, translate() {}, scale() {}, beginPath() { path = [] },
    moveTo(x: number, y: number) { path.push(x, y) }, lineTo(x: number, y: number) { path.push(x, y) }, stroke() { lines.push(path) },
    measureText: (s: string) => ({ width: s.length * 10 }),
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, lines, drawn }
}

afterEach(() => setPlainZero(null))

test('ZERO-01 where the device font draws a plain zero, every 0 of filled text gets a slash inside its own glyph; elsewhere nothing is added', () => {
  setPlainZero(true)
  const r = recorder()
  text(r.ctx, 'm00n', 100, 50, 20, '#5ff5ff', 'center')               // drawn from x 80 to 120: the zeros at 90 and 100
  expect(r.lines).toHaveLength(2)
  for (const [k, l] of r.lines.entries()) {
    const gx = 90 + k * 10
    expect(l[0]).toBeGreaterThan(gx); expect(l[2]).toBeLessThan(gx + 10)  // inside the glyph
    expect(l[1]).toBeGreaterThan(l[3])                                     // bottom left to top right
  }
  setPlainZero(false)
  const none = recorder()
  text(none.ctx, 'm00n', 100, 50, 20, '#5ff5ff')
  expect(none.lines).toHaveLength(0)
})

test('ZERO-02 without a page to draw on, the font is left alone', () => {
  expect(zeroNeedsSlash()).toBe(false)
})

test('TITLE-02 the title draws its zeros itself on every device: the word with a gap, a plain O in the gap, and one slash line across it', () => {
  for (const plain of [true, false]) {
    setPlainZero(plain)
    const r = recorder()
    outlined(r.ctx, 'LIGHTB0AT', 0, 50, 40)   // drawn from x -45 to 45: the zero from 15 to 25
    expect(r.drawn.filter(s => s.includes('LIGHT'))).toEqual(['LIGHTB AT', 'LIGHTB AT', 'LIGHTB AT'])   // glow, black inside, crisp: no font zero
    expect(r.drawn.filter(s => s === 'O').length).toBeGreaterThan(0)
    expect(r.lines).toHaveLength(1)                                                       // one slash, not an outlined one
    const [x1, y1, x2, y2] = r.lines[0]
    expect(x1).toBeGreaterThan(15); expect(x2).toBeLessThan(25)                            // inside the zero's place
    expect(y1).toBeGreaterThan(y2)                                                         // bottom left to top right
  }
  const none = recorder()
  outlined(none.ctx, 'LIGHTBOAT', 0, 50, 40)
  expect(none.drawn).toEqual(['LIGHTBOAT', 'LIGHTBOAT', 'LIGHTBOAT'])   // a word without a zero is drawn as before
  expect(none.lines).toHaveLength(0)
})
