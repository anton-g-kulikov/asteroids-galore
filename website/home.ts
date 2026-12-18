// The home page's background: the game's menu sky, drawn exactly as the game draws it
// (src/game/game.ts, src/game/simulation.ts, src/render/render.ts, src/render/sprites.ts drawGrid).
// The game draws a fixed 400 × 720 field scaled to fit the window (`fit` in game.ts); this uses the
// same scale and the same field units, and only carries the field on past its edges to fill the
// page, with the game's number of stars per field. Without script, or with reduced motion, the page
// keeps its still grid from style.css.

const FIELD_W = 400, FIELD_H = 720   // src/game/tuning.ts
const STARS_PER_FIELD = 90           // createGame
const SCROLL = FIELD_H * 0.34 * 0.6  // the menu's scroll, field units a second (update: state 'menu')
const STEP = 40                      // drawGrid: 40 × U, with U = 1

const canvas = document.createElement('canvas')
canvas.className = 'sky'
canvas.setAttribute('aria-hidden', 'true')
document.body.prepend(canvas)
const ctx = canvas.getContext('2d')!
const still = matchMedia('(prefers-reduced-motion: reduce)')

type Star = { x: number; y: number; z: number }   // x, y in field units
const stars: Star[] = []
let W = FIELD_W, H = FIELD_H, gridOff = 0, last = 0

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)          // as main.ts
  const scale = Math.min(innerWidth / FIELD_W, innerHeight / FIELD_H)   // as fit()
  W = innerWidth / scale; H = innerHeight / scale                  // the window, in field units
  canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr)
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
  const want = Math.round(STARS_PER_FIELD * (W * H) / (FIELD_W * FIELD_H))
  for (const s of stars) { s.x = Math.min(s.x, W); s.y = Math.min(s.y, H) }
  while (stars.length < want) stars.push({ x: Math.random() * W, y: Math.random() * H, z: 0.2 + Math.random() * 0.8 })
  stars.length = want
  draw()
}

function draw() {
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, W, H)
  // drawGrid with no curvature: straight lines, the vertical ones centred on the field.
  ctx.beginPath()
  for (let x = (W / 2) % STEP - STEP; x <= W + STEP; x += STEP) { ctx.moveTo(x, 0); ctx.lineTo(x, H) }
  for (let y = gridOff - STEP; y <= H + STEP; y += STEP) { ctx.moveTo(0, y); ctx.lineTo(W, y) }
  ctx.strokeStyle = 'rgba(110,160,255,0.07)'
  ctx.lineWidth = 1
  ctx.stroke()
  // drawSky's stars, outside play: square, nearer ones larger and brighter.
  ctx.fillStyle = '#7fa8a2'
  for (const s of stars) {
    ctx.globalAlpha = 0.25 + s.z * 0.6
    const sz = 0.6 + s.z * 1.4
    ctx.fillRect(s.x, s.y, sz, sz)
  }
  ctx.globalAlpha = 1
}

function frame(t: number) {
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0
  last = t
  if (!still.matches) {
    for (const s of stars) {
      s.y += SCROLL * 0.35 * s.z * dt
      if (s.y > H) { s.y -= H; s.x = Math.random() * W }
    }
    gridOff = (gridOff + SCROLL * 0.5 * dt) % STEP
    draw()
  }
  requestAnimationFrame(frame)
}

addEventListener('resize', resize)
resize()
requestAnimationFrame(frame)
