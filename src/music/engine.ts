import * as Tone from 'tone'
import type { MusicEngine } from './conductor'
import { sharedRoom } from './room'
import { useGameContext } from './toneContext'
import {
  INSTRUMENTS as I, LAYERS, LAYER_OF, heard, MELODY_LENGTH, MUSIC, SEND, controlFor, createControlTracker, endBassStep, createSequencer,
  type LayerId, type LeadFx, type Mode, type Note, type Ramp, type Sequencer,
} from './score'

// The music, made by Tone.js. This is the only file that imports it, and it is
// loaded after the game is playable (see main.ts), so the game never waits for it.
// Everything musical comes from score.ts.

/** `context` is the sound effects' audio context: the tap that started them starts the music too. */
/** For checking the music by hand: is it playing, at what tempo, and how many tempo changes Tone.js is holding. */
export interface MusicInspector { transport: string; bpm: number; tempoEvents: number; context: string }

export function createMusicEngine(context: AudioContext): MusicEngine & {
  inspect(): MusicInspector
  duckBass(time: number, hold: number): void
  /** The sound still starves without the reverb (on): the pad goes light from the next chord, for the run; off: the full pad again. */
  lightPad(on: boolean): void
  /** Held out (true): the part plays no new notes until let back in. The game never calls it; the website's Listen page does. */
  mute(id: LayerId, muted: boolean): void
} {
  useGameContext(context)
  const T = Tone.getTransport()

  // music → fade → low-pass (slow motion) → limiter → the music switch → speakers
  const out = new Tone.Gain(1).toDestination()
  const limiter = new Tone.Limiter(MUSIC.limiter).connect(out)
  const masterLP = new Tone.Filter(I.masterLowpass as Partial<Tone.FilterOptions>).connect(limiter)
  const fade = new Tone.Gain(1).connect(masterLP)
  const bus = new Tone.Volume(MUSIC.level).connect(fade)
  // The reverb is the room shared with the sound effects (src/music/room.ts). The sends reach it through
  // their own level, fade, low-pass and switch, set with the ones above, and not through the limiter.
  const room = sharedRoom()
  const wetOut = new Tone.Gain(1).connect(room.input)
  const wetLP = new Tone.Filter(I.masterLowpass as Partial<Tone.FilterOptions>).connect(wetOut)
  const wetFade = new Tone.Gain(1).connect(wetLP)
  const sends = new Tone.Volume(MUSIC.level).connect(wetFade)
  const fades = [fade.gain, wetFade.gain], lowpasses = [masterLP.frequency, wetLP.frequency]

  const gate = {} as Record<LayerId, Tone.Gain>
  for (const { id } of LAYERS) {
    gate[id] = new Tone.Gain(0).connect(bus)
    gate[id].connect(new Tone.Gain(SEND[id]).connect(sends))
  }
  // the lead's own share of the room, by turn (below): it has a gate of its own, opened and closed with the lead's
  const leadWet = new Tone.Gain(0).connect(sends)
  const gatesOf = (id: LayerId) => id === 'lead' ? [gate.lead.gain, leadWet.gain] : [gate[id].gain]

  // Pad: detuned saws, a slow chorus, and a filter that opens with speed.
  const padPump = new Tone.Gain(1).connect(gate.pad)
  const padFilter = new Tone.Filter(I.padFilter as Partial<Tone.FilterOptions>).connect(padPump)
  const chorus = new Tone.Chorus(I.chorus).connect(padFilter).start()
  const pad = new Tone.PolySynth(Tone.Synth, I.pad as Partial<Tone.SynthOptions>).connect(chorus)
  // The light pad, for a phone whose sound still starves once the reverb has stepped down: built now, idle until
  // needed. It takes over at the next chord; the full pad's last chord rings out, then the chorus stops and is cut off.
  const padLight = new Tone.PolySynth(Tone.Synth, { ...I.pad, ...I.padLight } as Partial<Tone.SynthOptions>).connect(padFilter)
  let light = false, chorusCut = false, cutChorus: ReturnType<typeof setTimeout> | undefined
  // Bass: a plucked saw on every eighth note.
  const bassUnder = new Tone.Gain(1).connect(gate.bass)          // steps back under the effects' bass (duckBass)
  const bassPump = new Tone.Gain(1).connect(bassUnder)
  const bass = new Tone.MonoSynth(I.bass as Partial<Tone.MonoSynthOptions>).connect(bassPump)
  // Drums, all synthesized.
  const kick = new Tone.MembraneSynth(I.kick as Partial<Tone.MembraneSynthOptions>).connect(gate.drums)
  const snare = new Tone.NoiseSynth(I.snare as Partial<Tone.NoiseSynthOptions>).connect(new Tone.Filter(I.snareHighpass, 'highpass').connect(gate.drums))
  const snareBody = new Tone.MembraneSynth(I.snareBody as Partial<Tone.MembraneSynthOptions>).connect(gate.drums)
  const hat = new Tone.NoiseSynth(I.hat as Partial<Tone.NoiseSynthOptions>).connect(new Tone.Filter(I.hatHighpass, 'highpass').connect(gate.drums))
  // Arpeggio: a narrow pulse with a dotted-eighth echo.
  const arpDelay = new Tone.FeedbackDelay(I.arpDelay).connect(gate.arp)
  const arp = new Tone.Synth(I.arp as Partial<Tone.SynthOptions>).connect(new Tone.Filter(I.arpLowpass, 'lowpass').connect(arpDelay))
  // Lead: a slow melody on top, on one piano, through one of two sets of effects by turn: an echo, and
  // a share of the room. Both stay up, so one turn's echoes ring on while the next plays. The piano
  // moves to the next turn's echo at that turn's first note, which comes after the lead's long rest,
  // when the last note has died away.
  const route = {} as Record<LeadFx, { in: Tone.Gain; delay: Tone.FeedbackDelay }>
  for (const fx of ['hall', 'echo'] as const) {
    const f = I.leadFx[fx], trim = Tone.dbToGain(f.trim), share = f.room * Math.PI / 2   // as a reverb's wet control mixes
    const delay = new Tone.FeedbackDelay(f.delay).fan(new Tone.Gain(trim * Math.cos(share)).connect(gate.lead), new Tone.Gain(trim * Math.sin(share)).connect(leadWet))
    route[fx] = { in: new Tone.Gain(fx === 'hall' ? 1 : 0).connect(delay), delay }
  }
  let routed: LeadFx = 'hall'
  const routeTo = (to: LeadFx, time: number) => {
    if (to === routed) return
    routed = to
    for (const fx of ['hall', 'echo'] as const) {
      const g = route[fx].in.gain
      g.cancelScheduledValues(time - 0.02); g.setValueAtTime(fx === to ? 0 : 1, time - 0.02); g.linearRampToValueAtTime(fx === to ? 1 : 0, time)
    }
  }
  const pianoIn = new Tone.Gain(1).fan(route.hall.in, route.echo.in)
  const pianoBody = new Tone.PolySynth(Tone.Synth, I.pianoBody as unknown as Partial<Tone.SynthOptions>).connect(pianoIn)
  const pianoHammer = new Tone.PolySynth(Tone.FMSynth, I.pianoHammer as unknown as Partial<Tone.FMSynthOptions>).connect(pianoIn)

  // The game-over screen's bass: its own voice, with its share of the room, after the fade, so it plays
  // while the loop is faded out; before the music switch, which governs it like the rest of the music.
  // Built when the music first starts, so nothing is built at a crash, the sound's busiest moment.
  let endBass: Tone.MonoSynth | null = null
  const buildEndBass = () => {
    if (endBass) return endBass
    endBass = new Tone.MonoSynth(I.endBass as Partial<Tone.MonoSynthOptions>).connect(limiter)
    endBass.connect(new Tone.Gain(I.endBassSend).connect(wetOut))
    return endBass
  }

  let seq: Sequencer = createSequencer(Math.random)   // the rests: Math.random, never the run's seeded numbers
  const tracker = createControlTracker()
  let at: { mode: Mode; speed: number; depth: number; level: number } = { mode: 'silent', speed: 1, depth: 0, level: 1 }
  let step = 0, playing = false
  let ending = false, overStep = 0               // the game-over bass, and its sixteenths since the ship was lost
  // the chord each recent sixteenth was scheduled with, for the sound effects: [audio time, chord]
  const chords: [number, number][] = []

  const fadeOf = (id: LayerId, on: boolean) => { const l = LAYERS.find(x => x.id === id)!; return on ? l.fadeIn : l.fadeOut }
  const fadedAt = {} as Record<LayerId, number>   // when each layer's last fade-out ends; its notes are not played after
  const muted = {} as Partial<Record<LayerId, boolean>>   // parts held out by hand (mute): their notes are not played
  const rampGate = (id: LayerId, on: boolean, time: number, over = fadeOf(id, on)) => {
    if (!on) fadedAt[id] = time + over
    for (const g of gatesOf(id)) {
      g.cancelScheduledValues(time)
      g.rampTo(on ? 1 : 0, over, time)
    }
  }
  const duck = (param: Tone.Param<'gain'>, time: number) => {
    param.cancelScheduledValues(time)
    param.setValueAtTime(I.duck.to, time)
    param.linearRampToValueAtTime(1, time + I.duck.back)
  }
  const hz = (n: string, semis: number) => Tone.Frequency(n).transpose(semis).toFrequency()

  function play(n: Note, time: number) {
    switch (n.voice) {
      case 'pad':
        (light ? padLight : pad).triggerAttackRelease(n.notes.map(x => hz(x, n.semis)), Tone.Time('2m').toSeconds() * I.padLength, time, n.vel)
        if (light && !chorusCut && cutChorus === undefined) {        // the full pad's last chord has been let go by now: its release, then the chorus goes
          cutChorus = setTimeout(() => { if (light) { chorus.stop(); chorus.disconnect(); chorusCut = true } cutChorus = undefined }, (time - Tone.now() + I.pad.envelope.release + 0.1) * 1000)
        }
        break
      case 'bass': bass.triggerAttackRelease(hz(n.notes[0], n.semis), n.dur, time, n.vel); break
      case 'kick': kick.triggerAttackRelease(hz(n.notes[0], n.semis), n.dur, time); break
      case 'snare': snare.triggerAttackRelease(n.dur, time, n.vel); break
      case 'snareBody': snareBody.triggerAttackRelease(hz(n.notes[0], n.semis), n.dur, time); break
      case 'hat': hat.triggerAttackRelease(n.dur, time, n.vel); break
      case 'arp': arp.triggerAttackRelease(hz(n.notes[0], n.semis), n.dur, time, n.vel); break
      case 'lead': {
        routeTo(n.fx ?? 'hall', time)
        const f = hz(n.notes[0], n.semis), d = (n.len ?? 4) * 15 / T.bpm.value * MELODY_LENGTH
        pianoBody.triggerAttackRelease(f, d, time, n.vel); pianoHammer.triggerAttackRelease(f, d, time, n.vel); break
      }
    }
  }

  // Counted here, not read back from the transport at every sixteenth.
  T.scheduleRepeat(time => {
    if (ending) {                                // the bass alone, from the counted steps
      const n = endBassStep(overStep++)
      if (n) {
        buildEndBass().triggerAttackRelease(n.note, MUSIC.over.len, time, MUSIC.over.vel)
        chords.push([time, n.chord]); if (chords.length > 8) chords.shift()   // the sound effects follow its root
      }
      return
    }
    chords.push([time, Math.floor(step / 32) % 4]); if (chords.length > 8) chords.shift()
    const st = seq.step(step++, at)
    for (const g of st.gates) rampGate(g.id, g.on, time)
    for (const f of st.fades) rampGate(f.id, false, time, f.bars * 4 * 60 / T.bpm.value)   // bars at the current tempo
    for (const n of st.notes) if (!muted[LAYER_OF[n.voice]] && heard(seq.gates[LAYER_OF[n.voice]], time, fadedAt[LAYER_OF[n.voice]] ?? 0)) play(n, time)
    if (st.duck) { duck(padPump.gain, time); duck(bassPump.gain, time) }
  }, '16n', 0)

  const apply = (ramps: Ramp[]) => {
    for (const r of ramps) {
      if (r.param === 'bpm') T.bpm.rampTo(r.to, r.over, r.at)
      else if (r.param === 'arpDelay') arpDelay.delayTime.rampTo(r.to, r.over, r.at)
      else if (r.param === 'leadHall') route.hall.delay.delayTime.rampTo(r.to, r.over, r.at)
      else if (r.param === 'leadEcho') route.echo.delay.delayTime.rampTo(r.to, r.over, r.at)
      else if (r.param === 'padCutoff') padFilter.frequency.rampTo(r.to, r.over, r.at)
      else for (const lp of lowpasses) lp.rampTo(r.to, r.over, r.at)
    }
  }

  // Switched off, the music is cut off from the speakers and the room once it has faded, so the
  // phone does no work for it; the room stays up for the sound effects.
  let on = true, cut: ReturnType<typeof setTimeout> | undefined
  function setOn(now: boolean) {
    if (now === on) return
    on = now
    clearTimeout(cut)
    if (on) {
      out.toDestination(); wetOut.connect(room.input); room.use('music', true)
      for (const g of [out.gain, wetOut.gain]) g.rampTo(1, 0.05)
    } else {
      for (const g of [out.gain, wetOut.gain]) g.rampTo(0, 0.05)
      cut = setTimeout(() => { out.disconnect(); wetOut.disconnect(); room.use('music', false) }, 120)
    }
  }

  return {
    start() {
      seq = createSequencer(Math.random)
      buildEndBass().triggerRelease()            // a new run cuts the game-over bass
      ending = at.mode === 'over'; overStep = 0  // music arriving on the game-over screen plays its bass
      for (const { id } of LAYERS) { for (const g of gatesOf(id)) { g.cancelScheduledValues(0); g.value = 0 } fadedAt[id] = 0 }
      for (const g of fades) { g.cancelScheduledValues(0); g.value = 1 }
      for (const f of lowpasses) { f.cancelScheduledValues(0); f.value = 18000 }
      padPump.gain.value = 1; bassPump.gain.value = 1
      bassUnder.gain.cancelScheduledValues(0); bassUnder.gain.value = 1
      T.stop()
      T.bpm.cancelScheduledValues(0)
      T.bpm.value = controlFor(at.mode, at.speed, 0).bpm      // starting at the tempo of what it starts with, not ramping to it
      tracker.reset(at.speed, at.mode)
      const beat = 60 / T.bpm.value                // the echoes on the beat from the first bar
      arpDelay.delayTime.value = beat * 0.75
      for (const fx of ['hall', 'echo'] as const) route[fx].delay.delayTime.value = beat * I.leadFx[fx].beats
      T.position = 0; step = 0
      T.start(Tone.now() + 0.08)
      playing = true
    },
    stop(over) {
      const t = Tone.now()
      for (const g of fades) { g.cancelScheduledValues(t); g.rampTo(0, over, t) }
      playing = false
      ending = false
      setTimeout(() => { if (!playing) { T.stop(); pad.releaseAll(); padLight.releaseAll() } }, over * 1000 + 80)
    },
    gameOver() {
      if (!playing) return
      const t = Tone.now()
      buildEndBass()
      for (const g of fades) { g.cancelScheduledValues(t); g.rampTo(0, MUSIC.over.fade, t) }   // the loop fades out under the destroyed sound...
      pad.releaseAll(t); padLight.releaseAll(t)
      apply(tracker.gameOver(t))                  // ...as the tempo ramps down: one ramp
      ending = true; overStep = 0
    },
    dropLayers(over) {
      const t = Tone.now(), ids = LAYERS.map(l => l.id).filter(id => id !== 'pad' && seq.gates[id])
      for (const id of ids) rampGate(id, false, t, over)
      seq.drop(ids)
    },
    setOn,
    lightPad(on) {
      if (on === light) return
      light = on
      if (on) return                              // from the next chord
      clearTimeout(cutChorus); cutChorus = undefined
      if (chorusCut) { chorus.connect(padFilter); chorus.start(); chorusCut = false }   // a new run: the full pad and its chorus
    },
    mute(id, on) {
      muted[id] = on
      if (on && id === 'pad') { pad.releaseAll(); padLight.releaseAll() }   // a pad chord lasts two bars: let it go now
    },
    duckBass(time, hold) {
      const d = I.bassUnderFx, g = bassUnder.gain
      g.cancelAndHoldAtTime(time)                 // a new one while ducked holds where it is, never jumping back up
      g.linearRampToValueAtTime(d.to, time + d.down)
      g.setValueAtTime(d.to, time + Math.max(hold, d.down))
      g.linearRampToValueAtTime(1, time + Math.max(hold, d.down) + d.back)
    },
    set(mode, speed, depth, level) {
      at = { mode, speed, depth, level }
      if (playing) apply(tracker.update(Tone.now(), mode, speed))
    },
    chord() {
      const now = Tone.now()
      for (let i = chords.length - 1; i >= 0; i--) if (chords[i][0] <= now) return chords[i][1]
      return chords.length ? chords[0][1] : 0
    },
    slowMotion() {
      if (playing) apply(tracker.slowMotion(Tone.now(), at.mode, at.speed))
    },
    inspect: () => ({
      transport: T.state,
      bpm: Math.round(T.bpm.value * 10) / 10,
      tempoEvents: (T.bpm as unknown as { _param?: { _events?: { length: number } } })._param?._events?.length ?? -1,
      context: Tone.getContext().state,
    }),
  }
}
