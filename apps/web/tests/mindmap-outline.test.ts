import { expect, it } from 'vitest'
import { outlineFromNodes } from '../src/lib/mindmap-outline'

it('a map with no nodes opens as its own title, not a previous outline', () => {
  expect(outlineFromNodes('Second', [])).toBe('# Second\n')
})

it('nodes become a nested outline under the title', () => {
  const nodes = [
    { id: 'a', parentId: 'root', text: 'One' },
    { id: 'b', parentId: 'a', text: 'Child' },
  ] as never
  expect(outlineFromNodes('First', nodes)).toBe('# First\n- One\n  - Child\n')
})
