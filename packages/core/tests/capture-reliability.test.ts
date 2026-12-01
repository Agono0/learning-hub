import { describe, expect, it } from 'vitest'
import {
  CAPTURE_FAILURE_CODES,
  CAPTURE_FAILURES,
  CAPTURE_STAGES,
  DRAIN_PER_MINUTE,
  IDEMPOTENCY_TTL_DAYS,
  MERGE_CONFIRM_UNDO_MS,
  MERGE_WINDOW_MS,
  PARK_AFTER_FAILURES,
  STALE_QUEUE_DAYS,
  STORAGE_FLOOR_BYTES,
  SUPPORTED_MINOR_BEHIND,
  attachmentFailure,
  automaticRetry,
  blockedState,
  canMerge,
  captureTransaction,
  checkVersion,
  defaultedFields,
  destinationFallback,
  drainBudget,
  duplicateSentences,
  failureFor,
  guardCapture,
  heldQueueLine,
  inputId,
  isCaptureFailureCode,
  isExpired,
  isInputId,
  itemCount,
  manualRetryToFront,
  mergeCaptures,
  mergeNotice,
  minimumSupported,
  missingSentences,
  orderedQueue,
  parseVersion,
  reconcile,
  recordExpiry,
  recordFailure,
  repeatOutcome,
  retriesWhenFree,
  retryId,
  staleQueuePrompt,
  summaryTemplate,
  undoMerge,
  type CaptureVersion,
  type IdempotencyRecord,
  type QueueEntry,
  type QueuedCapture,
  type StagedItem,
} from '../src/capture'

const T0 = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

const draft: StagedItem = { id: 'item-1', body: 'Body', attachments: 0, enrichment: 'pending' }

const version = (over: Partial<CaptureVersion> = {}): CaptureVersion => ({
  itemId: 'i1',
  url: 'https://x.test/a',
  body: 'First body',
  tags: ['a'],
  note: null,
  capturedAt: T0,
  source: 'device-a',
  ...over,
})

const queueEntry = (id: string, over: Partial<QueueEntry> = {}): QueueEntry => ({
  id,
  capturedAt: T0,
  needsNetwork: true,
  attempts: 0,
  state: 'pending',
  reason: null,
  position: 1,
  parked: false,
  code: null,
  ...over,
})

const queued = (id: string, over: Partial<QueuedCapture> = {}): QueuedCapture => ({
  id,
  destinationId: 'dest-1',
  destinationExists: true,
  hasAccess: true,
  duplicateOf: null,
  queuedAt: T0,
  ...over,
})

describe('CRL-001 idempotency', () => {
  it('builds a sortable 26 character id that validates', () => {
    const early = inputId(T0, 'abc')
    const late = inputId(T0 + 1000, 'abc')
    expect(early).toHaveLength(26)
    expect(isInputId(early)).toBe(true)
    expect(late > early).toBe(true)
    expect(isInputId('not-an-id')).toBe(false)
    expect(isInputId('IIIIIIIIIIIIIIIIIIIIIIIIII')).toBe(false)
  })

  it('returns the same item for the same content and refuses a different payload', () => {
    const record: IdempotencyRecord = {
      inputId: inputId(T0, 'a'),
      itemId: 'item-1',
      contentHash: 'hash-a',
      createdAt: T0,
    }
    expect(repeatOutcome(record, 'hash-a', T0 + 1000)).toEqual({
      outcome: 'repeated',
      itemId: 'item-1',
      status: 200,
    })
    expect(repeatOutcome(record, 'hash-b', T0 + 1000)).toEqual({
      outcome: 'conflict',
      itemId: null,
      status: 409,
    })
    expect(repeatOutcome(null, 'hash-a', T0).outcome).toBe('created')
  })

  it('expires the record at thirty days', () => {
    const record: IdempotencyRecord = {
      inputId: inputId(T0, 'a'),
      itemId: 'item-1',
      contentHash: 'hash-a',
      createdAt: T0,
    }
    expect(recordExpiry(T0)).toBe(T0 + IDEMPOTENCY_TTL_DAYS * DAY)
    expect(isExpired(record, T0 + IDEMPOTENCY_TTL_DAYS * DAY - 1)).toBe(false)
    expect(isExpired(record, T0 + IDEMPOTENCY_TTL_DAYS * DAY)).toBe(true)
    expect(repeatOutcome(record, 'hash-a', T0 + IDEMPOTENCY_TTL_DAYS * DAY).outcome).toBe('created')
  })

  it('reuses the id on a retry and makes a fresh one only without one', () => {
    const first = inputId(T0, 'a')
    expect(retryId(first, T0 + 5000, 'b')).toBe(first)
    expect(retryId(null, T0 + 5000, 'b')).toBe(inputId(T0 + 5000, 'b'))
    expect(retryId('garbage', T0, 'b')).toBe(inputId(T0, 'b'))
  })
})

