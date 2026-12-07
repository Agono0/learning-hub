/**
 * The Calendar settings selects paint their option words.
 *
 * Week start, Hijri calendar, date format and time format build each option key from the setting's
 * own label key, so #4684's literal scan deleted all 16 `settings.calendar.*` keys in en and ar and
 * the selects showed `settings.calendar.weekStart.option.mon` where a reader expected "Monday".
 */
import React from 'react'
import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it } from 'vitest'
import { CalendarSection } from '../../app/settings/sections/CalendarSection'

afterEach(cleanup)

const KEY_SHAPE = /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/

const renderSection = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CalendarSection />
    </QueryClientProvider>,
  )
}

it('paints every option word, in no place its key', () => {
  const { container } = renderSection()
  const options = Array.from(container.querySelectorAll('option'))
  expect(options.length).toBeGreaterThan(10)
  for (const option of options) {
    const text = (option.textContent ?? '').trim()
    expect(text.length, 'an option with no words').toBeGreaterThan(0)
    expect(text, `renders the key ${text}`).not.toMatch(KEY_SHAPE)
  }
})

it('says the words the catalog carries for week start and date format', () => {
  const { container } = renderSection()
  const words = Array.from(container.querySelectorAll('option')).map((o) => o.textContent?.trim())
  expect(words).toContain('Monday')
  expect(words).toContain('Saturday')
  expect(words).toContain('Day / month / year')
  expect(words).toContain('Umm al-Qura')
})
