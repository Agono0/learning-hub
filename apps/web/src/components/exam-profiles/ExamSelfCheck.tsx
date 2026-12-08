'use client'

/**
 * The pre-start self-check (ARE-126 rule 3).
 *
 * Five things a learner can check on the device they are about to sit the exam
 * on: a screen reader, the keyboard, zoom, text to speech and reduced motion.
 * Each one is marked working or needing a fix, a failure shows the fix for that
 * check and nothing invented, and the answers stay on the device — they describe
 * this browser, not the learner, so there is nothing to send anywhere.
 *
 * The list and the run come from `exam-sim/accessibility`; the words come from
 * the catalog, so the panel is Arabic on an Arabic screen.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  EXAM_SELF_CHECK_ITEMS,
  runExamSelfCheck,
  type ExamSelfCheckId,
} from '@learning-hub/core/exam-sim/accessibility'
import { readSelfCheck, writeSelfCheck } from '@/lib/exam-a11y-prefs'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-profiles-lane-catalogs'

export function ExamSelfCheck() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [results, setResults] = useState<Record<string, boolean>>({})

  useEffect(() => setResults(readSelfCheck()), [])

  const run = useMemo(
    () => runExamSelfCheck(results as Partial<Record<ExamSelfCheckId, boolean>>),
    [results],
  )

  const record = (id: ExamSelfCheckId, pass: boolean) => {
    const next = { ...results, [id]: pass }
    setResults(next)
    writeSelfCheck(next)
  }

  return (
    <section
      className="space-y-2 border-t border-neutral-100 pt-3 dark:border-(--hub-border)"
      data-testid="exam-self-check"
    >
      <h3 className="text-sm font-semibold">{t('exam.a11y.selfcheck.title')}</h3>
      <p className="text-xs text-tertiary">{t('exam.sitting.selfCheckHint')}</p>
      <ul className="space-y-2">
        {EXAM_SELF_CHECK_ITEMS.map((item) => {
          const pass = results[item.id]
          return (
            <li key={item.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">{t(item.labelKey)}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={pass === true}
                    onClick={() => record(item.id, true)}
                    className={`rounded-md border px-2 py-1 text-xs font-medium ${
                      pass === true
                        ? 'border-status-success-strong text-status-success-text'
                        : 'border-neutral-300 text-secondary dark:border-(--hub-border)'
                    }`}
                  >
                    {t('exam.a11y.selfcheck.pass')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={pass === false}
                    onClick={() => record(item.id, false)}
                    className={`rounded-md border px-2 py-1 text-xs font-medium ${
                      pass === false
                        ? 'border-danger-strong text-danger-text'
                        : 'border-neutral-300 text-secondary dark:border-(--hub-border)'
                    }`}
                  >
                    {t('exam.a11y.selfcheck.fail')}
                  </button>
                </div>
              </div>
              {pass === false && <p className="text-xs text-danger-text">{t(item.fixKey)}</p>}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-tertiary">
        {t('exam.sitting.selfCheckSummary', {
          passed: run.items.filter((item) => item.pass === true).length,
          failed: run.items.filter((item) => item.pass === false).length,
          unknown: run.items.filter((item) => item.pass === null).length,
        })}
      </p>
    </section>
  )
}
