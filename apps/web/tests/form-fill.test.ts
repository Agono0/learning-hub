/**
 * Pure helpers behind the published form page and the owner tools:
 * limits wording, required checks, submit body, refusal sentences, the
 * per-file upload list, diff sentences and storage wording.
 */
import { describe, expect, it } from 'vitest'
import {
  describeUploadLimits,
  fieldDomId,
  formatBytes,
  requiredErrors,
  serverErrors,
  submitAnswers,
  uploadReducer,
  uploadRefusalMessage,
  uploadsBlockSubmit,
  type PublicField,
  type UploadItem,
} from '../src/lib/form-fill'
import {
  abuseActionKey,
  abuseKindKey,
  abuseTotals,
  describeDiff,
  publicLink,
  storageLine,
} from '../src/lib/form-owner'

const field = (over: Partial<PublicField>): PublicField => ({
  id: 'f',
  type: 'title',
  label: 'Name',
  help: '',
  required: false,
  readOnly: false,
  rules: {},
  options: [],
  ...over,
})

describe('wording', () => {
  it('formats bytes and the upload limits line', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(10 * 1024 * 1024)).toBe('10 MB')
    expect(formatBytes(1.5 * 1024 * 1024)).toBe('1.5 MB')
    expect(
      describeUploadLimits({
        maxFileBytes: 5 * 1024 * 1024,
        maxFiles: 1,
        acceptedMimes: ['image/png', 'application/pdf'],
      }),
    ).toBe('Up to 1 file, 5 MB each. Accepted: PNG, PDF.')
  })
  it('turns each refusal into a sentence that names the limit or the list', () => {
    expect(uploadRefusalMessage({ code: 'too_large', limit: 1024 * 1024 })).toContain('1 MB')
    expect(uploadRefusalMessage({ code: 'too_many', limit: 3 })).toContain('3 files')
    expect(uploadRefusalMessage({ code: 'type_not_accepted', accepted: ['image/png'] })).toContain(
      'PNG',
    )
    expect(uploadRefusalMessage({ code: 'markup_refused' })).toContain('SVG')
    expect(uploadRefusalMessage(undefined)).toBe('The file could not be uploaded.')
  })
})

describe('answers', () => {
  const fields = [
    field({ id: 'a', required: true, label: 'Name' }),
    field({ id: 'b', type: 'number', label: 'Age' }),
    field({ id: 'c', type: 'checkbox', required: true, label: 'Agree' }),
    field({ id: 'd', label: 'Hidden', required: true }),
    field({ id: 'e', label: 'Locked', readOnly: true, required: true }),
  ]
  const visible = new Set(['a', 'b', 'c', 'e'])
  it('names each empty required visible field, skipping hidden and read-only ones', () => {
    const errs = requiredErrors(fields, { a: '', c: false }, visible)
    expect(errs.map((e) => e.message)).toEqual(['Name is required', 'Agree is required'])
    expect(errs[0].fieldId).toBe(fieldDomId('a'))
    expect(requiredErrors(fields, { a: 'x', c: true }, visible)).toEqual([])
  })
  it('sends visible writable answers only, numbers as numbers, blanks omitted', () => {
    expect(
      submitAnswers(fields, { a: 'Ann', b: '42', c: true, d: 'nope', e: 'x' }, visible),
    ).toEqual({ a: 'Ann', b: 42, c: true })
    expect(submitAnswers(fields, { a: '', b: '' }, visible)).toEqual({})
    expect(submitAnswers(fields, { c: false }, visible)).toEqual({ c: false })
  })
  it('lists server errors in field order with the label', () => {
    const errs = serverErrors(fields, { c: { message: 'Answer yes or no' }, a: { message: 'Bad' } })
    expect(errs.map((e) => e.message)).toEqual(['Name: Bad', 'Agree: Answer yes or no'])
    expect(serverErrors(fields, undefined)).toEqual([])
  })
})

