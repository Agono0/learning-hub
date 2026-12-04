/**
 * Main-thread side of the LAN listener relay (see hub/protocol.ts).
 *
 * The worker cannot reach Tauri IPC, so this runs the shell's `lan_*` commands for it and forwards
 * `lan://connection` events in. It holds no state about sessions and applies no rule: admission and
 * the sync routes stay in the worker (`SessionAdmission`, `LanSessionServer`). The Tauri modules
 * load dynamically so browser bundles never touch them.
 */
import type { HubLanFromWorker, HubLanToWorker } from '@/hub/protocol'

type Post = (message: HubLanToWorker, transfer?: Transferable[]) => void

interface TauriCore {
  invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>
}
interface TauriEvent {
  listen<T>(event: string, handler: (e: { payload: T }) => void): Promise<() => void>
}

let unlisten: Promise<() => void> | null = null

const core = (): Promise<TauriCore> => import('@tauri-apps/api/core') as Promise<TauriCore>
const events = (): Promise<TauriEvent> => import('@tauri-apps/api/event') as Promise<TauriEvent>

function fail(post: Post, rid: number, err: unknown): void {
  post({
    type: 'lan-result',
    rid,
    ok: false,
    message: err instanceof Error ? err.message : String(err),
  })
}

/** The shell reports a read that ran out of time with this text; the worker maps it to 'deadline'. */
function readFailure(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err)
  return /timed out|deadline|would block/i.test(text) ? 'deadline' : text
}

async function listen(rid: number, post: Post): Promise<void> {
  try {
    const { invoke } = await core()
    const { listen: on } = await events()
    // Subscribe before the socket opens so the first connection cannot be missed.
    unlisten ??= on<{ id: number; peer: string }>('lan://connection', ({ payload }) => {
      post({ type: 'lan-open', id: payload.id, peer: payload.peer })
    })
    await unlisten
    const port = await invoke<number>('lan_listen_start')
    post({ type: 'lan-result', rid, ok: true, port })
  } catch (err) {
    fail(post, rid, err)
  }
}

async function read(
  message: Extract<HubLanFromWorker, { type: 'lan-read' }>,
  post: Post,
): Promise<void> {
  try {
    const { invoke } = await core()
    const raw = await invoke<number[] | Uint8Array>('lan_read', {
      id: message.id,
      limitBytes: message.limitBytes,
      deadlineMs: message.deadlineMs,
    })
    const bytes = Uint8Array.from(raw).buffer as ArrayBuffer
    post({ type: 'lan-result', rid: message.rid, ok: true, bytes }, [bytes])
  } catch (err) {
    post({ type: 'lan-result', rid: message.rid, ok: false, message: readFailure(err) })
  }
}

async function write(
  message: Extract<HubLanFromWorker, { type: 'lan-write' }>,
  post: Post,
): Promise<void> {
  try {
    const { invoke } = await core()
    await invoke('lan_write', {
      id: message.id,
      status: message.status,
      headers: message.headers,
      body: Array.from(new Uint8Array(message.body)),
    })
    post({ type: 'lan-result', rid: message.rid, ok: true })
  } catch (err) {
    fail(post, message.rid, err)
  }
}

export function handleLanMessage(message: { type?: string }, post: Post): boolean {
  const msg = message as HubLanFromWorker
  switch (msg.type) {
    case 'lan-listen':
      void listen(msg.rid, post)
      return true
    case 'lan-read':
      void read(msg, post)
      return true
    case 'lan-write':
      void write(msg, post)
      return true
    case 'lan-close':
      void core()
        .then(({ invoke }) => invoke('lan_close', { id: msg.id }))
        .catch(() => {})
      return true
    case 'lan-stop':
      void core()
        .then(({ invoke }) => invoke('lan_listen_stop'))
        .catch(() => {})
      return true
    default:
      return false
  }
}
