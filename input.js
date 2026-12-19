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

