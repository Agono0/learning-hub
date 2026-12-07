/** ZNE-005 note links on the ink regions repository (section 6 slice S6-T). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMigrationContext } from '../src/migrations'
import { inkRegionsMigration } from '../src/migrations/673-ink-regions'
import { getRawDb, initDb, inkRegionsRepo, setDb } from '../src/index'
import { createNote, deleteNote } from '../src/repos/notes'

const now = new Date('2026-12-04T09:00:00Z')
const base = { ownerType: 'page', ownerId: 'ink-main' }
let noteA = ''
let noteB = ''

beforeEach(async () => {
  const db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'ink-links-')), 'db.sqlite') })
  setDb(db)
  inkRegionsMigration.up(createMigrationContext(getRawDb()))
  inkRegionsRepo.saveRegionChecked(
    {
      ...base,
      authorId: 'u1',
      draft: { id: 'r1', page: 0, label: 'Diagram', rect: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } },
    },
    { now },
  )
  noteA = String(createNote({ workspaceId: null }, { title: 'Membrane' }).note.id)
  noteB = String(createNote({ workspaceId: null }, { title: 'Osmosis' }).note.id)
})

const link = (noteId: string, regionId = 'r1') =>
  inkRegionsRepo.linkRegionToNote({ ...base, page: 0, regionId, noteId }, { now })

describe('region to note links', () => {
  it('links, is idempotent, and lists from the note side', () => {
    expect(link(noteA)).toMatchObject({ ok: true, region: { noteIds: [noteA] } })
    expect(link(noteA)).toMatchObject({ ok: true, region: { noteIds: [noteA] } })
    expect(link(noteB)).toMatchObject({ ok: true, region: { noteIds: [noteA, noteB] } })
    expect(inkRegionsRepo.listRegionsForNote(noteA).map((r) => r.region.id)).toEqual(['r1'])
    expect(inkRegionsRepo.listRegionsForNote('999999')).toEqual([])
  })

  it('refuses a missing note, a bad id and a missing region', () => {
    expect(link('424242')).toEqual({ ok: false, error: 'note_not_found' })
    expect(link('abc')).toEqual({ ok: false, error: 'bad_note_id' })
    expect(link(noteA, 'nope')).toEqual({ ok: false, error: 'not-found' })
  })

  it('unlinks, and unlinking what is not linked changes nothing', () => {
    link(noteA)
    const gone = inkRegionsRepo.unlinkRegionFromNote(
      { ...base, page: 0, regionId: 'r1', noteId: noteA },
      { now },
    )
    expect(gone).toMatchObject({ ok: true, region: { noteIds: [] } })
    expect(
      inkRegionsRepo.unlinkRegionFromNote({ ...base, page: 0, regionId: 'r1', noteId: noteA }),
    ).toMatchObject({ ok: true, region: { noteIds: [] } })
  })

  it('a deleted note leaves no dead link after the next read', () => {
    link(noteA)
    link(noteB)
    deleteNote(Number(noteA))
    const regions = inkRegionsRepo.pruneDeadNoteLinks('page', 'ink-main', 0, { now })
    expect(regions[0]!.noteIds).toEqual([noteB])
    expect(inkRegionsRepo.listRegions('page', 'ink-main', 0)[0]!.noteIds).toEqual([noteB])
  })

  it('a removed region does not accept links and is not listed for the note', () => {
    link(noteA)
    inkRegionsRepo.removeRegion('page', 'ink-main', 0, 'r1', { now })
    expect(link(noteB)).toEqual({ ok: false, error: 'not-found' })
    expect(inkRegionsRepo.listRegionsForNote(noteA)).toEqual([])
  })
})
