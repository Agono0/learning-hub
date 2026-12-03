'use client'

/** Settings > Security (spec 15.4 ADX-005): the five workspace security policies on one screen. */
import { createTranslator } from '@learning-hub/core'
import { PageHeader } from '@/ui'
import { SecurityPolicyPanel } from '@/components/SecurityPolicyPanel'
import { useStoredSetting } from '@/lib/settings-store'

export default function SecuritySettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader title={t('security.title')} subtitle={t('security.intro')} />
      <SecurityPolicyPanel locale={locale} />
    </main>
  )
}
