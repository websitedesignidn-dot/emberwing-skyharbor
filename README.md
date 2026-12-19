# emberwing-skyharbor

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/websitedesignidn-dot/emberwing-skyharbor/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/websitedesignidn-dot/emberwing-skyharbor/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Emberwing — Skyharbor Dawn** is an original chase-view flight game. At first light you fly the little teal-and-ember courier plane out of Skyharbor, thread eight gold sky-rings over a river valley of fields, pine ridges and lit farm buildings, then bring her home to the runway. The HUD is a real cockpit: compass strip with a target diamond, airspeed and altitude tapes, artificial horizon, throttle / fuel / airframe bars, gear and vertical-speed readouts, a mission card with ring pips, and a valley chart. Throttle discipline matters — fuel burns faster at full power and on boost, slow flight stalls and drops the nose, a fast or gear-up arrival bends the airframe, and a gentle touchdown pays fuel, hull and time bonuses. Keyboard (A/D or arrows to bank, W/S throttle, arrows pitch, G gear, Space boost, P pause, M mute, R restart) and mouse-drag steering both work; engine, wind and chimes are procedural WebAudio with no audio files. The game is static files under `game/`, split by job (`world`, `aircraft`, `hud`, `audio`, `main`), and plays offline in desktop Chrome with zero network requests.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080 in a desktop browser
```

To produce the make.fun hand-in output (copies `game/` and `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=6znvc008&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
