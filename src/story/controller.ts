// Runs a story from screen to screen: typing the transmissions, a tap to read on, a hold to
// choose, the flights, the boat picker and the manifest. It knows nothing of drawing or of the
// page: main.ts feeds it time, taps, holds and the end of each flight, and draws the views it
// gives back. Story chance uses `rand`, never the run's seeded numbers.

import { ENDING_NAMES, OPENING_CARDS, briefing, drift, ending, lanternChoice, lastBoatLost, leaving, moonName, opening, oreChoice, oreDropped, pickerLine, stayed, stop, txLength, typedText, type Screen, type Tx } from './lines'
import { manifestFor } from './manifest'
import { MOON_PEOPLE, ORE_KEPT, boatSeats } from './numbers'
import { loadLamps, loadStory, saveLamps, saveStory, clearStory, type Store } from './progress'
import {
  afterLeaving, canGoBack, canRecharge, chooseLantern, chooseOre, endTrip, goBack, goOn, heard, lanternAboard, lanternRoom, newStory, oreToSpare, pickBoat, readyBoats, recharge,
  startFlying, still, tripSetup,
  type Boat, type Ending, type StoryState,
} from './story'
import type { ChoiceView, LanternView, ManifestView, MoonOutcome, PickerView, StoryFlightView, StoryScreenView, Voice } from './view'

/** How the screens feel: the owner wants both tried on a phone (the dev control changes them). */
export const FEEL = { typingPerSecond: 60, holdSeconds: 1.2, callDelay: 0.3, countGap: 0.9 }
/** The typewriter (the owner, 2026-12-05: "Send like this"): at most 24 keys a second, one only once a letter that is not a space has been typed since the last. */
export const KEYS_PER_SECOND = 24

type Choice = 'backOrOn' | 'ore' | 'lantern'
type Kind = 'opening' | 'briefing' | 'afterTrip' | 'stop' | 'lastBoatLost' | 'leaving' | 'ore' | 'oreDropped' | 'lantern' | 'stayed' | 'drift' | 'ending'

interface ScreenState {
  kind: Kind
  txs: Tx[]
  shown: number          // transmissions shown so far, the last of them typing
  typed: number          // characters typed of the last shown
  sinceCall: number      // seconds since the last one's sender appeared
  choice: Choice | null
  /** On the opening: which of its cards, 0 to 2. */
  card: number
  /** The typewriter: seconds since the last key, and letters (not spaces) typed since it. */
  sinceKey: number
  unkeyed: number
}

/** What happened, for the sounds. */
export type StoryEvent =
  /** A transmission's sender appears (a card has none, and makes no call). */
  | { kind: 'call'; voice: Voice; faint: boolean }
  /** A transmission (not a card) is typed out. */
  | { kind: 'typingDone' }
  /** A key of the typewriter, while a transmission or a card types (a card has no voice of its own). */
  | { kind: 'key'; voice: Voice | 'card'; faint: boolean }
  | { kind: 'holdStart' }
  | { kind: 'holdCancel' }
  | { kind: 'chosen'; heavy: boolean }
  | { kind: 'count'; mark: ManifestView['counts'][number]['mark'] }
  | { kind: 'lamp' }

/** What main.ts should be doing now. */
export type Mode = 'screen' | 'flight' | 'picker' | 'manifest' | 'done'

const chars = txLength
const call = (t: Tx | undefined): StoryEvent[] => t && t.sender !== null ? [{ kind: 'call', voice: t.voice, faint: t.faint }] : []
/** Who is speaking, for a speaker who follows itself: the Pilot and the Captain are one, two miners are two; a card is nobody. */
const speaker = (t: Tx | undefined): string | null => !t || t.sender === null ? null : `${t.next ? 'NEXT ' : ''}${t.voice === 'pilot' ? 'PILOT' : t.sender}`
const typed = (t: Tx): StoryEvent[] => t.sender !== null ? [{ kind: 'typingDone' }] : []
/** The moons behind, for the chain: everyone brought out of each, or not. On an ending, the moon it ended at too. */
const passedMoons = (s: StoryState, ended: boolean): MoonOutcome[] =>
  s.saved.slice(0, ended ? s.moon + 1 : s.moon).map((n, m) => n >= MOON_PEOPLE[m] ? 'everyone' : 'notEveryone')

