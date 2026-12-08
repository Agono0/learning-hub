import { describe, expect, it } from 'vitest'
import {
  DEEP_LINK_ACTIONS,
  HELD_LINK_TTL_MS,
  MAX_DEEP_LINK_BYTES,
  SHARE_LIMITS,
  blockingReason,
  buildDeepLink,
  checkExpansion,
  checkImportFile,
  checkOutgoingShare,
  classifyDuplicate,
  classifyIncomingShare,
  createHoldingQueue,
  createManifest,
  createRateLimiter,
  needsResumePrompt,
  parseDeepLink,
  parseManifest,
  previewShare,
  resumeQueue,
  stripShareMetadata,
  summarizeImport,
  updateFile,
  type AppGateState,
} from '../src/platform-intake'

const ready: AppGateState = { locked: false, onboarding: false, signedIn: true, updating: false }

describe('parseDeepLink', () => {
  it('opens a registry action and builds the route from the registry only', () => {
    const link = parseDeepLink('learninghub://planner')
    expect(link).toMatchObject({
      ok: true,
      action: 'planner',
      route: '/planner',
      confirmRequired: false,
    })
  })

  it('maps validated parameters onto the route', () => {
    const link = parseDeepLink('learninghub://notes?id=note-42')
    expect(link).toMatchObject({ ok: true, route: '/notes?note=note-42' })
  })

  it('accepts the path form of the action', () => {
    expect(parseDeepLink('learninghub:///review')).toMatchObject({ ok: true, route: '/review' })
  })

  it('requires the required parameter of search', () => {
    expect(parseDeepLink('learninghub://search')).toEqual({
      ok: false,
      reason: 'invalid_parameter',
    })
    expect(parseDeepLink('learninghub://search?q=fsrs')).toMatchObject({
      ok: true,
      route: '/search?q=fsrs',
    })
  })

  it('marks screens that ask before changing anything', () => {
    const link = parseDeepLink('learninghub://devices')
    expect(link).toMatchObject({ ok: true, confirmRequired: true, needsAccount: true })
  })

  it('rejects a parameter named after a prototype member instead of reading it', () => {
    // A plain read of `def.params['constructor']` finds a function, so an `if (!rule)` guard passes
    // and the length/pattern check then reads properties off it. Every other unknown name is rejected.
    for (const name of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) {
      expect(() => parseDeepLink(`learninghub://today?${name}=x`)).not.toThrow()
      expect(parseDeepLink(`learninghub://today?${name}=x`)).toEqual({
        ok: false,
        reason: 'invalid_parameter',
      })
    }
  })

  it('rejects garbage without throwing', () => {
    const corpus: unknown[] = [
      null,
      undefined,
      42,
      {},
      '',
      '   ',
      'not a url',
      'https://example.com/planner',
      'javascript:alert(1)',
      'learninghub://',
      'learninghub://unknown',
      'learninghub://planner/extra',
      'learninghub://planner#frag',
      'learninghub://user:pw@planner',
      'learninghub://planner?x=1',
      'learninghub://notes?id=../../etc',
      'learninghub://notes?id=a&id=b',
      'learninghub://search?q=%3Cscript%3E',
      'learninghub://planner\u0000',
      'learninghub://__proto__',
      'learninghub://constructor',
    ]
    for (const input of corpus) {
      const result = parseDeepLink(input)
      expect(result.ok).toBe(false)
    }
  })

  it('rejects links that carry credentials or secrets', () => {
    expect(parseDeepLink('learninghub://notes?id=a&token=abc')).toEqual({
      ok: false,
      reason: 'secret_parameter',
    })
    expect(parseDeepLink('learninghub://notes?access_token=abc')).toEqual({
      ok: false,
      reason: 'secret_parameter',
    })
    expect(parseDeepLink('learninghub://devices?invite=abc')).toEqual({
      ok: false,
      reason: 'secret_parameter',
    })
  })

  it('rejects over-long links before parsing', () => {
    const long = `learninghub://search?q=${'a'.repeat(MAX_DEEP_LINK_BYTES)}`
    expect(parseDeepLink(long)).toEqual({ ok: false, reason: 'too_long' })
    // multi-byte text counts in bytes, not characters
    const wide = `learninghub://search?q=${'ش'.repeat(MAX_DEEP_LINK_BYTES / 2)}`
    expect(parseDeepLink(wide)).toEqual({ ok: false, reason: 'too_long' })
  })

  it('never lets a link choose an arbitrary route', () => {
    for (const id of Object.keys(DEEP_LINK_ACTIONS)) {
      const parsed = parseDeepLink(`learninghub://${id}${id === 'search' ? '?q=x' : ''}`)
      expect(parsed.ok && parsed.route.startsWith('/')).toBe(true)
      expect(parsed.ok && parsed.route.startsWith('//')).toBe(false)
    }
  })

  it('round-trips through buildDeepLink and refuses invalid values', () => {
    expect(parseDeepLink(buildDeepLink('notes', { id: 'abc' }))).toMatchObject({
      ok: true,
      route: '/notes?note=abc',
    })
    expect(() => buildDeepLink('notes', { id: '../x' })).toThrow()
  })
})

