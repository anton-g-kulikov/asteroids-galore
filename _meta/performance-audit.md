# Performance audit and optimization plan

Written by the Game Engineer on 2026-12-05, for version 0.6.0. Asked for by the owner: "Android still corrupts music and SFX and drops frames when we speed up and there are many objects on the screen. Conduct a proper performance audit (not only sound effects and soundtrack) and plan the optimization." And, while it was being measured: "Audio frame drops starts immediately, long before speed ramps up".

The first version of this audit was measured on a desktop. The owner then connected a Pixel 4a and a Pixel 9 Pro, and the figures in the two "Findings: on the Pixel" sections were taken from the phones themselves. They changed the conclusions about drawing and about the audio buffer.

The owner, on seeing the Pixel 9 Pro's figures: "'Glow' is the first thing we can switch off if we need to optimize performance".

Nothing in the game was changed for this audit. The plan at the end is a proposal for the owner.

## Summary

Two phones, two different limits:

| | Pixel 4a (2020, mid-range) | Pixel 9 Pro (2024, flagship) |
|---|---|---|
| The sound as it is now, smallest audio buffer | Starved 84% of the time, even silent | Gaps 1–5% of the time |
| The sound as it is now, 20 ms buffer | Still starved | No gaps |
| A lighter sound (one reverb, one piano), 20 ms buffer | No gaps | Not needed |
| Flight drawn with glow | 60 frames a second cool, 28–33 warm | 53–57, with frames as slow as 50 ms, while cool |
| Flight drawn without glow | 60 cool, 43 warm | 60, no slow frames |

- **The 20 ms audio buffer fixes the sound on the newer phone and is needed on the older one.** The game asks for the smallest buffer the phone has; any late delivery is then heard.
- **The older phone also needs a lighter sound.** It cannot make the game's sound in real time even with nothing playing. No single part is to blame; the five reverbs weigh most. A stand-in with one shared reverb and one piano played on it with no gaps.
- **Glow is what drops frames, on both phones.** On the newer phone it does so even when the phone is cool. Without glow both phones held 60 frames a second (the older one while cool).
- **The simulation is negligible, and there are never many objects:** at most 7 rocks and about 15 particles at any speed.
- **Speed makes it worse because speed adds music**, not objects: the bass comes in at 1.3×, drums at 1.7×, the arpeggio at 2.0× and the lead at 2.2×. A longer run also means a warmer phone.
- **An iPhone has no trouble with either.** The owner hears no fault on an iPhone 13. An iPhone 15, measured, makes the sound more cheaply than the desktop and draws the flight at 60 frames a second with glow on.

## What was measured, and how

| What | How | Where it ran |
|---|---|---|
| Sound and frame figures from players' phones | The runs saved by the game up to 2026-12-04 (111 runs, 6 story flights); 11 carry frame rates, 4 carry audio gaps | Players' devices |
| Cost of making the sound | The game's own music engine and effects, rendered offline as fast as possible and timed; the time as a share of real time is the share of one core the sound needs | Desktop Chrome 156; then both Pixels |
| Gaps in live sound | The game's music engine, and parts of it, played through the phone's speaker for 10–15 seconds each; the browser's own count of gaps and of time with the speaker starved | Both Pixels |
| Cost of the simulation | A real arcade flight at missions 1, 4 and 7, up to 6.3× speed, timed per step, counting what is on screen | Desktop |
| Cost of drawing | The game's own `render`, whole and part by part: milliseconds per frame on the desktop; frames a second reached on the phone | Desktop; then both Pixels |

**The phones.** The dev build was served to each over the USB cable.

| | Pixel 4a | Pixel 9 Pro |
|---|---|---|
| Android | 13 | 17 |
| Processor | Snapdragon 730G, 8 cores | Tensor G4, 8 cores |
| Memory | 4 GB | 16 GB |
| Screen | 60 Hz | up to 120 Hz; Chrome drew the game at 60 |
| Browser | Chrome 158 | Chrome 158 |
| The game's canvas | 784 × 1411 pixels | 852 × 1534 pixels |
| Smallest audio buffer | 2.7 ms | 5 ms |
| State during the tests | Busy with updates, warm (see finding 3) | Cool throughout: thermal status 0, battery 30–35 °C |

