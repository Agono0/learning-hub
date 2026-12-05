/**
 * Unit T7 (ambient and resurface): the three surfaces' view-models, over the real rules.
 * Room scene with a removed sound pack, excerpt create / cite / export, resume conflict, and the
 * ambient face.
 */
import { describe, expect, it } from 'vitest'
import { ambientFace, type AmbientFaceInput } from '../src/ambient/face'
import { blockEnds, hostPicks, roomView } from '../src/ambient/room-view'
import { clockSettingsSchema } from '../src/ambient/clock'
import {
  EMPTY_LIBRARY,
  addExcerpt,
  collect,
  commentOn,
  counts,
  exportAs,
  find,
  makeCollection,
  moveWithin,
  stale,
  tagExcerpt,
  upsertSource,
} from '../src/excerpts/library'
import {
  EMPTY_SHELF,
  continueFor,
  dismissCard,
  historyText,
  historyView,
  openDocument,
  openingFor,
  queueSave,
  setFinished,
  setHistoryOn,
} from '../src/resume/library'

const SOURCE_TEXT =
  'The spacing effect is the finding that learning is better when study is spread out. ' +
  'Retrieval practice strengthens memory more than rereading does.'

describe('room scene and the sound pack (AMB-804, AMB-806)', () => {
  const room = { sceneRef: 'rain', pendingSceneRef: null }
  const link = { attempt: 0, userLeft: false, roomClosedWhileOffline: false }

  it('draws the host scene when the pack is installed and the synthesized fallback when it was removed', () => {
    const withPack = roomView({
      room,
      installedSceneIds: ['rain'],
      localOverride: null,
      connection: link,
    })
    expect(withPack.scene.source).toBe('host-scene')
    const removed = roomView({ room, installedSceneIds: [], localOverride: null, connection: link })
    expect(removed.scene).toMatchObject({ sceneRef: 'rain', source: 'synthesized-fallback' })
  })

  it("a participant's own choice wins and is never reported to the room", () => {
    const view = roomView({
      room,
      installedSceneIds: [],
      localOverride: 'forest',
      connection: link,
    })
    expect(view.scene).toMatchObject({
      sceneRef: 'forest',
      source: 'local-override',
      reportedToRoom: false,
    })
  })

  it('a host change mid block waits for the block to end', () => {
    const mid = hostPicks(room, 'night', true)
    expect(mid.appliesNow).toBe(false)
    expect(mid.room.sceneRef).toBe('rain')
    expect(blockEnds(mid.room).sceneRef).toBe('night')
  })

  it('a dropped connection backs off, gives up to a manual retry after six, and never rejoins a left room', () => {
    const delays = [0, 1, 2, 3].map(
      (attempt) =>
        roomView({
          room,
          installedSceneIds: [],
          localOverride: null,
          connection: { ...link, attempt },
        }).connection.delayMs,
    )
    expect(delays).toEqual([1000, 2000, 4000, 8000])
    expect(
      roomView({
        room,
        installedSceneIds: [],
        localOverride: null,
        connection: { ...link, attempt: 6 },
      }).connection.action,
    ).toBe('manual-retry')
    expect(
      roomView({
        room,
        installedSceneIds: [],
        localOverride: null,
        connection: { ...link, userLeft: true },
      }).connection.action,
    ).toBe('stay-out')
    expect(
      roomView({
        room,
        installedSceneIds: [],
        localOverride: null,
        connection: { ...link, roomClosedWhileOffline: true },
      }).personal.timer,
    ).toBe('independent')
  })
})

