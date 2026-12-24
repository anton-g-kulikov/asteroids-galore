import { expect, test } from 'vitest'
import { createGame } from '../../../src/game/game'
import { createRecords } from '../../../src/game/records'
import type { Game } from '../../../src/game/types'
import { CALL_BACKING, CALL_SHOWN, drawHud } from '../../../src/render/hud'
import { drawClimbLane, drawHull, LANE_AHEAD_GONE } from '../../../src/render/sprites'
import { devControlAt, devLayout, devPillRect, drawDevPanel, onDevPill } from '../../../src/render/story/dev'
import { drawLantern, drawMark } from '../../../src/render/story/lantern'
import { groupedXs, MARK } from '../../../src/render/story/look'
import { drawManifest } from '../../../src/render/story/manifest'
import { drawOrbit, laneRest, orbitBoatAt, orbitPoint, orbitStartAt, orbitTicks, orbitWormholeAt, ORBIT_RISE, LAP_END, RESET, wormholeLight } from '../../../src/render/story/orbit'
import type { OrbitView } from '../../../src/render/story/orbit'
import { shipRadius } from '../../../src/game/tuning'
import { drawStoryPicker, PICKER_SCALE, rechargeRect, storyCardAt, storyCards, storyRechargeAt } from '../../../src/render/story/picker'
import { choiceSideAt, drawChain, drawStoryScreen, drawTransmission, driftAt, LINE_CHARS, reachOf, transmissionLength, wrapLine } from '../../../src/render/story/screen'
import { startEntryAt, startEntryRects } from '../../../src/render/story/start'
import type { DevPanelView, LanternView, ManifestView, MoonOutcome, PickerView, StoryScreenView, TransmissionView } from '../../../src/story/view'

interface Call { name: string; args: unknown[]; fillStyle: unknown; strokeStyle: unknown }

// A context that remembers every call, with the fill and stroke colours set at the time.
function recorder(): { ctx: CanvasRenderingContext2D; calls: Call[]; texts: () => string[] } {
  const calls: Call[] = [], state: Record<string, unknown> = {}
  const ctx = new Proxy({}, {
    get: (_t, prop: string) => prop in state ? state[prop]
      : (...args: unknown[]) => { calls.push({ name: prop, args, fillStyle: state.fillStyle, strokeStyle: state.strokeStyle }); return prop === 'measureText' ? { width: 100 } : prop === 'createLinearGradient' ? { addColorStop: () => undefined } : undefined },
    set: (_t, prop: string, value) => { state[prop] = value; return true },
  }) as CanvasRenderingContext2D
  return { ctx, calls, texts: () => calls.filter(c => c.name === 'fillText').map(c => String(c.args[0])) }
}

const game = (extra: Partial<Game> = {}): Game => Object.assign(createGame(createRecords(null)), { stateTime: 2 }, extra)

const said = (lines: string[], typed?: number): TransmissionView =>
  ({ sender: 'MINER 0117, m00n', voice: 'miner', faint: false, lines, typed: typed ?? lines.join('').length })

const lantern: LanternView = { aboard: 18, room: 36, oreAboard: true, boats: ['lost', 'ready', 'ready'] }

const screen = (extra: Partial<StoryScreenView> = {}): StoryScreenView => ({
  chain: { named: [0, 1], current: 0, passed: [] }, title: 'm00n', ending: false, transmissions: [], people: null, lantern: null, counts: null, choice: null, tapToContinue: false, ...extra,
})

test('STORY-R01 with story mode in, the start screen has two entries and neither the prompt nor the best score', () => {
  const g = game({ state: 'menu', records: { best: 1200 } as Game['records'] })
  const plain = recorder(); drawHud(plain.ctx, g)
  expect(plain.texts()).toContain('TAP TO START')
  expect(plain.texts()).toContain('BEST 1,200')
  expect(plain.texts()).not.toContain('ARCADE')

  const story = recorder(); drawHud(story.ctx, g, { start: { storyLabel: 'STORY · m02n' } })
  expect(story.texts()).toContain('ARCADE')
  expect(story.texts()).toContain('STORY · m02n')
  expect(story.texts()).toContain('EXPLORE ALL OUTCOMES')   // the line under each entry, the same with a story under way
  expect(story.texts()).toContain('SET A HIGH SCORE')
  expect(story.texts()).not.toContain('TAP TO START')
  expect(story.texts()).not.toContain('BEST 1,200')
  expect(story.texts()).toContain('LIGHTB AT')   // the title (its zero drawn by itself) and the hold hints stay
  expect(story.texts()).toContain('hold left')
})

test('STORY-R02 story is on the left and arcade on the right, big enough to tap, and a tap that misses both is nothing', () => {
  const g = game({ state: 'menu' })
  const r = startEntryRects(g)
  expect(r.story.x + r.story.w).toBeLessThan(r.arcade.x)
  expect(r.story.x).toBeGreaterThanOrEqual(0)
  expect(r.arcade.x + r.arcade.w).toBeLessThanOrEqual(g.W)
  expect(Math.min(r.arcade.h, r.story.h)).toBeGreaterThanOrEqual(44)
  expect(startEntryAt(g, r.arcade.x + 10, r.arcade.y + 10)).toBe('arcade')
  expect(startEntryAt(g, r.story.x + 10, r.story.y + 10)).toBe('story')
  expect(startEntryAt(g, g.W / 2, r.arcade.y + 10)).toBeNull()   // between the two
  expect(startEntryAt(g, g.W / 2, g.H * 0.8)).toBeNull()         // on a hold hint
})

test('STORY-R03 in flight the story shows the moon and the seats, with no mission counter and no score', () => {
  const g = game({ state: 'play', time: 10 })
  const { ctx, texts } = recorder()
  drawHud(ctx, g, { flight: { moon: 'm02n', still: 5, aboard: 3, seats: 8, captainAboard: false } })
  expect(texts()).toEqual(['m02n', 'ABOARD 3/8'])
})

test('STORY-R04 a transmission shows its sender and only what has been typed, with a block where the typing has got to', () => {
  const g = game()
  const lines = ['I know who works which moon.', 'Give me your radio.', '2 still on m00n.']
  const whole = recorder(); drawTransmission(whole.ctx, g, said(lines), 172)
  expect(whole.texts()).toEqual(['MINER 0117, m00n', ...lines])
  const part = recorder(); drawTransmission(part.ctx, g, said(lines, lines[0].length + 4), 172)
  expect(part.texts()).toEqual(['MINER 0117, m00n', lines[0], 'Give▌'])
  const none = recorder(); drawTransmission(none.ctx, g, said(lines, 0), 172)
  expect(none.texts()).toEqual(['MINER 0117, m00n'])
  expect(transmissionLength(said(lines))).toBe(lines.join('').length)
  // the next transmission starts lower for every line of this one
  expect(drawTransmission(recorder().ctx, g, said(lines), 172)).toBeGreaterThan(drawTransmission(recorder().ctx, g, said(lines.slice(0, 1)), 172))
})

