/** Flat vault layout: every note in the root folder, the tree kept in `lh-parent`. */
import { describe, expect, it } from 'vitest'
import { strToU8, unzipSync, zipSync, strFromU8 } from 'fflate'
import {
  buildVaultArchive,
  layoutPagePaths,
  planVaultImport,
  type VaultExportPage,
} from '../src/vault/index'

const ID = (n: number) => `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`.slice(0, 26)
const now = new Date('2026-11-30T00:00:00Z')
function page(n: number, title: string, parent: number | null): VaultExportPage {
  return {
    id: ID(n),
    parentId: parent === null ? null : ID(parent),
    title,
    icon: null,
    kind: 'doc',
    locked: false,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_100_000,
    position: String(n).padStart(3, '0'),
    markdown: `Body of ${title}\n`,
    properties: {},
    aliases: [],
  }
}
const pages = [
  page(1, 'Root', null),
  page(2, 'Child', 1),
  page(3, 'Grandchild', 2),
  page(4, 'Child', 1),
]

describe('flat layout', () => {
  it('puts every page in the root folder with unique names', () => {
    const paths = layoutPagePaths(pages, { flat: true })
    expect([...paths.values()].sort()).toEqual([
      'Child (2).md',
      'Child.md',
      'Grandchild.md',
      'Root.md',
    ])
    for (const p of paths.values()) expect(p.includes('/')).toBe(false)
  })
  it('keeps folders by default', () => {
    expect(layoutPagePaths(pages).get(ID(3))).toBe('Root/Child/Grandchild.md')
  })
  it('writes lh-parent for pages with a parent, and not for roots', () => {
    const out = buildVaultArchive({
      workspaceName: 'W',
      now,
      pages,
      files: [],
      canvases: [],
      layout: 'flat',
    })
    const zip = unzipSync(out.bytes)
    expect(strFromU8(zip['Grandchild.md'])).toContain(`lh-parent: ${ID(2)}`)
    expect(strFromU8(zip['Root.md'])).not.toContain('lh-parent')
  })
  it('does not write lh-parent in the folder layout', () => {
    const out = buildVaultArchive({ workspaceName: 'W', now, pages, files: [], canvases: [] })
    const zip = unzipSync(out.bytes)
    expect(strFromU8(zip['Root/Child/Grandchild.md'])).not.toContain('lh-parent')
  })
  it('round trips the tree through a flat archive', () => {
    const out = buildVaultArchive({
      workspaceName: 'W',
      now,
      pages,
      files: [],
      canvases: [],
      layout: 'flat',
    })
    const plan = planVaultImport(out.bytes)
    const byTitle = (t: string) => plan.pages.filter((p) => p.title === t)
    expect(plan.pages).toHaveLength(4)
    const root = byTitle('Root')[0]
    expect(root.parentId).toBeNull()
    expect(byTitle('Grandchild')[0].parentId).toBe(byTitle('Child').find((p) => p.id === ID(2))!.id)
    expect(byTitle('Child').every((p) => p.parentId === root.id)).toBe(true)
  })
  it('ignores an lh-parent that points outside the archive, at itself or into a loop', () => {
    const fm = (id: number, parent: string) =>
      `---\nlh-id: ${ID(id)}\nlh-parent: ${parent}\n---\nx\n`
    const archive = zipSync({
      'A.md': strToU8(fm(10, ID(11))),
      'B.md': strToU8(fm(11, ID(10))),
      'Self.md': strToU8(fm(12, ID(12))),
      'Out.md': strToU8(fm(13, ID(99))),
      'Ok.md': strToU8(fm(14, ID(13))),
    })
    const plan = planVaultImport(archive)
    const parent = (t: string) => plan.pages.find((p) => p.title === t)!.parentId
    expect(parent('A')).toBeNull()
    expect(parent('B')).toBeNull()
    expect(parent('Self')).toBeNull()
    expect(parent('Out')).toBeNull()
    expect(parent('Ok')).toBe(ID(13))
  })
  it('keeps lh-parent out of the imported properties', () => {
    const archive = zipSync({
      'A.md': strToU8(`---\nlh-id: ${ID(20)}\n---\nx\n`),
      'B.md': strToU8(`---\nlh-parent: ${ID(20)}\n---\nx\n`),
    })
    const plan = planVaultImport(archive)
    expect(Object.keys(plan.pages.find((p) => p.title === 'B')!.properties)).not.toContain(
      'lh-parent',
    )
  })
})
