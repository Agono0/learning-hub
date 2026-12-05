/**
 * Diagnostics accessibility contract (spec KNW-250).
 *
 * The values table is a captioned table where each value reads as one unit:
 * label, number and timestamp together. A build or repair is announced as busy
 * and its completion is announced once with the page count. Actions are buttons
 * that name their estimate, prune is last and asks first, and at 200 percent
 * zoom the table reflows to one value per row while the actions stay visible.
 */
import type { DiagnosticsAction, DiagnosticsValue } from './diagnostics'

/** The values table as a table with a caption, so it is not a pile of text. */
export interface ValuesTable {
  captionKey: string
  params: { count: number }
  columns: string[]
  rows: { labelKey: string; value: number | null; unavailable: boolean; measuredAt: number }[]
}

export function valuesTable(values: readonly DiagnosticsValue[]): ValuesTable {
  return {
    captionKey: 'diagnostics.table.caption',
    params: { count: values.length },
    columns: ['diagnostics.column.value', 'diagnostics.column.measured'],
    rows: values.map((value) => ({
      labelKey: value.key,
      value: value.value,
      unavailable: value.unavailable,
      measuredAt: value.measuredAt,
    })),
  }
}

export type Announcement =
  { key: string; busy: true } | { key: string; params: { pages: number }; busy: false }

/** Busy while a build or repair runs, and one completion announcement with the count. */
export function buildAnnouncement(input: {
  running: boolean
  pages: number | null
}): Announcement | null {
  if (input.running) return { key: 'diagnostics.announce.busy', busy: true }
  if (input.pages === null) return null
  return { key: 'diagnostics.announce.done', params: { pages: input.pages }, busy: false }
}

export interface ActionButton {
  action: DiagnosticsAction['action']
  /** Accessible name carries what the action does and its estimate. */
  labelKey: string
  descriptionKey: string
  estimate: number
  destructive: boolean
  needsConfirm: boolean
  /** Last in the reading order, and the only one that asks first. */
  position: 'last' | 'middle'
}

/** Actions as buttons: description and estimate in the name, prune last. */
export function actionButtons(actions: readonly DiagnosticsAction[]): ActionButton[] {
  return actions.map((action, index) => ({
    action: action.action,
    labelKey: action.descriptionKey,
    descriptionKey: action.estimateKey,
    estimate: action.estimate,
    destructive: action.destructive,
    needsConfirm: action.needsConfirm,
    position: index === actions.length - 1 ? 'last' : 'middle',
  }))
}

export interface ReflowState {
  /** At 200 percent zoom one value per row, with the actions still visible. */
  columns: 1 | 2
  actionsVisible: true
  valuesPerRow: 1 | 2
}

export function reflow(zoom: number): ReflowState {
  return zoom >= 200
    ? { columns: 1, actionsVisible: true, valuesPerRow: 1 }
    : { columns: 2, actionsVisible: true, valuesPerRow: 2 }
}

/** Page titles and error text keep their own direction inside the page. */
export function ownDirection(text: string): { dir: 'auto'; text: string } {
  return { dir: 'auto', text }
}

/** A delete in the quarantine list has an undo. */
export function quarantineDeleteUndo(): { key: string; undo: true } {
  return { key: 'diagnostics.quarantine.deleted', undo: true }
}
