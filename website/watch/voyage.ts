// The Lantern's flight home after the pilot leaves it at m06n, as the novel has it (chapters 6 and 11, and the
// Decision Log Review). The figures are the book's; the rota is one that fits them, not one the book gives.

export const VOYAGE = {
  days: 38,
  aboard: 54,
  cradles: 36,
  /** Never out of a cradle: "The children stay in. So does the old man." The old man is 0117. Three children is a reading of the text. */
  stayIn: ['CHILD', 'CHILD', 'CHILD', '0117'],
  /** Out of a cradle on any one day: everyone the 36 cradles cannot hold. */
  outPerDay: 18,
  /** Four days of water for a crew of 36 awake, in person-days. */
  waterLoaded: 144,
  /** Drunk in the ten rescue hours, before the shifts start. */
  waterDrunkBefore: 5,
  /** A day out of a cradle: one tab and a fifth of a day's water. */
  waterPerDayOut: 0.2,
  tabsPerDayOut: 1,
} as const

/** The people who take turns out of the cradles: everyone aboard but those who stay in. */
export const ADULTS = VOYAGE.aboard - VOYAGE.stayIn.length

/** The name 1263's list gives the person at a place on it, counted from 1. She puts herself first. */
export const listName = (place: number) => (place === 1 ? '1263' : String(place))

/**
 * Who is out of a cradle on a day (1 to 38): places on the list, from 1. The list is run in order, 18 a day,
 * coming round to the top again, so nobody is out two days running and each is out 13 or 14 days in all.
 */
export function outOn(day: number): number[] {
  const start = VOYAGE.outPerDay * (day - 1)
  return Array.from({ length: VOYAGE.outPerDay }, (_, k) => ((start + k) % ADULTS) + 1).sort((a, b) => a - b)
}

/** Water at the start of the shifts: what was loaded, less what the rescue drank. */
export const WATER_AT_START = VOYAGE.waterLoaded - VOYAGE.waterDrunkBefore

/** Water used in a day: a fifth of a day's water for each person out. */
export const WATER_PER_DAY = VOYAGE.outPerDay * VOYAGE.waterPerDayOut

/** Water left at the end of a day, in person-days; day 0 is the start of the shifts. Rounded to a tenth. */
export const waterLeft = (day: number) => Math.round((WATER_AT_START - WATER_PER_DAY * day) * 10) / 10

/** Tabs used up to the end of a day. */
export const tabsUsed = (day: number) => VOYAGE.outPerDay * VOYAGE.tabsPerDayOut * day

/** The day the log marks: four lines, and the book does not say what they were about. */
export const LOG_DAY = 22

/** What the log says beside its daily record, on the days the book gives anything. Day 22 and 38 have boxes of their own. */
export const LOG: Record<number, string> = {
  1: 'The ship runs the lids to 1263’s list. She is out first.',
}

/** The people the page can follow: the only places on the list the book gives. */
export const FOLLOW = [
  { name: '1263', place: 1 },
  { name: '0117', stayIn: true },
] as const
