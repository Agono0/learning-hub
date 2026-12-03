import { describe, expect, it } from 'vitest'
import { guessOutline, renameGuessed, shouldSaveGuess } from '../src/outline/guess'
import { GUESS_LINES } from '../src/outline/fixtures'

describe('generated outline (OTL-004)', () => {
  it('guesses levels from type size and marks every entry as guessed', () => {
    const result = guessOutline(GUESS_LINES)
    if (result.kind !== 'guessed') throw new Error(result.kind)
    expect(result.entries.map((e) => [e.title, e.depth])).toEqual([
      ['A title', 0],
      ['A subtitle', 1],
      ['A second title', 0],
    ])
    expect(result.entries.every((e) => e.guessed)).toBe(true)
  })

  it('can be turned off, and then there is no outline at all', () => {
    expect(guessOutline(GUESS_LINES, { enabled: false })).toEqual({ kind: 'off' })
  })

  it('answers none when nothing stands out from the body size', () => {
    const flat = [
      { text: 'one', fontSize: 12, page: 1 },
      { text: 'two', fontSize: 12, page: 2 },
    ]
    expect(guessOutline(flat)).toEqual({ kind: 'none' })
    expect(guessOutline([])).toEqual({ kind: 'none' })
  })

  it('a guessed title can be edited, and only an edit is worth keeping', () => {
    const result = guessOutline(GUESS_LINES)
    if (result.kind !== 'guessed') throw new Error(result.kind)
    expect(shouldSaveGuess(result.entries)).toBe(false)
    const first = result.entries[0]
    if (first === undefined) throw new Error('entry')
    const renamed = renameGuessed(result.entries, first.id, '  My   own title ')
    expect(renamed[0]).toMatchObject({ title: 'My own title', edited: true, guessed: true })
    expect(shouldSaveGuess(renamed)).toBe(true)
    expect(renameGuessed(result.entries, first.id, '   ')[0]?.title).toBe('A title')
  })
})