describe('CRL-002 no partial writes', () => {
  it('keeps one item when every stage passes', () => {
    const outcome = captureTransaction(draft, null)
    expect(outcome.status).toBe(201)
    expect(itemCount(outcome)).toBe(1)
    expect(outcome.items[0].enrichment).toBe('done')
    expect(outcome.template).toBeNull()
  })

  it('leaves zero items when sanitize or store fails, and names the stage', () => {
    for (const stage of ['sanitize', 'store'] as const) {
      const outcome = captureTransaction(draft, stage)
      expect(itemCount(outcome)).toBe(0)
      expect(outcome.failedStage).toBe(stage)
      expect(outcome.template).toBe(`capture.reliability.stage.${stage}`)
    }
  })

  it('keeps one pending item when enrichment fails', () => {
    const outcome = captureTransaction(draft, 'enrich')
    expect(itemCount(outcome)).toBe(1)
    expect(outcome.items[0].enrichment).toBe('pending')
    expect(outcome.template).toBe('capture.reliability.stage.enrich')
  })

  it('removes the item when an attachment cannot be stored', () => {
    const outcome = attachmentFailure()
    expect(itemCount(outcome)).toBe(0)
    expect(outcome.failedStage).toBe('store')
    expect(CAPTURE_STAGES).toEqual(['sanitize', 'store', 'enrich'])
  })
})

describe('CRL-003 version skew', () => {
  it('parses a version and rejects anything else', () => {
    expect(parseVersion('1.4.2')).toEqual({ major: 1, minor: 4, patch: 2 })
    expect(parseVersion(' 1.4.2 ')).toEqual({ major: 1, minor: 4, patch: 2 })
    expect(parseVersion('1.4')).toBeNull()
    expect(parseVersion('v1.4.2')).toBeNull()
  })

  it('accepts the previous two minors and refuses older with 426 and a minimum', () => {
    const server = { major: 1, minor: 4, patch: 0 }
    expect(minimumSupported(server)).toEqual({
      major: 1,
      minor: 4 - SUPPORTED_MINOR_BEHIND,
      patch: 0,
    })
    expect(checkVersion({ major: 1, minor: 4, patch: 0 }, server).accepted).toBe(true)
    expect(checkVersion({ major: 1, minor: 2, patch: 9 }, server).accepted).toBe(true)
    const old = checkVersion({ major: 1, minor: 1, patch: 0 }, server)
    expect(old.accepted).toBe(false)
    expect(old.status).toBe(426)
    expect(old.minimum).toBe('1.2.0')
    expect(old.template).toBe('capture.reliability.updateRequired')
  })

  it('records the fields an older client defaulted and holds its queue', () => {
    expect(defaultedFields(['title', 'author'])).toEqual({
      fields: ['author', 'title'],
      recorded: true,
      template: 'capture.reliability.defaultedField',
    })
    expect(heldQueueLine()).toEqual({
      staysQueued: true,
      template: 'capture.reliability.heldUntilUpdate',
    })
  })
})

