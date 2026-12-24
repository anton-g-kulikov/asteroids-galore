// Steering state: which side of the screen is held, by key or by thumb.

export interface Input {
  key(side: 'left' | 'right', down: boolean): void
  /** A pointer went down at `x` on a screen `width` wide. */
  pointer(id: number, x: number, width: number): void
  /** Sliding a thumb across the middle switches direction without lifting. */
  movePointer(id: number, x: number, width: number): void
  release(id: number): void
  clear(): void
  /** -1 left, 1 right, 0 straight. Both sides held = hold course. */
  steer(): number
}

/** The letter keys the game answers to, by where they sit: steering (A, D), the sound (M) and the music (N). */
const BY_PLACE: Record<string, string> = { KeyA: 'a', KeyD: 'd', KeyM: 'm', KeyN: 'n' }

/**
 * The key a keydown or keyup names, with the game's letter keys read by where they sit, not what they type: on a Russian layout
 * A, D, M and N type "ф", "в", "ь" and "т" (the owner, 2026-12-23: "Yes, fix the keys"; 2026-12-24: M and N "the same").
 */
export const keyName = (e: { key: string, code?: string }): string => (e.code && BY_PLACE[e.code]) || e.key

/** The side a key steers to: the arrows, or A and D. */
export const keySide = (key: string): 'left' | 'right' | null =>
  key === 'ArrowLeft' || key === 'a' || key === 'A' ? 'left' :
  key === 'ArrowRight' || key === 'd' || key === 'D' ? 'right' : null

export function createInput(): Input {
  const pointers = new Map<number, -1 | 1>()   // pointerId -> left side | right side
  const keys = { left: false, right: false }
  const sideOf = (x: number, width: number) => x < width / 2 ? -1 : 1

  return {
    key(side, down) { keys[side] = down },
    pointer(id, x, width) { pointers.set(id, sideOf(x, width)) },
    movePointer(id, x, width) { if (pointers.has(id)) pointers.set(id, sideOf(x, width)) },
    release(id) { pointers.delete(id) },
    clear() { pointers.clear(); keys.left = keys.right = false },
    steer() {
      let l = keys.left, r = keys.right
      for (const side of pointers.values()) { if (side < 0) l = true; else r = true }
      return (r ? 1 : 0) - (l ? 1 : 0)
    },
  }
}
