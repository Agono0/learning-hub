'use client'
import { PageHeader } from '@/ui'
import { AdminConsolePanel } from '@/components/AdminConsolePanel'
import { AdminRuntimePanel } from '@/components/AdminRuntimePanel'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

export default function AdminConsoleSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <PageHeader title={t('admin.title')} subtitle={t('admin.intro')} />
      <AdminConsolePanel locale={locale} />
      <AdminRuntimePanel locale={locale} />
    </main>
  )
}
