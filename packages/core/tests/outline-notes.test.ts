import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import {
  BADGE_LIMIT,
  badgesComplete,
  firstNote,
  noteCounts,
  sectionsWithNotes,
} from '../src/outline/notes'
import { PDF_ITEMS } from '../src/outline/fixtures'

const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
if (built.kind !== 'outline') throw new Error('outline')
const entries = built.entries
const chapterOne = entries.find((e) => e.title === 'Chapter one')
const chapterTwo = entries.find((e) => e.title === 'Chapter two')
if (chapterOne === undefined || chapterTwo === undefined) throw new Error('fixtures')

const notes = [
  { id: 'n1', sectionId: chapterOne.id, page: 12 },
  { id: 'n2', sectionId: chapterOne.id, page: 13 },
  { id: 'n3', sectionId: chapterTwo.id, page: 40 },
]

describe('outline and notes together (OTL-005)', () => {
  it('counts the notes in each section, with the number written out beside the badge', () => {
    const rows = noteCounts(entries, notes)
    expect(rows.find((r) => r.id === chapterOne.id)).toEqual({
      id: chapterOne.id,
      count: 2,
      label: { key: 'l6.outline.notes', count: 2 },
    })
    expect(rows.find((r) => r.id === chapterTwo.id)?.count).toBe(1)
    expect(rows.find((r) => r.id === entries[0]?.id)?.label).toBeNull()
  })

  it('filters the outline to the sections that have notes', () => {
    expect(sectionsWithNotes(entries, notes).map((e) => e.title)).toEqual([
      'Chapter one',
      'Chapter two',
    ])
  })

  it('jumps to the first note of a section', () => {
    expect(firstNote(notes, chapterOne.id)?.id).toBe('n1')
    expect(firstNote(notes, entries[0]?.id ?? 'x')).toBeNull()
  })

  it('stops counting past the limit and says the count is partial', () => {
    const many = Array.from({ length: BADGE_LIMIT + 1 }, (_, i) => ({
      id: `n${i}`,
      sectionId: chapterOne.id,
      page: 12,
    }))
    expect(badgesComplete(many)).toBe(false)
    expect(noteCounts(entries, many).find((r) => r.id === chapterOne.id)?.count).toBe(BADGE_LIMIT)
    expect(badgesComplete(notes)).toBe(true)
  })
})
