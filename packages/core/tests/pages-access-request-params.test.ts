/**
 * #3946: a refusal that names a limit carries that limit.
 *
 * The note cap used to live in the sentence ("Keep the note to 300 characters") while the code that
 * refuses the note returned only a key, so a surface could not say how long the note may be without
 * repeating the number. These tests pin the pair: the key and its number travel together, and both
 * locales render the number from the parameter rather than from their own copy.
 */
import { describe, expect, it } from 'vitest'
import { REQUEST_NOTE_MAX, createRequest } from '../src/pages/access-request'
import { createTranslator } from '../src/i18n/index'
import { en } from '../src/i18n/catalogs/lanes/l2-pages-graph'
import { ar } from '../src/i18n/catalogs/lanes/l2-pages-graph.ar'

const KEY = 'access.request.note-too-long'

const slots = (s: string) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort()

describe('the access request note limit', () => {
  it('travels with the key', () => {
    const result = createRequest({
      id: 'req-1',
      pageId: 'page-1',
      userId: 'user-1',
      level: 'view',
      note: 'x'.repeat(REQUEST_NOTE_MAX + 1),
      at: 0,
      existing: [],
    })
    expect(result).toEqual({ ok: false, key: KEY, params: { max: REQUEST_NOTE_MAX } })
  })

  it('is not carried by the refusals that name no number', () => {
    const result = createRequest({
      id: 'req-2',
      pageId: 'page-1',
      userId: 'user-1',
      level: 'view',
      note: 'short',
      at: 0,
      existing: [
        {
          id: 'req-1',
          pageId: 'page-1',
          userId: 'user-1',
          level: 'view',
          note: '',
          state: 'open',
          createdAt: 0,
          decidedBy: null,
          decidedAt: null,
        },
      ],
    })
    expect(result).toEqual({ ok: false, key: 'access.request.already-open' })
  })

  it('renders the limit in both locales, from the parameter', () => {
    const tEn = createTranslator('en', { en, ar }).t
    const tAr = createTranslator('ar', { en, ar }).t
    const rendered = tEn(KEY, { max: REQUEST_NOTE_MAX })
    expect(rendered).toContain(String(REQUEST_NOTE_MAX))
    expect(rendered).not.toContain('{max}')
    expect(tAr(KEY, { max: REQUEST_NOTE_MAX })).toContain(String(REQUEST_NOTE_MAX))
    expect(tAr(KEY, { max: REQUEST_NOTE_MAX })).not.toContain('{max}')
  })

  it('names the same placeholder in both locales', () => {
    expect(slots(ar[KEY])).toEqual(slots(en[KEY]))
    expect(slots(en[KEY])).toEqual(['max'])
  })
})
