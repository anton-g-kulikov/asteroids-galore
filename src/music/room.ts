import * as Tone from 'tone'
import { INSTRUMENTS } from './score'

// The one reverb the music and the sound effects share. The game had five; on a Pixel 4a their work
// together was more than the phone could do in real time, even silent (see _meta/performance-audit.md,
// step 2). It is the music's own room, stereo with its 3.2 s tail, and plays straight to the speakers:
// the music sends into it after its own level, fade, slow-motion low-pass and switch, so those still
// govern its share of the tail.

export type RoomUser = 'music' | 'effects'

/**
 * The room stepping down when the sound starves (src/audio/starveWatch.ts): its return fades to silence
 * over `fade` seconds (the Composer, 2026-12-05), and is cut off at `off`, so it stops costing. After
 * the fade its tail can no longer be heard; waiting for it to die cost a hot Pixel 4a the very work it
 * could not do, and a crash in those seconds broke the sound. A new run brings it back over `back`.
 */
export const ROOM_STEP = { fade: 1, off: 1.05, back: 0.5 }

export interface Room {
  /** Where the sends go in. */
  readonly input: Tone.Gain
  /**
   * The music switched on or off, the sound effects muted or not. With neither in use the room is
   * cut off from the speakers, so the phone does no work for it.
   */
  use(who: RoomUser, on: boolean): void
  /** The sound is starving: fade the room out and stop its work. */
  stepDown(): void
  /** A new run: the room back. */
  restore(): void
  readonly steppedDown: boolean
}

let room: Room | null = null

/** The room for Tone.js's current context: made by whichever of the music and the effects loads first. */
export function sharedRoom(): Room {
  if (room && room.input.context === Tone.getContext()) return room
  const input = new Tone.Gain(1)
  const verb = new Tone.Reverb(INSTRUMENTS.reverb)
  const ret = new Tone.Gain(1)
  input.connect(verb)
  verb.connect(ret)
  const using = new Set<RoomUser>(['music', 'effects'])
  let connected = false, down = false, cut: ReturnType<typeof setTimeout> | undefined
  const wire = () => {
    const want = using.size > 0
    if (want === connected) return
    if (want) ret.toDestination(); else ret.disconnect()
    connected = want
  }
  wire()
  room = {
    input,
    get steppedDown() { return down },
    use(who, on) {
      if (on) using.add(who); else using.delete(who)
      wire()
    },
    stepDown() {
      if (down) return
      down = true
      const t = Tone.now()
      ret.gain.cancelScheduledValues(t)
      ret.gain.rampTo(0, ROOM_STEP.fade, t)
      cut = setTimeout(() => { if (down) verb.disconnect() }, ROOM_STEP.off * 1000)
    },
    restore() {
      if (!down) return
      down = false
      clearTimeout(cut)
      verb.disconnect(); verb.connect(ret)
      const t = Tone.now()
      ret.gain.cancelScheduledValues(t)
      ret.gain.rampTo(1, ROOM_STEP.back, t)
    },
  }
  return room
}
