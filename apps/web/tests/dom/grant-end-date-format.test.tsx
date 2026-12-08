/**
 * A grant's end date reads as a date, in the reader's language (#2450).
 *
 * The badge used to print `new Date(ms).toISOString().slice(0, 10)`: an ISO string with Latin
 * digits, which shows an Arabic reader a day and a script the app never shows anywhere else. The
 * formatter in `AccessGrantPanel` now states it with `Intl.DateTimeFormat` at `dateStyle: 'medium'`,
 * in the reader's language. Nothing held that: `formatEndDate` is not exported and no test mentions
 * it, so a return to the ISO slice would have gone unnoticed.
 *
 * The assertion is written against the formatter's own output rather than a fixed string, so it does
 * not depend on the zone this suite runs in, and it fails if the badge goes back to an ISO slice
 * (the two cannot agree: 'Jun 2, 2026' against '2026-06-02').
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { AccessGrantList, type GrantRowView } from '../../src/components/access/AccessGrantPanel'

/** 1 June 2026, 22:30 UTC: a different calendar day east of UTC, so a zone-blind date shows. */
const ENDS_AT = Date.UTC(2026, 5, 1, 22, 30)

const grant: GrantRowView = {
  pageId: 'page-1',
  pageTitle: 'Sheet',
  principalId: 'u-1',
  principalName: 'Sam',
  level: 'edit',
  scope: 'page',
  effect: 'allow',
  expiresAt: ENDS_AT,
  state: 'active',
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** 2 June 2026, 10:00 UTC: the same calendar day in every zone from UTC-10 to UTC+13. */
const MIDDAY = Date.UTC(2026, 5, 2, 10, 0)

afterEach(cleanup)

describe('the end date of a grant', () => {
  it('is stated the way the formatter states it, not as an ISO slice', () => {
    render(<AccessGrantList grants={[grant]} locale="en" />)
    const expected = new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(ENDS_AT))
    expect(screen.getByText(new RegExp(escape(expected)))).toBeDefined()
    // The old shape, and the reason this case exists: it cannot pass at the same time as the line
    // above, because 'medium' style never renders as an ISO slice.
    expect(screen.queryByText(/2026-06-0\d/)).toBeNull()
  })

  it('reads as a date a person would write, not only as whatever the formatter returns', () => {
    // A fixed anchor rather than a computed one: this is the case that fails if the output is
    // wrong in a way the computed comparison would agree with. Midday UTC keeps the calendar day
    // the same wherever the suite runs, and the English month abbreviation and grouping are stable
    // across ICU builds - which is why the anchor is here and not in the Arabic case.
    render(<AccessGrantList grants={[{ ...grant, expiresAt: MIDDAY }]} locale="en" />)
    expect(screen.getByText(/Jun 2, 2026/)).toBeDefined()
  })

  it('states the date in the reader\'s language, which is what changes the digits', () => {
    render(<AccessGrantList grants={[grant]} locale="ar" />)
    const arabic = new Intl.DateTimeFormat('ar', { dateStyle: 'medium' }).format(new Date(ENDS_AT))
    const latin = new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(ENDS_AT))
    // The two languages do not state the same day the same way, which is the whole reason the badge
    // takes the locale rather than a fixed pattern.
    expect(arabic).not.toBe(latin)
    expect(screen.getByText(new RegExp(escape(arabic)))).toBeDefined()
    // Whatever numerals this ICU gives Arabic, the badge shows those and not the Latin ones.
    if (/[\u0660-\u0669]/.test(arabic)) expect(screen.getByText(/[\u0660-\u0669]/)).toBeDefined()
  })
})
