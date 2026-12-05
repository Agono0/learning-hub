import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import {
  searchContextFooter,
  searchContextFor,
  type SearchContextPage,
} from '../src/ai/search-context'
const en = createTranslator('en').t

const ar = createTranslator('ar')

const page = (over: Partial<SearchContextPage> = {}): SearchContextPage => ({
  pageId: 'p-1',
  title: 'Fractions',
  readable: true,
  ...over,
})

const base = {
  question: 'what is a half?',
  pages: [page(), page({ pageId: 'p-2', title: 'Decimals' })],
  membershipEnded: false,
}

describe('the assistant and a result set (COL-433)', () => {
  it('reads only pages from the asker’s own set (rule 1)', () => {
    const out = searchContextFor(base)
    if (!out.ok) throw new Error('expected an answer')
    expect(out.pageIds).toEqual(['p-1', 'p-2'])
  })

  it('never reads a page the asker cannot open (rule 2)', () => {
    const out = searchContextFor({
      ...base,
      pages: [page(), page({ pageId: 'p-hidden', title: 'Secret', readable: false })],
    })
    if (!out.ok) throw new Error('expected an answer')
    expect(out.pageIds).toEqual(['p-1'])
    expect(out.pageIds).not.toContain('p-hidden')
    expect(searchContextFooter(out)).not.toContain('Secret')
  })

  it('names the pages it used in the footer (rule 3)', () => {
    const out = searchContextFor(base)
    if (!out.ok) throw new Error('expected an answer')
    expect(out.footerKey).toBe('collab.search.ask.footer')
    expect(searchContextFooter(out)).toBe('Fractions · Decimals')
  })

  it('produces a statement and no answer when nothing in the set is readable (rule 4)', () => {
    const out = searchContextFor({
      ...base,
      pages: [page({ readable: false }), page({ pageId: 'p-3', readable: false })],
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('nothing-readable')
    expect(out.pageIds).toEqual([])
    expect(searchContextFooter(out)).toBeNull()
    // The sentence a person reads, in both languages.
    expect(createTranslator('en').t(out.messageKey)).toContain(
      en('collab.search.ask.nothing-readable'),
    )
    expect(ar.t(out.messageKey)).not.toBe(out.messageKey)
  })

  it('refuses with the membership reason after leaving the workspace (rule 5)', () => {
    const out = searchContextFor({ ...base, membershipEnded: true })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('left-workspace')
    expect(out.pageIds).toEqual([])
    expect(createTranslator('en').t(out.messageKey)).toContain('no longer a member')
  })

  it('checks membership before it looks at the pages', () => {
    // Even a set that is entirely readable is refused, because the asker is not in the workspace.
    const out = searchContextFor({ ...base, membershipEnded: true })
    expect(out.ok).toBe(false)
  })

  it('keeps the set’s own order rather than sorting it', () => {
    const out = searchContextFor({
      ...base,
      pages: [page({ pageId: 'b', title: 'B' }), page({ pageId: 'a', title: 'A' })],
    })
    if (!out.ok) throw new Error('expected an answer')
    expect(out.pageIds).toEqual(['b', 'a'])
  })

  it('has no answer to show when the set is empty', () => {
    const out = searchContextFor({ ...base, pages: [] })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('nothing-readable')
  })
})
