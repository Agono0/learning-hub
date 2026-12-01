/**
 * HIS-025 rule 3: a changed block is diffed word by word in a script that separates words with
 * spaces, and grapheme by grapheme in one that does not. Neither may split a grapheme cluster.
 */
import { describe, expect, it } from 'vitest'
import { isSpaceDelimited, wordDiff } from '../src/history/index'

/** What a reader sees change: the spans that are not `same`, joined. */
const changed = (spans: ReturnType<typeof wordDiff>) =>
  spans
    .filter((span) => span.op !== 'same')
    .map((span) => span.text)
    .join('')

describe('wordDiff scripts (HIS-025 rule 3)', () => {
  it('calls a Latin block space delimited and a Thai block not', () => {
    expect(isSpaceDelimited('one two three')).toBe(true)
    expect(isSpaceDelimited('สวัสดีชาวโลก')).toBe(false)
    expect(isSpaceDelimited('日本語の文章')).toBe(false)
  })

  it('keeps Latin at word level', () => {
    const spans = wordDiff('the quick brown fox', 'the quick red fox')
    expect(
      spans
        .filter((s) => s.op === 'same')
        .map((s) => s.text)
        .join(''),
    ).toContain('quick')
    expect(changed(spans)).toContain('brown')
    expect(changed(spans)).toContain('red')
  })

  it('diffs a script without spaces at character level, not whole clauses', () => {
    const spans = wordDiff('สวัสดีชาวโลก', 'สวัสดีชาวฟ้า')
    // One word in a space-delimited reading; several graphemes in the honest one.
    const edited = spans.filter((s) => s.op !== 'same').length
    expect(edited).toBeGreaterThan(1)
    expect(
      spans
        .filter((s) => s.op === 'same')
        .map((s) => s.text)
        .join(''),
    ).toContain('สวัสดีชาว')
  })

  it('never splits an Arabic grapheme cluster, combining marks stay with their letter', () => {
    const before = 'مَرْحَبًا بِك'
    const after = 'مَرْحَبًا بِكُمْ'
    const spans = wordDiff(before, after)
    // Every segment is a whole cluster: no segment starts with a combining mark, and each side of
    // the walk is made of pieces that really occur in its own text.
    for (const span of spans) expect(/^[\u0300-\u036F\u064B-\u065F]/.test(span.text)).toBe(false)
    for (const span of spans) {
      if (span.op === 'remove' || span.op === 'same') expect(before).toContain(span.text)
      if (span.op === 'add') expect(after).toContain(span.text)
    }
  })
})
