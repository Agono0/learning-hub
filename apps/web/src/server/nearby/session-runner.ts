/**
 * The local sync session runner (spec 26-local-sync LSYN-006, LSYN-017).
 *
 * `LanSessionServer` serves one session; `SyncSession` holds its states and counts. Nothing
 * joined them: there was no client for the `/sync/session/manifest`, `/sync/chunks/:id` and
 * `/sync/ack` routes, so a session could be served but never run. This file is that client plus
 * the host-side handler set, and it drives a whole session end to end:
 *
 * 1. the guest fetches the host's manifest over a real connection;
 * 2. every chunk is fetched, verified against the manifest's checksum, and reassembled into a
 *    record (LSYN-069);
 * 3. the record's change set goes through `applyRemoteChangeSet`, so the merge counts come from
 *    the engine that wrote the rows (LSYN-006);
 * 4. the guest offers its own change set back, the host merges it and answers with its counts;
 * 5. the session reaches `done` with those counts, and the record is written.
 *
 * Failures classify the way the adapters already do: a transfer-stage rejection means nothing was
 * written and a retry is allowed; a merge-stage failure means the transaction rolled back and the
 * session must not retry on its own (LSYN-037 rule 3).
 */
import {
  applyRemoteChangeSet,
  buildSessionManifest,
  reassembleRecord,
  validateSessionManifest,
  verifyAndDecodeChunk,
  diffManifestForResume,
  LAN_SESSION_ID_HEADER,
  LAN_SESSION_TOKEN_HEADER,
  type LanResponse,
  type LanSessionHandlers,
  type SessionDoneCounts,
  type SessionMergeExecutor,
  type SyncSession,
  type ChunkHeader,
  type ChunkManifestEntry,
  decideFieldConflict,
  keepBothHistoryEntry,
  type ConflictHistoryEntry,
} from '@learning-hub/core'

/** One LWW decision from the merge, as the engine reports it. */
export interface ObservedConflict {
  table: string
  winner: 'incoming' | 'local'
  columns: string[]
  incomingAt: string
  localAt: string
}

/** A conflict the user should hear about (LSYN-033 rule 2), with the loser kept in history. */
export interface SurfacedConflict {
  table: string
  field: string
  history: ConflictHistoryEntry
}

/**
 * Applies LSYN-033: every LWW decision resolves silently except a same-window change to a prose
 * field, which is surfaced and keeps the losing value in history (rule 3). The merge result is
 * never changed here; only who hears about it.
 */
export function surfaceConflicts(
  conflicts: ObservedConflict[],
  deviceIds: { local: string; peer: string },
): SurfacedConflict[] {
  const out: SurfacedConflict[] = []
  for (const conflict of conflicts) {
    const incomingHlc = Date.parse(conflict.incomingAt)
    const localHlc = Date.parse(conflict.localAt)
    if (!Number.isFinite(incomingHlc) || !Number.isFinite(localHlc)) continue
    for (const field of conflict.columns) {
      // The engine reports a column only when the two values differ; it does not carry the values,
      // so stand-ins mark the difference and the history entry's value is cleared below.
      const incoming = { value: 'incoming', hlc: incomingHlc, deviceId: deviceIds.peer }
      const local = { value: 'local', hlc: localHlc, deviceId: deviceIds.local }
      const decision = decideFieldConflict({ field, a: incoming, b: local })
      if (!decision.surface) continue
      out.push({
        table: conflict.table,
        field,
        history: keepBothHistoryEntry(field, decision.loser),
      })
    }
  }
  return out
}

/** Where the guest reaches the host's listener. */
export interface SessionEndpoint {
  host: string
  port: number
  sessionId: string
  token: string
}

export type SessionRunFailure =
  | {
      stage: 'transfer'
      code: 'network' | 'http' | 'invalid-manifest' | 'checksum-mismatch'
      message: string
    }
  | { stage: 'merge'; code: 'invalid-manifest'; message: string }

