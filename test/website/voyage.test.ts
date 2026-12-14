import { expect, test } from 'vitest'
import { ADULTS, VOYAGE, WATER_AT_START, listName, outOn, tabsUsed, waterLeft } from '../../website/watch/voyage'

const days = Array.from({ length: VOYAGE.days }, (_, i) => i + 1)

test('WATCH-01 every day 18 are out and the other 36 fill the cradles exactly', () => {
  expect(ADULTS).toBe(50)
  for (const d of days) {
    const out = outOn(d)
    expect(new Set(out).size).toBe(18)
    expect(out.every(p => p >= 1 && p <= ADULTS)).toBe(true)
    expect(VOYAGE.aboard - out.length).toBe(VOYAGE.cradles)
  }
})

test('WATCH-02 nobody is out two days running, and each is out 13 or 14 days', () => {
  for (const d of days.slice(1)) expect(outOn(d).filter(p => outOn(d - 1).includes(p))).toEqual([])
  const count = new Map<number, number>()
  for (const d of days) for (const p of outOn(d)) count.set(p, (count.get(p) ?? 0) + 1)
  expect(count.size).toBe(ADULTS)
  for (const n of count.values()) expect([13, 14]).toContain(n)
  expect([...count.values()].reduce((a, b) => a + b, 0)).toBe(684)
})

test('WATCH-03 1263 is first on her own list and out on day 1', () => {
  expect(listName(1)).toBe('1263')
  expect(outOn(1)).toContain(1)
})

test('WATCH-04 the water runs from 139 to 2.2 person-days, and 684 tabs are used', () => {
  expect(WATER_AT_START).toBe(139)
  expect(waterLeft(0)).toBe(139)
  expect(waterLeft(1)).toBe(135.4)
  expect(waterLeft(38)).toBe(2.2)
  expect(tabsUsed(38)).toBe(684)
})
