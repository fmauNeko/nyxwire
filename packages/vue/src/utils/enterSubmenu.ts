/**
 * Keydown handler of the submenu triggers: puts focus on the first item of the submenu the key opened.
 *
 * Reka focuses the submenu itself and moves on to the first item from its focus listener. Vue drops an
 * event on a listener attached in the same millisecond once another listener of the element has seen
 * it, and Reka also listens in the capture phase, so a submenu that mounts and gets focus within one
 * millisecond keeps the focus on its container.
 */
export function enterSubmenu(event: KeyboardEvent): void {
  const trigger = event.currentTarget as HTMLElement
  requestAnimationFrame(() => {
    const focused = trigger.ownerDocument.activeElement
    if (!focused?.id || focused.id !== trigger.getAttribute('aria-controls')) return
    focused.querySelector<HTMLElement>('[data-reka-collection-item]:not([data-disabled])')?.focus()
  })
}
