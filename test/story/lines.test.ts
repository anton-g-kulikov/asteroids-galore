import { describe, expect, test } from 'vitest'
import { COUNT_WORDS, SCRIPT, SCRIPT_TEXT, STAND_INS, briefing, counted, drift, ending, escapeCall, lanternChoice, lastBoatLost, leaving, opening, oreChoice, oreDropped, pickerLine, stayed, stop, txLength, type Screen } from '../../src/story/lines'
import { afterLeaving, chooseLantern, chooseOre, endTrip, goBack, goOn, heard, newStory, pickBoat, readyBoats, startFlying, still, type StoryState } from '../../src/story/story'
// All three boats are ready: each moon's picker takes the boat a story without losses would have flown before the orbit (the four, then the eight from m02n, the twelve from m04n).
const go = (s: StoryState, boat?: 1 | 2 | 3) => {
  if (s.phase !== 'picker') return s
  const want = boat ?? (s.moon < 2 ? 1 : s.moon < 4 ? 2 : 3), ready = readyBoats(s)
  return pickBoat(s, ready.includes(want) ? want : ready[ready.length - 1])
}

const CALL = 'QUIETEST HERONWALK 99'
const never = () => 0.99, always = () => 0
const said = (sc: Screen) => sc.transmissions.flatMap(t => [t.sender ?? 'CARD', ...t.lines]).join(' | ')
const senders = (sc: Screen) => sc.transmissions.map(t => t.sender)
const trip = (s: StoryState, picked: number, destroyed = false) => endTrip(s, { picked, destroyed, shieldsLeft: 2 }, never)
// Shows a screen and applies what it said, as the game will.
const show = (s: StoryState, f: (s: StoryState, c: string) => Screen) => { const sc = f(s, CALL); return { s: heard(s, sc.heard), sc } }
const begin = () => go(startFlying(show(newStory(), briefing).s))
/** Every moon from m00n emptied in one flight each, to the ore choice leaving m03n. */
const toOreChoice = (picked = (s: StoryState) => still(s)) => {
  let s = begin()
  for (let m = 0; m < 3; m++) { s = show(trip(s, picked(s)), stop).s; s = go(afterLeaving(show(goOn(s), leaving).s)) }
  return afterLeaving(show(goOn(show(trip(s, picked(s)), stop).s), leaving).s)
}

describe('the script as data', () => {
  test('STORY-L01 script version 2 is read: every section the game uses has its blocks; three voices, cards with no sender, the stand-ins by moon', () => {
    for (const [section, part] of [['The opening', ''], ['Before mission 00', ''], ['m00n', 'After the first trip to m00n'], ['m03n', 'Leaving m03n'], ['m05n', 'Leaving m05n'],
      ['Blocks used at any moon from m00n to m05n', 'When a boat is destroyed'], ['Endings', 'The commission'], ['Endings', 'Home']] as const) {
      expect(SCRIPT.filter(b => b.section === section && b.part === part).length, `${section} / ${part}`).toBeGreaterThan(0)
    }
    expect(new Set(SCRIPT.map(b => b.voice))).toEqual(new Set(['lantern', 'pilot', 'miner']))
    expect(SCRIPT.find(b => b.sender === 'MINER 0117, m00n')!.voice).toBe('miner')
    expect(SCRIPT.find(b => b.sender === 'CAPTAIN')!.voice).toBe('pilot')
    expect(SCRIPT.find(b => b.sender === 'MINER, m06n')!).toMatchObject({ voice: 'miner', faint: true })
    expect(SCRIPT.filter(b => b.section === 'The opening').map(b => [b.sender, b.lines[0].slice(0, 6)])).toEqual([[null, '# 2047'], [null, '# 3022'], [null, 'A Lant']])
    expect(opening(0).lines.filter(l => l.startsWith('# '))).toEqual(['# 2047', '# 2056', '# 2075'])
    expect(txLength({ lines: ['# 2047', 'abc'] })).toBe(7)                           // the heading's mark is not typed
    expect(STAND_INS.map(l => l?.slice(0, 22) ?? null)).toEqual(['New signals from m01n.', 'New signals from m02n.', 'Something is pulling t', null, '[N] suit signals on m0', null])
  })

  test('STORY-L02 every line the game varies is the script\'s own words', () => {
    for (const words of ['Not again.', 'I have entered them too.', 'Lightboat-8 is lost. Nobody aboard. Two boats left.', 'Full. Every place aboard is taken.', 'One boat is left. It stays with you.',
      'with its cargo. Nobody came with it.', 'The Corp paid your commission, less the price of three lightboats.', 'One boat left.', 'I have no light0re to spare for its shields.',
      'The Corp paid your commission, less the light0re spent on shields.', 'The Corp paid your commission, less the price of three lightboats and the light0re spent on shields.', 'You came. Nobody else did.',
      'Two days later the next Lantern brought your boat to Earth, with only you in it.', 'and brought nobody out of m06n.', 'No signals left on m00n.',
      'The next Lantern took your boat aboard and brought it to Earth, with only you in it.', 'with its pilot aboard', 'with people from the mine aboard']) {
      expect(SCRIPT_TEXT, words).toContain(words)
    }
  })
})