test('STORY-R05 a voice has its colour (the Lantern cyan, the Pilot green, a miner yellow), and a faint one is dimmer with a broken line', () => {
  const g = game()
  const colour = (t: TransmissionView) => { const r = recorder(); drawTransmission(r.ctx, g, t, 172); return r.calls.find(c => c.name === 'fillText')!.fillStyle }
  expect(colour({ ...said(['One.']), sender: 'LANTERN', voice: 'lantern' })).toBe('#5ff5ff')
  expect(colour({ ...said(['One.']), sender: 'CAPTAIN', voice: 'pilot' })).toBe('#5dffa0')
  const miner = recorder(); drawTransmission(miner.ctx, g, said(['One.']), 172)
  expect(miner.calls.find(c => c.name === 'fillText')!.fillStyle).toBe('#ffe66b')
  expect(miner.calls.some(c => c.name === 'setLineDash' && (c.args[0] as number[]).length > 0)).toBe(false)
  const far = recorder(); drawTransmission(far.ctx, g, { ...said(["Don't come."]), faint: true, sender: 'MINER, m06n' }, 172)
  expect(far.calls.find(c => c.name === 'fillText')!.fillStyle).toBe('#ffe66b')
  expect(far.calls.some(c => c.name === 'setLineDash' && (c.args[0] as number[]).length > 0)).toBe(true)
})

test('STORY-R06 the chain always shows m00n to m05n, and m06n once named; moons behind are filled by how they were left, moons ahead are dashed', () => {
  const g = game()
  const chain = (named: number[], current: number | null, passed: MoonOutcome[]) => {
    const r = recorder(); drawChain(r.ctx, g, { named: named as never, current: current as never, passed }, 58)
    // walk the calls: a stroke while a dash is set, after an arc, is a dashed moon
    let dash = false, path = '', dashed = 0
    for (const c of r.calls) {
      if (c.name === 'setLineDash') dash = (c.args[0] as number[]).length > 0
      if (c.name === 'arc' || c.name === 'lineTo') path = c.name
      if (c.name === 'stroke' && dash && path === 'arc') dashed++
    }
    return {
      circles: r.calls.filter(c => c.name === 'arc').length, dashed,
      green: r.calls.filter(c => c.name === 'fill' && c.fillStyle === '#5dffa0').length,
      red: r.calls.filter(c => c.name === 'fill' && c.fillStyle === '#ff7b54').length,
    }
  }
  expect(chain([0], 0, [])).toEqual({ circles: 6, dashed: 5, green: 0, red: 0 })
  expect(chain([0, 1, 2, 3], 2, ['everyone', 'notEveryone'])).toEqual({ circles: 6, dashed: 3, green: 1, red: 1 })
  expect(chain([0, 1, 2, 3, 6], 3, ['everyone', 'everyone', 'notEveryone'])).toEqual({ circles: 7, dashed: 3, green: 2, red: 1 })
  expect(chain([0, 1, 2, 3, 4, 5, 6], 6, ['notEveryone', 'everyone', 'everyone', 'everyone', 'everyone', 'notEveryone'])).toEqual({ circles: 7, dashed: 0, green: 4, red: 2 })
  // an ending: no moon lit, the moon it ended at filled too, the rest still dashed
  expect(chain([0, 1, 2, 3], null, ['everyone', 'everyone', 'everyone', 'notEveryone'])).toEqual({ circles: 6, dashed: 2, green: 3, red: 1 })
})

test('STORY-R07 the stop after a trip shows the counts and the choice; people on the moon are STILL there, not LEFT', () => {
  const g = game()
  const { ctx, texts } = recorder()
  drawStoryScreen(ctx, g, screen({
    title: 'm02n', people: { aboard: 5, still: 4, lost: 2 }, lantern,
    counts: { lantern: 18, room: 36, moon: 'm02n', still: 4, lost: 2 },
    choice: { left: ['GO BACK', 'FOR 4'], right: ['GO ON', 'TO m03n'], held: null, progress: 0 },
  }))
  const t = texts()
  expect(t).toContain('ON THE LANTERN 18/36')
  expect(t).toContain('STILL ON m02n 4')
  expect(t).toContain('LOST 2')
  expect(t).toContain('HOLD TO CHOOSE')
  for (const w of ['GO BACK', 'FOR 4', 'GO ON', 'TO m03n']) expect(t).toContain(w)
  expect(t.some(s => s.includes('LEFT'))).toBe(false)
  expect(t).not.toContain('TAP TO CONTINUE')
})

test('STORY-R08 a screen ends with the prompt only when told to, and a choice is held by its half of the field', () => {
  const g = game()
  const done = recorder(); drawStoryScreen(done.ctx, g, screen({ transmissions: [said(['One.'])], tapToContinue: true }))
  expect(done.texts()).toContain('TAP TO CONTINUE')
  const typing = recorder(); drawStoryScreen(typing.ctx, g, screen({ transmissions: [said(['One.'], 2)] }))
  expect(typing.texts()).not.toContain('TAP TO CONTINUE')
  expect(typing.texts()).not.toContain('HOLD TO CHOOSE')
  expect(choiceSideAt(g, 10)).toBe('left')
  expect(choiceSideAt(g, g.W - 10)).toBe('right')
})

test('STORY-R09 the ring of a choice is drawn only on the side held, and grows with the hold', () => {
  const g = game()
  const rings = (held: 'left' | 'right' | null, progress: number) => {
    const r = recorder()
    drawStoryScreen(r.ctx, g, screen({ choice: { left: ['GO HOME', 'WITH THE ORE'], right: ['DROP', 'THE ORE'], held, progress } }))
    return r.calls.filter(c => c.name === 'arc' && c.args[2] === 41)
  }
  expect(rings(null, 0)).toHaveLength(0)
  expect(rings('right', 0)).toHaveLength(0)
  const half = rings('right', 0.5), full = rings('right', 1)
  expect(half).toHaveLength(1)
  expect(half[0].args[0]).toBeGreaterThan(g.W / 2)
  expect(Number(full[0].args[4])).toBeGreaterThan(Number(half[0].args[4]))
})

test('STORY-R10 the Lantern is mostly hold: 36 places on the crew deck and a capsule of ore; once it is dropped, 70 places and the ore kept for home', () => {
  const g = game()
  const count = (v: LanternView) => {
    const r = recorder(); drawLantern(r.ctx, g, v, 200, 156)
    // a place is a circle 3.4 across when taken, 2.6 when empty
    const places = r.calls.filter(c => c.name === 'arc' && (c.args[2] === 3.4 || c.args[2] === 2.6)).length
    const ore = r.calls.filter(c => c.name === 'fill' && c.fillStyle === 'rgba(127,220,255,.22)').length
    // the ore kept for home: a block across the foot of the capsule
    const kept = r.calls.some(c => c.name === 'rect' && c.args[1] === 142)
    return { green: r.calls.filter(c => c.name === 'fill' && c.fillStyle === '#5dffa0').length, places, ore, kept }
  }
  expect(count(lantern)).toEqual({ green: 18, places: 36, ore: 1, kept: false })
  expect(count({ ...lantern, aboard: 0 })).toEqual({ green: 0, places: 36, ore: 1, kept: false })
  expect(count({ ...lantern, aboard: 40, room: 70, oreAboard: false })).toEqual({ green: 40, places: 70, ore: 1, kept: true })
})

test('STORY-R11 the cockpit glass is the ship\'s blue unless told, and a lost boat is only a broken outline', () => {
  const glass = (look?: { glass?: string; lost?: boolean }) => {
    const r = recorder(); drawHull(r.ctx, 20, 2, 0, false, look)
    return { fills: r.calls.filter(c => c.name === 'fill').map(c => c.fillStyle), dashed: r.calls.some(c => c.name === 'setLineDash') }
  }
  expect(glass().fills).toContain('#5ff5ff')
  expect(glass().fills).not.toContain('#5dffa0')
  expect(glass({ glass: '#5dffa0' }).fills).toContain('#5dffa0')
  expect(glass({ lost: true })).toEqual({ fills: [], dashed: true })
})

