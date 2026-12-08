/**
 * The feedback-quality HUD speaks the reader's language.
 *
 * The HUD carried its accessible name, the index heading, the analyzed-statements line, the three
 * metric labels, the three research hints and the formula note. It also forced the whole section to
 * `dir="ltr"`, so even translated copy would have sat in a left-to-right box; the direction now
 * stays with the page and only the formula itself is pinned left-to-right.
 *
 * The hints keep their citations; the years are part of the reference, not a count.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { FeedbackStudioHUD } from '../../src/ui/FeedbackStudioHUD'
import { ar as fbAr } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback.ar'
import { en as fbEn } from '@learning-hub/core/i18n/catalogs/lanes/lms-feedback'
import { ar as shudkeAr } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys.ar'
import { en as shudkeEn } from '@learning-hub/core/i18n/catalogs/lanes/s54-hud-keys'

const props = {
  statementCount: 3,
  feedbackQualityIndex: 78,
  formativeAlignmentScore: 81,
  levelBalanceScore: 64,
  selfFocusSafetyScore: 92,
}

/** One plural branch of an ICU message, with the `#` placeholder taken out. */
function branch(message: string, category: string): string {
  return (message.match(new RegExp(`${category}\\s*\\{([^{}]*)\\}`))?.[1] ?? '')
    .replace('#', '')
    .trim()
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the index, the count and the three metric names in Arabic', () => {
  render(<FeedbackStudioHUD {...props} />)

  expect(screen.getByLabelText(shudkeAr['s54.feedback.quality.aria'])).toBeTruthy()
  expect(screen.getByText(fbAr['lmsfb.hud.index'])).toBeTruthy()
  expect(screen.getByText(fbAr['lmsfb.hud.formative.label'])).toBeTruthy()
  expect(screen.getByText(fbAr['lmsfb.hud.balance.label'])).toBeTruthy()
  expect(screen.getByText(fbAr['lmsfb.hud.safety.label'])).toBeTruthy()

  const text = document.body.textContent ?? ''
  expect(text).toContain(branch(fbAr['lmsfb.hud.analyzed'], 'few'))
  for (const key of ['lmsfb.hud.index', 'lmsfb.hud.formative.label', 'lmsfb.hud.balance.label']) {
    expect(text).not.toContain(fbEn[key])
  }
})

it('keeps the hints in Arabic and the citation years with them', () => {
  render(<FeedbackStudioHUD {...props} />)

  // The hints are tooltips, so they are read off the title attribute rather than the page text.
  expect(screen.getByTitle(fbAr['lmsfb.hud.formative.hint'])).toBeTruthy()
  expect(screen.getByTitle(fbAr['lmsfb.hud.balance.hint'])).toBeTruthy()
  const safety = screen.getByTitle(new RegExp('1996'))
  expect(safety.getAttribute('title')).toContain('كلوغر')
  expect(document.body.innerHTML).not.toContain(fbEn['lmsfb.hud.formative.hint'])
})

it('leaves the section to the page direction and pins only the formula', () => {
  render(<FeedbackStudioHUD {...props} />)

  const section = screen.getByLabelText(shudkeAr['s54.feedback.quality.aria'])
  expect(section.getAttribute('dir')).toBeNull()
  const formula = screen.getByText(/FQI = 0\.4/)
  expect(formula.getAttribute('dir')).toBe('ltr')
})
