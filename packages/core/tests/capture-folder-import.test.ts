import { describe, expect, it } from 'vitest'
import {
  decodeText,
  planFolderImport,
  previewFolderImport,
  textHash,
} from '../src/capture/folder-import'

const enc = (s: string) => new TextEncoder().encode(s)
const f = (path: string, s: string) => ({ path, bytes: enc(s) })

describe('plain folder import (RLS-007)', () => {
  it('turns text and markdown files into captures and lists the rest as failed', () => {
    const plan = planFolderImport([
      f('a/one.md', '# One\nbody'),
      f('b.txt', 'two'),
      f('pic.png', 'x'),
      f('empty.txt', '   \n'),
    ])
    expect(plan.captures.map((c) => c.path)).toEqual(['a/one.md', 'b.txt'])
    expect(plan.captures[0]!.title).toBe('one.md')
    expect(plan.failed).toEqual(
      expect.arrayContaining([
        { path: 'pic.png', reason: 'not-text' },
        { path: 'empty.txt', reason: 'empty' },
      ]),
    )
  })

  it('skips duplicates by content hash and keeps the first path', () => {
    const plan = planFolderImport([f('b.txt', 'same'), f('a.txt', 'same\r\n'), f('c.txt', 'other')])
    expect(plan.captures.map((c) => c.path)).toEqual(['a.txt', 'c.txt'])
    expect(plan.duplicates).toEqual([{ path: 'b.txt', sameAs: 'a.txt' }])
  })

  it('prefers UTF-8 and reads Arabic', () => {
    expect(decodeText(enc('مرحبا'))).toEqual({ text: 'مرحبا', encoding: 'utf-8' })
  })

  it('honours a BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...enc('hi')])
    expect(decodeText(bytes)).toEqual({ text: 'hi', encoding: 'utf-8' })
  })

  it('falls back to Windows-1256 for legacy Arabic bytes', () => {
    // "مرحبا" in windows-1256: م=0xE3 ر=0xD1 ح=0xCD ب=0xC8 ا=0xC7
    const r = decodeText(new Uint8Array([0xe3, 0xd1, 0xcd, 0xc8, 0xc7]))
    expect(r).toEqual({ text: 'مرحبا', encoding: 'windows-1256' })
  })

  it('refuses binary bytes and large files with a reason', () => {
    const plan = planFolderImport([
      { path: 'bin.txt', bytes: new Uint8Array([0xff, 0x00, 0xfe, 0x00, 0x00]) },
      { path: 'big.txt', bytes: new Uint8Array(1_000_001).fill(97) },
    ])
    expect(plan.failed.map((x) => x.reason).sort()).toEqual(['too-large', 'undecodable'])
  })

  it('previews counts and names and never changes the input', () => {
    const files = [f('a.txt', 'one'), f('b.txt', 'two')]
    const before = files.map((x) => Array.from(x.bytes))
    const preview = previewFolderImport(planFolderImport(files))
    expect(preview).toMatchObject({
      willImport: 2,
      duplicates: 0,
      failed: 0,
      names: ['a.txt', 'b.txt'],
    })
    expect(files.map((x) => Array.from(x.bytes))).toEqual(before)
  })

  it('hash is stable', () => {
    expect(textHash('abc')).toBe(textHash('abc'))
    expect(textHash('abc')).not.toBe(textHash('abd'))
  })
})
