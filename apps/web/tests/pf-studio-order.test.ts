/**
 * @file apps/web/tests/pf-studio-order.test.ts
 * @description The productive failure studio's phase order and honesty rules (spec 16.93 PFS-003).
 *
 * The studio used to open the canonical consolidation tab in any order, start the three
 * consolidation sliders at 85, 80 and 85 (a rating the learner never gave) and assume an impasse
 * had happened. These tests pin the guard, the unset ratings, the "no impasse" wording, the
 * summary note and the markup that carries them.
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  allRatingsSet,
  consolidationGainText,
  consolidationLocked,
  impasseSummary,
  LOW_SCORE_NEXT_STEP,
  nextStepForScore,
  NO_IMPASSE_TEXT,
  NOT_ANSWERED_TEXT,
  PF_SUMMARY_NOTE,
  pfiText,
  RATINGS_PENDING_TEXT,
  SKIPPED_PFI_TEXT,
} from '../src/lib/pf-studio'
import { ProductiveFailureStudio } from '../src/components/ProductiveFailureStudio'

const STUDIO_SOURCE = readFileSync(
  fileURLToPath(new URL('../src/components/ProductiveFailureStudio.tsx', import.meta.url)),
  'utf8',
)

describe('the canonical solution waits for the learner', () => {
  it('is locked with no representation of their own and no skip', () => {
    expect(consolidationLocked({ ownRepresentations: 0, skippedGeneration: false })).toBe(true)
  })

  it('opens after one own representation', () => {
    expect(consolidationLocked({ ownRepresentations: 1, skippedGeneration: false })).toBe(false)
  })

  it('opens after an explicit skip, and says it was skipped', () => {
    expect(consolidationLocked({ ownRepresentations: 0, skippedGeneration: true })).toBe(false)
    expect(pfiText({ skippedGeneration: true })).toBe(SKIPPED_PFI_TEXT)
    expect(pfiText({ skippedGeneration: false })).toBeNull()
  })
})

describe('self ratings are only counted when given', () => {
  it('treats an untouched slider as unset, and zero as a real rating', () => {
    expect(allRatingsSet([null, 80, 85])).toBe(false)
    expect(allRatingsSet([null, null, null])).toBe(false)
    expect(allRatingsSet([0, 0, 0])).toBe(true)
    expect(allRatingsSet([85, 80, 85])).toBe(true)
  })

  it('shows the gain only once all three are set', () => {
    expect(consolidationGainText({ rated: false, cig: 84 })).toBe(RATINGS_PENDING_TEXT)
    expect(consolidationGainText({ rated: true, cig: 84 })).toBe('84%')
  })
})

describe('no impasse is reported, not hidden', () => {
  it('says so and reads zero', () => {
    expect(impasseSummary({ reported: false, iss: 0 })).toEqual({
      value: '0',
      text: NO_IMPASSE_TEXT,
    })
  })

  it('says the question is unanswered rather than guessing', () => {
    expect(impasseSummary({ reported: null, iss: 0 })).toEqual({
      value: '—',
      text: NOT_ANSWERED_TEXT,
    })
  })

  it('shows the real depth when an impasse was reported', () => {
    expect(impasseSummary({ reported: true, iss: 72 })).toEqual({ value: '72', text: '' })
  })
})

describe('a low score comes with a next step, never a negative word', () => {
  it('offers the next step below 60 and nothing above it', () => {
    expect(nextStepForScore(20)).toBe(LOW_SCORE_NEXT_STEP)
    expect(nextStepForScore(59)).toBe(LOW_SCORE_NEXT_STEP)
    expect(nextStepForScore(60)).toBeNull()
  })
})

describe('the studio renders the honest state', () => {
  const html = renderToString(React.createElement(ProductiveFailureStudio))

  it('states that the score is a self rating from one session', () => {
    expect(html).toContain(PF_SUMMARY_NOTE)
  })

  it('says the consolidation gain is not rated yet instead of inventing a figure', () => {
    expect(html).toContain(RATINGS_PENDING_TEXT)
  })
})

describe('source ratchet on the studio', () => {
  it('no longer assumes an impasse or a rating', () => {
    expect(STUDIO_SOURCE).not.toContain('const impasseEncountered = true')
    expect(STUDIO_SOURCE).not.toContain('useState<number>(85)')
    expect(STUDIO_SOURCE).not.toContain('useState<number>(80)')
  })

  it('keeps the guard, the skip and the impasse question wired', () => {
    expect(STUDIO_SOURCE).toContain('consolidationLocked({')
    expect(STUDIO_SOURCE).toContain('setSkippedGeneration(true)')
    expect(STUDIO_SOURCE).toContain('aria-pressed={impasseReported === true}')
    expect(STUDIO_SOURCE).toContain('aria-pressed={impasseReported === false}')
    expect(STUDIO_SOURCE).toContain('impasseEncountered: impasseReported === true')
    expect(STUDIO_SOURCE).toContain('featureAlignment ?? 0')
  })
})
