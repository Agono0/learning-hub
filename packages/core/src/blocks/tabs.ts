/**
 * Tabs block rules (BLK-062.1, BLK-062.2, BLK-270).
 *
 * A tabs block holds `tab` children (2 to 8), each with a plain-text `label` and any blocks except
 * another tabs block. The active tab is view state: it is never stored in the document, so
 * nothing here writes it anywhere. Keyboard movement follows the ARIA tabs pattern.
 */

export const TABS_MIN = 2
export const TABS_MAX = 8
export const TAB_LABEL_MAX = 60

/** A label as stored: single line, trimmed, capped. */
export function cleanTabLabel(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, TAB_LABEL_MAX) : ''
}

/** BLK-270 rule 3: an empty label is refused, never a reason to delete the tab. */
export function labelAccepted(raw: unknown): boolean {
  return cleanTabLabel(raw) !== ''
}

/** The tab shown first: the stored default is the first tab, and a stale index falls back to it. */
export function activeIndex(count: number, requested: number | null | undefined): number {
  if (count <= 0) return 0
  return typeof requested === 'number' &&
    Number.isInteger(requested) &&
    requested >= 0 &&
    requested < count
    ? requested
    : 0
}

export type TabKey = 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'

/**
 * ARIA tabs keyboard model. `dir` is the writing direction: in right to left the arrows swap so
 * the arrow points the way the tab bar reads. Returns the index to focus and activate.
 */
export function nextTabIndex(
  count: number,
  current: number,
  key: string,
  dir: 'ltr' | 'rtl' = 'ltr',
): number {
  if (count <= 0) return 0
  const last = count - 1
  const step = dir === 'rtl' ? -1 : 1
  if (key === 'Home') return 0
  if (key === 'End') return last
  if (key === 'ArrowRight') return (current + step + count) % count
  if (key === 'ArrowLeft') return (current - step + count) % count
  return current
}

/** True when a block of this type may sit inside a tab (BLK-270 rule 1: no tabs in tabs). */
export function allowedInTab(type: string): boolean {
  return type !== 'tabs'
}

/** Stable DOM ids for the tab and its panel, so `aria-controls` and `aria-labelledby` line up. */
export function tabIds(blockId: string, index: number): { tab: string; panel: string } {
  return { tab: `${blockId}-tab-${index}`, panel: `${blockId}-panel-${index}` }
}

/** New tabs Markdown: `n` empty labeled tabs (the slash menu inserts this). */
export function newTabsMarkdown(n: number, labels: readonly string[] = []): string {
  const count = Math.min(TABS_MAX, Math.max(TABS_MIN, Math.floor(n)))
  const lines = ['<!--lh:block {"type":"tabs","props":{}}-->']
  for (let i = 0; i < count; i += 1) {
    const label = cleanTabLabel(labels[i]) || `Tab ${i + 1}`
    lines.push(`  <!--lh:block ${JSON.stringify({ type: 'tab', props: { label } })}-->`, '    ')
  }
  return lines.join('\n')
}
