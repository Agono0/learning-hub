/** Attachments with identical bytes are stored once, and every reference follows. */
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { planVaultImport } from '../src/vault/index'

const png = (n: number) => new Uint8Array([137, 80, 78, 71, n, n, n])

describe('attachment dedupe', () => {
  it('keeps one file for two identical ones and points both embeds at it', () => {
    const plan = planVaultImport(
      zipSync({
        'A.md': strToU8('![[attachments/one.png]]\n\n![[attachments/two.png]]\n'),
        'attachments/one.png': png(1),
        'attachments/two.png': png(1),
        'attachments/other.png': png(2),
      }),
    )
    expect(plan.files.map((f) => f.name).sort()).toEqual(['one.png', 'other.png'])
    expect(plan.dedupedFiles).toBe(1)
    const keptId = plan.files.find((f) => f.name === 'one.png')!.id
    const md = plan.pages[0]!.markdown
    expect(md.split(`lh-file:${keptId}`)).toHaveLength(3)
    expect(plan.issues.some((i) => /stored once/.test(i.message))).toBe(true)
  })
  it('prefers a referenced file over an unreferenced twin', () => {
    const plan = planVaultImport(
      zipSync({
        'A.md': strToU8('![[zzz-long-name.png]]\n'),
        'a.png': png(3),
        'zzz-long-name.png': png(3),
      }),
    )
    expect(plan.files.map((f) => f.name)).toEqual(['zzz-long-name.png'])
  })
  it('does not merge files that only differ in content', () => {
    const plan = planVaultImport(
      zipSync({ 'a.png': png(4), 'b.png': png(5), 'c.bin': new Uint8Array([1, 2]) }),
    )
    expect(plan.files).toHaveLength(3)
    expect(plan.dedupedFiles).toBe(0)
  })
  it('moves canvas file cards to the kept file', () => {
    const canvas = JSON.stringify({
      nodes: [
        {
          id: 'n1',
          type: 'file',
          file: 'attachments/two.png',
          x: 0,
          y: 0,
          width: 100,
          height: 100,
        },
      ],
      edges: [],
    })
    const plan = planVaultImport(
      zipSync({
        'attachments/one.png': png(1),
        'attachments/two.png': png(1),
        'M.canvas': strToU8(canvas),
      }),
    )
    const node = plan.canvases[0]!.doc.nodes[0] as { fileId: string }
    expect(plan.files).toHaveLength(1)
    expect(node.fileId).toBe(plan.files[0]!.id)
  })
})
