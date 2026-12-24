# Lightboat — story script, version 2

**Spoilers.** **The game is built from this file:** it is read when the game is built, so the text here is the one copy of every line. Version 2 was written on 2026-12-04 from the owner's feedback on version 1, and the owner approved it for building the same day: "commit your draft, tell the Engineer to implement". Version 1, with its mission control and its First, is in the repository's history at commit `8454400`.

This is everything said in a story, in the order a player meets it. Nothing is said while flying: each block below is one screen, or one transmission on a screen, shown where the game has stopped.

## Editing this file

From the Game Engineer, 2026-12-04, on how the game reads it.

- **A transmission** is a run of `> ` lines that starts with `> **SENDER**`, with a note in italics after the name where it applies, such as ` *(faint)*`. The lines after it are what is said.
- **A card** is a quote with no bold sender. A bold year alone on a line is a heading on it, and an empty `>` line parts its paragraphs.
- **The opening's cards and each moon's blocks are found by their headings.** Do not rename a `##` or `###` heading without telling the Engineer first.
- **The tellings are found by the short paragraph before them:** the ones that begin "Then the choice", "If the Pilot drops it", "If the Captain stays", "Another freighter went in" and "It came too late". Do not reword one without telling the Engineer first.
- **The table under "When a miner is not aboard" is read as it stands:** one row for each moon, `m00n` to `m05n`, with the quoted words in the second column. Keep its shape and the order of its rows.
- **A test checks that every variant the game swaps in is in this file, word for word:** the notes in italics under a block, and the table "When a count is one, or none". Tell the Engineer when one changes. A plain line can change without a note: the game reads whatever is here.
- **Mission 06 has its own section, `m06n`,** with three parts: "At each window", "Clear of m06n" and "Taken aboard". The three calls are read in their order.
- **Any line that mentions a moon names it on the chain.** So no line may mention `m06n` before the stop after `m02n`.
- **One limit on length:** the two blocks of stakes, under "The three choices".

## What the owner asked for

All on 2026-12-04, in the owner's words.

- **An opening.** "Firs of all: we need an opening, an intro." The owner gave its four dates: the Unified Theory in 2047, the first light0re in the Solar system in 2056, the first load on Earth in 2075, and the Light0re Corp across the Milky Way in 3022. "It's ok to use 2-3 full screens to intoroduce the story and it's details."
- **Why people still fly.** "the FTL travel is possible, but not FTL communication. [this is why humans still mine ore and pilot ships – they need to be in charge, as even smart machines can't make hard decisions in new and especially dire circumstances]"
- **Two voices.** "It's Pilot and Lantern. Lantern represents Corp POV, but can only advise, only Pilot can make decisions."
- **Miners.** "Saved miner stay nameless (Miner0117) and only supply information about other moons."
- **Tone.** "The tone and the writing shouldn't be so constrained by the amount of characters on the screen. Short dialogues between Pilot and Lantern should be possible. But they shouldn't use too much jargon or be to poetic ('we see the light')."
- **The two characters.** "Lanter should be 'robot-like' and 'corp', but Pilot can be more human-like, show some emotion, especially when talking to miners."
- **The aim.** "we need to give players a reason to read story and dialogues (while keeping them relatively concise)."

- **On the first draft of version 2,** of the miner's line about children asleep under the chart table: "this exactly the kind of 'poetry' I asked to not have in the v2". The exchange at `m03n` was rewritten: the miner now tells only that the night shift is on `m04n`. Three more lines of the same kind were reworded or cut on 2026-12-05, when the owner accepted the writer's suggestions for them ("accept all four suggestions"), with a fourth that took "and made you a captain" off the commission's card.

- **On 2026-12-05, who makes the wormholes.** "light0re is used to create and sustain wormholes". Asked whether the Lantern or the drill makes them, the owner chose "Lantern makes all". Until then the script called them roads and had the drill open them; the exchange that said so, leaving `m02n`, is cut, and "road" is "wormhole" wherever a boat's way back or way home is meant. The Lantern makes `m06n`'s too: it leaves one there that leads to Earth, because the ship will be gone when the boat comes through. "Leave" is the writer's word for that.

- **On 2026-12-05, after playing 0.6.1.** Four things about the lines:
  - The picker: "don't just repeat the last line on the ship selection screen (mo2n) – Lantern should just ask what pilot would like to do there (some screens do that already)". So the block "Choosing a boat".
  - The counts: "we need to tell how many miners are on each moon before we move to it (from registry or from saved crew telling us)". The registry gives `m00n` to `m03n`. `m04n` is off the registry and no miner can be relied on to be aboard, so the ship counts its suit signals. The saved crew of `m04n` give `m05n`, and the people of `m06n` give their own number.
  - The dead: "I don't like 'I have marked them' about abandoned/dead crew – tell Writer to find a better jargon or verb/noun." They are now entered in the manifest as dead: the word is the story's own, since it ends on the manifest.
  - Shields: "we need to add \"recharge shields\" option above each ship and Lantern should say that operation uses ore", and "We drop 'recharge for free' idea entirely. Recharing becomes a choice, available only until there is an ore on the Lantern. After we dump it and keep the minimum to reach the Earth, the only way to restore shield becomes picking up ore while flying". After the drop: "Lantern shouldn't tell that it will fly infront, no it should advise, that if lightboat would see ore from a broken moon flying among it's debris, it could use it to recharge shields".
- **On 2026-12-05, no night in space.** Of the Captain's "You've had all night to run the numbers", on the novel's doc: "What night? They are in space...", and "we need to reword that, both here and in the game script". The line now says "hours". "Night shift" stays: it is a shift's name.
- **On 2026-12-12, the way out of `m06n`,** after the novel's new ending. Through the Game Producer: the Lantern can't sustain a wormhole at `m06n`, so nothing there leads to Earth; the miners hold off the drill so the boat can get away; the boat waits near the highway, calling; the next Lantern, two days behind, may or may not take it aboard. On the Producer's rules for the game (a window at the end of each orbit, three windows, a wait with no flying, no card for a Captain who is not picked up) the owner answered "All as proposed". Then "Yes, only 8": eight of the twenty at `m06n` can be reached. And "Yes, it detours": in "The commission" the next Lantern is homeward bound and still goes to `m04n`, `m05n` and `m06n`. The twenty-one changes to the lines were accepted on 2026-12-13.

Four answers the owner gave before the draft was written:

