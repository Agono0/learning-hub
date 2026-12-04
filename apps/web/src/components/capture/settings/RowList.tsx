'use client'

/**
 * One row of the capture settings home, as the panel and every section render it (spec 17.07,
 * CST-001 rules 1 and 2; CAP-30).
 *
 * A row shows its label from the catalog, its value, and one line of what that means. The label used
 * to be the row's own key, which is how the section came to print `destinations: 3 remembered, 1
 * pinned` on screen. A row whose permission is missing shows the line that says so instead of doing
 * nothing when it is pressed, and a warning row says what to do about it.
 */
import type { ReactNode } from 'react'
import type { Translator } from '@learning-hub/core/i18n'
import { permissionNote, type SettingRow } from '@learning-hub/core/capture/settings-home'

/** A settings row with the state the storage row needs: warning styling and where to act. */
export interface PanelRow extends SettingRow {
  state: 'ok' | 'warning' | 'unknown'
  /** Where the reader fixes what the warning is about, when there is such a place. */
  actionHref: string | null
}

export function SettingsRowList({
  rows,
  t,
  children,
}: {
  rows: PanelRow[]
  t: Translator['t']
  /** Extra controls under one row, keyed by the row's own key. */
  children?: (entry: PanelRow) => ReactNode
}) {
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((entry) => {
        const note = permissionNote(entry)
        return (
          <li
            key={entry.key}
            data-testid={`capture-row-${entry.key}`}
            data-state={entry.state}
            className={
              entry.state === 'warning' ? 'rounded border border-current p-2' : undefined
            }
          >
            <span className="text-sm font-medium">{t(entry.labelKey)}</span>
            <span className="ms-2 text-sm">{entry.value}</span>
            <p
              className={entry.state === 'warning' ? 'text-sm font-medium' : 'text-sm opacity-70'}
              role={entry.state === 'warning' ? 'alert' : undefined}
            >
              {entry.consequence}
            </p>
            {note !== null && (
              <p role="alert" className="text-sm">
                {t(note)}
              </p>
            )}
            {children?.(entry)}
          </li>
        )
      })}
    </ul>
  )
}