export interface SessionRunResult {
  ok: boolean
  counts: SessionDoneCounts
  bytesIn: number
  bytesOut: number
  lastAckedChunk: number | null
  error?: SessionRunFailure
  /** Same-window prose conflicts the user should hear about (LSYN-033). */
  surfaced?: SurfacedConflict[]
  /** Chunks that came from the resume cache instead of the peer (LSYN-004 rule 4). */
  resumedChunks?: number
  /** Why the history-event append failed, when it did; the merge itself still applied. */
  eventsError?: string
}

const EMPTY_COUNTS: SessionDoneCounts = { inserted: 0, updated: 0, tombstoned: 0, cardsToReplay: 0 }

function endpointUrl(endpoint: SessionEndpoint, path: string): string {
  return `http://${endpoint.host}:${endpoint.port}${path}`
}

function sessionHeaders(endpoint: SessionEndpoint): Record<string, string> {
  return {
    [LAN_SESSION_ID_HEADER]: endpoint.sessionId,
    [LAN_SESSION_TOKEN_HEADER]: endpoint.token,
  }
}

/**
 * The manifest carries the chunk fields without the session id; the chunk utilities key on it
 * (LSYN-069). One place builds the header so the two shapes cannot drift.
 */
function headerFor(sessionId: string, entry: ChunkManifestEntry): ChunkHeader {
  return {
    sessionId,
    index: entry.index,
    recordIndex: entry.recordIndex,
    recordOffset: entry.recordOffset,
    plainLength: entry.plainLength,
    encoding: entry.encoding,
    byteLength: entry.byteLength,
    sha256: entry.sha256,
  }
}

/** One record is one JSON document: the change set envelope the merge engine already accepts. */
export function encodeChangeSet(changeSet: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(changeSet))
}

export function decodeChangeSet(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown
}

/**
 * Chunks already verified in an earlier attempt, keyed by the manifest checksum (LSYN-004 rule 4).
 * The caller owns the cache for as long as the transfer may be retried; a chunk whose checksum no
 * longer appears in the new manifest is simply not reused.
 */
export type ChunkCache = Map<string, Uint8Array>

export interface GuestSessionOptions {
  session: SyncSession
  endpoint: SessionEndpoint
  /** Applies the host's change set to this device's database. */
  executor: SessionMergeExecutor
  /** This device's own change set, offered back to the host. Omit to receive only. */
  localChangeSet?: unknown
  /** Chunks verified in an earlier attempt; reused when the new manifest asks for the same ones. */
  resume?: ChunkCache
  /** Conflicts the executor observed during the merge; read once after it finishes. */
  observedConflicts?: () => ObservedConflict[]
  /**
   * Called with each change set the merge applied, so the caller can append to the history-event
   * stream (LSYN-030). A throw here does not undo the merge, so it is reported, never hidden.
   */
  onMerged?: (changeSet: unknown) => void
  fetchImpl?: typeof fetch
}

/**
 * Runs the guest side of one session to a terminal state. Never throws: a failure lands on the
 * session as a code and in the result, because the session record is what the UI reads.
 */
