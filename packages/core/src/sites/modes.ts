/**
 * The three access modes of a published site (spec 14.4 SIT-002): view, play and edit.
 *
 * The mode is decided per site, never per page, and every surface asks this module instead of
 * carrying its own copy of the rule. Play is the interesting one: a visitor may interact, and
 * nothing is written anywhere in the workspace, which the repo layer proves with a row count.
 */
import { SiteError } from './errors'

export type SiteMode = 'view' | 'play' | 'edit'
export const SITE_MODES: readonly SiteMode[] = ['view', 'play', 'edit']

export interface SiteVisitor {
  signedIn: boolean
  /** Named on the site's editor list. A link alone is never edit access (rule 6). */
  editor: boolean
}

export type VisitorAction = 'read' | 'interact' | 'filter' | 'save' | 'comment'

/**
 * What a visitor may do in this mode.
 *
 * view: read only, so a checkbox or a filter cannot change what the page shows.
 * play: interaction and filters are local, saving and commenting are refused.
 * edit: needs a signed-in editor, and the write carries that visitor's own permissions.
 */
export function visitorMay(mode: SiteMode, visitor: SiteVisitor, action: VisitorAction): boolean {
  if (action === 'read') return true
  if (mode === 'view') return false
  if (mode === 'play') return action === 'interact' || action === 'filter'
  return visitor.signedIn && visitor.editor
}

/** Play mode writes nothing, whatever the surface is. */
export function modeWritesWorkspace(mode: SiteMode): boolean {
  return mode === 'edit'
}

/** The line the page footer shows. `null` means nothing is said (edit mode says it in the header). */
export function modeBannerKey(mode: SiteMode): string | null {
  if (mode === 'view') return 'l7.sites.mode.view.banner'
  if (mode === 'play') return 'l7.sites.mode.play.banner'
  return 'l7.sites.mode.edit.banner'
}

/**
 * Play-mode filters live in the URL so a shared link reproduces the view (rule 8). Existing
 * parameters are kept, and the empty value removes the parameter rather than leaving `key=`.
 */
export function filterUrl(path: string, filters: Record<string, string>): string {
  const url = new URL(path, 'http://site.invalid')
  for (const [key, value] of Object.entries(filters)) {
    if (value === '') url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  }
  return `${url.pathname}${url.search}`
}

/**
 * Switching edit to view stops writes at once. A visitor holding an unsaved edit is told before
 * the switch (rule 5), so the settings sheet asks for confirmation when this returns true.
 */
export function switchingToViewWarns(current: SiteMode, next: SiteMode): boolean {
  return current === 'edit' && next === 'view'
}

/** Refuse an unknown mode at the boundary rather than storing it. */
export function assertSiteMode(mode: string): SiteMode {
  if ((SITE_MODES as readonly string[]).includes(mode)) return mode as SiteMode
  throw new SiteError('invalid', 'A site mode is view, play or edit')
}

/**
 * What the `site.mode.changed` event carries: the site and the two modes, nothing else. The editor
 * list is deliberately absent. It names who may write to the site, and an event is something any
 * subscriber can receive (SIT-002 rule 6).
 */
export function modeChangedEventData(
  siteId: string,
  previous: SiteMode,
  next: SiteMode,
): { siteId: string; previousMode: SiteMode; mode: SiteMode } {
  return { siteId, previousMode: previous, mode: next }
}
