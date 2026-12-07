'use client'

/**
 * The settings screens that live on their own page.
 *
 * `/settings` holds the forms inline, so a screen with its own route is only reachable if something
 * links to it. The sidebar links most of them; the eight in `SETTINGS_INDEX_CARDS` had no row, and
 * this group is their entry point, in the card shape the /diagnostics hub uses.
 *
 * Labels come from the route titles, which exist in both interface languages, so this adds no copy.
 */
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { SectionHeader } from '@/components/ui/section-header'
import { SETTINGS_INDEX_CARDS } from '@/lib/settings-subroutes'
import { routeTitleKey } from '@/lib/route-titles'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'

export function SubScreensSection() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  return (
    <GlassPanel
      as="section"
      id="settings-more-screens"
      radius={18}
      className="p-4 scroll-mt-32 space-y-4 md:scroll-mt-24"
    >
      <SectionHeader title={t('shell.more')} />
      <ul className="grid gap-3 sm:grid-cols-2" data-testid="settings-more-screens">
        {SETTINGS_INDEX_CARDS.map((href) => (
          <li key={href}>
            <Link
              className="flex h-full items-center gap-2 rounded-2xl border border-neutral-200 p-4 text-sm font-semibold text-strong hover:border-neutral-300 dark:border-(--hub-border)"
              href={href}
            >
              {t(routeTitleKey(href) ?? href)}
              <ArrowRight className="ms-auto h-4 w-4 text-tertiary rtl:-scale-x-100" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </GlassPanel>
  )
}
