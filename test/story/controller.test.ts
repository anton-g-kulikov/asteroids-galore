import { expect, test } from 'vitest'
import { FEEL, KEYS_PER_SECOND, createStoryController, savedMoon, type StoryController } from '../../src/story/controller'
import { LAMPS_KEY, STORY_KEY } from '../../src/story/progress'

function store(init: Record<string, string> = {}) {
  const data = new Map(Object.entries(init))
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) }
}
const make = (st = store(), rand = () => 0.99) => ({ c: createStoryController({ store: st, callsign: () => 'COSMIC OTTER 42', rand }), st })
const tick = (c: StoryController, seconds: number) => { for (let i = 0; i < seconds * 60; i++) c.tick(1 / 60) }
/** Reads a screen to its end: every tap shows the rest of the one typing, or the next. */
const readAll = (c: StoryController) => { for (let i = 0; i < 40 && !(c.screenView()?.tapToContinue || c.screenView()?.choice); i++) c.tap() }
const holdFor = (c: StoryController, side: 'left' | 'right' | 1 | 2 | 3, seconds = FEEL.holdSeconds + 0.05) => { c.hold(side); tick(c, seconds) }
/** Past the opening's three cards, to the briefing. */
const pastOpening = (c: StoryController) => { for (let i = 0; i < 3; i++) { readAll(c); c.tap() } }
/** Past the opening, the briefing and the picker, into the first flight (in the four unless told). */
const toFirstFlight = (c: StoryController, boat: 1 | 2 | 3 = 1) => { pastOpening(c); readAll(c); c.tap(); holdFor(c, boat) }

test('STORY-C01 a story opens on three cards, each its own screen with no chain, title or people and no call; then the briefing', () => {
  const { c } = make()
  for (const year of ['2047', '3022', null]) {
    const v = c.screenView()!
    expect([v.chain, v.title, v.people, v.lantern, v.transmissions.length, v.transmissions[0].sender]).toEqual([null, '', null, null, 1, null])
    expect(v.transmissions[0].lines[0]).toEqual(year ? `# ${year}` : expect.stringMatching(/^A Lantern flies itself/))
    expect(c.takeEvents()).toEqual([])                                      // a card makes no call
    readAll(c)
    expect(c.screenView()!.transmissions[0].typed).toBe(c.screenView()!.transmissions[0].lines.join('').length - (year ? 2 * (year === '2047' ? 3 : 1) : 0))   // the year's mark is not typed
    expect(c.takeEvents()).toEqual([])                                      // nor a channel to close
    c.tap()
  }
  expect([c.screenView()!.chain?.named, c.screenView()!.title]).toEqual([[0], 'm00n'])
})

test('STORY-C01b the briefing types out after its call, a tap finishes a transmission and the next brings the next; then the first flight', () => {
  const { c } = make()
  pastOpening(c)
  const v0 = c.screenView()!
  expect([c.mode, v0.transmissions.length, v0.transmissions[0].typed, v0.chain?.named]).toEqual(['screen', 1, 0, [0]])
  expect(c.takeEvents()).toEqual([{ kind: 'call', voice: 'lantern', faint: false }])
  tick(c, FEEL.callDelay + 0.5)
  const typed = c.screenView()!.transmissions[0].typed
  expect(typed).toBeGreaterThan(20); expect(typed).toBeLessThan(40)              // about 60 a second after the 0.3 s call
  c.tap()
  expect(c.screenView()!.transmissions[0].typed).toBe(c.screenView()!.transmissions[0].lines.join('').length)
  readAll(c)                                                                                // the Lantern and the Pilot, the Lantern's three boats last
  expect(c.screenView()!.transmissions.map(t => t.sender)).toEqual(['LANTERN', 'PILOT', 'LANTERN', 'PILOT', 'LANTERN', 'PILOT', 'LANTERN', 'LANTERN', 'LANTERN'])
  expect(c.takeEvents().filter(e => e.kind === 'call')).toContainEqual({ kind: 'call', voice: 'pilot', faint: false })
  expect(c.screenView()!.tapToContinue).toBe(true)
  c.tap()
  expect([c.mode, c.pickerView()!.boats.map(b => b.ship)]).toEqual(['picker', [1, 2, 3]])   // all three ready: the boat for m00n first
  holdFor(c, 1)
  expect(c.mode).toBe('flight')
  expect(c.takeTrip()).toMatchObject({ level: 1, people: 6, boat: 1, isReturn: false })
})

