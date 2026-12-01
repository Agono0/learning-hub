'use client'

/**
 * The corpus list (spec 24/09 ARE-128 to ARE-132, ARE-186).
 *
 * The screen an author starts from: every live question of one paper with the
 * three facts that decide whether it is ready to ship, its level, where it came
 * from, and whether it reads from a passage. Retired questions stay out unless
 * asked for, because a retired question is history rather than work in progress.
 *
 * Presentation only. The provenance label comes from the same catalog key the
 * editor uses, so a question reads the same way in the list and in the form.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import { normaliseProvenance, provenanceLabelKey } from '@learning-hub/core/exam-attribution'
import type { ExamQuestion } from '@learning-hub/core/exam-corpus'
import { Button, EmptyState, Panel } from '@/ui'

export interface ExamCorpusListProps {
  questions: readonly ExamQuestion[]
  /** Passage titles by stable id, for the reading-passage column. */
  passageTitles?: Readonly<Record<string, string>>
  onEdit?: (stableId: string) => void
  onCreate?: () => void
  locale?: string
}

export function ExamCorpusList({
  questions,
  passageTitles = {},
  onEdit,
  onCreate,
  locale = 'en',
}: ExamCorpusListProps) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])

  if (questions.length === 0) {
    return (
      <div dir={dir}>
        <EmptyState
          title={t('exam.corpus.list.empty.title')}
          action={
            onCreate ? <Button onClick={onCreate}>{t('exam.corpus.list.new')}</Button> : undefined
          }
        >
          {t('exam.corpus.list.empty.body')}
        </EmptyState>
      </div>
    )
  }

  return (
    <Panel dir={dir} className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t('exam.corpus.list.title')}</h3>
        {onCreate ? (
          <Button variant="secondary" onClick={onCreate}>
            {t('exam.corpus.list.new')}
          </Button>
        ) : null}
      </div>
      <ul className="divide-y">
        {questions.map((question) => {
          const provenance = normaliseProvenance(question.provenance)
          return (
            <li key={question.stableId} className="flex items-start justify-between gap-3 py-2">
              <div className="space-y-1">
                <p className="text-sm font-medium">{question.prompt}</p>
                <p className="text-xs text-tertiary">
                  {t(`exam.corpus.level.${question.level}`)}
                  {' · '}
                  {t(provenanceLabelKey(provenance.source))}
                  {question.passageStableId
                    ? ` · ${passageTitles[question.passageStableId] ?? question.passageStableId}`
                    : ''}
                </p>
              </div>
              {onEdit ? (
                <Button variant="ghost" onClick={() => onEdit(question.stableId)}>
                  {t('exam.corpus.list.edit')}
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
