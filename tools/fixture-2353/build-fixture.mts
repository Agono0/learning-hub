/**
 * Build the #2353 old-shape fixture.
 *
 * Run from a checkout of Agono0/learning-hub at 925a9e955879fc9e283aaba103c3bc0e43ac7974,
 * after `npm ci`:
 *
 *   npx tsx tools/fixture-2353/build-fixture.ts <out.db>
 *
 * The database it writes is the shape the tree has BEFORE `workspace_id` is added to `sources`
 * and its dependents. It cannot be regenerated once that migration lands, which is why it is
 * captured now.
 */
import { mkdirSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { initDb, setDb } from '@learning-hub/db'
import {
  annotationLog,
  exposureEvents,
  highlightTrash,
  highlights,
  pageTextLayers,
  pdfOutline,
  pdfPages,
  readingBookChapters,
  readingBookPages,
  readingBooks,
  readingBookmarks,
  readingOffsets,
  readingPositions,
  readerHighlights,
  sources,
  sq3rSessions,
  deleteSource,
} from '@learning-hub/db'

const out = process.argv[2]
if (!out) throw new Error('usage: build-fixture.ts <out.db>')
mkdirSync(dirname(out), { recursive: true })
rmSync(out, { force: true })

const db = await initDb({ path: out })
setDb(db)

const now = '2026-12-05T06:00:00.000Z'

// 1. Three sources: plain English, Arabic with a combining mark, and one that is deleted below so
//    its source_trash row outlives it.
const [english] = db
  .insert(sources)
  .values({
    kind: 'pdf',
    title: 'Spacing effect, chapter 2',
    url: 'https://example.org/spacing.pdf',
    content:
      'The spacing effect: distributed practice produces better retention than massed practice. ' +
      'Ebbinghaus reported the first systematic measurement in 1885.',
    priority: 80,
    position: 42,
    positionWord: 1180,
    status: 'reading',
    addedAt: now,
    lastReadAt: now,
  })
  .returning()
  .all()

// Arabic with a combining mark (fatha on the beh, shadda on the lam) so a migration that
// normalises text shows up as a byte change.
const [arabic] = db
  .insert(sources)
  .values({
    kind: 'article',
    title: 'أَثَرُ التَّكرارِ المُتَباعِد',
    url: null,
    content:
      'التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ على المدى الطويل، وَقَد وَصَفَ ابنُ خَلدونَ ' +
      'أَثَرَ التَّكرارِ في المُقَدِّمَة.',
    priority: 55,
    position: 0,
    status: 'queued',
    addedAt: now,
    lastReadAt: null,
  })
  .returning()
  .all()

const [toDelete] = db
  .insert(sources)
  .values({
    kind: 'markdown',
    title: 'Scratch notes to be deleted',
    url: null,
    content: 'Notes that will be moved to the source trash by deleteSource().',
    priority: 10,
    position: 100,
    status: 'done',
    addedAt: now,
    lastReadAt: now,
  })
  .returning()
  .all()

// 2. Highlights on two sources.
db.insert(highlights)
  .values([
    {
      sourceId: english!.id,
      text: 'distributed practice produces better retention than massed practice',
      note: 'the claim the chapter is built on',
      triaged: 1,
      cardId: null,
      strength: 0.72,
      lastReviewedAt: now,
      lastShownOn: '2026-12-04',
      snoozedUntil: null,
      createdAt: now,
    },
    {
      sourceId: english!.id,
      text: 'Ebbinghaus reported the first systematic measurement in 1885',
      note: null,
      triaged: 0,
      cardId: null,
      strength: 0.5,
      lastReviewedAt: null,
      lastShownOn: null,
      snoozedUntil: '2026-12-12',
      createdAt: now,
    },
    {
      sourceId: arabic!.id,
      text: 'التَّكرارُ المُتَباعِدُ يُحسِّنُ الاستدعاءَ',
      note: 'مُلاحَظة',
      triaged: 0,
      cardId: null,
      strength: 0.4,
      lastReviewedAt: null,
      lastShownOn: null,
      snoozedUntil: null,
      createdAt: now,
    },
  ])
  .run()

// 3. One SQ3R session.
db.insert(sq3rSessions)
  .values({
    sourceId: english!.id,
    surveyHeadings: ['The spacing effect', 'Massed versus distributed'],
    questions: [
      { id: 'q1', question: 'What is the spacing effect?', answer: 'Better retention from distributed practice.' },
    ],
    reciteNotes: 'Say the definition out loud, then the Ebbinghaus date.',
    completedSteps: ['survey', 'question'],
    updatedAt: now,
  })
  .run()

// 4. PDF pages, outline and a reader highlight for the PDF source.
db.insert(pdfPages)
  .values([
    { documentId: english!.id, page: 1, text: 'The spacing effect', boxesJson: '[]', hasText: 1, confidence: 1, state: 'text', updatedAt: now },
    { documentId: english!.id, page: 2, text: 'Massed versus distributed practice', boxesJson: '[]', hasText: 1, confidence: 1, state: 'text', updatedAt: now },
  ])
  .run()

db.insert(pdfOutline)
  .values({
    documentId: english!.id,
    nodesJson: JSON.stringify([{ title: 'The spacing effect', page: 1, children: [] }]),
    pageCount: 2,
    extractedAt: now,
  })
  .run()

db.insert(readerHighlights)
  .values({
    highlightKey: 'rh-2353-1',
    sourceId: english!.id,
    blockPath: 'p1.b0',
    blockHash: 'hash-2353-1',
    quote: 'distributed practice',
    anchorJson: '{"page":1,"rects":[]}',
    color: 'yellow',
    note: null,
    page: 1,
    rectsJson: '[]',
    status: 'ok',
    authorId: 'local',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    mergedInto: null,
  })
  .run()

// 5. Reading position and bookmark.
db.insert(readingPositions)
  .values({
    documentId: english!.id,
    actorId: 'local',
    page: 2,
    fraction: 0.35,
    pageCount: 2,
    mode: 'scroll',
    updatedAt: now,
  })
  .run()

db.insert(readingBookmarks)
  .values({
    bookmarkKey: 'bm-2353-1',
    documentId: english!.id,
    page: 2,
    fraction: 0.35,
    label: 'where the comparison starts',
    authorId: 'local',
    createdAt: now,
    deletedAt: null,
  })
  .run()

// 6. An imported book with one chapter.
db.insert(readingBooks)
  .values({ sourceId: arabic!.id, direction: null, importedAt: now, updatedAt: now })
  .run()

db.insert(readingBookChapters)
  .values({
    sourceId: arabic!.id,
    ordinal: 0,
    spineId: 'ch1',
    title: 'المُقَدِّمَة',
    markdown: '# المُقَدِّمَة\n\nالتَّكرارُ المُتَباعِد.',
    sections: null,
    depth: 0,
  })
  .run()

// 7. Exposure events: one tied to a source, one with no source at all (the column is nullable).
db.insert(exposureEvents)
  .values([
    {
      token: 'spacing',
      normalized: 'spacing',
      sourceType: 'reading',
      sourceId: english!.id,
      contextSnippet: 'The spacing effect',
      createdAt: now,
    },
    {
      token: 'ebbinghaus',
      normalized: 'ebbinghaus',
      sourceType: 'reading',
      sourceId: null,
      contextSnippet: null,
      createdAt: now,
    },
  ])
  .run()


// 9. The remaining dependents, so the fixture covers all sixteen rather than eleven.
db.insert(annotationLog)
  .values([
    { annotationId: 1, sourceId: english!.id, at: now, field: 'note', before: null, after: 'the claim the chapter is built on', size: 33 },
    { annotationId: 1, sourceId: english!.id, at: now, field: 'triaged', before: '0', after: '1', size: 1 },
  ])
  .run()

db.insert(highlightTrash)
  .values({
    sourceId: english!.id,
    rowJson: JSON.stringify({ id: 99, sourceId: english!.id, text: 'a highlight the reader deleted' }),
    deletedAt: now,
    expiresAt: '2027-01-04T06:00:00.000Z',
  })
  .run()

db.insert(readingBookPages)
  .values({
    sourceId: arabic!.id,
    ordinal: 0,
    href: 'page-1.png',
    mediaType: 'image/png',
    byteLength: 68,
    dataBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    textLayer: 'التَّكرارُ المُتَباعِد',
  })
  .run()

db.insert(readingOffsets)
  .values({ sourceId: english!.id, ordinal: 1, charOffset: 1180, percent: 42, device: 'fixture', updatedAt: now })
  .run()

db.insert(pageTextLayers)
  .values({
    pageId: `${english!.id}:1`,
    kind: 'native',
    text: 'The spacing effect',
    boxesJson: '[]',
    revision: 0,
    staleAtMs: null,
    modelVersion: null,
    confidence: 1,
    rtl: 0,
    createdAt: now,
  })
  .run()

// 8. Delete the third source through the app's own path, so the trash snapshot is written by the
//    real code rather than by hand.
deleteSource(toDelete!.id, { now: new Date(now) })

console.log('wrote', out)