describe('what each screen says', () => {
  test('STORY-L03 the briefing: the Lantern and the Pilot, the three boats last; it names m00n only', () => {
    const r = show(newStory(), briefing)
    expect(senders(r.sc)).toEqual(['LANTERN', 'PILOT', 'LANTERN', 'PILOT', 'LANTERN', 'PILOT', 'LANTERN', 'LANTERN', 'LANTERN'])
    expect(r.sc.transmissions.at(-1)!.lines[0]).toMatch(/^All three lightboats are ready/)
    expect(r.s.named).toEqual([0])
  })

  test('STORY-L04 the first stop with someone aboard: the miner and the Pilot, the count, the Lantern on going back once; m01n named', () => {
    const r = show(trip(begin(), 4), stop)
    expect(senders(r.sc)).toEqual(['MINER 0117, m00n', 'PILOT', 'MINER 0117, m00n', 'LANTERN', 'LANTERN', 'LANTERN'])
    expect(said(r.sc)).toContain('2 signals still on m00n. | LANTERN | This ship does not stop. m00n is out of range in 82 minutes. | LANTERN | You can send the boat back')   // the hint before a second trip, before the choice is explained
    expect(said(r.sc)).toContain('4 aboard. 2 signals still on m00n.')
    expect(said(r.sc)).toContain('The decision is yours, Pilot.')
    expect([r.s.named, r.s.spoke[0], r.s.goingBackTold]).toEqual([[0, 1], true, true])
    expect(said(r.sc)).not.toMatch(/\[N\]|\[CALLSIGN\]|m0Xn/)
    const back = show(trip(go(goBack(r.s)), 1), stop)                // a return: the count, and no explaining again
    expect(said(back.sc)).toBe('LANTERN | 1 more aboard. 1 signal still on m00n. | LANTERN | m00n is out of range in 30 minutes. I can\'t keep a wormhole open there after that. If the boat goes back, I can open one more, at the end of its first orbit. If it misses that one, I can\'t bring it back.')   // one, in the script's words; the warning before the third
    expect(said(show(trip(go(goBack(back.s)), 1), stop).sc)).toBe('LANTERN | 1 more aboard. No signals left on m00n.')
    const all = show(trip(begin(), 6), stop)                         // everyone out at once: no choice, so nothing on going back
    expect(said(all.sc)).toContain('6 aboard. No signals left on m00n.')
    expect(all.s.goingBackTold).toBe(false)
  })

  test('STORY-L05 nobody aboard: "Boat back. No one aboard."; leaving, what is left is logged and the Lantern names m01n in the miner\'s place', () => {
    const r = show(trip(begin(), 0), stop)
    expect(said(r.sc)).toMatch(/^LANTERN \| Boat back\. No one aboard\. \| LANTERN \| This ship does not stop\. m00n is out of range in 82 minutes\. \| LANTERN \| You can send the boat back/)
    expect(r.s.named).toEqual([0])
    const l = show(goOn(r.s), leaving)
    expect(said(l.sc)).toMatch(/^LANTERN \| 6 left on m00n\. Logged\. \| LANTERN \| New signals from m01n\. \| LANTERN \| m01n is in range\./)
    expect(l.s.named).toEqual([0, 1])
    // the miner speaks at the first stop with someone from their moon aboard, after an empty trip too
    expect(senders(stop(trip(go(goBack(r.s)), 2), CALL))[0]).toBe('MINER 0117, m00n')
  })

  test('STORY-L06 the chain: m03n to m05n named leaving m01n, m06n at m02n by its miner or by the Lantern leaving it', () => {
    let s = begin()
    s = show(trip(s, 3), stop).s; s = go(afterLeaving(show(goOn(s), leaving).s))
    s = show(trip(s, 3), stop).s
    expect(s.named).toEqual([0, 1, 2])
    s = show(goOn(s), leaving).s
    expect(s.named).toEqual([0, 1, 2, 3, 4, 5])
    s = go(afterLeaving(s))
    const told = show(trip(s, 3), stop)
    expect(told.s.named).toContain(6)
    const notTold = show(goOn(show(trip(s, 0), stop).s), leaving)
    expect(said(notTold.sc)).toContain('By the Corp\'s numbering it would be m06n.')
    expect(notTold.s.named).toContain(6)
  })

  test('STORY-L07 a boat lost: the Lantern names it and counts the boats left; the Pilot speaks only if people died, "Not again." the second time', () => {
    let s = show(trip(begin(), 3), stop).s
    let r = show(trip(go(goBack(s)), 1, true), stop)
    expect(said(r.sc)).toContain('Lightboat-4 is lost. 1 aboard. None recovered. Two boats left. | PILOT | I had them. They were in the boat. | LANTERN | I have entered them in the manifest as dead. 2 signals still on m00n.')
    s = r.s
    r = show(trip(go(goBack(s), 2), 0, true), stop)                  // the eight, with nobody aboard
    expect(said(r.sc)).toBe('LANTERN | Lightboat-8 is lost. Nobody aboard. One boat left. | LANTERN | 2 signals still on m00n. | LANTERN | m00n is out of range. The boat can\'t go back.')   // the third trip: no fourth
    r = show(trip(go(goBack(s), 2), 2, true), stop)                  // the eight, with the last two aboard
    expect(said(r.sc)).toContain('PILOT | Not again. | LANTERN | I have entered them too. No signals left on m00n.')
  })

  test('STORY-L15 a boat stuck on the orbit: the Lantern names it, the Pilot asks, the boats left; with nobody aboard the report and the count alone; the last boat closes as when it is lost', () => {
    const stuck = (s: StoryState, picked: number) => endTrip(s, { picked, destroyed: false, shieldsLeft: 2, stuck: true }, never)
    let s = show(trip(begin(), 2), stop).s
    s = show(trip(go(goBack(s)), 1), stop).s                          // two trips: the third is the last
    const r = show(stuck(go(goBack(s)), 2), stop)
    expect(said(r.sc)).toBe('LANTERN | Lightboat-4 missed the wormhole, with 2 people aboard. m00n is out of range. I can\'t open another. | PILOT | They\'re alive in there. How long do they have? '
      + '| LANTERN | Until the boat\'s light0re runs out. I can\'t reach them. Two boats left. | LANTERN | m00n is out of range. The boat can\'t go back.')
    expect(said(show(stuck(go(goBack(s)), 0), stop).sc)).toBe('LANTERN | Lightboat-4 missed the wormhole, with nobody aboard. m00n is out of range. I can\'t open another. | LANTERN | Two boats left. '
      + '| LANTERN | m00n is out of range. The boat can\'t go back.')
    expect(said(lastBoatLost(r.s, CALL))).toMatch(/^LANTERN \| Lightboat-4 missed the wormhole, with 2 people aboard\. .* I can't reach them\. No boats left\. \| LANTERN \| There is nothing left to send\. This ship goes on to Earth with 3 aboard\. \| PILOT \| Then get them there\.$/)
  })

  test('STORY-L08 the turns: m03n the same whether or not its miner spoke; the ore\'s stakes, the order as PILOT answered as Captain, then CAPTAIN', () => {
    const s = toOreChoice()
    expect(said(oreChoice(s, CALL))).toContain('36 aboard. The hold is for cargo, not for people.')
    expect(said(oreChoice(s, CALL))).toContain('Dropping the cargo is a decision only you can make.')
    const dropped = chooseOre(s, 'drop', never)
    expect(said(oreDropped(dropped, CALL))).toBe('PILOT | Open the hold. | LANTERN | Hold open. Cargo away. I have kept the light0re I need to open wormholes for the boat and to reach Earth. The rest of the hold has room and air for 34 people. '
      + '| LANTERN | I can\'t recharge the boat\'s shields now. If it finds light0re among a moon\'s debris, it can use that. m04n is in range, Captain.')
    const lost = show(trip(go(dropped, 3), 2, true), stop)           // a shared block after the ore choice signs CAPTAIN
    expect(senders(lost.sc)).toContain('CAPTAIN')
    const quiet = toOreChoice(t => t.moon === 3 ? 0 : still(t))      // nobody brought out of m03n: the turn is unchanged
    const turn = (x: StoryState) => said(leaving(x.phase === 'oreChoice' ? { ...x, phase: 'leaving' } : x, CALL)).replace(/^LANTERN \| 12 left on m03n\. Logged\. \| /, '')
    expect(turn(quiet)).toBe(turn(s))
  })

  test('STORY-L09 the last turn: its stakes, full or not; staying, the boat that stays, or the one left', () => {
    let s = go(chooseOre(toOreChoice(), 'drop', never), 3)
    s = go(afterLeaving(show(goOn(show(trip(s, still(s)), stop).s), leaving).s))
    const full = afterLeaving(show(goOn(show(trip(s, still(s)), stop).s), leaving).s)
    expect(said(lanternChoice(full, CALL))).toContain('Full. Every place aboard is taken. If you go,')
    const short = afterLeaving(show(goOn(show(trip(s, 2), stop).s), leaving).s)
    expect(said(lanternChoice(short, CALL))).toContain('54 aboard. Room for 16 more.')
    expect(said(stayed(chooseLantern(full, 'stay'), CALL))).toMatch(/Choose the boat that stays\. The others go home with the ship\.$/)
    const one = { ...full, boats: ['lost', 'lost', 'ready'] as StoryState['boats'] }
    expect(said(stayed(chooseLantern(one, 'stay'), CALL))).toMatch(/LANTERN \| One boat is left\. It stays with you\.$/)
  })

  test('STORY-L16 each moon\'s people are counted before a boat goes there: the registry for m00n to m03n, suit signals for m04n, a miner or the Lantern for m05n, m06n\'s own voice', () => {
    expect(said(show(newStory(), briefing).sc)).toContain('The registry lists 6. No rule covers this, Pilot.')
    let s = begin()
    const leave = (x: StoryState) => said(leaving(x, CALL))
    const counts: string[] = []
    for (let m = 0; m < 3; m++) { s = show(trip(s, still(s)), stop).s; s = goOn(s); counts.push(leave(s)); s = go(afterLeaving(show(s, leaving).s)) }
    expect(counts[0]).toContain('m01n is in range. The registry lists 7 people there: rig crews')
    expect(counts[1]).toContain('It lists 11 people on m02n.')
    expect(counts[2]).toContain('m03n is in range. The registry lists 12 people there.')
    expect(leave(toOreChoice())).toContain('I am picking up 16 suit signals on m04n.')
    const m04n = go(chooseOre(toOreChoice(), 'drop', never), 3)
    expect(said(show(trip(m04n, still(m04n)), stop).sc)).toContain('18. A full shift. Nobody will be looking for them either.')
    expect(leave(goOn(show(trip(m04n, 0), stop).s))).toContain('LANTERN | 18 suit signals on m05n too. No Corp numbers.')   // the miner never spoke: the Lantern stands in
    let m05n = goOn(show(trip(m04n, still(m04n)), stop).s)
    m05n = go(afterLeaving(show(m05n, leaving).s))
    expect(leave(goOn(show(trip(m05n, still(m05n)), stop).s))).toContain('Lightboat. There are 20 of us. 12 are on the drill\'s brake and can\'t leave it.')   // all of m06n, then those on the brake
    expect(said(show(newStory(), briefing).sc) + counts.join()).not.toMatch(/\b0 (people|suit)|lists 0/)
  })

  test('STORY-L10 the last boat lost before m06n: the Lantern\'s report and the Pilot', () => {
    let s = show(trip(begin(), 3), stop).s
    s = { ...s, boats: ['ready', 'lost', 'lost'], boatsLost: 2 }
    s = trip(go(goBack(s)), 2, true)
    expect(said(lastBoatLost(s, CALL))).toBe('LANTERN | Lightboat-4 is lost. 2 aboard. None recovered. No boats left. | LANTERN | There is nothing left to send. This ship goes on to Earth with 3 aboard. | PILOT | Then get them there.')
  })
})

describe('the endings, on cards', () => {
  test('STORY-L11 the commission: its card, nobody aboard, the last boat lost; then the second freighter\'s card or "too late" with those on m04n to m06n', () => {
    const s = toOreChoice(() => 2)
    const went = ending(chooseOre(s, 'home', always), CALL)
    expect(went.transmissions.map(t => t.sender)).toEqual([null, null])
    expect(said(went)).toContain('with its cargo and 8 people. | The Corp paid your commission in full')
    expect(said(went)).toContain('It brought out 21 of the people there.')                  // ceil of 16, 18 and m06n's reachable 8 times the share
    expect(said(ending(chooseOre(s, 'home', never), CALL))).toContain('It was a day too late. It found no signals on m04n, m05n or m06n. | 54 people were on those moons.')
    const nobody = ending({ ...chooseOre(s, 'home', never), saved: [0, 0, 0, 0, 0, 0, 0] }, CALL)
    expect(said(nobody)).toContain('You brought the Lantern to Earth on time, with its cargo. Nobody came with it.')
    const noBoats = ending({ ...chooseOre(s, 'home', never), boats: ['lost', 'lost', 'lost'] }, CALL)
    expect(said(noBoats)).toContain('| The Corp paid your commission, less the price of three lightboats. | CARD')
  })

  test('STORY-L17 the picker: the Lantern asks which boat and says a recharge takes light0re; "One boat left." with one; no ore to spare said so; the commission less the light0re spent on shields', () => {
    const s: StoryState = { ...begin(), phase: 'picker' }
    expect(said({ transmissions: [pickerLine(s, CALL)], heard: {} })).toBe('LANTERN | Which boat do you want to send? I can recharge its shields first. Each recharge takes light0re from the cargo.')
    const one: StoryState = { ...s, boats: ['lost', 'lost', 'ready'] }
    expect(pickerLine(one, CALL).lines).toEqual(['One boat left. I can recharge its shields first. Each recharge takes light0re from the cargo.'])
    const none: StoryState = { ...s, oreAboard: false, ore: 4 }
    expect(pickerLine(none, CALL).lines).toEqual(['Which boat do you want to send? I have no light0re to spare for its shields.'])
    expect(pickerLine({ ...one, ore: 4 }, CALL).lines).toEqual(['One boat left. I have no light0re to spare for its shields.'])   // down to what is kept, before the drop too
    const spent = { ...chooseOre(toOreChoice(() => 2), 'home', never), oreSpent: 3 }
    expect(said(ending(spent, CALL))).toContain('| The Corp paid your commission, less the light0re spent on shields. Its report says you did everything the rules asked. | CARD')
    expect(said(ending({ ...spent, boats: ['lost', 'lost', 'lost'] }, CALL))).toContain('| The Corp paid your commission, less the price of three lightboats and the light0re spent on shields. | CARD')
  })

  test('STORY-L12 past the list, a full ship and the empty rail: the faint voice from m06n (on the rail only if it was heard), then the card', () => {
    const done = { ...newStory(), phase: 'ending' as const, moon: 5 as const, oreAboard: false, saved: [6, 7, 11, 12, 16, 10, 0] }
    const past = ending({ ...done, ending: 'pastTheList' }, CALL)
    expect(past.transmissions.map(t => [t.sender, t.faint])).toEqual([['MINER, m06n', true], [null, false]])
    expect(said(past)).toContain('You brought the Lantern to Earth with 62 people and no cargo.')
    expect(said(ending({ ...done, saved: [6, 7, 11, 12, 16, 18, 0], ending: 'fullShip' }, CALL))).toContain('every person from six moons, 70 in all.')
    const rail = { ...done, dead: [0, 0, 0, 0, 3, 2, 0], ending: 'emptyRail' as const }
    expect(said(ending(rail, CALL))).toBe('CARD | You flew until there was no boat left to fly. The Lantern reached Earth with 62 people and no cargo. | 3 were still on the moons. 5 died in the boats. | The Corp paid no commission. Its inquiry found that you went back for everyone you could reach, until you had nothing left to send.')
    expect(senders(ending({ ...rail, m06nHeard: true }, CALL))[0]).toBe('MINER, m06n')
  })

  test('STORY-L13 after m06n: home, home with an empty boat, the light that stayed with the callsign, Lightboat, each its cards alone (the faint voice is on the drift\'s screen), and nothing after Lost at the Heart or No answer', () => {
    const at6 = { ...newStory(), phase: 'ending' as const, moon: 6 as const, oreAboard: false, saved: [6, 7, 11, 12, 16, 18, 8] }
    const home = said(ending({ ...at6, ending: 'home' }, CALL))
    expect(home).toMatch(/^CARD \| The numbers said go home\. You stayed\./)
    expect(home).toContain('The Lantern reached Earth without you, with 70 people aboard. Two days later the next Lantern brought your boat to Earth, with 8 more.')
    expect(home).toContain('you risked 70 lives at one in five to bring out 8.')
    const empty = said(ending({ ...at6, saved: [6, 7, 11, 12, 16, 18, 0], ending: 'home' }, CALL))
    expect(empty).toContain('Two days later the next Lantern brought your boat to Earth, with only you in it. The Corp charged its pilot')
    expect(empty).toContain('you risked 70 lives at one in five and brought nobody out of m06n.')
    expect(said(ending({ ...at6, ending: 'lightThatStayed' }, CALL))).toContain(`Welcome home, ${CALL}.`)
    expect(said(ending({ ...at6, ending: 'lightThatStayed' }, ''))).toContain('Welcome home, Captain.')
    expect(said(ending({ ...at6, ending: 'lightboat' }, CALL))).toContain('The next Lantern took your boat aboard and brought it to Earth, with 8 people. | Your own Lantern never arrived. 70 people were aboard it.')
    expect(said(ending({ ...at6, saved: [6, 7, 11, 12, 16, 18, 0], ending: 'lightboat' }, CALL))).toBe('CARD | The next Lantern took your boat aboard and brought it to Earth, with only you in it. | Your own Lantern never arrived. 70 people were aboard it. Nobody knows where it was lost, or why. | The Corp\'s inquiry is still open.')
    expect(ending({ ...at6, ending: 'lostAtTheHeart' }, CALL).transmissions).toEqual([])
    expect(ending({ ...at6, ending: 'noAnswer' }, CALL).transmissions).toEqual([])   // No answer: the manifest alone, as Lost at the Heart
  })

  test('STORY-L18 m06n: the miners\' call at each window in order; clear of it, their faint voice and the Captain\'s call, then the next ship\'s answer if it takes the boat aboard, and nothing more if not', () => {
    expect([1, 2, 3, 4].map(w => escapeCall(w).lines[0])).toEqual(['Lightboat. That\'s once round, and we have it held. Go now.', 'Twice round. It\'s getting past us. Go.',
      'We can\'t hold it another round. This is the last.', 'We can\'t hold it another round. This is the last.'])
    expect(escapeCall(1)).toMatchObject({ sender: 'MINER, m06n', voice: 'miner', faint: false })
    const at6 = { ...newStory(), phase: 'ending' as const, moon: 6 as const, oreAboard: false }
    const up = drift({ ...at6, saved: [0, 0, 0, 0, 0, 0, 5], escape: { window: 1, pickedUp: true } }, CALL)
    expect(up.transmissions.map(t => [t.sender, t.faint, !!t.next])).toEqual([['MINER, m06n', true, false], ['CAPTAIN', false, false],
      ['LANTERN', false, true], ['PILOT', false, true], ['CAPTAIN', false, false], ['PILOT', false, true]])
    expect(said(up)).toMatch(/^MINER, m06n \| Go\. We'll hold it until you're clear\. \| CAPTAIN \| Lanterns on the highway\. This is a lightboat off m06n, with people from the mine aboard\. Answer\./)
    expect(said(up)).toMatch(/We answer\. Cast off a boat\.$/)
    const none = drift({ ...at6, dead: [0, 0, 0, 0, 0, 0, 5], escape: { window: 3, pickedUp: false } }, CALL)
    expect(none.transmissions.map(t => t.sender)).toEqual(['MINER, m06n', 'CAPTAIN'])           // No answer: nothing more is said
    const alone = said(drift({ ...at6, escape: { window: 2, pickedUp: false } }, CALL))
    expect(alone).toBe('MINER, m06n | You came. Nobody else did. | CAPTAIN | Lanterns on the highway. This is a lightboat off m06n, with its pilot aboard. Answer.')
  })
})

test('STORY-L14 a count of one or none takes the words of the script\'s table around it, wherever it stands; any other count reads as its number', () => {
  expect(COUNT_WORDS.length).toBe(7)
  expect(COUNT_WORDS.find(c => c.written === '[N] left on m0Xn. Logged.')!.none).toBeNull()        // never shown with nobody left
  const one = (line: string, ...ns: number[]) => counted(line, ns).line
  expect(one('[N] signals still on m02n.', 1)).toBe('1 signal still on m02n.')
  expect(one('[N] more aboard. [N] signals still on m02n.', 1, 0)).toBe('1 more aboard. No signals left on m02n.')
  expect(one('The Lantern never arrived. [N] people were aboard it.', 0)).toBe('The Lantern never arrived. Nobody was aboard it.')
  expect(one('You brought the Lantern to Earth with [N] people and no cargo.', 0)).toBe('You brought the Lantern to Earth with nobody and no cargo.')
  expect(one('[N] were still on the moons. [N] died in the boats.', 1, 0)).toBe('1 was still on the moons. Nobody died in the boats.')
  expect(one('you risked [N] lives at one in five', 1)).toBe('you risked 1 life at one in five')
  expect(one('[N] left on m0Xn. Logged.', 0)).toBe('0 left on m0Xn. Logged.')
  expect(one('[N] aboard. Room for [N] more.', 0, 1)).toBe('0 aboard. Room for 1 more.')
  expect(counted('[N] and [N]', [3, 4]).next).toBe(2)
})
