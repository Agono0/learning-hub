import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createNote,
  deleteJournalEntry,
  deleteNote,
  getJournalEntry,
  getNoteDetail,
  initDb,
  journalEntries,
  linkNoteBulletCard,
  listJournalEntries,
  listJournalEntriesSince,
  listNotes,
  noteBullets,
  noteLinks,
  notes,
  setDb,
  setJournalAiInsight,
  updateNote,
  upsertJournalEntry,
  xpEvents,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'lh-notes-journal-'))
  db = await initDb({ path: join(tmp, 'notes-journal.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(noteBullets).run()
  db.delete(noteLinks).run()
  db.delete(notes).run()
  db.delete(journalEntries).run()
  db.delete(xpEvents).run()
})

afterAll(() => {
  try {
    ;(db as unknown as { close?: () => void }).close?.()
  } catch {
    /* ignore */
  }
})

describe('Notes repository (B1)', () => {
  it('creates notes, extracts wikilinks to existing notes, and parses bullet outlines', () => {
    // 1. Create target note first
    const target = createNote({ workspaceId: null }, { title: 'Neuroplasticity' }, { db })
    expect(target.note.id).toBeDefined()

    // 2. Create linking note with wikilink and bullets
    const content =
      'Overview of [[Neuroplasticity]] mechanisms:\n- Synaptic potentiation\n- Dendritic spine growth'
    const source = createNote({ workspaceId: null }, { title: 'Brain Plasticity', content }, { db })

    expect(source.links).toHaveLength(1)
    expect(source.links[0]).toEqual({ target: 'Neuroplasticity', noteId: target.note.id })
    expect(source.bulletsCount).toBe(2)

    // 3. Inspect target note detail to verify backlinks
    const targetDetail = getNoteDetail(target.note.id, { db })
    expect(targetDetail).toBeDefined()
    expect(targetDetail?.backlinks).toHaveLength(1)
    expect(targetDetail?.backlinks[0]!.fromTitle).toBe('Brain Plasticity')
  })

  it('lists notes with search query filtering', () => {
    createNote(
      { workspaceId: null },
      { title: 'Calculus I', content: 'Derivatives and integrals' },
      { db },
    )
    createNote(
      { workspaceId: null },
      { title: 'Linear Algebra', content: 'Vectors and matrices' },
      { db },
    )
    createNote(
      { workspaceId: null },
      { title: 'Quantum Mechanics', content: 'Wavefunctions' },
      { db },
    )

    const mathSearch = listNotes({ query: 'calculus', db })
    expect(mathSearch).toHaveLength(1)
    expect(mathSearch[0]!.title).toBe('Calculus I')

    const matrixSearch = listNotes({ query: 'matrices', db })
    expect(matrixSearch).toHaveLength(1)
    expect(matrixSearch[0]!.title).toBe('Linear Algebra')

    const all = listNotes({ db })
    expect(all).toHaveLength(3)
  })

  it('updates notes and synchronizes bullet outlines with diffing plan', () => {
    const created = createNote(
      { workspaceId: null },
      {
        title: 'Draft',
        content: '- First point\n- Second point',
      },
      { db },
    )

    const updated = updateNote(
      { workspaceId: null },
      created.note.id,
      {
        content: '- First point (updated)\n- Second point\n- Third point added',
      },
      { db },
    )

    expect(updated.note?.content).toContain('Third point added')
    expect(updated.bulletsPlan.updated).toBe(1)
    expect(updated.bulletsPlan.created).toBe(1)
    expect(updated.bulletsPlan.removed).toBe(0)
  })

  it('deletes notes and cascade-deletes bullets and links', () => {
    const target = createNote({ workspaceId: null }, { title: 'Target' }, { db })
    const source = createNote(
      { workspaceId: null },
      { title: 'Source', content: 'Links to [[Target]]\n- A bullet' },
      { db },
    )

    const ok = deleteNote(source.note.id, { db })
    expect(ok).toBe(true)

    expect(getNoteDetail(source.note.id, { db })).toBeNull()
    const targetDetail = getNoteDetail(target.note.id, { db })
    expect(targetDetail?.backlinks).toHaveLength(0)
  })

  it('links note bullets to flashcards', () => {
    const created = createNote(
      { workspaceId: null },
      { title: 'Study', content: '- An important fact' },
      { db },
    )
    const detail = getNoteDetail(created.note.id, { db })
    const bulletId = detail!.bullets[0]!.id

    const linked = linkNoteBulletCard(bulletId, 999, { db })
    expect(linked).toBe(true)

    const updatedDetail = getNoteDetail(created.note.id, { db })
    expect(updatedDetail!.bullets[0]!.cardId).toBe(999)
  })
})

describe('Journal repository (B1)', () => {
  it('upserts journal entries, awarding XP only on first creation of the day', () => {
    // First creation -> awards XP
    const res1 = upsertJournalEntry(
      {
        date: '2026-11-09',
        mood: 4,
        smallWins: 'Completed master plan commit',
      },
      { db },
    )
    expect(res1.created).toBe(true)
    expect(res1.xpAwarded).toBe(15)

    // Repeat write -> updates without duplicate XP
    const res2 = upsertJournalEntry(
      {
        date: '2026-11-09',
        mood: 5,
        smallWins: 'Completed master plan commit and shipped feature',
      },
      { db },
    )
    expect(res2.created).toBe(false)
    expect(res2.xpAwarded).toBe(0)
    expect(res2.entry.mood).toBe(5)
    expect(res2.entry.smallWins).toContain('shipped feature')
  })

  it('rolls back the journal row when the XP award throws', async () => {
    const xp = await import('../src/repos/xp')
    const spy = vi.spyOn(xp, 'awardXp').mockImplementationOnce(() => {
      throw new Error('xp unavailable')
    })
    expect(() => upsertJournalEntry({ date: '2026-11-10', smallWins: 'a' }, { db })).toThrow(
      'xp unavailable',
    )
    spy.mockRestore()
    expect(getJournalEntry('2026-11-10', { db })).toBeNull()
    const retry = upsertJournalEntry({ date: '2026-11-10', smallWins: 'a' }, { db })
    expect(retry.created).toBe(true)
    expect(retry.xpAwarded).toBe(15)
  })

  it('deleteJournalEntry removes the row, keeps XP and records a tombstone', () => {
    upsertJournalEntry({ date: '2026-11-11', smallWins: 'a' }, { db })
    expect(deleteJournalEntry('2026-11-11', { db })).toEqual({ deleted: true })
    expect(getJournalEntry('2026-11-11', { db })).toBeNull()
    expect(deleteJournalEntry('2026-11-11', { db })).toEqual({ deleted: false })
    expect(db.select().from(xpEvents).all()).toHaveLength(1)
    const tomb = db.$client
      .prepare('SELECT COUNT(*) AS n FROM sync_tombstones WHERE table_name = ? AND record_key = ?')
      .get('journal_entries', 'date:2026-11-11:owner:default:type:') as { n: number }
    expect(tomb.n).toBe(1)
  })

  it('a second person on the same day earns the day too (#7775)', () => {
    const first = upsertJournalEntry({ date: '2026-11-13', smallWins: 'a' }, { db })
    expect(first.xpAwarded).toBe(15)
    // The award was keyed on the date alone, so this second write was paid nothing even though it is a
    // different person's first entry for the day.
    const second = upsertJournalEntry(
      { date: '2026-11-13', smallWins: 'b', userId: 'member-1' },
      { db },
    )
    expect(second.created).toBe(true)
    expect(second.xpAwarded).toBe(15)
    expect(db.select().from(xpEvents).all()).toHaveLength(2)
  })

  it("one person's delete does not suppress another person's award (#7775)", () => {
    upsertJournalEntry({ date: '2026-11-14', smallWins: 'a' }, { db })
    expect(deleteJournalEntry('2026-11-14', { db })).toEqual({ deleted: true })
    const other = upsertJournalEntry(
      { date: '2026-11-14', smallWins: 'b', userId: 'member-1' },
      { db },
    )
    expect(other.created).toBe(true)
    expect(other.xpAwarded).toBe(15)
  })

  it('rewrite after delete pays 0', () => {
    upsertJournalEntry({ date: '2026-11-12', smallWins: 'a' }, { db })
    deleteJournalEntry('2026-11-12', { db })
    const again = upsertJournalEntry({ date: '2026-11-12', smallWins: 'b' }, { db })
    expect(again.created).toBe(true)
    expect(again.xpAwarded).toBe(0)
    expect(db.select().from(xpEvents).all()).toHaveLength(1)
  })

  it('queries entries in date range and retrieves single entry by day key', () => {
    upsertJournalEntry({ date: '2026-11-01', mood: 3 }, { db })
    upsertJournalEntry({ date: '2026-11-02', mood: 4 }, { db })
    upsertJournalEntry({ date: '2026-11-03', mood: 5 }, { db })

    const range = listJournalEntries({ from: '2026-11-01', to: '2026-11-02', db })
    expect(range).toHaveLength(2)
    expect(range[0]!.date).toBe('2026-11-02')

    const single = getJournalEntry('2026-11-03', { db })
    expect(single?.mood).toBe(5)

    const missing = getJournalEntry('2026-11-04', { db })
    expect(missing).toBeNull()

    const since = listJournalEntriesSince('2026-11-02', { db })
    expect(since.map((e) => e.date)).toEqual(['2026-11-02', '2026-11-03'])
  })

  it('sets AI reflection insights on existing or unjournaled dates', () => {
    const entry = setJournalAiInsight(
      '2026-11-09',
      'Consistent focus observed across deep work blocks.',
      { db },
    )
    expect(entry.aiInsight).toContain('Consistent focus')

    const readBack = getJournalEntry('2026-11-09', { db })
    expect(readBack?.aiInsight).toContain('Consistent focus')
  })
})
