// What a story keeps on the device: the story under way (between screens, so it can be resumed),
// and which of the endings have been reached (the manifest's lamps, the one thing kept
// between stories). Nothing goes to the cloud.

import { ORE_KEPT } from './numbers'
import { ENDINGS, newStory, type Ending, type StoryState } from './story'

export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const STORY_KEY = 'asteroids-galore-story-v1'
export const LAMPS_KEY = 'asteroids-galore-story-lamps'

export function saveStory(store: Store | null, s: StoryState): void {
  try { store?.setItem(STORY_KEY, JSON.stringify(s)) } catch { /* kept for this visit only */ }
}

/** The saved story, or null; anything unreadable or from another shape counts as none. */
export function loadStory(store: Store | null): StoryState | null {
  try {
    const raw = store?.getItem(STORY_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Partial<StoryState> & Pick<StoryState, 'boats'>
    const fresh = newStory()
    // a story saved before today's rules: going back has been explained if it got past m00n's first flight, and every boat aboard is ready
    if (!('goingBackTold' in s)) s.goingBackTold = (s.trips ?? 0) > 0 || (s.moon ?? 0) > 0
    // saved under script version 1, where the voice from m06n was the Foreman's
    const v1 = s as { foremanHeard?: boolean }
    if (!('m06nHeard' in s)) s.m06nHeard = v1.foremanHeard ?? (s.moon ?? 0) >= 5
    s.boats = (s.boats as string[]).map(b => b === 'lost' ? 'lost' : 'ready') as StoryState['boats']
    // saved before shields cost ore: every boat full, the ore whole while it is aboard, nothing spent
    const old = s as { shields?: number }
    if (!('boatShields' in s)) {
      s.boatShields = [fresh.boatShields[0], fresh.boatShields[1], fresh.boatShields[2]]
      s.ore = s.oreAboard === false ? ORE_KEPT : fresh.ore
      s.oreSpent = 0
      delete old.shields
    }
    if (!('escape' in s)) s.escape = null                  // saved before m06n's escape: a story mid-way has not had one
    if (Object.keys(fresh).some(k => !(k in s)) || s.phase === 'ending') return null
    return s as StoryState
  } catch { return null }
}

export function clearStory(store: Store | null): void {
  try { store?.removeItem(STORY_KEY) } catch { /* nothing to do */ }
}

export function loadLamps(store: Store | null): Ending[] {
  try {
    const list = JSON.parse(store?.getItem(LAMPS_KEY) ?? '[]') as unknown
    return Array.isArray(list) ? ENDINGS.filter(e => list.includes(e)) : []
  } catch { return [] }
}

export function saveLamps(store: Store | null, lamps: Ending[]): void {
  try { store?.setItem(LAMPS_KEY, JSON.stringify(lamps)) } catch { /* kept for this visit only */ }
}
