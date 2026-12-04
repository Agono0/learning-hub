/**
 * Finding a form in the list (FLS-001, spec 14.113): the normalization, the
 * four orders and the count a sort may use.
 *
 * The Arabic case is the one that decides whether the box works at all for a
 * workspace named in Arabic: a member types the name without the harakat
 * because nobody types harakat, and the form was stored with them.
 */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_FORM_LIST_SORT,
  countableResponseCount,
  formStateKey,
  formStateTone,
  matchesFormSearch,
  normalizeFormSearchText,
  parseFormListSort,
  sortForms,
  summarizeFormSearch,
  type SortableForm,
} from '../src/forms'

const form = (over: Partial<SortableForm> & { id: string }): SortableForm => ({
  title: 'Form',
  createdAt: '2026-01-01T00:00:00.000Z',
  lastActivityAt: '2026-01-01T00:00:00.000Z',
  responseCount: 0,
  ...over,
})

describe('the normalization the search and the sort share', () => {
  it('drops the harakat, the shadda and the tatweel a typist never types', () => {
    expect(normalizeFormSearchText('اِستِبيانُ الرِّضا')).toBe('استبيان الرضا')
    expect(normalizeFormSearchText('استبيـــان')).toBe('استبيان')
  })

  it('folds the letters that are written two ways', () => {
    // أ إ آ ٱ are the bare alef; ى is the ya; ة is the ha.
    expect(normalizeFormSearchText('أحمد')).toBe('احمد')
    expect(normalizeFormSearchText('إدارة')).toBe('اداره')
    expect(normalizeFormSearchText('مصطفى')).toBe('مصطفي')
  })

  it('folds Latin case and collapses whitespace, so one typed space finds two', () => {
    expect(normalizeFormSearchText('  Feedback   Form ')).toBe('feedback form')
  })
})

describe('matching a query against a form', () => {
  const arabic = { title: 'اِستِبيان الرِّضا', pageName: 'صفحة العملاء' }

  it('finds an Arabic name typed without diacritics', () => {
    expect(matchesFormSearch(arabic, 'استبيان الرضا')).toBe(true)
    expect(matchesFormSearch(arabic, 'استبيان')).toBe(true)
    expect(matchesFormSearch(arabic, 'الرضا')).toBe(true)
  })

  it('finds the form by its page name, which is how owners remember forms', () => {
    expect(matchesFormSearch(arabic, 'العملاء')).toBe(true)
    expect(matchesFormSearch({ title: 'Feedback', pageName: 'Onboarding' }, 'onboarding')).toBe(
      true,
    )
  })

  it('takes the words in any order', () => {
    expect(matchesFormSearch(arabic, 'الرضا استبيان')).toBe(true)
  })

  it('is not a filter when the box is empty', () => {
    expect(matchesFormSearch(arabic, '')).toBe(true)
    expect(matchesFormSearch(arabic, '   ')).toBe(true)
  })

  it('reads names only: a word that appears in no name finds nothing', () => {
    // The corpus is the form's name and its page's name. An answer is never
    // part of it (rule 2), so this is a permission rule, not a ranking one.
    expect(matchesFormSearch(arabic, 'كلمة-من-إجابة')).toBe(false)
  })
})

describe('the four orders', () => {
  const a = form({
    id: 'a',
    title: 'Beta',
    createdAt: '2026-01-01T00:00:00.000Z',
    lastActivityAt: '2026-03-01T00:00:00.000Z',
    responseCount: 2,
  })
  const b = form({
    id: 'b',
    title: 'Alpha',
    createdAt: '2026-02-01T00:00:00.000Z',
    lastActivityAt: '2026-04-01T00:00:00.000Z',
    responseCount: 9,
  })
  const c = form({
    id: 'c',
    title: 'Gamma',
    createdAt: '2026-03-01T00:00:00.000Z',
    lastActivityAt: '2026-02-01T00:00:00.000Z',
    responseCount: 0,
  })

  it('defaults to last activity, newest first: the list is a work queue', () => {
    expect(sortForms([a, b, c], DEFAULT_FORM_LIST_SORT).map((f) => f.id)).toEqual(['b', 'a', 'c'])
    expect(parseFormListSort(undefined)).toBe('activity')
    expect(parseFormListSort('nonsense')).toBe('activity')
  })

  it('sorts by name, by creation, and by response count', () => {
    expect(sortForms([a, b, c], 'name').map((f) => f.id)).toEqual(['b', 'a', 'c'])
    expect(sortForms([c, a, b], 'created').map((f) => f.id)).toEqual(['a', 'b', 'c'])
    expect(sortForms([a, b, c], 'responses').map((f) => f.id)).toEqual(['b', 'a', 'c'])
  })

  it('breaks a tie the same way twice, so the list never reshuffles', () => {
    const same = [form({ id: 'x', title: 'Same' }), form({ id: 'y', title: 'Same' })]
    expect(sortForms(same, 'activity').map((f) => f.id)).toEqual(
      sortForms([...same].reverse(), 'activity').map((f) => f.id),
    )
  })

  it('never counts junk in the number a sort reads (rule 5)', () => {
    expect(countableResponseCount({ submitted: 9, junk: 4 })).toBe(5)
    expect(countableResponseCount({ submitted: 3 })).toBe(3)
    // A junk count larger than the total can never go negative.
    expect(countableResponseCount({ submitted: 1, junk: 5 })).toBe(0)
  })
})

describe('the badges and the empty state', () => {
  it('keeps a closed form in the list under its state (rule 3)', () => {
    expect(formStateKey('closed')).toBe('l7.forms.list.state.closed')
    expect(formStateTone('closed')).toBe('warning')
    expect(formStateTone('published')).toBe('success')
    expect(formStateTone('broken')).toBe('danger')
    expect(formStateTone('draft')).toBe('neutral')
    // An unknown state reads as a draft rather than printing an enum value.
    expect(formStateKey('weird')).toBe('l7.forms.list.state.draft')
  })

  it('names the query only when the query is what emptied the list (rule 6)', () => {
    expect(summarizeFormSearch([{ title: 'a' }, { title: 'b' }], 0, '  رضا ')).toEqual({
      shown: 0,
      total: 2,
      query: 'رضا',
      empty: true,
    })
    // No forms at all is not a failed search.
    expect(summarizeFormSearch([], 0, '').empty).toBe(false)
  })
})