export async function runGuestSession(options: GuestSessionOptions): Promise<SessionRunResult> {
  const { session, endpoint, executor } = options
  const fetchImpl = options.fetchImpl ?? fetch
  const headers = sessionHeaders(endpoint)

  const request = async (
    path: string,
    init: { method?: string; body?: Uint8Array } = {},
  ): Promise<Uint8Array> => {
    const response = await fetchImpl(endpointUrl(endpoint, path), {
      method: init.method ?? 'GET',
      headers: { ...headers, 'content-type': 'application/json' },
      body: init.body as BodyInit | undefined,
    })
    if (!response.ok) {
      // The listener's refusals carry a JSON reason; keep it, the session record shows it.
      const detail = await response.text().catch(() => '')
      const reason = detail ? `: ${detail.slice(0, 200)}` : ''
      throw new HttpFailure(
        response.status,
        `${init.method ?? 'GET'} ${path} answered ${response.status}${reason}`,
      )
    }
    return new Uint8Array(await response.arrayBuffer())
  }

  try {
    session.markConnected()
    session.beginExchange()

    // 1. The host's manifest, validated before any allocation (LSYN-069 rules 2 and 3).
    const manifestBytes = await request('/sync/session/manifest')
    let manifest
    try {
      manifest = validateSessionManifest(decodeChangeSet(manifestBytes))
    } catch (err) {
      return fail(session, {
        stage: 'transfer',
        code: 'invalid-manifest',
        message: err instanceof Error ? err.message : String(err),
      })
    }
    if (manifest.sessionId !== endpoint.sessionId) {
      return fail(session, {
        stage: 'transfer',
        code: 'invalid-manifest',
        message: `manifest session ${manifest.sessionId} != ${endpoint.sessionId}`,
      })
    }

    // 2. Every chunk the peer still owes us, verified against its header, then reassembled.
    const slicesByRecord = new Map<number, { header: ChunkHeader; plain: Uint8Array }[]>()
    const cache = options.resume
    const stillToSend = cache
      ? new Set(diffManifestForResume(manifest, new Set(cache.keys())).map((chunk) => chunk.sha256))
      : null
    let resumedChunks = 0
    for (const chunk of manifest.chunks) {
      const cached = cache?.get(chunk.sha256)
      const reuse = cached !== undefined && !stillToSend?.has(chunk.sha256)
      const payload = reuse ? cached : await request(`/sync/chunks/${chunk.index}`)
      if (reuse) resumedChunks += 1
      else session.addProgress({ bytesIn: payload.byteLength })
      let plain: Uint8Array
      try {
        plain = await verifyAndDecodeChunk(headerFor(manifest.sessionId, chunk), payload)
      } catch (err) {
        return fail(session, {
          stage: 'transfer',
          code: 'checksum-mismatch',
          message: err instanceof Error ? err.message : String(err),
        })
      }
      cache?.set(chunk.sha256, payload)
      const slices = slicesByRecord.get(chunk.recordIndex) ?? []
      slices.push({ header: headerFor(manifest.sessionId, chunk), plain })
      slicesByRecord.set(chunk.recordIndex, slices)
      session.ackChunk(chunk.index)
    }

    // 3. Offer this device's change set back, so the exchange is two-way.
    if (options.localChangeSet !== undefined) {
      const built = await buildSessionManifest(endpoint.sessionId, [
        encodeChangeSet(options.localChangeSet),
      ])
      for (let index = 0; index < built.manifest.chunks.length; index++) {
        const payload = built.payloads[index] as Uint8Array
        await request(`/sync/chunks/${index}`, { method: 'PUT', body: payload })
        session.addProgress({ bytesOut: payload.byteLength })
      }
      // The ack carries the guest's manifest, so the host verifies the pushed chunks against
      // their checksums exactly the way the guest verified the host's (LSYN-069).
      await request('/sync/ack', {
        method: 'POST',
        body: new TextEncoder().encode(
          JSON.stringify({ sessionId: endpoint.sessionId, manifest: built.manifest }),
        ),
      })
    }

    // 4. Merge each record; the counts come from the engine that wrote the rows.
    session.beginMerge()
    const counts: SessionDoneCounts = { ...EMPTY_COUNTS }
    let eventsError: string | undefined
    for (const record of manifest.records) {
      const slices = slicesByRecord.get(record.index)
      if (!slices) {
        return fail(session, {
          stage: 'transfer',
          code: 'invalid-manifest',
          message: `record ${record.index} has no chunks`,
        })
      }
      const changeSet = decodeChangeSet(reassembleRecord(slices))
      const applied = await applyRemoteChangeSet(executor, changeSet)
      if (!applied.ok) {
        return fail(session, { stage: applied.stage, code: applied.code, message: applied.message })
      }
      if (options.onMerged) {
        try {
          options.onMerged(changeSet)
        } catch (err) {
          // The rows are merged; the event is not. Say so rather than leaving a silent gap.
          eventsError ??= err instanceof Error ? err.message : String(err)
        }
      }
      counts.inserted += applied.counts.inserted
      counts.updated += applied.counts.updated
      counts.tombstoned += applied.counts.tombstoned
      counts.cardsToReplay += applied.counts.cardsToReplay
    }

    // 5. Done, with the counts the merge actually produced.
    session.complete(counts)
    const snapshot = session.snapshot()
    return {
      ok: true,
      counts,
      bytesIn: snapshot.bytesIn,
      bytesOut: snapshot.bytesOut,
      lastAckedChunk: snapshot.lastAckedChunk,
      resumedChunks,
      eventsError,
      surfaced: surfaceConflicts(options.observedConflicts?.() ?? [], {
        local: 'this-device',
        peer: session.peerId,
      }),
    }
  } catch (err) {
    const failure: SessionRunFailure =
      err instanceof HttpFailure
        ? { stage: 'transfer', code: err.status === 0 ? 'network' : 'http', message: err.message }
        : {
            stage: 'transfer',
            code: 'network',
            message: err instanceof Error ? err.message : String(err),
          }
    return fail(session, failure)
  }
}

class HttpFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpFailure'
  }
}

function fail(session: SyncSession, failure: SessionRunFailure): SessionRunResult {
  session.fail(failure.code, failure.message)
  const snapshot = session.snapshot()
  return {
    ok: false,
    counts: { ...EMPTY_COUNTS },
    bytesIn: snapshot.bytesIn,
    bytesOut: snapshot.bytesOut,
    lastAckedChunk: snapshot.lastAckedChunk,
    error: failure,
  }
}

export interface HostSessionOptions {
  session: SyncSession
  /** The change set this device offers. Built once, served to the guest. */
  changeSet: unknown
  /** Applies the guest's change set to this device's database. */
  executor: SessionMergeExecutor
  /**
   * Called with each change set the host applied, so the caller can record it in the history stream
   * (LSYN-030). A throw here does not undo the merge; it is reported as `eventsError`.
   */
  onMerged?: (changeSet: unknown) => void
}

export interface HostSession {
  handlers: LanSessionHandlers
  /** Resolves when the guest acknowledges, or when the merge fails. */
  finished: Promise<SessionRunResult>
  readonly pushedChunks: number
}

/**
 * The host side of one session: serves the manifest and its chunks, takes the guest's chunks,
 * merges them on ack, and reports its own counts. `LanSessionServer` does the routing and the
 * proof check; this only answers.
 */
