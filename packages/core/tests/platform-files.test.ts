import { describe, expect, it } from 'vitest'
import {
  INCOMPLETE_SUFFIX,
  RELOCATION_RESERVE_BYTES,
  TEMP_MAX_AGE_MS,
  cleanFileName,
  incompleteName,
  nextPickerFallback,
  parseJsonSafely,
  planRelocation,
  tempSweepList,
  validateDrop,
  verifyExport,
} from '../src/platform-files'

describe('parseJsonSafely', () => {
  it('parses ordinary JSON and removes prototype keys', () => {
    const r = parseJsonSafely('{"a":1,"__proto__":{"x":1},"b":[1,2]}')
    expect(r).toEqual({ ok: true, value: { a: 1, b: [1, 2] } })
    expect(({} as Record<string, unknown>).x).toBeUndefined()
  })

  it('refuses empty, invalid, oversized, too deep and too wide input without throwing', () => {
    expect(parseJsonSafely('  ')).toEqual({ ok: false, reason: 'empty' })
    expect(parseJsonSafely('{nope')).toEqual({ ok: false, reason: 'invalid_json' })
    expect(parseJsonSafely('[1,2,3]', { maxBytes: 3, maxDepth: 5, maxKeys: 10 })).toEqual({
      ok: false,
      reason: 'too_large',
    })
    expect(parseJsonSafely('"ش"', { maxBytes: 3, maxDepth: 5, maxKeys: 10 })).toEqual({
      ok: false,
      reason: 'too_large',
    })
    const deep = '['.repeat(40) + ']'.repeat(40)
    expect(parseJsonSafely(deep, { maxBytes: 1000, maxDepth: 10, maxKeys: 100 })).toEqual({
      ok: false,
      reason: 'too_deep',
    })
    expect(parseJsonSafely('[1,2,3,4,5]', { maxBytes: 1000, maxDepth: 10, maxKeys: 4 })).toEqual({
      ok: false,
      reason: 'too_many_keys',
    })
  })
})

describe('validateDrop', () => {
  const idle = { locked: false, readOnly: false }
  it('refuses a whole drop while locked or read-only, with a reason', () => {
    expect(
      validateDrop([{ name: 'a.md', type: 'text/markdown', sizeBytes: 5 }], {
        locked: true,
        readOnly: false,
      }).blocked,
    ).toBe('locked')
    expect(validateDrop([], { locked: false, readOnly: true }).blocked).toBe('read_only')
  })

  it('accepts supported files, falls back to extension, and refuses the rest per file', () => {
    const v = validateDrop(
      [
        { name: 'a.md', type: 'text/markdown', sizeBytes: 5 },
        { name: 'b.pdf', type: '', sizeBytes: 5 },
        { name: 'c.exe', type: 'application/x-msdownload', sizeBytes: 5 },
        { name: 'd.pdf', type: 'application/pdf', sizeBytes: 0 },
        { name: 'e.pdf', type: 'application/pdf', sizeBytes: 200 * 1024 * 1024 },
        { name: '../..//', type: 'text/plain', sizeBytes: 5 },
      ],
      idle,
    )
    expect(v.accepted.map((i) => i.name)).toEqual(['a.md', 'b.pdf'])
    expect(v.refused.map((r) => r.reason)).toEqual([
      'unsupported_type',
      'empty',
      'too_large',
      'bad_name',
    ])
  })

  it('caps the number of files', () => {
    const items = Array.from({ length: 3 }, (_, i) => ({
      name: `f${i}.txt`,
      type: 'text/plain',
      sizeBytes: 1,
    }))
    const v = validateDrop(items, idle, {
      maxFiles: 2,
      maxFileBytes: 10,
      allowedTypes: ['text/plain'],
      allowedExtensions: [],
    })
    expect(v.accepted).toHaveLength(2)
    expect(v.refused).toEqual([{ name: 'f2.txt', reason: 'too_many' }])
  })

  it('cleans hostile names', () => {
    expect(cleanFileName('../../etc/passwd')).toBe('passwd')
    expect(cleanFileName('C:\\x\\..\\notes\u202e.md')).toBe('notes.md')
    expect(cleanFileName('...hidden')).toBe('hidden')
    expect(cleanFileName('a'.repeat(500))).toHaveLength(200)
  })
})

describe('picker fallbacks', () => {
  it('walks the platform order and ends with null', () => {
    expect(nextPickerFallback([], 'desktop')).toBe('native_picker')
    expect(nextPickerFallback(['native_picker'], 'desktop')).toBe('drag_and_drop')
    expect(nextPickerFallback(['native_picker', 'drag_and_drop'], 'desktop')).toBe('path_entry')
    expect(nextPickerFallback(['web_file_api', 'drag_and_drop'], 'web')).toBeNull()
    expect(nextPickerFallback(['native_picker'], 'android')).toBe('web_file_api')
  })
})

