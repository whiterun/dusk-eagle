# Dusk Eagle

A low-poly 3D plane shooter for the browser, in the spirit of classic rail shooters. Fly through six chapters, beat the boss at the end of each one, and chase Commodore Komodo to his fortress.

It is built with [Three.js](https://threejs.org), TypeScript, and Vite. It has touch controls for phones and can be played in English or Indonesian.

![The Abyss Serpent bursts out of the sea beside the player's plane](docs/abyss-serpent.jpg)

## Chapters

| # | Chapter | Boss |
|---|---|---|
| 1 | Dusk Islands | Steel Ray |
| 2 | Crater Valley | Crater Dragon |
| 3 | Frozen Fjord | Frost Spider |
| 4 | Amber Desert | Sand Colossus |
| 5 | Tempest Sea | Abyss Serpent |
| 6 | Iron Citadel | Iron Komodo |

Beating a chapter unlocks the next one. There are three difficulty levels, and progress is saved in the browser.

![The Iron Komodo waits in front of the citadel](docs/iron-komodo.jpg)

## Controls

| Keyboard | Action |
|---|---|
| Arrows / WASD | Steer |
| Space / J | Fire (hold) |
| C / K | Hold to lock on, release to fire a homing shot |
| Q and E, or double-tap left/right | Barrel roll, deflects shots |
| Shift / X | Boost / brake |
| B / L | Bomb |
| P / Esc | Pause |
| M | Sound on or off |

On a touch screen, drag anywhere to steer and use the on-screen buttons for the rest. Auto-fire and an inverted Y axis can be set on the title screen.

## Run it locally

You need Node.js 22.12 or a newer LTS release.

```bash
npm install
npm run dev
```

Vite prints the address to open. During development, add `?unlock` to the address to open every chapter.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build into `dist` |
| `npm run preview` | Serve the finished build |
| `npm test` | Run the tests |

The tests include a bot that flies every chapter through to the end, and replays that check chapters 1 and 2 still play exactly as recorded.

## Project layout

```
src/
  chapters/   one folder per chapter: theme, script, hazards, boss
  engine/     state, combat, effects, audio, backdrop, saved progress
  entities/   the player's plane, enemies, obstacles
  ui/         menus, chapter map, HUD, input
  i18n/       Indonesian text, keyed by the English text
tests/        bot, replays, and boss tests
```

To add a chapter, create its folder in `src/chapters` and register it in `src/chapters/index.ts`. The story ending belongs to the last chapter in that list.

## License

Copyright © 2026 Rengga Aditya. All rights reserved. The code is public for viewing only; see [LICENSE](LICENSE).