test('STORY-C02 after a trip: the story\'s lines, then the stop with the choice; holding a side for the hold time decides, letting go early does not', () => {
  const { c } = make()
  toFirstFlight(c)
  c.tripEnded({ picked: 4, destroyed: false, shieldsLeft: 2 })
  expect(c.screenView()!.transmissions[0].sender).toBe('MINER 0117, m00n')
  readAll(c); c.tap()
  const stop = c.screenView()!
  expect(stop.people).toEqual({ aboard: 4, still: 2, lost: 0 })
  expect(stop.counts).toMatchObject({ lantern: 4, room: 36, still: 2 })
  expect(stop.choice).toMatchObject({ left: ['GO BACK', 'FOR 2'], right: ['GO ON', 'TO m01n'], held: null })
  c.takeEvents()
  c.hold('left'); tick(c, 0.6)
  expect(c.screenView()!.choice).toMatchObject({ held: 'left', progress: expect.closeTo(0.5, 1) })
  c.release()
  expect(c.screenView()!.choice!.held).toBeNull()
  expect(c.takeEvents().map(e => e.kind)).toEqual(['holdStart', 'holdCancel'])
  holdFor(c, 'left')
  expect(c.mode).toBe('picker')                                            // the picker before every flight, a flight back too
  expect(c.takeEvents()).toContainEqual({ kind: 'chosen', heavy: false })
  expect(c.screenView()!.transmissions.map(t => [t.sender, t.lines])).toEqual([['LANTERN', ['Which boat do you want to send? I can recharge its shields first. Each recharge takes light0re from the cargo.']]])
  expect(c.pickerView()).toMatchObject({ boats: [{ ship: 1, shields: 2, recharge: 'offered' }, { ship: 2, shields: 3, recharge: null }, { ship: 3, shields: 3, recharge: null }], ore: { load: 38, kept: 4 }, held: null, recharging: null })
  c.holdRecharge(2)                                                        // full: nothing to hold
  expect(c.pickerView()!.recharging).toBeNull()
  c.holdRecharge(1); tick(c, 0.6)
  expect(c.pickerView()).toMatchObject({ recharging: 1, held: null, progress: expect.closeTo(0.5, 1) })
  c.release()
  expect(c.state.ore).toBe(38)                                              // let go early: nothing spent
  c.holdRecharge(1); tick(c, FEEL.holdSeconds + 0.05)
  expect([c.mode, c.state.ore, c.state.oreSpent, c.pickerView()!.boats[0]]).toEqual(['picker', 37, 1, { ship: 1, lost: false, shields: 3, recharge: null }])
  holdFor(c, 1)
  expect(c.mode).toBe('flight')
  expect(c.takeTrip()).toMatchObject({ isReturn: true, people: 2, shields: 3 })   // recharged, for 1 light0re
})

test('STORY-C03 the story is kept on the device between screens and resumed where it was; the start screen shows its moon', () => {
  const st = store()
  const { c } = make(st)
  toFirstFlight(c)
  c.tripEnded({ picked: 4, destroyed: false, shieldsLeft: 2 })
  readAll(c); c.tap()
  expect(savedMoon(st)).toBe('m00n')
  const again = make(st).c
  expect([again.mode, again.screenView()!.choice]).toEqual(['screen', expect.objectContaining({ left: ['GO BACK', 'FOR 2'] })])
  expect(savedMoon(store())).toBeNull()
})

