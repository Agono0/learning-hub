/**
 * Link index diagnostics, as the panel reads them (spec 05 KNW-249, KNW-250).
 *
 * The rules live in core: the values table with its caption and columns
 * (`valuesTable`), the action buttons with their estimates and prune last
 * (`actionButtons`), the busy and completion announcements (`buildAnnouncement`)
 * and the 200 percent reflow (`reflow`). This module only adapts them to the
 * panel's props and to the translator, so the screen and the printed sheet
 * cannot drift apart.
 */
import {
  actionButtons,
  buildAnnouncement,
  ownDirection,
  reflow,
  valuesTable,
  type ActionButton,
  type Announcement,
  type ReflowState,
  type ValuesTable,
} from '@learning-hub/core/link-index/diagnostics-a11y'
import type { DiagnosticsAction, DiagnosticsValue } from '@learning-hub/core/link-index/diagnostics'
import '../ui/lane-catalogs/subsets/src-lib--l2-pages-collab'

/** A value as the panel receives it from the route: the core shape without the note. */
export interface PanelValue {
  key: string
  value: number | null
  unavailable: boolean
  measuredAt: number
}

export type Translate = (key: string, params?: Record<string, string | number>) => string

/** Keys that hold a timestamp, so the cell prints a date instead of a number. */
const STAMP_KEYS = new Set([
  'diagnostics.last-build',
  'diagnostics.last-prune',
  'diagnostics.lastBuildAt',
])

export function isStampKey(key: string): boolean {
  return STAMP_KEYS.has(key)
}

/** The values as a captioned table: label, number and read time in one row. */
export function diagnosticsTable(values: readonly PanelValue[]): ValuesTable {
  const withNotes: DiagnosticsValue[] = values.map((value) => ({
    ...value,
    note: value.unavailable ? { key: 'diagnostics.unavailable' } : null,
  }))
  return valuesTable(withNotes)
}

/** The actions as buttons: name carries the estimate, prune last. */
export function diagnosticsActionButtons(actions: readonly DiagnosticsAction[]): ActionButton[] {
  return actionButtons(actions)
}

/** Two columns at normal zoom, one value per row at 200 percent. */
export function diagnosticsReflow(zoom: number): ReflowState {
  return reflow(zoom)
}

/** Busy while a build or repair runs, one completion announcement with the page count. */
export function diagnosticsAnnouncement(input: {
  running: boolean
  pages: number | null
}): Announcement | null {
  return buildAnnouncement(input)
}

/** The announcement as text, or null when there is nothing to say. */
export function announcementText(announcement: Announcement | null, t: Translate): string | null {
  if (announcement === null) return null
  if (announcement.busy) return t(announcement.key)
  return t(announcement.key, { pages: announcement.params.pages })
}

/**
 * The button's accessible name: what it does and how much it will touch, so a
 * screen reader user hears the cost before pressing it.
 */
export function actionName(button: ActionButton, t: Translate): string {
  return `${t(button.labelKey)} ${t(button.descriptionKey, { count: button.estimate })}`
}

/** The reflow state as the class the table uses. */
export function reflowClass(state: ReflowState): string {
  return state.valuesPerRow === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
}

/** A value cell's text: the number, or the word for a value this build cannot measure. */
export function valueText(
  row: ValuesTable['rows'][number],
  stamp: (value: number) => string,
  t: Translate,
): string {
  if (row.unavailable || row.value === null) return t('diagnostics.unavailable')
  return isStampKey(row.labelKey) ? stamp(row.value) : String(row.value)
}

/** Page titles and error text keep their own direction inside the page. */
export function titled(text: string): { dir: 'auto'; text: string } {
  return ownDirection(text)
}
