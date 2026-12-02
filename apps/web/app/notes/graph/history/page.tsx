'use client'

import React from 'react'
import { createTranslator } from '@learning-hub/core'
import { GraphHistory } from '@/components/graph/GraphHistory'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * Graph history: the time slider, play control and growth statistics over the link event log.
 *
 * The component carries every string it needs in its own fallback map, so the page used to render
 * in English whatever the reader's language was, and the dates came out in the browser's own order
 * even on an Arabic page. It now hands the component the catalog translator and the locale the rest
 * of the app uses.
 */
export default function GraphHistoryPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  return <GraphHistory t={t} locale={locale} />
}
