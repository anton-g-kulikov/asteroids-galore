import { expect, test } from 'vitest'
import { noteMidi } from '../../src/audio/scored'
import { KEY, callPlan, channelClosePlan, chosenPlan, countPlan, keyPlan, lampPlan, ringRoot, ringSteps } from '../../src/audio/storyScored'

const AM = 0, F = 1
const short = (p: ReturnType<typeof callPlan>) => p.notes.map(n => [n.voice, n.midi.join('+'), n.at, n.len, n.vel])

test('SFX-S01 each voice has its two-note call, on the chord the music is on; the Pilot and miners played by hand, the faint miner on the far piano', () => {
  const half = () => 0.5, none = () => 0, r = (p: ReturnType<typeof callPlan>) => p.notes.map(n => [n.voice, n.midi.join('+'), Number(n.at.toFixed(4)), n.len, Number(n.vel.toFixed(4))])
  expect(short(callPlan('lantern', AM, false, none))).toEqual([['arp', '69', 0, 0.08, 0.92], ['arp', '81', 0.12, 0.12, 0.92]])          // the Lantern: exact every time
  expect(short(callPlan('lantern', AM, false, half))).toEqual(short(callPlan('lantern', AM, false, none)))
  expect(r(callPlan('pilot', AM, false, none))).toEqual([['bell', '69', 0, 0.18, 0.82], ['bell', '72', 0.115, 0.3, 0.82]])            // A, then A minor's third; early and soft
  expect(r(callPlan('pilot', F, false, half))).toEqual([['bell', '65', 0.01, 0.18, 0.91], ['bell', '69', 0.14, 0.3, 0.91]])          // F major's third is A; on time, 10 ms late first
  expect(r(callPlan('miner', AM, false, () => 1))).toEqual([['piano', '72', 0.02, 0.2, 0.36], ['piano', '76', 0.165, 0.5, 0.33]])  // late, full strength
  const far = callPlan('miner', AM, true, () => 1)
  expect(r(far)).toEqual([['far', '72', 0.02, 0.2, 0.34], ['far', '76', 0.165, 0.5, 0.32]])                                     // the miner's notes, far away
  expect(far.notes.map(n => n.gate ?? false)).toEqual([true, false])                                                            // the broken gate starts with the first
  expect(short(channelClosePlan())).toEqual([['hat', '', 0, '64n', 0.3]])
})

test('SFX-S02 the ring: a swell on the root nearest 45, the arpeggio climbing at quarters of the hold; a choice made, lighter or heavy', () => {
  expect(ringRoot(AM)).toBe(45)
  expect(ringSteps(AM)).toEqual([{ midi: 57, share: 0, vel: 0.35 }, { midi: 64, share: 0.25, vel: 0.45 }, { midi: 69, share: 0.5, vel: 0.55 }, { midi: 76, share: 0.75, vel: 0.65 }])
  expect(short(chosenPlan(false, AM))).toEqual([['bell', '69+76+81', 0, 0.5, 0.7], ['pad', '57+64+69', 0, 0.35, 0.5], ['arp', '81', 0, 0.12, 0.6]])
  const heavy = short(chosenPlan(true, AM))
  expect(heavy.slice(0, 2).map(n => n[3])).toEqual([1.2, 1.8])
  expect(heavy[3]).toEqual(['bass', '33', 0, 2.4, 0.45])
})

test('SFX-S03 the manifest\'s counts and the lamp: on Earth the bell an octave up, by another ship as written, left behind the falling pair, dead the pad and a falling bass, missing silent', () => {
  expect(countPlan('earth', AM).notes[0].midi).toEqual(['A3', 'C4', 'E4', 'B4'].map(n => noteMidi(n) + 12))
  expect(countPlan('anotherShip', AM).notes[0].midi).toEqual(['A3', 'C4', 'E4', 'B4'].map(noteMidi))
  expect(short(countPlan('left', AM))).toEqual([['piano', String(noteMidi('F5')), 0, 0.2, 0.85], ['piano', String(noteMidi('E5')), 0.16, 0.7, 0.65]])
  expect(countPlan('dead', AM).notes[1]).toMatchObject({ voice: 'bass', midi: [33], slideTo: 28 })
  expect(countPlan('missing', AM).notes).toEqual([])
  expect(short(lampPlan(AM))).toEqual([['bell', '81', 0, 0.5, 1]])
})

test('SFX-S05 the typewriter\'s key: a click and a blip together, the blip on the voice\'s own note 19 lower; the Lantern and cards alike, the Pilot and miners by hand, the faint voice at 0.35', () => {
  const k = (p: ReturnType<typeof keyPlan>) => p.notes.map(n => [n.voice, n.midi.join('+'), n.at, n.len, Number(n.vel.toFixed(3))])
  expect(KEY.lower).toBe(19)
  expect(k(keyPlan('lantern', false, () => 0.5))).toEqual([['keyClick', '', 0, 0.03, 0.85], ['keyBlip', '62', 0, 0.03, 0.85]])
  expect(k(keyPlan('card', false, () => 0.5))).toEqual([['keyClick', '', 0, 0.03, 0.85], ['keyBlip', '57', 0, 0.03, 0.85]])
  expect(k(keyPlan('pilot', false, () => 0))).toEqual([['keyClick', '', 0, 0.03, 0.7], ['keyBlip', '65', 0, 0.03, 0.7]])
  expect(k(keyPlan('miner', false, () => 1))).toEqual([['keyClick', '', 0, 0.03, 1], ['keyBlip', '60', 0.004, 0.03, 1]])
  expect(k(keyPlan('miner', true, () => 1))).toEqual([['keyClick', '', 0, 0.03, 0.35], ['keyBlip', '45', 0.004, 0.03, 0.35]])
  expect(keyPlan('lantern', false).notes[1].at).toBe(0)                    // the Lantern is never late
})
