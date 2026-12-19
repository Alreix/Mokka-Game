// Track pressed and released keyboard keys.
window.addEventListener('keydown', (event) => {
  let key = event.key.toLowerCase();
  if (['play', 'battle'].includes(mode) && [' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key))
    event.preventDefault();
  if (!heldKeys.has(key)) pressedKeys.add(key);
  heldKeys.add(key);
});
window.addEventListener('keyup', (event) => heldKeys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => heldKeys.clear());

canvas.addEventListener('mousemove', (event) => {
  if (mode !== 'battle' || !battleState) {
    canvas.style.cursor = 'default';
    return;
  }
  let bounds = canvas.getBoundingClientRect();
  let positionX = (event.clientX - bounds.left) * (VIEWPORT_WIDTH / bounds.width);
  let positionY = (event.clientY - bounds.top) * (VIEWPORT_HEIGHT / bounds.height);
  let isOverAction = battleState.actionRects.some((rect) =>
    positionX >= rect.positionX &&
    positionX <= rect.positionX + rect.width &&
    positionY >= rect.positionY &&
    positionY <= rect.positionY + rect.height
  );
  canvas.style.cursor = isOverAction && !battleState.resolving ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  if (mode !== 'battle' || !battleState || battleState.resolving) return;
  let bounds = canvas.getBoundingClientRect();
  let positionX = (event.clientX - bounds.left) * (VIEWPORT_WIDTH / bounds.width);
  let positionY = (event.clientY - bounds.top) * (VIEWPORT_HEIGHT / bounds.height);
  for (let [index, rect] of battleState.actionRects.entries()) {
    if (
      positionX >= rect.positionX &&
      positionX <= rect.positionX + rect.width &&
      positionY >= rect.positionY &&
      positionY <= rect.positionY + rect.height
    ) {
      battleState.actionIndex = index;
      performBattleAction();
      return;
    }
  }
});

