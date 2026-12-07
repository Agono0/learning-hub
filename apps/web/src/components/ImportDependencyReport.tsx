'use client'

/**
 * What an imported course needs and this app does not have (spec LMS-213).
 *
 * A document can name prerequisite courses and a question bank. Whatever is missing is listed by
 * kind and name, the course is stated to be a draft, and publishing is refused with the missing
 * prerequisite named. A missing bank never blocks publishing: the document's exercises are copied
 * instead. The import never creates a placeholder course, and the report says so plainly.
 */
import React from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Panel } from '@/ui'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ImportDependenciesView {
  unresolved: { kind: 'course' | 'bank'; name: string; message: string }[]
  draft: boolean
  publishRefusal: string | null
}

export function ImportDependencyReport({
  deps,
  t,
}: {
  deps: ImportDependenciesView
  t: Translator
}) {
  return (
    <Panel dir={t.dir} title={t.t('l9.deps.import.title')} data-testid="import-dependencies">
      {deps.unresolved.length === 0 ? (
        <p className="text-sm text-faint" data-testid="import-dependencies-clear">
          {t.t('l9.deps.import.clear')}
        </p>
      ) : (
        <ul className="space-y-2" data-testid="import-dependencies-list">
          {deps.unresolved.map((u) => (
            <li
              key={`${u.kind}:${u.name}`}
              data-testid="import-dependency"
              className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm"
            >
              {u.message}
            </li>
          ))}
        </ul>
      )}
      {deps.draft ? (
        <p className="mt-2 text-sm" data-testid="import-dependencies-draft">
          {t.t('l9.deps.import.draft')}
        </p>
      ) : null}
      {deps.publishRefusal ? (
        <p className="mt-1 text-sm" data-testid="import-dependencies-refusal">
          {deps.publishRefusal}
        </p>
      ) : null}
      <p className="mt-2 text-xs text-faint">{t.t('l9.deps.import.noPlaceholder')}</p>
    </Panel>
  )
}