describe('planRelocation', () => {
  const base = {
    currentPath: '/a',
    targetPath: '/b',
    dataBytes: 100,
    targetFreeBytes: 10 * 1024 ** 3,
    targetRemovable: false,
    targetWritable: true,
    syncRunning: false,
  }
  it('plans lock, copy, verify, switch, remove in that order', () => {
    expect(planRelocation(base)).toEqual({
      ok: true,
      warnings: [],
      steps: ['lock_store', 'copy', 'verify', 'switch', 'remove_old'],
    })
  })
  it('refuses with the reason and names the shortfall', () => {
    expect(planRelocation({ ...base, targetPath: '/a' })).toEqual({
      ok: false,
      reason: 'same_location',
    })
    expect(planRelocation({ ...base, targetWritable: false })).toEqual({
      ok: false,
      reason: 'unwritable',
    })
    expect(planRelocation({ ...base, syncRunning: true })).toEqual({
      ok: false,
      reason: 'sync_running',
    })
    expect(planRelocation({ ...base, targetFreeBytes: 50 })).toEqual({
      ok: false,
      reason: 'not_enough_space',
      shortfallBytes: 100 + RELOCATION_RESERVE_BYTES - 50,
    })
  })
  it('warns for removable targets and unknown free space', () => {
    const plan = planRelocation({ ...base, targetRemovable: true, targetFreeBytes: null })
    expect(plan).toMatchObject({
      ok: true,
      warnings: ['removable_disconnect', 'free_space_unknown'],
    })
  })
})

describe('tempSweepList', () => {
  it('removes old crash leftovers and never active or out-of-root entries', () => {
    const now = 10 * TEMP_MAX_AGE_MS
    const list = tempSweepList(
      [
        { relPath: 'import/a.tmp', modifiedAtMs: 0, inActiveOperation: false },
        { relPath: 'import/b.tmp', modifiedAtMs: 0, inActiveOperation: true },
        { relPath: 'import/c.tmp', modifiedAtMs: now - 1000, inActiveOperation: false },
        { relPath: '../outside', modifiedAtMs: 0, inActiveOperation: false },
        { relPath: '/abs', modifiedAtMs: 0, inActiveOperation: false },
      ],
      now,
    )
    expect(list).toEqual(['import/a.tmp'])
  })
})

describe('export integrity', () => {
  const manifest = {
    formatVersion: 1,
    files: [
      { name: 'a.json', sizeBytes: 10, checksum: 'aa' },
      { name: 'b.json', sizeBytes: 20, checksum: 'bb' },
    ],
  }
  const good = [
    { name: 'a.json', sizeBytes: 10, checksum: 'aa' },
    { name: 'b.json', sizeBytes: 20, checksum: 'bb' },
  ]
  it('passes only when every file matches', () => {
    expect(verifyExport(manifest, good)).toEqual({ ok: true })
    expect(verifyExport(manifest, good.slice(0, 1))).toEqual({
      ok: false,
      reason: 'missing_file',
      name: 'b.json',
    })
    expect(verifyExport(manifest, [good[0]!, { ...good[1]!, sizeBytes: 21 }])).toEqual({
      ok: false,
      reason: 'size_mismatch',
      name: 'b.json',
    })
    expect(verifyExport(manifest, [good[0]!, { ...good[1]!, checksum: 'zz' }])).toEqual({
      ok: false,
      reason: 'checksum_mismatch',
      name: 'b.json',
    })
    expect(
      verifyExport(manifest, [...good, { name: 'c.json', sizeBytes: 1, checksum: 'cc' }]),
    ).toEqual({ ok: false, reason: 'extra_file', name: 'c.json' })
  })
  it('never calls an incomplete export a success', () => {
    expect(incompleteName('x.zip')).toBe(`x.zip${INCOMPLETE_SUFFIX}`)
    expect(incompleteName(`x.zip${INCOMPLETE_SUFFIX}`)).toBe(`x.zip${INCOMPLETE_SUFFIX}`)
    expect(
      verifyExport(manifest, [
        ...good,
        { name: `c.json${INCOMPLETE_SUFFIX}`, sizeBytes: 1, checksum: 'c' },
      ]),
    ).toEqual({ ok: false, reason: 'incomplete', name: `c.json${INCOMPLETE_SUFFIX}` })
  })
})
