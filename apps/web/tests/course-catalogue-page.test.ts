/** The catalogue page's count reaches the translator as a number, so Arabic plural forms can select. */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = readFileSync(new URL('../app/courses/catalogue/page.tsx', import.meta.url), 'utf8')

describe('catalogue page', () => {
  it('passes the course count as a number, not a string (#2541)', () => {
    expect(src).toContain("t.t('l9.catalogue.count', { count: data.count })")
    expect(src).not.toContain('String(data.count)')
  })

  it('falls back to the stored locale when the link carries no ?lang= (#2541)', () => {
    expect(src).not.toContain("params.get('lang') === 'ar' ? 'ar' : 'en'")
    expect(src).toContain("langParam === 'ar' || langParam === 'en' ? langParam : undefined")
  })
})