describe('excerpt create, cite and export (EXC rules)', () => {
  const meta = { title: 'Learning Science', author: 'Ada Reed', year: '2021' }
  const lib0 = upsertSource(EMPTY_LIBRARY, { id: 'src-1', meta, text: SOURCE_TEXT })

  it('creates an excerpt from a selection with a citation and a length note', () => {
    const added = addExcerpt(lib0, {
      id: 'x1',
      sourceId: 'src-1',
      start: 0,
      end: 83,
      pageLabel: 'p. 4',
      now: 1,
      dayKey: '2026-12-03',
    })
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(added.citation.plain).toBe('Learning Science, Ada Reed, 2021, p. 4')
    expect(added.citation.missing).toEqual([])
    expect(added.length.show).toBe(false)
    expect(added.library.excerpts[0]!.excerpt.text.startsWith('The spacing effect')).toBe(true)
  })

  it('refuses an empty, bad or too long selection and says which', () => {
    expect(
      addExcerpt(lib0, { id: 'x', sourceId: 'src-1', start: 5, end: 5, now: 1, dayKey: 'd' }),
    ).toMatchObject({ ok: false, reason: 'badRange' })
    expect(
      addExcerpt(lib0, { id: 'x', sourceId: 'src-1', start: 0, end: 9999, now: 1, dayKey: 'd' }),
    ).toMatchObject({ ok: false, reason: 'badRange' })
    expect(
      addExcerpt(lib0, { id: 'x', sourceId: 'nope', start: 0, end: 4, now: 1, dayKey: 'd' }),
    ).toMatchObject({ ok: false })
    const long = upsertSource(EMPTY_LIBRARY, { id: 'big', meta, text: 'word '.repeat(600) })
    expect(
      addExcerpt(long, { id: 'x', sourceId: 'big', start: 0, end: 2500, now: 1, dayKey: 'd' }),
    ).toMatchObject({ ok: false, reason: 'tooLong' })
  })

  it('exports a collection in its order, with comments and without private tags', () => {
    let lib = lib0
    for (const [id, start, end] of [
      ['a', 0, 83],
      ['b', 84, 148],
    ] as const) {
      const r = addExcerpt(lib, {
        id,
        sourceId: 'src-1',
        start,
        end,
        pageLabel: 'p. 4',
        now: 1,
        dayKey: '2026-12-03',
      })
      if (r.ok) lib = r.library
    }
    lib = commentOn(lib, 'a', 'Core claim')
    lib = tagExcerpt(lib, 'a', ['memory', 'private:draft'])
    lib = makeCollection(lib, 'c1', 'Week 1 notes')
    lib = collect(lib, 'c1', 'a')
    lib = collect(lib, 'c1', 'b')
    lib = moveWithin(lib, 'c1', 'b', 0)
    expect(counts(lib)).toEqual({ c1: 2 })
    const out = exportAs(lib, 'c1', { format: 'markdown', includeComments: true })!
    expect(out.name).toBe('Week-1-notes.md')
    expect(out.text.indexOf('Retrieval practice')).toBeLessThan(
      out.text.indexOf('The spacing effect'),
    )
    expect(out.text).toContain('Core claim')
    expect(out.text).toContain('#memory')
    expect(out.text).not.toContain('private')
    expect(find(lib, { text: 'core claim' }).map((e) => e.excerpt.id)).toEqual(['a'])
    expect(find(lib, { tag: 'memory' })).toHaveLength(1)
  })

  it('tells an edited source from an intact one', () => {
    const added = addExcerpt(lib0, {
      id: 'x1',
      sourceId: 'src-1',
      start: 0,
      end: 83,
      now: 1,
      dayKey: 'd',
    })
    if (!added.ok) throw new Error('setup')
    expect(stale(added.library, 'x1')?.state).toBe('intact')
    const moved = upsertSource(added.library, {
      id: 'src-1',
      meta,
      text: `Preface. ${SOURCE_TEXT}`,
    })
    expect(stale(moved, 'x1')?.state).toBe('moved')
    const gone = upsertSource(added.library, {
      id: 'src-1',
      meta,
      text: 'Nothing like it any more.',
    })
    expect(stale(gone, 'x1')?.state).toBe('orphan')
  })
})

describe('resume conflict and the continue card (RSM-001, 005, 006, 008)', () => {
  const doc = {
    id: 'book-1',
    title: 'Learning Science',
    percent: 40,
    openedAt: '2026-12-03T08:00:00.000Z',
  }

  it('opens at the newest save and asks when the newer one is far behind the other device', () => {
    let shelf = openDocument(EMPTY_SHELF, doc, doc.openedAt)
    shelf = queueSave(shelf, 'book-1', {
      deviceId: 'phone',
      percent: 10,
      updatedAt: '2026-12-03T09:00:00.000Z',
    })
    shelf = queueSave(shelf, 'book-1', {
      deviceId: 'phone',
      percent: 12,
      updatedAt: '2026-12-03T09:05:00.000Z',
    })
    const other = { deviceId: 'laptop', percent: 60, updatedAt: '2026-12-03T08:30:00.000Z' }
    const opening = openingFor(shelf, 'book-1', '', null, other)!
    expect(opening.merge?.prompt).toBe(true)
    expect(opening.merge?.from).toBe('phone')
    expect(opening.merge?.percent).toBe(12)
    expect(opening.merge?.other).toEqual({ deviceId: 'laptop', percent: 60 })
  })

  it('jumps without asking when the gap is small, and says estimated when the anchor is lost', () => {
    const shelf = openDocument(EMPTY_SHELF, doc, doc.openedAt)
    const near = openingFor(shelf, 'book-1', '', null, {
      deviceId: 'laptop',
      percent: 45,
      updatedAt: '2026-12-03T09:00:00.000Z',
    })!
    expect(near.merge?.prompt).toBe(false)
    expect(near.merge?.percent).toBe(45)
    const lost = openingFor(
      shelf,
      'book-1',
      'different text now',
      {
        start: 5,
        end: 25,
        quote: 'a passage that left',
        prefix: '',
        suffix: '',
        version: 1,
      } as never,
      null,
    )!
    expect(lost.point.estimated).toBe(true)
  })

  it('finished documents leave the continue card and reopening resets nothing', () => {
    let shelf = openDocument(EMPTY_SHELF, doc, doc.openedAt)
    expect(continueFor(shelf, '2026-12-03', false)?.documentId).toBe('book-1')
    shelf = setFinished(shelf, 'book-1', true, '2026-12-03T10:00:00.000Z')
    expect(continueFor(shelf, '2026-12-03', false)).toBeNull()
    shelf = setFinished(shelf, 'book-1', false, '2026-12-03T11:00:00.000Z')
    expect(continueFor(shelf, '2026-12-03', false)?.percent).toBe(40)
    expect(continueFor(dismissCard(shelf, 'book-1', '2026-12-03'), '2026-12-03', false)).toBeNull()
    expect(continueFor(shelf, '2026-12-03', true)).toBeNull()
  })

  it('records history only while it is on, and exports it', () => {
    const on = openDocument(EMPTY_SHELF, doc, doc.openedAt)
    expect(historyView(on, 'learning')).toHaveLength(1)
    expect(historyText(on)).toBe('2026-12-03 · Learning Science')
    const off = openDocument(setHistoryOn(EMPTY_SHELF, false), doc, doc.openedAt)
    expect(off.history).toEqual([])
    expect(off.recent).toHaveLength(1)
  })
})

