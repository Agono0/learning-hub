/**
 * Hub worker — the whole backend, running inside a dedicated webview worker:
 * sqlite-wasm (OPFS-persisted) + the runtime-neutral handlers, speaking the
 * {@link ./protocol} message contract. Spawned from the main thread as a bundled
 * static asset (`new Worker('/hub/worker.js', { type: 'module' })`, see lib/transport.ts):
 * scripts/build-hub-worker.mjs bundles this file with esbuild, because a worker chunk
 * inside the Next graph cannot be given a browser alias for the Node built-ins this
 * graph resolves.
 *
 * ── DB recipe (Tauri webview) ───────────────────────────────────────────────
 * `packages/db`'s initDb cannot opt into a VFS: `SqliteWasmOpenOptions.vfs`
 * exists on the driver, but `DbInitOptions` never forwards it — and the
 * opfs-sahpool VFS additionally must be INSTALLED first (it locks the pool's
 * SyncAccessHandles at install time, so sqlite-wasm does not auto-register
 * it). So the worker does the wiring itself, using exported packages/db +
 * driver APIs:
 *
 *   1. `initSqliteWasm()` then `installOpfsSAHPoolVfs({ name: 'opfs-sahpool' })`
 *      and `sqlite3_vfs_register(<pool>, 1)` — the pool becomes the DEFAULT
 *      VFS, which is exactly what `initDb`'s `vfs ?? null` resolves to.
 *   2. `initDb({ driver: 'sqlite-wasm', path })` — opens through the pool and
 *      brings the database up to schema.ts (missing tables from runtime DDL,
 *      versioned migrations, indexes, views), then wires drizzle.
 *
 * Everything written through opfs-sahpool persists immediately (crash-safe);
 * `dispose` (sent by the main thread on pagehide) additionally CLOSES the
 * handle cleanly, releasing the pool's SyncAccessHandles before unload.
 *
 * ── Request pipeline ────────────────────────────────────────────────────────
 * Protocol message → `new Request('http://hub.local' + path…)` (form bodies
 * rebuilt as FormData with File objects; GET/HEAD carry no body) → registry
 * match → handler → serialize: JSON/text as {kind:'json',text}, everything
 * else as {kind:'bytes',bytes} (ArrayBuffers are transferred, not cloned);
 * text/plain streams WITHOUT content-disposition (the AI chat) are piped as
 * stream-open/stream-chunk/stream-end messages instead of buffered.
 */
/// <reference lib="webworker" />
import { getRawDb, initDb } from '@learning-hub/db/client'
// Registers the migration list before initDb opens a fresh database: client.ts no longer imports
// the migrations itself, so the worker's own boot path is what makes a first open migrate.
import '@learning-hub/db/migrations'
import { initSqliteWasm } from '@learning-hub/db/driver/sqlite-wasm'
import { matchRoute } from './handlers-registry'
import type { HubFromWorker, HubInitMessage, HubRequestMessage, HubToWorker } from './protocol'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { setNetworkFetch } from '@learning-hub/ai-adapters/src/network'
import { setRemoteFetch } from '../server/net'
import { createBridgedFetch, type NetBridge } from './net-bridge'
import { createLanRelay, type LanRelay } from './lan-relay'
import { setLanBridgeFactory } from '../server/nearby/lan-bridge-factory'
import { markInProcess } from '../lib/in-process-mark'

/** DedicatedWorkerGlobalScope with the protocol's typed postMessage. */
const ctx = self as unknown as {
  postMessage(message: HubFromWorker, transfer?: Transferable[]): void
  addEventListener(type: 'message', listener: (event: MessageEvent<HubToWorker>) => void): void
}

let ready = false

/**
 * Plugins, loaded once, lazily.
 *
 * The import is dynamic so the core barrel stays out of the boot closure; it is kicked off as soon
 * as the worker is ready, and `serveRequest` awaits it only when a request matches no built-in
 * route — which is exactly the case a plugin-provided route creates.
 */
let pluginsReady: Promise<unknown> | null = null
function ensurePlugins(): Promise<unknown> {
  if (pluginsReady === null) {
    pluginsReady = import('@/lib/plugins')
      .then((mod) => mod.ensurePluginsLoaded())
      .catch((err) => {
        // Non-fatal, same as before: the worker serves built-in routes either way.
        console.warn('[hub-worker] plugin bootstrap skipped:', err)
        return undefined
      })
  }
  return pluginsReady
}

/** Outbound network bridge — installed on init when the host runs native HTTP. */
let netBridge: NetBridge | null = null

/** Native LAN listener relay: installed when the shell owns the sockets (same flag as net). */
let lanRelay: LanRelay | null = null

/** Raw capi surface of the wasm module the worker needs (pool install). */
interface WasmModuleWithPool {
  capi: {
    sqlite3_vfs_find(name: string | null): unknown
    sqlite3_vfs_register(pVfs: unknown, makeDefault: number): number
  }
  installOpfsSAHPoolVfs?(options?: {
    name?: string
    forceReinitIfPreviouslyFailed?: boolean
  }): Promise<{ vfsName: string; importDb(name: string, bytes: Uint8Array): void }>
}

