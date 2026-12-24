// What is said on each story screen, picked from the script (_meta/story-script.md) by the
// story's state and filled in: [N], [CALLSIGN], m0Xn, the boat's name, PILOT or CAPTAIN.
// Each screen also reports what it did: the moons its lines named, and who has now spoken.

import scriptText from '../../_meta/story-script.md?raw'
import { HELD_THE_DRILL, MAX_TRIPS, MOON_PEOPLE, OUT_OF_RANGE_MINUTES, OUT_OF_RANGE_MINUTES_LATER, ROOM, ROOM_WITH_ORE } from './numbers'
import { HEADING, parseCountWords, parseScript, parseStandIns, type CountWords, type ScriptBlock } from './scriptParse'
import { isCaptain, lanternAboard, oreToSpare, readyBoats, still, type Ending, type Heard, type StoryState } from './story'
import type { MoonIndex, Voice } from './view'

export const SCRIPT: ScriptBlock[] = parseScript(scriptText)
/** The Lantern's line in place of each moon's miner, when they never spoke; null where nothing is said. */
export const STAND_INS: (string | null)[] = parseStandIns(scriptText)
/** The words around a count of one or none, from the script's table. */
export const COUNT_WORDS: CountWords[] = parseCountWords(scriptText)
/** The script as written, for checks that the lines the game varies are the script's own. */
export const SCRIPT_TEXT: string = scriptText

/** A transmission or a card, filled in and not yet typed. A card has no sender. */
/** `next`: the next ship's Lantern or pilot (after m06n), another speaker than the hero's own ship and the hero. */
export interface Tx { sender: string | null; voice: Voice; faint: boolean; lines: string[]; next?: boolean }
export interface Screen { transmissions: Tx[]; heard: Heard }

/** The characters a transmission types, all paragraphs together, in order; a card's heading mark is not typed (as `transmissionLength` draws it). */
export const typedText = (t: Pick<Tx, 'lines'>): string => t.lines.map(l => l.startsWith(HEADING) ? l.slice(HEADING.length) : l).join('')
export const txLength = (t: Pick<Tx, 'lines'>): number => typedText(t).length

export const moonName = (m: number): string => `m0${m}n`
/** A lost boat is named by its seats: "Lightboat-4 is lost." (the owner, 2026-11-22). */
const boatName = (boat: number): string => `Lightboat-${[4, 8, 12][boat - 1]}`
const BOATS_LEFT = ['No boats left.', 'One boat left.', 'Two boats left.', 'Three boats left.']
/** The ending's title on its screen and its lamp. */
export const ENDING_NAMES: Record<Ending, string> = {
  commission: 'THE COMMISSION', pastTheList: 'PAST THE LIST', fullShip: 'A FULL SHIP', emptyRail: 'THE EMPTY RAIL',
  home: 'HOME', lightThatStayed: 'THE LIGHT THAT STAYED', lightboat: 'LIGHTBOAT', lostAtTheHeart: 'LOST AT THE HEART',
  noAnswer: 'NO ANSWER',
}

const ANY_MOON = 'Blocks used at any moon from m00n to m05n'
const blocks = (section: string, part = ''): ScriptBlock[] => SCRIPT.filter(b => b.section === section && b.part === part)
const after = (list: ScriptBlock[], marker: string): ScriptBlock[] => list.filter(b => b.before.includes(marker))
const until = (list: ScriptBlock[], marker: string): ScriptBlock[] => { const i = list.findIndex(b => b.before.includes(marker)); return i < 0 ? list : list.slice(0, i) }

/** [CALLSIGN]: the player's callsign, or with none "pilot" before the ore choice and "Captain" after it. */
export const callsignOr = (s: StoryState, callsign: string): string => callsign || (isCaptain(s) ? 'Captain' : 'pilot')

/** The table's words as a match at the start of a line: its `m0Xn` stands for any moon, m0Xn itself too. */
const matchers = new Map<string, RegExp>()
const matcher = (written: string): RegExp => {
  let re = matchers.get(written)
  if (!re) {
    re = new RegExp('^' + written.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('m0Xn', '(m0[0-6X]n)'))
    matchers.set(written, re)
  }
  return re
}

/**
 * Fills a line's [N]s in order from `ns`, starting at `ns[from]`. A count of one or none takes the words
 * of the script's table around it ("1 signal still on m0Xn.", "nobody"), capitalised at a sentence's start;
 * any other count is its number. Returns the line and where the next [N] takes its number from.
 */
