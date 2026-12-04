import { describe, expect, it } from 'vitest'

import {
  TASK_IMPORT_ROW_CAP,
  applyImportOps,
  commitTaskImport,
  normalizeTitle,
  parseTaskDate,
  previewTaskImport,
  undoImportBatch,
  type ExistingTask,
  type TaskImportPreview,
} from '../src/import/tasks'

const existing: ExistingTask[] = [
  { id: 't1', title: 'Read chapter 4', dueDate: '2027-01-10', minutes: null, course: 'Bio' },
  { id: 't2', title: 'Essay', dueDate: '2027-01-12', minutes: 90, course: null },
  { id: 't3', title: 'Unrelated', dueDate: '2027-02-01', minutes: 15, course: null },
]

const csv = [
  'Title,Due Date,Minutes,Course',
  'Read chapter 4,2027-01-10,45,Bio', // merge, fills minutes
  'essay,2027/01/12,30,', // merge, minutes already set, fills nothing
  'New task,2027-01-15,20,Chem', // create
  ',2027-01-16,10,', // missing title
  'Bad date,15/01/2027,10,', // bad date, not guessed
  'No date,,10,', // missing date
  'New task,2027-01-15,25,Chem', // duplicate in file
  'Lab report,2027-02-30,10,', // not on the calendar
  'Reading,٢٠٢٧-٠١-٢٠,٢٠,', // Arabic-Indic digits, create
].join('\n')

function ok(text = csv, ex = existing): TaskImportPreview {
  const p = previewTaskImport(text, ex)
  if (!p.ok) throw new Error(p.reason)
  return p
}

describe('PLN-174 the preview', () => {
  it('shows create, merge and skip counts and writes nothing', () => {
    const before = JSON.stringify(existing)
    const p = ok()
    expect(p.counts).toEqual({ create: 2, merge: 2, skip: 5 })
    expect(JSON.stringify(existing)).toBe(before)
  })
  it('skips unparseable dates with the row number and never guesses today', () => {
    const p = ok()
    expect(p.skipped).toEqual([
      { row: 5, reason: 'missing-title' },
      { row: 6, reason: 'bad-date' },
      { row: 7, reason: 'missing-date' },
      { row: 8, reason: 'duplicate-in-file' },
      { row: 9, reason: 'bad-date' },
    ])
  })
  it('merges by title (case and spacing folded) and date, and fills only an empty minutes field', () => {
    const p = ok()
    const m1 = p.rows.find((r) => r.row === 2)!
    const m2 = p.rows.find((r) => r.row === 3)!
    expect(m1).toMatchObject({ action: 'merge', mergeInto: 't1', fills: ['minutes'] })
    expect(m2).toMatchObject({ action: 'merge', mergeInto: 't2', fills: [] })
  })
  it('parses Arabic-Indic digits by the same rules', () => {
    const r = ok().rows.find((x) => x.row === 10)!
    expect(r).toMatchObject({ action: 'create', dueDate: '2027-01-20', minutes: 20 })
  })
  it('refuses a file over the cap and names the cap', () => {
    const big = [
      'title,due date',
      ...Array.from({ length: TASK_IMPORT_ROW_CAP + 1 }, (_, i) => `t${i},2027-01-01`),
    ].join('\n')
    expect(previewTaskImport(big, [])).toEqual({ ok: false, reason: 'too-many-rows', cap: 5000 })
    const edge = [
      'title,due date',
      ...Array.from({ length: TASK_IMPORT_ROW_CAP }, (_, i) => `t${i},2027-01-01`),
    ].join('\n')
    expect(previewTaskImport(edge, []).ok).toBe(true)
  })
  it('needs a title column and a non-empty file; an unusable minutes cell is noted, not fatal', () => {
    expect(previewTaskImport('due date\n2027-01-01', [])).toEqual({
      ok: false,
      reason: 'missing-title-column',
    })
    expect(previewTaskImport('', [])).toEqual({ ok: false, reason: 'empty-file' })
    const p = ok('title,due date,minutes\nA,2027-01-01,abc', [])
    expect(p.rows[0]).toMatchObject({ action: 'create', minutes: null, minutesIgnored: true })
  })
  it('date and title helpers', () => {
    expect(parseTaskDate('2027-1-5')).toBe('2027-01-05')
    expect(parseTaskDate('05/01/2027')).toBeNull()
    expect(normalizeTitle('  Read   CHAPTER 4 ')).toBe('read chapter 4')
  })
})

