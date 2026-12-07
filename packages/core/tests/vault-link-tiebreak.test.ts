/**
 * A link whose target name exists in more than one folder resolves the way the page resolver in
 * the same file documents: same folder first, then the shortest path (Obsidian's tiebreak).
 *
 * `findFile` ended its suffix match with `hits[0]`, which is archive order, so the same vault could
 * point one embed at `b/pic.png` and the next import at `a/deep/pic.png` depending on which entry
 * the zip happened to list first. `findPage` directly above it already sorts by path length.
 */
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { planVaultImport } from '../src/vault/index'

const png = (n: number) => new Uint8Array([137, 80, 78, 71, n, n, n])

describe('an attachment link that names a file present in two folders', () => {
  it('resolves to the shortest path, not the first archive entry', () => {
    const plan = planVaultImport(
      zipSync({
        // Listed first on purpose: archive order used to decide this.
        'a/deep/Folder/pic.png': png(1),
        'b/Folder/pic.png': png(2),
        'C.md': strToU8('![[Folder/pic.png]]\n'),
      }),
    )
    const short = plan.files.find((f) => f.path === 'b/Folder/pic.png')!
    const deep = plan.files.find((f) => f.path === 'a/deep/Folder/pic.png')!
    const md = plan.pages.find((p) => p.path === 'C.md')!.markdown
    expect(md).toContain(`lh-file:${short.id}`)
    expect(md).not.toContain(`lh-file:${deep.id}`)
  })

  it("still prefers the file in the linking page's own folder", () => {
    const plan = planVaultImport(
      zipSync({
        'x/Folder/pic.png': png(3),
        'y/Folder/pic.png': png(4),
        'y/Link.md': strToU8('![[Folder/pic.png]]\n'),
      }),
    )
    const here = plan.files.find((f) => f.path === 'y/Folder/pic.png')!
    const elsewhere = plan.files.find((f) => f.path === 'x/Folder/pic.png')!
    const md = plan.pages.find((p) => p.path === 'y/Link.md')!.markdown
    expect(md).toContain(`lh-file:${here.id}`)
    expect(md).not.toContain(`lh-file:${elsewhere.id}`)
  })

  it('invents no file for a name that is not in the vault', () => {
    const plan = planVaultImport(
      zipSync({
        'attachments/present.png': png(5),
        'C.md': strToU8('![[attachments/missing.png]]\n'),
      }),
    )
    expect(plan.files.map((f) => f.path)).toEqual(['attachments/present.png'])
    expect(plan.pages.find((p) => p.path === 'C.md')!.markdown).not.toContain('lh-file:')
  })
})
