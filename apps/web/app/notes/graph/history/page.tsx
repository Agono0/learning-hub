'use client'

import React from 'react'
import { createTranslator } from '@learning-hub/core'
import { GraphHistory } from '@/components/graph/GraphHistory'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * Graph history: the time slider, play control and growth statistics over the link event log.
 *
 * The component carries every string it needs in its own fallback map, so the page used to render
 * in English whatever the reader's language was. It now hands the component the catalog translator
 * the rest of the app uses, which is also what puts the Arabic empty state on screen.
 */
export default function GraphHistoryPage() {
  const { t } = createTranslator(useStoredSetting<string>('language.locale'))
  return <GraphHistory t={t} />
}
