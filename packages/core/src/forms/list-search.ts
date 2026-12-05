/**
 * Finding a form in the list (FLS-001, spec 14.113).
 *
 * The forms list is a place an owner searches, and this module is the whole of
 * what "search" means there: which text is searched, how it is normalized, and
 * how a result set is ordered. The route keeps no opinion of its own, so the
 * rules below are the only place the behaviour can drift.
 *
 * Two things this module deliberately does not do. It never looks inside a
 * response: a list search that quietly reads respondent data is a permission
 * question wearing a find box (rule 2), so the corpus is the form's own name
 * and the name of the page it lives on, and nothing else. And it never ranks:
 * the sort is one of four orders the owner picked, not a relevance score,
 * because a list sorted by a number nobody chose is a list that reshuffles
 * under the reader.
 */

/**
 * The four orders the list offers (rule 4 and its siblings). `activity` is the
 * default because an owner's list is a work queue before it is an archive.
 */
export const FORM_LIST_SORTS = ['activity', 'name', 'created', 'responses'] as const
export type FormListSort = (typeof FORM_LIST_SORTS)[number]

export const DEFAULT_FORM_LIST_SORT: FormListSort = 'activity'

/** Anything the URL carries that is not one of the four reads as the default,
 * so a hand-edited or stale link opens a working list instead of an error. */
export function parseFormListSort(value: string | null | undefined): FormListSort {
  const wanted = (value ?? '').trim().toLowerCase()
  return (FORM_LIST_SORTS as readonly string[]).includes(wanted)
    ? (wanted as FormListSort)
    : DEFAULT_FORM_LIST_SORT
}

/**
 * The Arabic marks a typist leaves out (NAV-002 rule 6, reused here by
 * reference because the person searching Arabic names is the same person the
 * site search rule was written for).
 *
 * The set is the harakat and tanween, the shadda and sukun, the superscript
 * alef, the Quranic annotation marks, and the tatweel a stretched word carries
 * for looks. None of them changes which word a reader meant, so a search typed
 * without them must find a name stored with them.
 */
const ARABIC_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g

/**
 * The letters that are written two ways. A typist reaches for the bare alef,
 * the dotless ya and the ha; the stored name may carry the hamza form, the
 * alef maqsura or the ta marbuta. Both spellings name the same form, so both
 * sides of the comparison are folded to the plain one.
 *
 * Hamza on waw and on ya (`ؤ`, `ئ`) are folded too: they are the same letters
 * with a mark a hurried typist drops, not different letters.
 */
const LETTER_FOLDS: [RegExp, string][] = [
  [/[\u0622\u0623\u0625\u0627\u0671]/g, '\u0627'], // آ أ إ ٱ → ا
  [/\u0649/g, '\u064A'], // ى → ي
  [/\u0629/g, '\u0647'], // ة → ه
  [/\u0624/g, '\u0648'], // ؤ → و
  [/\u0626/g, '\u064A'], // ئ → ي
]

/** Latin case and width fold, so `Feedback` and `feedback` are one name and a
 * full-width `Ｆ` is not a different letter from `F`. */
const latinFold = (value: string) => value.normalize('NFKC').toLowerCase()

/**
 * The normalization both sides of every match go through. Stated once so the
 * stored name and the typed query can never be folded differently.
 */
export function normalizeFormSearchText(value: string): string {
  let out = latinFold(value ?? '')
  out = out.replace(ARABIC_MARKS, '')
  for (const [pattern, replacement] of LETTER_FOLDS) out = out.replace(pattern, replacement)
  // Collapse every run of whitespace to one space, because a name stored with
  // a double space and a query typed with one is the same search.
  return out.replace(/\s+/g, ' ').trim()
}

/** The text one form is findable by: its own name and the name of the page it
 * lives on (FLS-002 rule 2, "the form on the onboarding page"). */
export interface SearchableForm {
  title: string
  /** The database page's title. Absent or empty when the page is gone. */
  pageName?: string | null
}

/**
 * True when the form answers the query. Every word the member typed must
 * appear in the form's name or its page's name, in any order: "رضا استبيان"
 * finds "استبيان الرضا" because a search that only matched whole strings would
 * make the member retype the name they half remember.
 *
 * An empty query matches everything: an empty box is not a filter.
 */