**What these cannot show.**

- **No full flight was played on either phone.** The phones' figures come from parts measured one at a time with the game's own loop stopped: the sound without drawing, drawing without sound, then both. A three-minute flight in the real game is the test that closes each step of the plan.
- **The lighter music was a stand-in,** built from the game's instrument settings with a fixed test pattern, not the game's engine with a change. The effects were not playing in that test.
- **The Pixel 4a was busy and warm during most tests.** It was installing updates and syncing files while on the cable, and had 94 MB of memory free. Readings of the same scene varied widely with the phone's heat (see finding 3).
- **Three phones.** Other players' phones were not measured, and no phone drew faster than 60 frames a second.
- **The iPhone's gaps were not counted.** Safari does not count them. Its figures are the cost of making the sound, the frame rate, and whether the audio clock kept up with real time.

## Findings: on the Pixel 4a

### 1. The sound as it is now

Share of one core needed to make the sound, measured offline on the phone, next to the desktop's figure:

| State or part | Pixel 4a | Desktop |
|---|---|---|
| Music and effects built, nothing playing | 48.5% | about 5% |
| Pad alone | 103.8% | 18–21% |
| One reverb, 7 s tail | 67.5% | 8.9% |
| One reverb, 3.2 s tail | 30.2% | 4.5% |
| The pad's chord | 23.7% | 3.6% |

The phone is about 7 times slower than the desktop core at this work, and up to 10 times.

Live through the speaker, the game's real music engine, with nothing drawn:

| Audio buffer | Nothing playing | Pad alone | At 2.5× speed |
|---|---|---|---|
| The phone's smallest, 2.7 ms (what the game asks for now) | 83.6% starved | 82.7% | 81.5% |
| 20 ms | 99.6% | 100% | 73.5% |
| Largest, about 250 ms | 98%, and the sound ran at 59–82% of its proper speed | | |

- **The sound thread was at 58–88% of a core throughout,** and still late.
- **A larger buffer does not rescue it.** A buffer only smooths late deliveries; it cannot help when the work itself takes longer than real time.
- **The gaps come from the amount of work, not from the phone's audio.** One quiet tone on its own played with no gaps at all three buffer sizes.
- **What the phone can do live:** 400 simple tones at once with almost no gaps (10 gaps with the smallest buffer, none at 20 ms). 800 fail.

### 2. Which part of the sound is too much

Each part alone, live, smallest buffer, nothing drawn:

| Part | Gaps | Time starved |
|---|---|---|
| One reverb, with or without sound in it | 0 | 0% |
| Limiter; chorus; three echoes; the pad's chord | 0 each | 0% |
| The whole effects graph, silent | 0 | 0% |
| Four reverbs, no sound going in | 144 | 9.6% |
| The whole music graph, silent | — | 84.2% |

The music graph built up piece by piece, silent:

| Built | Gaps | Time starved |
|---|---|---|
| Core; core + pad; core + bass, drums and arpeggio; core + one of the lead's reverb chains; core + the game-over bass | 0–1 each | 0% |
| Core + both of the lead's reverb chains | 35 | 2.3% |
| All of it | 572 | 38.1% |

- **No single part breaks it.** The parts add up past what the phone can do, and the reverbs add the most.
- **The reverbs cost even when silent.** Four reverbs with nothing going into them were enough to cause gaps.

The lighter stand-in: every layer playing at 124 beats a minute (pad, bass, kick, snare, hats, arpeggio with its echo, one piano with its echo), through one shared reverb.

| Buffer | Drawn at the same time | Gaps | Time starved | Frames a second |
|---|---|---|---|---|
| Smallest | nothing | 0 | 0% | — |
| 20 ms | nothing, stereo 3.2 s reverb | 0 | 0% | — |
| 20 ms | nothing, single-channel 2 s reverb | 0 | 0% | — |
| 20 ms | the flight, glow as now | 0 | 0% | 59.8 |
| 20 ms | the flight, no glow | 0 | 0% | 59.8 |
| Smallest | the flight, no glow | 32 | 0.9% | 60 |

