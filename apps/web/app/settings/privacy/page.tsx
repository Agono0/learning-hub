'use client'

/** Settings > Privacy (spec 11.05, PRM-057). The network inventory and its switches. */
import { PageHeader } from '@/ui'
import { PrivacyNetworkPanel } from '@/components/PrivacyNetworkPanel'
import { JournalPrivacyPanel } from '@/components/JournalPrivacyPanel'
import { NotificationPrivacyPanel } from '@/components/NotificationPrivacyPanel'
import { ProfileSwitcherPanel } from '@/components/ProfileSwitcherPanel'
import { GuestModePanel } from '@/components/GuestModePanel'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

export default function PrivacySettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <PageHeader title={t('privacy.title')} subtitle={t('privacy.subtitle')} />
      <PrivacyNetworkPanel locale={locale} />
      <JournalPrivacyPanel locale={locale} />
      <NotificationPrivacyPanel locale={locale} />
      <ProfileSwitcherPanel locale={locale} />
      <GuestModePanel locale={locale} />
    </div>
  )
}
