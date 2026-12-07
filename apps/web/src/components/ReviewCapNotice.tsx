'use client'

/**
 * ReviewCapNotice: one calm line that tells the learner some due reviews were held back by a deck's daily
 * review limit (spec 10, DRL-001). It says "waiting", never "finished": the cards stay due and nothing was
 * rewritten. Renders nothing when no review was held back.
 */
import React from 'react'
import { Hourglass } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'

export function ReviewCapNotice({ remainder }: { remainder: number | undefined }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  if (!remainder || remainder <= 0) return null
  return (
    <div
      dir={dir}
      role="status"
      className="flex items-start gap-2.5 rounded-2xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-secondary backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <Hourglass className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden />
      <div>
        <p className="font-medium text-strong">{t('l6.reviewCap.title')}</p>
        <p className="text-xs">{t('l6.reviewCap.body', { n: remainder })}</p>
      </div>
    </div>
  )
}