- **One reverb and one piano fit.** The reverb can stay stereo with its 3.2 s tail; a shorter single-channel one was not needed.
- **The 20 ms buffer is needed once the screen is drawing.** With the smallest buffer, drawing brought a few gaps back.

### 3. Drawing

Frames a second reached on the phone with no sound, the game's loop replaced by a bare one. 60 is the screen's limit.

| Drawn | Phone warm and limiting itself (45 °C, thermal status 2) | Phone cooler (43 °C, status 1) |
|---|---|---|
| A cleared screen | 60 | — |
| Start screen | 45.5 (37–41 with the game's own loop) | 60 |
| Full flight frame | 28–33 | 60, three readings of three |
| Full flight frame, no glow | 42.9 | 60, three readings of three |
| Grid alone | 58.5 | — |
| Stars alone | 54.3 | — |
| Scores and labels alone | 58.8 | — |
| Rocks, particles and ship | 34.1 | — |
| Rocks, particles and ship, no glow | 53.6 | — |
| Ship alone / no glow | 44.9 / 59 | — |

Glow on its own, phone warm:

| Drawn | Frames a second |
|---|---|
| 2 / 5 / 10 / 20 glowing circles | 59.7 / 57.4 / 53.4 / 45.6 |
| 200 plain circles | 59.4 |
| 60 glowing pictures made once and copied each frame | 59.7 |
| 20 circles with a faked glow (a wide faint line under a crisp one) | 60 |

- **Heat decides.** The same frame drew at 60 or at 30 depending on whether the phone was limiting itself. The drawing tests alone, plus the phone's background work, were enough to warm it to that point.
- **On a warm phone the glow is the cost.** Each glowing shape is blurred afresh every frame. Shapes blurred once and copied cost almost nothing, and so does a faked glow.
- **The grid is small on the phone.** The desktop audit named it the largest part of a frame; on the phone it cost 1.5 frames a second of 60.
- **Fewer pixels barely help.** At full, three-quarter and half resolution a frame drew at 51.6, 53.8 and 54.8 frames a second.
- **Not measured:** how much of the heat in a real flight comes from the sound. The sound thread ran at 58–88% of a core in every live test, so it is the likely main source, but no test separated the two.

## Findings: on the Pixel 9 Pro

### 4. The sound

Share of one core needed to make the sound, measured offline:

| State or part | Pixel 9 Pro | Pixel 4a | Desktop |
|---|---|---|---|
| Music and effects built, nothing playing | 8.9% | 48.5% | about 5% |
| Pad alone | 29.9% | 103.8% | 18–21% |
| One reverb, 7 s tail | 20.9% | 67.5% | 8.9% |
| One reverb, 3.2 s tail | 11.3% | 30.2% | 4.5% |
| The pad's chord | 6.9% | 23.7% | 3.6% |

The Pixel 9 Pro is 3 to 5 times faster at this work than the Pixel 4a, and about half as fast as the desktop.

Live through the speaker: the game's real music engine at 2.5× speed with every layer in, and the effects built and silent. 15 seconds each.

| Audio buffer | Drawn at the same time | Gaps | Time starved | Frames a second | Frames over 20 ms |
|---|---|---|---|---|---|
| Smallest, 5 ms (what the game asks for now) | nothing | 160 | 5.3% | — | — |
| Smallest, 5 ms | the flight, glow as now | 4 | 0.1% | 53.6 | 91 |
| Smallest, 5 ms | the flight, no glow | 33 | 1.1% | 60 | 0 |
| 20 ms | nothing | 0 | 0% | — | — |
| 20 ms | the flight, glow as now | 0 | 0% | 52.9; repeated, 56.8 | 101; repeated, 47 |
| 20 ms | the flight, no glow | 0 | 0% | 60 | 0 |

- **With a 20 ms buffer the sound as built has no gaps on this phone,** drawn or not.
- **With the smallest buffer it has gaps in every case.** There were more with nothing drawn than with the flight drawn. My reading, not measured: the phone slows its processor while the page is otherwise idle.
- **One quiet tone on its own played with no gaps at every buffer size,** as on the Pixel 4a.

### 5. Drawing

Frames a second with no sound, 4 seconds each. The phone was cool.

| Drawn | Frames a second | Frames over 20 ms | Slowest frame |
|---|---|---|---|
| Nothing; a cleared screen | 60 | 0 | 17 ms |
| Start screen | 58.3 | 7 | 33 ms |
| Full flight frame, glow as now (two readings) | 57; 54.8 | 12; 21 | 33 ms |
| Full flight frame, no glow (two readings) | 60; 60 | 0; 0 | 17 ms |
| Ship alone; rocks alone; particles alone | 60 each | 0 | 17 ms |
| 20 glowing circles; 60 copied glowing pictures; 20 circles with a faked glow | 60 each | 0 | 17 ms |
| Full flight frame at three-quarter and at half resolution (one reading each) | 60; 60 | 0; 0 | 17 ms |

- **Glow costs frames on a cool flagship phone.** With glow the flight misses 3 to 5 frames a second; without it, none.
- **With the sound playing it is a little worse:** 53–57 frames a second, and frames as slow as 50 ms.
- **No single glowing part is too much.** Each part alone held 60; the whole frame did not.
- **The game's own script is not the cost:** it took 2 ms of each frame's 16.7. The time goes to the phone's graphics chip blurring every glowing shape.
- **Fewer pixels helped here,** unlike on the Pixel 4a, but on one reading.

## Findings: on an iPhone 15

The owner connected an iPhone as "iPhone 13"; the phone reports itself as model iPhone15,4, an iPhone 15 (A16 processor), on iOS 27.2 with Safari 27.2. Its screen draws at 60 Hz and the game's canvas on it is 772 × 1390 pixels. The page was served to it over the cable and ran by itself after one tap.

Share of one core needed to make the sound, measured offline:

| State or part | iPhone 15 | Pixel 9 Pro | Pixel 4a | Desktop |
|---|---|---|---|---|
| Music and effects built, nothing playing | 3.3% | 8.9% | 48.5% | about 5% |
| Pad alone | 8.7% | 29.9% | 103.8% | 18–21% |
| One reverb, 7 s tail | 2.3% | 20.9% | 67.5% | 8.9% |
| One reverb, 3.2 s tail | 1.8% | 11.3% | 30.2% | 4.5% |
| The pad's chord | 2.9% | 6.9% | 23.7% | 3.6% |

Frames a second, 4 seconds each without sound and 12 seconds each with the real music at 2.5× speed and the effects built:

| Drawn | Without sound (two runs) | With the music playing |
|---|---|---|
| Start screen | 60.1; 1–2 frames over 20 ms | — |
| Full flight frame, glow as now | 60.1; 0–1 frames over 20 ms, slowest 24 ms | 60.1; 10–12 frames over 20 ms, slowest 36 ms |
| Full flight frame, no glow | 60.1; 0–1 frames over 20 ms, slowest 22 ms | 60.1; 11 frames over 20 ms, slowest 29 ms |

- **The reverbs are cheap in Safari:** a 7 s reverb costs 2.3% of a core here against 20.9% on the Pixel 9 Pro. The reverbs are the heaviest part on Android and close to free on the iPhone.
- **Glow costs nothing measurable here.** The frame rate was the same with and without it.
- **The audio clock kept up with real time** (100%) in every test with the music playing. Its smallest audio buffer is 2.7 ms.
- **With the music playing about one frame a second runs a little late,** glow or not. The average stays at 60.

## Findings: players' phones

### 6. The saved figures

Runs saved by version 0.5.1, before the fix of 2026-12-05 that removed the idle pulse.

| Phone (callsign) | Date | Run | Frames a second (average / slowest) | Gaps in the sound | Time with the speaker starved | First gap |
|---|---|---|---|---|---|---|
| STELLAR HEDGEHOG 20 | 2026-11-26 | 82.5 s, mission 2 | 47 / 18 | 20,049 | 80.2 s (97%) | 2 s |
| BRIGHT NEBULA 52 | 2026-12-01 | 29.3 s, mission 1 | 63 / 37 | 1,116 | 3.3 s (11%) | 2 s |
| BRIGHT NEBULA 52 | 2026-12-01 | 48.4 s, mission 1 | 63 / 60 | 3,537 | 10.6 s (22%) | 1 s |
| BRIGHT NEBULA 52 | 2026-12-01 | 96.3 s, mission 2 | 64 / 60 | 12,752 | 38.3 s (40%) | 1 s |

- **The sound fails before the frames do.** BRIGHT NEBULA held 60 frames a second while its sound was starved for 40% of a run.
- **Every gap is exactly one of the phone's audio buffers:** 3.0 ms each on one phone, 4.0 ms on the other.
- **The other seven records from 0.5.1 (one callsign, 60 frames a second) carry no gap figures:** that device's browser does not count gaps.
- **An iPhone 13 has no trouble with the sound** (the owner, by ear, 2026-12-05). Not measured. The iPhone 15 measured above fits it: Safari makes the game's sound at a small fraction of what it costs Chrome on Android.

## Findings: on the desktop

### 7. What the sound is made of

| Part | How many the game has | Cost each, share of one desktop core |
|---|---|---|
| Reverb, 7 s tail (the lead's hall) | 1 | 8.9% |
| Reverb, 3.2 s tail (the music's, and the game-over bass's) | 2 | 4.5% |
| Reverb, 3 s tail (the lead's echo) | 1 | about 4.3% |
| Reverb, 2.2 s tail (the effects') | 1 | 3.8% |
| The pad's chord (12 detuned sawtooth waves) | 1 | 3.6% |
| The pad's chorus | 1 | 1.6% |
| Limiter, each echo | 1 + 4 | about 1% each |

- **The game builds about 1,300 audio parts before a note is played:** about 1,000 gain stages and 290 always-running control signals, across 8 polyphonic instruments (4 of them copies of the piano).
- **Switching the music or the sound off saves nothing.** The music switch only turns the last volume to zero; the whole graph keeps running behind it. So does a muted game.

**Caveat on the offline method.** It builds every note of the whole render before it starts, so instruments that make a new oscillator per note (kick, snare, hats, bass) look more expensive the longer the render. I first read that as the sound getting heavier over time; it is the method, not the game.

**Checked and not confirmed.** Tone.js frees each finished note only when the browser is idle. I tested on the desktop whether a busy page stops that clean-up; it did not. Not tested on the phone.

### 8. The simulation

| Flight | Rocks on screen (median / most) | Particles | Time per step |
|---|---|---|---|
| Mission 1, to 2.2× | 4 / 6 | 15 | 0.009 ms |
| Mission 4, to 2.1× | 3 / 5 | 15 | 0.005 ms |
| Mission 7, to 4.1× | 2 / 5 | 15 | 0.002 ms |
| Mission 7, to 6.3× | 2 / 6 | 15 | 0.002 ms |

Faster flight does not put more on the screen: rocks arrive more often but leave sooner.

### 9. Drawing, in the code

- **On screens faster than 60 Hz the game draws frames that show nothing new.** The game steps 60 times a second and draws on every screen refresh. On a 120 Hz phone half the frames are redraws of the same moment. BRIGHT NEBULA's 63–64 frames a second shows a screen faster than 60.
- **Each frame leaves about 1,000 small throwaway objects** (one per grid point, plus three frame counters that rebuild their lists every frame).

## The plan

Each step ends with a three-minute flight on both Pixels, on the cable, before the next begins.

### Step 1. The buffer and the glow (small) — built 2026-12-05, not committed

**As built.** On Android the game asks for the `balanced` audio buffer (`latencyFor` in `src/audio/webAudio.ts`). Glow goes off for the rest of the visit once 25 frames within 10 seconds ran late, longer than 25 ms (`src/fps/glowWatch.ts`); the page's first 3 seconds are not judged. The owner chose "off when frames drop" over "always off on Android". Tests SFX-11, FPS-06 and FPS-07.

**Checked in the real game.**
- **Pixel 4a, cool (thermal status 0), the real game with its own loop:**
  - **Audio:** opened with a 20 ms buffer. The sound was starved 98.7% of a minute's flying, as before: this phone needs step 2.
  - **Glow, second by second from the tap:** 60 frames a second for the first 8 seconds of the run, then 50–56 with 4–10 late frames a second from second 9, as the speed rose. Glow switched off 12 seconds after the tap.
  - **With glow off:** 60 frames a second in flight, 0–1 late frames in each 10 seconds.
  - **The start screen and loading** stayed on 60 with glow on: the watcher did not trip on them.
- **Desktop, the dev build on screen:** 60 frames a second, one late frame in 600, glow on.
- **Not checked:** the Pixel 9 Pro, which was off the cable by then, and the iPhone.
- **Seen while checking:** a page drawn in the background at 30 frames a second loses its glow too. A browser stops drawing a hidden tab altogether, so players should not meet this, but a laptop that slows its screen to save power could.


| Change | What it fixes | What changes for the player |
|---|---|---|
| A 20 ms audio buffer on Android in place of the smallest | All gaps on the Pixel 9 Pro; needed on the Pixel 4a too | Effects sound up to 20 ms later |
| Glow off when it costs frames | The dropped frames on both phones | Outlines, crew and labels lose their halo on phones that need it |

- **The owner's word on glow:** "'Glow' is the first thing we can switch off if we need to optimize performance".
- **How glow goes off is the owner's choice:** always off on Android, or off by itself once the game sees slow frames (it already measures them), staying on for the iPhone and the desktop.
- **A faked glow is a later option:** a wide faint line under each crisp one held 60 frames a second on both phones and keeps most of the look. It is more work and the Designer would check it.

### Step 2. A sound the older phone can make (medium; the Composer and the owner judge it by ear) — built 2026-12-05, not committed

**As built.**
- **One reverb:** the music's own room, stereo, 3.2 s (`src/music/room.ts`). The music layers, the lead, the game-over bass and the effects all send to it. The music's sends pass through their own level, fade, slow-motion low-pass and switch on the way; the room plays straight to the speakers, not through the music's limiter.
- **The lead** keeps both echoes; each turn's old reverb wet (hall 0.38, echo 0.22) is now its share of the room, mixed as a wet control mixes (`leadFx[fx].room` in `src/music/score.ts`, the Composer's to tune). **The 7 s hall is gone:** the biggest change to the ear, and part of the owner's piano choice of 2026-11-21.
- **One piano in the music,** moved to the next turn's echo at that turn's first note (after the lead's long rest); **one piano in the effects,** shared by crew left behind (in flight) and the faint miner (story screens).
- **Built when needed:** the game-over bass at the destroyed event, under the loop's fade; the ring's pad at a story screen's first sound.
- **Off costs nothing:** music switched off is cut from the speakers and the room; effects muted likewise (test SFX-12). The room is cut only when neither uses it.
- **Effects' tail:** 3.2 s in place of their own 2.2 s; the Composer will lower their sends by meter.
- **Built with it, the owner's choice on the low end ("Duck and cut the sub"):** the music's bass steps back to 25% under the effects' bass in a hit, the pulse and the ship destroyed (`bassUnderFx`, SFX-13), and the effects' bass and pad are cut below 70 Hz (`FX_SUB_CUT`).

**Checked in the real game, Pixel 4a, warm (thermal status 1, rising to 2):**
- **One reverb is made where there were five,** and the music loads and plays.
- **Fifteen-second flights with shields kept up:** no gaps with music and effects both on, music off, effects muted, or both off.
- **A 75-second flight with crashes:** starved in many seconds, 4–100% each, during flight from 1.3× speed and on the game-over screen for 5–7 seconds after each crash; the phone went from status 1 to 2 during it. Not settled: whether this is the heat or the crash and game-over sounds. It needs repeating on a cool phone (status 0), as the stand-in was.
- **Nothing clips:** the sum at the speakers peaked at 0.48 (about −6.4 dB) on the game-over screen and 0.41 in flight; no sample over 0.9. With both switched off, the peak was 0.05: the cut-off works.
- **For comparison, step 1 alone,** cool: starved 98.7% of a minute's flying.

**Crashes, on a cool phone (thermal status 0 at the start, 1 at the end):** eight crashes on purpose, two each with music and effects both on, music off, effects muted, both off. No gaps in the six seconds after any of them, and none in the 10–13 s flights before them (to 1.3–1.4×), except one flight with the effects muted (55 gaps, 9% starved). So the crash's sounds fit on a cool 4a. On a warm one (status 1–2) the crash is when the sound breaks, as the owner heard: it is the busiest moment for the sound, and a hot phone has less to give. Still to run: the three-minute flight in mission 7.

**A lighter crash and hit (the Composer's, built 2026-12-05 for measuring; the owner judges it by ear):** the effects' pad on two saws in place of three (+2 dB); a hit's and the crash's chord without the octave (×1.2 velocity); the crash's chord 0.6 s in place of 0.9; the game-over bass built when the music first starts, not at the crash.
- **Compared on the same warm 4a (status 1 rising to 2), alternating, 5 crashes each:** the current crash had no gaps after any crash or in the flights before; the lighter one had gaps after 2 of 5 crashes (up to a whole second) and in 4 of 5 flights before the crash (1–12% starved), where both play the same notes.
- **So the crash's pad is not shown to be the cause.** On a warm 4a gaps come and go at any moment.

**All sound off against on, hot 4a (thermal status 2 throughout), alternating, 5 crashes each:**
- **Sound off** (music off, effects muted): no gaps in any flight or after any crash. Saving the run and the game-over screen do not starve the sound.
- **Sound on:** gaps in 4 of 5 flights (3–9% starved), before any hit; after the crash, one small one (6% of one second) in 5.
**What in the music is too much on a hot 4a (thermal status 2), real game, one flight and crash per version:**
- **Cutting single parts out:** only the pad made a difference (0–2% starved against 68–77%); cutting the chorus alone helped partly; the bass, drums, arpeggio, lead, limiter, the music's room sends and the game-over bass changed nothing. At 1.3× the pad is almost the only layer playing, which misled this test.
- **Lighter pads** (two saws, one saw, shorter release, a pad of plain saws at phase 0): no consistent gain.
- **The shared room, cut out, three passes:** 0–9% starved in flight against 71–90%, and the first seconds of the end screen clean against 100%. **The room is the cost:** the pad feeds it all the time, and it is what the owner heard overflow on the end screen, where its tail rings on under the bass.
- **Cheaper rooms, two passes each, starved in flight / first seconds of the end screen:**

| Room | Flight | End screen |
|---|---|---|
| 3.2 s stereo (as built) | 77%, 83% | 100% for 5 s, both |
| 3.2 s mono | 36%, 12% | 99–84% for 2 s; clean |
| 1.6 s stereo | 10%, 44% | clean; 74% for 1 s |
| 1.6 s mono | 18%, 0% | clean; 32% for 2 s |

- **None is clean on a hot 4a every time;** each cuts the gaps to a fraction. A cool 4a plays the room as built.

**Built: the room steps down when the sound starves (the owner, 2026-12-05: "Only when it starves").** `src/audio/starveWatch.ts` reads the browser's gap count (Chrome only; Safari has none, so the iPhone never changes). When the sound is starved for 5% of 3 seconds, the room's return fades out over 1 s and the room is cut off as the fade ends (`ROOM_STEP` in `src/music/room.ts`). It stays off for the rest of the run; a new run or story flight brings it back, and a phone still hot loses it again within a second. Only the first 3 seconds after the sound starts are not judged. Test SFX-14.
- **The Composer asked for the room to be cut once its tail had gone, 3.5 s after the step-down.** On the hot 4a a crash in those seconds still broke the sound; after the fade the tail cannot be heard, so it is cut as the fade ends.
- **Checked on the hot 4a (status 2), three crashes each, alternating:**

| | Flight | Seconds after the crash |
|---|---|---|
| Music on, room as built (before) | 59–76% starved | 100% for 3–5 s |
| Music on, room stepping down | 18–27% | 0–102% for 0–3 s, then clean |
| Music off | clean | clean |

- **What is left on a hot 4a is the music without the room:** the pad and its chorus, playing nearly alone at the speeds flown. A cool 4a has no gaps.

**The pad's second stage, measured (hot 4a, status 2, the room off, three passes; starved in flight / seconds after the crash):**

| Pad | Flight | After the crash |
|---|---|---|
| As built (three saws, chorus) | 0%, 9%, 0% | clean, clean, 70% and 24% |
| Without the chorus | 14%, 0%, 0% | clean all three |
| One saw, with the chorus | 7%, 10%, 16% | up to 74% for 4 s; up to 20%; clean |
| **One saw, without the chorus** | **0%, 0%, 0%** | **clean all three** |
| Off (for reference) | 0%, 6%, 0% | clean all three |

- **One plain saw without the chorus was as clean as no pad at all,** every time. One saw with the chorus was the worst: the chorus is the heavier half.
- Levels matched by the Composer: one plain saw without the chorus at −20.9 (−4.9 dB). The sound page (version 49) has the four to compare by ear.

**Built: the pad as the second stage (the owner, 2026-12-05, through the Composer: "Yes, ship it").** If the sound still starves 1.5 s after the room has stepped down, new chords play on one plain saw (`padLight` in `src/music/score.ts`); once the last full chord has released, the chorus is stopped and cut off. A new run or story flight brings back both. Test SFX-15.
- **Checked on the hot 4a (status 2), four runs of 70 s, starved by second:**

| Run | Before stage 1 | Stage 1 (the room) | Stage 2 (the pad) | Rest of the flight |
|---|---|---|---|---|
| 1 | clean 3 s | 40%, 100% | 80% in its first second | clean but one 56% second at ×1.43 |
| 2 | clean 4 s | 62%, 102% | 32% | clean |
| 3 | 24% | 96%, then 8% | not needed | clean |
| 4 | clean 5 s | 66%, 100% | 30% | clean |

- End screens clean, but for one 14% and one 8% second. Before the stages a hot 4a was starved 59–90% through a flight; now about two broken seconds early in each run, then little or nothing.

- **So on a hot 4a the sound in flight is what is still too much,** not the crash. It fits on a cool phone, and with heat the phone's cores slow until it no longer does. Next levers: a somewhat larger audio buffer, now that the work fits in real time and only bursts are left (the largest was useless only when the work itself did not fit); or finding what is still heavy in the music in flight.


| Change | What may be heard |
|---|---|
| One shared reverb in place of five, kept stereo with the music's 3.2 s tail | The lead loses its own 7 s hall and its 3 s echo tail; effects and the game-over bass get the music's tail |
| One piano in place of four copies | Nothing, if the routing is right |
| Rarely used instruments built when first needed (the game-over bass, the ring's pad) | Nothing |
| The sound's work stopped while it is switched off or silent | Nothing; a player with music off pays nothing for it |

- **Who needs it:** the Pixel 4a and phones like it. The Pixel 9 Pro is clean after step 1.
- **Measured on the stand-in, on the Pixel 4a:** no gaps, with the flight drawn at 60 frames a second.
- **Still to prove:** the same in the real game, with the effects playing and over a whole flight.
- **If the lead needs its long hall back,** the Composer and I look for a cheaper way to make that one tail, and measure it on the phone before it goes in.

### Step 3. Changes nobody sees (small)

| Fix | What it saves |
|---|---|
| Draw only when the game has stepped | Half the drawing on a phone that draws at 120 Hz, a third at 90 Hz |
| Stop making throwaway objects each frame | The occasional slow frame from clean-up |
| Save the phone's audio buffer and screen refresh rate with each run | Nothing on the phone; it shows which players' phones still struggle |

### Step 4. Only if step 2 is not enough: instruments as recordings (large)

Each instrument's notes are rendered once, with their reverb, and played back as short recordings. The sound stays as approved and costs almost nothing to play. It adds 1–3 MB to the download, and every change to an instrument means rendering its notes again.

### Dropped after the phones' figures

- **A larger audio buffer than 20 ms:** the largest gave the Pixel 4a nothing and made its sound run slow.
- **Drawing fewer pixels:** 3 frames a second gained on the Pixel 4a; not needed on either phone once glow is off.
- **Straightening the far grid:** the grid costs 1.5 frames a second of 60 on the Pixel 4a.
- **An on-screen performance line and dev switches:** the cable gives better figures.

### What "done" means

On each Pixel, a three-minute flight in mission 7 of the real game:

- no gaps in the sound;
- at least 58 frames a second on average, and never under 45;
- the phone no warmer than after three minutes of another game of this kind.
