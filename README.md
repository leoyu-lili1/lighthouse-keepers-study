# The Keeper's Study · 守夜人的书房

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/leoyu-lili1/lighthouse-keepers-study/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/leoyu-lili1/lighthouse-keepers-study/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Keeper's Study · 守夜人的书房** is an original point-and-click escape
room in a single frame: you wake on the floor of a lighthouse keeper's study
at midnight. The door is locked, and three locks stand between you and the
night — a padlocked chest, a three-wheel combination safe, and the exit
door's keypad. Everything you need is already in the room. Everything —
the moonlit window, the storm painting, the ticking clock, the logbooks and
the sounds — is drawn and synthesised in code. No images, no audio files,
no network requests.

## The puzzle chain

1. **The desk drawer** hides a **Brass Key**.
2. The key opens the **padlocked wooden chest**, which holds a **Folded
   Note**: *"My safe keeps the hour I wind the clock."*
3. The wall clock reads **7:25** — the clue hidden in plain sight. Turn the
   safe's three dials to **7-2-5**.
4. The safe holds a **Photograph**: *"First light — 1911."*
5. The exit door's keypad wants the year the light first shone: **1911**.
   The door opens onto moonlight, and you are free.

Along the way the room answers back: the logbooks circle the keeper's hour,
the painting watches you, the rug hides only dust, and the lamp can be
turned off to let the moon do the lighting.

## How it plays

- **Click** to search the room, pick things up and open panels.
- **Click an item** in the inventory to select it; click it again to read
  it (the note and the photograph).
- **Safe dial:** click ▲ / ▼ to turn each wheel, then **OPEN THE SAFE**.
- **Door keypad:** click the digits, then **✓**.
- **H** hint (progressive, based on what you have not done yet) · **M**
  mute · **R** restart · **Esc** close a panel · **Enter** begin.
- A timer counts up; the win screen shows your escape time, hints used and
  wrong tries, and remembers your best escape.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
