/**
 * A grant's end date is the reader's date. `toISOString().slice(0, 10)` printed the UTC day, so a
 * grant ending just after midnight in Cairo read as ending the day before.
 */
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { formatMoment } from '@/lib/app-locale'
import { AccessGrantList, type GrantRowView } from '@/components/access/AccessGrantPanel'

const endsAt = Date.UTC(2027, 0, 1, 0, 30)

const grant: GrantRowView = {
  pageId: 'p1',
  pageTitle: 'Notes',
  principalId: 'alice',
  level: 'view',
  scope: 'page',
  effect: 'allow',
  expiresAt: endsAt,
  state: 'active',
}

describe('grant end date', () => {
  it('is formatted for the reader, not sliced out of the UTC instant', () => {
    const html = renderToStaticMarkup(createElement(AccessGrantList, { grants: [grant], locale: 'en' }))
    const expected = formatMoment(endsAt, 'en', 'date')
    expect(expected).toBeTruthy()
    expect(html).toContain(expected as string)
    expect(html).not.toMatch(/\d{4}-\d{2}-\d{2}/)
  })
})
