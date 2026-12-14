// The home page's background: the game's menu sky. The grid drifts down and the stars drift slower or
// faster by their depth, at the game's own menu speed (src/game/simulation.ts, src/render/render.ts).
// Without script, or with reduced motion, the page keeps its still grid from style.css.

const SCROLL = 0.34 * 0.6        // the menu's scroll: field heights a second
const GRID_RATE = 0.5            // the grid moves at half the scroll
const STAR_RATE = 0.35           // a star at depth z moves at 0.35 × z of the scroll
const STEP = 40                  // grid spacing, as in style.css and the game
const AREA_PER_STAR = (400 * 720) / 90   // the game puts 90 stars on its 400 × 720 field

const canvas = document.createElement('canvas')
canvas.className = 'sky'
canvas.setAttribute('aria-hidden', 'true')
document.body.prepend(canvas)
const ctx = canvas.getContext('2d')!
const still = matchMedia('(prefers-reduced-motion: reduce)')

type Star = { x: number; y: number; z: number }
const stars: Star[] = []
let W = 0, H = 0, U = 1, gridOff = 0, last = 0

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1)
  W = innerWidth; H = innerHeight
  U = Math.max(1.5, H / 540)   // the game draws its 720-high field scaled up to the screen; this is about its size there
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const want = Math.min(400, Math.round((W * H) / AREA_PER_STAR))
  while (stars.length < want) stars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 })
  stars.length = want
  draw()
}

function draw() {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, W, H)
  // The grid: still across, drifting down.
  ctx.beginPath()
  for (let x = (W / 2) % STEP - STEP; x <= W + STEP; x += STEP) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H) }
  for (let y = gridOff - STEP; y <= H + STEP; y += STEP) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5) }
  ctx.strokeStyle = 'rgba(110, 160, 255, 0.07)'
  ctx.lineWidth = 1
  ctx.stroke()
  // The stars: nearer ones brighter and larger.
  ctx.fillStyle = '#7fa8a2'
  for (const s of stars) {
    ctx.globalAlpha = 0.25 + s.z * 0.6
    const sz = (0.6 + s.z * 1.4) * U
    ctx.fillRect(Math.round(s.x * W), Math.round(s.y * H), sz, sz)
  }
  ctx.globalAlpha = 1
}

function frame(t: number) {
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0
  last = t
  if (!still.matches) {
    gridOff = (gridOff + H * SCROLL * GRID_RATE * dt) % STEP
    for (const s of stars) {
      s.y += SCROLL * STAR_RATE * s.z * dt
      if (s.y > 1) { s.y -= 1; s.x = Math.random() }
    }
    draw()
  }
  requestAnimationFrame(frame)
}

addEventListener('resize', resize)
resize()
requestAnimationFrame(frame)