export function counted(line: string, ns: number[], from = 0): { line: string; next: number } {
  let out = '', rest = line, i = from
  for (let at = rest.indexOf('[N]'); at >= 0; at = rest.indexOf('[N]')) {
    out += rest.slice(0, at); rest = rest.slice(at)
    const v = ns[i++] ?? 0
    let found: { words: string; length: number } | null = null
    if (v === 1 || v === 0) for (const w of COUNT_WORDS) {
      const words = v === 1 ? w.one : w.none, m = words === null ? null : matcher(w.written).exec(rest)
      if (m && words !== null) { found = { words: words.replace(/m0Xn/g, m[1] ?? 'm0Xn'), length: m[0].length }; break }
    }
    if (!found) { out += String(v); rest = rest.slice(3); continue }
    out += out === '' || out.endsWith('. ') ? found.words[0].toUpperCase() + found.words.slice(1) : found.words
    rest = rest.slice(found.length)
  }
  return { line: out + rest, next: i }
}

/**
 * Fills a block's [N]s in order (with the script's words for one and none), [CALLSIGN], and m0Xn with
 * the moon in play. In the blocks used at any moon the hero signs as PILOT before the ore choice and
 * CAPTAIN after it; a moon's own blocks sign as written.
 */
function fill(b: ScriptBlock, s: StoryState, callsign: string, ns: number[] = [], lines?: string[]): Tx {
  let i = 0
  const out = (lines ?? b.lines).map(l => { const c = counted(l, ns, i); i = c.next; return c.line })
    .map(l => l
    .replace(/\[CALLSIGN\]/g, callsignOr(s, callsign))
    .replace(/m0Xn/g, moonName(s.moon)))
  const sender = b.voice === 'pilot' && b.section === ANY_MOON ? (isCaptain(s) ? 'CAPTAIN' : 'PILOT') : b.sender
  return { sender, voice: b.voice, faint: b.faint, lines: out }
}
const lantern = (...lines: string[]): Tx => ({ sender: 'LANTERN', voice: 'lantern', faint: false, lines })
/**
 * The people of the moon after m0Xn, for the lines that give a count before the boat goes there (the owner,
 * 2026-12-05: "we need to tell how many miners are on each moon before we move to it"): the registry, the
 * ship's count of suit signals, a saved miner, or m06n's own voice. Each [N] in such a block takes it.
 */
const ahead = (m: number): number[] => Array(4).fill(MOON_PEOPLE[Math.min(m + 1, 6)])

/** What a screen did: the moons its lines name (any mention names one), and the voice from m06n heard. */
function screen(txs: Tx[], h: Heard = {}): Screen {
  const names = new Set<MoonIndex>()
  for (const t of txs) for (const l of t.lines) for (const m of l.matchAll(/m0([0-6])n/g)) names.add(Number(m[1]) as MoonIndex)
  const heard: Heard = { ...h, names: [...names].sort((a, b) => a - b) }
  if (txs.some(t => t.faint && t.voice === 'miner')) heard.m06nHeard = true
  return { transmissions: txs, heard }
}

/** The opening: three cards, each a screen of its own, before the briefing (0 to 2). */
export const OPENING_CARDS = 3
export function opening(card: number): Tx {
  const b = blocks('The opening')[card]
  return { sender: null, voice: b.voice, faint: false, lines: [...b.lines] }
}

/** The briefing, before mission 00: the registry's count of m00n's people. */
export function briefing(s: StoryState, callsign: string): Screen {
  return screen(blocks('Before mission 00').map(b => fill(b, s, callsign, ahead(-1))))
}

/** The Lantern's report of a lost boat: which, how many aboard, the boats left (the script's example names Lightboat-8 and two left). */
function lostReport(b: ScriptBlock, s: StoryState, callsign: string, left: number): Tx {
  const lt = s.lastTrip!
  const lines = b.lines.map(l => l
    .replace(/Lightboat-\d+/, boatName(lt.boat))
    .replace(/(No|One|Two|Three) boats? left\./, BOATS_LEFT[left])
    .replace('[N] aboard. None recovered.', lt.picked ? '[N] aboard. None recovered.' : 'Nobody aboard.'))
  return fill(b, s, callsign, [lt.picked], lines)
}

/**
 * A boat stuck on the orbit (a third trip that missed its one wormhole): the Lantern's report, the Pilot, and the
 * boats left. With nobody aboard, the report says so, the Pilot says nothing, and the last block is the count alone.
 */
