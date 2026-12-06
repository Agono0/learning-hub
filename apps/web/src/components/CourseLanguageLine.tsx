'use client'

/**
 * The language line (spec LMS-184 to LMS-186). The course page states the language the lessons are
 * written in, reads a course with no language as "not stated" rather than English, and says that
 * the app does not translate lesson text. The line names the language; it never uses a flag.
 */
import React from 'react'
import { languageState } from '@learning-hub/core/courses'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export function CourseLanguageLine({
  language,
  appLanguage = 'en',
  locale,
  showStance = true,
  testId = 'course-language',
}: {
  language: string | null | undefined
  appLanguage?: string
  locale?: string
  showStance?: boolean
  /** A distinct id where the line appears more than once on a page (the enrol panel). */
  testId?: string
}) {
  const t = useAppTranslator(locale)
  const state = languageState(language)
  const other = state.stated && state.tag !== languageState(appLanguage).tag
  return (
    <div className="space-y-1 text-xs text-tertiary" dir={t.dir}>
      <p data-testid={testId}>
        {state.stated ? (
          <>
            {t.t('l9.lang.line')}: <span className="text-current">{t.t(state.key)}</span>
          </>
        ) : (
          <span className="text-current">{t.t('l9.lang.notStated')}</span>
        )}
      </p>
      {other ? <p data-testid={`${testId}-other`}>{t.t('l9.lang.otherLine')}</p> : null}
      {showStance ? <p data-testid={`${testId}-stance`}>{t.t('l9.lang.noTranslate')}</p> : null}
    </div>
  )
}
