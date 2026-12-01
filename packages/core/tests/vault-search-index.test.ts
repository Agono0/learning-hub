import { describe, expect, it } from 'vitest'

import {
  COMPACT_THRESHOLD,
  FIELD_RANK,
  FIELD_TAGS,
  REBUILD_FAILURE_LIMIT,
  TOMBSTONE_DAYS,
  addRecord,
  crashReport,
  deleteRecord,
  emptyIndex,
  emptyState,
  indexChecksum,
  indexClearedAudit,
  indexFileEncrypted,
  indexFileFor,
  indexState,
  liveTombstones,
  missingIndexOffer,
  normalizeTerm,
  orphanIndexAtStart,
  outboundFields,
  profileSwitchIsUnload,
  rebuild,
  rebuildAfterFailures,
  rebuildProgress,
  remoteResult,
  restartKeepsSearch,
  search,
  sharedModeIndexOnDisk,
  signOutOrder,
  termsOf,
  tokenWriteRefused,
  truncatedIndexAction,
  unreadableReport,
  vaultDeletion,
  type IndexableRecord,
} from '../src/private-vault/search-index'

const records: IndexableRecord[] = [
  {
    recordId: 'r1',
    title: 'Bank card',
    body: 'the pin for the card is in the safe',
    tags: ['finance'],
  },
  { recordId: 'r2', title: 'Safe combination', body: 'written on the card', tags: ['home'] },
  { recordId: 'r3', title: 'بطاقة البنك', body: 'الرقم السري مكتوب هنا', tags: ['مالية'] },
]

function built() {
  return rebuild(records, 1_000)
}

describe('what search is allowed to see', () => {
  it('sends only a segment id, a token or an epoch', () => {
    const outbound = outboundFields(['segmentId', 'token', 'epoch', 'query', 'q', 'text'])
    expect(outbound.fields).toEqual(['segmentId', 'token', 'epoch'])
    expect(outbound.carriesQuery).toBe(false)
  })

  it('strips the query and the result count from a crash report', () => {
    expect(crashReport('bank card', 7)).toEqual({ query: null, resultCount: null })
  })

  it('assembles results on the device from the local index', () => {
    const hits = search(built(), 'card')
    expect(hits.map((hit) => hit.recordId).sort()).toEqual(['r1', 'r2'])
  })
})

describe('the index is built on the device', () => {
  it('grows as records arrive', () => {
    const one = addRecord(emptyIndex(), records[0])
    expect(one.recordCount).toBe(1)
    const two = addRecord(one, records[1])
    expect(two.recordCount).toBe(2)
    expect(search(two, 'safe').map((hit) => hit.recordId)).toEqual(['r2', 'r1'])
  })

  it('replaces a record rather than duplicating it', () => {
    const index = addRecord(built(), { recordId: 'r1', title: 'Bank card', body: 'moved' })
    expect(index.recordCount).toBe(3)
    expect(search(index, 'pin')).toHaveLength(0)
    expect(search(index, 'moved').map((hit) => hit.recordId)).toEqual(['r1'])
  })

  it('reports progress and an estimate on a rebuild', () => {
    const seen: number[] = []
    rebuild(records, 5, (done) => seen.push(done))
    expect(seen).toEqual([1, 2, 3])
    expect(rebuildProgress(1, 4)).toEqual({ done: 1, total: 4, percent: 25, estimateMs: 6 })
    expect(rebuildProgress(0, 0).percent).toBe(100)
  })

  it('carries a field tag so a title match ranks above a body match', () => {
    const index = built()
    expect(search(index, 'card')[0]).toMatchObject({ recordId: 'r1', field: 'title' })
    expect(FIELD_RANK.title).toBeGreaterThan(FIELD_RANK.tag)
    expect(FIELD_RANK.tag).toBeGreaterThan(FIELD_RANK.body)
    expect(
      search(index, 'card', { fields: ['body'] })
        .map((hit) => hit.recordId)
        .sort(),
    ).toEqual(['r1', 'r2'])
  })

  it('keeps positions for a highlight', () => {
    const hits = search(built(), 'the pin')
    expect(hits[0].recordId).toBe('r1')
    expect(hits[0].positions.length).toBeGreaterThan(0)
  })

  it('limits a result list on request', () => {
    expect(search(built(), 'card', { limit: 1 })).toHaveLength(1)
  })

  it('is encrypted at rest and still searchable after a restart', () => {
    expect(indexFileEncrypted()).toBe(true)
    const offline = addRecord(emptyIndex(), { recordId: 'r9', body: 'offline note' })
    expect(restartKeepsSearch(offline, 'offline')).toEqual({ searchable: true })
  })
})

