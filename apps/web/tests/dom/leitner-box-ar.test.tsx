/**
 * The Leitner progression speaks the reader's language.
 *
 * The HUD carried its heading, the mastery badge, the totals line, the due badge, the caught-up
 * word, the group name for the compact strip, the per-box accessible name, the box label, the card
 * count and the retention figure. On an Arabic screen every one of them was English.
 *
 * The tier titles come from the caller as data and are printed as given; the counted lines go
 * through plural blocks, so a count of two takes the Arabic dual and a count of five the `few` form.
 */
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'

import { LeitnerProgression } from '../../src/ui/LeitnerBox'
import { ar as reviewAr } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow.ar'
import { en as reviewEn } from '@learning-hub/core/i18n/catalogs/lanes/l7-review-flow'

const boxes = [
  {
    level: 1,
    title: 'الاكتساب',
    count: 2,
    dueCount: 2,
    interval: 'يوم',
    estimatedRetention: 0.9,
  },
  { level: 2, title: 'التثبيت', count: 5, dueCount: 0, interval: '٣ أيام' },
  { level: 3, title: 'التمدد', count: 0, dueCount: 0, interval: 'أسبوع' },
  { level: 4, title: 'الصقل', count: 0, dueCount: 0, interval: 'أسبوعان' },
  { level: 5, title: 'الإتقان', count: 0, dueCount: 0, interval: 'شهر' },
]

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

it('renders the heading, the totals and the due badge in Arabic', () => {
  render(<LeitnerProgression boxes={boxes} />)

  expect(screen.getByText(reviewAr['l7.review.leitner.title'])).toBeTruthy()
  // The compact strip is a labelled group, not text on the page.
  expect(
    screen.getByRole('group', { name: reviewAr['l7.review.leitner.group'] }),
  ).toBeTruthy()

  const text = document.body.textContent ?? ''
  // Two cards and two due take the Arabic dual; five tiers take the `few` form.
  expect(text).toContain(branch(reviewAr['l7.review.leitner.cards'], 'two'))
  expect(text).toContain(branch(reviewAr['l7.review.leitner.totals'], 'few'))
  expect(text).not.toContain(reviewEn['l7.review.leitner.title'])
  expect(text).not.toContain(reviewEn['l7.review.leitner.group'])
})

it('names each box in Arabic, level, title, count and interval together', () => {
  render(<LeitnerProgression boxes={boxes} />)

  // Levels are rendered in the reader's numerals, so the label is matched by its Arabic prefix.
  const chip = screen.getAllByLabelText(
    new RegExp('^' + reviewAr['l7.review.leitner.boxChip'].split('{level}')[0]!.trim()),
  )[0]!
  const label = chip.getAttribute('aria-label') ?? ''
  expect(label).toContain('الاكتساب')
  expect(label).toContain(branch(reviewAr['l7.review.leitner.cards'], 'two'))
  expect(label).toContain(branch(reviewAr['l7.review.leitner.dueSuffix'], 'two'))
})

it('says caught up and names the retention in Arabic', () => {
  render(<LeitnerProgression boxes={boxes} />)

  const text = document.body.textContent ?? ''
  expect(text).toContain(reviewAr['l7.review.leitner.caughtUp'])
  const retained = reviewAr['l7.review.leitner.retention'].split('{pct}')[1]!.replace('%', '').trim()
  expect(text).toContain(retained)
  expect(text).not.toContain(reviewEn['l7.review.leitner.caughtUp'])
  expect(text).not.toContain(
    reviewEn['l7.review.leitner.retention'].split('{pct}')[1]!.replace('%', '').trim(),
  )
})
