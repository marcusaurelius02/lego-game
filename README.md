# Brick Table

A 3D brick building game that runs in a laptop browser.

- **Build:** 95 kinds of brick in 27 colours, some clear or glowing, in five places from a playroom to the Moon. Mirror mode builds both sides at once.
- **Designs:** 12 models, from a race car to a castle. Follow every step on screen, copy them with real bricks, or take the first half and finish it your own way.
- **Challenges:** 12 open-ended missions checked while you build, an idea machine, and mystery boxes of random bricks.
- **Play:** models with wheels drive, propellers and jets fly, rocket engines launch, and anything can be smashed and put back.
- **My models:** save as many builds as you like.

Builds are saved in the browser on the computer you play on.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev      # play while you change the code
npm test         # check the building rules and the models
npm run build    # make dist/index.html
```

`dist/index.html` is the whole game in one file. Double-click it to play, with no server or internet needed.

## Controls

| Do this | With |
| --- | --- |
| Pick a brick, then place it | Click the tray, click the table (or drag) |
| Move a brick and everything on top of it | Click or drag the brick |
| Turn the brick | `R` |
| Let go of it | `Esc` |
| Remove the brick you point at | Right-click, or `Delete` |
| Copy the brick you point at | `C` |
| Copy a whole model | `G` |
| Mirror on or off | `F` |
| Undo, redo | `Ctrl Z`, `Ctrl Y` |
| Look around, zoom | Drag the table, scroll, or arrow keys and `+` `-` |
| Drive, fly or launch in Play | Arrow keys, `Space` to rise, `Shift` to sink |
| Throw a ball in Play | Click |

## How the code is laid out

| File | What it does |
| --- | --- |
| `src/parts.js` | The list of bricks and colours |
| `src/world.js` | The building rules: what fits, what clips to what |
| `src/geometry.js` | The 3D shape of each brick |
| `src/stage.js` | Lights, shadows and drawing |
| `src/game.js` | Mouse and keyboard, undo, saving, guides |
| `src/play.js` | Driving, flying and smashing |
| `src/challenges.js` | Missions, ideas and mystery boxes |
| `src/worlds.js` | The five places |
| `src/main.js` | Buttons, tray and dialogs |
| `src/models/` | Step-by-step models |

To add a model, copy `src/models/stegosaurus.js` and add it to `src/models/index.js`. `npm test` checks that each step can be built from the ground up.

This is a fan-made toy. It is not connected to the LEGO Group.