test('STORY-R12 the picker keeps a lost boat in its place, where it cannot be held', () => {
  const g = game()
  const v: PickerView = { boats: [{ ship: 1, lost: true, shields: 3, recharge: null }, { ship: 2, lost: false, shields: 1, recharge: 'noOre' }, { ship: 3, lost: false, shields: 3, recharge: null }], held: 3, recharging: null, progress: 0.5, ore: { load: 4, kept: 4 }, captainAboard: true }
  const cards = storyCards(g, v)
  expect(cards.map(c => c.ship)).toEqual([1, 2, 3])
  expect(cards[0].x + cards[0].w).toBeLessThanOrEqual(cards[1].x)
  expect(storyCardAt(g, v, cards[0].x + 5)).toBeNull()
  expect(storyCardAt(g, v, cards[1].x + 5)).toBe(2)
  expect(storyCardAt(g, v, g.W - 1)).toBe(3)
  const r = recorder(); drawStoryPicker(r.ctx, g, v)
  expect(r.texts()).toContain('HOLD TO CHOOSE')
  expect(r.calls.filter(c => c.name === 'fill' && c.fillStyle === '#5dffa0')).toHaveLength(1)   // the held boat's glass
})

test('STORY-R30 the picker shows each boat\'s shields as in flight, a held recharge above a boat with fewer than 3, and the ore over them', () => {
  const g = game()
  const v: PickerView = {
    boats: [{ ship: 1, lost: false, shields: 1, recharge: 'offered' }, { ship: 2, lost: false, shields: 3, recharge: null }, { ship: 3, lost: true, shields: 0, recharge: null }],
    held: null, recharging: 1, progress: 0.6, ore: { load: 38, kept: 4 }, captainAboard: false,
  }
  const r = recorder(); drawStoryPicker(r.ctx, g, v)
  expect(r.texts()).toEqual(['ORE 38', ' · 4 KEPT FOR HOME', 'RECHARGE · 1 ORE', 'HOLD TO CHOOSE'])
  // the shields: 1 + 3 arcs, drawn as the ship's in flight (STORY-R29); the lost boat has none
  const shield = r.calls.filter(c => c.name === 'arc' && Math.abs((c.args[4] as number) - (c.args[3] as number) - 1.6) < 1e-9)
  expect(shield).toHaveLength(4)
  // the recharge being held fills from its left, 60% across
  const cards = storyCards(g, v), rr = rechargeRect(g, cards[0])
  expect(rr.y + rr.h).toBeLessThan(cards[0].y)
  expect(r.calls.some(c => c.name === 'fillRect' && c.args[0] === rr.x && Math.abs((c.args[2] as number) - rr.w * 0.6) < 1e-9)).toBe(true)
  // a touch on an offered recharge holds the recharge; elsewhere it is the boat as before
  expect(storyRechargeAt(g, v, rr.x + rr.w / 2, rr.y + rr.h / 2)).toBe(1)
  expect(storyRechargeAt(g, v, rr.x + rr.w / 2, cards[0].y + 40)).toBeNull()
  const over2 = rechargeRect(g, cards[1])
  expect(storyRechargeAt(g, v, over2.x + 5, over2.y + 5)).toBeNull()   // nothing offered above a boat with 3
  // with no ore to spare the words stand there, and cannot be held
  const none: PickerView = { ...v, boats: [{ ...v.boats[0], recharge: 'noOre' }, v.boats[1], v.boats[2]], recharging: null, ore: { load: 4, kept: 4 } }
  const n = recorder(); drawStoryPicker(n.ctx, g, none)
  expect(n.texts()).toContain('NO ORE TO SPARE')
  expect(n.texts()).not.toContain('RECHARGE · 1 ORE')
  expect(storyRechargeAt(g, none, rr.x + rr.w / 2, rr.y + rr.h / 2)).toBeNull()
  // five shields fit inside the biggest boat's card: the fifth arc's top, at its line's outer edge, is below the card's top
  const r3 = shipRadius(3) * PICKER_SCALE, centre = cards[2].y + cards[2].h - 14 - r3 * 0.95
  expect(centre - r3 * 0.2 - r3 * (1.75 + 4 * 0.34) - r3 * 0.07).toBeGreaterThan(cards[2].y)
})

const manifest: ManifestView = {
  callsign: 'WANDERING TORTOISE 42', heading: 'CAPTAIN WANDERING TORTOISE 42',
  rows: [{ moon: 0, marks: ['earth', 'earth'] }, { moon: 1, marks: ['earth', 'left'] }, { moon: 4, marks: ['anotherShip'] }],
  counts: [{ mark: 'earth', label: 'ON EARTH', value: 3 }, { mark: 'anotherShip', label: 'BY ANOTHER SHIP', value: 1 }, { mark: 'left', label: 'LEFT BEHIND', value: 1 }, { mark: 'dead', label: 'DEAD', value: 0 }],
  countsShown: 4, cargo: 'COMMISSION PAID',
  lamps: ['THE COMMISSION', 'PAST THE LIST', 'A FULL SHIP', 'THE EMPTY RAIL', 'HOME', 'THE LIGHT THAT STAYED', 'LIGHTBOAT', 'LOST AT THE HEART']
    .map((name, i) => ({ name, lit: i === 0 || i === 4, justReached: i === 0 })),
}

test('STORY-R13 the manifest names the captain, a row per named moon, the counts, the cargo, and only the lamps that are lit', () => {
  const g = game()
  const { ctx, texts, calls } = recorder()
  drawManifest(ctx, g, manifest)
  expect(texts()).toEqual([
    'THE MANIFEST', 'CAPTAIN WANDERING TORTOISE 42', 'm00n', 'm01n', 'm04n',
    '3', 'ON EARTH', '1', 'BY ANOTHER', 'SHIP', '1', 'LEFT BEHIND', '0', 'DEAD',
    'COMMISSION PAID', 'THE COMMISSION', 'HOME', 'TAP TO CONTINUE',
  ])
  expect(calls.filter(c => c.name === 'fillRect')).toHaveLength(3)   // three dots for the moons never named, between m01n and m04n
  expect(calls.filter(c => c.name === 'rect')).toHaveLength(8)       // eight lamps
  const bare = recorder(); drawManifest(bare.ctx, g, { ...manifest, callsign: '', heading: 'CAPTAIN' })
  expect(bare.texts()[1]).toBe('CAPTAIN')   // with no callsign, the one word alone
  // the counts arrive one after another, each in the place it keeps
  const two = recorder(); drawManifest(two.ctx, g, { ...manifest, countsShown: 2 })
  expect(two.texts()).toEqual(expect.arrayContaining(['ON EARTH', 'BY ANOTHER', 'SHIP']))
  expect(two.texts()).not.toContain('LEFT BEHIND')
  expect(two.texts()).not.toContain('DEAD')
  const xOf = (r: ReturnType<typeof recorder>) => r.calls.find(c => c.name === 'fillText' && c.args[0] === 'ON EARTH')!.args[1]
  expect(xOf(two)).toBe(xOf({ ctx, calls, texts }))
})