function stuckReport(s: StoryState, callsign: string, left: number): Tx[] {
  const lt = s.lastTrip!, [report, pilot, reach] = blocks(ANY_MOON, 'When a boat is stuck on the orbit')
  const name = (b: ScriptBlock) => b.lines.map(l => l.replace(/Lightboat-\d+/, boatName(lt.boat)).replace(/(No|One|Two|Three) boats? left\./, BOATS_LEFT[left]))
  const txs = [fill(report, s, callsign, [lt.picked], name(report))]
  if (lt.picked) txs.push(fill(pilot, s, callsign), fill(reach, s, callsign, [], name(reach)))
  else txs.push(fill(reach, s, callsign, [], [BOATS_LEFT[left]]))
  return txs
}

/** The stop after a trip to m00n–m05n: what the boat brought, the moon's miner the first time, and the choice to go back or go on. */
export function stop(s: StoryState, callsign: string): Screen {
  const m = s.moon, lt = s.lastTrip!, st = still(s), txs: Tx[] = [], h: Heard = {}
  const count = (b: ScriptBlock, ns: number[], lines = b.lines) => fill(b, s, callsign, ns, lines)
  const firstTrip = blocks(moonName(m), `After the first trip to ${moonName(m)}`)
  const explain = blocks('m00n', 'After the first trip to m00n').at(-1)!          // the Lantern on going back: once, below
  if (lt.stuck) txs.push(...stuckReport(s, callsign, readyBoats(s).length))
  else if (lt.destroyed) {
    const [report, pilot, marked] = blocks(ANY_MOON, 'When a boat is destroyed')
    txs.push(lostReport(report, s, callsign, readyBoats(s).length))
    const again = s.boatsLost > 1, DEAD = 'I have entered them in the manifest as dead.'
    if (lt.picked) {
      txs.push(fill(pilot, s, callsign, [], again ? ['Not again.'] : pilot.lines))
      txs.push(count(marked, [st], marked.lines.map(l => again ? l.replace(DEAD, 'I have entered them too.') : l)))
    } else txs.push(count(marked, [st], marked.lines.map(l => l.replace(DEAD + ' ', ''))))
  } else if (lt.picked === 0) {
    txs.push(fill(blocks(ANY_MOON, 'When a trip brings nobody')[0], s, callsign))
  } else if (!s.spoke[m]) {
    // the first stop with someone from this moon aboard: the miner and the Pilot, then the count
    for (const b of firstTrip) if (b !== explain) txs.push(b.voice === 'lantern' && /\[N\] aboard/.test(b.lines[0]) ? count(b, [lt.picked, st]) : fill(b, s, callsign, ahead(m)))
    h.spoke = m
  } else {
    const [more, empty] = blocks(ANY_MOON, 'After a return trip')
    txs.push(st > 0 ? fill(more, s, callsign, [lt.picked, st]) : fill(empty, s, callsign, [lt.picked]))
  }
  // the three trips a moon allows (the owner, 2026-12-05): a hint before the second, a warning before the third, and no fourth
  // the hint before a second trip gives the minutes until the moon is out of range, where the script has a count for them
  const turn = Math.min(s.trips, MAX_TRIPS) - 1
  if (st > 0) txs.push(fill(blocks(ANY_MOON, ['Before a second trip', 'Before a third trip', 'After a third trip'][turn])[0], s, callsign, turn < 2 ? [[OUT_OF_RANGE_MINUTES, OUT_OF_RANGE_MINUTES_LATER][turn][Math.min(s.moon, 5)]] : []))
  // the Lantern explains going back once, at the first stop where the choice is put
  if (st > 0 && s.trips < MAX_TRIPS && !s.goingBackTold) { txs.push(fill(explain, s, callsign)); h.goingBackTold = true }
  return screen(txs, h)
}

/**
 * Above the boats before a flight (the owner, 2026-12-05: the Lantern "should just ask what pilot would like to do there"):
 * which boat, and that a recharge takes light0re. With one boat left its first sentence is "One boat left."; with no ore to
 * spare the rest says so. Before the first flight the briefing's last block stands here, after m05n "Choose the boat that stays."
 */
export function pickerLine(s: StoryState, callsign: string): Tx {
  const b = blocks(ANY_MOON, 'Choosing a boat')[0]
  const [first, ...rest] = b.lines[0].split(/(?<=\?) /)
  const line = `${readyBoats(s).length === 1 ? 'One boat left.' : first} ${oreToSpare(s) ? rest.join(' ') : 'I have no light0re to spare for its shields.'}`
  return fill(b, s, callsign, [], [line])
}