/**
 * Bootstrap the DB exactly once. Throws on failure — the message loop replies
 * `ready-error` and keeps the worker alive for diagnostics.
 */
/** Boots the backend; resolves whether storage is persistent (OPFS pool active). */
async function boot(
  msg: HubInitMessage,
): Promise<{ persistent: boolean; timings: Record<string, number> }> {
  const dbPath = msg.dbPath || '/learning-hub.db'
  // Cold-start breakdown: each number is a duration from the previous checkpoint, measured where
  // the work happens. `total` is worker script start → ready.
  const started = performance.now()
  const timings: Record<string, number> = {}
  const since = () => performance.now()
  let last = started
  const lap = (name: string, from = last) => {
    const now = since()
    timings[name] = Math.round((now - from) * 10) / 10
    last = now
  }

  // 0. AI provider traffic → main thread → tauri-plugin-http (no webview CORS).
  if (msg.nativeNet) {
    netBridge = createBridgedFetch((message, transfer) => ctx.postMessage(message, transfer))
    setNetworkFetch(netBridge.fetch)
    // Handler-level outbound calls (online/social sync etc.) ride the SAME
    // bridge — otherwise they'd run as webview fetch and depend on remote
    // servers sending CORS headers (F-07).
    setRemoteFetch(netBridge.fetch)
    // The shell also owns the LAN listener; hosted sessions listen through the relay.
    const relay = createLanRelay((message, transfer) => ctx.postMessage(message, transfer))
    lanRelay = relay
    setLanBridgeFactory((handle) => relay.createBridge(handle))
  }
  const vfs = msg.vfs || 'opfs-sahpool'
  lap('modules')

  // 1. Install the OPFS pool VFS and make it the DEFAULT (see file comment).
  let poolActive = false
  let pool:
    Awaited<ReturnType<NonNullable<WasmModuleWithPool['installOpfsSAHPoolVfs']>>> | undefined
  try {
    const sqlite3 = (await initSqliteWasm()) as unknown as WasmModuleWithPool
    lap('wasm')
    const install = sqlite3.installOpfsSAHPoolVfs as
      WasmModuleWithPool['installOpfsSAHPoolVfs'] | undefined
    const hasOpfs =
      typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function'
    if (typeof install === 'function' && hasOpfs) {
      pool = await install.call(sqlite3, { name: vfs })
      lap('opfs')
      const pVfs = sqlite3.capi.sqlite3_vfs_find(pool.vfsName)
      if (pVfs) sqlite3.capi.sqlite3_vfs_register(pVfs, 1)
      poolActive = true
    }
  } catch (err) {
    // No OPFS (main-thread context, old webview) → fall back to the default
    // in-memory VFS: the app works, but only the session's lifetime.
    console.warn('[hub-worker] OPFS pool VFS unavailable — persistence disabled:', err)
  }

  // First-run template seed (Tauri shell ships an empty pushed image).
  if (pool && msg.bytes && msg.bytes.byteLength > 0) {
    try {
      pool.importDb(dbPath, new Uint8Array(msg.bytes))
    } catch (err) {
      console.warn('[hub-worker] template import skipped:', err)
    }
  }

  // 2. Open through the standard initDb path: it creates missing tables from
  //    schema.ts, runs migrations, then indexes + views (packages/db).
  await initDb({ driver: 'sqlite-wasm', path: dbPath })
  lap('db')

  // 3. Bundled plugins are NOT awaited here. `lib/plugins.ts` imports the `@learning-hub/core`
  //    barrel, and a static import of it put the barrel — and zod with it, 0.74 MB, 36% of the
  //    worker's boot closure — in front of the database open, for a loader that scans a `plugins/`
  //    directory the worker's build does not ship. They start right after `ready` instead (see
  //    ensurePlugins), and a request that matches no built-in route waits for them, so a
  //    plugin-provided route still exists before it is asked for.
  lap('plugins')

  // An Arabic device gets Arabic handler messages, which resolve their keys against the live
  // catalog synchronously. The catalog is a chunk of its own (`import('./ar')` inside
  // `ensureCatalog`), loaded here instead of at module scope so a device that reads English never
  // downloads it; a response that lands before it arrives falls back to English for that one
  // answer, never to a blank string. Not awaited: boot does not wait on a language.
  const deviceLocale = (globalThis.navigator?.language ?? '').toLowerCase()
  if (deviceLocale.startsWith('ar')) void ensureCatalog('ar')

  ready = true
  // Fire-and-forget: the database is open, so the worker can answer. Plugin registration lands a
  // moment later, and nothing that matches a built-in route waits for it.
  void ensurePlugins()
  timings.total = Math.round((since() - started) * 10) / 10
  return { persistent: poolActive, timings }
}

