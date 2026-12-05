'use client'
import { PageHeader } from '@/ui'
import { SecurityPolicyPanel } from '@/components/SecurityPolicyPanel'
import { AppLockPanel } from '@/components/AppLockPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

export default function SecuritySettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div className="flex w-full flex-col gap-6">
      {/* The panel renders `security.intro` itself, because it is also embedded in the admin console
          where there is no page subtitle. Passing it here as well printed it twice. */}
      <PageHeader title={t('security.title')} />
      <AppLockPanel locale={locale} />
      <SecurityPolicyPanel locale={locale} />
    </div>
  )
}
