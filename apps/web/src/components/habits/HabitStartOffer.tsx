'use client'

/**
 * One line offered after a habit check in (spec 08 file 33, AMB-401).
 * It only links to the focus page, which still waits for the user to press
 * Start. It can be dismissed and then stays dismissed for that check in.
 * It is not rendered in any shared or public view of habits.
 */
import Link from 'next/link'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { habitStartQuery } from '@learning-hub/core/habits/scene-link'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../shared-lane-catalogs'

export function HabitStartOffer({
  habitId,
  habitName,
  minutes,
  locale,
  onDismiss,
}: {
  habitId: number
  habitName: string
  minutes: number
  locale: string
  onDismiss(): void
}) {
  const { t } = useAppTranslator(locale)
  const href = `/focus?${habitStartQuery(habitId, minutes)}&name=${encodeURIComponent(habitName.slice(0, 200))}`
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm" dir="auto">
      <span>{t('habits.offer.line', { minutes })}</span>
      <Link href={href} className="text-ac-text underline-offset-2 hover:underline">
        {t('habits.offer.open')}
      </Link>
      <button type="button" className="btn" onClick={onDismiss}>
        {t('habits.offer.dismiss')}
      </button>
    </div>
  )
}