test('STORY-C04 closing the app in mission 06 is no second try: the story resumes at its end, Lost at the Heart', () => {
  const st = store()
  const { c } = make(st)
  const s = { ...c.state, phase: 'flying', moon: 6, m06Committed: true, boat: 3, boats: ['ready', 'ready', 'ready'], named: [0, 1, 2, 3, 4, 5, 6], oreAboard: false }
  st.setItem(STORY_KEY, JSON.stringify(s))
  const again = make(st).c
  expect([again.mode, again.state.ending]).toEqual(['manifest', 'lostAtTheHeart'])
  expect(st.data.has(STORY_KEY)).toBe(false)                          // the story is over
})

test('STORY-C05 the manifest: counts appear one by one, then the lamp; the lamps are kept between stories and nothing else is', () => {
  const st = store()
  const { c } = make(st)
  const s = { ...c.state, phase: 'lanternChoice', moon: 5, oreAboard: false, saved: [6, 7, 11, 12, 16, 18, 0], named: [0, 1, 2, 3, 4, 5, 6], first: 0 }
  st.setItem(STORY_KEY, JSON.stringify(s))
  const d = make(st).c
  readAll(d)
  holdFor(d, 'left')
  expect(d.screenView()!.title).toBe('A FULL SHIP')
  readAll(d); d.tap()
  expect(d.mode).toBe('manifest')
  d.takeEvents()
  expect(d.manifestView()!.countsShown).toBe(0)
  tick(d, FEEL.countGap + 0.05)
  expect(d.manifestView()!.countsShown).toBe(1)
  tick(d, FEEL.countGap * 4)
  const v = d.manifestView()!
  expect(v.lamps.find(l => l.justReached)!.lit).toBe(true)
  // on Earth (70), m06n's 8 left behind, its 12 holding the drill, the dead silent (none), then the lamp
  expect(d.takeEvents().map(e => e.kind)).toEqual(['count', 'count', 'count', 'lamp'])
  expect(JSON.parse(st.data.get(LAMPS_KEY)!)).toEqual(['fullShip'])
  expect(st.data.has(STORY_KEY)).toBe(false)
  d.tap()
  expect(d.mode).toBe('done')
})

test('STORY-C06 under the boat picker only the last transmission of the screen before stands, so the boat cards never cover the lines', () => {
  const st = store()
  const { c } = make(st)
  const s = { ...c.state, phase: 'lanternChoice', moon: 5, oreAboard: false, saved: [6, 7, 11, 12, 16, 10, 0], boats: ['ready', 'ready', 'ready'], named: [0, 1, 2, 3, 4, 5, 6], first: 0 }
  st.setItem(STORY_KEY, JSON.stringify(s))
  const d = make(st).c
  readAll(d); holdFor(d, 'right')                                     // stay with the last boat
  readAll(d)
  expect(d.screenView()!.transmissions.map(t => t.sender)).toEqual(['CAPTAIN', 'LANTERN', 'CAPTAIN', 'LANTERN', 'LANTERN', 'LANTERN'])
  d.tap()
  expect(d.mode).toBe('picker')
  const under = d.screenView()!
  expect(under.transmissions.map(t => t.lines[0])).toEqual(['Choose the boat that stays. The others go home with the ship.'])
  expect([under.choice, under.tapToContinue]).toEqual([null, false])
  expect(d.pickerView()!.captainAboard).toBe(true)
  // going back after a lost boat: the picker over the stop screen shows no Lantern or counts, but the moon's people under its name
  const { c: e } = make()
  toFirstFlight(e, 3)
  e.tripEnded({ picked: 0, destroyed: true, shieldsLeft: 0 })
  readAll(e); e.tap()
  expect(e.screenView()!.lantern).not.toBeNull()                      // the stop itself shows the Lantern
  holdFor(e, 'left')
  expect(e.mode).toBe('picker')
  expect([e.screenView()!.lantern, e.screenView()!.counts]).toEqual([null, null])
  expect(e.screenView()!.people).toEqual({ aboard: 0, still: 6, lost: 0 })   // nobody was aboard the wrecked boat
})

