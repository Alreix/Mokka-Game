# Mokka-Game — The MiaouGPT Uprising

Mokka-Game is a Christmas-themed pixel art adventure that runs directly in a desktop browser. Alex and Coline cross four action-platforming levels to stop MiaouGPT's machines before facing their cat, Lord Moka, in a turn-based final battle.

## Play

1. Download the repository or clone it:

   ```bash
   git clone https://github.com/Alreix/Mokka-Game.git
   cd Mokka-Game
   ```

2. Open `index.html` in a modern desktop browser.

The game runs offline without installation, a local server, or external runtime dependencies. Keep the `assets/` directory alongside the game files so its images, videos, and audio remain available.

## Features

- Four action-platforming levels and a three-phase final boss battle.
- Two playable heroes with distinct attacks and special abilities.
- Twelve enemy types with individual behaviors and attacks.
- Environmental hazards, checkpoints, and locally saved level progression.
- Opening and ending cinematics, narrative sequences, and a post-credits transmission.
- Original artwork, animations, music, and sound effects.

## Controls

### Platforming levels

| Action | Key |
| --- | --- |
| Move | `Q` / `D` or `←` / `→` |
| Jump and double jump | `Space`, `Z`, or `↑` |
| Crouch | `S` or `↓` |
| Fire a projectile | `F` |
| Melee attack | `G` |
| Use a special ability | `E` |
| Pause | `P` |

### Final battle

| Action | Control |
| --- | --- |
| Select an action | Arrow keys or mouse click |
| Confirm | `Enter` or `Space` |
| Pause | `P` |

Cinematics include on-screen pause and skip buttons. During narrative scrolling, hold `↓` to increase the speed and press `Space` to pause or resume.

## Technical overview

The game uses vanilla JavaScript, the HTML5 Canvas API, and classic scripts loaded by `index.html`. Media files are stored locally. `localStorage` records the reached level for the **Continue** option. Audio playback uses the project's local sound assets and the Web Audio API.

| File or directory | Purpose |
| --- | --- |
| `index.html`, `style.css` | Page structure and styling |
| `game.js`, `entities.js`, `combat.js`, `enemy-ai.js` | Levels, characters, combat, and enemy behavior |
| `renderer.js`, `ui.js`, `input.js` | Rendering, screens, and controls |
| `assets.js`, `audio.js`, `cutscenes.js` | Media loading, audio, and cinematics |
| `assets/` | Images, videos, and audio used by the game |
| `integration/` | Tests and release verification tools |

## Development checks

The automated tests use Node.js and require no package installation. Run these commands from the repository root:

```bash
node integration/assets-loader-source/test-loader.cjs .
node integration/test-renderer.cjs .
node integration/test-gameplay-feedback.cjs .
node integration/test-audio.cjs .
node integration/test-ui.cjs .
node integration/test-cutscene-video.cjs .
```

The full media verification command is `python3 integration/verify-release.py .`. It requires Pillow, FFmpeg, and ffprobe. These tools are not required to play the game.

## Credits

Created by Morgane (Alreix) and Victorio (Eldaskali). Christmas Edition, version 1.0.0.

Created with care, creativity, and a shared passion for video games.
Dedicated to Alex, Coline, and, of course, Moka — the most dangerous cat in the galaxy.

May the power of the kibble be with you.