const dev = (extra: Partial<DevPanelView> = {}): DevPanelView => ({
  moon: 2, place: 'stop', places: ['trip', 'afterTrip', 'stop', 'leaving', 'boats'], inFlight: false,
  state: { lantern: 18, still: 4, lost: 2, boats: [false, true, true], oreAboard: true },
  trip: { aboard: 3, shields: 2 }, chance: { secondFreighter: 'chance', lanternHome: 'yes', pickup: 'chance' },
  endings: manifest.lamps.map(l => l.name), feel: { typingPerSecond: 60, holdSeconds: 1.2 }, invincible: false, ...extra,
})

test('STORY-R14 every control of the dev panel is inside the field, clear of the others, and named once', () => {
  const g = game()
  for (const v of [dev(), dev({ inFlight: true })]) {
    const { controls } = devLayout(g, v)
    expect(new Set(controls.map(c => c.id)).size).toBe(controls.length)
    for (const c of controls) {
      expect(c.x).toBeGreaterThanOrEqual(8); expect(c.x + c.w).toBeLessThanOrEqual(g.W - 8)
      expect(c.y).toBeGreaterThanOrEqual(8); expect(c.y + c.h).toBeLessThanOrEqual(g.H - 8)
    }
    controls.forEach((a, i) => controls.slice(i + 1).forEach(b => {
      const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
      expect(apart, `${a.id} and ${b.id}`).toBe(true)
    }))
  }
})

test('STORY-R15 a tap on the dev panel names what it hit; a place the moon has not got cannot be tapped', () => {
  const g = game(), v = dev()
  const at = (id: string) => { const c = devLayout(g, v).controls.find(c => c.id === id)!; return devControlAt(g, v, c.x + c.w / 2, c.y + c.h / 2) }
  for (const id of ['close', 'go', 'newStory', 'moon:5', 'place:leaving', 'lantern:+', 'still:-', 'boat:1', 'ore:dropped', 'freighter:no', 'lanternHome:chance', 'ending:7', 'typing:+', 'hold:-']) expect(at(id)).toBe(id)
  expect(at('place:choice')).toBeNull()                                   // m02n has no choice of its own
  expect(devControlAt(g, v, 12, g.H / 2)).toBeNull()
  const ids = (view: DevPanelView) => devLayout(g, view).controls.map(c => c.id)
  expect(ids(dev({ inFlight: true }))).toEqual(expect.arrayContaining(['endTrip', 'loseBoat', 'toWormhole', 'aboard:+', 'shields:-']))
  expect(ids(dev())).not.toContain('endTrip')
  expect(ids(dev({ inFlight: true }))).not.toContain('ore:aboard')
  const r = recorder(); drawDevPanel(r.ctx, g, v)
  expect(r.texts()).toEqual(expect.arrayContaining(['DEV · STORY', 'STILL ON m02n', '60', '1.2', 'LOST AT THE HEART']))
})

test('STORY-R16 the DEV pill sits top centre and takes a thumb', () => {
  const g = game()
  const r = devPillRect(g)
  expect(r.x + r.w / 2).toBe(g.W / 2)
  expect(r.y + r.h).toBeLessThan(40)
  expect(onDevPill(g, g.W / 2, r.y + r.h / 2)).toBe(true)
  expect(onDevPill(g, g.W / 2, r.y + r.h + 8)).toBe(true)   // a little below still counts
  expect(onDevPill(g, 30, 20)).toBe(false)
  expect(onDevPill(g, g.W / 2, 120)).toBe(false)
})

const orbit = (extra: Partial<OrbitView> = {}): OrbitView => ({ at: 0.4, laps: 0, captainAboard: false, sinceLap: 10, sincePassed: null, lapParsecs: 500, ...extra })
const discs = (calls: Call[], colour: string, r: number): Call[] => calls.filter((c, i) => c.name === 'arc' && c.args[2] === r && calls[i + 1]?.name === 'fill' && calls[i + 1].fillStyle === colour)

test('STORY-R17 the orbit is a slight arc: its ends sit where the straight bar does and its middle stands 18 above them', () => {
  const g = game()
  const left = orbitPoint(g, 0), mid = orbitPoint(g, 0.5), right = orbitPoint(g, 1)
  expect(left.x).toBeCloseTo(14); expect(right.x).toBeCloseTo(g.W - 14)
  expect(left.y).toBeCloseTo(g.H - 16); expect(right.y).toBeCloseTo(g.H - 16)
  expect(mid.x).toBeCloseTo(g.W / 2); expect(mid.y).toBeCloseTo(g.H - 16 - ORBIT_RISE)
  for (let t = 0.05; t < 1; t += 0.05) expect(orbitPoint(g, t).x).toBeGreaterThan(orbitPoint(g, t - 0.05).x)
})

test('STORY-R18 the orbit marks one pip per lap flown, and a wormhole only while the field has one', () => {
  const g = game()
  const violet = (calls: Call[]) => calls.filter(c => c.name === 'stroke' && c.strokeStyle === '#b48cff').length
  const a = recorder(); drawOrbit(a.ctx, g, orbit({ laps: 2 }))
  expect(discs(a.calls, '#7fdcff', 2.4)).toHaveLength(2)
  expect(violet(a.calls)).toBe(0)                       // no wormhole once past the first lap's start
  const s0 = recorder(); drawOrbit(s0.ctx, g, orbit({ at: 0, laps: 0, sinceLap: 0 }))
  expect(violet(s0.calls)).toBe(1)                      // the ring the flight began from, at the left end
  expect(orbitStartAt({ laps: 0, sinceLap: 0 })).toBe(1)
  expect(orbitStartAt({ laps: 0, sinceLap: 1 })).toBeGreaterThan(0)
  expect(orbitStartAt({ laps: 0, sinceLap: 1 })).toBeLessThan(1)
  expect(orbitStartAt({ laps: 0, sinceLap: 5 })).toBe(0)
  expect(orbitStartAt({ laps: 1, sinceLap: 0 })).toBe(0)   // a later lap starts from the missed wormhole, not a ring
  g.wormhole = { x: 200, y: 100, r: 34 }
  const b = recorder(); drawOrbit(b.ctx, g, orbit({ laps: 1 }))
  expect(violet(b.calls)).toBe(1)
  expect(a.calls.some(c => c.fillStyle === '#ffe66b')).toBe(false)   // nobody knows in advance where people are
})

test('STORY-R19 the boat on the orbit is an open ">" at its mark, unfilled, in the line of light, and green when the captain is aboard', () => {
  const g = game()
  const a = recorder(); drawOrbit(a.ctx, g, orbit({ laps: 0 }))
  const p = orbitPoint(g, 0.4 * LAP_END)
  const at = a.calls.findIndex(c => c.name === 'translate' && c.args[0] === p.x && c.args[1] === p.y)
  expect(at).toBeGreaterThan(-1)
  const boat = a.calls.slice(at)
  expect(boat.filter(c => c.name === 'lineTo')).toHaveLength(2)          // two strokes meeting at the point: >
  expect(boat.some(c => c.name === 'fill' || c.name === 'closePath')).toBe(false)
  expect(boat.filter(c => c.name === 'stroke').map(c => c.strokeStyle)).toEqual(['#5ff5ff'])
  const b = recorder(); drawOrbit(b.ctx, g, orbit({ captainAboard: true }))
  expect(b.calls.filter(c => c.name === 'stroke').pop()?.strokeStyle).toBe('#5dffa0')
})

