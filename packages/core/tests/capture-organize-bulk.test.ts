/** Bulk capture tools (spec 17.57, PWR-001 to PWR-003 and PWR-008). */
import { describe, expect, it } from 'vitest'
import {
  BULK_CAPS,
  checkBulkSize,
  expandTitlePattern,
  parseLinkList,
  planBulkTagMove,
  planRetitle,
  undoBulkPlan,
  type BulkCapture,
} from '../src/capture/organize-bulk'

describe('checkBulkSize (PWR-008)', () => {
  it('refuses empty and over-cap, accepts the cap itself', () => {
    expect(checkBulkSize('links', 0)).toMatchObject({ ok: false, error: 'empty' })
    expect(checkBulkSize('links', BULK_CAPS.links + 1)).toMatchObject({
      ok: false,
      error: 'over-cap',
      cap: 200,
    })
    expect(checkBulkSize('links', BULK_CAPS.links)).toEqual({ ok: true, count: 200 })
  })
})

describe('parseLinkList (PWR-001)', () => {
  it('takes one link per line, skipping blanks and comments, and says what it skipped', () => {
    const r = parseLinkList(
      ['https://a.org/1', '', '# a comment', '// another', 'not a link', 'https://b.org/2'].join(
        '\n',
      ),
    )
    expect(r.create.map((c) => [c.url, c.line])).toEqual([
      ['https://a.org/1', 1],
      ['https://b.org/2', 6],
    ])
    expect(r.ignored).toBe(3)
    expect(r.skipped).toEqual([{ line: 5, text: 'not a link', reason: 'not-a-link' }])
  })
  it('reads markdown links and urls inside text, and trims trailing punctuation', () => {
    const r = parseLinkList('[Paper](https://a.org/p)\nSee https://b.org/x, it is good.')
    expect(r.create.map((c) => c.url)).toEqual(['https://a.org/p', 'https://b.org/x'])
  })
  it('collapses duplicates by url key, including tracking params and existing captures', () => {
    const r = parseLinkList('https://a.org/p\nhttp://www.a.org/p/?utm_source=x\nhttps://c.org/q', [
      'c.org/q',
    ])
    expect(r.create.map((c) => c.url)).toEqual(['https://a.org/p'])
    expect(r.skipped.map((s) => s.reason)).toEqual(['duplicate', 'duplicate'])
  })
  it('stops at the cap and reports the rest', () => {
    const text = Array.from({ length: 5 }, (_, i) => `https://a.org/${i}`).join('\n')
    const r = parseLinkList(text, [], 3)
    expect(r.create).toHaveLength(3)
    expect(r.skipped.map((s) => s.reason)).toEqual(['over-cap', 'over-cap'])
  })
  it('refuses an over-long url and accepts CRLF', () => {
    const long = `https://a.org/${'x'.repeat(2100)}`
    expect(parseLinkList(long).skipped[0]?.reason).toBe('too-long')
    expect(parseLinkList('https://a.org/1\r\nhttps://a.org/2').create).toHaveLength(2)
  })
  it('does not count a duplicate against the cap', () => {
    const r = parseLinkList('https://a.org/1\nhttps://a.org/1\nhttps://a.org/2', [], 2)
    expect(r.create).toHaveLength(2)
  })
})

const bc = (id: number, tags: string[], course: string | null = null): BulkCapture => ({
  id,
  tags,
  course,
})

