'use client'
import React, { useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'

/**
 * Repair a dangling relation reference (DBS-120 rule 6).
 *
 * The badge already tells the reader something broke; this is the action that fixes it. For each
 * broken id the owner either points it at a live row of the target database or drops it. The
 * write goes through the relations route, which refuses a replacement that is not a live row, so
 * a repair can never create a second dangling reference.
 */
export function DatabaseDanglingRepair({
  databaseId,
  rowId,
  propertyId,
  dangling,
  choices,
  onRepaired,
  t,
}: {
  databaseId: string
  rowId: string
  propertyId: string
  dangling: readonly string[]
  choices: readonly { id: string; title: string }[]
  onRepaired: (value: string[]) => void
  t: Translator['t']
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function repair(danglingId: string, replacement: string | null) {
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/databases/${databaseId}/relations`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ propertyId, rowId, danglingId, replacement }),
      })
      const body = (await response.json().catch(() => null)) as { value?: string[] } | null
      if (!response.ok || !body?.value) {
        setError(t('database.relation.repairFailed'))
        return
      }
      onRepaired(body.value)
      setOpen(false)
    } catch {
      setError(t('database.relation.repairFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (dangling.length === 0) return null
  if (!open)
    return (
      <button
        type="button"
        className="ms-1 rounded border border-amber-300 px-1.5 text-xs text-amber-900"
        onClick={() => setOpen(true)}
      >
        {t('database.relation.repair')}
      </button>
    )
  return (
    <div className="mt-1 rounded border border-amber-300 p-2 text-xs">
      {dangling.map((id) => (
        <div key={id} className="flex flex-wrap items-center gap-2">
          <span className="font-mono">{id}</span>
          <select
            aria-label={t('database.relation.replacement')}
            className="rounded border border-neutral-300 px-1 py-0.5"
            defaultValue=""
            disabled={busy}
            onChange={(e) => void repair(id, e.target.value || null)}
          >
            <option value="">{t('database.relation.drop')}</option>
            {choices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.title || t('database.presentation.untitled')}
              </option>
            ))}
          </select>
        </div>
      ))}
      {error && (
        <p role="alert" className="text-rose-700 dark:text-rose-300">
          {error}
        </p>
      )}
    </div>
  )
}
