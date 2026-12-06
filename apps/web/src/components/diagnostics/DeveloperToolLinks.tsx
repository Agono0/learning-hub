'use client'

/**
 * Shortcuts from Settings > Developer to the three diagnostics screens that have no sidebar row.
 *
 * The embed site list used to be here too. It is a card on the settings index now
 * (`SETTINGS_INDEX_CARDS`), so it is not repeated. Labels are the route titles, which carry both
 * interface languages, instead of the hand-written English and Arabic pairs this file used to hold.
 */
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { routeTitleKey } from '@/lib/route-titles'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

const LINKS = ['/diagnostics/flags', '/diagnostics/direction', '/diagnostics/translations'] as const

export function DeveloperToolLinks() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <ul className="space-y-2" data-testid="developer-tool-links">
      {LINKS.map((href) => (
        <li key={href}>
          <Link className="flex items-center gap-2 text-sm underline" href={href}>
            {t(routeTitleKey(href) ?? href)}
            <ArrowRight className="h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