/** The last boat lost before mission 06: the Lantern's report, and the Pilot, before the ending. */
export function lastBoatLost(s: StoryState, callsign: string): Screen {
  const [report, ship, pilot] = blocks(ANY_MOON, 'When the last boat is lost')
  const lost = s.lastTrip?.stuck ? stuckReport(s, callsign, 0) : [lostReport(report, s, callsign, 0)]
  return screen([...lost, fill(ship, s, callsign, [lanternAboard(s)]), fill(pilot, s, callsign)])
}

/** Leaving a moon: those still there, the Lantern in place of a miner who never spoke, and the moon's own leaving lines. */
export function leaving(s: StoryState, callsign: string): Screen {
  const m = s.moon, st = still(s), txs: Tx[] = []
  if (st > 0) txs.push(fill(blocks(ANY_MOON, 'Going on with people still there')[0], s, callsign, [st]))
  const standIn = STAND_INS[m]
  if (!s.spoke[m] && standIn) txs.push(lantern(counted(standIn, ahead(m)).line))
  // the faint voice from m06n: everyone there, then those on the drill's brake (the owner, 2026-12-12: "only 8")
  const ns = m === 5 ? [MOON_PEOPLE[6], HELD_THE_DRILL] : ahead(m)
  for (const b of until(blocks(moonName(m), `Leaving ${moonName(m)}`), 'Then the choice')) txs.push(fill(b, s, callsign, b.faint ? ns : ahead(m)))
  return screen(txs)
}

/** The ore choice leaving m03n: the Lantern states the stakes. */
export function oreChoice(s: StoryState, callsign: string): Screen {
  const b = after(blocks('m03n', 'Leaving m03n'), 'Then the choice')[0]
  return screen([fill(b, s, callsign, [lanternAboard(s)])])
}

/** The ore dropped: the Pilot's order, and the Lantern answering the Captain. */
export function oreDropped(s: StoryState, callsign: string): Screen {
  return screen(after(blocks('m03n', 'Leaving m03n'), 'If the Pilot drops it').map(b => fill(b, s, callsign, [ROOM - ROOM_WITH_ORE])))   // the room the drop opens
}

/** The last choice leaving m05n: the Lantern states the stakes. */
export function lanternChoice(s: StoryState, callsign: string): Screen {
  const b = after(blocks('m05n', 'Leaving m05n'), 'Then the choice')[0]
  const aboard = lanternAboard(s)
  const lines = aboard >= ROOM ? b.lines.map(l => l.replace('[N] aboard. Room for [N] more.', 'Full. Every place aboard is taken.')) : b.lines
  return screen([fill(b, s, callsign, [aboard, ROOM - aboard], lines)])
}

/** The Captain stays: the Captain and the Lantern, and the Lantern asking for the boat that stays. */
export function stayed(s: StoryState, callsign: string): Screen {
  const list = after(blocks('m05n', 'Leaving m05n'), 'If the Captain stays')
  const one = readyBoats(s).length === 1, last = list[list.length - 1]
  return screen(list.map(b => b === last && one ? fill(b, s, callsign, [], ['One boat is left. It stays with you.']) : fill(b, s, callsign)))
}

/** The miners' call in flight as escape window `window` (1 to 3) opens; any after the third takes the third's. */
export function escapeCall(window: number): Tx {
  const calls = blocks('m06n', 'At each window')
  const b = calls[Math.min(calls.length, Math.max(1, window)) - 1]
  return { sender: b.sender, voice: b.voice, faint: b.faint, lines: b.lines }
}

/**
 * Clear of m06n: the miners' faint block from "Home" as the boat leaves, the Captain's call by the highway, and, if the
 * next Lantern takes the boat aboard, the four blocks of "Taken aboard". After No answer nothing more is said.
 */
export function drift(s: StoryState, callsign: string): Screen {
  const boatEmpty = s.saved[6] + s.dead[6] === 0
  const faint = faintOf(blocks('Endings', 'Home'))
  const call = blocks('m06n', 'Clear of m06n')[0]
  const txs = [
    fill(faint, s, callsign, [], boatEmpty ? ['You came. Nobody else did.'] : undefined),
    fill(call, s, callsign, [], boatEmpty ? call.lines.map(l => l.replace('with people from the mine aboard', 'with its pilot aboard')) : undefined),
  ]
  // the next ship's Lantern and pilot sign as the hero's ship and the hero did at the start; the Captain is the hero
  if (s.escape?.pickedUp) txs.push(...blocks('m06n', 'Taken aboard').map(b => ({ ...fill(b, s, callsign), next: b.sender !== 'CAPTAIN' })))
  return screen(txs)
}

