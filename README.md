# alien-dice

Widgets for a private, fan-made solo horror game using the *Alien* RPG, Evolved Edition. Not official, and not for sale. No rulebook text is stored here.

Seven files, one per job. Each draws itself into its own closed-off space, so several can share a page.

| File | Call |
|---|---|
| `roller.js` | `AlienDice(CHECK, STATE, mount)` |
| `terminal.js` | `AlienTerminal(DATA, mount)` |
| `tracker.js` | `AlienTracker(DATA, mount)` |
| `map.js` | `AlienMap(DATA, mount)` |
| `battle.js` | `AlienBattle(DATA, mount)` |
| `scene.js` | `AlienScene(DATA, mount)` |
| `cards.js` | `AlienStatus(STATE, CHANGES, mount)`, `AlienEntrance(PEOPLE, mount)` and `AlienCards(DATA, mount)` |

```html
<div id="alien"></div>
<script src="https://cdn.jsdelivr.net/gh/dnalegri/alien-dice@COMMIT/roller.js"></script>
<script>AlienDice({id:'story-014',title:'Stop the bleeding',a:['Empathy',4],s:['Medical Aid',2]},{stress:2,res:3,hp:3,max:4})</script>
```

`mount` can be left out: it uses `#alien`, then the page body. Always lock to a commit. `test.html#dice/skill` (or `#terminal`, `#tracker`, `#map`, `#status`, `#entrance`, `#cards`, `#battle`, `#scene/corridor`) shows each one with the samples in `samples.js`, which are the best guide to the fields.

**Every roll and every scan needs its own `id`, never used before.** The finished result is saved under it, so reopening the chat shows the same result. A repeated id shows the old roll. With no id nothing is saved.

## Dice

`STATE`: `stress`, `res` (Resolve), `hp`, `max`, `cond` (list of active stress responses), `panic`, `deaths` (death rolls passed), `Air`, `Ammo`, `Power`, `android` (true means no stress dice and no pushing), `sys` (android damage so far, by the names the card sends back; one she already has moves up to the next).

`CHECK`: `id`, `kind`, `title`, `scene`, plus:

| `kind` | Also needs |
|---|---|
| `skill` | `a:['Wits',3]`, `s:['Comtech',2]`, `mods:[['Tool',1]]`, `say:{win,over,fail}` |
| `vs` | the same, and `them:['Name',dice]` |
| `attack` | the same as skill, and `hit` (weapon damage). It asks for an ammo roll only with Ranged Combat. `ammo:true` or `ammo:false` overrides that, for a gun used up close or a weapon with one shot |
| `dodge` | the same as skill, `them`, and `hit` |
| `panic` | nothing |
| `supply` | `what`: `Air`, `Ammo` or `Power` |
| `injury` | nothing. With `android:true` it rolls one die on the android table instead |
| `damage` | ship damage: two dice read as two digits, or `major:true` for two dice added up |
| `death` | `a:['Strength',n]`, `s:['Stamina',n]` |
| `hazard` | `n` dice, and `head` if it isn't fire |
| `order` | `who`: everyone else's names |

`passive:true` means no pushing and no stress response. `pushes:2` is for a talent that allows a second push.

In a ship battle: `space:true` on `panic` uses the battle table. `ship:true` on `attack` means a ship's weapon, so there is no ammo roll, and `them:['Their decoys',dice]` cancels hits. `tie:true` on `vs` calls a draw a tie, for deciding which ship goes first.

## Terminal

`name`, `note`, `clock`, `level` (0 fine, 1 damaged, 2 critical), `alert`, `left` (seconds on the countdown), `style` (`folders` or `columns`), `readings:[['Power',98]]` (up to three), `hello:{head,text}`, `boot` (lines), and up to six `pages`.

A page: `k` (key), `n` (short name), `long`, `group`, `head`, and any of `text`, `rows`, `tape:{lines,knocks,after}`, `plan`. `again` is a list of texts for the second, third and later visits. `fails:1` gives no answer the first time, `fails:'always'` never answers (`why` says why). `files:[{name,job,pic,text}]` (up to nine) makes a page of crew files: a numbered list, and each file opens with an ID photo printed in dots. `pic` is a path in this repo without the ending, from `portraits/` (realistic) or `crew/` (drawn, listed in `crew/crew.json`). Someone with a cast card keeps the same face here. `gone` says what the ship's records say: `'dead'` (confirmed dead) tears a realistic photo and turns a drawn one negative, `'missing'` (missing or unknown) fades either kind, and `'locked'` is a file the company won't open, so the photo stops loading at the eyes. Locked says nothing about whether the person is alive. Change it only when the records would change, and never explain it. Never use a face that gives away an android nobody knows about. Leave `pic` out for "No photo". `refuse:true` plays the denial. A line starting with `!` is a warning. On a phone the menu is the home screen and each page fills the screen, with Back, and More when the text is long. **Step away** tells the chat which pages were read.

## Tracker

`id`, `power`, `contacts:[{b,z,to}]`, `goal`, `name`, `tag`. `b` is degrees (0 ahead, minus left, 180 behind), `z` is zones away (1 to 4), `to` is where it drifts. Only send things that moved in the last stretch. One card is one scan. It rolls for power first.

## Map