| Question | The owner's answer |
|---|---|
| Does the plot of version 1 stay? | "Keep the plot": seven moons, three choices, eight endings, the second freighter, the manifest |
| Does the hero stay "pilot", then "Captain"? | "Keep Pilot, then Captain" |
| What does the Lantern want? | "Neutral adviser": it gives odds, counts and costs, with no preference. The Corp's view shows only in the endings |
| Who tells the endings? | "Narrated cards": text screens with no speaker, in the voice of the opening |

## What changed from version 1

- **Mission control is gone.** Messages cannot travel faster than light, so there is nobody to ask. Everything Control said is now the Lantern's, the Pilot's, or a card.
- **The First is gone:** the surveyor who took the radio and kept the names. The Lantern gives every count. So the stand-in lines for a First who is not aboard are gone too.
- **The Foreman has no title.** The voice from `m06n` is a miner on a suit radio, with no number.
- **The Pilot speaks.** Version 1's hero never did.
- **The mining company is the Light0re Corp,** and its list is the registry the Lantern carries.
- **Lines are sentences.** The limit of 42 characters is dropped, by the owner's word. The screen has to wrap them.
- **The opening is new:** three cards before the briefing.
- **The endings are cards.** No voice tells them, except a last faint transmission from `m06n` where version 1 had one.
- **The rules, the choices, the endings' names, the manifest and its counts are unchanged.**

## Who speaks

| Signs as | Who |
|---|---|
| `PILOT`, and `CAPTAIN` after the ore choice | The hero, and the only person who can decide anything. Human: short sentences, some feeling, most of it when talking to miners |
| `LANTERN` | The ship. It knows the Corp's registry and rules, counts, gives odds and costs, and logs. It has no preference and gives no order. It is polite, exact, and does not understand why an exact answer is sometimes the wrong one |
| `MINER 0117, m00n` and the like | Someone brought aboard, who speaks once, at the first stop after their moon. They tell what they know about the other moons. The Corp knows them by number |
| `MINER, NO NUMBER, m04n` and `m05n` | The night shift: people the registry does not have |
| `MINER, m06n` *(faint)* | A suit radio on the last moon. Never brought aboard in any ending but the three where the Captain flies there. In mission 06 the boat is close, and the same voice calls the windows without the *(faint)* |
| `LANTERN` *(the next ship's)* and `PILOT` *(the next ship's)* | The Lantern two days behind and its pilot, heard only when they take the Captain's boat aboard. The same names as the hero's ship and the hero had at the start, on purpose |
| No sender | A card: the opening and the endings |

The numbers: `MINER 0117, m00n`, `MINER 0842, m01n`, `MINER 1263, m02n`, `MINER 2051, m03n`.

**Pilot, then Captain.** The owner's arc from version 1 stays, with the promotion at the ore choice, and nobody announces it. The owner's words on the first draft, which had the Lantern explain it: "simplify and don't tell, show", with the line "Dropping a cargo is a decision only you can make", "And afther that start referring to player as a Captain, wihtout explicitely telling them about that". So the Lantern says that line before the choice, as the last of the stakes. The Pilot gives the order as `PILOT`, the Lantern answers it with "Captain", and from then on the hero signs as `CAPTAIN`. A pilot who goes home with the ore is told nothing of rank either: the card says only that the commission was paid, and the manifest under it is headed `CAPTAIN [CALLSIGN]`.

**The Lantern's one habit** is that it logs decisions under the Pilot's name. It says so once now, at the last choice; until 2026-12-05 it also said so when the Pilot ordered cargo cut into shields. It is what "the pilot decides, and answers for it" sounds like from a machine.