describe('the ambient face', () => {
  const base: AmbientFaceInput = {
    now: new Date('2026-12-03T23:30:00Z'),
    locale: 'en',
    direction: 'ltr',
    timeZone: 'UTC',
    clock: clockSettingsSchema.parse({ hourFormat: 'h24' }),
    viewportPx: 1000,
    sources: [
      { source: 'clock', enabled: true },
      { source: 'timer', enabled: true, text: '24:10' },
      { source: 'note', enabled: true, text: 'unused' },
      { source: 'task', enabled: true, text: '' },
    ],
    notes: [{ text: 'Retrieve before you reread.' }, { text: 'Private thought', private: true }],
    day: '2026-12-03',
    elapsedMs: 0,
    sharedSpace: true,
    paused: false,
    dimLevel: 0.5,
    keepAwake: false,
    idleMs: 0,
    minutesOfDay: 23 * 60 + 30,
    clockColor: [235, 235, 235],
    surfaceColor: [30, 30, 40],
    reducedMotion: false,
    hidden: false,
    lowBattery: false,
    motion: 'fade',
    motionMs: 900,
    sessionRunning: true,
    offline: false,
    cachedData: true,
    firstUse: false,
    themeLoaded: true,
  }

  it('draws the clock, skips empty sources, hides a private note in a shared space, and dims at night', () => {
    const face = ambientFace(base)
    expect(face.clock.time).toContain('23:30')
    expect(face.sources.map((s) => s.source)).toEqual(['timer', 'note'])
    expect(face.note).toBe('Retrieve before you reread.')
    expect(face.dim.level).toBeCloseTo(0.5)
    expect(face.motion).toMatchObject({ animate: true, kind: 'fade' })
  })

  it('stops motion for reduced motion on a pulse, and never dims while a session keeps the screen awake', () => {
    expect(
      ambientFace({ ...base, motion: 'pulse', motionMs: 6000, reducedMotion: true }).motion,
    ).toEqual({ animate: false, reason: 'reduced-motion' })
    expect(ambientFace({ ...base, keepAwake: true }).dim.level).toBe(0)
  })

  it('falls back to the clock alone, with an offline line and the first-use hint, when nothing is set up', () => {
    const face = ambientFace({
      ...base,
      sources: [{ source: 'clock', enabled: true }],
      sessionRunning: false,
      offline: true,
      cachedData: false,
      firstUse: true,
    })
    expect(face.fallback).toBe('clock-only')
    expect(face.empty.sources).toEqual(['clock'])
    expect(face.empty.offlineNoteKey).toBe('ambient.offline.note')
    expect(face.empty.hintKey).toBe('ambient.hint.change-scene')
    expect(face.empty.callToAction).toBe(false)
  })

  it('snaps after a clock jump and mirrors the drift for right-to-left', () => {
    expect(ambientFace({ ...base, previousMs: base.now.getTime() - 10 * 60_000 }).clockSnap).toBe(
      true,
    )
    expect(ambientFace({ ...base, previousMs: base.now.getTime() - 1000 }).clockSnap).toBe(false)
    expect(ambientFace({ ...base, direction: 'rtl' }).driftSign).toBe(-1)
  })
})
