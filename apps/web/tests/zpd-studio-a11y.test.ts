/**
 * @file apps/web/tests/zpd-studio-a11y.test.ts
 * @description Keyboard and screen-reader coverage for the Dynamic Assessment studio (spec 16.92
 * DAS-003). The studio had no `aria-` attributes at all: answer state, the selected scenario and the
 * radar were colour and shape only, and nothing was announced. These tests pin the words, the key
 * movement and the markup that now carry the same information.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  answerAnnouncement,
  HINT_TIER_COUNT,
  hintAnnouncement,
  nextOptionIndex,
  optionLetter,
  optionResultText,
  radarTableRows,
  stepAnnouncement,
} from '../src/lib/studio-a11y'
import { DynamicAssessmentStudio } from '../src/components/DynamicAssessmentStudio'

const STUDIO_SOURCE = readFileSync(
  fileURLToPath(new URL('../src/components/DynamicAssessmentStudio.tsx', import.meta.url)),
  'utf8',
)

describe('studio announcements', () => {
  it('names the step and its place in the workbench', () => {
    expect(stepAnnouncement('pre_test')).toBe('Step 1 of 3: independent pre-test')
    expect(stepAnnouncement('mediated')).toBe('Step 2 of 3: mediated learning')
    expect(stepAnnouncement('post_test')).toBe('Step 3 of 3: independent post-test')
  })

  it('counts hints within the five tier hierarchy and never runs past it', () => {
    expect(hintAnnouncement(2)).toBe('Hint 2 of 5 shown')
    expect(hintAnnouncement(0)).toBe('Hint 1 of 5 shown')
    expect(hintAnnouncement(9)).toBe(`Hint ${HINT_TIER_COUNT} of ${HINT_TIER_COUNT} shown`)
    expect(hintAnnouncement(3, 4)).toBe('Hint 3 of 4 shown')
  })

  it('says whether the answer was right and names the right one when it was not', () => {
    expect(answerAnnouncement({ correct: true, correctOptionLabel: 'B' })).toBe('Correct')
    expect(answerAnnouncement({ correct: false, correctOptionLabel: 'B' })).toBe(
      'Not correct, the answer is B',
    )
  })
})

describe('option state is text, not colour', () => {
  it('labels the right answer and the learner own wrong pick', () => {
    expect(optionResultText({ submitted: true, selected: false, correct: true })).toBe('Correct')
    expect(optionResultText({ submitted: true, selected: true, correct: false })).toBe(
      'Not correct',
    )
  })

  it('says nothing before submission, or for an option the learner did not pick', () => {
    expect(optionResultText({ submitted: false, selected: true, correct: true })).toBe('')
    expect(optionResultText({ submitted: true, selected: false, correct: false })).toBe('')
  })

  it('letters the options from A', () => {
    expect(optionLetter(0)).toBe('A')
    expect(optionLetter(3)).toBe('D')
  })
})

describe('arrow key movement inside a radio group', () => {
  it('steps forward and wraps at the end', () => {
    expect(nextOptionIndex(0, 'ArrowDown', 4)).toBe(1)
    expect(nextOptionIndex(3, 'ArrowDown', 4)).toBe(0)
    expect(nextOptionIndex(3, 'ArrowRight', 4)).toBe(0)
  })

  it('steps back and wraps at the start', () => {
    expect(nextOptionIndex(0, 'ArrowUp', 4)).toBe(3)
    expect(nextOptionIndex(0, 'ArrowLeft', 4)).toBe(3)
    expect(nextOptionIndex(2, 'ArrowUp', 4)).toBe(1)
  })

  it('jumps to the ends and ignores every other key', () => {
    expect(nextOptionIndex(2, 'Home', 4)).toBe(0)
    expect(nextOptionIndex(1, 'End', 4)).toBe(3)
    expect(nextOptionIndex(1, 'Enter', 4)).toBeNull()
    expect(nextOptionIndex(1, 'Tab', 4)).toBeNull()
    expect(nextOptionIndex(0, 'ArrowDown', 0)).toBeNull()
  })

  it('starts from the first option when nothing is chosen yet', () => {
    expect(nextOptionIndex(-1, 'ArrowDown', 3)).toBe(1)
    expect(nextOptionIndex(-1, 'ArrowUp', 3)).toBe(2)
  })
})

describe('radar numbers as a table', () => {
  const metrics = {
    actualDevelopmentalLevel: 30,
    potentialDevelopmentalLevel: 75,
    zpdBandwidth: 45,
    learningPotentialScore: 0.62,
    cognitiveModifiabilityIndex: 0.41,
  }

  it('carries the same five figures the chart draws', () => {
    const rows = radarTableRows(metrics)
    expect(rows.map((r) => r.key)).toEqual(['adl', 'pdl', 'bandwidth', 'lps', 'cmi'])
    expect(rows.map((r) => r.value)).toEqual(['30%', '75%', '45%', '0.62', '0.41'])
  })

  it('labels every row and explains it', () => {
    for (const row of radarTableRows(metrics)) {
      expect(row.label.length).toBeGreaterThan(3)
      expect(row.note.length).toBeGreaterThan(3)
    }
  })
})

describe('the studio markup carries the state', () => {
  const html = renderToString(React.createElement(DynamicAssessmentStudio))

  it('renders the answer options as a radio group tied to the question', () => {
    expect(html).toContain('role="radiogroup"')
    expect(html).toContain('aria-labelledby')
    expect(html).toContain('role="radio"')
    expect(html).toContain('aria-checked="false"')
  })

  it('marks the chosen scenario with aria-pressed', () => {
    expect(html).toMatch(/aria-pressed="true"/)
    expect(html).toMatch(/aria-pressed="false"/)
  })

  it('no longer hides the radar chart behind an unlabelled image', () => {
    expect(STUDIO_SOURCE).toContain('<svg\n                aria-hidden')
  })
})

describe('aria ratchet on the studio source', () => {
  const ariaCount = (STUDIO_SOURCE.match(/aria-/g) ?? []).length

  it('keeps more aria attributes than the zero the spec found', () => {
    expect(ariaCount).toBeGreaterThanOrEqual(10)
  })

  it('keeps the announcer wired to the three moments that change state', () => {
    expect(STUDIO_SOURCE).toContain('useAnnounce')
    expect(STUDIO_SOURCE).toContain('announce(hintAnnouncement(nextTier))')
    expect(STUDIO_SOURCE).toContain("announce(stepAnnouncement('mediated'))")
    expect(STUDIO_SOURCE).toContain("announce(stepAnnouncement('post_test'))")
    expect(STUDIO_SOURCE).toContain('answerAnnouncement({')
  })

  it('keeps the radar table and the shared helpers', () => {
    expect(STUDIO_SOURCE).toContain('radarTableRows(metrics)')
    expect(STUDIO_SOURCE).toContain('<caption')
    expect(STUDIO_SOURCE).toContain("from '@/lib/studio-a11y'")
  })
})