/** Rebuild the handler-facing Request from a protocol message. */
function buildRequest(msg: HubRequestMessage): Request {
  const url = 'http://hub.local' + msg.path + (msg.search ? `?${msg.search}` : '')
  const headers = new Headers(msg.headers)
  let body: BodyInit | undefined
  if (msg.method === 'GET' || msg.method === 'HEAD') {
    body = undefined
  } else if (msg.body?.kind === 'json') {
    headers.set('content-type', headers.get('content-type') ?? 'application/json')
    body = msg.body.text
  } else if (msg.body?.kind === 'form') {
    // FormData bodies get their boundary from the Request constructor — drop
    // whatever content-type the main thread sent.
    headers.delete('content-type')
    const form = new FormData()
    for (const [field, value] of Object.entries(msg.body.fields)) form.append(field, value)
    for (const file of msg.body.files) {
      form.append(file.field, new File([file.bytes], file.name, { type: file.type }))
    }
    body = form
  }
  // The page and this worker share one webview: the request is the device owner's own, marked in
  // a module-private set (never a header), see lib/in-process-mark.
  return markInProcess(new Request(url, { method: msg.method, headers, body }))
}

/** Headers as a plain object (protocol contract: structured-cloneable). */
function headerRecord(res: Response): Record<string, string> {
  const out: Record<string, string> = {}
  res.headers.forEach((value, key) => {
    out[key] = value
  })
  return out
}

/** The AI chat stream: text/plain WITHOUT a download disposition. */
function isStreamingResponse(res: Response): boolean {
  if (res.body === null) return false
  const contentType = res.headers.get('content-type') ?? ''
  return contentType.startsWith('text/plain') && !res.headers.has('content-disposition')
}

/** Execute one request and post the serialized result (or an error). */
async function serveRequest(msg: HubRequestMessage): Promise<void> {
  try {
    if (!ready) throw new Error('hub worker is not ready — init did not complete')
    let match = matchRoute(msg.method, msg.path)
    if (!match) {
      // No built-in route: a plugin may own it, and plugins load after `ready`. Wait for them and
      // match once more, so the answer is the same as when boot awaited the plugin load.
      await ensurePlugins()
      match = matchRoute(msg.method, msg.path)
    }
    if (!match) {
      ctx.postMessage({
        id: msg.id,
        status: 404,
        headers: { 'content-type': 'application/json' },
        body: {
          kind: 'json',
          text: JSON.stringify({ error: `No route: ${msg.method} ${msg.path}` }),
        },
      })
      return
    }
    const request = buildRequest(msg)
    const response = await match.handler(request, { params: Promise.resolve(match.params) })

    if (isStreamingResponse(response)) {
      ctx.postMessage({ id: msg.id, type: 'stream-open' })
      const decoder = new TextDecoder()
      const reader = response.body!.getReader()
      try {
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          ctx.postMessage({
            id: msg.id,
            type: 'stream-chunk',
            text: decoder.decode(value, { stream: true }),
          })
        }
      } finally {
        reader.releaseLock()
      }
      ctx.postMessage({
        id: msg.id,
        type: 'stream-end',
        status: response.status,
        headers: headerRecord(response),
      })
      return
    }

    const contentType = response.headers.get('content-type') ?? ''
    const headers = headerRecord(response)
    if (contentType.startsWith('application/json') || contentType.startsWith('text/')) {
      ctx.postMessage({
        id: msg.id,
        status: response.status,
        headers,
        body: { kind: 'json', text: await response.text() },
      })
    } else {
      const bytes = await response.arrayBuffer()
      ctx.postMessage(
        { id: msg.id, status: response.status, headers, body: { kind: 'bytes', bytes } },
        [bytes],
      )
    }
  } catch (err) {
    ctx.postMessage({ id: msg.id, message: err instanceof Error ? err.message : String(err) })
  }
}

/** Persist + close the wasm handle (opfs-sahpool requires close before unload). */
function disposeDb(): void {
  ready = false
  try {
    getRawDb().close()
  } catch (err) {
    console.warn('[hub-worker] dispose skipped:', err)
  }
}

ctx.addEventListener('message', (event) => {
  const msg = event.data
  if (msg?.type === 'init') {
    boot(msg)
      .then(({ persistent, timings }) => ctx.postMessage({ type: 'ready', persistent, timings }))
      .catch((err) =>
        ctx.postMessage({
          type: 'ready-error',
          message: err instanceof Error ? err.message : String(err),
        }),
      )
    return
  }
  if (msg?.type === 'request') {
    void serveRequest(msg)
    return
  }
  if (
    msg?.type === 'net-head' ||
    msg?.type === 'net-chunk' ||
    msg?.type === 'net-end' ||
    msg?.type === 'net-error'
  ) {
    netBridge?.handle(msg)
    return
  }
  if (msg?.type === 'lan-open' || msg?.type === 'lan-result') {
    lanRelay?.handle(msg)
    return
  }
  if (msg?.type === 'dispose') {
    disposeDb()
    return
  }
})
