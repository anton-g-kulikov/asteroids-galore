import { mkdirSync, writeFileSync } from 'node:fs'
import { test } from 'vitest'
import { ESCAPE_WINDOWS, LANTERN_LOST, M06_REACHABLE, PICKUP_ODDS, ROOM } from '../../src/story/numbers'
import { BUILT, STAYS, flyBuiltStory } from './orbitSim'
import { PILOTS } from './storySim'

// The escape from m06n (the owner, 2026-12-12: "Build it"): whole stories under the built rules, m06n's escape windows
// and its 8 reachable included, with the pilot taking the first window, the second or the last it can (an earlier one
// when full, out of people or low on shields). The pickup is not rolled here: each escape counts its odds, so every set
// of odds in ODDS (the built ones first) is read off the same flights. The Light that Stayed is read as built: the
// Lantern full and the boat leaving with all it could carry. Writes sim/story/out/escape.md (git-ignored).
// SIM_RUNS stories per pilot and way (default 100).
const runs = Number(process.env.SIM_RUNS) || 100
const windows = ESCAPE_WINDOWS, reach = M06_REACHABLE
const ODDS: Record<string, number[]> = {
  [`built ${PICKUP_ODDS.map(x => x * 10).join(' / ')} in 10`]: PICKUP_ODDS,
  'steeper 9 / 6 / 3': [0.9, 0.6, 0.3],
  'flatter 9 / 8 / 7': [0.9, 0.8, 0.7],
}
const WAYS: Record<string, number> = { 'takes the first window': 1, 'stays to the second at most': 2, 'stays to the last': 3 }

test('the escape from m06n', () => {
  const lines = [`# The escape from m06n: ${runs} stories per pilot and way, ${windows} windows, ${reach} of m06n's people reachable, as built`, '']
  const pct = (x: number) => `${Math.round(100 * x)}%`
  const rows: string[] = []
  const flown: Record<string, Record<string, ReturnType<typeof flyBuiltStory>[]>> = {}
  for (const [way, latest] of Object.entries(WAYS)) {
    flown[way] = {}
    for (const [name, skill] of Object.entries(PILOTS)) flown[way][name] = Array.from({ length: runs }, (_, i) => flyBuiltStory(i + 1, skill, { ...STAYS, m06: latest }, BUILT))
  }
  // the flight itself: what the pilot brings out and how it ends, the same for every set of odds
  lines.push('## The flight at m06n', '', '| Way | Pilot | Reach m06n | Boat (seats) | Escaped at window 1 / 2 / 3 | Aboard at the escape | All it could carry | Destroyed | Pulled in (last window missed) | Minutes at m06n |', '|---|---|---|---|---|---|---|---|---|---|')
  for (const [way, byPilot] of Object.entries(flown)) for (const [name, r] of Object.entries(byPilot)) {
    const m = r.map(x => x.m06).filter(x => x !== null)
    const esc = m.filter(x => x.window > 0), n = Math.max(1, m.length)
    const at = (w: number) => pct(m.filter(x => x.window === w).length / n)
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
    lines.push(`| ${way} | ${name} | ${pct(m.length / runs)} | ${mean(m.map(x => x.seats)).toFixed(1)} | ${at(1)} / ${at(2)} / ${at(3)} | ${mean(esc.map(x => x.aboard)).toFixed(1)} | ${pct(esc.filter(x => x.aboard >= Math.min(x.seats, reach)).length / n)} | ${pct(m.filter(x => x.destroyed).length / n)} | ${pct(m.filter(x => x.pulledIn).length / n)} | ${mean(m.map(x => x.seconds / 60)).toFixed(1)} |`)
  }
  // the odds: what the pickup makes of those flights
  lines.push('', '## People and endings, by the odds of a pickup', '', 'Of the stories that reach m06n. The Light that Stayed: the Lantern full (70) and the boat leaving with all it could carry. "Saved from m06n": those aboard times the odds of their window. Endings: Home and The light that stayed (Lantern home, boat picked up), Lightboat (Lantern lost, boat picked up), Adrift (escaped, not picked up; Lantern home / lost), Lost at the heart (destroyed or pulled in).', '',
    '| Odds | Way | Pilot | Aboard | Saved from m06n | Captain lives | Home | The light that stayed | Lightboat | Adrift (Lantern home / lost) | Lost at the heart |', '|---|---|---|---|---|---|---|---|---|---|---|')
  for (const [on, odds] of Object.entries(ODDS)) for (const [way, byPilot] of Object.entries(flown)) for (const [name, r] of Object.entries(byPilot)) {
    const reached = r.filter(x => x.m06 !== null), n = Math.max(1, reached.length)
    let saved = 0, aboard = 0, lives = 0, home = 0, stayed = 0, lightboat = 0, adriftHome = 0, adriftLost = 0, heart = 0
    for (const x of reached) {
      const m = x.m06!
      if (m.window === 0) { heart++; continue }
      const p = odds[m.window - 1]
      aboard += m.aboard; saved += m.aboard * p; lives += p
      const full = x.lanternAboard >= ROOM && m.aboard >= Math.min(m.seats, reach)
      if (full) stayed += p * (1 - LANTERN_LOST); else home += p * (1 - LANTERN_LOST)
      lightboat += p * LANTERN_LOST
      adriftHome += (1 - p) * (1 - LANTERN_LOST); adriftLost += (1 - p) * LANTERN_LOST
    }
    rows.push(`| ${on} | ${way} | ${name} | ${(aboard / n).toFixed(1)} | ${(saved / n).toFixed(1)} | ${pct(lives / n)} | ${pct(home / n)} | ${pct(stayed / n)} | ${pct(lightboat / n)} | ${pct(adriftHome / n)} / ${pct(adriftLost / n)} | ${pct(heart / n)} |`)
  }
  lines.push(...rows)
  mkdirSync(new URL('./out/', import.meta.url), { recursive: true })
  writeFileSync(new URL(`./out/${process.env.ORBIT_OUT ?? 'escape'}.md`, import.meta.url), lines.join('\n') + '\n')
}, 3_600_000)
