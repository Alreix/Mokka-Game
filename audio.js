'use strict';

// Original synthesized melodies are retained for missing/unsupported local media.
const musicTracks = {
  intro: {
    bpm: 82,
    melody: [55, null, 62, 67, 71, null, 74, 79, 76, 74, 71, 67, 69, null, 74, 79],
    bass: [43, 50, 55, 50, 40, 47, 52, 47],
  },
  level1: {
    bpm: 116,
    melody: [76, 71, 74, 79, 76, 83, 79, 74, 71, 74, 79, 83, 81, 79, 74, 71],
    bass: [40, 47, 52, 47, 38, 45, 50, 45],
  },
  level2: {
    bpm: 126,
    melody: [72, 75, 79, 82, 84, 82, 79, 75, 70, 74, 77, 82, 80, 77, 74, 70],
    bass: [36, 43, 48, 43, 39, 46, 51, 46],
  },
  level3: {
    bpm: 84,
    melody: [74, null, 77, 81, null, 77, 74, null, 69, null, 72, 77, null, 72, 69, null],
    bass: [38, null, 45, null, 34, null, 41, null],
  },
  level4: {
    bpm: 132,
    melody: [73, 76, 80, 85, 83, 80, 76, 73, 68, 72, 75, 80, 78, 75, 72, 68],
    bass: [37, 44, 49, 44, 32, 39, 44, 39],
  },
  level5: {
    bpm: 156,
    melody: [71, 78, 74, 78, 83, 78, 74, 78, 67, 74, 71, 74, 79, 74, 71, 74],
    bass: [35, 42, 35, 42, 31, 38, 31, 38],
  },
  ending: {
    bpm: 72,
    melody: [72, null, 76, 79, null, 76, 74, null, 69, null, 72, 76, null, 72, 67, null],
    bass: [36, null, 43, null, 41, null, 48, null],
  },
  defeat: {
    bpm: 72,
    melody: [62, null, 58, 55, null, 58, 60, null, 62, null, 65, 63, null, 60, 58, null],
    bass: [38, null, 34, null, 36, null, 31, null],
  },
};

