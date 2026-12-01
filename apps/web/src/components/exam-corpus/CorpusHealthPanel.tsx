'use client'

/**
 * The corpus health panel (spec 24/09 ARE-131 rule 2, ARE-132 rule 4).
 *
 * The author sees, before publishing, what would ship inaccessible and what
 * would only ship thin. Errors block publish; hints never do, and the two lists
 * are kept apart on screen so a hint never reads as a blocker. Presentation
 * only: the split comes from `auditExamCorpus`, the same function the server
 * runs.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import { auditExamCorpus, type ExamCorpusIssue } from '@learning-hub/core/exam-corpus'
import { Callout, Panel } from '@/ui'

export interface CorpusHealthPanelProps {
  issues: readonly ExamCorpusIssue[]
  locale?: string
}

export function CorpusHealthPanel({ issues, locale = 'en' }: CorpusHealthPanelProps) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const errors = issues.filter((issue) => issue.severity === 'error')
  const hints = issues.filter((issue) => issue.severity === 'hint')

  return (
    <Panel dir={dir} className="space-y-3">
      <h3 className="text-sm font-semibold">{t('exam.corpus.health.title')}</h3>
      {errors.length > 0 ? (
        <Callout tone="danger" title={t('exam.corpus.health.errors')}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {errors.map((issue) => (
              <li key={`${issue.code}:${issue.path}`}>{t(issue.messageKey, issue.params)}</li>
            ))}
          </ul>
        </Callout>
      ) : null}
      {hints.length > 0 ? (
        <Callout tone="warning" title={t('exam.corpus.health.hints')}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {hints.map((issue) => (
              <li key={`${issue.code}:${issue.path}`}>{t(issue.messageKey, issue.params)}</li>
            ))}
          </ul>
        </Callout>
      ) : null}
      {issues.length === 0 ? (
        <p className="text-sm text-tertiary">{t('exam.corpus.health.clean')}</p>
      ) : null}
    </Panel>
  )
}

/** The issues of a whole corpus, ready to hand to the panel. */
export function useCorpusHealth(
  questions: Parameters<typeof auditExamCorpus>[0]['questions'],
  passages?: Parameters<typeof auditExamCorpus>[0]['passages'],
): ExamCorpusIssue[] {
  return useMemo(() => auditExamCorpus({ questions, passages }), [questions, passages])
}
