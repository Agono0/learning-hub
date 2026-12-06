'use client'

/**
 * The heading for the course dependencies page. It is a client component so the page itself can stay
 * static (see the page comment) while its title and intro come from the translator, as the other
 * course screens do. The intro says what the page is for, so a reader who lands on it from a link
 * knows what the ids in the address bar are.
 */
import React from 'react'
import { PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

export function DependencyHeader() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  return (
    <PageHeader
      title={t.t('cls.dependencies.title')}
      subtitle={t.t('cls.dependencies.subtitle')}
    />
  )
}
