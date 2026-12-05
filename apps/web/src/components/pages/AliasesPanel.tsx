'use client'

/**
 * The other names a page answers to (KNW-282). Presentational: the screen owns the requests, so the
 * same panel can sit in the page workspace later without moving any logic.
 *
 * A refusal is shown next to the field, not as a toast: the person is mid-sentence and the sentence
 * is "another page already answers to that name", which needs to stay on screen.
 */
import React, { useState } from 'react'
import { ALIAS_STRINGS, aliasFill, type AliasLocale } from './aliases-strings'

export interface AliasRow {
  alias: string
  normalized: string
}

export interface AliasesPanelProps {
  locale: AliasLocale
  aliases: readonly AliasRow[]
  limit: number
  busy?: boolean
  /** True when a PageHeader above already prints the title and subtitle (the standalone route). */
  hideHeader?: boolean
  notice?: string | null
  problem?: string | null
  onAdd: (alias: string) => void
  onRemove: (alias: string) => void
}

export function AliasesPanel(props: AliasesPanelProps) {
  const s = ALIAS_STRINGS[props.locale]
  const dir = props.locale === 'ar' ? 'rtl' : 'ltr'
  const [draft, setDraft] = useState('')
  const full = props.aliases.length >= props.limit
  return (
    <section
      dir={dir}
      aria-labelledby={props.hideHeader ? undefined : 'aliases-title'}
      aria-label={props.hideHeader ? s.title : undefined}
      className="space-y-4"
    >
      {props.hideHeader ? null : (
        <header className="space-y-1">
          <h2 id="aliases-title" className="text-lg font-semibold">
            {s.title}
          </h2>
          <p className="text-sm text-secondary break-words">{s.subtitle}</p>
        </header>
      )}
      {props.notice ? (
        <p role="status" className="rounded-md border p-3 text-sm break-words">
          {props.notice}
        </p>
      ) : null}
      {props.problem ? (
        <p
          role="alert"
          className="rounded-md border border-danger-strong/40 p-3 text-sm break-words"
        >
          {props.problem}
        </p>
      ) : null}
      {props.aliases.length === 0 ? (
        <p className="text-sm text-secondary break-words">{s.empty}</p>
      ) : (
        <ul className="space-y-2" data-testid="alias-row-list">
          {props.aliases.map((row) => (
            <li
              key={row.alias}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2"
              data-testid="alias-row"
            >
              <span className="min-w-0 break-words text-sm">{row.alias}</span>
              <button
                type="button"
                className="min-h-9 rounded-md border px-3 text-sm"
                disabled={props.busy}
                onClick={() => props.onRemove(row.alias)}
              >
                {s.remove}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const next = draft.trim()
          if (next === '' || props.busy) return
          props.onAdd(next)
          setDraft('')
        }}
      >
        <label className="min-w-0 grow space-y-1">
          <span className="block text-sm">
            {aliasFill(s.count, { n: props.aliases.length, max: props.limit })}
          </span>
          <input
            type="text"
            value={draft}
            dir={dir}
            maxLength={120}
            placeholder={s.placeholder}
            aria-label={s.placeholder}
            disabled={props.busy || full}
            onChange={(event) => setDraft(event.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          className="min-h-10 rounded-md border px-4 text-sm"
          disabled={props.busy || full || draft.trim() === ''}
        >
          {props.busy ? s.working : s.add}
        </button>
      </form>
      <p className="text-xs text-secondary break-words">{s.hint}</p>
      <p className="text-xs text-secondary break-words">{aliasFill(s.limit, { n: props.limit })}</p>
    </section>
  )
}