export interface StoryController {
  readonly mode: Mode
  readonly state: StoryState
  /** A flight to start now (main.ts calls startStoryTrip with it), or null. Read once. */
  takeTrip(): ReturnType<typeof tripSetup> | null
  tick(dt: number): void
  tap(): void
  /** A side (or a boat in the picker) is pressed or let go. */
  hold(side: 'left' | 'right' | Boat): void
  /** In the picker: a boat's recharge is pressed (let go with `release`). Held to the end, it costs 1 light0re and fills the boat's shields. */
  holdRecharge(boat: Boat): void
  release(): void
  /** A flight has ended. On m06n `window` is the escape window the boat got out through (0 or absent if it did not). */
  tripEnded(result: { picked: number; destroyed: boolean; shieldsLeft: number; stuck?: boolean; window?: number }): void
  screenView(): StoryScreenView | null
  pickerView(): PickerView | null
  manifestView(): ManifestView | null
  flightView(aboard: number): StoryFlightView
  /** The moon the story is at, for the start screen's `STORY · m02n`; null before it starts. */
  takeEvents(): StoryEvent[]
}

/** The moon a saved story is at, for the start screen. */
export const savedMoon = (store: Store | null): string | null => { const s = loadStory(store); return s && s.phase !== 'briefing' ? moonName(s.moon) : null }

