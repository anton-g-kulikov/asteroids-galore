import type { SoundEvent } from '../src/game/events'
import type { EffectsOut } from '../src/audio/player'
import { scoredFor, scoredPulse, type FxPlan } from '../src/audio/scored'
import { callPlan, chosenPlan, keyPlan, lampPlan } from '../src/audio/storyScored'
import { SLOW_TIME } from '../src/game/tuning'
import { CHORDS, LAYERS, MUSIC, slowDepth, type LayerId, type Mode } from '../src/music/score'
import { loadSound, type Engine } from './sound'

// The Listen page: the game's own music engine (src/music/engine.ts) and sound effects (src/music/effects.ts),
// driven by hand in place of the game. What each button does follows src/music/conductor.ts and src/audio/player.ts,
// which drive the same engine and effects from a run.

type State = 'stopped' | 'loading' | 'flying' | 'results' | 'over'

const TOP_SPEED = 4.5
const RISE = 0.02             // speed gained a second while it rises by itself: the piano comes in after a minute
const SEATS = 8               // pick-ups climb a seat a press; the eighth fills the boat, and the next starts again
const NAMES: Record<LayerId, string> = { pad: 'PAD', bass: 'BASS', drums: 'DRUMS', arp: 'ARPEGGIO', lead: 'PIANO' }
const SAYS: Record<State, string> = {
  stopped: 'Press play.',
  loading: 'Loading the sound…',
  flying: 'Flying. The faster the boat, the more parts come in. Tap a part to take it out or bring it back.',
  results: 'Through the wormhole, between missions: the pad alone.',
  over: 'The boat is lost: the loop fades and the slow bass of the end screen plays.',
}
const MODE: Record<State, Mode> = { stopped: 'silent', loading: 'silent', flying: 'flying', results: 'results', over: 'over' }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const play = $<HTMLButtonElement>('play'), slider = $<HTMLInputElement>('speed'), auto = $<HTMLButtonElement>('auto')
const slow = $<HTMLButtonElement>('slow'), wormhole = $<HTMLButtonElement>('wormhole'), crash = $<HTMLButtonElement>('crash')
const homeTrip = $<HTMLButtonElement>('homeTrip'), again = $<HTMLButtonElement>('again')

let engine: Engine | null = null
let fx: EffectsOut | null = null
let state: State = 'stopped'
let speed = 1, rising = true, slowmo = 0, said = '', seat = 0
const muted = Object.fromEntries(LAYERS.map(l => [l.id, false])) as Record<LayerId, boolean>

const load = (): Promise<Engine> => loadSound().then(s => { engine = s.engine; fx = s.fx; return s.engine })

/** Starts the loop from its first bar at the starting speed, as a new run does. */
function fly(e: Engine) {
  speed = 1; rising = true; slowmo = 0
  state = 'flying'
  e.set('flying', speed, 0, 1)
  e.start()
}

const failed = (error: unknown) => {
  console.warn('Sound unavailable', error)
  if (state === 'loading') state = 'stopped'
  said = 'The sound did not load. Check the connection and reload the page.'
}

play.addEventListener('click', () => {
  if (state === 'loading') return
  if (state !== 'stopped') { engine?.stop(0.6); state = 'stopped'; return }
  state = 'loading'
  load().then(fly, failed)
})

slider.addEventListener('input', () => { speed = Number(slider.value); rising = false })
auto.addEventListener('click', () => { rising = !rising })

// What happens in a run: the music's change and the sound the game makes with it.
const chordNow = () => (engine && state !== 'stopped' ? engine.chord() : 0)
const semisNow = () => (state === 'flying' ? Math.round(MUSIC.slow.semis * slowDepth(slowmo)) : 0)
const sound = (e: SoundEvent) => fx?.play(scoredFor(e, chordNow(), semisNow()))

slow.addEventListener('click', () => { slowmo = SLOW_TIME; engine?.slowMotion() })
wormhole.addEventListener('click', () => { sound({ kind: 'enter' }); engine?.dropLayers(MUSIC.drop); state = 'results' })
crash.addEventListener('click', () => { sound({ kind: 'destroyed' }); engine?.gameOver(); state = 'over' })
homeTrip.addEventListener('click', () => { sound({ kind: 'home' }); engine?.stop(MUSIC.stopHome); state = 'stopped'; said = 'Home: the music fades out.' })
again.addEventListener('click', () => {
  if (!engine) return
  if (state === 'over') fly(engine)                  // a new run cuts the end screen's bass and starts the loop again
  else { speed = 1; rising = true; state = 'flying' }   // the next mission: the loop plays on and builds again
})

// The parts: each can be taken out by hand once it has come in, and brought back.
const layerButtons = LAYERS.map(({ id }) => {
  const li = document.createElement('li')
  const b = document.createElement('button')
  b.type = 'button'
  b.innerHTML = `<i></i><b>${NAMES[id]}</b><span></span>`
  b.addEventListener('click', () => { muted[id] = !muted[id]; engine?.mute(id, muted[id]) })
  li.append(b)
  $('layers').append(li)
  return { id, b, note: b.querySelector('span')! }
})

