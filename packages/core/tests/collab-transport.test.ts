import { describe, expect, it } from 'vitest'
import {
  DEDUPE_WINDOW,
  InboundWindow,
  MAX_BATCH_BYTES,
  MAX_BATCH_OPS,
  MAX_OP_BYTES,
  OUTBOUND_PAUSE_BYTES,
  OUTBOUND_RESUME_BYTES,
  OutboundQueue,
  REPLAY_SNAPSHOT_THRESHOLD,
  TRANSPORT_ENVELOPE_VERSION,
  applyBatch,
  checkEnvelopeVersion,
  classifySendFailure,
  payloadBytes,
  planReplay,
  utf8Length,
  type CollabEnvelope,
} from '../src/collaborative'

/** A payload of a known encoded size: `{"t":"xxxx"}` is 8 bytes of frame plus the text. */
const sized = (textBytes: number): { t: string } => ({ t: 'x'.repeat(textBytes) })
const FRAME = payloadBytes({ t: '' })

describe('utf8Length', () => {
  it('counts ASCII as one byte, Arabic as two, CJK as three and astral as four', () => {
    expect(utf8Length('abc')).toBe(3)
    expect(utf8Length('مرحبا')).toBe(10)
    expect(utf8Length('漢字')).toBe(6)
    expect(utf8Length('😀')).toBe(4)
  })

  it('agrees with TextEncoder on mixed text, including a lone surrogate', () => {
    const samples = ['', 'a', 'é', 'ص', '€', '😀 mixed مرحبا 漢', 'x\ud800y', '\udc00']
    for (const s of samples) expect(utf8Length(s)).toBe(new TextEncoder().encode(s).length)
  })

  it('makes an Arabic operation reach the cap sooner than a Latin one of the same length', () => {
    const latin = payloadBytes({ t: 'a'.repeat(1000) })
    const arabic = payloadBytes({ t: 'ع'.repeat(1000) })
    expect(arabic - latin).toBe(1000)
  })
})

describe('OutboundQueue: enqueue and size cap', () => {
  it('numbers operations from 1 and gives each a unique id', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const a = q.enqueue(sized(1))
    const b = q.enqueue(sized(1))
    expect(a.ok && a.envelope.seq).toBe(1)
    expect(b.ok && b.envelope.seq).toBe(2)
    expect(a.ok && a.envelope.opId).toBe('s1:1')
    expect(a.ok && a.envelope.v).toBe(TRANSPORT_ENVELOPE_VERSION)
  })

  it('refuses a single operation over 16 KB with op_too_large and queues nothing', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const r = q.enqueue(sized(MAX_OP_BYTES))
    expect(r).toEqual({ ok: false, error: 'op_too_large', bytes: MAX_OP_BYTES + FRAME })
    expect(q.length).toBe(0)
    expect(q.lastSeq).toBe(0)
  })

  it('accepts an operation exactly at the cap', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    expect(q.enqueue(sized(MAX_OP_BYTES - FRAME)).ok).toBe(true)
  })

  it('starts after startSeq when a session resumes', () => {
    const q = new OutboundQueue<{ t: string }>('s1', { startSeq: 40 })
    const r = q.enqueue(sized(1))
    expect(r.ok && r.envelope.seq).toBe(41)
    expect(q.lastAcked).toBe(40)
  })

  it('refuses pause and resume thresholds that would flap', () => {
    expect(() => new OutboundQueue('s', { pauseBytes: 100, resumeBytes: 100 })).toThrow(RangeError)
  })
})

describe('OutboundQueue: enqueueSplit', () => {
  const halve = (p: { t: string }): { t: string }[] | null =>
    p.t.length < 2 ? null : [{ t: p.t.slice(0, p.t.length / 2) }, { t: p.t.slice(p.t.length / 2) }]

  it('splits an oversize payload into pieces that each fit, in order', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const text = 'ab'.repeat(MAX_OP_BYTES) // 32 KB
    const r = q.enqueueSplit({ t: text }, halve)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.envelopes.length).toBeGreaterThanOrEqual(3)
    for (const e of r.envelopes) expect(e.bytes).toBeLessThanOrEqual(MAX_OP_BYTES)
    expect(r.envelopes.map((e) => e.payload.t).join('')).toBe(text)
    expect(r.envelopes.map((e) => e.seq)).toEqual(r.envelopes.map((_, i) => i + 1))
  })

  it('queues nothing when a piece cannot be split small enough', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const r = q.enqueueSplit(sized(MAX_OP_BYTES * 2), () => null)
    expect(r.ok).toBe(false)
    expect(q.length).toBe(0)
  })

  it('refuses a splitter whose pieces are not smaller, instead of looping', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const big = sized(MAX_OP_BYTES * 2)
    const r = q.enqueueSplit(big, (p) => [p, p])
    expect(r.ok).toBe(false)
    expect(q.length).toBe(0)
  })

  it('passes a payload that already fits straight through', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    const r = q.enqueueSplit(sized(10), halve)
    expect(r.ok && r.envelopes.length).toBe(1)
  })
})