export function createStoryController(opts: {
  store: Store | null; callsign: () => string; rand: () => number
  /** The next Lantern's pickup after m06n's escape; `rand` when not given (the dev control can force it). */
  pickupRand?: () => number
  /** A dev story: never saved, never overwrites the player's, and mission 06's one-try rule does not hold. */
  dev?: boolean
  /** Where a dev story starts; with `afterTrip`, a stop shows the story's lines for the trip first. */
  initial?: StoryState; afterTrip?: boolean
}): StoryController {
  const { store, rand } = opts
  let s: StoryState = opts.initial ?? loadStory(store) ?? newStory()
  let mode: Mode = 'screen'
  let screen: ScreenState | null = null
  let trip: ReturnType<typeof tripSetup> | null = null
  let holding: { side: 'left' | 'right' | Boat; time: number; recharge?: boolean } | null = null
  let manifest = { countsShown: 0, time: 0, lampLit: false, lamps: loadLamps(store) }
  const events: StoryEvent[] = []

  const save = () => { if (!opts.dev) saveStory(store, s) }
  const show = (kind: Kind, sc: Screen, choice: Choice | null = null, card = 0) => {
    s = heard(s, sc.heard)
    screen = { kind, txs: sc.transmissions, shown: sc.transmissions.length ? 1 : 0, typed: 0, sinceCall: 0, choice, card, sinceKey: Infinity, unkeyed: 0 }
    events.push(...call(screen.txs[0]))
    mode = 'screen'
    save()
  }
  /** One of the opening's cards: every story starts with them, a story resumed on its briefing too. */
  const showOpening = (card: number) => show('opening', { transmissions: [opening(card)], heard: {} }, null, card)
  const fly = () => { trip = tripSetup(s); mode = 'flight'; save() }
  const toManifest = () => {
    mode = 'manifest'; manifest = { ...manifest, countsShown: 0, time: 0, lampLit: false }
    if (!manifest.lamps.includes(s.ending!)) manifest.lamps = [...manifest.lamps, s.ending!]
    if (!opts.dev) { saveLamps(store, manifest.lamps); clearStory(store) }
  }
  const toEnding = () => {
    if (silent()) { toManifest(); return }   // no story screen and no title: the manifest alone
    show('ending', ending(s, opts.callsign()))
  }
  const callsign = () => opts.callsign()

  /** Endings with no card and no voice: the Captain is dead, and the manifest comes up alone. */
  const silent = () => s.ending === 'lostAtTheHeart' || s.ending === 'noAnswer'
  /** Where the story goes after the phase it is in now. */
  function enter() {
    switch (s.phase) {
      case 'briefing': showOpening(0); break
      case 'flying':
        // closing the app in mission 06 cannot buy a second try: the boat did not come out
        if (s.moon === 6 && trip === null && s.m06Committed && loadedMidFlight && !opts.dev) { s = endTrip(s, { picked: 0, destroyed: true, shieldsLeft: 0 }, rand); toEnding(); break }
        fly(); break
      case 'stop':
        if (opts.afterTrip && s.lastTrip) show('afterTrip', stop(s, callsign()))
        else show('stop', { transmissions: [], heard: {} }, canGoBack(s) ? 'backOrOn' : null)
        break
      case 'leaving': show('leaving', leaving(s, callsign())); break
      case 'oreChoice': show('ore', oreChoice(s, callsign()), 'ore'); break
      case 'lanternChoice': show('lantern', lanternChoice(s, callsign()), 'lantern'); break
      case 'picker': mode = 'picker'; save(); break
      case 'ending': toEnding(); break
    }
  }
  const loadedMidFlight = s.phase === 'flying'
  enter()

  const allShown = () => !!screen && screen.shown >= screen.txs.length && (screen.txs.length === 0 || screen.typed >= chars(screen.txs[screen.shown - 1]))

  function choose(side: 'left' | 'right') {
    const c = screen!.choice!
    events.push({ kind: 'chosen', heavy: c !== 'backOrOn' })
    if (c === 'backOrOn') { if (side === 'left') { s = goBack(s); if (s.phase === 'picker') { mode = 'picker'; save() } else fly() } else { s = goOn(s); show('leaving', leaving(s, callsign())) } }
    else if (c === 'ore') { s = chooseOre(s, side === 'left' ? 'home' : 'drop', rand); if (side === 'left') toEnding(); else show('oreDropped', oreDropped(s, callsign())) }
    else { s = chooseLantern(s, side === 'left' ? 'home' : 'stay'); if (side === 'left') toEnding(); else show('stayed', stayed(s, callsign())) }
  }

  /** TAP TO CONTINUE on a screen with no choice. */
  function next() {
    const k = screen!.kind
    if (k === 'opening') { if (screen!.card < OPENING_CARDS - 1) showOpening(screen!.card + 1); else show('briefing', briefing(s, callsign())) }
    else if (k === 'briefing') { s = startFlying(s); if (s.phase === 'picker') { mode = 'picker'; save() } else fly() }
    else if (k === 'afterTrip') show('stop', { transmissions: [], heard: {} }, canGoBack(s) ? 'backOrOn' : null)
    else if (k === 'stop') { s = goOn(s); show('leaving', leaving(s, callsign())) }
    else if (k === 'lastBoatLost') toEnding()
    else if (k === 'leaving' || k === 'oreDropped' || k === 'stayed') {
      if (k === 'leaving') s = afterLeaving(s)
      if (s.phase === 'oreChoice') show('ore', oreChoice(s, callsign()), 'ore')
      else if (s.phase === 'lanternChoice') show('lantern', lanternChoice(s, callsign()), 'lantern')
      else if (s.phase === 'picker') { mode = 'picker'; save() }
      else fly()
    }
    else if (k === 'drift') toEnding()
    else if (k === 'ending') toManifest()
  }

  return {
    get mode() { return mode },
    get state() { return s },
    takeTrip() { const t = mode === 'flight' ? trip : null; return t },
    tick(dt) {
      if (mode === 'screen' && screen) {
        const cur = screen.txs[screen.shown - 1]
        if (cur) {
          screen.sinceCall += dt
          const before = screen.typed
          if (screen.sinceCall > FEEL.callDelay) screen.typed = Math.min(chars(cur), screen.typed + FEEL.typingPerSecond * dt)
          // the typewriter: a key for letters typed, none over spaces, no faster than 24 a second
          screen.unkeyed += typedText(cur).slice(Math.floor(before), Math.floor(screen.typed)).replace(/\s/g, '').length
          screen.sinceKey += dt
          if (screen.unkeyed > 0 && screen.sinceKey >= 1 / KEYS_PER_SECOND) {
            events.push({ kind: 'key', voice: cur.sender === null ? 'card' : cur.voice, faint: cur.faint })
            screen.unkeyed = 0; screen.sinceKey = 0
          }
          if (before < chars(cur) && screen.typed >= chars(cur)) events.push(...typed(cur))
        }
      }
      if (holding) {
        holding.time += dt
        if (holding.time >= FEEL.holdSeconds) {
          const side = holding.side, wasRecharge = holding.recharge
          holding = null
          if (mode === 'picker' && typeof side === 'number' && wasRecharge) { if (canRecharge(s, side)) { events.push({ kind: 'chosen', heavy: false }); s = recharge(s, side); save() } }
          else if (mode === 'picker' && typeof side === 'number') { events.push({ kind: 'chosen', heavy: false }); s = pickBoat(s, side); fly() }
          else if (mode === 'screen' && typeof side === 'string') choose(side)
        }
      }
      if (mode === 'manifest') {
        manifest.time += dt
        const counts = manifestFor(s, callsign(), manifest.lamps, 9, true).counts
        const due = Math.min(counts.length, Math.floor(manifest.time / FEEL.countGap))
        while (manifest.countsShown < due) {
          const c = counts[manifest.countsShown++]
          if (!silent() && c.value > 0 && c.mark !== 'missing') events.push({ kind: 'count', mark: c.mark })
        }
        if (!manifest.lampLit && manifest.time >= FEEL.countGap * (counts.length + 1)) {
          manifest.lampLit = true
          if (!silent()) events.push({ kind: 'lamp' })
        }
      }
    },
    tap() {
      if (mode === 'manifest') { if (manifest.lampLit) mode = 'done'; return }
      if (mode !== 'screen' || !screen) return
      const cur = screen.txs[screen.shown - 1]
      if (cur && screen.typed < chars(cur)) { screen.typed = chars(cur); screen.sinceCall = FEEL.callDelay; screen.unkeyed = 0; events.push(...typed(cur)); return }   // no keys for the rest
      if (screen.shown < screen.txs.length) {
        const prev = screen.txs[screen.shown - 1], next = screen.txs[screen.shown]
        screen.shown++; screen.typed = 0; screen.sinceKey = Infinity; screen.unkeyed = 0
        // the same speaker straight after itself: no call, and the typing starts at once (the owner, 2026-12-05: "Skip it")
        const again = speaker(next) !== null && speaker(next) === speaker(prev)
        screen.sinceCall = again ? FEEL.callDelay : 0
        if (!again) events.push(...call(next))
        return
      }
      if (!screen.choice) next()
    },
    hold(side) {
      if (mode === 'picker' && typeof side === 'number' && s.boats[side - 1] === 'ready') { holding = { side, time: 0 }; events.push({ kind: 'holdStart' }) }
      else if (mode === 'screen' && typeof side === 'string' && screen?.choice && allShown()) { holding = { side, time: 0 }; events.push({ kind: 'holdStart' }) }
    },
    holdRecharge(boat) {
      if (mode === 'picker' && !holding && canRecharge(s, boat)) { holding = { side: boat, time: 0, recharge: true }; events.push({ kind: 'holdStart' }) }
    },
    release() { if (holding) { holding = null; events.push({ kind: 'holdCancel' }) } },
    tripEnded(result) {
      if (mode !== 'flight') return
      trip = null
      s = endTrip(s, result, rand, opts.pickupRand ?? rand)
      if (s.phase === 'ending') {
        if (s.moon < 6 && (result.destroyed || result.stuck)) show('lastBoatLost', lastBoatLost(s, callsign()))
        else if (s.escape) show('drift', drift(s, opts.callsign()))                      // m06n: the boat got out and drifts; the next Lantern's answer, then the ending
        else toEnding()
      } else show('afterTrip', stop(s, callsign()))
    },
    screenView() {
      if ((mode !== 'screen' && mode !== 'picker') || !screen) return null
      // under the picker one transmission, all shown (the boat cards stand where the rest would be): the Lantern asking which boat
      // (the owner, 2026-12-05); before the first flight the briefing's last block, after m05n the boat that stays
      const own = screen.kind === 'briefing' || screen.kind === 'stayed'
      const sc = mode === 'picker' ? { ...screen, choice: null, txs: own ? screen.txs.slice(-1) : [pickerLine(s, callsign())], shown: own ? Math.min(1, screen.txs.length) : 1, typed: Infinity } : screen
      // under the picker only the chain, the title and that one transmission: the boat cards stand where the Lantern and counts would
      const isStop = sc.kind === 'stop' && mode !== 'picker', big = (sc.kind === 'ore' || sc.kind === 'lantern') && mode !== 'picker'
      const choiceView = (): ChoiceView | null => {
        if (!sc.choice || !allShown()) return null
        const words: Record<Choice, [[string, string], [string, string]]> = {
          backOrOn: [['GO BACK', `FOR ${still(s)}`], s.moon === 3 || s.moon === 5 ? ['LEAVE', moonName(s.moon)] : ['GO ON', `TO ${moonName(s.moon + 1)}`]],
          ore: [['GO HOME', 'WITH THE ORE'], ['DROP', 'THE ORE']],
          lantern: [['GO HOME WITH', 'THE LANTERN'], ['STAY WITH', 'THE LAST BOAT']],
        }
        const [left, right] = words[sc.choice]
        const h = holding && typeof holding.side === 'string' ? holding : null
        return { left, right, held: h ? h.side as 'left' | 'right' : null, progress: h ? Math.min(1, h.time / FEEL.holdSeconds) : 0 }
      }
      const isEnding = sc.kind === 'ending', isOpening = sc.kind === 'opening'
      return {
        // the opening's cards stand before any moon: no chain, no title, no people
        chain: isOpening ? null : { named: s.named, current: isEnding ? null : s.moon, passed: passedMoons(s, isEnding) },
        title: isOpening ? '' : isEnding ? ENDING_NAMES[s.ending as Ending] : moonName(s.moon),
        ending: isEnding,
        transmissions: sc.txs.slice(0, sc.shown).map((t, i) => ({ ...t, typed: i < sc.shown - 1 ? chars(t) : Math.min(chars(t), Math.floor(sc.typed)) })),
        // the moon's people under its name on every screen of a moon, the picker's too (the owner, 2026-12-04)
        people: isEnding || isOpening || sc.kind === 'drift' ? null : { aboard: s.saved[s.moon], still: still(s), lost: s.dead[s.moon] },
        lantern: isStop || big ? lanternView() : null,
        counts: isStop ? { lantern: lanternAboard(s), room: lanternRoom(s), moon: moonName(s.moon), still: still(s), lost: s.dead[s.moon] } : null,
        choice: choiceView(),
        tapToContinue: mode === 'screen' && allShown() && !sc.choice,
        drift: sc.kind === 'drift' && s.escape ? { ...s.escape, boat: s.lastTrip?.boat ?? s.boat, aboard: s.lastTrip?.picked ?? 0 } : null,
      }
    },
    pickerView() {
      if (mode !== 'picker') return null
      const h = holding && typeof holding.side === 'number' ? holding : null
      const spare = oreToSpare(s)
      return {
        boats: ([1, 2, 3] as Boat[]).map(b => {
          const lost = s.boats[b - 1] === 'lost', shields = s.boatShields[b - 1]
          return { ship: b, lost, shields, recharge: lost || shields >= 3 ? null : spare ? 'offered' as const : 'noOre' as const }
        }),
        held: h && !h.recharge ? h.side as Boat : null, recharging: h?.recharge ? h.side as Boat : null,
        progress: h ? Math.min(1, h.time / FEEL.holdSeconds) : 0,
        ore: { load: s.ore, kept: ORE_KEPT },
        captainAboard: s.m06Committed,
      }
    },
    manifestView() {
      return mode === 'manifest' || mode === 'done' ? manifestFor(s, callsign(), manifest.lamps, manifest.countsShown, manifest.lampLit) : null
    },
    flightView(aboard) {
      const t = trip ?? tripSetup({ ...s, phase: 'flying' })
      return { moon: moonName(s.moon), still: Math.max(0, t.people - aboard), aboard, seats: boatSeats(s.boat), captainAboard: s.moon === 6, escape: null }
    },
    takeEvents() { return events.splice(0) },
  }

  function lanternView(): LanternView {
    return { aboard: lanternAboard(s), room: lanternRoom(s), oreAboard: s.oreAboard, boats: [...s.boats] as LanternView['boats'] }
  }
}

/** For checks: the boats ready now. */
export const boatsReady = readyBoats
