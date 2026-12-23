# Mokka-Game — The MiaouGPT Uprising

Mokka-Game is a 2D pixel-art adventure combining side-scrolling
platforming, action combat and a turn-based final boss battle.

Follow Alex and Coline through five unique levels as they fight
an unexpected technological invasion orchestrated by their cat,
Lord Moka.

## Features

- Four side-scrolling platforming levels
- A three-phase turn-based boss battle
- Two playable characters with unique abilities
- Enemy-specific AI and attack patterns
- Environmental hazards and interactive platforms
- Animated pixel-art sprites and visual effects
- Multilayer parallax backgrounds
- Original music and sound effects
- Checkpoints and persistent level progression
- Story-driven cinematics
- Offline gameplay with no external runtime dependencies

## Getting Started

Clone the repository:

​```bash
git clone https://github.com/Alreix/Mokka-Game.git
cd Mokka-Game
​```

Open `index.html` in a modern desktop web browser.

No installation, external libraries or local server are required
to run the game.

## Controls

### Platforming

| Action | Key |
|---|---|
| Move left | Q / Left Arrow |
| Move right | D / Right Arrow |
| Jump / Double jump | Space / Z / Up Arrow |
| Crouch | S / Down Arrow |
| Ranged attack | F |
| Melee attack | G |
| Special ability | E |
| Pause | P |

### Boss Battle

| Action | Key |
|---|---|
| Navigate actions | Arrow Keys |
| Confirm action | Enter / Space |
| Select an action | Mouse click |
| Pause | P |

## Technical Overview

The game is built using vanilla JavaScript and the HTML5 Canvas API.

Its architecture separates gameplay, rendering, enemy behavior,
combat, input handling, audio and resource management.

The asset pipeline supports scene-based preloading, resource caching,
sprite-sheet animations and optimized PNG and WebP textures.

Audio playback uses local sound resources with scene-based music
management and event-driven sound effects.

## Project Structure

​```text
Mokka-Game/
├── assets/
├── integration/
├── index.html
├── style.css
├── assets.js
├── audio.js
├── combat.js
├── config.js
├── enemy-ai.js
├── entities.js
├── game.js
├── input.js
├── renderer.js
├── ui.js
└── README.md
​```

## Technologies

- JavaScript
- HTML5 Canvas
- CSS3
- Web Audio API
- LocalStorage
- Node.js — automated testing
- Python — asset management and validation

## Testing

The project includes automated tests covering asset loading,
rendering, gameplay events, combat, audio and user interfaces.

Run the core tests from the project root using Node.js:

​```bash
node integration/assets-loader-source/test-loader.cjs .
node integration/test-renderer.cjs .
node integration/test-gameplay-feedback.cjs .
node integration/test-audio.cjs .
node integration/test-ui.cjs .
​```

Development and testing tools are not required to play the game.

## Authors

Developed by Morgane (Alreix) and Victorio (Eldaskali).

A Christmas adventure dedicated to Alex, Coline and Moka.