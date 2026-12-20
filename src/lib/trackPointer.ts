import type { PointerEvent } from 'react';

/** Tells a `.glow` card where the cursor is. */
export function trackPointer(e: PointerEvent<HTMLElement>): void {
  const box = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - box.top}px`);
}