describe('normalization', () => {
  it('folds case and strips diacritics', () => {
    expect(normalizeTerm('BÁNK')).toBe('bánk'.toLowerCase())
    expect(normalizeTerm('مَكْتُوب')).toBe(normalizeTerm('مكتوب'))
  })

  it('folds alef variants, taa marbuta and yaa', () => {
    expect(normalizeTerm('أحمد')).toBe(normalizeTerm('احمد'))
    expect(normalizeTerm('إبراهيم')).toBe(normalizeTerm('ابراهيم'))
    expect(normalizeTerm('آمن')).toBe(normalizeTerm('امن'))
    expect(normalizeTerm('بطاقة')).toBe(normalizeTerm('بطاقه'))
    expect(normalizeTerm('مصطفى')).toBe(normalizeTerm('مصطفي'))
  })

  it('maps Arabic-Indic and Persian digits to Western digits', () => {
    expect(normalizeTerm('١٢٣')).toBe('123')
    expect(normalizeTerm('۴۵۶')).toBe('456')
  })

  it('finds a record typed with a bare alef from a query with alef hamza', () => {
    const index = addRecord(emptyIndex(), { recordId: 'r5', body: 'احمد' })
    expect(search(index, 'أحمد').map((hit) => hit.recordId)).toEqual(['r5'])
  })

  it('splits text into terms with positions', () => {
    const terms = termsOf('one two one')
    expect([...terms.keys()]).toEqual(['one', 'two'])
    expect(terms.get('one')).toEqual([0, 2])
  })

  it('keeps the three field tags', () => {
    expect([...FIELD_TAGS]).toEqual(['title', 'body', 'tag'])
  })
})

describe('the index on a shared or borrowed device', () => {
  it('is one file per profile and signing out removes it before the key', () => {
    expect(indexFileFor('p1')).not.toBe(indexFileFor('p2'))
    expect(signOutOrder()).toEqual(['file', 'key'])
    expect(indexClearedAudit('p1')).toEqual({
      key: 'vault.index.cleared',
      params: { profile: 'p1' },
    })
  })

  it('keeps nothing on disk in shared mode and unloads on a profile switch', () => {
    expect(sharedModeIndexOnDisk()).toBe(false)
    expect(profileSwitchIsUnload()).toBe(true)
  })

  it('deletes an orphan file whose profile is gone at the next start', () => {
    const orphans = orphanIndexAtStart(['p1'], ['index-p1.bin', 'index-p2.bin', 'other.bin'])
    expect(orphans).toEqual(['index-p2.bin'])
  })
})