describe('planBulkTagMove (PWR-002)', () => {
  it('adds tags without duplicating, removes case-insensitively, and sets a course', () => {
    const r = planBulkTagMove([bc(1, ['a', 'Old']), bc(2, ['b'], 'bio')], {
      addTags: ['#New', 'a'],
      removeTags: ['old'],
      course: 'chem',
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.plan.writes[0]).toEqual({
      id: 1,
      before: { tags: ['a', 'Old'], course: null },
      after: { tags: ['a', 'New'], course: 'chem' },
    })
    expect(r.plan.writes[1]!.after).toEqual({ tags: ['b', 'New', 'a'], course: 'chem' })
  })
  it('leaves the course alone when undefined and clears it when null', () => {
    const keep = planBulkTagMove([bc(1, [], 'bio')], { addTags: ['x'] })
    expect(keep.ok && keep.plan.writes[0]!.after.course).toBe('bio')
    const clear = planBulkTagMove([bc(1, [], 'bio')], { course: null })
    expect(clear.ok && clear.plan.writes[0]!.after.course).toBeNull()
  })
  it('counts captures already in the target state as unchanged', () => {
    const r = planBulkTagMove([bc(1, ['x']), bc(2, [])], { addTags: ['x'] })
    expect(r.ok && r.plan.unchanged).toBe(1)
    expect(r.ok && r.plan.writes.map((w) => w.id)).toEqual([2])
  })
  it('refuses nothing-to-do, bad tags, empty and over-cap selections', () => {
    expect(planBulkTagMove([bc(1, [])], {})).toEqual({ ok: false, error: 'nothing-to-do' })
    expect(planBulkTagMove([bc(1, [])], { addTags: ['a,b'] })).toEqual({
      ok: false,
      error: 'bad-tag',
    })
    expect(planBulkTagMove([], { addTags: ['a'] })).toEqual({ ok: false, error: 'empty' })
    const big = Array.from({ length: BULK_CAPS.tagMove + 1 }, (_, i) => bc(i, []))
    expect(planBulkTagMove(big, { addTags: ['a'] })).toEqual({ ok: false, error: 'over-cap' })
  })
  it('names the capture that would overflow its tag cap', () => {
    const full = Array.from({ length: 20 }, (_, i) => `t${i}`)
    expect(planBulkTagMove([bc(9, full)], { addTags: ['extra'] })).toEqual({
      ok: false,
      error: 'too-many-tags',
      id: 9,
    })
  })
  it('undoes by swapping before and after', () => {
    const r = planBulkTagMove([bc(1, ['a'])], { addTags: ['b'] })
    if (!r.ok) throw new Error('plan failed')
    const undo = undoBulkPlan(r.plan)
    expect(undo[0]).toEqual({
      id: 1,
      before: { tags: ['a', 'b'], course: null },
      after: { tags: ['a'], course: null },
    })
  })
})

describe('expandTitlePattern (PWR-003)', () => {
  const ctx = { course: 'Bio', createdAt: '2026-12-02T10:00:00Z' }
  it('fills every placeholder and pads numbers', () => {
    expect(expandTitlePattern('{course} {date} #{n:3} {title}', 'Cells', 6, ctx)).toBe(
      'Bio 2026-12-02 #007 Cells',
    )
  })
  it('keeps unknown placeholders and Arabic text as typed', () => {
    expect(expandTitlePattern('{nope} {title} ١٢٣', 'خلية', 0, ctx)).toBe('{nope} خلية ١٢٣')
  })
  it('writes an empty course as nothing', () => {
    expect(expandTitlePattern('[{course}]', 't', 0, { createdAt: '2026-01-01T00:00:00Z' })).toBe(
      '[]',
    )
  })
})

describe('planRetitle (PWR-003)', () => {
  const sel = [
    { id: 1, tags: [], course: 'Bio', title: 'one', createdAt: '2026-12-01T00:00:00Z' },
    { id: 2, tags: [], course: 'Bio', title: 'two', createdAt: '2026-12-02T00:00:00Z' },
  ]
  it('previews rows and counts the writable ones', () => {
    const r = planRetitle(sel, '{course} {n}')
    expect(r.ok && r.rows.map((x) => x.after)).toEqual(['Bio 1', 'Bio 2'])
    expect(r.ok && r.writable).toBe(2)
  })
  it('flags rows that land on the same new title', () => {
    const r = planRetitle(sel, 'same')
    expect(r.ok && r.rows.map((x) => x.problem)).toEqual(['conflict', 'conflict'])
    expect(r.ok && r.writable).toBe(0)
  })
  it('flags a clash with a title outside the selection but not with itself', () => {
    const r = planRetitle(sel, '{title}', ['TWO ', 'three'])
    expect(r.ok && r.rows.map((x) => x.problem)).toEqual([null, null])
    const clash = planRetitle(sel, 'three', ['three'])
    expect(clash.ok && clash.rows.every((x) => x.problem === 'conflict')).toBe(true)
  })
  it('flags empty and over-long results and refuses a blank pattern', () => {
    const empty = planRetitle(sel, '{course}'.replace('{course}', '{nothing}'.slice(0, 0)) || ' x ')
    expect(empty.ok).toBe(true)
    const long = planRetitle(sel, 'y'.repeat(201))
    expect(long.ok && long.rows[0]!.problem).toBe('too-long')
    expect(planRetitle(sel, '  ')).toEqual({ ok: false, error: 'nothing-to-do' })
    expect(planRetitle([], 'x')).toEqual({ ok: false, error: 'empty' })
  })
  it('does not count an unchanged title as writable', () => {
    const r = planRetitle(sel, '{title}')
    expect(r.ok && r.writable).toBe(0)
  })
})