describe('OutboundQueue: batching', () => {
  it('takes at most 50 operations per batch', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < 120; i += 1) q.enqueue(sized(1))
    expect(q.nextBatch()).toHaveLength(MAX_BATCH_OPS)
  })

  it('stops at 16 KB before 50 operations when the operations are large', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < 10; i += 1) q.enqueue(sized(4000 - FRAME))
    const batch = q.nextBatch()
    const total = batch.reduce((n, e) => n + e.bytes, 0)
    expect(batch).toHaveLength(4)
    expect(total).toBeLessThanOrEqual(MAX_BATCH_BYTES)
  })

  it('always takes the first operation even when it alone fills the batch', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    q.enqueue(sized(MAX_BATCH_BYTES - FRAME))
    q.enqueue(sized(1))
    const batch = q.nextBatch()
    expect(batch).toHaveLength(1)
    expect(batch[0]!.seq).toBe(1)
  })

  it('does not remove anything: a failed send is offered again in the same order', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < 5; i += 1) q.enqueue(sized(1))
    const first = q.nextBatch().map((e) => e.seq)
    const again = q.nextBatch().map((e) => e.seq)
    expect(again).toEqual(first)
    expect(q.length).toBe(5)
  })

  it('returns an empty batch when nothing is queued', () => {
    expect(new OutboundQueue('s1').nextBatch()).toEqual([])
  })
})

describe('OutboundQueue: cumulative acknowledgement', () => {
  const fill = (n: number) => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < n; i += 1) q.enqueue(sized(1))
    return q
  }

  it('releases everything up to the acked sequence and nothing after', () => {
    const q = fill(10)
    expect(q.ack(6)).toBe(6)
    expect(q.length).toBe(4)
    expect(q.nextBatch()[0]!.seq).toBe(7)
    expect(q.lastAcked).toBe(6)
  })

  it('ignores an older or repeated ack, so a delayed packet cannot move the queue back', () => {
    const q = fill(10)
    q.ack(6)
    expect(q.ack(3)).toBe(0)
    expect(q.ack(6)).toBe(0)
    expect(q.length).toBe(4)
  })

  it('clamps an ack beyond what was sent to the last sequence issued', () => {
    const q = fill(4)
    expect(q.ack(99)).toBe(4)
    expect(q.length).toBe(0)
    expect(q.lastAcked).toBe(4)
  })

  it('ignores NaN and negative acks', () => {
    const q = fill(4)
    expect(q.ack(Number.NaN)).toBe(0)
    expect(q.ack(-5)).toBe(0)
    expect(q.length).toBe(4)
  })

  it('tracks queued bytes down as acks arrive', () => {
    const q = fill(4)
    const per = q.bytesQueued / 4
    q.ack(2)
    expect(q.bytesQueued).toBe(per * 2)
  })
})

describe('OutboundQueue: resume after a reconnect', () => {
  it('resends only what the server has not applied, in the original order', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < 8; i += 1) q.enqueue(sized(1))
    const again = q.resumeFrom(5)
    expect(again.map((e) => e.seq)).toEqual([6, 7, 8])
  })

  it('resends everything when the server reports it applied nothing', () => {
    const q = new OutboundQueue<{ t: string }>('s1')
    for (let i = 0; i < 3; i += 1) q.enqueue(sized(1))
    expect(q.resumeFrom(0).map((e) => e.seq)).toEqual([1, 2, 3])
  })

  it('loses no operation across a drop after every second message', () => {
    // A socket that drops after each second message. Every drop triggers a resume with whatever the
    // server last acked. At the end the server must hold every operation exactly once, in order.
    const q = new OutboundQueue<{ t: string }>('s1', { maxBatchOps: 3 })
    const total = 40
    for (let i = 0; i < total; i += 1) q.enqueue({ t: `op${i}` })
    const server: number[] = []
    const window = new InboundWindow()
    let sentSinceDrop = 0
    let guard = 0
    while (q.length > 0 && guard < 500) {
      guard += 1
      const batch = q.nextBatch()
      for (const env of batch) {
        if (sentSinceDrop === 2) {
          // Connection drops. The server's ack is whatever it applied contiguously.
          sentSinceDrop = 0
          q.resumeFrom(window.contiguous)
          break
        }
        sentSinceDrop += 1
        const r = applyBatch(window, [env])
        for (const f of r.fresh) server.push(f.seq)
        q.ack(r.ackThrough)
      }
    }
    expect(q.length).toBe(0)
    expect(server).toEqual(Array.from({ length: total }, (_, i) => i + 1))
  })
})

