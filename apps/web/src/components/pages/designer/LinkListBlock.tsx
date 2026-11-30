'use client'

/**
 * A block that holds a list of links (DSG-14000..14004). Each row keeps the name and the address
 * the person typed, in the order they wrote them. A row with no name shows its address; a row whose
 * address is not a web address stays text and is never opened; a row the person left unfinished
 * shows one short line under it until they fix it. Nothing is fetched, previewed, counted or
 * checked, and no address is opened except by the person's own press.
 */
import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  LINKS_ADD_KEY,
  LINKS_ADDRESS_KEY,
  LINKS_DONE_KEY,
  LINKS_EDIT_KEY,
  LINKS_LABEL_KEY,
  LINKS_NAME_KEY,
  addLinkRow,
  linkListView,
  updateLinkRow,
  type LinkRow,
} from '@learning-hub/core/blocks/link-list'
import { cx } from '@/ui/cx'

export function LinkListBlock({
  rows,
  locale,
  locked = false,
  onChange,
}: {
  rows: readonly LinkRow[]
  /** The page's own language, which the names follow and the addresses never do. */
  locale: string
  /** A locked page still opens a link the person presses (DSG-14001.7). */
  locked?: boolean
  onChange: (rows: LinkRow[]) => void
}) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const view = linkListView(rows)
  const [editing, setEditing] = useState<number | null>(null)

  return (
    <div
      dir={dir}
      role="group"
      aria-label={t(LINKS_LABEL_KEY)}
      data-link-list
      className="space-y-1"
    >
      {view.rows.map((row, index) => (
        <div key={index} data-link-row>
          {editing === index ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                value={rows[index]?.name ?? ''}
                aria-label={t(LINKS_NAME_KEY)}
                onChange={(event) =>
                  onChange(updateLinkRow(rows, index, { name: event.target.value }))
                }
                placeholder=""
                data-link-name
                className="w-32 min-w-0 rounded-lg bg-transparent px-1 py-0.5 text-xs text-body hover:bg-neutral-900/[0.03] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/[0.04]"
              />
              <input
                value={rows[index]?.address ?? ''}
                aria-label={t(LINKS_ADDRESS_KEY)}
                dir="ltr"
                onChange={(event) =>
                  onChange(updateLinkRow(rows, index, { address: event.target.value }))
                }
                onBlur={() => onChange(updateLinkRow(rows, index, { touched: true }))}
                placeholder=""
                data-link-address
                className="min-w-0 flex-1 rounded-lg bg-transparent px-1 py-0.5 text-start text-xs text-secondary hover:bg-neutral-900/[0.03] focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/[0.04]"
              />
              <button
                type="button"
                onClick={() => setEditing(null)}
                data-link-done
                className="rounded-lg px-1.5 py-0.5 text-[11px] text-tertiary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5"
              >
                {t(LINKS_DONE_KEY)}
              </button>
            </div>
          ) : (
            <div className="group/row flex items-baseline gap-2">
              {row.href ? (
                <a
                  href={row.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-link-open
                  className="truncate text-sm text-body underline decoration-black/15 underline-offset-2 hover:decoration-black/40 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none"
                >
                  {row.label}
                </a>
              ) : (
                <span data-link-text className="truncate text-sm text-secondary">
                  {row.label}
                </span>
              )}
              {!locked && (
                <button
                  type="button"
                  onClick={() => setEditing(index)}
                  aria-label={t(LINKS_EDIT_KEY)}
                  data-link-edit
                  className="rounded-lg px-1 py-0.5 text-[11px] text-tertiary opacity-0 transition-opacity hover:bg-neutral-900/5 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none group-hover/row:opacity-100 dark:hover:bg-white/5"
                >
                  <span aria-hidden>✎</span>
                </button>
              )}
            </div>
          )}
          {row.notice && (
            <p dir={dir} data-link-notice className="mt-0.5 text-[11px] text-tertiary">
              {t(row.notice)}
            </p>
          )}
        </div>
      ))}
      {!locked && (
        <button
          type="button"
          onClick={() => onChange(addLinkRow(rows))}
          data-link-add
          className={cx(
            'rounded-lg px-1.5 py-0.5 text-[11px] text-tertiary',
            'hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:hover:bg-white/5',
          )}
        >
          {t(LINKS_ADD_KEY)}
        </button>
      )}
    </div>
  )
}
