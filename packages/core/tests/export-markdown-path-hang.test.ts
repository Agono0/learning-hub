import { describe, expect, it } from 'vitest'
import { MAX_FILE_NAME_CHARS } from '../src/export/filename'
import { noteMarkdownPath, type ExportableNote } from '../src/export/markdown'

/**
 * A title that fills the cap used to hang the export: the collision candidate was built as
 * `title (n)` and then sanitized, so truncation cut the " (n)" off and every candidate came
 * back equal to the first, leaving the while loop to run forever.
 *
 * These tests prove the function RETURNS for that title, and they push the counter into three
 * digits, because a fix that reserves room for " (2)" alone still hangs at " (100)".
 */

const note = (title: string, id = 1): ExportableNote =>
  ({ id, title, content: '', fields: {} }) as ExportableNote

const chars = (s: string): number => [...s].length

describe('the Markdown path for a note whose title fills the cap', () => {
  const title = 'a'.repeat(MAX_FILE_NAME_CHARS * 2)

  it('returns instead of looping, and the second name differs from the first', () => {
    const first = noteMarkdownPath(note(title))
    // A synchronous loop cannot be interrupted by a test timeout, so the proof of termination
    // is this call returning at all, plus the wall-clock bound below.
    const started = Date.now()
    const second = noteMarkdownPath(note(title), [first])
    expect(Date.now() - started).toBeLessThan(1000)
    expect(second).not.toBe(first)
    expect(chars(second)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
    expect(second.endsWith('.md')).toBe(true)
    expect(second).toContain(' (2)')
  })

  it('keeps going through a hundred collisions, three-digit suffix included', () => {
    const taken: string[] = []
    const names: string[] = []
    for (let i = 0; i < 100; i += 1) {
      const name = noteMarkdownPath(note(title), [...taken])
      names.push(name)
      taken.push(name)
    }
    expect(new Set(names).size).toBe(100)
    for (const name of names) {
      expect(chars(name)).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
      expect(name.endsWith('.md')).toBe(true)
    }
    expect(names[1]).toContain(' (2)')
    expect(names[99]).toContain(' (100)')
  })

  it('still gives a short title its plain name', () => {
    expect(noteMarkdownPath(note('Week 3 notes'))).toBe('Week 3 notes.md')
    expect(noteMarkdownPath(note('Week 3 notes'), ['Week 3 notes.md'])).toBe('Week 3 notes (2).md')
  })

  it('keeps the folder prefix and still terminates inside it', () => {
    const withFolder = {
      ...note(title),
      fields: { source_folder: 'vault/term 1' },
    } as ExportableNote
    const first = noteMarkdownPath(withFolder)
    expect(first.startsWith('vault/term 1/')).toBe(true)
    const second = noteMarkdownPath(withFolder, [first])
    expect(second).not.toBe(first)
    expect(chars(second.split('/').pop() ?? '')).toBeLessThanOrEqual(MAX_FILE_NAME_CHARS)
  })
})