`[N]` is a number the game fills in; how a count of one or none reads is in [When a count is one, or none](#when-a-count-is-one-or-none). `[CALLSIGN]` is the player's callsign, used once, in one ending. With no callsign it reads "Captain".

## The opening

Three cards, with no speaker, before the briefing. Every story starts with them: each story is told as a new one.

**Card 1**

> **2047**
> The Unified Theory is completed. It predicts a substance nobody has seen: an ore that holds light, and with it more energy than humankind has ever had. Enough, the theory says, to travel faster than light.
>
> **2056**
> The first light0re is detected in the Solar system, on Io, a moon of Jupiter.
>
> **2075**
> The first load of light0re is mined and delivered to Earth.

**Card 2**

> **3022**
> The Light0re Corp mines hundreds of moons and planets across the Milky Way. Its freighters, the Lantern class, carry the ore to Earth along the light highways.
>
> A ship can travel faster than light. A message can't. Out on a highway a ship can ask nobody what to do, and nobody learns what it did until it arrives.

**Card 3**

> A Lantern flies itself, and knows every rule the Corp has written. What it can't do is decide when something happens that no rule covers.
>
> So no mine runs without people, and no Lantern flies without one: the pilot. The ship advises. The pilot decides, and answers for it.
>
> You are the pilot of a Lantern, on the way to Earth with a full hold. The ship has just woken you.

The moon of Jupiter is the writer's choice: the owner left it blank. "No mine runs without people" is the owner's point about mines, and it is what makes the registry's two "automated" moons wrong when the Pilot hears of them.

## Before mission 00

> **LANTERN**
> Pilot, I woke you for a distress call. It comes from m00n, a Corp mine on our route. The moon has broken up. I am picking up signals from survival suits on the pieces.

> **PILOT**
> People are alive on that? How many?

> **LANTERN**
> The registry lists [N]. No rule covers this, Pilot. Whether we answer is your decision.

> **PILOT**
> We answer. Send a boat.

> **LANTERN**
> m00n is in range. You will have to fly the boat yourself, Pilot, by remote.

> **PILOT**
> Me? You fly them every shift change.

> **LANTERN**
> A shift change is a route I know. Nobody has flown through a moon in pieces. Someone has to decide where to turn in there, and whom to pick up when there are more people than seats. I can't decide that. You can.

> **LANTERN**
> Two things I can tell you. I open a wormhole back to this ship once every orbit. And every orbit you stay out, the boat flies faster.

> **LANTERN**
> All three lightboats are ready: 4, 8 and 12 seats. More seats make a bigger boat to get through the rocks. A boat that is lost is not replaced.

The last block stays last on the screen, because the choice of boat is shown under it. The block before it is the owner's remark on the orbit, in the place the owner chose for it, and still says "orbit". "We answer." is the one decision the Pilot makes that the player did not: it is what starting a story means.

**Nobody explains the lightboats to the Pilot.** The owner, on 2026-12-05: "We don't need to explain pilot directly that he can deploy them – it's the usual way to offload new crew and pick up the shift from moons. Pilot know that they are fly on remote control. We only need to tell him to remote them because Lantern can't make decisions (and there might come moments when he would have to decide whom to pick up)." So the Pilot asks for a boat himself, and the Lantern says only what is new: this time the Pilot flies it. That the ship flies the boats on a shift change is the writer's reading, and the Pilot says it, not the ship. The last block is a report that the boats are ready, with the seats the player needs for the choice under it. The briefing no longer says that the Lantern cannot stop: the Pilot knows, and the player hears it leaving `m05n`.

## m00n

### After the first trip to m00n

> **MINER 0117, m00n**
> We thought nobody was coming. Thank you, pilot.

> **PILOT**
> You're aboard now. Sit down and get warm. Is it only m00n?

> **MINER 0117, m00n**
> No. m01n was breaking up when our radio went. Same as here.

> **LANTERN**
> [N] aboard. [N] signals still on m00n.

> **LANTERN**
> You can send the boat back for them, or go on while the next moon still holds. There is no rule for which. I will give you the counts. The decision is yours, Pilot.

The Pilot chooses, here and after a second trip: back for the people still there, or on (see [The three choices](#the-three-choices)). After a third trip there is no choice (see [After a third trip](#after-a-third-trip)). The Lantern explains the choice only this once.

- *If nobody is left on the moon,* the count is "[N] aboard. No signals left on m00n." No choice is put: the story goes on to the screen for leaving.
- **The Lantern's last block is shown at the first stop where the choice is put,** which is the first stop with people still on the moon. It names no moon, so it fits wherever that is.

### Leaving m00n

> **LANTERN**
> m01n is in range. The registry lists [N] people there: rig crews, two rigs to every seam.

> **PILOT**
> So where I find one crew, there's a second close by.

> **LANTERN**
> That is how the Corp lays them out. The boat is ready.

## m01n

### After the first trip to m01n

> **MINER 0842, m01n**
> There were two rigs on our seam. You came to ours. The other one is still out there.

> **PILOT**
> I have them on the count. What else is out here?

> **MINER 0842, m01n**
> m02n. Their shift crews were calling for help before we were.

> **LANTERN**
> [N] aboard. [N] signals still on m01n.

### Leaving m01n

> **PILOT**
> Three moons calling. How far does this go?

> **LANTERN**
> The registry lists six Corp mines in this system. Four have crews: m00n to m03n. m04n and m05n are listed as automated, with nobody on them.

> **PILOT**
> I thought no mine ran without people.

> **LANTERN**
> That is the rule. I am telling you what the registry says. It lists [N] people on m02n.

## m02n

### After the first trip to m02n

> **MINER 1263, m02n**
> It's the drill on m06n. That's what is doing this.

> **PILOT**
> m06n? The ship says six mines. That would make seven.

> **MINER 1263, m02n**
> It won't be in your ship's books. They drilled m06n to the core for the last of the light0re, but for some reason the drill never shut down. Now it's pulling every moon in towards it.

> **LANTERN**
> m06n is not in the registry. I have added it to the chart.

> **LANTERN**
> [N] aboard. [N] signals still on m02n.

### Leaving m02n

> **LANTERN**
> m03n is in range. The registry lists [N] people there.

Until 2026-12-05 the Pilot ordered cargo cut into shields here. Recharging the shields is now the player's own choice, made where the boat is chosen (see [Choosing a boat](#choosing-a-boat)), so the Pilot no longer gives that order in the text.

## m03n

### After the first trip to m03n

> **MINER 2051, m03n**
> Is the ship going on to m04n? The night shift was sent there.

> **PILOT**
> The registry says m04n runs itself.

> **MINER 2051, m03n**
> The registry is wrong, because they were never given numbers. They're on nobody's list.

> **LANTERN**
> [N] aboard. [N] signals still on m03n.

### Leaving m03n

The turn.

> **LANTERN**
> That is every crewed moon in the registry. The next Lantern on this highway passes here in two days.

> **PILOT**
> And m04n?

> **LANTERN**
> I am picking up [N] suit signals on m04n. None of them matches a Corp number.

> **PILOT**
> Can they last two days?

> **LANTERN**
> I can't calculate that. Nobody has measured a moon doing this.

Then the choice, with the ship stating the stakes:

> **LANTERN**
> [N] aboard. The hold is for cargo, not for people. There is no room for another moon. Your commission is paid on the cargo. The next ship is two days behind us, and I can't tell you what its pilot will decide. Dropping the cargo is a decision only you can make.

The block does not say the hold is full or what the cargo is worth: since 2026-12-05 ore can be spent on shields before this choice, and what is spent frees no room. It says what the hold is for and what the cargo pays, which hold however much is left. The cargo cannot be spent to nothing. The owner, on 2026-12-05: the ship starts with "much more" ore, and "if player spends it ok (they can't spend it all, as there are only 3 runs per moon), and that might change the details of the choice, but not the choice itself: you either risk without ore or go home minimizing the risk".

Going home with the ore is the ending [The commission](#the-commission). If the Pilot drops it:

> **PILOT**
> Open the hold.

> **LANTERN**
> Hold open. Cargo away. I have kept the light0re I need to open wormholes for the boat and to reach Earth. The rest of the hold has room and air for [N] people.

> **LANTERN**
> I can't recharge the boat's shields now. If it finds light0re among a moon's debris, it can use that. m04n is in range, Captain.

`[N]` is the room the drop opens: the Lantern's places after the drop, less the places on its crew deck. Today that is 34. The line follows two decisions of the owner's on 2026-12-05. The ship is drawn as a large hold with a small crew deck: "By default there should be some room to transfer crew on and off mines. But it shouldn't take half of the freighter capacity." And not all the ore can go: "Let's keep un-droppable amount of ore, which is needed for Lantern to actually make home travel. There could be other limits to crew capacity: air, water&food." The same day the owner said what the kept ore is for: "light0re is used to create and sustain wormholes – that's another justification for keeping minimal amount of ore on board", and gave the line as "I have kept the light0re needed to create local wormwholes and reach the Earth". "For the boat" is the writer's plain word for "local". So what is dropped is the cargo, the ore kept is for the wormholes and the way home, and a full ship has no space to spare. "Dropping the cargo" in the block above and "no cargo" on the ending cards stay true: the ore that is kept is not cargo.

## m04n

### After the first trip to m04n

> **MINER, NO NUMBER, m04n**
> The Corp's books say m04n runs itself. We're what ran it. Night shift: no numbers, no contracts. m05n is the same.

> **CAPTAIN**
> How many on m05n?

> **MINER, NO NUMBER, m04n**
> [N]. A full shift. Nobody will be looking for them either.

> **CAPTAIN**
> Somebody is.

> **LANTERN**
> I have no numbers for these people, so I can't enter them in the registry.

> **CAPTAIN**
> Then ask them their names and write those down.

> **LANTERN**
> The registry has no field for names. I have started a list of my own.

> **LANTERN**
> [N] aboard. [N] signals still on m04n.

### Leaving m04n

> **MINER, m06n** *(faint)*
> Lightboat, turn back. We're holding the drill. When we let go, it runs free. Don't be near it.

> **CAPTAIN**
> Lantern, who is that?

> **LANTERN**
> A suit radio on m06n. No Corp number. The registry has nobody on m06n. The registry does not have m06n.

> **CAPTAIN**
> So there are people at the drill.

> **LANTERN**
> At least one. I can't count them from here.

## m05n

### After the first trip to m05n

> **MINER, NO NUMBER, m05n**
> We were on m06n when it started. Our foreman put our shift on the last boat out and stayed with the rest. Somebody has to hold the drill.

> **CAPTAIN**
> And if they stop holding it?

> **MINER, NO NUMBER, m05n**
> Then it runs free, and there are no moons left for you to fly to. They are holding it so there is time to get people out.

> **LANTERN**
> [N] aboard. [N] signals still on m05n.

### Leaving m05n

The second turn. The story's screen first:

> **LANTERN**
> m05n is the last moon this ship passes. m06n is out of range: a boat can't be flown there from here. Someone would have to be aboard it. I can open one wormhole to put it there, and I can't hold that one open. There is no way back to this ship.

> **MINER, m06n** *(faint)*
> Lightboat. There are [N] of us. [N] are on the drill's brake and can't leave it. And the longer you stay here, the faster it runs. Don't come.

> **CAPTAIN**
> When does the next ship reach them?

> **LANTERN**
> It doesn't. No other ship will reach m06n in time.

> **CAPTAIN**
> Then where does the boat go, when it has them?

> **LANTERN**
> Out. Once it is clear of m06n it can wait by the highway and call. The next Lantern is two days behind me. It will hear the call for a short part of its course, and wake its pilot.

> **CAPTAIN**
> And its pilot takes us aboard.

> **LANTERN**
> If the pilot decides to. It costs one of that ship's boats and the light0re for a wormhole, and the Corp takes both out of the pilot's commission. A lightboat has air for two days, and not much more.

Then the choice, with the ship stating the stakes (see [The three choices](#the-three-choices)):

> **LANTERN**
> [N] aboard. Room for [N] more. If you go, this ship goes home without you. It can't wait and it can't follow. A Lantern with nobody to decide for it, in this system, is lost one time in five. Those are the numbers, Captain. I have none for the next pilot.

- *If everyone on the six moons is aboard,* the first two sentences are "Full. Every place aboard is taken."

So the Captain knows six things before choosing: the boat has to be flown from inside, nobody else can reach `m06n`, some of the people there cannot leave the drill's brake, there is no coming back to the ship, getting home rests on the next Lantern's pilot, and a ship sent home alone is lost 2 times in 10, the owner's number. Version 2 gives that number its reason: the opening says what a Lantern cannot do without a pilot. For the next pilot the Lantern has no number, and says so. The game has one, and no line gives it.

In the faint block the first `[N]` is everyone at `m06n` and the second is the people on the brake: 20 and 12 today. The owner's decision of 2026-12-12, after the novel: "Yes, only 8". So eight is the most a boat can bring out, and the line leaves the Captain to see that.

Going home is the ending [Past the list](#past-the-list) or, with every place taken, [A full ship](#a-full-ship). If the Captain stays:

> **CAPTAIN**
> You've had hours to run the numbers. What would you do?

> **LANTERN**
> I would follow the rule. There isn't one. That is why the Corp puts a person aboard.

> **CAPTAIN**
> Then here's a rule. Get them home. Every one of them.

> **LANTERN**
> Logged, under your name. I have copied my list to your boat.

> **LANTERN**
> I will open one wormhole, to put the boat in orbit at m06n. There will be none to bring it out. It can fly clear only while the drill is held. Every orbit it stays, it comes out faster and ends further from the highway, and the next Lantern has less time to hear it.

> **LANTERN**
> Choose the boat that stays. The others go home with the ship.

- *If one boat is left,* the last block is "One boat is left. It stays with you."

The Lantern goes on to Earth without its captain, and mission 06 is flown with the Captain aboard, once. The Lantern's new block is the rule of that flight, said before it because the ship is out of range once the boat is through. Its last sentence is the story's reason for a rule of the game's: the later the boat leaves `m06n`, the less likely it is to be taken aboard.

## m06n

Mission 06, flown once with the Captain aboard. The Lantern is out of range, so the only voice is the miners'. There is no wormhole out. The owner's decision of 2026-12-12, after the novel: the Lantern cannot hold a wormhole open at `m06n`, so the boat has to fly clear of the moon and wait by the highway for the next Lantern. At the end of each orbit the miners call that the drill is held, and the boat can fly clear. They hold it three times.

Only eight of the people there can be reached. The rest are on the drill's brake and are never brought out.

### At each window

One at the end of each orbit, in this order. They are short because they are read in flight.

> **MINER, m06n**
> Lightboat. That's once round, and we have it held. Go now.

> **MINER, m06n**
> Twice round. It's getting past us. Go.

> **MINER, m06n**
> We can't hold it another round. This is the last.

A boat that misses the third is taken by the moon: [Lost at the Heart](#lost-at-the-heart).

### Clear of m06n

A screen with no flying: the boat waits by the highway. The faint block comes first, as the boat leaves. It is the one under [Home](#home). Then the Captain's call:

> **CAPTAIN**
> Lanterns on the highway. This is a lightboat off m06n, with people from the mine aboard. Answer.

- *If nobody else is aboard,* "with people from the mine aboard" is "with its pilot aboard".

Then chance decides whether the next Lantern takes the boat aboard: less often the later the boat left. If it does not, nothing more is said, and the story ends on the manifest alone: [No answer](#no-answer).

The story began with a distress call that the Pilot answered. It ends with the Captain's own.

### Taken aboard

If the next Lantern takes the boat aboard. All Lanterns have one voice, and the pilot of this one has not dropped a cargo, so they are heard under the names the hero's ship and the hero had at the start. Then the cards of [Home](#home), [The light that stayed](#the-light-that-stayed) or [Lightboat](#lightboat).

> **LANTERN** *(the next ship's)*
> Lightboat. This is a Lantern. I have your call, and I have woken my pilot.

> **PILOT** *(the next ship's)*
> The Lantern says there is no place for your boat. To take you aboard I have to cast off one of mine, and the Corp takes it out of my commission.

> **CAPTAIN**
> And the light0re for a wormhole. No rule covers it. It's your decision.

> **PILOT** *(the next ship's)*
> We answer. Cast off a boat.

The Captain says to this pilot what the Lantern said in the briefing, "No rule covers this, Pilot. Whether we answer is your decision.", and the pilot answers as the hero did: "We answer. Send a boat."

## The three choices

Unchanged from version 1. A tap only reads on; a choice is made by holding one side. Left is always back or home, right is always further in, and neither is marked as the good one.

| Choice | Left | Right |
|---|---|---|
| After a first or second trip, while people are still on the moon | `GO BACK` / `FOR [N]` | `GO ON` / `TO m0Xn`, or `LEAVE` / `m0Xn` |
| Leaving `m03n` | `GO HOME` / `WITH THE ORE` | `DROP` / `THE ORE` |
| Leaving `m05n` | `GO HOME WITH` / `THE LANTERN` | `STAY WITH` / `THE LAST BOAT` |

The two choices that can end the story show the Lantern's block of stakes above the picture of the ship. Those two blocks are longer than version 1's: they are the place where every number the choice turns on is said.

**Those two blocks have a limit: seven rows of 42 characters,** counted with two-digit numbers for `[N]`. It is the room above the picture of the ship, from the Game Designer on 2026-12-04. Leaving `m03n` the block is exactly seven rows, and since 2026-12-12 so is the one leaving `m05n`, in both its forms. A word added to either has to be paid for with a word cut from the same block, or the block scrolls and its sender fades. No other transmission has a limit.

## When a miner is not aboard

A miner speaks once, at the first stop where someone from their moon has come aboard, and the Pilot's lines in that exchange are shown with them. If the Pilot leaves a moon having brought nobody out of it, that exchange is never shown. Where it carried something the story needs, the Lantern says it instead, on the screen for leaving that moon.

| What is missing | The Lantern says |
|---|---|
| Miner 0117, who names `m01n` | "New signals from m01n." |
| Miner 0842, who names `m02n` | "New signals from m02n." |
| Miner 1263, who names `m06n` | "Something is pulling these moons towards a seventh. It is not in the registry. By the Corp's numbering it would be m06n. I have added it to the chart." |
| Miner 2051, who says the night shift is on `m04n` | Nothing: at the turn the Pilot asks about `m04n` and the Lantern answers, whether or not the miner spoke |
| The night shift at `m04n`, who names `m05n` | "[N] suit signals on m05n too. No Corp numbers." |
| The night shift at `m05n` | Nothing |

This table is a third of the length of version 1's, because the Lantern now gives the counts and there is no First to stand in for.

## Blocks used at any moon from m00n to m05n

The hero signs as `PILOT` in these before the ore choice and `CAPTAIN` after it.

### Choosing a boat

Shown above the boats before every flight, a flight back included, in place of the last line of the screen before it. Before the first flight the briefing's last block does this, and after `m05n` "Choose the boat that stays."

> **LANTERN**
> Which boat do you want to send? I can recharge its shields first. Each recharge takes light0re from the cargo.

- *If one boat is left,* the first sentence is "One boat left."
- *When the ship has no ore to spare,* the rest reads "I have no light0re to spare for its shields." That is after the ore is dropped, and before that when recharges have used all but what the ship keeps for Earth. The screen then reads `NO ORE TO SPARE`, the Game Designer's words, and the Lantern's sentence was written to agree with them.
- **The line quotes no count.** The screen shows the ship's ore, the least it keeps, and what a recharge takes; the owner set that at "1 ore per recharge". The other numbers are the Engineer's, agreed by the owner for a test flight on 2026-12-05 ("Agree, test it"), and may move.
- **Ore in flight is not explained before the drop.** From `m03n` on, a shield picked up in flight is a piece of ore from the broken moon. The Lantern speaks of it once, after the drop, where the owner placed it.

### After a return trip

> **LANTERN**
> [N] more aboard. [N] signals still on m0Xn.

The Pilot chooses again. When nobody is left:

> **LANTERN**
> [N] more aboard. No signals left on m0Xn.

**A moon is flown to three times at most:** the first trip and two trips back. The owner's decision of 2026-12-05, which replaces "Don't limit" of 2026-11-22: "Lantern can sustain wormholes only at a certain distance from any moon (it travels on the highway and can create wormwholes only at a certain radius from current position). That means that we need to limit the amount of re-runs on each moon to two and a halft". A run is "A trip to the moon", and the count starts again at each moon. The third trip is the half: it has one wormhole, at the end of its first orbit. The Pilot is warned in two steps, as the owner asked: "Hint before second run ('time's running out', or something) and tell before the third run (I can't sustain a wormwhole much longer)".

### Before a second trip

The hint. Shown after the count at the stop after a first trip, when people are still on the moon, and before the Lantern's explanation of the choice where that is shown.

> **LANTERN**
> This ship does not stop. m0Xn is out of range in [N] minutes.

The `[N]` is the minutes until the moon is out of the Lantern's range, as the novel has them: `m00n` 82, `m01n` 33, `m02n` 31, `m03n` 44, `m04n` 38, `m05n` 35. The owner's decision of 2026-12-19: a computer gives exact numbers, not "for long". They are fixed, not a countdown.

### Before a third trip

The warning. Shown after the count at the stop after a second trip, when people are still on the moon.

> **LANTERN**
> m0Xn is out of range in [N] minutes. I can't keep a wormhole open there after that. If the boat goes back, I can open one more, at the end of its first orbit. If it misses that one, I can't bring it back.

The `[N]` is fewer than before a second trip, because a trip has passed: `m00n` 30, `m01n` 13, `m02n` 12, `m03n` 27, `m04n` 14, `m05n` 17. The novel has `m01n`, `m03n`, `m04n` and `m05n`. `m03n` is 27, not 16, on the owner's yes of 2026-12-19: 16 made the second trip (a recharge and two orbits) take 28 minutes. The novel's chapter 5 then gives the pilot "up to twenty minutes or so" to decide: 27 less the one orbit the boat needs. Each moon has its own orbit time (the owner, 2026-12-19): about 9 minutes at `m01n`, 7 at `m03n`, 11 at `m04n` and 15 at `m05n` (the novel's chapter 9 has "ten minutes of the orbit still to fly"), and 8 to 9 at `m00n` and `m02n`. `m05n` was 29 and 11; an 11-minute warning couldn't cover the one orbit a last trip needs, so it is 35 and 17, the 18 minutes between them a recharge and the one-orbit second trip. The owner's decision of 2026-12-19, as for the hint.

### After a third trip

No choice is put: there is no fourth trip. Shown after the count when people are still on the moon, and "[N] left on m0Xn. Logged." follows.

> **LANTERN**
> m0Xn is out of range. The boat can't go back.

### Going on with people still there

Shown before the "Leaving" screen of that moon.

> **LANTERN**
> [N] left on m0Xn. Logged.

### When a boat is destroyed

The Pilot is on the Lantern. The people aboard the boat die, and the boat is gone for the rest of the story.

> **LANTERN**
> Lightboat-8 is lost. [N] aboard. None recovered. Two boats left.

> **PILOT**
> I had them. They were in the boat.

> **LANTERN**
> I have entered them in the manifest as dead. [N] signals still on m0Xn.

- *The ship names the boat:* "Lightboat-4", "Lightboat-8" or "Lightboat-12", the owner's wording of 2026-11-22, and counts what is left: "Two boats left." or "One boat left."
- *If nobody was aboard,* the first block reads "Lightboat-8 is lost. Nobody aboard. Two boats left.", the Pilot says nothing, and the last block is the count alone.
- *After a second boat is lost,* the Pilot's line is "Not again." and the Lantern's begins "I have entered them too."

### When a boat is stuck on the orbit

On a third trip the boat missed its one wormhole. The Pilot is on the Lantern. The people in the boat are alive and out of reach, and the boat is gone for the rest of the story. The story goes on with the boats that are left.

> **LANTERN**
> Lightboat-8 missed the wormhole, with [N] people aboard. m0Xn is out of range. I can't open another.

> **PILOT**
> They're alive in there. How long do they have?

> **LANTERN**
> Until the boat's light0re runs out. I can't reach them. Two boats left.

- *The ship names the boat and counts what is left,* as when a boat is destroyed: "Two boats left." or "One boat left."
- *If nobody was aboard,* the first block reads "Lightboat-8 missed the wormhole, with nobody aboard. m0Xn is out of range. I can't open another.", the Pilot says nothing, and the last block is the count of boats alone.
- *If it was the last boat,* the count is "No boats left." and the two closing blocks of "When the last boat is lost" follow.
- **This is not an ending.** The owner called it a "'hidden' ending" at first: "if pilot goes on the 3d run and misses the first wormhole – they stuck on the orbit forever, until their lightboat runs out of ore." Asked who is in the boat, since the Pilot flies by remote, the owner chose "Only the rescued; story goes on" (2026-12-05). So there is no card and no lamp for it.
- **On the manifest the people in a stuck boat are counted with the dead,** so "[N] died in the boats" on the ending cards stays true. The writer's proposal, accepted with the block.

### When the last boat is lost

Before mission 06, with no boat left to send.

> **LANTERN**
> Lightboat-4 is lost. [N] aboard. None recovered. No boats left.

> **LANTERN**
> There is nothing left to send. This ship goes on to Earth with [N] aboard.

> **PILOT**
> Then get them there.

The story goes to the ending [The empty rail](#the-empty-rail), or to "The commission" if the ore is still aboard.

### When a trip brings nobody

> **LANTERN**
> Boat back. No one aboard.

The ship gives no count here: the stop's screen shows the counts. On the first stop at a moon the miner's exchange is not shown, since nobody from that moon is aboard, and the Lantern's line from "When a miner is not aboard" follows on leaving.

## When a count is one, or none

The lines are written for a count of two or more. Where the game fills in one or none, the words around the number change as below, wherever they stand. A count the table does not cover reads with its number: "0 aboard.", "1 more aboard.", "Room for 1 more."

| As written | When it is one | When it is none |
|---|---|---|
| "[N] signals still on m0Xn." | "1 signal still on m0Xn." | "No signals left on m0Xn." |
| "[N] people" | "1 person" | "nobody" |
| "[N] people were aboard it." | "1 person was aboard it." | "Nobody was aboard it." |
| "[N] were still on the moons." | "1 was still on the moons." | "Nobody was still on the moons." |
| "[N] died in the boats." | "1 died in the boats." | "Nobody died in the boats." |
| "[N] lives" | "1 life" | "no lives" |
| "[N] left on m0Xn. Logged." | "1 left on m0Xn. Logged." | Not shown: nobody is left |

- **"With [N] people"** so reads "with 1 person" or "with nobody", as in "You brought the Lantern to Earth with nobody and no cargo." and "with nobody aboard".
- **In "The commission"** the first card has its own words for nobody, given there.
- **A boat that comes out of `m06n` empty** has its own words, given under "Home" and "Lightboat".

## Endings

Nine: version 1's eight, and since 2026-12-12 [No answer](#no-answer). Each is told on cards with no speaker, in the voice of the opening and to "you", and closes on the manifest; two have no card. This is where the Corp's view is heard: in what it paid and what its inquiry found.

The rules behind them, all the owner's:

- **A Lantern that the hero takes home always arrives.** A Lantern sent home alone arrives 8 times in 10.
- **Mission 06 is flown once in a story:** "m06n has to be one-and-done run, no redos". However it ends, seeing another of its endings means a new story from `m00n`.
- **Every story is told the same way from the start:** "no "second" playthroughs, each story starts as a new one".
- **With the cargo dropped, the Lantern has room for everyone on `m00n` to `m05n` and no more.** It keeps the ore it needs to get home (2026-12-05). It is full only when nobody on those six moons was left behind and nobody died in a lost boat. The two best endings ask for that.
- **Nobody comes out of `m06n` by a wormhole** (2026-12-12, after the novel). A boat that gets clear waits by the highway for the next Lantern, two days behind. Whether that ship's pilot takes it aboard is chance, less likely the later the boat left; the chances are the Game Engineer's. A Captain who is taken aboard reaches Earth two days after the Lantern.
- **Eight of the twenty at `m06n` can be reached** (2026-12-12): "Yes, only 8". The twelve on the drill's brake are never brought out.
- **The story is in the first person:** "if the protagonist dies, they won't know how the whole story unfolded." So nothing is told that the hero could not have learned.

The cards tell only what the hero lived to learn. In three endings the last voice before the cards is the faint one from `m06n`, as in version 1. In the three where the Captain is taken aboard it is the next ship's pilot.

### The commission

The Pilot took the Lantern home after `m03n`, with the ore. Not the bad ending: more often than not the next ship does go in.

> You brought the Lantern to Earth on time, with its cargo and [N] people.
>
> The Corp paid your commission in full. Its report says you did everything the rules asked.

- *With nobody aboard,* the first sentence ends "with its cargo. Nobody came with it."
- *If the Lantern went home because its last boat was lost,* the second paragraph is "The Corp paid your commission, less the price of three lightboats." The card says nothing of rank: the manifest under it is headed `PILOT [CALLSIGN]`. The owner's comment on the first draft's "You are still a pilot.": "show, don't tell".
- *If ore was spent on shields,* the second paragraph begins "The Corp paid your commission, less the light0re spent on shields." If the last boat was lost as well, it is "The Corp paid your commission, less the price of three lightboats and the light0re spent on shields." Accepted by the owner on 2026-12-05: it is one of the details that spending ore changes, and the choice itself stays the same. The manifest's cargo line is not changed by it.

Then one of two cards. Chance picks, not anything the Pilot did.

**Another freighter went in.** 60 times in 100, the owner's number.

> The next Lantern passed the moons two days after you. It was homeward bound. Its pilot left the route and went past the registry, to m04n, m05n and m06n.
>
> It brought out [N] of the people there. Not all of them.

**It came too late.** 40 times in 100.

> The next Lantern passed the moons two days after you. It was a day too late. It found no signals on m04n, m05n or m06n.
>
> [N] people were on those moons. None of them was in the registry, and the Corp's report does not mention them.

The owner's decision of 2026-11-22: "The second freighter only covers m04n to mo6n – it's a narrative device, and yes, it shouldn't save all crew". So it goes where this pilot did not, and brings out nobody who was left on `m00n` to `m03n`: they stay left behind. Since 2026-12-12 the cards call it the next Lantern, as the rest of the story does, and say it was homeward bound, as in the novel. Asked whether a ship going home can still go to those moons, the owner answered "Yes, it detours". The two paragraphs in bold above the cards keep their old words, because the game finds the cards by them and the player never sees them.

- **When it goes in,** it brings out half of the people it can reach on each of the three moons, rounded up: 8 and 9 of 16 and 18, and 4 of the 8 who can be reached at `m06n`, so `[N]` is 21. The half is the Game Engineer's number and can be tuned; that it is never all is the owner's.
- **When it comes too late,** `[N]` is everyone on those moons: 54.
- **On the manifest** `m04n`, `m05n` and `m06n` have rows in both tellings, as the other ship's report.

### Past the list

The Captain dropped the ore, went past the registry, and went home with the Lantern after `m05n`. By the numbers this is the better choice, and the owner asked that it be acknowledged as a rational one. The Corp's inquiry does that.

> **MINER, m06n** *(faint)*
> Lightboat. You turned back. Good.

> You brought the Lantern to Earth with [N] people and no cargo.
>
> The Corp paid no commission. Its inquiry found that dropping the ore broke the rules, and that turning back from m06n was correct: to go on, you would have staked everyone aboard at one in five, for eight more at most.
>
> Nobody came out of m06n.

### A full ship

As "Past the list", with every place on the Lantern taken. The faint block is the same.

> You brought the Lantern to Earth full: every person from six moons, [N] in all. Nobody was left behind and nobody was lost.
>
> The Corp paid no commission. Its inquiry found that dropping the ore broke the rules, and that turning back from m06n was correct. You staked none of them.
>
> Nobody came out of m06n.

### The empty rail

The Captain dropped the ore, went on, and lost the last of the three boats before mission 06. Common for an average player, and not written as a failure.

> **MINER, m06n** *(faint; only if this voice has been heard)*
> Lightboat. We counted three boats. Nobody came further.

> You flew until there was no boat left to fly. The Lantern reached Earth with [N] people and no cargo.
>
> [N] were still on the moons. [N] died in the boats.
>
> The Corp paid no commission. Its inquiry found that you went back for everyone you could reach, until you had nothing left to send.

### Home

The Captain stayed, flew mission 06, got clear of `m06n` and was taken aboard by the next Lantern. The cards follow the four blocks of [Taken aboard](#taken-aboard).

> **MINER, m06n** *(faint, as the boat leaves)*
> Go. We'll hold it until you're clear.

> The numbers said go home. You stayed.
>
> The Lantern reached Earth without you, with [N] people aboard. Two days later the next Lantern brought your boat to Earth, with [N] more. The Corp charged its pilot for a lightboat and the light0re.
>
> The Corp's inquiry found that you risked [N] lives at one in five to bring out [N]. It did not say you were wrong. It did not say you were right.

*If the boat gets clear with nobody else aboard,* the faint block is "You came. Nobody else did.", the second paragraph's second sentence is "Two days later the next Lantern brought your boat to Earth, with only you in it.", and the inquiry "found that you risked [N] lives at one in five and brought nobody out of m06n."

"It" in the faint block is the drill: the miners hold it while the boat flies clear. Until 2026-12-12 the line ended "until you're through", and meant a wormhole.

### The light that stayed

As "Home", when the Lantern left full and the boat was taken aboard carrying all it could: its seats or the eight who can be reached, whichever is fewer. The rule is the Game Engineer's, of 2026-12-12. So a boat of four qualifies with four aboard, and a boat of twelve comes out with four seats empty. The best a player can do. The faint block is the same.

> The numbers said go home. You stayed.
>
> The Lantern reached Earth full. Two days later the next Lantern brought your boat to Earth. Nobody was left on six moons, and your boat took everyone it could from m06n.
>
> The Corp charged the next pilot for a lightboat and the light0re. Its inquiry did not say you were right. Welcome home, [CALLSIGN].

### Lightboat

Rare: 2 times in 10 for a Captain who stays and is taken aboard, picked by chance. The Lantern, sent home alone, never arrived. The faint block is the same as in "Home".

> The next Lantern took your boat aboard and brought it to Earth, with [N] people.
>
> Your own Lantern never arrived. [N] people were aboard it. Nobody knows where it was lost, or why.
>
> The Corp's inquiry is still open.

*If the boat gets clear with nobody else aboard,* the faint block is "You came. Nobody else did." and the first paragraph is "The next Lantern took your boat aboard and brought it to Earth, with only you in it."

Nobody says the Captain was told the odds. The player knows.

### Lost at the Heart

The last boat was destroyed in mission 06, or missed the third window and was taken by the moon, and the Captain is dead. There is no card and no voice: the manifest comes up alone, showing only what the Captain knew. The owner's words: "this is a first-person POV story; if the protagonist dies, they won't know how the whole story unfolded."

### No answer

New on 2026-12-12, the ninth ending. The Captain stayed, flew mission 06 and got clear of `m06n`, and the next Lantern did not take the boat aboard. The Captain is dead, so there is no card and no voice, as in "Lost at the Heart": after the Captain's call under [Clear of m06n](#clear-of-m06n), the manifest comes up alone.

- **One ending, not two.** Whether the Lantern got home is something the Captain never learned, so its people are under `ON THEIR WAY`, as after "Lost at the Heart".
- **The people in the boat** are under `NOT PICKED UP`. With no card, that heading is what tells the player how the story ended.
- **The name** is the other side of "We answer.", which the Pilot says in the briefing and the next ship's pilot says when the boat is taken aboard.

## The manifest

It closes every story. A manifest lists what a ship carries, people and cargo, so the cargo line belongs on it. It was first called the roll; the owner renamed it on 2026-11-22, wanting a name without the sound of luck: "Manifest, rename it". The Game Designer drew its form: a row per moon with a mark per person, the counts, and the endings as lamps: nine since 2026-12-12. Its words are as in version 1, with two counts and one lamp added that day.

| Where | The words |
|---|---|
| Heading | `THE MANIFEST`, and under it `CAPTAIN [CALLSIGN]`; or `PILOT [CALLSIGN]` when the story ended before the ore choice. With no callsign, the one word alone |
| Rows | The moons' names, lower case: `m00n` to `m06n`. Only moons the hero was told about have a row. The one exception is "The commission", where `m04n`, `m05n` and `m06n` always have rows (the owner: "Yes, show the rows"): they read as the other ship's report |
| The three counts | `ON EARTH`, `LEFT BEHIND`, `DEAD`. The people in a boat stuck on the orbit are under `DEAD` |
| In every story that reaches `m06n` | The people on the drill's brake under `HELD THE DRILL`: 12 of the 20. The Game Engineer's words, accepted by the owner on 2026-12-12 |
| After "Lost at the Heart" | The people on the Lantern under `ON THEIR WAY`, not `ON EARTH` |
| After "No answer" | The people on the Lantern under `ON THEIR WAY`, and the people in the boat under `NOT PICKED UP` |
| After "Lightboat" | The people on the Lantern under `MISSING`: nobody knows that they are dead |
| After "The commission", when the second freighter went in | The people it brought out under `BY ANOTHER SHIP`, apart from `ON EARTH` |
| After "The commission", in both tellings | The people on `m04n` to `m06n` whom no ship brought out under `ON NOBODY'S LIST`: 33 of the 54 when the other ship went in, all 54 when it came too late |
| The cargo, one line under the counts | `COMMISSION PAID`; or `COMMISSION PAID, LESS THREE BOATS`; or `NO COMMISSION` in every ending where the ore was dropped |
| A lit lamp | The ending's name: `THE COMMISSION`, `PAST THE LIST`, `A FULL SHIP`, `THE EMPTY RAIL`, `HOME`, `THE LIGHT THAT STAYED`, `LIGHTBOAT`, `LOST AT THE HEART`, `NO ANSWER` |
| An unlit lamp | No name |

- **`ON NOBODY'S LIST` is said once in the story before it is seen here:** by Miner 2051, at the stop after `m03n`. It claims nothing the hero cannot know: not that those people are dead, and not that no ship came near. It stays apart from `LEFT BEHIND`, which is for people the hero flew to and left. It breaks over two lines as `ON NOBODY'S` / `LIST`.
- **`BY ANOTHER SHIP` and `MISSING`** keep `ON EARTH` and `DEAD` true: the first is for people the hero did not bring home, the second for people nobody can account for.
- **The cargo line is the only place the commission is shown.** There is no score, so this is where it is recorded.
- **The lamps are kept, and nothing else.** The owner's words: "Keep the lamps". The game remembers across stories which endings have been reached, and no counts and no past manifests. The lamps are shown only when a story ends, and nothing in the telling depends on them.

## Questions for the owner

1. **The moon of Jupiter.** The writer put Io in the blank.
2. **The voice from `m06n`.** The owner's rule is that miners are nameless and tell about other moons. This one is nameless, but is never aboard, and tells the Captain about its own moon. Without it nobody says "Don't come." It can also be the Lantern reading out a received message.
3. **The Pilot decides once without the player:** to answer the call. It happens in every story, so it is written as the Pilot's line. The second such decision, cutting cargo into shields, went on 2026-12-05 when recharging became the player's choice.
4. **"Same commission. Same papers."** Version 1 said this of the second freighter. Since 2026-12-12 that ship is the next Lantern, homeward bound. The cards do not say where it found the room for the people it brought out, or what its pilot was paid.
5. **How much is read.** The longest road through the story is about 90 transmissions and four cards (about 75 before the way out of `m06n` changed on 2026-12-12), against about 40 transmissions in version 1, and roughly twice the words. Most transmissions are one or two sentences.

## Carried from version 1

Decisions of the owner's that the lines rest on and that no note above records. All are of 2026-11-22 unless dated.

- **The Lantern cannot stop:** "In fact, the Lantern is on it's way to Earth, we can't stop it. This is why the only way is to use lightboats". Since 2026-12-05 the briefing does not say it; the Lantern says it leaving `m05n`.
- **It has no crew:** "Lantern has no crew, only the captain".
- **All three boats are ready from the start:** "in story mode – all boats are ready always (they are on the ship)". So the choice of boat comes before the first flight, under the Lantern's last block of the briefing.
- **The orbit is told before the first flight:** "Add a remark in the script, that each orbit run increases the speed, so the pilot needs to be cognizant of the risk", "it should come before the first orbit run, it sets the premise and explains the rules", and the word is "orbit" ("use orbit"). That a flight from the ship starts slow again is not said: "don't need that line".
- **Nobody else can reach `m06n`:** the line "No other ship will reach m06n in time." stays although the next Lantern does reach it on another road through the story. The owner: "by the time the captain faces the last choice, nobody can reach the mo6n other then them".
- **A ship sent home alone is lost 2 times in 10,** and going home with the ore meets a second freighter 60 times in 100. Both are the owner's numbers.
- **Six moons are on the chain from the start** (2026-12-04): "the moon counter should always show 6 months (with 7th shown when story introduces it)".
- **What the story is about:** "the story is about risk assessment, counterfactuals, rationality and responsiblity. It is also about deontological and utilitarian ethic frameworks".