// GENERATED AUDIO CATALOGUE START (v03, see integration/audio-manifest.json)
const MOKKA_AUDIO_CATALOGUE = {
  "music": {
    "intro": {
      "path": "assets/audio/music/intro.ogg",
      "gain": 0.28,
      "loop": true
    },
    "level1": {
      "path": "assets/audio/music/level1.ogg",
      "gain": 0.32,
      "loop": true
    },
    "level2": {
      "path": "assets/audio/music/level2.ogg",
      "gain": 0.32,
      "loop": true
    },
    "level3": {
      "path": "assets/audio/music/level3.ogg",
      "gain": 0.32,
      "loop": true
    },
    "level4": {
      "path": "assets/audio/music/level4.ogg",
      "gain": 0.32,
      "loop": true
    },
    "level5": {
      "path": "assets/audio/music/level5.ogg",
      "gain": 0.32,
      "loop": true
    },
    "ending": {
      "path": "assets/audio/music/ending.ogg",
      "gain": 0.28,
      "loop": true
    },
    "defeat": {
      "path": "assets/audio/music/defeat.ogg",
      "gain": 0.28,
      "loop": true
    },
    "cutscene-intro": {
      "path": "assets/cutscenes/music/five-armies.ogg",
      "gain": 0.43,
      "loop": false
    },
    "cutscene-outro": {
      "path": "assets/cutscenes/music/heroic-age.ogg",
      "gain": 0.43,
      "loop": false
    },
    "cutscene-post": {
      "path": "assets/cutscenes/music/transmission.ogg",
      "gain": 0.3,
      "loop": false
    }
  },
  "sfx": {
    "heroes.alex.shot": {
      "path": "assets/audio/sfx/heroes/alex/shot.wav",
      "gain": 0.55,
      "priority": "normal"
    },
    "heroes.alex.melee": {
      "path": "assets/audio/sfx/heroes/alex/melee.wav",
      "gain": 0.65,
      "priority": "normal"
    },
    "heroes.alex.special": {
      "path": "assets/audio/sfx/heroes/alex/special.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "heroes.alex.hurt": {
      "path": "assets/audio/sfx/heroes/alex/hurt.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "heroes.alex.death": {
      "path": "assets/audio/sfx/heroes/alex/death.wav",
      "gain": 0.65,
      "priority": "high"
    },
    "heroes.alex.guard": {
      "path": "assets/audio/sfx/heroes/alex/guard.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "heroes.alex.victory": {
      "path": "assets/audio/sfx/heroes/alex/victory.wav",
      "gain": 0.65,
      "priority": "normal"
    },
    "heroes.alex.jump": {
      "path": "assets/audio/sfx/heroes/alex/jump.wav",
      "gain": 0.44,
      "priority": "normal"
    },
    "heroes.alex.double-jump": {
      "path": "assets/audio/sfx/heroes/alex/double-jump.wav",
      "gain": 0.44,
      "priority": "normal"
    },
    "heroes.alex.land": {
      "path": "assets/audio/sfx/heroes/alex/land.wav",
      "gain": 0.3,
      "priority": "normal"
    },
    "heroes.coline.shot": {
      "path": "assets/audio/sfx/heroes/coline/shot.wav",
      "gain": 0.55,
      "priority": "normal"
    },
    "heroes.coline.melee": {
      "path": "assets/audio/sfx/heroes/coline/melee.wav",
      "gain": 0.65,
      "priority": "normal"
    },
    "heroes.coline.special": {
      "path": "assets/audio/sfx/heroes/coline/special.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "heroes.coline.hurt": {
      "path": "assets/audio/sfx/heroes/coline/hurt.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "heroes.coline.death": {
      "path": "assets/audio/sfx/heroes/coline/death.wav",
      "gain": 0.65,
      "priority": "high"
    },
    "heroes.coline.guard": {
      "path": "assets/audio/sfx/heroes/coline/guard.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "heroes.coline.victory": {
      "path": "assets/audio/sfx/heroes/coline/victory.wav",
      "gain": 0.65,
      "priority": "normal"
    },
    "heroes.coline.jump": {
      "path": "assets/audio/sfx/heroes/coline/jump.wav",
      "gain": 0.44,
      "priority": "normal"
    },
    "heroes.coline.double-jump": {
      "path": "assets/audio/sfx/heroes/coline/double-jump.wav",
      "gain": 0.44,
      "priority": "normal"
    },
    "heroes.coline.land": {
      "path": "assets/audio/sfx/heroes/coline/land.wav",
      "gain": 0.3,
      "priority": "normal"
    },
    "enemies.alien.windup": {
      "path": "assets/audio/sfx/enemies/alien/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.alien.attack": {
      "path": "assets/audio/sfx/enemies/alien/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.alien.hurt": {
      "path": "assets/audio/sfx/enemies/alien/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.alien.death": {
      "path": "assets/audio/sfx/enemies/alien/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.mower.windup": {
      "path": "assets/audio/sfx/enemies/mower/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.mower.attack": {
      "path": "assets/audio/sfx/enemies/mower/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.mower.hurt": {
      "path": "assets/audio/sfx/enemies/mower/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.mower.death": {
      "path": "assets/audio/sfx/enemies/mower/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.drone.windup": {
      "path": "assets/audio/sfx/enemies/drone/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.drone.attack": {
      "path": "assets/audio/sfx/enemies/drone/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.drone.hurt": {
      "path": "assets/audio/sfx/enemies/drone/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.drone.death": {
      "path": "assets/audio/sfx/enemies/drone/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.vacuum.windup": {
      "path": "assets/audio/sfx/enemies/vacuum/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.vacuum.attack": {
      "path": "assets/audio/sfx/enemies/vacuum/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.vacuum.hurt": {
      "path": "assets/audio/sfx/enemies/vacuum/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.vacuum.death": {
      "path": "assets/audio/sfx/enemies/vacuum/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.toaster.windup": {
      "path": "assets/audio/sfx/enemies/toaster/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.toaster.attack": {
      "path": "assets/audio/sfx/enemies/toaster/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.toaster.hurt": {
      "path": "assets/audio/sfx/enemies/toaster/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.toaster.death": {
      "path": "assets/audio/sfx/enemies/toaster/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.fridge.windup": {
      "path": "assets/audio/sfx/enemies/fridge/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.fridge.attack": {
      "path": "assets/audio/sfx/enemies/fridge/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.fridge.hurt": {
      "path": "assets/audio/sfx/enemies/fridge/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.fridge.death": {
      "path": "assets/audio/sfx/enemies/fridge/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.zombie.windup": {
      "path": "assets/audio/sfx/enemies/zombie/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.zombie.attack": {
      "path": "assets/audio/sfx/enemies/zombie/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.zombie.hurt": {
      "path": "assets/audio/sfx/enemies/zombie/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.zombie.death": {
      "path": "assets/audio/sfx/enemies/zombie/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.scooter.windup": {
      "path": "assets/audio/sfx/enemies/scooter/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.scooter.attack": {
      "path": "assets/audio/sfx/enemies/scooter/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.scooter.hurt": {
      "path": "assets/audio/sfx/enemies/scooter/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.scooter.death": {
      "path": "assets/audio/sfx/enemies/scooter/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.vr.windup": {
      "path": "assets/audio/sfx/enemies/vr/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.vr.attack": {
      "path": "assets/audio/sfx/enemies/vr/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.vr.hurt": {
      "path": "assets/audio/sfx/enemies/vr/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.vr.death": {
      "path": "assets/audio/sfx/enemies/vr/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.hacker.windup": {
      "path": "assets/audio/sfx/enemies/hacker/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.hacker.attack": {
      "path": "assets/audio/sfx/enemies/hacker/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.hacker.hurt": {
      "path": "assets/audio/sfx/enemies/hacker/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.hacker.death": {
      "path": "assets/audio/sfx/enemies/hacker/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.printer.windup": {
      "path": "assets/audio/sfx/enemies/printer/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.printer.attack": {
      "path": "assets/audio/sfx/enemies/printer/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.printer.hurt": {
      "path": "assets/audio/sfx/enemies/printer/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.printer.death": {
      "path": "assets/audio/sfx/enemies/printer/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "enemies.toilet.windup": {
      "path": "assets/audio/sfx/enemies/toilet/windup.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "enemies.toilet.attack": {
      "path": "assets/audio/sfx/enemies/toilet/attack.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "enemies.toilet.hurt": {
      "path": "assets/audio/sfx/enemies/toilet/hurt.wav",
      "gain": 0.54,
      "priority": "normal"
    },
    "enemies.toilet.death": {
      "path": "assets/audio/sfx/enemies/toilet/death.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "boss.royal-paw": {
      "path": "assets/audio/sfx/boss/royal-paw.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.red-pointer-laser": {
      "path": "assets/audio/sfx/boss/red-pointer-laser.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.claw-combo": {
      "path": "assets/audio/sfx/boss/claw-combo.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.notification-rain": {
      "path": "assets/audio/sfx/boss/notification-rain.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.paw-pocalypse": {
      "path": "assets/audio/sfx/boss/paw-pocalypse.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.orbital-bowl": {
      "path": "assets/audio/sfx/boss/orbital-bowl.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.shield-hit": {
      "path": "assets/audio/sfx/boss/shield-hit.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.shield-break": {
      "path": "assets/audio/sfx/boss/shield-break.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.phase-change": {
      "path": "assets/audio/sfx/boss/phase-change.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.stunned": {
      "path": "assets/audio/sfx/boss/stunned.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.hurt": {
      "path": "assets/audio/sfx/boss/hurt.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.death": {
      "path": "assets/audio/sfx/boss/death.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.windup": {
      "path": "assets/audio/sfx/boss/windup.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.guard": {
      "path": "assets/audio/sfx/boss/guard.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "boss.intro": {
      "path": "assets/audio/sfx/boss/intro.wav",
      "gain": 0.72,
      "priority": "high"
    },
    "world.health-kit": {
      "path": "assets/audio/sfx/world/health-kit.wav",
      "gain": 0.66,
      "priority": "normal"
    },
    "world.checkpoint": {
      "path": "assets/audio/sfx/world/checkpoint.wav",
      "gain": 0.55,
      "priority": "normal"
    },
    "world.portal-charge": {
      "path": "assets/audio/sfx/world/portal-charge.wav",
      "gain": 0.55,
      "priority": "normal"
    },
    "world.portal-enter": {
      "path": "assets/audio/sfx/world/portal-enter.wav",
      "gain": 0.65,
      "priority": "normal"
    },
    "world.level-complete": {
      "path": "assets/audio/sfx/world/level-complete.wav",
      "gain": 0.6,
      "priority": "normal"
    },
    "world.hazard-warning": {
      "path": "assets/audio/sfx/world/hazard-warning.wav",
      "gain": 0.48,
      "priority": "normal"
    },
    "world.hazard-active": {
      "path": "assets/audio/sfx/world/hazard-active.wav",
      "gain": 0.48,
      "priority": "normal"
    },
    "world.platform-move": {
      "path": "assets/audio/sfx/world/platform-move.wav",
      "gain": 0.25,
      "priority": "normal"
    },
    "common.projectile-impact": {
      "path": "assets/audio/sfx/common/projectile-impact.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "common.hit-blocked": {
      "path": "assets/audio/sfx/common/hit-blocked.wav",
      "gain": 0.45,
      "priority": "normal"
    },
    "ui.select": {
      "path": "assets/audio/sfx/ui/select.wav",
      "gain": 0.42,
      "priority": "normal"
    },
    "ui.move": {
      "path": "assets/audio/sfx/ui/move.wav",
      "gain": 0.3,
      "priority": "normal"
    },
    "ui.error": {
      "path": "assets/audio/sfx/ui/error.wav",
      "gain": 0.4,
      "priority": "normal"
    },
    "ui.pause": {
      "path": "assets/audio/sfx/ui/pause.wav",
      "gain": 0.36,
      "priority": "normal"
    },
    "ui.resume": {
      "path": "assets/audio/sfx/ui/resume.wav",
      "gain": 0.36,
      "priority": "normal"
    },
    "ui.victory": {
      "path": "assets/audio/sfx/ui/victory.wav",
      "gain": 0.7,
      "priority": "normal"
    },
    "ui.defeat": {
      "path": "assets/audio/sfx/ui/defeat.wav",
      "gain": 0.64,
      "priority": "normal"
    },
    "ui.dialogue": {
      "path": "assets/audio/sfx/ui/dialogue.wav",
      "gain": 0.25,
      "priority": "normal"
    },
    "cutscene.boss.notification-rain": {
      "path": "assets/cutscenes/sfx/boss.notification-rain.ogg",
      "gain": 0.72,
      "priority": "high"
    },
    "cutscene.boss.orbital-bowl": {
      "path": "assets/cutscenes/sfx/boss.orbital-bowl.ogg",
      "gain": 0.72,
      "priority": "high"
    },
    "cutscene.boss.shield-break": {
      "path": "assets/cutscenes/sfx/boss.shield-break.ogg",
      "gain": 0.72,
      "priority": "high"
    },
    "cutscene.enemies.mower.windup": {
      "path": "assets/cutscenes/sfx/enemies.mower.windup.ogg",
      "gain": 0.42,
      "priority": "normal"
    },
    "cutscene.enemies.toaster.attack": {
      "path": "assets/cutscenes/sfx/enemies.toaster.attack.ogg",
      "gain": 0.64,
      "priority": "normal"
    },
    "cutscene.enemies.toaster.hurt": {
      "path": "assets/cutscenes/sfx/enemies.toaster.hurt.ogg",
      "gain": 0.54,
      "priority": "normal"
    },
    "cutscene.enemies.toaster.windup": {
      "path": "assets/cutscenes/sfx/enemies.toaster.windup.ogg",
      "gain": 0.42,
      "priority": "normal"
    },
    "cutscene.ui.dialogue": {
      "path": "assets/cutscenes/sfx/ui.dialogue.ogg",
      "gain": 0.25,
      "priority": "normal"
    },
    "cutscene.world.checkpoint": {
      "path": "assets/cutscenes/sfx/world.checkpoint.ogg",
      "gain": 0.55,
      "priority": "normal"
    },
    "cutscene.world.level-complete": {
      "path": "assets/cutscenes/sfx/world.level-complete.ogg",
      "gain": 0.6,
      "priority": "normal"
    },
    "cutscene.world.portal-charge": {
      "path": "assets/cutscenes/sfx/world.portal-charge.ogg",
      "gain": 0.55,
      "priority": "normal"
    }
  },
  "mix": {
    "master": 0.8,
    "music": 0.32,
    "sfx": 0.72,
    "polyphonyMax": 12,
    "sameEventCooldownMs": 65
  }
};
// GENERATED AUDIO CATALOGUE END

// Audio remains a presentation subscriber; never changes gameplay or waits in gameLoop.
// HTMLAudioElement works with local file:// URLs without fetch/decodeAudioData/CORS.
const MOKKA_AUDIO = (() => {
  const catalogue = MOKKA_AUDIO_CATALOGUE;
  const mix = { master: catalogue.mix.master, music: catalogue.mix.music, sfx: catalogue.mix.sfx };
  const maxVoices = catalogue.mix.polyphonyMax;
  const cooldown = catalogue.mix.sameEventCooldownMs;
  const active = new Set(), recent = new Map(), failed = new Set();
  const attackKeys = Object.freeze({
    'Coup de patte royal': 'royal-paw', 'Laser du pointeur rouge': 'red-pointer-laser',
    'Combo de griffes': 'claw-combo', 'Pluie de notifications': 'notification-rain',
    'Paw-pocalypse': 'paw-pocalypse', 'Gamelle orbitale': 'orbital-bowl',
  });
  const fallbackTones = Object.freeze({
    shot: [520, .06], melee: [240, .09], special: [720, .4], hurt: [100, .25], death: [260, .15],
    jump: [320, .08], 'double-jump': [520, .08], land: [160, .06], guard: [260, .1],
    windup: [180, .12], attack: [100, .2], 'health-kit': [660, .12], 'projectile-impact': [220, .08],
    'shield-hit': [240, .08], 'shield-break': [420, .18], 'phase-change': [360, .2],
    'portal-enter': [520, .16], 'level-complete': [660, .15], 'victory': [660, .18],
    'defeat': [180, .18], error: [120, .1], pause: [330, .07], resume: [440, .07],
    dialogue: [540, .07], move: [480, .04], select: [540, .06],
  });
  let music = null, scene = 'boot', epoch = 0, sequence = 0, unlocked = false, paused = false, muted = false;
  let audioContextWarning = false, contextPending = null, gestureBlocked = false;
  const now = () => typeof performance !== 'undefined' ? performance.now() : Date.now();
  const clamp = value => Math.max(0, Math.min(1, value));
  const isLive = voice => active.has(voice);
  const gainFor = (channel, gain = 1) => muted ? 0 : clamp(mix.master * mix[channel] * gain);
  function voiceGain(voice) {
    // Leave headroom for several effects without clipping a loud group into the music.
    return gainFor('sfx', voice.gain) / Math.max(1, active.size / 2);
  }
  function reapplyMix() {
    if (music?.media) music.media.volume = gainFor('music', music.spec.gain);
    if (music?.gainNode) music.gainNode.gain.value = gainFor('music', music.spec.gain);
    for (const voice of active) {
      if (voice.media) voice.media.volume = voiceGain(voice);
      if (voice.gainNode) voice.gainNode.gain.value = voiceGain(voice) * .14;
    }
  }
  function mapEvent(event) {
    if (!event || typeof event.type !== 'string') return null;
    let key = event.type;
    if (key.startsWith('cutscene.')) return Object.hasOwn(catalogue.sfx, key) ? key : null;
    const [group, action, ...rest] = key.split('.');
    if (rest.length) return null;
    if (group === 'hero' || group === 'enemy') key = `${group === 'hero' ? 'heroes' : 'enemies'}.${event.id}.${action}`;
    else if (key === 'boss.attack') {
      if (!Object.hasOwn(attackKeys, event.attack)) return null;
      key = 'boss.' + attackKeys[event.attack];
    }
    return Object.hasOwn(catalogue.sfx, key) ? key : null;
  }
  function context() {
    if (typeof audio !== 'undefined' && audio && audio.state !== 'closed') return audio;
    const Constructor = window.AudioContext || window.webkitAudioContext;
    if (!Constructor) return null;
    try { audio = new Constructor(); return audio; }
    catch (error) {
      if (!audioContextWarning) console.warn('Synthesis fallback unavailable:', error);
      audioContextWarning = true; return null;
    }
  }
  function unlockContext() {
    const ctx = context();
    if (!ctx || ctx.state === 'running' || contextPending) return;
    try {
      contextPending = Promise.resolve(ctx.resume()).then(() => {
        contextPending = null;
        if (music?.backend === 'synth' && !paused) startSynthMusic(music);
      }, () => { contextPending = null; });
    } catch { contextPending = null; }
  }
  function newMedia(path, loop = false) {
    const Ctor = typeof Audio === 'function' ? Audio : window.Audio;
    if (typeof Ctor !== 'function') return null;
    try {
      const media = new Ctor();
      media.preload = 'auto'; media.loop = loop; media.src = path;
      return media;
    } catch { return null; }
  }
  function disposeMedia(media) {
    if (!media) return;
    // Stop and clear source; a later play promise cannot revive a disposed element.
    media.onended = media.onerror = media.onplaying = null;
    try { media.pause(); media.removeAttribute('src'); media.load(); } catch { /* best effort */ }
  }
  function markFailed(path, error) {
    if (!failed.has(path)) {
      failed.add(path);
      console.warn('Local audio unavailable; using synthesis where possible:', path, error?.name || 'media error');
    }
  }
  function isBlocked(error) { return error?.name === 'NotAllowedError'; }
  function isAborted(error) { return error?.name === 'AbortError'; }

  // A single optional timer exists only when a synthesized music track is active.
  function releaseSynthTrack(track) {
    if (track.timer !== null) { clearInterval(track.timer); track.timer = null; }
    for (const node of track.nodes) {
      node.osc.onended = null;
      try { node.osc.stop(); } catch {}
      for (const part of [node.osc,node.gain]) try { part.disconnect(); } catch {}
    }
    track.nodes.clear();
    if (track.gainNode) { try { track.gainNode.disconnect(); } catch {} track.gainNode = null; }
  }
  function startSynthMusic(track) {
    if (music !== track || paused || !unlocked || track.timer !== null) return;
    const ctx = context(), notes = musicTracks[track.name === 'cutscene-intro' ? 'intro' : track.name.startsWith('cutscene-') ? 'ending' : track.name];
    if (!ctx || ctx.state !== 'running' || !notes) return;
    try {
      track.gainNode = ctx.createGain();
      track.gainNode.gain.value = gainFor('music', track.spec.gain);
      track.gainNode.connect(ctx.destination);
      const beat = 60 / notes.bpm / 2;
      track.nextNoteTime = ctx.currentTime + .025;
      function tone(note, at, duration, type, volume) {
        if (note === null) return;
        const osc = ctx.createOscillator(), gain = ctx.createGain(), node = {osc, gain};
        osc.type = type; osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
        gain.gain.setValueAtTime(.001, at); gain.gain.linearRampToValueAtTime(volume, at + .018);
        gain.gain.setTargetAtTime(.001, at + duration * .72, duration * .08);
        osc.connect(gain); gain.connect(track.gainNode); track.nodes.add(node);
        osc.onended = () => { track.nodes.delete(node); osc.disconnect(); gain.disconnect(); };
        osc.start(at); osc.stop(at + duration);
      }
      function schedule() {
        if (music !== track || paused || !track.gainNode) return;
        // Never replay a backlog after a delayed/background tab timer.
        if (track.nextNoteTime < ctx.currentTime - .15) track.nextNoteTime = ctx.currentTime + .025;
        while (track.nextNoteTime < ctx.currentTime + .12) {
          tone(notes.melody[track.step], track.nextNoteTime, beat * .92, 'triangle', .15);
          if (track.step % 2 === 0) {
            tone(notes.bass[track.bassStep], track.nextNoteTime, beat * 1.8, 'sine', .32);
            track.bassStep = (track.bassStep + 1) % notes.bass.length;
          }
          track.step = (track.step + 1) % notes.melody.length; track.nextNoteTime += beat;
        }
      }
      schedule(); track.timer = setInterval(schedule, 50);
    } catch (error) { releaseSynthTrack(track); console.warn('Synthesized music could not start:', error); }
  }
  function fallbackMusic(track, error) {
    if (music !== track) return;
    markFailed(track.spec.path, error);
    track.attempt++; track.pending = false;
    clearTimeout(track.deadline); track.deadline = null;
    disposeMedia(track.media); track.media = null; track.backend = 'synth';
    startSynthMusic(track);
  }
  function attemptMusic(track) {
    if (music !== track || paused || !unlocked || track.pending) return;
    if (track.backend === 'synth') { startSynthMusic(track); return; }
    if (!track.media) {
      if (failed.has(track.spec.path)) { track.backend = 'synth'; startSynthMusic(track); return; }
      track.media = newMedia(track.spec.path, track.spec.loop);
      if (!track.media) { fallbackMusic(track, new Error('HTMLAudio unavailable')); return; }
      track.media.volume = gainFor('music', track.spec.gain);
      track.media.onerror = () => fallbackMusic(track, track.media?.error);
      track.backend = 'media';
    }
    if (!track.media.paused && track.started) return;
    const attempt = ++track.attempt;
    track.pending = true;
    clearTimeout(track.deadline);
    track.deadline = setTimeout(() => {
      if (music === track && track.attempt === attempt && track.pending && !paused) fallbackMusic(track, new Error('Music load timeout'));
    }, 5000);
    function reject(error) {
      if (music !== track || track.attempt !== attempt) return;
      track.pending = false; clearTimeout(track.deadline); track.deadline = null;
      if (isBlocked(error)) { gestureBlocked = true; return; }
      if (!isAborted(error)) fallbackMusic(track, error);
    }
    try {
      Promise.resolve(track.media.play()).then(() => {
        if (music !== track || track.attempt !== attempt) return;
        track.pending = false; track.started = true; gestureBlocked = false;
        clearTimeout(track.deadline); track.deadline = null;
      }, reject);
    } catch (error) { reject(error); }
  }
  function stopMusic() {
    if (!music) return;
    const old = music; music = null; gestureBlocked = false;
    old.attempt++; clearTimeout(old.deadline); old.deadline = null;
    disposeMedia(old.media); releaseSynthTrack(old);
  }
  function playMusic(name) {
    if (!Object.hasOwn(catalogue.music, name)) return false;
    if (music?.name === name) { attemptMusic(music); return true; }
    stopMusic();
    music = {name, spec: catalogue.music[name], media: null, backend: 'waiting', attempt: 0,
      pending: false, started: false, deadline: null, step: 0, bassStep: 0, timer: null, nodes: new Set(), gainNode: null};
    if (unlocked && !paused) attemptMusic(music);
    return true;
  }

  // The cinematic timeline is authoritative, even without playable audio.
  // Correct substantial drift only; avoid seeking on every rendered frame.
  function syncCutsceneMusic(name, seconds) {
    if (!name.startsWith('cutscene-') || music?.name !== name || paused ||
        !Number.isFinite(seconds) || seconds < 0) return;
    const media = music.media;
    if (!media || !music.started || music.pending || media.paused || media.ended || media.seeking) return;
    if (!Number.isFinite(media.duration) || seconds >= media.duration ||
        !Number.isFinite(media.currentTime) || Math.abs(media.currentTime - seconds) <= .35) return;
    try { media.currentTime = seconds; } catch { /* unavailable seek: keep the film running */ }
  }

  // SFX have a fixed-size active set; no sound queue can build up behind autoplay or old scenes.
  function stopVoice(voice) {
    if (!active.delete(voice)) return;
    voice.attempt++;
    clearTimeout(voice.deadline); voice.deadline = null;
    disposeMedia(voice.media); voice.media = null;
    if (voice.osc) {
      voice.osc.onended = null;
      try { voice.osc.stop(); } catch {}
      for (const node of [voice.osc, voice.envelope, voice.gainNode]) try { node?.disconnect(); } catch {}
      voice.osc = null; voice.gainNode = null; voice.envelope = null;
    }
    reapplyMix();
  }
  function allocateVoice(key, event, spec) {
    if (active.size >= maxVoices) {
      const eligible = [...active].filter(v => v.priority === 'normal' || spec.priority === 'high');
      if (!eligible.length) return null;
      eligible.sort((a,b) => Number(a.priority === 'high') - Number(b.priority === 'high') || a.sequence - b.sequence);
      stopVoice(eligible[0]);
    }
    const voice = {key, type: event.type, sourceKey: event.sourceKey ?? null, sequence: sequence++, priority: spec.priority,
      gain: spec.gain, epoch, media: null, osc: null, gainNode: null, deadline: null, state: 'pending', attempt: 0};
    active.add(voice); reapplyMix(); return voice;
  }
  function canPlayVoice(voice) { return isLive(voice) && voice.epoch === epoch && (!paused || voice.type === 'ui.pause'); }
  function synthVoice(voice, frequency, duration) {
    if (!canPlayVoice(voice)) { stopVoice(voice); return; }
    const ctx = context();
    if (!ctx || ctx.state !== 'running') { stopVoice(voice); return; }
    disposeMedia(voice.media); voice.media = null; clearTimeout(voice.deadline); voice.deadline = null;
    try {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      voice.osc = osc; voice.gainNode = gain; voice.state = 'playing';
      osc.type = 'triangle'; osc.frequency.value = frequency;
      // Fixed-volume node follows global mute and mix; oscillator envelope prevents pops.
      const envelope = ctx.createGain();
      voice.envelope = envelope;
      gain.gain.value = voiceGain(voice) * .14;
      envelope.gain.setValueAtTime(1, ctx.currentTime);
      envelope.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + duration);
      osc.connect(envelope); envelope.connect(gain); gain.connect(ctx.destination);
      osc.onended = () => stopVoice(voice);
      osc.start(); osc.stop(ctx.currentTime + duration);
    } catch { stopVoice(voice); }
  }
  function toneFor(key) {
    if (key === 'heroes.coline.special') return [330,.4];
    if (key.startsWith('boss.') && Object.values(attackKeys).includes(key.slice(5))) return [100,.2];
    return fallbackTones[key.split('.').at(-1)] || [360,.09];
  }
  function failVoice(voice, spec, error) {
    if (!canPlayVoice(voice)) { stopVoice(voice); return; }
    if (isBlocked(error) || isAborted(error)) { stopVoice(voice); return; }
    markFailed(spec.path, error);
    // If playback already began, a late media error must not trigger a second sound.
    if (voice.state === 'playing') { stopVoice(voice); return; }
    voice.attempt++;
    synthVoice(voice, ...toneFor(voice.key));
  }
  function attemptVoice(voice, spec, resuming = false) {
    if (!canPlayVoice(voice)) { stopVoice(voice); return; }
    if (!voice.media) {
      if (failed.has(spec.path)) { synthVoice(voice, ...toneFor(voice.key)); return; }
      voice.media = newMedia(spec.path);
      if (!voice.media) { failVoice(voice, spec, new Error('HTMLAudio unavailable')); return; }
    }
    const attempt = ++voice.attempt;
    voice.state = 'pending'; voice.media.volume = voiceGain(voice);
    function started() {
      if (!canPlayVoice(voice) || voice.attempt !== attempt) return;
      clearTimeout(voice.deadline); voice.deadline = null; voice.state = 'playing';
    }
    function rejected(error) {
      if (!isLive(voice) || voice.attempt !== attempt) return;
      if (resuming) { stopVoice(voice); return; }
      failVoice(voice, spec, error);
    }
    voice.media.onended = () => { if (isLive(voice)) stopVoice(voice); };
    voice.media.onplaying = started;
    voice.media.onerror = () => rejected(voice.media?.error);
    // A very late first sound is worse than silence: discard rather than replay after action.
    voice.deadline = setTimeout(() => { if (isLive(voice) && voice.attempt === attempt && voice.state === 'pending') stopVoice(voice); }, resuming ? 600 : 350);
    try { Promise.resolve(voice.media.play()).then(started, rejected); } catch (error) { rejected(error); }
  }
  function playEvent(event) {
    const key = mapEvent(event);
    if (!key) return false;
    // Known but intentionally suppressed events count as consumed (no generic double beep).
    if (!unlocked || muted || (paused && event.type !== 'ui.pause')) return true;
    const stamp = now(), dedupKey = key + ':' + (event.sourceKey ?? 'global');
    if (stamp - (recent.get(dedupKey) ?? -Infinity) < cooldown) return true;
    recent.set(dedupKey, stamp);
    if (recent.size > 256) for (const [k,t] of recent) if (stamp - t > cooldown) recent.delete(k);
    // In a pathological same-tick burst the bookkeeping remains bounded as well.
    while (recent.size > 256) recent.delete(recent.keys().next().value);
    const spec = catalogue.sfx[key], voice = allocateVoice(key, event, spec);
    if (voice) attemptVoice(voice, spec);
    return true;
  }
  function legacySound(frequency = 440, duration = .12) {
    if (!unlocked || muted || paused) return;
    const voice = allocateVoice('legacy', {type:'legacy'}, {gain:.55,priority:'normal'});
    if (voice) synthVoice(voice, Math.max(20,Math.min(8000,Number(frequency)||440)), Math.max(.02,Math.min(2,Number(duration)||.12)));
  }
  function cancelEvent(type, sourceKey) {
    if (sourceKey == null) return;
    for (const voice of [...active]) if (voice.type === type && voice.sourceKey === sourceKey) stopVoice(voice);
  }
  function setScene(name, options = {}) {
    scene = String(name); epoch++; paused = false; recent.clear();
    const carry = new Set(options.carry || []);
    for (const voice of [...active]) {
      if (carry.has(voice.type) && voice.state !== 'paused') voice.epoch = epoch;
      else stopVoice(voice);
    }
    // The calling screen selects its music directly afterwards; no restart of the old track here.
  }
  function suspend() {
    if (paused) return;
    paused = true;
    if (music) {
      music.attempt++; music.pending = false; clearTimeout(music.deadline); music.deadline = null;
      try { music.media?.pause(); } catch {}
      releaseSynthTrack(music);
    }
    for (const voice of [...active]) {
      if (voice.type === 'ui.pause') continue; // let the actual pause cue finish
      if (voice.media && voice.state === 'playing') {
        voice.attempt++; voice.state = 'paused'; clearTimeout(voice.deadline); voice.deadline = null;
        try { voice.media.pause(); } catch { stopVoice(voice); }
      } else stopVoice(voice); // pending + synth cues are not replayed after a pause
    }
  }
  function resume() {
    paused = false;
    if (music) attemptMusic(music);
    for (const voice of [...active]) if (voice.state === 'paused') attemptVoice(voice, catalogue.sfx[voice.key], true);
  }
  function setVolume(channel, value) {
    if (!Object.hasOwn(mix, channel) || !Number.isFinite(value)) return false;
    mix[channel] = clamp(value); reapplyMix(); return true;
  }
  function setMuted(value) {
    muted = Boolean(value); reapplyMix();
    if (muted) for (const voice of [...active]) stopVoice(voice);
    return muted;
  }
  function onGesture(event) {
    if (event.isTrusted !== true) return;
    unlocked = true;
    unlockContext();
    if (music && !paused) attemptMusic(music);
  }
  // Capture before the existing click/keyboard handlers: no autoplay before a real user gesture.
  for (const type of ['pointerdown','pointerup','click','keydown','touchend']) window.addEventListener(type, onGesture, true);
  window.addEventListener('pagehide', () => { stopMusic(); for (const voice of [...active]) stopVoice(voice); recent.clear(); });
  function stats() {
    return {scene, epoch, unlocked, paused, muted, autoplayBlocked:gestureBlocked, mix:{...mix},
      music:music?.name || null, musicBackend:music?.backend || null,
      voices:active.size, maxVoices, active:[...active].map(v=>({key:v.key,sourceKey:v.sourceKey,state:v.state,priority:v.priority})),
      failedPaths:[...failed]};
  }
  return Object.freeze({playMusic, stopMusic, syncCutsceneMusic, playEvent, legacySound, cancelEvent, setScene,
    suspend, resume, setVolume, setMuted, stats, mapEvent, getAudioContext:context,
    clearMissingFiles:() => failed.clear()});
})();
globalThis.MOKKA_AUDIO = MOKKA_AUDIO;

// Preserve the classic-script interface used by all current gameplay and cinematic code.
function playMusic(name) { return MOKKA_AUDIO.playMusic(name); }
function stopMusic() { MOKKA_AUDIO.stopMusic(); }
function playGameEvent(event) { return MOKKA_AUDIO.playEvent(event); }
function playSound(frequency, duration) { MOKKA_AUDIO.legacySound(frequency, duration); }
function suspendAudio() { MOKKA_AUDIO.suspend(); }
function resumeAudio() { MOKKA_AUDIO.resume(); }
function getAudioContext() { return MOKKA_AUDIO.getAudioContext(); }
