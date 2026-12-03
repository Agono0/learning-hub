/** LiveText: two editors over one fake op log converge (spec 09 COL-001). */
import { describe, expect, it } from 'vitest'
import { seedOps, type Op, type PulledOps } from '@learning-hub/core/collab-merge'
import { LiveText } from '@/components/collab/live-text'

function server(initial: Op[] = []) {
  const log: Op[] = [...initial]
  const transport = {
    async push(ops: Op[]) {
      log.push(...ops)
    },
    async pull(after: number): Promise<PulledOps> {
      const ops = log.slice(after).map((op, i) => ({ seq: after + i + 1, op }))
      return { ops, nextAfter: log.length, hasMore: false }
    },
  }
  return { transport, log }
}

describe('LiveText', () => {
  const seed = seedOps([
    { id: 'b1', text: 'Hello world' },
    { id: 'b2', text: 'مرحبا' },
  ])

  it('reports the seeded rows once and then nothing', async () => {
    const s = server(seed)
    const a = new LiveText('A', s.transport)
    const first = await a.sync()
    expect(first.changed).toEqual([
      { blockId: 'b1', text: 'Hello world' },
      { blockId: 'b2', text: 'مرحبا' },
    ])
    expect((await a.sync()).changed).toEqual([])
  })

  it('carries a local edit to the other editor', async () => {
    const s = server(seed)
    const a = new LiveText('A', s.transport)
    const b = new LiveText('B', s.transport)
    await a.sync()
    await b.sync()
    a.localEdit('b1', 'Hello big world')
    await a.sync()
    const got = await b.sync()
    expect(got.changed).toEqual([{ blockId: 'b1', text: 'Hello big world' }])
  })

  it('merges concurrent edits in one row to the same text on both sides', async () => {
    const s = server(seed)
    const a = new LiveText('A', s.transport)
    const b = new LiveText('B', s.transport)
    await a.sync()
    await b.sync()
    a.localEdit('b1', 'Hello world!')
    b.localEdit('b1', '>> Hello world')
    await a.sync()
    await b.sync()
    await a.sync()
    expect(a.session.doc.textOf('b1')).toBe(b.session.doc.textOf('b1'))
    expect(a.session.doc.textOf('b1')).toBe('>> Hello world!')
  })

  it('does not echo a row back that this editor just typed', async () => {
    const s = server(seed)
    const a = new LiveText('A', s.transport)
    await a.sync()
    a.localEdit('b2', 'مرحبا بك')
    expect((await a.sync()).changed).toEqual([])
  })

  it('adds a block it has never seen as a new row of the document', async () => {
    const s = server(seed)
    const a = new LiveText('A', s.transport)
    const b = new LiveText('B', s.transport)
    await a.sync()
    await b.sync()
    a.localEdit('new1', 'fresh')
    await a.sync()
    expect((await b.sync()).changed).toEqual([{ blockId: 'new1', text: 'fresh' }])
  })

  it('keeps queued ops when the send fails and sends them later', async () => {
    const s = server(seed)
    let fail = true
    const flaky = {
      push: async (ops: Op[]) => {
        if (fail) throw new Error('offline')
        return s.transport.push(ops)
      },
      pull: s.transport.pull,
    }
    const a = new LiveText('A', flaky)
    await a.sync()
    a.localEdit('b1', 'Hello there')
    await expect(a.sync()).rejects.toThrow('offline')
    expect(a.queued).toBeGreaterThan(0)
    fail = false
    await a.sync()
    expect(a.queued).toBe(0)
  })
})
