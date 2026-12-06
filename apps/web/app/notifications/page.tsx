'use client'

/**
 * /notifications — Notification Center.
 *
 * One screen for the user-managed delivery policy: which channels may reach
 * the OS, quiet hours, Do-Not-Disturb, the daily cap, and an honest history
 * of everything that was delivered or held. Pairs with /permissions, which
 * explains the OS-level capabilities underneath.
 */
import { BellRing } from 'lucide-react'
import { NotificationCenter } from '@/components/NotificationCenter'
import { DeepLinkReader } from '@/components/notifications/DeepLinkReader'
import { MissedRemindersCard } from '@/components/reminders/MissedRemindersCard'
import { PlatformDeliveryPanel } from '@/components/PlatformDeliveryPanel'
import { PageHeader } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import { MotionSurface } from '@/motion'
import './notifications-lane-catalogs'

export default function NotificationsPage() {
  // The stored language is passed in, so the page follows the chosen locale
  // (Arabic or English) rather than the browser default.
  const storedLocale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(storedLocale)
  // `notifications.page` is registered as an `entrance` surface ("the page body settles in once on
  // arrival", `src/motion/surface-notes.ts`), and this is the call that renders it: without it the
  // registry documented a decision nothing implemented, and `tests/motion-audit.test.ts` said so.
  return (
    <MotionSurface id="notifications.page" as="div" className="space-y-5 pb-8">
      <PageHeader
        title={t('notif.page.title')}
        subtitle={t('notif.page.subtitle')}
        icon={<BellRing className="h-5 w-5" />}
      />
      <MissedRemindersCard />
      <NotificationCenter />
      {/* Where a link that arrived from outside the app goes (DPL-001..006). */}
      <DeepLinkReader t={t} />
      {/* What the platform server sent on the user's behalf (unit C6). */}
      <PlatformDeliveryPanel />
    </MotionSurface>
  )
}
