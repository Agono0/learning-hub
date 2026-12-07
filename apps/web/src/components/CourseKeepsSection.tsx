import React from 'react'
import { MINIMISATION_LINES, type MinimisationLine } from '@learning-hub/core/courses'
import type { Translator } from '@learning-hub/core/i18n'
import { Panel } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
// The one lane this section paints, as the generated subset for this surface. It used to import
// `./shared-lane-catalogs`, the registry of all ninety lanes, because its keys arrived as constants
// from core and no manifest could name the lane they belong to (#5492).
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

/**
 * One line of the list, one literal `t('...')` call per promise.
 *
 * The key arrives as data from `MINIMISATION_LINES`, and a key handed to the translator as a
 * variable is invisible to the surface derivation: the committed subset carried one of the eight
 * keys this section paints, and nothing said so, so a refactor that dropped the blanket registry
 * import would have turned seven sentences into raw keys (#5492). Naming each one here is what lets
 * the manifest carry the lane and the subset hold exactly these keys. `MinimisationKey` is a union,
 * so a seventh promise cannot be added to the list without failing to typecheck here.
 */
function keepLine(t: Translator, line: MinimisationLine): string {
  switch (line.key) {
    case 'l9.keep.noTiming':
      return t.t('l9.keep.noTiming')
    case 'l9.keep.noClicks':
      return t.t('l9.keep.noClicks')
    case 'l9.keep.noDevice':
      return t.t('l9.keep.noDevice')
    case 'l9.keep.noPrediction':
      return t.t('l9.keep.noPrediction')
    case 'l9.keep.noComparison':
      return t.t('l9.keep.noComparison')
    case 'l9.keep.teacherSees':
      return t.t('l9.keep.teacherSees')
  }
}

/**
 * What a course never keeps about a learner (LMS-206). One short section on the course page, in the
 * learner's language, as sentences rather than a table: no reading time or scroll depth, no
 * clickstream, no device or location, no stored prediction, no comparison between learners, and the
 * plain list of what a teacher does see. The lines come from `@learning-hub/core/courses`, the same
 * list a test guards, so the words and the guarantee cannot drift apart.
 */
export function CourseKeepsSection({ locale }: { locale?: string }) {
  const t = useAppTranslator(locale)
  return (
    <Panel title={t.t('l9.keep.title')}>
      <p className="text-xs text-faint">{t.t('l9.keep.intro')}</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {MINIMISATION_LINES.map((line) => (
          <li key={line.key} className="flex gap-2">
            <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400" />
            <span>{keepLine(t, line)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
