'use client'

/**
 * The database structure lock (spec 19.3 DBS-090): the level an owner holds a database at.
 *
 * `structure` fixes the properties and views while rows stay editable; `full` refuses both. The
 * decision and the refusal wording are `@learning-hub/core/databases/structure-lock` and the route
 * refuses the write, so this control only names the level and shows what the server said.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Lock } from 'lucide-react'
import { apiGet, apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout } from '@/ui/Feedback'
import { Panel } from '@/ui/Panel'

type Level = 'open' | 'structure' | 'full'

const COPY = {
  en: {
    title: 'Structure lock',
    hint: 'A structure lock fixes the properties and views. A full lock refuses row edits too.',
    open: 'Open',
    structure: 'Structure locked',
    full: 'Fully locked',
    saved: 'Lock level saved.',
    error: 'The lock could not be read.',
  },
  ar: {
    title: 'قفل البنية',
    hint: 'قفل البنية يثبّت الخصائص والعروض. القفل الكامل يرفض تعديل الصفوف أيضًا.',
    open: 'مفتوحة',
    structure: 'البنية مقفلة',
    full: 'مقفلة بالكامل',
    saved: 'حُفظ مستوى القفل.',
    error: 'تعذّرت قراءة القفل.',
  },
} as const

export function DatabaseLockControl({ scope, id }: { scope: string; id: string }) {
  const locale = useStoredSetting<string>('language.locale') === 'ar' ? 'ar' : 'en'
  const copy = COPY[locale]
  const [level, setLevel] = useState<Level>('open')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!scope || !id) return
    try {
      const result = await apiGet<{ lock: { level: Level } }>(`/api/databases/${id}/lock`, {
        workspaceId: scope,
      })
      setLevel(result.lock.level)
    } catch {
      setError(copy.error)
    }
  }, [scope, id, copy.error])

  useEffect(() => {
    void load()
  }, [load])

  const save = useCallback(
    async (next: Level) => {
      setBusy(true)
      setError(null)
      setNotice(null)
      try {
        const result = await apiSend<{ lock: { level: Level } }>(
          `/api/databases/${id}/lock?workspaceId=${scope}`,
          'POST',
          { level: next },
        )
        setLevel(result.lock.level)
        setNotice(copy.saved)
      } catch {
        setError(copy.error)
        await load()
      } finally {
        setBusy(false)
      }
    },
    [scope, id, copy.saved, copy.error, load],
  )

  return (
    <Panel className="space-y-2">
      <div className="flex items-center gap-2">
        <Lock size={14} className="text-(--ac-strong) dark:text-(--ac-text)" />
        <p className="text-sm font-semibold">{copy.title}</p>
      </div>
      <p className="text-xs text-tertiary">{copy.hint}</p>
      <select
        aria-label={copy.title}
        className="w-full max-w-64 rounded-xl border border-neutral-200 bg-white/70 px-2 py-1.5 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
        value={level}
        disabled={busy}
        onChange={(event) => void save(event.target.value as Level)}
      >
        <option value="open">{copy.open}</option>
        <option value="structure">{copy.structure}</option>
        <option value="full">{copy.full}</option>
      </select>
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="danger">{error}</Callout>}
    </Panel>
  )
}