describe('OutboundQueue: backpressure', () => {
  it('pauses at the high mark and sends nothing while paused', () => {
    const q = new OutboundQueue<{ t: string }>('s1', { pauseBytes: 1000, resumeBytes: 400 })
    for (let i = 0; i < 12; i += 1) q.enqueue(sized(100 - FRAME))
    expect(q.bytesQueued).toBe(1200)
    expect(q.isPaused).toBe(true)
    expect(q.nextBatch()).toEqual([])
  })

  it('stays paused between the marks and resumes only below the low mark', () => {
    const q = new OutboundQueue<{ t: string }>('s1', { pauseBytes: 1000, resumeBytes: 400 })
    for (let i = 0; i < 12; i += 1) q.enqueue(sized(100 - FRAME))
    q.ack(4) // 800 left: between the marks
    expect(q.isPaused).toBe(true)
    q.ack(8) // 400 left: not below the low mark
    expect(q.isPaused).toBe(true)
    q.ack(9) // 300 left
    expect(q.isPaused).toBe(false)
    expect(q.nextBatch().length).toBeGreaterThan(0)
  })

  it('does not pause just under the high mark', () => {
    const q = new OutboundQueue<{ t: string }>('s1', { pauseBytes: 1000, resumeBytes: 400 })
    for (let i = 0; i < 9; i += 1) q.enqueue(sized(100 - FRAME))
    expect(q.isPaused).toBe(false)
  })

  it('uses 2 MB and 512 KB by default', () => {
    expect(OUTBOUND_PAUSE_BYTES).toBe(2 * 1024 * 1024)
    expect(OUTBOUND_RESUME_BYTES).toBe(512 * 1024)
  })
})

describe('InboundWindow: duplicate suppression', () => {
  it('accepts an id once and refuses the repeat', () => {
    const w = new InboundWindow()
    expect(w.accept('a')).toBe(true)
    expect(w.accept('a')).toBe(false)
    expect(w.has('a')).toBe(true)
  })

  it('forgets the oldest id once the window is full', () => {
    const w = new InboundWindow(3)
    for (const id of ['a', 'b', 'c']) w.accept(id)
    w.accept('d')
    expect(w.size).toBe(3)
    expect(w.has('a')).toBe(false)
    expect(w.has('b')).toBe(true)
  })

  it('keeps its memory bounded over a long session', () => {
    const w = new InboundWindow(50)
    for (let i = 0; i < 10_000; i += 1) w.accept(`id${i}`)
    expect(w.size).toBe(50)
    expect(w.has('id9999')).toBe(true)
    expect(w.has('id9949')).toBe(false)
  })

  it('holds 1,000 ids by default', () => {
    const w = new InboundWindow()
    for (let i = 0; i < DEDUPE_WINDOW + 5; i += 1) w.accept(`x${i}`)
    expect(w.size).toBe(DEDUPE_WINDOW)
  })

  it('rejects a nonsense capacity', () => {
    expect(() => new InboundWindow(0)).toThrow(RangeError)
    expect(() => new InboundWindow(1.5)).toThrow(RangeError)
  })
})

describe('applyBatch', () => {
  const env = (seq: number, v = TRANSPORT_ENVELOPE_VERSION): CollabEnvelope<string> => ({
    v,
    opId: `s:${seq}`,
    seq,
    payload: `p${seq}`,
    bytes: 4,
  })

  it('applies a duplicate delivery once', () => {
    const w = new InboundWindow()
    const batch = [env(1), env(2), env(3)]
    const first = applyBatch(w, batch)
    const second = applyBatch(w, batch)
    expect(first.fresh).toHaveLength(3)
    expect(second.fresh).toHaveLength(0)
    expect(second.duplicates).toBe(3)
  })

  it('acknowledges up to the last contiguous operation and stops at a gap', () => {
    const w = new InboundWindow()
    const r = applyBatch(w, [env(1), env(2), env(4), env(5)])
    expect(r.ackThrough).toBe(2)
    expect(r.fresh.map((e) => e.seq)).toEqual([1, 2, 4, 5])
  })

  it('moves the ack across a gap once the missing operation arrives', () => {
    const w = new InboundWindow()
    const a = applyBatch(w, [env(1), env(2), env(4)])
    expect(a.ackThrough).toBe(2)
    const b = applyBatch(w, [env(3)])
    expect(b.ackThrough).toBe(4)
  })

  it('refuses a batch with an unknown envelope version and applies none of it', () => {
    const w = new InboundWindow()
    const r = applyBatch(w, [env(1), env(2, 99)])
    expect(r.refused).toBe('unsupported_envelope')
    expect(r.fresh).toEqual([])
    expect(r.ackThrough).toBe(0)
    expect(w.size).toBe(0)
  })

  it('starts from a resumed sequence number', () => {
    const w = new InboundWindow(DEDUPE_WINDOW, 10)
    expect(applyBatch(w, [env(11), env(12)]).ackThrough).toBe(12)
    expect(applyBatch(w, [env(5)]).ackThrough).toBe(12)
  })

  it('does not move the ack back for an old duplicate', () => {
    const w = new InboundWindow()
    applyBatch(w, [env(1), env(2), env(3)])
    const r = applyBatch(w, [env(2)])
    expect(r.ackThrough).toBe(3)
  })
})

