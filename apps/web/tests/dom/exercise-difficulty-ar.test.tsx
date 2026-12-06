/**
 * The difficulty badge in Arabic: the scale maximum reaches the sentence.
 *
 * `ux.difficulty` used to carry a literal 5 in both locales ("الصعوبة {n} من 5"), so the
 * scale was written into the copy and a reader of either language got the number from the
 * string, not from the scale the dots are drawn on. The value now takes `{max}`, and this
 * asserts the sentence the badge renders: the same 5 the dots use, filled in, in Arabic.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as uxEn } from '@learning-hub/core/i18n/catalogs/lanes/ui-exercises'
import { ar as uxAr } from '@learning-hub/core/i18n/catalogs/lanes/ui-exercises.ar'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { formatMessage } from '@learning-hub/core/i18n/plural'
import type { Exercise } from '@learning-hub/core/practice'

const translator = createTranslator('ar', {
  en: { ...CATALOGS.en, ...uxEn },
  ar: { ...CATALOGS.ar, ...uxAr },
})

vi.mock('../../src/ui/exercises/use-exercise-t', () => ({
  useExerciseT: () => translator,
}))

import { ExercisePractice } from '../../src/ui/exercises/ExercisePractice'

afterEach(cleanup)

const exercise: Exercise = {
  type: 'mcq',
  prompt: 'What does spaced repetition space?',
  options: ['The reviews', 'The cards', 'The lessons'],
  answer: 0,
  difficulty: 3,
}

/** The badge's own label, not the article's. */
const difficultyBadge = (container: HTMLElement) =>
  [...container.querySelectorAll('[aria-label]')].find((el) =>
    (el.getAttribute('aria-label') ?? '').includes('الصعوبة'),
  ) ?? null

const difficultyLabel = (container: HTMLElement) =>
  stripIsolates(difficultyBadge(container)?.getAttribute('aria-label') ?? '')

describe('the difficulty badge in Arabic', () => {
  it('reads the scale maximum into the sentence instead of carrying it in the copy', () => {
    const { container } = render(<ExercisePractice cardId={1} exercise={exercise} />)
    const label = difficultyLabel(container)
    expect(label).toContain('الصعوبة')
    expect(label).toContain('5')
    expect(label).not.toContain('{max}')
    expect(label).not.toContain('{n}')
  })

  it('draws one dot per point on the same five-point scale', () => {
    const { container } = render(<ExercisePractice cardId={1} exercise={exercise} />)
    const dots = difficultyBadge(container)?.textContent ?? ''
    expect(dots).toBe('●●●○○')
  })

  it('takes the maximum from the parameter, so a different scale reads differently', () => {
    // The badge above can only prove the sentence it renders. This proves where the 5 comes
    // from: the same template with a different maximum says the different maximum.
    expect(formatMessage(uxAr['ux.difficulty']!, { n: 3, max: 7 }, 'ar')).toContain('7')
    expect(formatMessage(uxEn['ux.difficulty']!, { n: 3, max: 7 }, 'en')).toBe('Difficulty 3 of 7')
  })
})
