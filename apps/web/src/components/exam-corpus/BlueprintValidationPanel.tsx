'use client'

/**
 * The blueprint validation panel (spec 24/22 ARE-227).
 *
 * Same split as the corpus health panel, for the other engine: errors name the
 * section they belong to and block publish, warnings never do. Presentation
 * only: every issue comes from `validateExamBlueprint`, which is also what a
 * manually built exam runs (rule 4), so the author sees one rule set whichever
 * way the paper was built.
 */
import React, { useMemo } from 'react'
import { createTranslator } from '@learning-hub/core'
import { blueprintCanPublish, type ExamBlueprintIssue } from '@learning-hub/core/exam-blueprints'
import { Callout, Panel } from '@/ui'

export interface BlueprintValidationPanelProps {
  issues: readonly ExamBlueprintIssue[]
  locale?: string
}

export function BlueprintValidationPanel({ issues, locale = 'en' }: BlueprintValidationPanelProps) {
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const errors = issues.filter((issue) => issue.severity === 'error')
  const warnings = issues.filter((issue) => issue.severity === 'warning')
  const canPublish = blueprintCanPublish(issues)

  return (
    <Panel dir={dir} className="space-y-3">
      <h3 className="text-sm font-semibold">{t('exam.blueprint.validation.title')}</h3>
      {errors.length > 0 ? (
        <Callout tone="danger" title={t('exam.blueprint.validation.errors')}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {errors.map((issue) => (
              <li key={`${issue.code}:${issue.path}`}>
                {issue.sectionId ? <span className="font-medium">{issue.sectionId}: </span> : null}
                {t(issue.messageKey, issue.params)}
              </li>
            ))}
          </ul>
        </Callout>
      ) : null}
      {warnings.length > 0 ? (
        <Callout tone="warning" title={t('exam.blueprint.validation.warnings')}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {warnings.map((issue) => (
              <li key={`${issue.code}:${issue.path}`}>
                {issue.sectionId ? <span className="font-medium">{issue.sectionId}: </span> : null}
                {t(issue.messageKey, issue.params)}
              </li>
            ))}
          </ul>
        </Callout>
      ) : null}
      <p className="text-sm text-tertiary">
        {canPublish
          ? t('exam.blueprint.validation.canPublish')
          : t('exam.blueprint.validation.blocked')}
      </p>
    </Panel>
  )
}