export function matchesFormSearch(form: SearchableForm, query: string): boolean {
  const words = normalizeFormSearchText(query).split(' ').filter(Boolean)
  if (words.length === 0) return true
  const haystack = [form.title ?? '', form.pageName ?? '']
    .map(normalizeFormSearchText)
    .join(' \u0000 ')
  return words.every((word) => haystack.includes(word))
}

/** A form as the list needs it to order. Ids are only ever a tiebreak, never a
 * display: two forms sharing a timestamp still need one stable order. */
export interface SortableForm extends SearchableForm {
  id?: string
  createdAt: string
  /** The latest of: last response, last edit, last publish (rule 4). */
  lastActivityAt: string
  /** Submitted responses only, junk excluded (rule 5). */
  responseCount: number
}

/**
 * The count a sort may use. Junk submissions are excluded, because a sort by a
 * number that includes spam sorts by the spam (rule 5, SPM-002 rule 1).
 *
 * Spec 14.81's `junk` flag is not in the schema yet; when it lands the repo
 * query passes its count here and nothing else in this file changes.
 */
export function countableResponseCount(counts: { submitted: number; junk?: number }): number {
  const submitted = Math.max(0, Math.trunc(counts.submitted || 0))
  const junk = Math.max(0, Math.trunc(counts.junk ?? 0))
  return Math.max(0, submitted - junk)
}

/** Newest first, with the id or title settling a tie so the same list renders
 * in the same order twice. */
const newestFirst = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0)

/**
 * The order the list renders in. Each sort is total (no two forms compare
 * equal unless they are the same form), and `name` sorts on the normalized
 * name so two names that differ only by their harakat do not split into two
 * places in the list.
 */
export function sortForms<T extends SortableForm>(items: T[], sort: FormListSort): T[] {
  const tiebreak = (a: T, b: T) => {
    const byName = normalizeFormSearchText(a.title).localeCompare(normalizeFormSearchText(b.title))
    if (byName !== 0) return byName
    const byCreated = a.createdAt.localeCompare(b.createdAt)
    if (byCreated !== 0) return byCreated
    return (a.id ?? '').localeCompare(b.id ?? '')
  }
  const ordered = [...items]
  switch (sort) {
    case 'name':
      ordered.sort(tiebreak)
      break
    case 'created':
      // Oldest first: "created" reads as the order forms were made, which is
      // how a member walks a workspace they built over months.
      ordered.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || tiebreak(a, b))
      break
    case 'responses':
      ordered.sort((a, b) => b.responseCount - a.responseCount || tiebreak(a, b))
      break
    case 'activity':
    default:
      ordered.sort((a, b) => newestFirst(a.lastActivityAt, b.lastActivityAt) || tiebreak(a, b))
      break
  }
  return ordered
}

/**
 * The tone a state badge takes. The badge itself is the row's own claim about
 * where the form stands, so closed and archived forms stay in the list under
 * their state instead of vanishing from a search (rule 3): "did we ever have a
 * form for that" is a search question too.
 *
 * `broken` is a fault the owner must act on, so it reads as danger; `draft` is
 * unfinished work, not a failure, so it stays neutral beside `closed`.
 */
export function formStateTone(state: string): 'success' | 'warning' | 'danger' | 'neutral' {
  switch (state) {
    case 'published':
      return 'success'
    case 'closed':
      return 'warning'
    case 'broken':
      return 'danger'
    default:
      return 'neutral'
  }
}

/** The catalog key for a state's badge label; an unknown state reads as a
 * draft rather than printing a raw enum value to a member. */
export function formStateKey(state: string): string {
  const known = ['draft', 'published', 'closed', 'broken']
  return `l7.forms.list.state.${known.includes(state) ? state : 'draft'}`
}

/** What the search box and the list say about the current query. Kept here so
 * the empty state and the count line can never disagree with the match rule. */
export interface FormSearchSummary {
  /** Forms that matched. */
  shown: number
  /** Forms in the corpus before the query. */
  total: number
  /** The query as typed, for the empty state to name (rule 6). */
  query: string
  /** True when the query removed every form from the list. */
  empty: boolean
}

export function summarizeFormSearch(
  all: SearchableForm[],
  shown: number,
  query: string,
): FormSearchSummary {
  return {
    shown,
    total: all.length,
    query: query.trim(),
    empty: shown === 0 && query.trim().length > 0,
  }
}