describe('checkEnvelopeVersion', () => {
  it('accepts only the current version', () => {
    expect(checkEnvelopeVersion(TRANSPORT_ENVELOPE_VERSION)).toBe('ok')
    expect(checkEnvelopeVersion(TRANSPORT_ENVELOPE_VERSION + 1)).toBe('unsupported_envelope')
    expect(checkEnvelopeVersion(undefined)).toBe('unsupported_envelope')
    expect(checkEnvelopeVersion('1')).toBe('unsupported_envelope')
  })
})

describe('planReplay', () => {
  it('says current when the client is level with the server', () => {
    expect(planReplay(40, 40, 1)).toEqual({ kind: 'current' })
  })

  it('replays from the first missing operation', () => {
    expect(planReplay(40, 45, 1)).toEqual({ kind: 'replay', from: 41, count: 5 })
  })

  it('sends a snapshot when the backlog is over 500', () => {
    expect(planReplay(0, REPLAY_SNAPSHOT_THRESHOLD + 1, 1)).toEqual({
      kind: 'snapshot',
      reason: 'backlog',
    })
  })

  it('replays a backlog of exactly 500', () => {
    expect(planReplay(0, REPLAY_SNAPSHOT_THRESHOLD, 1).kind).toBe('replay')
  })

  it('sends a snapshot when the missing operations have left the replay ring', () => {
    // The ring starts at 4,000, the client stopped at 100: operation 101 is gone.
    expect(planReplay(100, 4_050, 4_000)).toEqual({ kind: 'snapshot', reason: 'backlog' })
  })

  it('replays when the first missing operation is exactly the ring start', () => {
    expect(planReplay(3_999, 4_010, 4_000)).toEqual({ kind: 'replay', from: 4_000, count: 11 })
  })

  it('sends a snapshot to a client that claims to be ahead of the server', () => {
    expect(planReplay(50, 40, 1)).toEqual({ kind: 'snapshot', reason: 'ahead' })
  })

  it('sends a snapshot for a nonsense position', () => {
    expect(planReplay(-1, 40, 1).kind).toBe('snapshot')
    expect(planReplay(Number.NaN, 40, 1).kind).toBe('snapshot')
    expect(planReplay(1.5, 40, 1).kind).toBe('snapshot')
  })
})

describe('classifySendFailure', () => {
  it('never retries a 403', () => {
    expect(classifySendFailure(403, 0)).toEqual({ retry: false, reason: 'forbidden' })
    expect(classifySendFailure(403, 9, 100)).toEqual({ retry: false, reason: 'forbidden' })
  })

  it('never retries an unsupported envelope, and tells the client to split a too-large op', () => {
    expect(classifySendFailure(426, 0)).toEqual({ retry: false, reason: 'unsupported_envelope' })
    expect(classifySendFailure(413, 0)).toEqual({ retry: false, reason: 'op_too_large' })
  })

  it('obeys a server retry-after, capped', () => {
    expect(classifySendFailure(429, 0, 2_500)).toEqual({ retry: true, afterMs: 2_500 })
    expect(classifySendFailure(429, 0, 999_999)).toEqual({ retry: true, afterMs: 30_000 })
    expect(classifySendFailure(429, 0, 0)).toEqual({ retry: true, afterMs: 0 })
  })

  it('backs off exponentially on a network failure and stops growing at the cap', () => {
    const waits = [0, 1, 2, 3, 4, 5, 6, 7, 20, 99].map(
      (a) => (classifySendFailure('network', a) as { afterMs: number }).afterMs,
    )
    expect(waits.slice(0, 4)).toEqual([500, 1_000, 2_000, 4_000])
    expect(Math.max(...waits)).toBe(30_000)
    for (let i = 1; i < waits.length; i += 1)
      expect(waits[i]!).toBeGreaterThanOrEqual(waits[i - 1]!)
  })
})
