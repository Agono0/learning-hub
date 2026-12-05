import { expect, it } from 'vitest'
import { allocateSlug, canonicalPagePath, slugBase } from '../src/pages'
it.each([
  ['Hello, World!', 'hello-world'],
  ['Café résumé', 'cafe-resume'],
  ['123', ''],
  ['عربي', ''],
  ['hello عربي', ''],
  ['---', ''],
  ['A  B', 'a-b'],
])('normalizes %s without Arabic transliteration', (input, expected) => {
  expect(slugBase(input)).toBe(expected)
})
it('reserves routes and existing aliases, bounds slugs and keeps id canonical', () => {
  expect(allocateSlug('API', [])).toBe('api-2')
  expect(allocateSlug('Topic', ['topic', 'topic-2', 'topic-3'])).toBe('topic-4')
  expect(allocateSlug('عربي', [])).toBeNull()
  expect(allocateSlug('long '.repeat(30), [])!.length).toBeLessThanOrEqual(80)
  expect(canonicalPagePath('00000000000000000000000001')).toBe('/p/00000000000000000000000001')
  expect(() => canonicalPagePath('../api')).toThrow('ULID')
})
