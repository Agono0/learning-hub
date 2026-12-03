import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * A hub frame is either a reply or a request, and the two are told apart by shape.
 * A `lan-write` frame carries `status`, `headers` and a `body` as well, so the reply
 * branch has to exclude it by its `type` discriminant: getting that wrong either drops
 * real replies (the hub hangs with no error) or answers a request with another
 * request's body.
 */
class FakeWorker {
  static instances: FakeWorker[] = []
  listeners: Record<string, Array<(e: { data: unknown }) => void>> = {}
  posted: Array<Record<string, unknown>> = []
  constructor(public url: URL) {
    FakeWorker.instances.push(this)
  }
  addEventListener(name: string, fn: (e: { data: unknown }) => void) {
    ;(this.listeners[name] ??= []).push(fn)
  }
  postMessage(message: Record<string, unknown>) {
    this.posted.push(message)
  }
  terminate() {}
  deliver(data: unknown) {
    for (const fn of this.listeners.message ?? []) fn({ data })
  }
}

/** Load the module with the hub-worker transport selected, so `apiGet` goes over it. */
async function loadTransport() {
  vi.resetModules()
  FakeWorker.instances = []
  process.env.NEXT_PUBLIC_LEARNING_HUB_TARGET = 'tauri'
  vi.stubGlobal('window', { addEventListener: () => undefined })
  vi.stubGlobal('Worker', FakeWorker)
  return import('@/lib/transport')
}

/** One request in flight, with the fake worker that will answer it. */
async function startRequest(t: { apiGet: (p: string) => Promise<unknown> }) {
  const promise = t.apiGet('/api/thing')
  await vi.waitFor(() => expect(FakeWorker.instances.length).toBe(1))
  const worker = FakeWorker.instances[0]!
  worker.deliver({ type: 'ready', persistent: true })
  await vi.waitFor(() => expect(worker.posted.filter((m) => m.type === 'request').length).toBe(1))
  const request = worker.posted.find((m) => m.type === 'request') as { id: number }
  return { promise, worker, request }
}

/** How a promise stands after a moment: settled, or still waiting. */
async function outcome(promise: Promise<unknown>): Promise<string> {
  return Promise.race([
    promise.then(
      () => 'settled',
      () => 'settled',
    ),
    new Promise<string>((resolve) => setTimeout(() => resolve('still pending'), 100)),
  ])
}

afterEach(() => {
  delete process.env.NEXT_PUBLIC_LEARNING_HUB_TARGET
  vi.unstubAllGlobals()
})

describe('the hub reply branch tells a reply from a lan-write frame', () => {
  it('answers a request with the protocol bare reply', async () => {
    const t = await loadTransport()
    const { promise, worker, request } = await startRequest(t)
    worker.deliver({
      id: request.id,
      status: 200,
      headers: {},
      body: { kind: 'json', text: '{"ok":true}' },
    })
    await expect(promise).resolves.toEqual({ ok: true })
  })

  it('does not answer a request with a lan-write frame, which carries status and a body too', async () => {
    const t = await loadTransport()
    const { promise, worker, request } = await startRequest(t)
    worker.deliver({
      type: 'lan-write',
      rid: 7,
      id: request.id,
      status: 200,
      headers: { 'content-type': 'application/json' },
      body: new ArrayBuffer(8),
    })
    expect(await outcome(promise)).toBe('still pending')
  })
})