describe('rate limiter', () => {
  it('drops the eleventh link inside one second and counts it', () => {
    const limiter = createRateLimiter()
    const results = Array.from({ length: 12 }, (_, i) => limiter.allow(1000 + i))
    expect(results.filter(Boolean)).toHaveLength(10)
    expect(limiter.dropped()).toBe(2)
    expect(limiter.allow(2100)).toBe(true)
  })

  it('limits each source on its own', () => {
    const limiter = createRateLimiter(2)
    expect(limiter.allow(0, 'a')).toBe(true)
    expect(limiter.allow(1, 'a')).toBe(true)
    expect(limiter.allow(2, 'a')).toBe(false)
    expect(limiter.allow(2, 'b')).toBe(true)
  })
})

describe('holding queue', () => {
  it('orders the reasons the app cannot act', () => {
    expect(blockingReason(ready, false)).toBeNull()
    expect(blockingReason({ ...ready, updating: true, locked: true }, false)).toBe('updating')
    expect(blockingReason({ ...ready, onboarding: true, locked: true }, false)).toBe('onboarding')
    expect(blockingReason({ ...ready, locked: true }, false)).toBe('locked')
    expect(blockingReason({ ...ready, signedIn: false }, true)).toBe('signed_out')
    expect(blockingReason({ ...ready, signedIn: false }, false)).toBeNull()
  })

  it('keeps only the most recent link and releases it after unlock', () => {
    const queue = createHoldingQueue<string>()
    queue.hold('/planner', false, 0)
    queue.hold('/review', false, 10)
    expect(queue.release({ ...ready, locked: true }, 20)).toBeNull()
    expect(queue.isHolding(20)).toBe(true)
    expect(queue.release(ready, 30)).toBe('/review')
    expect(queue.release(ready, 40)).toBeNull()
  })

  it('expires a held link after five minutes', () => {
    const queue = createHoldingQueue<string>()
    queue.hold('/planner', false, 0)
    expect(queue.isHolding(HELD_LINK_TTL_MS - 1)).toBe(true)
    expect(queue.release(ready, HELD_LINK_TTL_MS)).toBeNull()
    expect(queue.isHolding(HELD_LINK_TTL_MS)).toBe(false)
  })

  it('waits for sign-in only when the link needs an account, and drops on clear', () => {
    const queue = createHoldingQueue<string>()
    queue.hold('/settings/devices', true, 0)
    expect(queue.release({ ...ready, signedIn: false }, 1)).toBeNull()
    expect(queue.release(ready, 2)).toBe('/settings/devices')
    queue.hold('/planner', false, 3)
    queue.clear()
    expect(queue.release(ready, 4)).toBeNull()
  })
})

describe('share intake', () => {
  it('accepts supported payloads and names the limit when too large', () => {
    expect(classifyIncomingShare({ kind: 'text', sizeBytes: 100 })).toEqual({
      accept: true,
      kind: 'text',
    })
    expect(
      classifyIncomingShare({ kind: 'file', mime: 'application/pdf', sizeBytes: 10 }),
    ).toMatchObject({ accept: true })
    expect(classifyIncomingShare({ kind: 'image', sizeBytes: SHARE_LIMITS.image + 1 })).toEqual({
      accept: false,
      reason: 'too_large',
      limitBytes: SHARE_LIMITS.image,
    })
  })

  it('politely rejects unknown types and empty shares', () => {
    expect(
      classifyIncomingShare({ kind: 'file', mime: 'application/x-msdownload', sizeBytes: 10 }),
    ).toEqual({
      accept: false,
      reason: 'unsupported_type',
    })
    expect(classifyIncomingShare({ kind: 'file', sizeBytes: 10 })).toMatchObject({ accept: false })
    expect(
      classifyIncomingShare({ kind: 'image', mime: 'text/html', sizeBytes: 10 }),
    ).toMatchObject({ accept: false })
    expect(classifyIncomingShare({ kind: 'text', sizeBytes: 0 })).toEqual({
      accept: false,
      reason: 'empty',
    })
    expect(classifyIncomingShare({ kind: 'text', sizeBytes: Number.NaN })).toEqual({
      accept: false,
      reason: 'empty',
    })
  })

  it('checks outgoing size before generation and suggests an export file', () => {
    expect(checkOutgoingShare({ sizeBytes: 10 })).toEqual({ send: true })
    expect(
      checkOutgoingShare({ sizeBytes: SHARE_LIMITS.clipboard + 1, clipboard: true }),
    ).toMatchObject({
      send: false,
      suggest: 'export_file',
      limitBytes: SHARE_LIMITS.clipboard,
    })
    expect(checkOutgoingShare({ sizeBytes: 500, targetLimitBytes: 100 })).toMatchObject({
      send: false,
      limitBytes: 100,
    })
  })

  it('strips internal metadata unless the user opts in', () => {
    const note = {
      title: 'Cells',
      body: 'x',
      deviceId: 'd1',
      device_name: 'Phone',
      syncState: 'ok',
      nested: { owner: 'a', text: 't' },
      list: [{ userId: 'u', n: 1 }],
    }
    expect(stripShareMetadata(note)).toEqual({
      title: 'Cells',
      body: 'x',
      nested: { text: 't' },
      list: [{ n: 1 }],
    })
    expect(stripShareMetadata(note, true)).toBe(note)
    expect(note.deviceId).toBe('d1')
  })

  it('previews exactly what will be shared', () => {
    const preview = previewShare({ title: 'a', deviceId: 'd', email: 'e@x.y' })
    expect(preview.kept).toEqual(['title'])
    expect(preview.dropped).toEqual(['deviceId', 'email'])
    expect(preview.sizeBytes).toBe(JSON.stringify({ title: 'a' }).length)
    expect(previewShare({ title: 'a', deviceId: 'd' }, true).dropped).toEqual([])
  })
})

