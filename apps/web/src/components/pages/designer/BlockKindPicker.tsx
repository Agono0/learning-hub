'use client'

import React, { useMemo, useState } from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  RECENT_BLOCK_KINDS_KEY,
  readRecentBlockKinds,
  recordAddedBlockKind,
} from '@learning-hub/core/blocks/recent-kinds'
import { useStoredSetting } from '@/lib/settings-store'

export interface DesignerKindChoice {
  type: string
  label: string
  description: string
}

/** Records recents only after a successful insertion, not after selecting or previewing a kind. */
export function BlockKindPicker({
  choices,
  onAdd,
}: {
  choices: readonly DesignerKindChoice[]
  onAdd: (type: string) => Promise<void>
}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const allowed = choices.map((choice) => choice.type)
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return readRecentBlockKinds(localStorage.getItem(RECENT_BLOCK_KINDS_KEY), allowed)
    } catch {
      return []
    }
  })
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const add = async (type: string) => {
    if (pending) return
    setPending(true)
    setError(false)
    try {
      await onAdd(type)
      const next = recordAddedBlockKind(recent, type, allowed)
      setRecent(next)
      try {
        localStorage.setItem(RECENT_BLOCK_KINDS_KEY, JSON.stringify(next))
      } catch {
        /* Device storage may be disabled. */
      }
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  const match = (choice: DesignerKindChoice) =>
    `${choice.label} ${choice.description}`
      .toLocaleLowerCase(locale)
      .includes(query.trim().toLocaleLowerCase(locale))
  const matching = choices.filter(match)
  const recentChoices = recent
    .map((type) => choices.find((choice) => choice.type === type))
    .filter((choice): choice is DesignerKindChoice => choice !== undefined && match(choice))
  const draw = (choice: DesignerKindChoice) => (
    <button
      key={choice.type}
      type="button"
      disabled={pending}
      onClick={() => void add(choice.type)}
      className="w-full rounded-xl px-3 py-2 text-start transition-colors hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none disabled:opacity-60 dark:hover:bg-white/5"
    >
      <span className="block text-sm font-medium text-body">{choice.label}</span>
      <span className="block text-xs text-secondary">{choice.description}</span>
    </button>
  )
  return (
    <section
      className="panel space-y-3"
      aria-label={t('designer.picker.label')}
      aria-busy={pending}
    >
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('designer.picker.search')}
        aria-label={t('designer.picker.search')}
        className="w-full rounded-xl border border-neutral-200 bg-transparent px-3 py-2 text-sm text-body outline-none focus:ring-2 focus:ring-(--ac-mid) dark:border-(--hub-border)"
      />
      {recentChoices.length > 0 && (
        <div>
          <h3 className="px-3 text-xs text-secondary">{t('designer.picker.recent')}</h3>
          {recentChoices.map(draw)}
        </div>
      )}
      <div>
        <h3 className="px-3 text-xs text-secondary">{t('designer.picker.all')}</h3>
        {matching.map(draw)}
      </div>
      {matching.length === 0 && (
        <p className="px-3 text-sm text-secondary">{t('designer.picker.empty')}</p>
      )}
      {error && (
        <p role="alert" className="px-3 text-sm text-danger-text">
          {t('designer.picker.failed')}
        </p>
      )}
    </section>
  )
}