// The samples: the game's sound effects, played on the chord the music is on, as the game plays them.
const flight: [string, () => FxPlan | null][] = [
  ['PICK UP', () => {
    seat = seat % SEATS + 1
    if (seat === SEATS) setTimeout(() => sound({ kind: 'full' }), 0)
    return scoredFor({ kind: 'save', seat, seats: SEATS }, chordNow(), semisNow())
  }],
  ['BOAT FULL', () => scoredFor({ kind: 'full' }, chordNow(), semisNow())],
  ['LEFT BEHIND', () => scoredFor({ kind: 'missed', count: 1 }, chordNow(), semisNow())],
  ['HIT', () => scoredFor({ kind: 'hit', size: 20, shieldsLeft: 2 }, chordNow(), semisNow())],
  ['BIG HIT', () => scoredFor({ kind: 'hit', size: 50, shieldsLeft: 2 }, chordNow(), semisNow())],
  ['LAST SHIELD', () => scoredFor({ kind: 'hit', size: 30, shieldsLeft: 0 }, chordNow(), semisNow())],
  ['SHIELD', () => scoredFor({ kind: 'shield' }, chordNow(), semisNow())],
  ['PULSE', () => scoredPulse(1, chordNow(), semisNow())],
  ['WORMHOLE', () => scoredFor({ kind: 'enter' }, chordNow(), semisNow())],
  ['CRASH', () => scoredFor({ kind: 'destroyed' }, chordNow(), semisNow())],
  ['HOME', () => scoredFor({ kind: 'home' }, chordNow(), semisNow())],
  ['PICK A BOAT', () => scoredFor({ kind: 'choice', ship: 2 }, chordNow(), semisNow())],
]
const story: [string, () => FxPlan | null][] = [
  ['LANTERN', () => callPlan('lantern', chordNow())],
  ['PILOT', () => callPlan('pilot', chordNow())],
  ['MINER', () => callPlan('miner', chordNow())],
  ['FAR MINER', () => callPlan('miner', chordNow(), true)],
  ['TYPING', () => {                                 // the Lantern typing a line, at 24 strokes a second
    for (let i = 1; i < 18; i++) setTimeout(() => fx?.play(keyPlan('lantern', false)), i * 1000 / 24)
    return keyPlan('lantern', false)
  }],
  ['CHOICE', () => chosenPlan(false, chordNow())],
  ['BIG CHOICE', () => chosenPlan(true, chordNow())],
  ['LAMP', () => lampPlan(chordNow())],
]
for (const [group, items, isStory] of [['flightSamples', flight, false], ['storySamples', story, true]] as const) {
  for (const [label, plan] of items) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'pad'
    b.textContent = label
    b.addEventListener('click', () => {
      load().then(() => {
        if (isStory) fx?.prepareStory?.()
        const p = plan()
        if (p) fx?.play(p)
      }, failed)
    })
    $(group).append(b)
  }
}

const chordItems = CHORDS.map(c => {
  const li = document.createElement('li')
  li.textContent = c.name
  $('chords').append(li)
  return li
})

let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.25, (now - last) / 1000)   // a long gap (the page out of sight) is not a jump in speed
  last = now
  if (state === 'flying' && rising) speed = Math.min(TOP_SPEED, speed + RISE * dt)
  slowmo = Math.max(0, slowmo - dt)
  engine?.set(MODE[state], speed, state === 'flying' ? slowDepth(slowmo) : 0, 1)
  show()
  requestAnimationFrame(frame)
}

function show() {
  const on = state !== 'stopped' && state !== 'loading'
  play.textContent = state === 'loading' ? 'LOADING…' : on ? 'STOP' : 'PLAY'
  if (document.activeElement !== slider) slider.value = String(speed)
  $('speedValue').textContent = `${speed.toFixed(2)}×`
  auto.setAttribute('aria-pressed', String(rising))
  for (const b of [slow, wormhole, crash]) b.disabled = state !== 'flying'
  homeTrip.disabled = state !== 'flying' && state !== 'results'
  again.hidden = state !== 'results' && state !== 'over'
  again.textContent = state === 'over' ? 'FLY AGAIN' : 'NEXT MISSION'

  const info = engine?.inspect()
  $('bpm').textContent = on && info ? String(Math.round(info.bpm)) : '—'
  const chord = on && engine && state !== 'over' ? engine.chord() : -1
  chordItems.forEach((li, i) => li.classList.toggle('on', i === chord))
  for (const { id, b, note } of layerButtons) {
    const from = MUSIC.from[id]
    const isIn = state === 'flying' ? speed >= from : state === 'results' && id === 'pad'
    b.disabled = !isIn
    b.classList.toggle('in', isIn)
    b.classList.toggle('off', isIn && muted[id])
    b.setAttribute('aria-pressed', String(isIn && !muted[id]))
    const text = !isIn ? (from <= 1 ? 'always' : `from ${from.toFixed(1)}×`) : muted[id] ? 'OFF' : 'ON'
    if (note.textContent !== text) note.textContent = text
  }

  const text = said && (state === 'stopped' || !engine) ? said : SAYS[state]
  if ($('status').textContent !== text) $('status').textContent = text
  if (state !== 'stopped' && state !== 'loading') said = ''
}

requestAnimationFrame(frame)