test('STORY-R22 the arc fills over each lap, waits near the end for the lap\'s wormhole, and goes back to the left in 0.4 s when it goes by untaken; a wormhole comes over the far end, meets the mark at the boat and fades behind it', () => {
  const m = (at: number, laps: number, sinceLap: number, sincePassed: number | null) => orbitBoatAt({ at, laps, sinceLap, sincePassed })
  expect(m(0, 0, 0, null)).toBe(0)
  expect(m(0.5, 0, 20, null)).toBeCloseTo(0.5 * LAP_END)   // as far towards the lap's end as the boat is round the lap
  expect(m(0.02, 1, 1, null)).toBe(LAP_END)                // the lap has turned: waiting for its wormhole
  expect(m(0.05, 1, 3, 4)).toBe(LAP_END)                   // a wormhole went by before this lap turned: still waiting
  expect(m(0.05, 1, 3, 0)).toBe(LAP_END)                   // this lap's wormhole goes by untaken
  const back = [0.1, 0.2, 0.3].map(t => m(0.05, 1, 3 + t, t))
  expect(back[0]).toBeGreaterThan(back[1]); expect(back[1]).toBeGreaterThan(back[2])   // going back
  expect(m(0.06, 1, 3.4, RESET)).toBeCloseTo(0.06 * LAP_END)   // back, and growing again from where the boat is
  expect(m(0.5, 2, 20, 17)).toBeCloseTo(0.5 * LAP_END)
  const g = game()
  const w = (y: number) => { g.wormhole = { x: 200, y, r: 34 }; return orbitWormholeAt(g, 0.5)! }
  expect(orbitWormholeAt(g, 0.5)).toBeNull()
  expect(w(-64).t).toBeCloseTo(1)               // just opened, above the field: at the far end
  expect(w(g.ship.y)).toEqual({ t: 0.5, alpha: 1 })   // at the boat: at the mark
  expect(w(300).t).toBeGreaterThan(w(500).t)    // coming closer, it moves towards the mark
  const behind = w(g.ship.y + 80)               // passed: behind the mark, fading, at the same pace
  expect(behind.t).toBeLessThan(0.5)
  expect(behind.alpha).toBeGreaterThan(0); expect(behind.alpha).toBeLessThan(1)
  expect(0.5 - behind.t).toBeCloseTo(w(g.ship.y - 80).t - 0.5)
  expect(w(g.H + 10 + 34).alpha).toBeCloseTo(0)   // gone below the field: gone from the arc
  expect(wormholeLight(1, 1)).toBe(1)             // at the right end, meeting the mark where a lap ends: in full view
  expect(wormholeLight(1, 0.5)).toBe(0)           // at the right end, far from the mark: over the horizon
  expect(wormholeLight(0.5, 0.2)).toBe(1)
})

test('STORY-R31 under the arc a ruler of the lap: a tick every 100 parsecs, a longer one every 500, closer on a longer orbit and sliding left by the parsecs flown', () => {
  const short = orbitTicks({ at: 0, laps: 0, lapParsecs: 600 }), long = orbitTicks({ at: 0, laps: 0, lapParsecs: 1500 })
  const gap = (ts: { t: number }[]) => ts[1].t - ts[0].t
  expect(gap(short)).toBeCloseTo(100 / 600)
  expect(gap(long)).toBeCloseTo(100 / 1500)                   // a lap is the arc, so a longer lap's ticks stand closer
  expect(short.filter(k => k.long).map(k => k.t)).toEqual([0, expect.closeTo(500 / 600)])
  const later = orbitTicks({ at: 0.05, laps: 0, lapParsecs: 600 })   // 30 parsecs on: every tick 30 pc to the left
  expect(later[0].t).toBeCloseTo(100 / 600 - 0.05)
  const ts = (ks: { t: number }[]) => ks.map(k => k.t)
  expect(ts(orbitTicks({ at: 0.25, laps: 3, lapParsecs: 600 }))).toEqual(ts(orbitTicks({ at: 0.25, laps: 0, lapParsecs: 600 })))   // one arc a lap
  expect(orbitTicks({ at: 0.25, laps: 1, lapParsecs: 600 }).filter(k => k.long).map(k => k.t)).toEqual([expect.closeTo((1000 - 750) / 600)])   // the long ticks count real parsecs: 1,000 pc
  const huge = orbitTicks({ at: 0, laps: 0, lapParsecs: 6000 })     // 100 pc would be 6 apart: only the 500s
  expect(huge.every(k => k.long)).toBe(true)
  expect(gap(huge)).toBeCloseTo(500 / 6000)
  const g = game()
  const a = recorder(); drawOrbit(a.ctx, g, orbit({ at: 0, lapParsecs: 600 }))
  const ticks = a.calls.filter(c => c.name === 'stroke' && (c.strokeStyle === 'rgba(143,196,204,.8)' || c.strokeStyle === 'rgba(143,196,204,.4)'))
  expect(ticks).toHaveLength(short.length)
  expect(a.calls.some(c => c.name === 'setLineDash' && (c.args[0] as number[]).length > 0)).toBe(false)   // the broken moon's edge has gone
})

test('STORY-R20 a story flight with an orbit draws it in place of the straight bar; without one the bar stays', () => {
  const g = game({ state: 'play', time: 10 })
  const flight = { moon: 'm02n', still: 5, aboard: 3, seats: 8, captainAboard: false }
  const bar = (calls: Call[]): boolean => calls.some(c => c.name === 'fillRect' && c.args[0] === 14 && c.args[3] === 4)
  const a = recorder(); drawHud(a.ctx, g, { flight })
  expect(bar(a.calls)).toBe(true)
  const b = recorder(); drawHud(b.ctx, g, { flight, orbit: orbit({ laps: 1 }) })
  expect(bar(b.calls)).toBe(false)
  expect(discs(b.calls, '#7fdcff', 2.4)).toHaveLength(1)
})

test('STORY-R21 someone the second freighter did not reach is a violet ring, apart from the pale ring of the left behind', () => {
  const g = game()
  const a = recorder(); drawMark(a.ctx, g, 100, 100, 'unreached')
  expect(a.calls.filter(c => c.name === 'stroke').map(c => c.strokeStyle)).toEqual(['#b48cff'])
  expect(a.calls.some(c => c.name === 'fill')).toBe(false)
  const b = recorder(); drawMark(b.ctx, g, 100, 100, 'left')
  expect(b.calls.filter(c => c.name === 'stroke').map(c => c.strokeStyle)).toEqual(['#8fc4cc'])
})

