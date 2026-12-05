/**
 * Pure helpers for the shared Toggle and Tabs (spec 16.77 UIK-001, UIK-002). Kept out of the
 * components so they run under plain vitest without a DOM.
 */

/**
 * Thumb offset classes for the switch track. Tailwind's `translate-x-*` is physical, so the RTL
 * variants flip it: "on" always sits at the inline end, "off" at the inline start.
 */
export function toggleThumbClass(checked: boolean): string {
  return checked ? 'translate-x-2 rtl:-translate-x-2' : '-translate-x-2 rtl:translate-x-2'
}

/** Catalog key for the visible state word shown beside a switch (state is never colour only). */
export function toggleStateKey(checked: boolean): 'ui.toggle.on' | 'ui.toggle.off' {
  return checked ? 'ui.toggle.on' : 'ui.toggle.off'
}

/** DOM id of one tab. Only meaningful when the caller gave the tablist an `idPrefix`. */
export function tabDomId(idPrefix: string, key: string): string {
  return `${idPrefix}-tab-${key}`
}

/** DOM id of the panel one tab controls; the panel sets this id and aria-labelledby the tab id. */
export function tabPanelDomId(idPrefix: string, key: string): string {
  return `${idPrefix}-panel-${key}`
}

/**
 * Attributes to spread on a panel so it pairs with its tab. aria-controls on a tab with no panel
 * in the DOM is invalid, so Tabs only emits it when `idPrefix` is given.
 */
export function tabPanelProps(
  idPrefix: string,
  key: string,
): { id: string; role: 'tabpanel'; 'aria-labelledby': string; tabIndex: 0 } {
  return {
    id: tabPanelDomId(idPrefix, key),
    role: 'tabpanel',
    'aria-labelledby': tabDomId(idPrefix, key),
    tabIndex: 0,
  }
}

/**
 * Whether a click on a modal backdrop closes it (spec 16.76 UIC-001 gap 3). An alertdialog is a
 * confirmation, so a stray click must not dismiss it unless the caller opts in.
 */
export function backdropDismisses(
  role: 'dialog' | 'alertdialog',
  dismissOnBackdrop?: boolean,
): boolean {
  return dismissOnBackdrop ?? role !== 'alertdialog'
}
