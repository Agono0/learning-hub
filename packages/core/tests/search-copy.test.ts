import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n/index'
import { copySearchResult, type CopyEvidence, type CopyRequest } from '../src/search/copy'

const ar = createTranslator('ar')

const member: CopyEvidence = {
  canRead: true,
  viewOnly: false,
  noCopy: false,
  pageExists: true,
  deletedWithinADay: false,
  currentVersion: 7,
}

const request = (over: Partial<CopyRequest> = {}): CopyRequest => ({
  scope: 'snippet',
  title: 'Fractions',
  author: 'Mona',
  workspaceName: 'Algebra',
  snippet: 'a half is one of two equal parts',
  pageText: 'Fractions\n\nA half is one of two equal parts.',
  ...over,
})

describe('copying out of a search result (COL-431)', () => {
  it('copies a snippet with its page title and author (rule 1)', () => {
    const out = copySearchResult(request(), member)
    if (!out.ok) throw new Error('expected a copy')
    expect(out.text).toContain('Fractions')
    expect(out.text).toContain('Mona')
    expect(out.text).toContain('a half is one of two equal parts')
    expect(out.attribution).toBeNull()
  })

  it('copies the whole page for a member with read access (rule 2)', () => {
    const out = copySearchResult(request({ scope: 'page' }), member)
    if (!out.ok) throw new Error('expected a copy')
    expect(out.text).toContain('A half is one of two equal parts.')
    expect(out.messageKey).toBe('collab.search.copy.page')
  })

  it('refuses an older version rather than copying a document that disagrees (rule 2)', () => {
    const out = copySearchResult(request({ scope: 'page', version: 6 }), member)
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('not-current')
  })

  it('accepts the current version when the caller names it', () => {
    const out = copySearchResult(request({ scope: 'page', version: 7 }), member)
    expect(out.ok).toBe(true)
  })

  it('adds the workspace line for a guest with view-only access (rule 3, rule 6)', () => {
    const out = copySearchResult(request({ scope: 'page' }), { ...member, viewOnly: true })
    if (!out.ok) throw new Error('expected a copy')
    expect(out.attribution).toBe('Algebra')
    expect(out.text).toContain('Algebra')
  })

  it('gives a member no attribution line at all', () => {
    const out = copySearchResult(request({ scope: 'page' }), member)
    if (!out.ok) throw new Error('expected a copy')
    expect(out.attribution).toBeNull()
    expect(out.text).not.toContain('Algebra')
  })

  it('blocks whole-page copy on a no-copy page (rule 4, rule 6)', () => {
    const out = copySearchResult(request({ scope: 'page' }), { ...member, noCopy: true })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('no-copy')
    expect(out.messageKey).toBe('collab.search.copy.no-copy')
  })

  it('still allows a snippet copy from a no-copy page', () => {
    const out = copySearchResult(request(), { ...member, noCopy: true })
    expect(out.ok).toBe(true)
  })

  it('copies nothing from a page deleted in the last day and says it is gone (rule 5)', () => {
    const out = copySearchResult(request({ scope: 'page' }), {
      ...member,
      deletedWithinADay: true,
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('gone')
  })

  it('copies nothing when the copier cannot read the page', () => {
    const out = copySearchResult(request(), { ...member, canRead: false })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.reason).toBe('not-readable')
  })

  it('refuses an empty snippet instead of putting a title on the clipboard', () => {
    const out = copySearchResult(request({ snippet: '   ' }), member)
    expect(out.ok).toBe(false)
  })

  it('keeps the Arabic workspace line in Arabic', () => {
    const out = copySearchResult(request({ scope: 'page' }), { ...member, viewOnly: true })
    if (!out.ok) throw new Error('expected a copy')
    expect(
      ar.t('collab.search.copy.workspace-line', { workspace: out.attribution ?? '' }),
    ).toContain('Algebra')
  })
})