describe('import manifest', () => {
  const files = [
    { name: 'a.md', sizeBytes: 10 },
    { name: 'b.md', sizeBytes: 20 },
    { name: 'c.md', sizeBytes: 30 },
  ]

  it('guards size and expansion', () => {
    expect(checkImportFile({ sizeBytes: 10 })).toBeNull()
    expect(checkImportFile({ sizeBytes: 101 * 1024 * 1024 })).toBe('oversized')
    expect(checkImportFile({ sizeBytes: -1 })).toBe('unreadable')
    expect(checkExpansion(1000, 5000)).toBeNull()
    expect(checkExpansion(1024, 50 * 1024 * 1024)).toBe('expansion_too_large')
    expect(checkExpansion(10 * 1024 * 1024, 700 * 1024 * 1024)).toBe('expansion_too_large')
    expect(checkExpansion(10 * 1024 * 1024, 90 * 1024 * 1024)).toBeNull()
  })

  it('finds exact duplicates and suffixes near-duplicates', () => {
    const known = { hashes: new Map([['h1', 'f0']]), titles: new Set(['Cells', 'Cells (2)']) }
    expect(classifyDuplicate({ hash: 'h1', title: 'Cells' }, known)).toEqual({
      kind: 'exact_duplicate',
      existingKey: 'f0',
    })
    expect(classifyDuplicate({ hash: 'h2', title: 'Cells' }, known)).toEqual({
      kind: 'new',
      storedTitle: 'Cells (3)',
    })
    expect(classifyDuplicate({ hash: 'h3', title: 'Fresh' }, known)).toEqual({
      kind: 'new',
      storedTitle: 'Fresh',
    })
  })

  it('resumes per file and never re-imports finished files', () => {
    let manifest = createManifest('batch-1', '2026-12-01T00:00:00Z', files)
    expect(needsResumePrompt(manifest)).toBe(true)
    manifest = updateFile(manifest, 'f0', { status: 'imported', hash: 'h' })
    manifest = updateFile(manifest, 'f1', { status: 'failed', failure: 'malformed' })
    const restored = parseManifest(JSON.stringify(manifest))
    expect(restored).not.toBeNull()
    expect(resumeQueue(restored!).map((f) => f.name)).toEqual(['c.md'])
    expect(needsResumePrompt(restored)).toBe(true)
    manifest = updateFile(manifest, 'f2', { status: 'duplicate' })
    expect(manifest.finished).toBe(true)
    expect(needsResumePrompt(manifest)).toBe(false)
    expect(needsResumePrompt(null)).toBe(false)
  })

  it('summarizes skipped, duplicate and failed files with reasons', () => {
    let manifest = createManifest('b', 't', files)
    manifest = updateFile(manifest, 'f0', { status: 'imported' })
    manifest = updateFile(manifest, 'f1', { status: 'failed', failure: 'expansion_too_large' })
    manifest = updateFile(manifest, 'f2', { status: 'duplicate' })
    expect(summarizeImport(manifest)).toEqual({
      total: 3,
      imported: 1,
      duplicates: 1,
      skipped: 0,
      failed: 1,
      problems: [
        { name: 'b.md', status: 'failed', reason: 'expansion_too_large' },
        { name: 'c.md', status: 'duplicate', reason: 'duplicate' },
      ],
    })
  })

  it('parses stored manifests defensively', () => {
    expect(parseManifest('nope')).toBeNull()
    expect(parseManifest('{}')).toBeNull()
    expect(parseManifest(JSON.stringify({ batchId: 'x', files: [{ key: 1 }] }))).toBeNull()
  })
})
