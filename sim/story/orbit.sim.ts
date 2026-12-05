import { mkdirSync, writeFileSync } from 'node:fs'
import { test } from 'vitest'
import { BUILT, STAYS, flyBuiltStory, type Pilot, type Rules } from './orbitSim'
import { PILOTS } from './storySim'

// Flies SIM_RUNS stories (default 100) per pilot through the built story mode, for each way of
// playing in ORBIT_VARIANTS (names split by |, all by default), under each set of rules in ORBIT_RULES (the built
// ones by default), and writes sim/story/out/orbit.md (git-ignored).
const runs = Number(process.env.SIM_RUNS) || 100
const VARIANTS: Record<string, Pilot> = {
  'stays, biggest boat': STAYS,
  'takes every wormhole, biggest boat': { ...STAYS, takeEvery: true },
  'stays, the four while it lasts': { ...STAYS, boat: 'four' },
}

// The rules to fly (names split by |, in ORBIT_RULES; the built ones by default).
const RULES: Record<string, Rules> = {
  'as play tested: gain 1.3, shields kept': { gain: 1.3, recharge: false },
  'recharge, gain 1.3': { gain: 1.3, recharge: true },
  'recharge, gain 0.9': { gain: 0.9, recharge: true },
  '0.6.1: recharge, gain 0.65': { gain: 0.65, recharge: true },
  [`built: ore, recharge whenever it can, gain ${BUILT.gain}`]: BUILT,
  [`built: ore, recharge at 1 or none, gain ${BUILT.gain}`]: { ...BUILT, ore: 'low' },
}

test('story mode as built, on the orbit', () => {
  const onlyRules = process.env.ORBIT_RULES?.split('|') ?? [`built: ore, recharge whenever it can, gain ${BUILT.gain}`]
  const only = process.env.ORBIT_VARIANTS?.split('|')
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
  const pc = (xs: boolean[]) => Math.round(100 * xs.filter(Boolean).length / runs)
  const lines = [`# Story mode as built: ${runs} stories per pilot`, '', '| Rules | Way of playing | Pilot | Out of boats | Boats lost | On the Lantern | Left | Dead | Home from m06n | Lantern full | Moons 00–03 in one flight | Laps stayed | Seconds a lap | Flights | Minutes (max) | Third trips | Boats stuck | People in them | Recharges | Ore at the drop | Nothing to drop |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|']
  for (const [rn, rules] of Object.entries(RULES)) {
   if (!onlyRules.includes(rn)) continue
   for (const [vn, v] of Object.entries(VARIANTS)) {
    if (only && !only.includes(vn)) continue
    for (const [name, skill] of Object.entries(PILOTS)) {
      const r = Array.from({ length: runs }, (_, i) => flyBuiltStory(i + 1, skill, v, rules))
      const lapSec = r.reduce((a, x) => a + x.lapSeconds, 0) / Math.max(1, r.reduce((a, x) => a + x.laps, 0))
      lines.push(`| ${rn} | ${vn} | ${name} | ${pc(r.map(x => x.out))}% | ${mean(r.map(x => x.boatsLost)).toFixed(2)} | ${mean(r.map(x => x.lantern)).toFixed(1)} | ${mean(r.map(x => x.left)).toFixed(1)} | ${mean(r.map(x => x.dead)).toFixed(1)} | ${mean(r.map(x => x.home06)).toFixed(1)} | ${pc(r.map(x => x.full))}% | ${mean(r.map(x => x.oneFlight)).toFixed(1)} of 4 | ${mean(r.map(x => x.stays)).toFixed(1)} | ${lapSec.toFixed(0)} | ${mean(r.map(x => x.flights)).toFixed(1)} | ${mean(r.map(x => x.minutes)).toFixed(1)} (${Math.max(...r.map(x => x.minutes)).toFixed(1)}) | ${mean(r.map(x => x.lastTrips)).toFixed(2)} | ${mean(r.map(x => x.stuckBoats)).toFixed(2)} | ${mean(r.map(x => x.stuckAboard)).toFixed(2)} | ${mean(r.map(x => x.recharges)).toFixed(1)} | ${mean(r.filter(x => x.reachedDrop).map(x => x.oreAtDrop)).toFixed(1)} | ${pc(r.map(x => x.nothingToDrop))}% |`)
    }
   }
  }
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true })
  writeFileSync(new URL(`./out/${process.env.ORBIT_OUT ?? 'orbit'}.md`, import.meta.url), lines.join('\n') + '\n')
}, 3_600_000)
