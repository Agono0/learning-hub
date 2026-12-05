/**
 * The Markdown round trip, at the level of the two functions that make it one.
 *
 * An exported page carries the note's own values in its frontmatter. Reading
 * them back as page properties is what made export -> import lose the status,
 * the supertag and both timestamps, and fill the note with `exported_at`,
 * `app_version`, `learninghub_id` and a JSON `linked_cards` blob. The API-level
 * proof against a real database is in `apps/web/tests/notes-transfer-api.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { noteToMarkdown } from '../src/export/markdown'
import {
  importMarkdownFolder,
  splitExportedFrontmatter,
  isExportedPage,
} from '../src/import/markdown'

const note = {
  id: 7,
  title: 'Cell biology',
  content: 'Mitochondria, "the powerhouse"\n\n- line two, with a comma',
  fields: { course: 'bio', lecturer: 'Dr. Nour' },
  status: 'project',
  supertag: 'BOOK',
  createdAt: '2026-11-01T09:15:00.000Z',
  updatedAt: '2026-11-02T10:00:00.000Z',
}

const options = { exportedAt: '2026-11-29T04:00:00.000Z', appVersion: '0.1.0' }

/** Export one note, import the file back, return the imported page. */
function roundTrip(markdown: string) {
  const result = importMarkdownFolder([
    { path: 'Cell biology.md', bytes: new TextEncoder().encode(markdown) },
  ])
  return { page: result.pages[0]!, result }
}

describe('Markdown round trip', () => {
  it('gives the body back byte for byte, with no added newline', () => {
    const { page } = roundTrip(noteToMarkdown(note, options))
    expect(page.content).toBe(note.content)
  })

  it('restores the note values instead of turning them into page properties', () => {
    const { page } = roundTrip(noteToMarkdown(note, options))
    expect(page.title).toBe('Cell biology')
    expect(page.metadata).toEqual({
      status: 'project',
      supertag: 'BOOK',
      createdAt: '2026-11-01T09:15:00.000Z',
      updatedAt: '2026-11-02T10:00:00.000Z',
    })
    // The learner's own properties survive; ours do not become properties.
    expect(page.properties).toEqual({ course: 'bio', lecturer: 'Dr. Nour' })
  })

  it('says once what the export cannot carry', () => {
    const { result } = roundTrip(noteToMarkdown(note, options))
    const reported = result.issues.filter((item) => item.code === 'notes-export')
    expect(reported).toHaveLength(1)
    expect(reported[0]?.message).toContain('1 page(s)')
    expect(reported[0]?.message).toContain('deck_id')
    // A dropped structured key is not also reported as a kept JSON property.
    expect(result.issues.some((item) => item.code === 'frontmatter-structured')).toBe(false)
  })

  it('leaves a page from someone else a vault alone', () => {
    const vault = '---\ntitle: Meeting\nstatus: draft\ncourse: bio\n---\nNotes from the meeting'
    const { page } = roundTrip(vault)
    expect(page.metadata).toBeUndefined()
    // Their `status` and `title` are their properties, not ours to take.
    expect(page.properties).toEqual({ title: 'Meeting', status: 'draft', course: 'bio' })
    expect(page.title).toBe('Meeting')
  })

  it('only claims a page that carries our marker', () => {
    expect(isExportedPage({ learninghub_id: '7' })).toBe(true)
    expect(isExportedPage({ exported_at: 'x', app_version: '0.1.0' })).toBe(true)
    expect(isExportedPage({ exported_at: 'x' })).toBe(false)
    expect(isExportedPage({ title: 'Meeting', status: 'draft' })).toBe(false)
  })

  it('drops a deck id rather than pointing at another workspace deck', () => {
    const split = splitExportedFrontmatter({
      learninghub_id: '7',
      deck_id: '42',
      linked_cards: '{"card_id":3}',
      status: 'area',
      course: 'bio',
    })
    expect(split.metadata.status).toBe('area')
    expect(split.properties).toEqual({ course: 'bio' })
    expect(split.dropped.sort()).toEqual(['deck_id', 'learninghub_id', 'linked_cards'])
  })
})
