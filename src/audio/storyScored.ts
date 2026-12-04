// The story screens' sounds (accepted by the owner, 2026-11-22: "Send as proposed"; the Music
// Producer's proposal, the Game Composer's spec). Like scored.ts, this needs no audio: it says
// which instrument plays which notes on the chord the music is on. effects.ts plays them; the
// ring's swell and the far piano's broken gate are wired there. The open channel's noise under
// typing is gone (the owner, 2026-12-05: "remove the 'noise'"); its closing tick stays.

import { CHORDS } from '../music/score'
import { noteMidi, type FxNote, type FxPlan } from './scored'
import type { Mark, Voice } from '../story/view'

const near = (pc: number, target: number) => pc + 12 * Math.round((target - pc) / 12)
const tones = (chord: number) => {
  const ch = CHORDS[chord] ?? CHORDS[0]
  const r = noteMidi(ch.bass) % 12
  return {
    ch,
    root: (t: number) => near(r, t),
    fifth: (t: number) => near((r + 7) % 12, t),
    third: (t: number) => near((r + (chord === 0 ? 3 : 4)) % 12, t),   // A minor's third is minor; F, C and G are major
  }
}
const note = (voice: FxNote['voice'], midi: number[], at: number, len: FxNote['len'], vel = 1): FxNote => ({ voice, midi, at, len, vel })
const plan = (notes: FxNote[]): FxPlan => ({ notes, cut: false })

/** Played by hand (the owner, 2026-12-05): the first note up to 20 ms late, every later note up to 25 ms either side of its time, each a little softer, at random. */
export const BY_HAND = { firstLate: 0.02, swing: 0.025, softest: 0.82 }
function byHand(notes: FxNote[], rand: () => number): FxNote[] {
  return notes.map((n, i) => ({
    ...n,
    at: i === 0 ? n.at + BY_HAND.firstLate * rand() : Math.max(0, n.at + BY_HAND.swing * (2 * rand() - 1)),
    vel: n.vel * (BY_HAND.softest + (1 - BY_HAND.softest) * rand()),
  }))
}

/**
 * A transmission arriving: each voice's two-note call, as the sender's name appears (script version 2; the
 * owner chose the Composer's calls on 2026-12-05). The Lantern's arpeggio, exact every time; the Pilot (and
 * the Captain) the bell's root then third; a miner the piano's third then fifth; the faint miner on m06n the
 * same notes on the far piano, broken up. The Pilot's and the miners' are played by hand.
 */
export function callPlan(voice: Voice, chord: number, faint = false, rand: () => number = Math.random): FxPlan {
  const { root, fifth, third } = tones(chord)
  if (voice === 'lantern') { const r = root(69); return plan([note('arp', [r], 0, 0.08, 0.92), note('arp', [r + 12], 0.12, 0.12, 0.92)]) }
  const notes = voice === 'pilot' ? [note('bell', [root(69)], 0, 0.18), note('bell', [third(74)], 0.14, 0.3)]
    : faint ? [{ ...note('far', [third(74)], 0, 0.2, 0.34), gate: true }, note('far', [fifth(79)], 0.14, 0.5, 0.32)]
    : [note('piano', [third(74)], 0, 0.2, 0.36), note('piano', [fifth(79)], 0.14, 0.5, 0.33)]
  return plan(byHand(notes, rand))
}

/** The root the ring and the choice are built on. */
export const ringRoot = (chord: number): number => tones(chord).root(45)

/** The arpeggio climbing while the ring fills: root + 12, 19, 24, 31 at a quarter of the hold apart. */
export const ringSteps = (chord: number): { midi: number; share: number; vel: number }[] =>
  [12, 19, 24, 31].map((d, i) => ({ midi: ringRoot(chord) + d, share: i * 0.25, vel: [0.35, 0.45, 0.55, 0.65][i] }))

/** A choice made: root, fifth and octave, no third, the same for both sides; the two that can end the story are heavier. */
export function chosenPlan(heavy: boolean, chord: number): FxPlan {
  const r = ringRoot(chord)
  const notes = [
    note('bell', [r + 24, r + 31, r + 36], 0, heavy ? 1.2 : 0.5, 0.7),
    note('pad', [r + 12, r + 19, r + 24], 0, heavy ? 1.8 : 0.35, 0.5),
    note('arp', [r + 36], 0, 0.12, 0.6),
  ]
  if (heavy) notes.push(note('bass', [r - 12], 0, 2.4, 0.45))
  return plan(notes)
}

/** A count on the manifest, as it appears: its people in the sound they had in flight. Missing has none. */
export function countPlan(mark: Mark, chord: number): FxPlan {
  const { ch, root } = tones(chord)
  const pad = ch.pad.map(noteMidi)
  switch (mark) {
    case 'earth': return plan([note('bell', pad.map(m => m + 12), 0, 0.7)])
    case 'anotherShip': return plan([note('bell', pad, 0, 0.7)])
    case 'left': return plan([note('piano', [noteMidi('F5')], 0, 0.2, 0.85), note('piano', [noteMidi('E5')], 0.16, 0.7, 0.65)])
    case 'dead': { const r = root(45); return plan([note('pad', [r, r + 7, r + 12], 0, 0.6, 0.5), { ...note('bass', [r - 12], 0, 0.6, 0.35), slideTo: r - 17 }]) }
    default: return plan([])
  }
}

/** The lamp of the ending reached lights: one bell note. */
export const lampPlan = (chord: number): FxPlan => plan([note('bell', [tones(chord).root(81)], 0, 0.5)])

/**
 * The electronic typewriter (the owner, 2026-12-05: "Send like this", at 24 strokes a second; then an
 * octave and a fifth lower, "Ok, let's make like that"; the Composer's spec). A key is a click and a short blip struck together, the blip on
 * the voice's own fixed note, not the chord's. The Lantern and cards strike every key alike; the Pilot and
 * the miners by hand, harder or softer and the blip up to 4 ms late; the faint voice from m06n at a third.
 */
export const KEY = { lower: 19, midi: { lantern: 81, pilot: 84, miner: 79, faint: 64, card: 76 }, even: 0.85, hand: [0.7, 1] as const, lateBlip: 0.004, faint: 0.35, len: 0.03 }

export function keyPlan(voice: Voice | 'card', faint: boolean, rand: () => number = Math.random): FxPlan {
  const byHand = voice === 'pilot' || voice === 'miner'
  const vel = (byHand ? KEY.hand[0] + (KEY.hand[1] - KEY.hand[0]) * rand() : KEY.even) * (faint ? KEY.faint : 1)
  const midi = KEY.midi[faint ? 'faint' : voice] - KEY.lower
  return plan([note('keyClick', [], 0, KEY.len, vel), note('keyBlip', [midi], byHand ? KEY.lateBlip * rand() : 0, KEY.len, vel)])
}

/** The channel closing: one small hat tick. */
export const channelClosePlan = (): FxPlan => plan([note('hat', [], 0, '64n', 0.3)])
