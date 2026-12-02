/** DBS-305 Notion dates that are not dates, and archive entries that are not pages. */
import { expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { notionDate, readNotionZip } from '../src/databases/import-notion'

it('converts a real date and leaves an impossible one exactly as it came in', () => {
  expect(notionDate('@November 2, 2023')).toBe('2023-11-02')
  expect(notionDate('@Smarch 2, 2023')).toBe('@Smarch 2, 2023')
  expect(notionDate('@November 0, 2023')).toBe('@November 0, 2023')
  expect(notionDate('@November 32, 2023')).toBe('@November 32, 2023')
})

it('refuses an impossible date with a time on it too, not only a bare date', () => {
  expect(notionDate('November 2, 2023 10:30 PM')).toBe('2023-11-02T22:30')
  expect(notionDate('November 32, 2023 10:30 PM')).toBe('November 32, 2023 10:30 PM')
  expect(notionDate('Smarch 2, 2023 10:30 PM')).toBe('Smarch 2, 2023 10:30 PM')
})

it('skips directory entries and macOS resource forks, and still reads a real page', () => {
  const zip = zipSync({
    'Export/': strToU8(''),
    '__MACOSX/._Home.md': strToU8('# fork'),
    'top/Home.md': strToU8('# Home'),
    'top/Note.markdown': strToU8('# Note'),
  })
  const r = readNotionZip(zip)
  expect(r.files.map((f) => f.name).sort()).toEqual(['top/Home.md', 'top/Note.markdown'])
  expect(r.assets).toBe(0)
  expect(r.csvFiles).toBe(0)
})
