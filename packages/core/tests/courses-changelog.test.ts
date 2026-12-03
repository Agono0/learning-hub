/** A readable changelog in English and Arabic (LMS-241..244). */
import { describe, expect, it } from 'vitest'
import {
  CLIP,
  ENTITY_ORDER,
  changelogDocument,
  countsLine,
  describeChange,
  escapeLabel,
  labelForView,
  show,
  updateSummary,
  type Change,
} from '../src/courses/changelog'

const change = (over: Partial<Change> = {}): Change => ({
  kind: 'added',
  entity: 'lesson',
  key: 'l1',
  label: 'Fractions',
  ...over,
})

describe('one line per change', () => {
  it('has a stable line for each kind', () => {
    expect(describeChange(change())).toBe('Added lesson "Fractions"')
    expect(describeChange(change({ kind: 'removed' }))).toBe('Removed lesson "Fractions"')
    expect(
      describeChange(change({ kind: 'moved', detail: { from: 'Unit 1', to: 'Unit 2' } })),
    ).toBe('Moved lesson "Fractions" (from Unit 1 to Unit 2)')
    expect(describeChange(change({ kind: 'reordered', entity: 'lesson' }))).toBe(
      'Reordered lessons in "Fractions"',
    )
    expect(
      describeChange(change({ kind: 'changed', field: 'title', before: 'A', after: 'B' })),
    ).toBe('Changed title in "Fractions": A → B')
  })

  it('writes the same lines in Arabic', () => {
    expect(describeChange(change(), 'ar')).toBe('أُضيف الدرس «Fractions»')
    expect(
      describeChange(change({ kind: 'changed', field: 'العنوان', before: 'أ', after: 'ب' }), 'ar'),
    ).toContain('←')
  })

  it('clips a value at sixty characters and keeps it on one line', () => {
    expect(show('x'.repeat(CLIP))).toHaveLength(CLIP)
    const long = show(`${'x'.repeat(80)}\nsecond line`)
    expect(long).toHaveLength(CLIP)
    expect(long).not.toContain('\n')
  })

  it('shows an unset value as unset', () => {
    expect(show(undefined)).toBe('unset')
    expect(show(null, 'ar')).toBe('غير محدد')
  })
})

describe('the changelog document', () => {
  const changes: Change[] = [
    change({ kind: 'changed', entity: 'course', field: 'title', before: 'Old', after: 'New' }),
    change({ kind: 'added', entity: 'lesson' }),
    change({ kind: 'removed', entity: 'exercise', label: 'Quiz 3' }),
  ]

  it('puts sections in the fixed entity order', () => {
    const doc = changelogDocument({ changes })
    const headings = doc.split('\n').filter((line) => line.startsWith('## '))
    expect(headings).toEqual(['## courses', '## lessons', '## exercises'])
    expect(ENTITY_ORDER[0]).toBe('course')
  })

  it('says there are no changes for an identical diff', () => {
    expect(changelogDocument({ changes: [] })).toBe('# Course changes\n\nNo changes.\n')
    expect(changelogDocument({ changes: [], locale: 'ar' })).toContain('لا توجد تغييرات')
  })

  it('carries a counts line and no raw html', () => {
    const doc = changelogDocument({ changes, title: 'Spring update' })
    expect(doc.startsWith('# Spring update')).toBe(true)
    expect(doc).toContain(countsLine(changes))
    expect(doc).not.toContain('<script')
  })
})

describe('a label is data', () => {
  it('escapes a script label so it is inert', () => {
    const escaped = escapeLabel('<script>alert(1)</script>')
    expect(escaped).not.toContain('<script')
    expect(escaped).toContain('&lt;script&gt;')
  })

  it('does not turn a link label into a live link', () => {
    const doc = changelogDocument({ changes: [change({ label: '[click](https://example.test)' })] })
    expect(doc).toContain('"')
    expect(doc).not.toContain('<a href')
  })

  it('clips a very long label in the view only', () => {
    const long = 'y'.repeat(250)
    expect(labelForView(long)).toHaveLength(200)
    expect(changelogDocument({ changes: [change({ label: long })] })).toContain(long)
  })
})

describe('telling learners what changed', () => {
  it('shows the counts and five changes with a full list for a longer diff', () => {
    const many: Change[] = Array.from({ length: 12 }, (_, i) =>
      change({ key: `l${i}`, label: `Lesson ${i}` }),
    )
    const out = updateSummary({ changes: many })
    expect(out.shown).toHaveLength(5)
    expect(out.more).toBe(7)
    expect(out.fullList).toBe(true)
    expect(out.counts).toContain('12 added')
  })

  it('needs no full list link for a short diff', () => {
    const out = updateSummary({ changes: [change()] })
    expect(out.fullList).toBe(false)
    expect(out.more).toBe(0)
  })
})
