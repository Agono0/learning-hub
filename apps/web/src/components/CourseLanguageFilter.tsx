'use client'

/**
 * The catalogue language filter (spec LMS-185 rule 3). Choosing a language shows those courses and
 * states how many it hid, so a learner is never left wondering where a course went. The filter
 * hides; it never reorders, and a course in the learner's own language is not marked as better.
 */
import React from 'react'
import { COURSE_LANGUAGE_TAGS } from '@learning-hub/core/courses'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export function CourseLanguageFilter({
  value,
  onChange,
  excluded,
  locale,
}: {
  value: string
  onChange: (next: string) => void
  excluded: number
  locale?: string
}) {
  const t = useAppTranslator(locale)
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs" dir={t.dir}>
      <label className="space-y-1 text-faint">
        {t.t('l9.lang.filter')}
        <select
          data-testid="language-filter"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="[@media(pointer:coarse)]:min-h-11 w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
        >
          <option value="all">{t.t('l9.lang.filterAll')}</option>
          {COURSE_LANGUAGE_TAGS.map((tag) => (
            <option key={tag} value={tag}>
              {t.t(`l9.lang.${tag}`)}
            </option>
          ))}
        </select>
      </label>
      <p role="status" aria-live="polite" className="text-faint" data-testid="language-excluded">
        {value === 'all' ? t.t('l9.lang.filterNone') : `${t.t('l9.lang.filterHidden')} ${excluded}`}
      </p>
    </div>
  )
}