test('STORY-C07 the moon\'s people stand under its name on every screen of a moon, those lost in wrecked boats included; not on an ending', () => {
  const { c } = make()
  expect(c.screenView()!.people).toBeNull()                                   // the opening stands before any moon
  pastOpening(c)
  expect(c.screenView()!.people).toEqual({ aboard: 0, still: 6, lost: 0 })   // the briefing at m00n: everyone still there
  toFirstFlight(c)
  c.tripEnded({ picked: 3, destroyed: true, shieldsLeft: 0 })                 // three aboard a wrecked boat
  expect(c.screenView()!.people).toEqual({ aboard: 0, still: 3, lost: 3 })   // the lines after the trip, before the stop
  readAll(c); c.tap()
  expect(c.screenView()!.people).toEqual({ aboard: 0, still: 3, lost: 3 })   // the stop
  const st = store()
  st.setItem(STORY_KEY, JSON.stringify({ ...make().c.state, phase: 'lanternChoice', moon: 5, oreAboard: false, saved: [6, 7, 11, 12, 16, 18, 0], named: [0, 1, 2, 3, 4, 5, 6], first: 0 }))
  const d = make(st).c
  readAll(d)
  expect(d.screenView()!.people).toEqual({ aboard: 18, still: 0, lost: 0 })  // the choice at m05n
  holdFor(d, 'left')
  expect([d.screenView()!.title, d.screenView()!.people]).toEqual(['A FULL SHIP', null])   // an ending: no moon, no row
})

test('STORY-C10 the chain knows how each moon behind was left: everyone brought out or not; on an ending, the moon it ended at too', () => {
  const { c } = make()
  pastOpening(c)
  expect(c.screenView()!.chain).toEqual({ named: [0], current: 0, passed: [] })   // the briefing: no moon behind yet
  const st = store()
  st.setItem(STORY_KEY, JSON.stringify({ ...make().c.state, phase: 'lanternChoice', moon: 5, oreAboard: false, saved: [6, 7, 9, 12, 16, 18, 0], named: [0, 1, 2, 3, 4, 5, 6], first: 0 }))
  const d = make(st).c
  readAll(d)
  expect(d.screenView()!.chain!.passed).toEqual(['everyone', 'everyone', 'notEveryone', 'everyone', 'everyone'])   // two left on m02n
  holdFor(d, 'left')
  expect(d.screenView()!.chain).toMatchObject({ current: null, passed: ['everyone', 'everyone', 'notEveryone', 'everyone', 'everyone', 'everyone'] })
})

test('STORY-C08 the typewriter: keys while a transmission or a card types, none over spaces, no faster than 24 a second; a tap that finishes the typing stops them', () => {
  const { c } = make()
  c.takeEvents()
  const keys = () => c.takeEvents().filter(e => e.kind === 'key')
  tick(c, FEEL.callDelay)                                                    // nothing typed before the call's delay
  expect(keys()).toEqual([])
  tick(c, 1)
  const card = keys()
  expect(card.length).toBeGreaterThanOrEqual(15); expect(card.length).toBeLessThanOrEqual(KEYS_PER_SECOND)   // a key every third frame at 60 a second: 20
  expect(card[0]).toEqual({ kind: 'key', voice: 'card', faint: false })
  c.tap()                                                                    // the rest of the card at once: no keys for it
  tick(c, 1)
  expect(keys()).toEqual([])
  pastOpening(c)
  c.takeEvents()
  tick(c, FEEL.callDelay + 0.5)
  expect(keys()[0]).toEqual({ kind: 'key', voice: 'lantern', faint: false })
  // over spaces no key: a transmission of words and spaces strikes fewer keys than it types characters
  const st = store()
  st.setItem(STORY_KEY, JSON.stringify({ ...c.state, phase: 'leaving', moon: 4, oreAboard: false, saved: [6, 7, 11, 12, 16, 0, 0], named: [0, 1, 2, 3, 4, 5, 6] }))
  const d = make(st).c
  d.tap(); d.tap(); d.takeEvents()                                          // past the Lantern's stand-in to the faint voice from m06n
  expect([d.screenView()!.transmissions.at(-1)!.faint, d.screenView()!.transmissions.at(-1)!.typed]).toEqual([true, 0])
  tick(d, 0.5)
  const faint = d.takeEvents().filter(e => e.kind === 'key')
  expect(faint[0]).toEqual({ kind: 'key', voice: 'miner', faint: true })
  const typedChars = d.screenView()!.transmissions.at(-1)!.typed
  const letters = d.screenView()!.transmissions.at(-1)!.lines.join('').slice(0, typedChars).replace(/\s/g, '').length
  expect(faint.length).toBeLessThanOrEqual(letters)
})

