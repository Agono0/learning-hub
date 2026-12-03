'use client'

/** Settings > Admin console (spec 15.09 with 11.18, 15.09, 15.35 and 15.4): one surface for the
 * workspace's health, residency, accepted agreement, member import and security policies. */
import { createTranslator } from '@learning-hub/core'
import { PageHeader } from '@/ui'
import { AdminConsolePanel } from '@/components/AdminConsolePanel'
import { AdminRuntimePanel } from '@/components/AdminRuntimePanel'
import { useStoredSetting } from '@/lib/settings-store'

export default function AdminConsoleSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = createTranslator(locale)
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <PageHeader title={t('admin.title')} subtitle={t('admin.intro')} />
      <AdminConsolePanel locale={locale} />
      <AdminRuntimePanel locale={locale} />
    </main>
  )
}