`me:{deck,x,y,face}`, `goal:{deck,x,y,text,note}`, `scan:{deck,x,y,room,text}`, `room` (picked at the start), and `decks:[{id,name,rooms,doors,vents,terminals}]`. The canvas is about 1000 by 600.

A room: `n`, `at:[x,y,w,h]` or `shape:[[x,y]]`, `hole`, `cut` (corner size), `s` (2 been there, 1 on the map, 0 not seen), `label:[x,y,anchor]`, `inside` (an SVG path), `note`, `lift`, `fresh` (just added), `icon` (a ship sign beside the name: AI, Airlock, Alert, Armory, Automed, Biohazard, Cabin, Camera, Cargo, Command, Comms, Cryo, Danger, Docking bay, Duct access, Elevator, Emergency capsule, Exit, Fuel, Galley, Hull Breach, Intercom, Jumpdrive, Lab, Ladder, Maintenance, Medbay, Reactor core, Sensors, Shower, Stairs, Supplies, Terminal, Toilet, Vac suit, Vault, Ventilation, Weapon system, Workshop). **Send unseen rooms with no name**, so the page can't spoil them. On a phone the whole deck fits and the names place themselves, so `label` only matters on a computer. A room too small for its name shows its sign, so give small rooms an `icon`. A door: `[x,y,'h' or 'v','l' locked or 'b' broken,label,[x,y]]`.

## Ship battle

`round`, `phase` and `seat` (the player's station), each one of Command, Sensors, Movement, Attack, Repairs. `us` and `them` (one ship or up to three): `name`, `at` (−4 to 4 on the track), `was` (where it started this stretch, so it slides), `speed` (segments a stretch, minus means moving left), `look` (hauler, gunship, small, station), `hull`, `max`, `armor`, `locked`, `dead`, `notes:[['Transponder','Off']]`, `hurt:[['Thrusters','−2']]`. `last` is one line about what just happened. Leave out anything the player's sensors haven't told her: no `look` shows a ping, no `name` shows "Unknown ship". The dotted outline is where a ship will be next at its present speed. No buttons: the player says what she does, and the dice card rolls it.

## Scene

`title`, `place`, `time`, `mood` (one line), and `look`: corridor, vent, sleep, space, ground, bridge, dark, hold. `alert:true` turns the lights red. The picture moves for 40 seconds and then rests on its last frame. No sound. If the graphics can't start, the words still show. The layout started in dice-roller, scenes.js, VTMScene.

## Status and cards

`AlienStatus` takes the dice `STATE` plus `name`, `pic`, `where`. `CHANGES` is what just moved, as differences: `{stress:1,hp:-1,cond:'Shakes',note:'You pushed.'}`. Each stress response in `cond` and a lasting `panic` gets its own red tile with what it does. An android (`android:true`) shows no stress or Resolve, and each thing in `sys` gets a tile. `hurts:[['Broken arm','what it does']]` adds injuries, with the effect taken from the rulebook.

`AlienEntrance` is the small card for someone walking in. It takes a list of people, each with `name`, `job`, `pic`, `logo` and `look` (one line, only what can be seen). Leave out whatever the player hasn't learned: no `pic` shows a question mark, no `name` shows "Someone".

`AlienCards` takes any of `you`, `crew` (a list) and `ship`. `pic` is a name from `portraits/cast.json`, or `mine`. `logo` is Star, Weyland-Yutani, Lasalle Bionational, Hyperdyne Systems, Jĭngtì Lóng, Chigusa, Alphatech, Lockmart, Gemba Systec, Interstellar Commerce, Seegson, Kelland Mining, Nexum, Terminus Security, None or Your logo. A picture the player adds stays in her own browser and is never uploaded. Leave `you.pic` out until she has picked.

## When each one appears

- **Dice:** alone, at the end of a reply, when a roll is needed. Never stacked with the status card.
- **Status card:** at the end of the reply after the roll, once the story has said what happened, and only if something changed.
- **Scene card:** at the top of a reply, when the story opens or moves to a new place or time. If someone is waiting there, the entrance card comes later, when they are seen.
- **Battle screen:** once a stretch in a ship battle, before the player chooses what to do. Never stacked with the dice.
- **Entrance card:** at the top of a reply, when someone first appears, when a new scene opens (up to three of the people there), or when someone returns changed. Not for every coming and going, and never for the creature.
- **Cast cards:** in session zero, when the player gets to know someone, or when she asks with `[cast]`. `[status]` does the same for the status card.

## Credits

- Portraits by **od_bo**: https://od-bo.itch.io/alien-rpg-portrait-pack. See `portraits/CREDITS.md`.
- Crew file photos by **Víctor J. Merino**, CC BY-NC 4.0, not for commercial use: https://ashen-victor.itch.io/sci-fi-character-portraits-poject. See `crew/CREDITS.md`.
- Company logos: ours, except four marks by **World Zero**, CC BY 4.0: https://worldzero.itch.io/corporate-portfolio. See `logos/CREDITS.md`.
- Ship signs by **Lazarus** (Varga László), MIT: https://gm-lazarus.itch.io/open-spacecraft-icons. See `icons/LICENSE`.
- The 3D dice throw, the sound tools and the save and send code started in `dnalegri/dice-roller`.
- Dice drawn with three.js. Lettering: Jost, Schibsted Grotesk, VT323, Panelcut (ours) and Deckbit (cut from DejaVu Sans Mono Bold, notice in `fonts/fonts.css`).
