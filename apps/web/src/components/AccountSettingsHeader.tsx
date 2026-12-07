'use client'

/**
 * The account screen's title (spec 11 PRM-101).
 *
 * The page is a server component and keeps its `metadata` export, which a
 * `'use client'` page cannot carry, so the title is a client leaf of its own.
 * It is a catalog key like every other settings screen's rather than the
 * literal it used to be: the Arabic page was showing the English word.
 */
import { PageHeader } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l5e-principals'

export function AccountSettingsHeader() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return <PageHeader title={t('account.title')} />
}
