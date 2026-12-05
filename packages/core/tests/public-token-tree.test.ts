/**
 * When the public page route can skip the page tree (#2385).
 *
 * `resolvePublicTokens` carries a publication down to the pages beneath it only through
 * `includeChildren` rows, and it needs parent links to do that. With no such row, the walk has
 * nothing to descend and the answer is the publications themselves - which is what lets the route
 * skip reading every page in the workspace. The second case here is the other half of that claim:
 * the moment one publication says `includeChildren`, the tree changes the answer, so the route must
 * read it.
 */
import { describe, expect, it } from 'vitest'
import { resolvePublicTokens } from '../src/pages/public-render'

const tree = [
  { id: 'root', parentId: null },
  { id: 'child', parentId: 'root' },
  { id: 'grandchild', parentId: 'child' },
]

const tokensWith = (includeChildren: boolean, pages: typeof tree) =>
  resolvePublicTokens({
    published: [
      { pageId: 'root', token: 't-root', includeChildren, parentPublication: null },
      { pageId: 'grandchild', token: 't-grand', includeChildren: false, parentPublication: 'root' },
    ],
    pages,
  })

describe('resolving a page address without the page tree', () => {
  it('answers the same map when no publication carries down to its children', () => {
    expect([...tokensWith(false, tree)]).toEqual([...tokensWith(false, [])])
  })

  it('needs the tree as soon as one publication carries down', () => {
    // The child has no address of its own, so it only appears through its parent's `includeChildren`
    // and its parent link - which is the read the route cannot skip.
    expect(tokensWith(true, tree).has('child')).toBe(true)
    expect(tokensWith(true, []).has('child')).toBe(false)
  })
})
