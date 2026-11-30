'use client'

/**
 * The language line (spec LMS-184 to LMS-186). The course page states the language the lessons are
 * written in, reads a course with no language as "not stated" rather than English, and says that
 * the app does not translate lesson text. The line names the language; it never uses a flag.
 */
import React from 'react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { languageState } from '@learning-hub/core/courses'

export function CourseLanguageLine({
  language,
  appLanguage = 'en',
  locale = 'en',
  showStance = true,
}: {
  language: string | null | undefined
  appLanguage?: string
  locale?: string
  showStance?: boolean
}) {
  const t = createTranslator(locale)
  const state = languageState(language)
  const other = state.stated && state.tag !== languageState(appLanguage).tag
  return (
    <div className="space-y-1 text-xs text-tertiary" dir={t.dir}>
      <p data-testid="course-language">
        {state.stated ? (
          <>
            {t.t('l9.lang.line')}: <span className="text-current">{t.t(state.key)}</span>
          </>
        ) : (
          <span className="text-current">{t.t('l9.lang.notStated')}</span>
        )}
      </p>
      {other ? <p data-testid="course-language-other">{t.t('l9.lang.otherLine')}</p> : null}
      {showStance ? <p data-testid="course-language-stance">{t.t('l9.lang.noTranslate')}</p> : null}
    </div>
  )
}
