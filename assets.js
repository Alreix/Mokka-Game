// Each PNG is a horizontal strip of equally sized transparent animation frames.
const HERO_ANIMATIONS = {
  idle: 4,
  run: 6,
  jump: 4,
  crouch: 4,
  attack: 4,
  melee: 4,
  special: 6,
  hurt: 2,
  death: 4,
  victory: 4,
  back: 4,
  'back-attack': 4,
  'back-special': 6,
  'back-hurt': 2,
  'back-guard': 4,
  'back-death': 4,
};
const ENEMY_ANIMATIONS = { idle: 2, run: 4, attack: 4, hurt: 1, death: 3 };
const ENEMY_IDS = ['alien', 'mower', 'drone', 'vacuum', 'toaster', 'fridge', 'zombie', 'scooter', 'vr', 'hacker', 'printer', 'toilet'];
const ANIMATION_MANIFEST = {
  alex: HERO_ANIMATIONS,
  coline: HERO_ANIMATIONS,
  moka: { idle: 4, run: 4 },
  lord: { idle: 4, run: 4, attack: 8, hurt: 2, death: 4, special: 6 },
  miaougpt: ENEMY_ANIMATIONS,
  ...Object.fromEntries(ENEMY_IDS.map(enemyId => [enemyId, ENEMY_ANIMATIONS]))
};
const spriteSheets = new Map();

// Missing artwork is supported during development by the renderer's fallback shapes.
function loadImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}
for (const [characterId, animations] of Object.entries(ANIMATION_MANIFEST)) {
  for (const [animationState, frameCount] of Object.entries(animations)) {
    spriteSheets.set(`${characterId}/${animationState}`, {
      image: loadImage(`assets/sprites/${characterId}/${animationState}.png`),
      frameCount,
      framesPerSecond: animationState === 'run' ? 12 : 8
    });
  }
}
const backgrounds = Array.from({ length: 5 }, (_, levelIndex) => loadImage(`assets/levels/${levelIndex + 1}.png`));

function isImageReady(image) {
  return image?.complete && image.naturalWidth > 0;
}

// Draw a single frame, mirrored when the character faces left.
function drawSpriteFrame(context, characterId, animationState, elapsedTime, positionX, positionY, width, height, direction = 1) {
  let sheet = spriteSheets.get(`${characterId}/${animationState}`);
  if (!isImageReady(sheet?.image)) sheet = spriteSheets.get(`${characterId}/idle`);
  if (!isImageReady(sheet?.image)) return false;
  const frameWidth = sheet.image.naturalWidth / sheet.frameCount;
  const animationFrame = Math.floor(elapsedTime * sheet.framesPerSecond);
  const frameIndex = animationState.endsWith('death')
    ? Math.min(animationFrame, sheet.frameCount - 1)
    : animationFrame % sheet.frameCount;
  context.save();
  context.translate(positionX + width / 2, positionY);
  context.scale(direction, 1);
  context.drawImage(sheet.image, frameIndex * frameWidth, 0, frameWidth, sheet.image.naturalHeight, -width / 2, 0, width, height);
  context.restore();
  return true;
}
