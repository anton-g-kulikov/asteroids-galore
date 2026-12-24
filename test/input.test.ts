import { expect, test } from 'vitest'
import { createInput, keyName, keySide } from '../src/game/input'

test('INP-01 keys and pointers steer left, right, or hold course', () => {
  const i = createInput()
  expect(i.steer()).toBe(0)
  i.key('left', true)
  expect(i.steer()).toBe(-1)
  i.key('right', true)
  expect(i.steer()).toBe(0)
  i.key('left', false)
  expect(i.steer()).toBe(1)
  i.key('right', false)

  i.pointer(1, 40, 400)
  expect(i.steer()).toBe(-1)
  i.pointer(2, 300, 400)
  expect(i.steer()).toBe(0)   // both thumbs down
})

test('INP-02 sliding across the middle switches side; releasing clears', () => {
  const i = createInput()
  i.pointer(1, 40, 400)
  i.movePointer(1, 260, 400)
  expect(i.steer()).toBe(1)
  i.movePointer(7, 10, 400)   // a pointer that is not down is ignored
  expect(i.steer()).toBe(1)
  i.release(1)
  expect(i.steer()).toBe(0)
})

test('INP-03 losing focus clears all held input', () => {
  const i = createInput()
  i.key('left', true)
  i.pointer(1, 300, 400)
  i.clear()
  expect(i.steer()).toBe(0)
})

test('INP-04 A and D steer, and M and N switch the sound and the music, in any keyboard layout', () => {
  expect([keySide('ArrowLeft'), keySide('a'), keySide('A'), keySide('ArrowRight'), keySide('d'), keySide('D'), keySide('s')])
    .toEqual(['left', 'left', 'left', 'right', 'right', 'right', null])
  expect(keySide(keyName({ key: 'ф', code: 'KeyA' }))).toBe('left')      // a Russian layout
  expect(keySide(keyName({ key: 'в', code: 'KeyD' }))).toBe('right')
  expect(keySide(keyName({ key: 'Ф', code: 'KeyA' }))).toBe('left')      // with Shift or Caps Lock
  expect(keyName({ key: 'ArrowLeft', code: 'ArrowLeft' })).toBe('ArrowLeft')
  expect(keyName({ key: 'ь', code: 'KeyM' })).toBe('m')                  // the sound and the music, the same
  expect(keyName({ key: 'т', code: 'KeyN' })).toBe('n')
  expect(keyName({ key: 'ы', code: 'KeyS' })).toBe('ы')                  // other keys keep what they type
  expect(keyName({ key: 'a' })).toBe('a')                                // no code given
})
