/**
 * The matching board left the games page (spec 16.40, SPD-003 rule 4: a heavy package loads when
 * someone asks for it).
 *
 * These tests read the two files rather than render them, because what they guard is a shape of
 * imports, and a render would not show it: `@dnd-kit/core` back in the page's static imports puts a
 * drag-and-drop engine in the first load of /games again, and nothing on screen would change.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const page = readFileSync(new URL('../app/games/page.tsx', import.meta.url), 'utf8')
const board = readFileSync(
  new URL('../src/components/games/MatchingBoard.tsx', import.meta.url),
  'utf8',
)

describe('the games page', () => {
  it('does not import the drag-and-drop engine', () => {
    expect(page).not.toMatch(/from\s+['"]@dnd-kit\/core['"]/)
    expect(page).not.toMatch(/['"]@dnd-kit\/core['"]/)
  })

  it('loads the board on demand rather than importing it', () => {
    expect(page).toMatch(
      /dynamic\(\s*\(\)\s*=>\s*import\(\s*['"]@\/components\/games\/MatchingBoard['"]\s*\)/,
    )
    // A static import would defeat the loader even with the dynamic one present.
    expect(page).not.toMatch(/^import\s+MatchingBoard\s+from/m)
  })

  it('still knows the shape of a game through a type import, which costs the bundle nothing', () => {
    expect(page).toMatch(
      /import type \{[^}]*GameData[^}]*\} from ['"]@\/components\/games\/MatchingBoard['"]/,
    )
  })
})

describe('the matching board', () => {
  it('is the file that brings dnd-kit', () => {
    expect(board).toMatch(/from\s+['"]@dnd-kit\/core['"]/)
    expect(board).toMatch(/export default function MatchingBoard/)
  })

  it('exports the game types the page reads', () => {
    for (const name of ['GameData', 'GameResult', 'MatchingPair']) {
      expect(board).toMatch(new RegExp(`export interface ${name}\\b`))
    }
  })
})
