
// Public legacy names retained: game.js reads frameCount / framesPerSecond.
const HERO_ANIMATIONS = {
  idle: 4, run: 6, jump: 4, crouch: 4, attack: 4, melee: 4,
  special: 6, hurt: 2, death: 4, victory: 4, back: 4,
  'back-attack': 4, 'back-special': 6, 'back-hurt': 2,
  'back-guard': 4, 'back-death': 4
};
const ENEMY_ANIMATIONS = { idle: 2, run: 4, attack: 4, hurt: 1, death: 3 };
const ENEMY_IDS = ['alien', 'mower', 'drone', 'vacuum', 'toaster', 'fridge', 'zombie', 'scooter', 'vr', 'hacker', 'printer', 'toilet'];
const ANIMATION_MANIFEST = {
  alex: HERO_ANIMATIONS, coline: HERO_ANIMATIONS,
  moka: { idle: 4, run: 4 },
  lord: { idle: 4, run: 4, attack: 8, hurt: 2, death: 4, special: 6 },
  miaougpt: ENEMY_ANIMATIONS,
  ...Object.fromEntries(ENEMY_IDS.map(id => [id, ENEMY_ANIMATIONS]))
};

const MOKKA_ASSETS = (() => {
  'use strict';
  const DATA = MOKKA_ASSET_DATA;
  const MAX_CONCURRENT = 6;
  const SOFT_CACHE_BYTES = 128 * 1024 * 1024;
  const LOAD_TIMEOUT_MS = 15000;
  const catalogue = new Map(DATA.files.map(file => [file.path, Object.freeze(file)]));
  const aliases = new Map(DATA.files.map(file => [file.sourcePath, file.path]));
  const cache = new Map();
  const queue = [];
  let inFlight = 0;
  let pumpingSuspended = false;
  let clock = 0;
  let generation = 0;
  let activeScope = null;
  let activePaths = new Set();
  let activePromise = null;
  const emptyImage = new Image();

  // All assets are local relative paths: classic scripts work via file://.
  function canonical(path) {
    if (typeof path !== 'string' || !/^assets\/[A-Za-z0-9_./-]+$/.test(path) ||
        path.split('/').some(part => part === '..' || part === '.')) return null;
    return aliases.get(path) || path;
  }

  function isReady(image) {
    return Boolean(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function metadata(path) {
    const key = canonical(path);
    return key ? catalogue.get(key) || null : null;
  }

  function bytes(entry) {
    return isReady(entry.image) ? entry.image.naturalWidth * entry.image.naturalHeight * 4 : 0;
  }

  function trimCache() {
    let total = [...cache.values()].reduce((sum, entry) => sum + bytes(entry), 0);
    if (total <= SOFT_CACHE_BYTES) return;
    const evictable = [...cache.values()]
      .filter(entry => entry.status === 'ready' && !activePaths.has(entry.path))
      .sort((a, b) => a.lastUse - b.lastUse);
    for (const entry of evictable) {
      if (total <= SOFT_CACHE_BYTES) break;
      total -= bytes(entry);
      evict(entry);
    }
    // Active scene stays pinned; this is a soft budget, not a memory guarantee.
  }

  function settle(entry, state, reason = '') {
    if (entry.status !== 'loading' && entry.status !== 'queued') return;
    const wasLoading = entry.status === 'loading';
    if (wasLoading) inFlight--;
    clearTimeout(entry.timer);
    entry.image.onload = null;
    entry.image.onerror = null;
    entry.status = state;
    entry.reason = reason;
    if (state === 'timeout' || state === 'cancelled') entry.image.removeAttribute('src');
    entry.resolve({ path: entry.path, status: state, reason });
    if (state === 'ready') trimCache();
    pump();
  }

  function evict(entry) {
    if (!entry || cache.get(entry.path) !== entry) return;
    cache.delete(entry.path);
    if (entry.status === 'queued') {
      const index = queue.indexOf(entry);
      if (index >= 0) queue.splice(index, 1);
    }
    if (entry.status === 'queued' || entry.status === 'loading') {
      settle(entry, 'cancelled', 'scope released');
    }
    // Drop all loader-owned references; browser memory reclamation is asynchronous.
  }

  function pump() {
    if (pumpingSuspended) return;
    while (inFlight < MAX_CONCURRENT && queue.length) {
      queue.sort((a, b) => b.priority - a.priority || a.created - b.created);
      const entry = queue.shift();
      if (entry.status !== 'queued' || cache.get(entry.path) !== entry) continue;
      entry.status = 'loading';
      inFlight++;
      entry.image.onload = () => {
        if (!isReady(entry.image)) {
          settle(entry, 'error', 'invalid image dimensions');
          return;
        }
        // A pre-optimization pack may still be installed; legacy sprite frame
        // geometry is calculated from natural dimensions, so do not reject it.
        const meta = catalogue.get(entry.path);
        if (meta && (entry.image.naturalWidth !== meta.width || entry.image.naturalHeight !== meta.height)) {
          entry.dimensionMismatch = true;
        }
        settle(entry, 'ready');
      };
      entry.image.onerror = () => settle(entry, 'error', 'missing or unreadable image');
      entry.timer = setTimeout(() => settle(entry, 'timeout', 'image load timeout'), LOAD_TIMEOUT_MS);
      entry.image.src = entry.path;
    }
  }

  function request(path, priority = 0, defer = false) {
    const key = canonical(path);
    if (!key) return null;
    let entry = cache.get(key);
    if (entry) {
      entry.lastUse = ++clock;
      entry.priority = Math.max(entry.priority, priority);
      if (!defer) pump();
      return entry;
    }
    const image = new Image();
    image.decoding = 'async';
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    entry = {
      path: key, image, promise, resolve, status: 'queued', reason: '',
      priority, created: ++clock, lastUse: clock, timer: null, dimensionMismatch: false
    };
    cache.set(key, entry);
    queue.push(entry);
    if (!defer) pump();
    return entry;
  }

  function getImage(path, priority = 10) {
    return request(path, priority)?.image || emptyImage;
  }

  function getReadyImage(path) {
    const entry = request(path, 20);
    return entry?.status === 'ready' && isReady(entry.image) ? entry.image : null;
  }

  function preloadImage(path, priority = 10) {
    return request(path, priority)?.promise ||
      Promise.resolve({ path, status: 'error', reason: 'invalid local asset path' });
  }

  function retryImage(path) {
    const key = canonical(path);
    const entry = key && cache.get(key);
    if (entry && ['error', 'timeout'].includes(entry.status)) evict(entry);
    return preloadImage(path, 30);
  }

  // Scope switching is atomic: remove all obsolete queue entries before pumping.
  function switchScope(scope, priorities) {
    if (activeScope === scope && activePromise) return activePromise;
    const old = [...cache.values()];
    activeScope = scope;
    activePaths = new Set(priorities.keys());
    const token = ++generation;
    // Register the current scope first, then cancel old requests. Remove all
    // obsolete queued jobs before cancelling in-flight jobs (settle pumps).
    let entries;
    pumpingSuspended = true;
    try {
      for (const entry of old) if (!activePaths.has(entry.path)) evict(entry);
      entries = [...priorities].map(([path, priority]) => request(path, priority, true)).filter(Boolean);
    } finally {
      pumpingSuspended = false;
    }
    pump();
    activePromise = Promise.all(entries.map(entry => entry.promise)).then(results => ({
      scope, stale: token !== generation,
      requested: results.length,
      ready: results.filter(r => r.status === 'ready').length,
      errors: results.filter(r => r.status === 'error' || r.status === 'timeout'),
      cancelled: results.filter(r => r.status === 'cancelled').length
    }));
    return activePromise;
  }

  const defaultLevels = [
    ['alex', ['alien', 'mower', 'drone']],
    ['coline', ['vacuum', 'toaster', 'fridge']],
    ['alex', ['zombie', 'scooter', 'vr']],
    ['coline', ['hacker', 'printer', 'toilet']],
    ['alex', ['lord']]
  ];

  function levelActors(index) {
    // config.js precedes assets.js. Its hero and actual spawn list are authoritative.
    const configured = typeof levels !== 'undefined' ? levels[index] : null;
    const layout = typeof levelLayouts !== 'undefined' ? levelLayouts[index] : null;
    const fallback = defaultLevels[index];
    return {
      heroes: index === 4 ? ['alex', 'coline'] : [configured?.[1] || fallback[0]],
      enemies: index === 4 ? ['lord'] : [...new Set(layout?.enemyOrder || configured?.[2] || fallback[1])]
    };
  }

  function levelPlan(index) {
    const plan = new Map();
    const add = (path, priority) => {
      const key = canonical(path);
      if (key) plan.set(key, Math.max(priority, plan.get(key) ?? -Infinity));
    };
    const actors = levelActors(index);
    const level = DATA.levels[String(index + 1)];
    for (const layer of level.layers || []) add(layer.path, 90);
    if (level.background) add(level.background, 100);
    for (const id of [...actors.heroes, ...actors.enemies]) {
      for (const [state, spec] of Object.entries(DATA.sprites[id] || {})) {
        const isHero = actors.heroes.includes(id);
        const back = state === 'back' || state.startsWith('back-');
        if (isHero && index === 4 && !back && state !== 'victory') continue;
        if (isHero && index !== 4 && back) continue;
        add(spec.path, state === 'idle' || state === 'back' ? 100 : 80);
      }
    }
    for (const id of actors.heroes) {
      if (index !== 4 && DATA.heroProjectiles[id]) add(DATA.heroProjectiles[id].path, 50);
      for (const effect of Object.values(DATA.powers[id]?.phases || {})) add(effect.path, 45);
    }
    for (const id of actors.enemies) {
      const effect = DATA.enemyEffects[id];
      if (effect) add(effect.path, 50);
    }
    if (index === 4) for (const effect of Object.values(DATA.boss.effects)) add(effect.path, 50);
    if (index === 0) add('assets/levels/1/props/craft/02-ufo-scout.webp', 60);
    if (index === 2) add('assets/levels/3/props/domotics/router-v01.webp', 60);
    for (const file of DATA.files) {
      if (file.role !== 'runtime') continue;
      const path = file.path;
      const prefix = 'assets/levels/' + (index + 1) + '/';
      if (path.startsWith(prefix) && !path.includes('/layers/')) add(path, 40);
      if (path.startsWith('assets/effects/impacts/') || path.startsWith('assets/effects/pickups/')) add(path, 40);
      if (path.startsWith('assets/ui/common/') || path.startsWith('assets/ui/hud/')) add(path, 55);
      if (index === 4 && path.startsWith('assets/ui/battle/')) add(path, 55);
    }
    return plan;
  }

  // All level API indices are zero-based, exactly like startLevel(index).
  function prepareLevel(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 5)
      return Promise.reject(new RangeError('Level index must be 0..4'));
    if (activeScope === 'level:' + index && activePromise) return activePromise;
    return switchScope('level:' + index, levelPlan(index));
  }

  function prepareMenu() {
    return switchScope('menu', new Map([
      ['assets/cover.jpg', 100],
      [DATA.ui.textures['menu/starfield'].path, 90],
      [DATA.ui.textures['common/panel'].path, 80],
      [DATA.ui.textures['battle/button-normal'].path, 80],
      [DATA.ui.textures['battle/button-selected'].path, 80],
      [DATA.ui.textures['battle/button-disabled'].path, 80]
    ]));
  }

  function prepareCinematic(kind = 'intro') {
    const key = kind === 'dedication' ? 'cinematics/dedication' : 'menu/starfield';
    return switchScope('cinematic:' + kind, new Map([[DATA.ui.textures[key].path, 90]]));
  }

  function releaseLevel() {
    // Also useful if exiting to menu: the caller chooses what gets loaded next.
    return switchScope('released', new Map());
  }

  function syncEngineLevel() {
    // Backward compatibility: old game.js doesn't call prepareLevel yet.
    // No wrapping or reassignment of gameplay functions and no second loop.
    if (typeof currentLevelIndex === 'undefined' || typeof mode === 'undefined') return;
    if (!['play', 'battle', 'defeat-animation'].includes(mode)) return;
    const index = currentLevelIndex;
    if (Number.isInteger(index) && index >= 0 && index < 5 && activeScope !== 'level:' + index) {
      void prepareLevel(index);
    }
  }

  function getLevelInfo(index) {
    return Number.isInteger(index) ? DATA.levels[String(index + 1)] || null : null;
  }

  function withImage(spec) {
    return spec?.path ? { ...spec, image: getImage(spec.path) } : null;
  }

  function getLevelLayers(index) {
    return (getLevelInfo(index)?.layers || []).map((layer, i) => ({
      ...layer, order: i, foreground: i === 4, image: getImage(layer.path, 90)
    }));
  }

  function getBattleBackground() {
    return getImage(DATA.levels['5'].background, 100);
  }

  function getPickup() {
    return getImage(DATA.pickup);
  }

  function getPowerEffect(hero, phase) {
    return withImage(DATA.powers[hero]?.phases?.[phase]);
  }

  function getHeroProjectile(id) {
    return withImage(DATA.heroProjectiles[id]);
  }

  function getEnemyEffect(id) {
    return withImage(DATA.enemyEffects[id]);
  }

  function getBossEffect(id) {
    return withImage(DATA.boss.effects[id]);
  }

  function getUITexture(id) {
    return withImage(DATA.ui.textures[id]);
  }

  // Generic horizontal frame geometry for future VFX renderer: source pixels only.
  // Does not choose attack timing, collision, position, anchor policy or target.
  function getAnimationFrame(spec, elapsedTime, loop = undefined) {
    if (!spec?.path) return null;
    const image = getReadyImage(spec.path);
    const frames = spec.frames || spec.frameCount || 1;
    const fps = spec.fps || spec.framesPerSecond || 8;
    if (!image || !Number.isInteger(frames) || frames < 1 || image.naturalWidth % frames !== 0 || !Number.isFinite(fps) || fps <= 0) return null;
    const frameWidth = image.naturalWidth / frames;
    const time = Number.isFinite(elapsedTime) ? Math.max(0, elapsedTime) : 0;
    const shouldLoop = loop ?? spec.loop ?? (spec.playback === 'loop');
    const raw = Math.floor(time * fps);
    const frameIndex = shouldLoop ? raw % frames : Math.min(raw, frames - 1);
    return {image, frameIndex, sx: frameIndex * frameWidth, sy: 0, sw: frameWidth, sh: image.naturalHeight};
  }

  function listLevelAssets(index, category) {
    if (!getLevelInfo(index)) return [];
    const prefix = 'assets/levels/' + (index + 1) + '/';
    return DATA.files.filter(file => file.path.startsWith(prefix) &&
      (!category || file.path.startsWith(prefix + category + '/')));
  }

  function stats() {
    const entries = [...cache.values()];
    const count = status => entries.filter(e => e.status === status).length;
    return {
      scope: activeScope, cached: entries.length, queued: count('queued'),
      loading: count('loading'), ready: count('ready'),
      errors: count('error') + count('timeout'),
      decodedRGBABytes: entries.reduce((sum, e) => sum + bytes(e), 0),
      softBudgetBytes: SOFT_CACHE_BYTES,
      dimensionsMismatched: entries.filter(e => e.dimensionMismatch).map(e => e.path),
      paths: entries.map(e => ({path: e.path, status: e.status}))
    };
  }

  function legacyBackground(index) {
    syncEngineLevel();
    const path = 'assets/levels/' + (index + 1) + '.png';
    if (index === 4) return getBattleBackground();
    // Do not substitute a world-width parallax layer into a viewport-width
    // legacy renderer. The original background/fallback remains authoritative.
    if (typeof mode !== 'undefined' && !['play','battle','defeat-animation'].includes(mode)) {
      return cache.get(path)?.image || emptyImage;
    }
    return getImage(path, 70);
  }

  return Object.freeze({
    version: DATA.version, metadata, getImage, getReadyImage, preloadImage, retryImage,
    prepareLevel, prepareMenu, prepareCinematic, releaseLevel, syncEngineLevel,
    getLevelInfo, getLevelLayers, getBattleBackground, getPickup, getPowerEffect,
    getHeroProjectile, getEnemyEffect, getBossEffect, getUITexture, getAnimationFrame, listLevelAssets, stats, legacyBackground,
    bossManifest: DATA.boss, uiManifest: DATA.ui
  });
})();
// Explicit global also supports debug console / future external scripts.
globalThis.MOKKA_ASSETS = MOKKA_ASSETS;

// Sprite metadata is available synchronously even before the images load.
const spriteSheets = new Map();
for (const [characterId, animations] of Object.entries(ANIMATION_MANIFEST)) {
  for (const [animationState, frameCount] of Object.entries(animations)) {
    const spec = MOKKA_ASSET_DATA.sprites[characterId]?.[animationState];
    const path = spec?.path || `assets/sprites/${characterId}/${animationState}.png`;
    spriteSheets.set(`${characterId}/${animationState}`, Object.freeze({
      path, frameCount,
      // Preserve current engine FPS including legacy moka/run (not spawned).
      framesPerSecond: animationState === 'run' ? 12 : 8,
      frameWidth: spec?.frameWidth || null,
      frameHeight: spec?.frameHeight || null,
      get image() { return MOKKA_ASSETS.getImage(path, 100); }
    }));
  }
}

function loadImage(path) {
  return MOKKA_ASSETS.getImage(path);
}

const backgrounds = Array.from({ length: 5 }, (_, i) => i);
for (let i = 0; i < backgrounds.length; i++) {
  Object.defineProperty(backgrounds, i, {
    enumerable: true, configurable: false,
    get() { return MOKKA_ASSETS.legacyBackground(i); }
  });
}

function isImageReady(image) {
  return Boolean(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
}

// Original public function and drawing geometry; only acquisition/guards refactored.
function drawSpriteFrame(context, characterId, animationState, elapsedTime, positionX, positionY, width, height, direction = 1) {
  MOKKA_ASSETS.syncEngineLevel();
  if (![positionX, positionY, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return false;
  let sheet = spriteSheets.get(`${characterId}/${animationState}`);
  let image = sheet?.image;
  if (!isImageReady(image) || image.naturalWidth % sheet.frameCount !== 0) {
    sheet = spriteSheets.get(`${characterId}/idle`);
    image = sheet?.image;
  }
  if (!isImageReady(image) || !sheet || image.naturalWidth % sheet.frameCount !== 0) return false;
  const frameWidth = image.naturalWidth / sheet.frameCount;
  const time = Number.isFinite(elapsedTime) ? Math.max(0, elapsedTime) : 0;
  const animationFrame = Math.floor(time * sheet.framesPerSecond);
  const frameIndex = String(animationState).endsWith('death')
    ? Math.min(animationFrame, sheet.frameCount - 1)
    : animationFrame % sheet.frameCount;
  context.save();
  try {
    context.imageSmoothingEnabled = false;
    context.translate(positionX + width / 2, positionY);
    context.scale(direction === -1 ? -1 : 1, 1);
    context.drawImage(image, frameIndex * frameWidth, 0, frameWidth, image.naturalHeight, -width / 2, 0, width, height);
  } finally {
    context.restore();
  }
  return true;
}
