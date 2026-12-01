// Spec 25 test contract: PLAT-1127.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OnlineSocket } from '../src/lib/online-socket'

class FakeWS {
  static CONNECTING = 0
  static OPEN = 1
  static instances: FakeWS[] = []
  readyState = 0
  sent: string[] = []
  closed = false
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(public url: string) {
    FakeWS.instances.push(this)
  }
  send(d: string) {
    this.sent.push(d)
  }
  close() {
    this.closed = true
  }
  open() {
    this.readyState = 1
    this.onopen?.()
  }
  drop() {
    this.readyState = 3
    this.onclose?.()
  }
}

function make(joinCount: { n: number }) {
  return new OnlineSocket({
    url: 'ws://test.invalid/x',
    onState: () => {},
    onOpen: (s) => s.send({ type: 'join', nonce: ++joinCount.n }),
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  FakeWS.instances = []
})

describe('OnlineSocket lifecycle (fake WebSocket, no network)', () => {
  it('send while CONNECTING is dropped (documented), join goes out on open', () => {
    vi.stubGlobal('WebSocket', FakeWS)
    const c = { n: 0 }
    const s = make(c)
    s.connect()
    s.send({ type: 'early' })
    const ws = FakeWS.instances[0]
    expect(ws.sent).toEqual([])
    ws.open()
    expect(ws.sent.map((x) => JSON.parse(x).type)).toEqual(['join'])
  })

  it('delayed open still joins exactly once, no timer involved', () => {
    vi.useFakeTimers()
    vi.stubGlobal('WebSocket', FakeWS)
    const c = { n: 0 }
    const s = make(c)
    s.connect()
    vi.advanceTimersByTime(5000)
    const ws = FakeWS.instances[0]
    expect(ws.sent).toEqual([])
    ws.open()
    expect(ws.sent).toHaveLength(1)
    s.close()
  })

  it('reconnect re-joins with a freshly built payload (not a cached one)', () => {
    vi.useFakeTimers()
    vi.stubGlobal('WebSocket', FakeWS)
    const c = { n: 0 }
    const s = make(c)
    s.connect()
    FakeWS.instances[0].open()
    FakeWS.instances[0].drop()
    vi.advanceTimersByTime(3000)
    expect(FakeWS.instances).toHaveLength(2)
    FakeWS.instances[1].open()
    const n0 = JSON.parse(FakeWS.instances[0].sent[0]).nonce
    const n1 = JSON.parse(FakeWS.instances[1].sent[0]).nonce
    expect(n1).not.toBe(n0)
    s.close()
  })

  it('intentional close stops reconnects and detaches listeners', () => {
    vi.useFakeTimers()
    vi.stubGlobal('WebSocket', FakeWS)
    const c = { n: 0 }
    const s = make(c)
    s.connect()
    const ws = FakeWS.instances[0]
    ws.open()
    s.close()
    expect(ws.closed).toBe(true)
    expect(ws.onopen).toBeNull()
    expect(ws.onclose).toBeNull()
    expect(ws.onmessage).toBeNull()
    vi.advanceTimersByTime(60000)
    expect(FakeWS.instances).toHaveLength(1)
    expect(c.n).toBe(1)
  })

  it('late open on a closed socket does not join', () => {
    vi.stubGlobal('WebSocket', FakeWS)
    const c = { n: 0 }
    const s = make(c)
    s.connect()
    const ws = FakeWS.instances[0]
    const staleOpen = ws.onopen
    s.disconnect()
    staleOpen?.()
    expect(c.n).toBe(0)
  })
})

describe('OnlineSocket give-up and retry (COL-1850, COL-1851)', () => {
  it('reports each retry, gives up after the budget, and retry() starts over', () => {
    vi.useFakeTimers()
    vi.stubGlobal('WebSocket', FakeWS)
    const statuses: string[] = []
    const attempts: number[] = []
    const s = new OnlineSocket({
      url: 'ws://test.invalid/x',
      onState: () => {},
      onStatusChange: (st) => statuses.push(st),
      onReconnecting: (n, max) => attempts.push(n * 100 + max),
    })
    s.connect()
    for (let i = 0; i < 6; i++) {
      FakeWS.instances[FakeWS.instances.length - 1]!.drop()
      vi.advanceTimersByTime(20_000)
    }
    expect(attempts).toEqual([105, 205, 305, 405, 505])
    expect(statuses.at(-1)).toBe('gave_up')
    const before = FakeWS.instances.length
    vi.advanceTimersByTime(60_000)
    expect(FakeWS.instances.length).toBe(before)

    s.retry()
    expect(FakeWS.instances.length).toBe(before + 1)
    FakeWS.instances.at(-1)!.open()
    expect(statuses.at(-1)).toBe('connected')
  })

  it('retry() does nothing after an intentional close', () => {
    vi.stubGlobal('WebSocket', FakeWS)
    const s = new OnlineSocket({ url: 'ws://test.invalid/x', onState: () => {} })
    s.connect()
    s.close()
    const n = FakeWS.instances.length
    s.retry()
    expect(FakeWS.instances.length).toBe(n)
  })
})

describe('OnlineSocket room frames', () => {
  it('routes the welcome frame and keeps the socket open on a timer refusal', () => {
    vi.stubGlobal('WebSocket', FakeWS)
    const welcomes: unknown[] = []
    const refusals: string[] = []
    const refused: string[] = []
    const statuses: string[] = []
    const s = new OnlineSocket({
      url: 'ws://test.invalid/x',
      onState: () => {},
      onStatusChange: (st) => statuses.push(st),
      onWelcome: (w) => welcomes.push(w),
      onTimerRefused: (code) => refusals.push(code),
      onRefused: (code) => refused.push(code),
    })
    s.connect()
    const ws = FakeWS.instances.at(-1)!
    ws.open()

    ws.onmessage?.({
      data: JSON.stringify({
        type: 'welcome',
        participantId: 'anon_abc',
        hostId: 'anon_abc',
        serverNowMs: 1000,
      }),
    })
    expect(welcomes).toEqual([{ participantId: 'anon_abc', hostId: 'anon_abc', serverNowMs: 1000 }])

    ws.onmessage?.({ data: JSON.stringify({ type: 'timer_refused', code: 'not-allowed' }) })
    expect(refusals).toEqual(['not-allowed'])
    // A refused timer frame is not a join refusal: the socket stays connected and usable.
    expect(ws.closed).toBe(false)
    expect(statuses.at(-1)).toBe('connected')
    expect(s.send({ type: 'timer_start' })).toBeUndefined()
    expect(ws.sent.map((x) => JSON.parse(x).type)).toEqual(['timer_start'])

    // A join refusal still reaches the join handler (which stops reconnection).
    ws.onmessage?.({ data: JSON.stringify({ type: 'error', code: 'replayed' }) })
    expect(refused).toEqual(['replayed'])
  })
})
