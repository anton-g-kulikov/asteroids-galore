import { expect, test } from 'vitest'
import { latencyFor } from '../../src/audio/webAudio'

test('SFX-11 on Android the game asks for a steadier audio buffer; elsewhere for the smallest', () => {
  // Measured 2026-12-05: with the smallest buffer a Pixel 9 Pro had gaps in the sound 1-5% of the time, with 'balanced' (20 ms) none
  expect(latencyFor('Mozilla/5.0 (Linux; Android 17; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36')).toBe('balanced')
  expect(latencyFor('Mozilla/5.0 (Linux; Android 13; Pixel 4a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36')).toBe('balanced')
  // the iPhone and desktops keep the quickest response: they have no gaps to cure
  expect(latencyFor('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1')).toBe('interactive')
  expect(latencyFor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36')).toBe('interactive')
  expect(latencyFor('')).toBe('interactive')
})
