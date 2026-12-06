'use client'

/**
 * The "who this affects" line (SET-007).
 *
 * Some settings change what someone other than the learner sees: who can reach
 * them, what shows on a shared screen. Those rows say so, in a sentence about
 * the people affected, instead of leaving the learner to guess. The sentence is
 * the registry's `audienceNote` catalog key, so the copy lives with every other
 * row string and the registry test can require it in both locales.
 *
 * A row without a note renders nothing at all: no placeholder, no empty line.
 */

import React from 'react'
import { SETTINGS_REGISTRY } from '@learning-hub/core/settings/registry'
import { type createTranslator } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './settings-lane-catalogs'

type T = ReturnType<typeof createTranslator>['t']

/** Presentational half, so the rendered sentence can be tested without a store. */
export function AudienceNoteView({ noteKey, t }: { noteKey?: string; t: T }) {
  if (!noteKey) return null
  return (
    <p data-audience-note={noteKey} className="mt-1 text-xs text-tertiary">
      {t(noteKey)}
    </p>
  )
}

export function AudienceNote({ id }: { id: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return <AudienceNoteView noteKey={SETTINGS_REGISTRY.get(id)?.audienceNote} t={t} />
}