describe('CRL-004 merge across devices', () => {
  it('merges only the same page inside ten minutes', () => {
    expect(canMerge(version(), version({ capturedAt: T0 + 1000 }), T0 + 2000)).toBe(true)
    expect(canMerge(version(), version({ url: 'https://x.test/b' }), T0 + 1000)).toBe(false)
    expect(canMerge(version(), version({ capturedAt: T0 + MERGE_WINDOW_MS + 1 }), T0 + 2000)).toBe(
      false,
    )
    expect(canMerge(version(), version({ capturedAt: T0 + 1000 }), T0 + MERGE_WINDOW_MS + 1)).toBe(
      false,
    )
  })

  it('keeps both bodies, unions tags and turns the second note into a comment', () => {
    const { merged, mergedFrom } = mergeCaptures(
      version(),
      version({ body: 'Second body', tags: ['a', 'b'], note: 'look here', source: 'device-b' }),
    )
    expect(mergedFrom).toBe(2)
    expect(merged.body).toBe('First body')
    expect(merged.quoted).toBe('Second body')
    expect(merged.tags).toEqual(['a', 'b'])
    expect(merged.sources).toEqual(['device-a', 'device-b'])
    expect(merged.comments).toEqual(['look here'])
  })

  it('appends nothing when the bodies match', () => {
    expect(mergeCaptures(version(), version({ body: 'First body' })).merged.quoted).toBeNull()
    expect(mergeNotice()).toEqual({
      template: 'capture.reliability.mergedFromOtherDevice',
      quiet: true,
    })
  })

  it('undoes a merge for twenty four hours', () => {
    const log = { keptItemId: 'i1', mergedItemId: 'i2', mergedAt: T0, original: version() }
    expect(undoMerge(log, T0 + MERGE_CONFIRM_UNDO_MS).withinWindow).toBe(true)
    expect(undoMerge(log, T0 + MERGE_CONFIRM_UNDO_MS).restored?.itemId).toBe('i1')
    const late = undoMerge(log, T0 + MERGE_CONFIRM_UNDO_MS + 1)
    expect(late.withinWindow).toBe(false)
    expect(late.restored).toBeNull()
    expect(late.template).toBe('capture.reliability.mergeUndo')
  })
})

describe('CRL-005 storage guard', () => {
  it('writes straight away when there is room', () => {
    expect(guardCapture({ neededBytes: 10, availableBytes: 10, cacheBytes: 0 })).toEqual({
      outcome: 'ok',
      freedBytes: 0,
      neededBytes: 10,
      availableBytes: 10,
      template: null,
    })
  })

  it('frees cache before refusing and says how much it freed', () => {
    const freed = guardCapture({ neededBytes: 1000, availableBytes: 100, cacheBytes: 5000 })
    expect(freed.outcome).toBe('freed')
    expect(freed.freedBytes).toBe(900)
    expect(freed.availableBytes).toBe(1000)
    expect(freed.template).toBe('capture.reliability.storageFreed')
  })

  it('refuses with both numbers when cache is not enough', () => {
    const refused = guardCapture({ neededBytes: 1000, availableBytes: 100, cacheBytes: 50 })
    expect(refused.outcome).toBe('refused')
    expect(refused.neededBytes).toBe(1000)
    expect(refused.availableBytes).toBe(150)
    expect(refused.template).toBe('capture.reliability.storageRefused')
  })

  it('keeps the text blocked and retries above the floor', () => {
    expect(blockedState()).toEqual({ state: 'blocked_storage', textKept: true })
    expect(retriesWhenFree(STORAGE_FLOOR_BYTES)).toBe(true)
    expect(retriesWhenFree(STORAGE_FLOOR_BYTES - 1)).toBe(false)
  })
})

describe('CRL-006 failure taxonomy', () => {
  it('has nine codes, each with a sentence, an action and a retryable flag', () => {
    expect(CAPTURE_FAILURE_CODES).toHaveLength(9)
    for (const code of CAPTURE_FAILURE_CODES) {
      const entry = CAPTURE_FAILURES[code]
      expect(entry.sentence).toBe(`capture.reliability.failure.${code}`)
      expect(entry.action).toBe(`capture.reliability.action.${code}`)
      expect(typeof entry.retryable).toBe('boolean')
    }
    expect(missingSentences()).toEqual([])
  })

  it('never lets two codes share a sentence', () => {
    expect(duplicateSentences()).toEqual([])
    const sentences = CAPTURE_FAILURE_CODES.map((code) => CAPTURE_FAILURES[code].sentence)
    expect(new Set(sentences).size).toBe(sentences.length)
  })

  it('reports a code with no sentence instead of shipping it', () => {
    expect(missingSentences(['network'])).toEqual([])
    expect(failureFor('auth').retryable).toBe(false)
    expect(failureFor('network').retryable).toBe(true)
    expect(isCaptureFailureCode('parse')).toBe(true)
    expect(isCaptureFailureCode('nope')).toBe(false)
  })
})