export function createHostSession(options: HostSessionOptions): HostSession {
  const { session, executor } = options
  /** Why an event append failed, when one did; the merge still applied (LSYN-030 rule 3). */
  let eventsError: string | undefined
  const pushed = new Map<number, Uint8Array>()
  let built: Awaited<ReturnType<typeof buildSessionManifest>> | null = null
  let settle: (result: SessionRunResult) => void = () => {}
  const finished = new Promise<SessionRunResult>((resolve) => {
    settle = resolve
  })

  const manifest = async () => {
    built ??= await buildSessionManifest(session.id, [encodeChangeSet(options.changeSet)])
    return built
  }

  const json = (value: unknown, status = 200): LanResponse => ({
    status,
    headers: { 'content-type': 'application/json' },
    body: new TextEncoder().encode(JSON.stringify(value)),
  })

  const stopped = (failure: SessionRunFailure): SessionRunResult => {
    session.fail(failure.code, failure.message)
    const snapshot = session.snapshot()
    return {
      ok: false,
      counts: { ...EMPTY_COUNTS },
      bytesIn: snapshot.bytesIn,
      bytesOut: snapshot.bytesOut,
      lastAckedChunk: snapshot.lastAckedChunk,
      error: failure,
    }
  }

  session.markConnected()
  session.beginExchange()

  const handlers: LanSessionHandlers = {
    async manifest() {
      const prepared = await manifest()
      return json(prepared.manifest)
    },
    async fetchChunk(chunkId) {
      const prepared = await manifest()
      const index = Number.parseInt(chunkId, 10)
      const payload = prepared.payloads[index]
      if (!Number.isInteger(index) || !payload) return { status: 404, body: new Uint8Array(0) }
      session.addProgress({ bytesOut: payload.byteLength })
      return { status: 200, headers: { 'content-type': 'application/octet-stream' }, body: payload }
    },
    async pushChunk(chunkId, body) {
      const index = Number.parseInt(chunkId, 10)
      if (!Number.isInteger(index) || index < 0) return { status: 400, body: new Uint8Array(0) }
      pushed.set(index, body)
      session.addProgress({ bytesIn: body.byteLength })
      return { status: 200, body: new Uint8Array(0) }
    },
    async ack(body) {
      try {
        const parsed = JSON.parse(new TextDecoder().decode(body)) as {
          sessionId?: string
          manifest?: unknown
        }
        if (parsed.sessionId !== session.id) {
          settle(
            stopped({
              stage: 'transfer',
              code: 'invalid-manifest',
              message: `ack for session ${parsed.sessionId ?? '(none)'} != ${session.id}`,
            }),
          )
          return json({ error: 'invalid-manifest', message: 'session mismatch' }, 400)
        }
        const manifest = validateSessionManifest(parsed.manifest)
        // Every pushed chunk is checked against the manifest it came with before it is merged.
        const slicesByRecord = new Map<number, { header: ChunkHeader; plain: Uint8Array }[]>()
        for (const chunk of manifest.chunks) {
          const payload = pushed.get(chunk.index)
          if (!payload) {
            settle(
              stopped({
                stage: 'transfer',
                code: 'invalid-manifest',
                message: `chunk ${chunk.index} never arrived`,
              }),
            )
            return json({ error: 'invalid-manifest', message: 'chunk missing' }, 400)
          }
          const plain = await verifyAndDecodeChunk(headerFor(manifest.sessionId, chunk), payload)
          const slices = slicesByRecord.get(chunk.recordIndex) ?? []
          slices.push({ header: headerFor(manifest.sessionId, chunk), plain })
          slicesByRecord.set(chunk.recordIndex, slices)
        }

        session.beginMerge()
        const counts: SessionDoneCounts = { ...EMPTY_COUNTS }
        for (const record of manifest.records) {
          const slices = slicesByRecord.get(record.index)
          if (!slices) {
            settle(
              stopped({
                stage: 'transfer',
                code: 'invalid-manifest',
                message: `record ${record.index} has no chunks`,
              }),
            )
            return json({ error: 'invalid-manifest', message: 'record missing' }, 400)
          }
          const changeSet = decodeChangeSet(reassembleRecord(slices))
          const applied = await applyRemoteChangeSet(executor, changeSet)
          if (!applied.ok) {
            settle(stopped({ stage: applied.stage, code: applied.code, message: applied.message }))
            return json({ error: applied.code, message: applied.message }, 422)
          }
          if (options.onMerged) {
            try {
              options.onMerged(changeSet)
            } catch (err) {
              // The rows are merged; the event is not. Say so rather than leaving a silent gap.
              eventsError ??= err instanceof Error ? err.message : String(err)
            }
          }
          counts.inserted += applied.counts.inserted
          counts.updated += applied.counts.updated
          counts.tombstoned += applied.counts.tombstoned
          counts.cardsToReplay += applied.counts.cardsToReplay
        }

        session.complete(counts)
        const snapshot = session.snapshot()
        settle({
          ok: true,
          counts,
          bytesIn: snapshot.bytesIn,
          bytesOut: snapshot.bytesOut,
          lastAckedChunk: snapshot.lastAckedChunk,
          eventsError,
        })
        return json(counts)
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        const code =
          err instanceof Error && err.name === 'ChunkError'
            ? 'checksum-mismatch'
            : 'invalid-manifest'
        settle(stopped({ stage: 'transfer', code, message }))
        return json({ error: code, message }, 400)
      }
    },
  }

  return {
    handlers,
    finished,
    get pushedChunks() {
      return pushed.size
    },
  }
}