describe('per-file uploads (FFM-006 rule 9)', () => {
  const item = (key: string): UploadItem => ({ key, name: `${key}.png`, size: 3, status: 'queued' })
  it('moves a file through uploading to done, and keeps a failure to retry', () => {
    let s = uploadReducer([], { type: 'add', items: [item('a'), item('b')] })
    s = uploadReducer(s, { type: 'start', key: 'a' })
    expect(s[0].status).toBe('uploading')
    s = uploadReducer(s, { type: 'done', key: 'a', uploadId: 'fu1' })
    s = uploadReducer(s, { type: 'fail', key: 'b', error: 'too big' })
    expect(s[1]).toMatchObject({ status: 'failed', error: 'too big' })
    expect(uploadsBlockSubmit(s)).toBe(true)
    // Retry needs no re-selection: the same item goes back to the queue.
    s = uploadReducer(s, { type: 'retry', key: 'b' })
    expect(s[1]).toMatchObject({ status: 'queued', error: undefined })
    // A retry of a file that is not failed does nothing.
    expect(uploadReducer(s, { type: 'retry', key: 'a' })[0].status).toBe('done')
  })
  it('lets submit through once every file is done or removed', () => {
    let s = uploadReducer([], { type: 'add', items: [item('a')] })
    s = uploadReducer(s, { type: 'fail', key: 'a', error: 'x' })
    expect(uploadsBlockSubmit(s)).toBe(true)
    expect(uploadsBlockSubmit(uploadReducer(s, { type: 'remove', key: 'a' }))).toBe(false)
    expect(uploadsBlockSubmit([])).toBe(false)
  })
})

describe('owner tools wording', () => {
  it('writes the diff as sentences with labels', () => {
    const labels: Record<string, string> = { a: 'Name', b: 'Age' }
    expect(
      describeDiff(
        { added: ['a'], removed: ['b'], changed: [{ id: 'c', before: 'Old', after: 'New' }] },
        (id) => labels[id] ?? id,
      ),
    ).toEqual(['Added: Name', 'Removed: Age', 'Renamed or changed: Old to New'])
    expect(
      describeDiff(
        { added: [], removed: [], changed: [{ id: 'c', before: 'X', after: 'X' }] },
        (i) => i,
      )[0],
    ).toContain('required flag')
  })
  it('totals abuse counters by kind, biggest first', () => {
    expect(
      abuseTotals([
        { kind: 'rate', count: 2 },
        { kind: 'honeypot', count: 5 },
        { kind: 'rate', count: 4 },
        { kind: 'odd', count: 1 },
      ]),
    ).toEqual([
      { kind: 'rate', label: 'Too many requests', count: 6 },
      { kind: 'honeypot', label: 'Hidden field filled', count: 5 },
      { kind: 'odd', label: 'odd', count: 1 },
    ])
  })
  it('states storage use and builds the public link', () => {
    // Each figure is its own left-to-right run (#4183, b5841467460): built as one unisolated
    // string, an Arabic paragraph moved the count to the visual end of the line - "MB of 50 MB
    // used today (24%) 12" - which reads as 50 MB used of 12 total. The isolates are the point
    // of the wording now, so they are pinned here rather than stripped.
    expect(storageLine(12 * 1024 * 1024, 100 * 1024 * 1024)).toBe(
      '\u206612 MB\u2069 of \u2066100 MB\u2069 used today (\u206612%\u2069)',
    )
    expect(storageLine(5, 0)).toContain('\u20660%\u2069')
    expect(publicLink('https://x.test', 'a b')).toBe('https://x.test/f?l=a%20b')
  })

  it('keys every refusal kind and owner action, and never hands back a raw code', () => {
    expect(abuseKindKey('honeypot')).toBe('l7.forms.abuse.kind.honeypot')
    expect(abuseKindKey('rate_limited')).toBe('l7.forms.abuse.kind.rate_limited')
    expect(abuseKindKey('constructor')).toBe('l7.forms.abuse.kind.other')
    expect(abuseActionKey('form.burst.purged')).toBe('l7.forms.abuse.action.form.burst.purged')
    expect(abuseActionKey('archive_burst')).toBe('l7.forms.abuse.action.other')
  })
})