describe('PLN-174 the commit', () => {
  const newId = (row: number) => `n${row}`
  it('needs the counts the user saw', () => {
    const p = ok()
    expect(commitTaskImport(p, { create: 2, merge: 2, skip: 4 }, 'b1', newId, 1)).toEqual({
      ok: false,
      refusal: 'counts-not-confirmed',
    })
  })
  it('builds create ops with the batch label and one fill, and nothing for a no-op merge', () => {
    const p = ok()
    const c = commitTaskImport(p, p.counts, 'b1', newId, 1)
    if (!c.ok) throw new Error('x')
    expect(c.ops.map((o) => o.op)).toEqual(['fill-minutes', 'create', 'create'])
    expect(
      c.ops
        .filter((o) => o.op === 'create')
        .every((o) => (o as { task: ExistingTask }).task.importBatchId === 'b1'),
    ).toBe(true)
    expect(c.batch).toMatchObject({
      id: 'b1',
      rowCount: 4,
      createdIds: ['n4', 'n10'],
      filledIds: ['t1'],
      undoneAt: null,
    })
  })
  it('is one transaction: a failing op leaves every row as it was', () => {
    const p = ok()
    const c = commitTaskImport(p, p.counts, 'b1', newId, 1)
    if (!c.ok) throw new Error('x')
    const poisoned = existing.map((t) => (t.id === 't1' ? { ...t, minutes: 5 } : t))
    const r = applyImportOps(poisoned, c.ops)
    expect(r).toMatchObject({ ok: false, refusal: 'would-overwrite' })
    expect(r.tasks).toEqual(poisoned)
    const gone = applyImportOps(
      existing.filter((t) => t.id !== 't1'),
      c.ops,
    )
    expect(gone).toMatchObject({ ok: false, refusal: 'task-missing' })
    expect(gone.tasks).toHaveLength(2)
    const clash = applyImportOps([...existing, { ...existing[0]!, id: 'n4' }], c.ops)
    expect(clash).toMatchObject({ ok: false, refusal: 'id-taken' })
  })
  it('never overwrites a title, a date or a typed minutes value', () => {
    const p = ok()
    const c = commitTaskImport(p, p.counts, 'b1', newId, 1)
    if (!c.ok) throw new Error('x')
    const r = applyImportOps(existing, c.ops)
    if (!r.ok) throw new Error('x')
    for (const t of existing) {
      const after = r.tasks.find((x) => x.id === t.id)!
      expect(after.title).toBe(t.title)
      expect(after.dueDate).toBe(t.dueDate)
      if (t.minutes !== null) expect(after.minutes).toBe(t.minutes)
    }
    expect(r.tasks.find((x) => x.id === 't1')!.minutes).toBe(45)
  })
})

describe('PLN-174 undo', () => {
  it('removes exactly the batch and restores the filled minutes, touching nothing else', () => {
    const p = ok()
    const c = commitTaskImport(p, p.counts, 'b1', (r) => `n${r}`, 1)
    if (!c.ok) throw new Error('x')
    const applied = applyImportOps(existing, c.ops)
    if (!applied.ok) throw new Error('x')
    const own: ExistingTask = {
      id: 'mine',
      title: 'Typed by hand',
      dueDate: '2027-03-01',
      minutes: 10,
      course: null,
      importBatchId: null,
    }
    const other: ExistingTask = {
      id: 'o1',
      title: 'From another batch',
      dueDate: '2027-03-02',
      minutes: null,
      course: null,
      importBatchId: 'b0',
    }
    const u = undoImportBatch([...applied.tasks, own, other], c.batch, 99)
    expect(u.tasks.map((t) => t.id).sort()).toEqual(['mine', 'o1', 't1', 't2', 't3'])
    expect(u.tasks.find((t) => t.id === 't1')!.minutes).toBeNull()
    expect(u.tasks.find((t) => t.id === 'o1')).toEqual(other)
    expect(u.batch.undoneAt).toBe(99)
    const again = undoImportBatch(u.tasks, u.batch, 120)
    expect(again.tasks).toEqual(u.tasks)
    expect(again.batch.undoneAt).toBe(99)
  })
})