test('STORY-R23 every screen of a moon shows its people under its name, one mark each: aboard, still there, lost; an ending shows none', () => {
  const g = game()
  const marks = (v: StoryScreenView) => {
    const r = recorder(); drawStoryScreen(r.ctx, g, v)
    return {
      aboard: r.calls.filter(c => c.name === 'fill' && c.fillStyle === '#5dffa0').length,
      lost: r.calls.filter(c => c.name === 'stroke' && c.strokeStyle === '#ff7b54').length,
      calls: r.calls.length,
    }
  }
  const people = { aboard: 2, still: 3, lost: 1 }
  const first = screen({ transmissions: [said(['Nine of us.'])], people: { aboard: 0, still: 9, lost: 0 }, tapToContinue: true })
  expect(marks(first).calls).toBeGreaterThan(marks({ ...first, people: null }).calls)   // nine small figures
  expect(marks(screen({ transmissions: [said(['One.'])], people }))).toMatchObject({ aboard: 2, lost: 1 })
  expect(marks(screen({ transmissions: [said(['One.'])], people, lantern: { ...lantern, aboard: 0 } }))).toMatchObject({ aboard: 2, lost: 1 })
  const ending = screen({ ending: true, title: 'HOME', chain: { named: [0, 1, 2, 3, 4, 5, 6], current: null, passed: [] }, people })
  expect(marks(ending)).toMatchObject({ aboard: 0, lost: 0 })
})

test('STORY-R24 a paragraph of any length wraps at spaces into rows of at most 42 characters, and the typing runs on across the rows', () => {
  const g = game()
  const long = 'You can send the boat back for them, or go on while the next moon still holds. There is no rule for which.'
  const rows = wrapLine(long)
  expect(rows.length).toBe(3)
  expect(rows.join('')).toBe(long)                                          // nothing lost, so the typing counts the same
  for (const r of rows) expect(r.trimEnd().length).toBeLessThanOrEqual(LINE_CHARS)
  for (const r of rows.slice(0, -1)) expect(r.endsWith(' ')).toBe(true)      // broken at a space, never inside a word
  expect(wrapLine('x'.repeat(50)).map(r => r.length)).toEqual([42, 8])       // a word longer than a row is cut
  const whole = recorder(); drawTransmission(whole.ctx, g, said([long]), 172)
  expect(whole.texts()).toEqual(['MINER 0117, m00n', ...rows.map(r => r.trimEnd())])
  const part = recorder(); drawTransmission(part.ctx, g, said([long], rows[0].length + 3), 172)
  expect(part.texts()).toEqual(['MINER 0117, m00n', rows[0].trimEnd(), rows[1].slice(0, 3) + '▌'])
})

test('STORY-R25 a card has no sender and no line of light: its words in soft white, a heading (# 2047) in the ship\'s line, larger, its mark not shown or typed', () => {
  const g = game()
  const card: TransmissionView = { sender: null, voice: 'lantern', faint: false, lines: ['# 2047', 'The Unified Theory is completed.'], typed: 99 }
  const r = recorder(); drawTransmission(r.ctx, g, card, 120)
  expect(r.texts()).toEqual(['2047', 'The Unified Theory is completed.'])
  const [year, words] = r.calls.filter(c => c.name === 'fillText')
  expect(year.fillStyle).toBe('#5ff5ff')
  expect(words.fillStyle).toBe('rgba(255,255,255,.86)')
  expect(r.calls.some(c => c.name === 'moveTo' && c.args[0] === 18)).toBe(false)   // no line of light
  expect(transmissionLength(card)).toBe(4 + 'The Unified Theory is completed.'.length)
  const head = recorder(); drawTransmission(head.ctx, g, { ...card, typed: 2 }, 120)
  expect(head.texts()).toEqual(['20▌'])
  // the opening's cards stand alone: no chain, no title
  const opening = recorder(); drawStoryScreen(opening.ctx, g, screen({ chain: null, title: '', transmissions: [card], tapToContinue: true }))
  expect(opening.calls.filter(c => c.name === 'arc')).toHaveLength(0)
  expect(opening.texts()).toEqual(['2047', 'The Unified Theory is completed.', 'TAP TO CONTINUE'])
  const yOf = (r: ReturnType<typeof recorder>) => r.calls.find(c => c.name === 'fillText')!.args[2] as number
  expect(yOf(opening)).toBeGreaterThan(250 * g.U)                                      // a short card stands in the middle of the field
  const typing = recorder(); drawStoryScreen(typing.ctx, g, screen({ chain: null, title: '', transmissions: [{ ...card, typed: 2 }] }))
  expect(yOf(typing)).toBe(yOf(opening))                                               // and keeps still while it is typed
})

test('STORY-R26 a stack too long for the screen rides up so the newest row stays above the choice, older rows faded and clipped under the head; a short one stands still', () => {
  const g = game()
  const long = 'You can send the boat back for them, or go on while the next moon still holds. There is no rule for which.'
  const choice = { left: ['GO BACK', 'FOR 3'] as [string, string], right: ['GO ON', 'TO m01n'] as [string, string], held: null, progress: 0 }
  const baselines = (n: number) => {
    const r = recorder()
    drawStoryScreen(r.ctx, g, screen({ transmissions: Array.from({ length: n }, () => said([long])), choice }))
    const rows = r.calls.filter(c => c.name === 'fillText' && c.fillStyle === 'rgba(255,255,255,.92)').map(c => c.args[2] as number)   // every row of words
    return { rows, clipped: r.calls.some(c => c.name === 'clip') }
  }
  const short = baselines(1)
  expect(short.clipped).toBe(false)
  expect(short.rows[0]).toBe(172 * g.U + 21 * g.U)                    // first row under the sender at 172
  const tall = baselines(7)
  expect(tall.clipped).toBe(true)
  expect(Math.max(...tall.rows)).toBeLessThanOrEqual(484 * g.U + 0.01)   // the newest row stays above HOLD TO CHOOSE
  expect(Math.min(...tall.rows)).toBeLessThan(172 * g.U)               // the oldest have gone up under the head
  // over the Lantern, the longest block of stakes in the script (seven rows) stands whole, sender and all
  const stakes = "31 aboard, and a hold full of light0re. There is no room for another moon. The cargo is worth more than this ship. The next ship is two days behind us, and I can't tell you what its pilot will decide. Dropping the cargo is a decision only you can make."
  expect(wrapLine(stakes)).toHaveLength(7)
  const ore = recorder()
  drawStoryScreen(ore.ctx, g, screen({ people: { aboard: 9, still: 0, lost: 1 }, lantern, transmissions: [{ ...said([stakes]), sender: 'LANTERN', voice: 'lantern' }], choice }))
  expect(ore.calls.some(c => c.name === 'clip')).toBe(false)
  expect(ore.texts()).toContain('LANTERN')
})

test('STORY-R27 people in a row are counted in threes: under a moon\'s name, on the manifest and in flight, a wider gap after every third', () => {
  const g = game()
  const gaps = (xs: number[]) => xs.slice(1).map((x, i) => Math.round((x - xs[i]) * 10) / 10)
  // under the name: seven aboard, the green discs' centres
  const row = recorder(); drawStoryScreen(row.ctx, g, screen({ people: { aboard: 7, still: 0, lost: 0 } }))
  const discs = row.calls.filter(c => c.name === 'arc' && c.args[1] === 58 * g.U + 76 * g.U).map(c => c.args[0] as number)
  const d = gaps(discs)
  expect(discs.length).toBe(7)
  expect([d[0], d[1], d[3], d[4]].every(x => x === d[0])).toBe(true)
  expect(d[2]).toBeGreaterThan(d[0]); expect(d[5]).toBe(d[2])
  // each kind in its own threes, with a gap where the kind changes
  expect(groupedXs(['aboard', 'aboard', 'aboard', 'aboard', 'still', 'still', 'lost'], 10, 5)).toEqual([0, 10, 20, 35, 50, 60, 75])
  // the manifest: m06n's twenty all fit inside the field, even in four kinds
  const twenty = recorder(); drawManifest(twenty.ctx, g, { ...manifest, rows: [{ moon: 6, marks: Array(20).fill('earth') }] })
  const xs = twenty.calls.filter(c => c.name === 'arc').map(c => c.args[0] as number).slice(0, 20)
  expect(gaps(xs)[2]).toBeGreaterThan(gaps(xs)[0])
  expect(Math.max(...xs) + 4 * g.U).toBeLessThan(g.W - 14 * g.U)
  const mixed = recorder(); drawManifest(mixed.ctx, g, { ...manifest, rows: [{ moon: 6, marks: ['earth', 'left', 'dead', ...Array(17).fill('missing')] }] })
  expect(Math.max(...mixed.calls.filter(c => c.name === 'arc').map(c => c.args[0] as number)) + 4 * g.U).toBeLessThan(g.W - 14 * g.U)
})

