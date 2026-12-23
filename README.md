# Brick Table

A 3D brick building game that runs in a laptop browser.

- **Free build:** pick bricks from the tray, snap them together, repaint them, move them, and take a photo.
- **Follow the steps:** build a stegosaurus in 16 steps, on the screen or with real bricks.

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
| Copy or remove the brick you point at | `C`, `Delete` |
| Undo, redo | `Ctrl Z`, `Ctrl Y` |
| Look around, zoom | Drag the table, scroll, or arrow keys and `+` `-` |

## How the code is laid out

| File | What it does |
| --- | --- |
| `src/parts.js` | The list of bricks and colours |
| `src/world.js` | The building rules: what fits, what clips to what |
| `src/geometry.js` | The 3D shape of each brick |
| `src/stage.js` | Lights, shadows and drawing |
| `src/game.js` | Mouse and keyboard, undo, saving, guides |
| `src/main.js` | Buttons, tray and dialogs |
| `src/models/` | Step-by-step models |

To add a model, copy `src/models/stegosaurus.js` and add it to `src/models/index.js`. `npm test` checks that each step can be built from the ground up.

This is a fan-made toy. It is not connected to the LEGO Group.
