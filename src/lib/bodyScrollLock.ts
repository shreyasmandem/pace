/**
 * Ref-counted scroll lock so nested modals/drawers never stomp each other's
 * cleanup and leave document/body permanently unscrollable.
 */
let lockCount = 0;
let savedHtmlOverflow = '';
let savedBodyOverflow = '';

export function acquireBodyScrollLock(): () => void {
  if (typeof document === 'undefined') return () => {};
  if (lockCount === 0) {
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.documentElement.style.overflow = savedHtmlOverflow;
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}
