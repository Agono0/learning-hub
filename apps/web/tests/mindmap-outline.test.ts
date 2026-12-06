import { expect, it } from 'vitest'
import { outlineFromNodes } from '../src/lib/mindmap-outline'
import { en as l6bEn } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'

it('a map with no nodes opens as its own title, not a previous outline', () => {
  expect(outlineFromNodes('Second', [])).toBe('# Second\n')
})

it('nodes become a nested outline under the title', () => {
  const nodes = [
    { id: 'a', parentId: 'root', text: l6bEn['l6b.tools.columns.one'] },
    { id: 'b', parentId: 'a', text: 'Child' },
  ] as never
  expect(outlineFromNodes('First', nodes)).toBe(`# First\n- ${l6bEn['l6b.tools.columns.one']}\n  - Child\n`)
})