test('STORY-R28 a piece of light0re is a faceted crystal in the ore\'s blue with a glint, not a shield\'s arc', async () => {
  const { drawDrop, drawOre } = await import('../../../src/render/sprites')
  const g = game()
  const ore = recorder(); drawOre(ore.ctx, g, { x: 120, y: 300, r: 9 })
  const shield = recorder(); drawDrop(shield.ctx, g, { x: 120, y: 300, r: 9, fall: 1 })
  expect(ore.calls.filter(c => c.name === 'lineTo').length).toBeGreaterThanOrEqual(5)    // its six sides and its facets
  expect(ore.calls.some(c => c.name === 'closePath')).toBe(true)
  expect(ore.calls.some(c => c.name === 'fill' && c.fillStyle === 'rgba(127,220,255,.22)')).toBe(true)   // the hold's ore fill
  expect(ore.calls.some(c => c.name === 'fill' && c.fillStyle === '#ffffff')).toBe(true)                // the glint
  expect(shield.calls.some(c => c.name === 'lineTo')).toBe(false)                                       // a shield is arcs only
  expect(ore.texts()).toEqual([])
})

test('STORY-R29 shields off the field are drawn with the flight\'s own arcs: one per shield, the same sizes as on the ship', async () => {
  const { drawShields, drawShip } = await import('../../../src/render/sprites')
  const g = game({ state: 'play', shields: 3 } as Partial<Game>)
  const arcsOf = (calls: { name: string; args: unknown[] }[]) => calls.filter(c => c.name === 'arc' && c.args[4] !== undefined && Math.abs((c.args[3] as number) + Math.PI / 2 + 0.8) < 1e-9).map(c => c.args[2])
  const ship = recorder(); drawShip(ship.ctx, g)
  const picker = recorder(); drawShields(picker.ctx, g.ship.r, 3)
  expect(arcsOf(picker.calls)).toHaveLength(3)
  expect(arcsOf(picker.calls)).toEqual(arcsOf(ship.calls))
  const five = recorder(); drawShields(five.ctx, 20, 5)
  expect(arcsOf(five.calls)).toHaveLength(5)
  const none = recorder(); drawShields(none.ctx, 20, 0)
  expect(arcsOf(none.calls)).toEqual([])
})

test('STORY-R32 the manifest\'s lamps stand in two columns, the longer on the left: nine endings stand five and four, none on another', () => {
  const g = game()
  const v: ManifestView = { callsign: '', heading: 'CAPTAIN', rows: [], counts: [], countsShown: 0, cargo: 'NO COMMISSION', lamps: Array.from({ length: 9 }, (_, i) => ({ name: `E${i}`, lit: false, justReached: false })) }
  const a = recorder(); drawManifest(a.ctx, g, v)
  const at = a.calls.filter((c, i) => c.name === 'translate' && a.calls[i + 1]?.name === 'rotate').map(c => c.args as number[])
  expect(at).toHaveLength(9)
  expect(new Set(at.map(p => p.join(','))).size).toBe(9)
  const xs = at.map(p => p[0])
  expect(xs.filter(x => x === xs[0])).toHaveLength(5)
  expect(xs.filter(x => x !== xs[0])).toHaveLength(4)
})

test('STORY-R33 after No answer the boat\'s people are a broken orange ring, apart from the cross of the dead; those who held the drill are the figure in a suit, in its yellow', () => {
  const g = game()
  const a = recorder(); drawMark(a.ctx, g, 100, 100, 'adrift')
  const dashes = a.calls.filter(c => c.name === 'setLineDash').map(c => (c.args[0] as number[]).length)
  expect(dashes[0]).toBeGreaterThan(0)
  expect(a.calls.filter(c => c.name === 'stroke').map(c => c.strokeStyle)).toEqual(['#ff7b54'])
  expect(a.calls.some(c => c.name === 'fill')).toBe(false)
  expect(MARK.notPickedUp).toBe('#ff7b54')
  expect(MARK.drill).toBe('#ffe66b')
})

test('STORY-R34 on m06n the way out is a climb lane: violet rails up the field from its mouth, with chevrons, and no wormhole', () => {
  const g = game({ state: 'play', time: 10, clock: 3 })
  g.wormhole = { x: 200, y: 300, r: 50, lane: true }
  const a = recorder(); drawClimbLane(a.ctx, g, g.wormhole)
  expect(a.calls.some(c => c.name === 'createRadialGradient')).toBe(false)
  const rails = a.calls.filter(c => c.name === 'moveTo' && c.args[1] === 350).map(c => c.args[0])
  expect(rails).toEqual([150, 250])   // 50 either side of its centre, from the foot of the circle it is taken in
  expect(a.calls.filter(c => c.name === 'stroke').length).toBeGreaterThan(2)   // the rails and the chevrons
})

test('STORY-R35 on m06n the arc has the climb lane\'s mark where a wormhole\'s ring would be: a chevron for each window, dim from the start and lit as the lap ends', () => {
  const g = game({ state: 'play', time: 10 })
  g.wormhole = { x: 200, y: 100, r: 34 }
  const ring = (calls: Call[]): boolean => calls.some(c => c.name === 'arc' && c.args[2] === 5.5 * g.U)
  const plain = recorder(); drawOrbit(plain.ctx, g, orbit({ sinceLap: 10 }))
  expect(ring(plain.calls)).toBe(true)
  const esc = { windows: 1, of: 3, missed: 1, open: false, sinceOpened: 9, call: null }
  const m06 = recorder(); drawOrbit(m06.ctx, g, orbit({ sinceLap: 10 }), esc)
  expect(ring(m06.calls)).toBe(false)
  expect(m06.calls.filter(c => c.name === 'stroke' && c.strokeStyle === '#b48cff').length).toBe(4)   // the rails, and three chevrons
  expect(laneRest(0)).toBeCloseTo(0.45)
  expect(laneRest(LAP_END)).toBe(1)
})

test('STORY-R36 the miners\' call at an escape window shows in flight under the HUD for 3.5 s from the window opening, then not', () => {
  const g = game({ state: 'play', time: 10 })
  const call = { sender: 'MINER, m06n', lines: ["Twice round. It's getting past us. Go."] }
  const flight = (sinceOpened: number) => ({ moon: 'm06n', still: 3, aboard: 4, seats: 8, captainAboard: true, escape: { windows: 2, of: 3, missed: 1, open: true, sinceOpened, call } })
  const a = recorder(); drawHud(a.ctx, g, { flight: flight(1) })
  expect(a.texts()).toContain('MINER, m06n')
  expect(a.texts()).toContain("Twice round. It's getting past us. Go.")
  const b = recorder(); drawHud(b.ctx, g, { flight: flight(CALL_SHOWN + 0.1) })
  expect(b.texts()).not.toContain('MINER, m06n')
})

