import React from 'react'
import {
  MINIMISATION_INTRO_KEY,
  MINIMISATION_LINES,
  MINIMISATION_TITLE_KEY,
} from '@learning-hub/core/courses'
import { Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

/**
 * What a course never keeps about a learner (LMS-206). One short section on the course page, in the
 * learner's language, as sentences rather than a table: no reading time or scroll depth, no
 * clickstream, no device or location, no stored prediction, no comparison between learners, and the
 * plain list of what a teacher does see. The lines come from `@learning-hub/core/courses`, the same
 * list a test guards, so the words and the guarantee cannot drift apart.
 */
export function CourseKeepsSection({ locale = 'en' }: { locale?: string }) {
  const t = useAppTranslator(locale)
  return (
    <Panel title={t.t(MINIMISATION_TITLE_KEY)}>
      <p className="text-xs text-faint">{t.t(MINIMISATION_INTRO_KEY)}</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {MINIMISATION_LINES.map((line) => (
          <li key={line.key} className="flex gap-2">
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
            <span>{t.t(line.key)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
