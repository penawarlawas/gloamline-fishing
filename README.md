# Gloamline — A Sunken Valley Survey

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/penawarlawas/gloamline-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/penawarlawas/gloamline-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Gloamline is an offline browser fishing game set in a flooded valley. In seven casts, log at least four species and 600 marks. Choose water, tackle, and cast distance as dusk turns to blue hour. Set the hook on the bite, reel between surges, and ease off before the line snaps. All art is drawn on canvas; sound is synthesized with WebAudio.

## Play locally

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory game
```

Open http://127.0.0.1:8080/ in desktop Chrome or Chromium. No build step or internet connection needed. Use left/right to choose water, up/down to choose tackle, and Space or the on-screen buttons to fish. Hold to reel; release when the fish surges. Esc pauses; M toggles sound.

## Build the make.fun dossier

Requires Node.js 22.18 or later.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node check-rules.mjs
```

MIT licensed.