test('STORY-R37 the drift: the next Lantern\'s ring fills while its blocks are read and is full on a yes; on a no it passes out of reach before its ring has filled; a later window lights a shorter stretch', () => {
  const yes = { window: 1, pickedUp: true }, no = { window: 1, pickedUp: false }
  expect(driftAt(yes, 2, 1, null).lantern).toBeNull()                 // before the next ship speaks, no Lantern
  expect(driftAt(yes, 4, 0.5, null).ring).toBeGreaterThan(0)
  expect(driftAt(yes, 4, 0.5, null).ring).toBeLessThan(1)
  expect(driftAt(yes, 6, 1, 0).ring).toBe(1)
  expect(driftAt(yes, 6, 1, 0.1).yes).toBe(true)
  expect(driftAt(yes, 6, 1, 0.1).done).toBe(false)
  expect(driftAt(yes, 6, 1, 3).into).toBe(1)                          // the boat has gone into the wormhole
  expect(driftAt(yes, 6, 1, 3).done).toBe(true)
  let most = 0
  for (let t = 0; t < 8; t += 0.05) most = Math.max(most, driftAt(no, 2, 1, t).ring)
  expect(most).toBeGreaterThan(0.3)
  expect(most).toBeLessThan(1)
  expect(driftAt(no, 2, 1, 8).done).toBe(true)
  const len = (w: number) => reachOf(w).x1 - reachOf(w).x0
  expect(len(1)).toBeGreaterThan(len(2))
  expect(len(2)).toBeGreaterThan(len(3))
})

test('STORY-R38 the drift screen: no moon\'s name, the next ship\'s blocks set 14 further in than the hero\'s, and the prompt only once its picture has played out', () => {
  const g = game({ clock: 1 })
  const tx = (sender: string, next: boolean): TransmissionView => ({ sender, voice: 'pilot', faint: false, lines: ['We answer.'], typed: 10, next })
  const v = screen({ chain: { named: [0, 1, 2, 3, 4, 5, 6], current: 6, passed: [] }, title: 'm06n', transmissions: [tx('CAPTAIN', false), tx('PILOT', true)], drift: { window: 2, pickedUp: false, boat: 2, aboard: 4 } })
  const a = recorder(); drawStoryScreen(a.ctx, g, v)
  expect(a.texts()).not.toContain('m06n')
  const x = (name: string) => a.calls.find(c => c.name === 'fillText' && c.args[0] === name)!.args[1] as number
  expect(x('PILOT') - x('CAPTAIN')).toBe(14 * g.U)
  expect(a.texts()).toContain('HIGHWAY · TO EARTH')
  // all typed: the next Lantern still has to pass, so no prompt yet; once it has, the prompt
  const done = { ...v, tapToContinue: true }
  const b = recorder(); drawStoryScreen(b.ctx, g, done)
  expect(b.texts()).not.toContain('TAP TO CONTINUE')
  g.clock += 10
  const c = recorder(); drawStoryScreen(c.ctx, g, done)
  expect(c.texts()).toContain('TAP TO CONTINUE')
})

test('STORY-R39 the climb lane warns before it comes in: while its mouth is above the field its rails stand as stubs on the top edge where it will enter, gone once it is well in', () => {
  const g = game({ state: 'play', time: 10, clock: 3 })
  const stubs = (y: number): number => {
    const a = recorder(); drawClimbLane(a.ctx, g, { x: 200, y, r: 50, lane: true })
    return a.calls.filter(c => c.name === 'moveTo' && c.args[1] === 0 && (c.args[0] === 150 || c.args[0] === 250)).length
  }
  expect(stubs(-300)).toBe(2)            // far above the field: only the warning
  expect(stubs(-80)).toBe(2)
  expect(stubs(LANE_AHEAD_GONE + 10)).toBe(0)   // its mouth well into the field: the lane itself, no warning
})

test('STORY-R40 the miners\' call has only a faint backing, so the climb lane shows through it, and its letters are edged in black', () => {
  const g = game({ state: 'play', time: 10 })
  const flight = { moon: 'm06n', still: 3, aboard: 4, seats: 8, captainAboard: true, escape: { windows: 1, of: 3, missed: 0, open: true, sinceOpened: 1, call: { sender: 'MINER, m06n', lines: ['Go now.'] } } }
  const a = recorder(); drawHud(a.ctx, g, { flight })
  expect(CALL_BACKING).toBeLessThanOrEqual(0.3)
  expect(a.calls.some(c => c.name === 'strokeText' && c.args[0] === 'Go now.' && c.strokeStyle === '#000000')).toBe(true)
})

test('STORY-R41 the drift says TAP under a block that is fully typed and waits for a tap, not while it types, and not once everything is shown', () => {
  const g = game({ clock: 1 })
  const tx = (typed: number): TransmissionView => ({ sender: 'CAPTAIN', voice: 'pilot', faint: false, lines: ['We answer.'], typed })
  const v = (typed: number, all: boolean) => screen({ chain: null, title: 'm06n', transmissions: [tx(typed)], tapToContinue: all, drift: { window: 1, pickedUp: true, boat: 2, aboard: 4 } })
  const tap = (s: StoryScreenView): boolean => { const a = recorder(); drawStoryScreen(a.ctx, g, s); return a.texts().includes('TAP ▸') }
  expect(tap(v(10, false))).toBe(true)
  expect(tap(v(4, false))).toBe(false)
  expect(tap(v(10, true))).toBe(false)
})

test('STORY-R42 the next Lantern on the drift comes home full, its people drawn in its places, not empty with its ore', () => {
  const g = game({ clock: 1 })
  const tx = (sender: string): TransmissionView => ({ sender, voice: 'pilot', faint: false, lines: ['Lightboat.'], typed: 10, next: true })
  const v = screen({ chain: null, title: 'm06n', transmissions: [tx('MINER'), tx('CAPTAIN'), tx('LANTERN'), tx('PILOT')], drift: { window: 1, pickedUp: true, boat: 2, aboard: 4 } })
  const a = recorder(); drawStoryScreen(a.ctx, g, v)
  const green = a.calls.filter(c => c.name === 'fill' && c.fillStyle === '#5dffa0').length
  expect(green).toBeGreaterThanOrEqual(70)
})

test('STORY-R43 while the climb lane is still above the field, its mark on the arc stands lit at the lap\'s end, not past the arc\'s end unseen', () => {
  const g = game({ state: 'play', time: 10 })
  g.wormhole = { x: 200, y: -300, r: 50, lane: true }
  const esc = { windows: 1, of: 3, missed: 0, open: true, sinceOpened: 0.5, call: null }
  const a = recorder(); drawOrbit(a.ctx, g, orbit({ at: 0.99, laps: 1, sinceLap: 0.5 }), esc)
  const end = orbitPoint(g, LAP_END)
  const at = a.calls.filter(c => c.name === 'translate').map(c => c.args)
  expect(at).toContainEqual([end.x, end.y])
  expect(a.calls.filter(c => c.name === 'stroke' && c.strokeStyle === '#b48cff').length).toBe(4)   // the rails and three chevrons
})
