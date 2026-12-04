import { describe, expect, it } from 'vitest'
import { CollabSession, type Op, type SessionTransport } from '../src/collab-merge'

/** An in-memory server: an append-only list with sequence numbers and dedupe by JSON. */
function fakeServer(pageSize = 500, failPulls = { n: 0 }) {
  const log: { seq: number; op: Op; key: string }[] = []
  const transport = (failPushes = { n: 0 }): SessionTransport => ({
    async push(ops) {
      if (failPushes.n > 0) {
        failPushes.n -= 1
        throw new Error('offline')
      }
      for (const op of ops) {
        const key = JSON.stringify(op)
        if (!log.some((l) => l.key === key)) log.push({ seq: log.length + 1, op, key })
      }
    },
    async pull(after) {
      if (failPulls.n > 0) {
        failPulls.n -= 1
        throw new Error('offline')
      }
      const rest = log.filter((l) => l.seq > after)
      const page = rest.slice(0, pageSize)
      return {
        ops: page.map((l) => ({ seq: l.seq, op: l.op })),
        nextAfter: page.length ? page[page.length - 1]!.seq : after,
        hasMore: rest.length > page.length,
      }
    },
  })
  return { log, transport, failPulls }
}

describe('CollabSession', () => {
  it('two sessions converge through the server after concurrent edits', async () => {
    const server = fakeServer()
    const a = new CollabSession('A', server.transport())
    const b = new CollabSession('B', server.transport())
    a.queue(a.doc.insertBlock(0, 'p'))
    a.queue(a.doc.insertText('p', 0, 'hello'))
    await a.sync()
    await b.sync()
    a.queue(a.doc.insertText('p', 5, ' world'))
    b.queue(b.doc.insertText('p', 0, 'أهلا '))
    b.queue(b.doc.insertBlock(1, 'q'))
    await a.sync()
    await b.sync()
    await a.sync()
    expect(a.doc.toJSON()).toBe(b.doc.toJSON())
    expect(a.doc.blockIds()).toEqual(['p', 'q'])
    expect(a.queued).toBe(0)
  })

  it('keeps ops queued when a send fails, then sends them in order', async () => {
    const server = fakeServer()
    const fail = { n: 1 }
    const a = new CollabSession('A', server.transport(fail))
    a.queue(a.doc.insertBlock(0, 'p'))
    a.queue(a.doc.insertText('p', 0, 'hi'))
    await expect(a.sync()).rejects.toThrow('offline')
    expect(a.queued).toBe(3)
    const report = await a.sync()
    expect(report.pushed).toBe(3)
    expect(server.log.map((l) => l.op.k)).toEqual(['bi', 'ti', 'ti'])
  })

  it('reads across pages and reports ops that wait for a missing dependency', async () => {
    const server = fakeServer(2)
    const a = new CollabSession('A', server.transport())
    a.queue(a.doc.insertBlock(0, 'p'))
    a.queue(a.doc.insertText('p', 0, 'abcde'))
    await a.sync()
    const b = new CollabSession('B', server.transport())
    const report = await b.sync()
    expect(report.pulled).toBe(6)
    expect(b.doc.textOf('p')).toBe('abcde')
    expect(b.lastSeq).toBe(6)
    // A server that sends an op before its anchor leaves it pending.
    const lone: SessionTransport = {
      async push() {},
      async pull() {
        const second = a.doc.log[2]!
        return { ops: [{ seq: 1, op: second }], nextAfter: 1, hasMore: false }
      },
    }
    const c = new CollabSession('C', lone)
    expect((await c.sync()).pending).toBe(1)
  })

  it('resumes from a seed without replaying what it already holds', async () => {
    const server = fakeServer()
    const a = new CollabSession('A', server.transport())
    a.queue(a.doc.insertBlock(0, 'p'))
    await a.sync()
    const b = new CollabSession('B', server.transport(), { after: a.lastSeq, ops: a.doc.log })
    const report = await b.sync()
    expect(report.pulled).toBe(0)
    expect(b.doc.blockIds()).toEqual(['p'])
  })

  describe('CollabSession reconnect (COL-010 rule 7)', () => {
    it('takes the server state and counts a divergence when the reconnect disagrees', async () => {
      const server = fakeServer()
      const a = new CollabSession('A', server.transport())
      a.queue(a.doc.insertBlock(0, 'p'))
      a.queue(a.doc.insertText('p', 0, 'hi'))
      const first = await a.sync()
      expect(first.divergence).toBeNull()

      // A client that applied an edit the log does not have: the document now says something the
      // server cannot replay. This is the state rule 7 exists to catch.
      a.doc.insertText('p', 0, 'X')
      expect(a.doc.textOf('p')).toBe('Xhi')
      server.failPulls.n = 1
      await expect(a.sync()).rejects.toThrow('offline')

      const back = await a.sync()
      expect(back.divergence).toEqual({ diverged: true, counter: 1 })
      expect(a.doc.textOf('p')).toBe('hi')
      expect(a.divergenceCount).toBe(1)

      // The next reconnect with nothing wrong reports no divergence and does not raise the counter.
      server.failPulls.n = 1
      await expect(a.sync()).rejects.toThrow('offline')
      const quiet = await a.sync()
      expect(quiet.divergence).toEqual({ diverged: false, counter: 1 })
      expect(a.divergenceCount).toBe(1)
    })

    it('keeps the ops this person typed when it takes the server state', async () => {
      const server = fakeServer()
      const fail = { n: 0 }
      const a = new CollabSession('A', server.transport(fail))
      a.queue(a.doc.insertBlock(0, 'p'))
      await a.sync()

      // Offline: the edit is in the document and in the outbox, and the server has not seen it.
      a.queue(a.doc.insertText('p', 0, 'typed'))
      fail.n = 1
      await expect(a.sync()).rejects.toThrow('offline')
      const back = await a.sync()
      expect(back.pushed).toBeGreaterThan(0)
      expect(back.divergence).toEqual({ diverged: false, counter: 0 })
      expect(a.doc.textOf('p')).toBe('typed')
      expect(a.queued).toBe(0)
    })
  })
})
