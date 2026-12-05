'use client'

/**
 * The list of pre-restore safety copies, with the confirmed "put this copy back" step.
 * Presentational: the page owns the requests. Mirrors under Arabic (dir on the root).
 */
import React, { useState } from 'react'
import {
  ageLabelParts,
  undoConfirmed,
  type SafetySnapshot,
} from '@learning-hub/core/backup-safety/index'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { useStoredSetting } from '@/lib/settings-store'
import { SAFETY_STRINGS, fill, type SafetyLocale } from './safety-strings'

export interface SafetyCopiesPanelProps {
  locale: SafetyLocale
  snapshots: readonly SafetySnapshot[]
  now: Date
  busy?: boolean
  doneMessage?: string | null
  /** Open this id's confirm box on first render (render proof and tests). */
  initialOpenId?: string | null
  onRestore: (id: string, confirm: string) => void
}

export function SafetyCopiesPanel(props: SafetyCopiesPanelProps) {
  const numerals = useStoredSetting<string>('language.numerals')
  const number = (value: number) => formatNumber(value, props.locale, undefined, numerals)
  const s = SAFETY_STRINGS[props.locale]
  const dir = props.locale === 'ar' ? 'rtl' : 'ltr'
  const [openId, setOpenId] = useState<string | null>(props.initialOpenId ?? null)
  const [typed, setTyped] = useState('')
  return (
    <section dir={dir} aria-labelledby="safety-title" className="space-y-4">
      <header className="space-y-1">
        <h1 id="safety-title" className="text-xl font-semibold">
          {s.title}
        </h1>
        <p className="text-sm text-secondary break-words">{s.subtitle}</p>
      </header>
      {props.doneMessage ? (
        <p role="status" className="rounded-md border p-3 text-sm break-words">
          {props.doneMessage}
        </p>
      ) : null}
      {props.snapshots.length === 0 ? (
        <p className="text-sm text-secondary break-words">{s.empty}</p>
      ) : (
        <ul className="space-y-3">
          {props.snapshots.map((snap) => {
            const age = ageLabelParts(snap.takenAt, props.now)
            const open = openId === snap.id
            return (
              <li
                key={snap.id}
                className="rounded-md border p-3 space-y-2"
                data-testid="safety-copy"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words">
                      {snap.reason === 'replace' ? s.reasonReplace : s.reasonUndo}
                    </p>
                    <p className="text-xs text-secondary">
                      {fill(s[age.unit]!, age.n, number)} ·{' '}
                      {fill(s.size, Math.max(1, Math.round(snap.bytes / 1024)), number)}
                    </p>
                  </div>
                  {!open ? (
                    <button
                      type="button"
                      className="rounded-md border px-3 py-1.5 text-sm"
                      disabled={props.busy}
                      onClick={() => {
                        setOpenId(snap.id)
                        setTyped('')
                      }}
                    >
                      {s.putBack}
                    </button>
                  ) : null}
                </div>
                {open ? (
                  <form
                    className="space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (undoConfirmed(typed) && !props.busy)
                        props.onRestore(snap.id, typed.trim())
                    }}
                  >
                    <label className="block text-sm break-words" htmlFor={`confirm-${snap.id}`}>
                      {s.confirmLabel}
                    </label>
                    <input
                      id={`confirm-${snap.id}`}
                      dir="ltr"
                      autoComplete="off"
                      className="w-full max-w-xs rounded-md border px-2 py-1 text-sm"
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        className="rounded-md border px-3 py-1.5 text-sm"
                        disabled={!undoConfirmed(typed) || props.busy}
                      >
                        {props.busy ? s.working : s.confirmGo}
                      </button>
                      <button
                        type="button"
                        className="rounded-md border px-3 py-1.5 text-sm"
                        disabled={props.busy}
                        onClick={() => setOpenId(null)}
                      >
                        {s.cancel}
                      </button>
                    </div>
                  </form>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-xs text-secondary">{s.keep}</p>
    </section>
  )
}