/** People left behind on the moons the captain reached, and the dead. */
export const leftBehind = (s: StoryState): number => { let n = 0; for (let m = 0; m <= Math.min(s.moon, 5); m++) n += still(s, m); return n }
const deadCount = (s: StoryState): number => s.dead.reduce((a, b) => a + b, 0)

/** A card: no sender, its paragraphs filled in. */
const card = (b: ScriptBlock, s: StoryState, callsign: string, ns: number[] = [], lines?: string[]): Tx => ({ ...fill(b, s, callsign, ns, lines), sender: null })
const cardOf = (list: ScriptBlock[]) => list.find(b => b.sender === null)!
const faintOf = (list: ScriptBlock[]) => list.find(b => b.faint)!

/** An ending's faint voice from m06n and its cards. After m06n the faint voice is on the drift's screen, and the cards follow
 * the next ship's answer; "Lost at the Heart" and "No answer" have none: the manifest comes up alone. */
export function ending(s: StoryState, callsign: string): Screen {
  const e = s.ending!, aboard = lanternAboard(s), txs: Tx[] = []
  const c = (b: ScriptBlock, ns: number[] = [], lines?: string[]) => txs.push(card(b, s, callsign, ns, lines))
  const f = (b: ScriptBlock, lines?: string[]) => txs.push(fill(b, s, callsign, [], lines))
  if (e === 'commission') {
    const list = blocks('Endings', 'The commission')
    const first = list[0], lastBoat = readyBoats(s).length === 0, spent = s.oreSpent > 0
    const lines = first.lines.map((l, i) => {
      if (i === 0 && !aboard) return l.replace(' and [N] people.', '. Nobody came with it.')
      // less what was spent: the boats, the light0re cut into shields (the owner, 2026-12-05), or both
      if (i === 1 && lastBoat) return spent ? 'The Corp paid your commission, less the price of three lightboats and the light0re spent on shields.' : 'The Corp paid your commission, less the price of three lightboats.'
      if (i === 1 && spent) return l.replace('The Corp paid your commission in full.', 'The Corp paid your commission, less the light0re spent on shields.')
      return l
    })
    c(first, [aboard], lines)
    if (s.secondFreighter) c(cardOf(after(list, 'Another freighter went in')), [s.anotherShip.reduce((a, b) => a + b, 0)])
    else c(cardOf(after(list, 'It came too late')), [still(s, 4) + still(s, 5) + still(s, 6)])
  } else if (e === 'pastTheList' || e === 'fullShip') {
    f(faintOf(blocks('Endings', 'Past the list')))
    c(cardOf(blocks('Endings', e === 'pastTheList' ? 'Past the list' : 'A full ship')), [aboard])
  } else if (e === 'emptyRail') {
    const own = blocks('Endings', 'The empty rail')
    if (s.m06nHeard) f(faintOf(own))
    c(cardOf(own), [aboard, leftBehind(s), deadCount(s)])
  } else if (e === 'home' || e === 'lightThatStayed' || e === 'lightboat') {
    const boatEmpty = s.saved[6] === 0
    if (e === 'home') {
      const b = cardOf(blocks('Endings', 'Home'))
      const lines = boatEmpty ? b.lines.map(l => l
        .replace('Two days later the next Lantern brought your boat to Earth, with [N] more.', 'Two days later the next Lantern brought your boat to Earth, with only you in it.')
        .replace('to bring out [N].', 'and brought nobody out of m06n.')) : b.lines
      c(b, boatEmpty ? [aboard, aboard] : [aboard, s.saved[6], aboard, s.saved[6]], lines)
    } else if (e === 'lightThatStayed') c(cardOf(blocks('Endings', 'The light that stayed')))
    else {
      const b = cardOf(blocks('Endings', 'Lightboat'))
      c(b, boatEmpty ? [aboard] : [s.saved[6], aboard], boatEmpty ? b.lines.map((l, i) => i === 0 ? 'The next Lantern took your boat aboard and brought it to Earth, with only you in it.' : l) : undefined)
    }
  }
  return screen(txs)
}