describe('deleting a record and the index', () => {
  it('removes its terms in one pass and writes a tombstone', () => {
    const result = deleteRecord(built(), 'r1', 5_000)
    expect(search(result.index, 'pin')).toHaveLength(0)
    expect(result.tombstone).toEqual({ recordId: 'r1', deletedAt: 5_000 })
    expect(result.index.recordCount).toBe(2)
  })

  it('compacts once the removed share passes twenty percent', () => {
    expect(COMPACT_THRESHOLD).toBe(0.2)
    let index = rebuild(
      Array.from({ length: 10 }, (_, n) => ({ recordId: `x${n}`, body: `word${n} filler` })),
      1,
    )
    const first = deleteRecord(index, 'x0', 2)
    expect(first.compacted).toBe(false)
    index = first.index
    const second = deleteRecord(index, 'x1', 3)
    expect(second.compacted).toBe(true)
    expect(second.index.removedEntries).toBe(0)
  })

  it('refuses a later token write for a deleted record', () => {
    const { tombstone } = deleteRecord(built(), 'r1', 1)
    expect(tokenWriteRefused([tombstone], 'r1')).toEqual({ refused: true })
    expect(tokenWriteRefused([tombstone], 'r2')).toEqual({ refused: false })
  })

  it('drops a tombstone after ninety days', () => {
    expect(TOMBSTONE_DAYS).toBe(90)
    const day = 24 * 60 * 60 * 1000
    const tombstones = [{ recordId: 'r1', deletedAt: 0 }]
    expect(liveTombstones(tombstones, 89 * day)).toHaveLength(1)
    expect(liveTombstones(tombstones, 91 * day)).toHaveLength(0)
  })

  it('drops every token row for a deleted vault in one statement', () => {
    expect(vaultDeletion()).toEqual({ statements: 1, clearsDeviceIndexOnOpen: true })
  })
})

describe('when the index is missing or wrong', () => {
  it('is ready when the checksum matches and every record is covered', () => {
    const index = built()
    const state = indexState({
      meta: { recordCount: 3, builtAt: 1, checksum: indexChecksum(index) },
      fileChecksum: indexChecksum(index),
      recordsOnDevice: 3,
    })
    expect(state).toBe('ready')
  })

  it('is missing without metadata and unreadable on a bad checksum', () => {
    expect(indexState({ meta: null, fileChecksum: null, recordsOnDevice: 1 })).toBe('missing')
    expect(
      indexState({
        meta: { recordCount: 3, builtAt: 1, checksum: 'aa' },
        fileChecksum: 'bb',
        recordsOnDevice: 3,
      }),
    ).toBe('unreadable')
  })

  it('is stale when a record arrived that it does not cover', () => {
    const index = built()
    expect(
      indexState({
        meta: { recordCount: 3, builtAt: 1, checksum: indexChecksum(index) },
        fileChecksum: indexChecksum(index),
        recordsOnDevice: 4,
      }),
    ).toBe('stale')
  })

  it('offers a rebuild with an estimate and says results are incomplete', () => {
    const offer = missingIndexOffer(500)
    expect(offer.estimateMs).toBe(1000)
    expect(offer.resultsIncomplete).toBe(true)
    expect(offer.line.params).toEqual({ records: 500 })
  })

  it('marks a result found only by a token lookup as remote', () => {
    expect(remoteResult('r7')).toEqual({ recordId: 'r7', remote: true })
  })

  it('reports an unreadable file once with its size and no content', () => {
    expect(unreadableReport(2048)).toEqual({
      reported: true,
      size: 2048,
      containsContent: false,
      line: { key: 'vault.search.indexUnreadable' },
    })
  })

  it('stops after two failed rebuilds and offers the date list', () => {
    expect(REBUILD_FAILURE_LIMIT).toBe(2)
    expect(rebuildAfterFailures(1)).toEqual({ stop: false, fallback: null })
    expect(rebuildAfterFailures(2)).toEqual({ stop: true, fallback: 'dateList' })
  })

  it('tells no match apart from an incomplete index', () => {
    expect(emptyState(true).key).toBe('vault.search.noMatch')
    expect(emptyState(false).key).toBe('vault.search.incomplete')
  })

  it('rebuilds a truncated file instead of crashing', () => {
    expect(truncatedIndexAction('unreadable')).toBe('rebuild')
    expect(truncatedIndexAction('missing')).toBe('rebuild')
    expect(truncatedIndexAction('ready')).toBe('search')
  })
})
