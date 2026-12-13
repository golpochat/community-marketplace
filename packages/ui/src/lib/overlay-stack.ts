const stack: symbol[] = [];

/**
 * Escape closes only the topmost overlay so nested confirms do not
 * dismiss the parent modal at the same time.
 */
export function subscribeOverlayEscape(onEscape: () => void): () => void {
  const key = Symbol('overlay');
  stack.push(key);

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    if (stack[stack.length - 1] !== key) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    onEscape();
  };

  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('keydown', onKey);
    const index = stack.lastIndexOf(key);
    if (index >= 0) stack.splice(index, 1);
  };
}