describe('CRL-007 queue ordering', () => {
  it('keeps position and puts parked items last', () => {
    const entries = [
      queueEntry('c', { position: 3 }),
      queueEntry('a', { position: 1 }),
      queueEntry('p', { position: 0, parked: true }),
    ]
    expect(orderedQueue(entries).map((entry) => entry.id)).toEqual(['a', 'c', 'p'])
  })

  it('keeps the position on an automatic retry and moves a manual retry to the front', () => {
    const entries = [
      queueEntry('a', { position: 1 }),
      queueEntry('b', { position: 2, attempts: 2 }),
    ]
    const auto = automaticRetry(entries, 'b')
    expect(auto.find((entry) => entry.id === 'b')?.position).toBe(2)
    expect(auto.find((entry) => entry.id === 'b')?.attempts).toBe(3)
    const manual = manualRetryToFront(entries, 'b')
    expect(manual.moved).toBe(true)
    expect(manual.entries[0].id).toBe('b')
    expect(manual.template).toBe('capture.reliability.retryManual')
    expect(manualRetryToFront(entries, 'zzz').moved).toBe(false)
  })

  it('parks the item on the fifth failure and clears it on a manual retry', () => {
    // queue-durability owns the base item (capturedAt, needsNetwork, state) and returns the updated
    // item with the park verdict; ordering keeps position and the park bookkeeping on top of it.
    let entry = queueEntry('a', { attempts: PARK_AFTER_FAILURES - 2 })
    const first = recordFailure(entry, 'network')
    entry = { ...entry, ...first.item, parked: first.parked, code: first.item.reason }
    expect(entry.parked).toBe(false)
    const second = recordFailure(entry, 'network')
    entry = { ...entry, ...second.item, parked: second.parked, code: second.item.reason }
    expect(entry.parked).toBe(true)
    expect(entry.code).toBe('network')
    const rescued = manualRetryToFront([entry], 'a')
    expect(rescued.entries[0].parked).toBe(false)
  })

  it('drains at most twenty items a minute', () => {
    expect(drainBudget(0).allowed).toBe(DRAIN_PER_MINUTE)
    expect(drainBudget(DRAIN_PER_MINUTE - 1).allowed).toBe(1)
    expect(drainBudget(DRAIN_PER_MINUTE)).toEqual({ allowed: 0, waitMs: 60_000 })
  })
})

describe('CRL-008 reconciliation', () => {
  it('reports the four counts and runs before new captures', () => {
    const result = reconcile([
      queued('a', { queuedAt: T0 }),
      queued('b', { queuedAt: T0 + 1, duplicateOf: 'a' }),
      queued('c', { queuedAt: T0 + 2, hasAccess: false }),
      queued('d', { queuedAt: T0 + 3, destinationExists: false }),
    ])
    expect(result.counts).toEqual({ sent: 2, merged: 1, parked: 1, skipped: 1 })
    expect(result.sent).toEqual(['a', 'd'])
    expect(result.merged).toEqual([{ id: 'b', into: 'a' }])
    expect(result.parked[0].reason).toBe('capture.reliability.lostAccess')
    expect(result.skipped).toEqual(['d:inbox'])
    expect(result.runsBeforeNewCaptures).toBe(true)
  })

  it('sends in queue order', () => {
    const result = reconcile([
      queued('late', { queuedAt: T0 + 5000 }),
      queued('early', { queuedAt: T0 }),
    ])
    expect(result.sent).toEqual(['early', 'late'])
  })

  it('falls back to the inbox and asks about a stale queue', () => {
    expect(destinationFallback(queued('a'))).toEqual({
      destinationId: 'inbox',
      from: 'dest-1',
      template: 'capture.reliability.destinationGone',
    })
    expect(staleQueuePrompt(T0, T0 + STALE_QUEUE_DAYS * DAY + 1).asks).toBe(true)
    expect(staleQueuePrompt(T0, T0 + DAY).asks).toBe(false)
    expect(summaryTemplate().template).toBe('capture.reliability.reconnectSummary')
  })
})
