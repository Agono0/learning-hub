import { expect, it } from 'vitest'
import { en as l6b } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { outlineFromNodes } from '../src/lib/mindmap-outline'

/** The node text the outline is built from, which the catalog also spells. */
const ONE = l6b['l6b.tools.columns.one']

it('a map with no nodes opens as its own title, not a previous outline', () => {
  expect(outlineFromNodes('Second', [])).toBe('# Second\n')
})

it('nodes become a nested outline under the title', () => {
  const nodes = [
    { id: 'a', parentId: 'root', text: ONE },
    { id: 'b', parentId: 'a', text: 'Child' },
  ] as never
  expect(outlineFromNodes('First', nodes)).toBe(`# First\n- ${ONE}\n  - Child\n`)
})