test('STORY-C09 the same speaker straight after itself has no call and no wait: its typing (and keys) start at once; another speaker, or a new screen, calls again', () => {
  const { c } = make()
  pastOpening(c)
  const shown = () => c.screenView()!.transmissions
  while (shown().length < 7 || shown()[6].typed < shown()[6].lines.join('').length) c.tap()   // the briefing to its seventh, the Lantern, typed
  c.takeEvents()
  c.tap()                                                                    // the eighth: the Lantern again
  expect([shown().length, shown()[7].sender]).toEqual([8, 'LANTERN'])
  expect(c.takeEvents()).toEqual([])
  c.tick(1 / 60)
  expect(shown()[7].typed).toBeGreaterThan(0)                                // no 0.3 s wait
  expect(c.takeEvents()).toContainEqual({ kind: 'key', voice: 'lantern', faint: false })
  const { c: d } = make()
  pastOpening(d)
  d.tap(); d.takeEvents(); d.tap()                                           // the Lantern, then the Pilot: a call
  expect(d.takeEvents()).toEqual([{ kind: 'call', voice: 'pilot', faint: false }])
  d.tick(1 / 60)
  expect(d.screenView()!.transmissions[1].typed).toBe(0)                     // and the wait before typing
})

test('STORY-C11 m06n: the boat that got out drifts on a screen of its own, with its window and the answer; picked up, the ending follows, not picked up, the manifest alone and silent', () => {
  const at06 = (pickup: number) => {
    const st = store()
    const s = { ...make().c.state, phase: 'picker', moon: 6, m06Committed: true, boat: 3, boats: ['ready', 'ready', 'ready'], named: [0, 1, 2, 3, 4, 5, 6], oreAboard: false, saved: [6, 7, 11, 12, 16, 18, 0] }
    st.setItem(STORY_KEY, JSON.stringify(s))
    const c = createStoryController({ store: st, callsign: () => 'COSMIC OTTER 42', rand: () => 0.99, pickupRand: () => pickup })
    holdFor(c, 3)
    const t = c.takeTrip()!
    expect([c.mode, t.people, t.escapeWindows]).toEqual(['flight', 8, 3])   // 8 of m06n's 20 can be reached; three windows
    c.tripEnded({ picked: 5, destroyed: false, shieldsLeft: 1, window: 2 })
    return c
  }
  const yes = at06(0)
  expect([yes.mode, yes.screenView()!.drift, yes.screenView()!.people]).toEqual(['screen', { window: 2, pickedUp: true, boat: 3, aboard: 5 }, null])   // the boat that flew and the people in it, for the picture
  readAll(yes); yes.tap()
  expect([yes.mode, yes.screenView()!.title, yes.screenView()!.drift]).toEqual(['screen', 'HOME', null])
  const no = at06(0.99)
  expect([no.screenView()!.drift, no.state.ending]).toEqual([{ window: 2, pickedUp: false, boat: 3, aboard: 5 }, 'noAnswer'])
  readAll(no); no.tap(); no.takeEvents()
  expect(no.mode).toBe('manifest')
  tick(no, FEEL.countGap * 8)
  expect(no.takeEvents()).toEqual([])                                 // no counts sounded and no lamp: the Captain is dead
})

test('STORY-C12 a story saved before m06n\'s escape resumes where it was, with no escape yet', () => {
  const st = store()
  const old: Record<string, unknown> = { ...make().c.state, phase: 'picker', moon: 4, oreAboard: false, saved: [6, 7, 11, 12, 0, 0, 0], named: [0, 1, 2, 3, 4] }
  delete old.escape
  st.setItem(STORY_KEY, JSON.stringify(old))
  const c = make(st).c
  expect([c.mode, c.state.moon, c.state.escape]).toEqual(['picker', 4, null])
})
