'use client'

/**
 * Settings > About and credits (AMB-950 rule 6). Reads the shipped credits
 * file, `public/credits.json`, which `npm run check:assets` keeps in step with
 * the files that ship and with the lockfile.
 */

import Link from 'next/link'
import { AboutCredits, type CreditsData } from '@/components/settings/AboutCredits'
import { useStoredSetting } from '@/lib/settings-store'
import credits from '../../../public/credits.json'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../settings-lane-catalogs'

export default function AboutPage() {
  const locale = useStoredSetting<string>('language.locale')
  // The reader's numeral choice travels with the page, so the counts honour it (#2938).
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useAppTranslator(locale)
  return (
    <div dir={dir}>
      <div className="w-full">
        <Link href="/settings" className="text-sm text-ac-text underline">
          {t('about.back')}
        </Link>
      </div>
      <AboutCredits
        data={credits as unknown as CreditsData}
        locale={locale}
        numerals={numerals}
        t={t}
      />
    </div>
  )
}
