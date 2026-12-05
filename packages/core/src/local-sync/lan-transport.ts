/**
 * LAN channel transport for paired local sync sessions (spec 26-local-sync LSYN-001, LSYN-019).
 *
 * After pairing, one device hosts a short-lived HTTPS listener and the other pulls and pushes
 * change sets through it (LSYN-001). This is the client side: the same fetch/publish shape as
 * `HttpChannelTransport` over the peer's session listener, reusing the channel endpoint paths
 * (`/share/channels/:id/manifest`, LSYN-019 rule 1).
 *
 * Trust and policy rules encoded here:
 * - The destination policy admits private and link-local LAN addresses and mDNS `.local` names
 *   because this transport exists for exactly one paired session; the option is hardcoded, a
 *   caller cannot widen or narrow it, and it never comes from request input (LSYN-001 rule 1).
 * - TLS is still required: session identity comes from the pairing exchange, there is no
 *   plain-http LAN path and no certificate prompt (rule 3). The injected `fetchFn` belongs to
 *   the platform bridge, which pins the paired peer's TLS identity.
 * - Every request carries the per-session proof the listener checks before it answers
 *   (LSYN-017 rule 2). The token is derived by the platform bridge from the pair secret; this
 *   module treats it as opaque, never logs it and never persists it (the same rule the opaque
 *   `key_ref` follows: key material never leaves the device trust boundary).
 * - Timeouts, retries, backoff, redirect handling and the 16 MB body cap reuse the channel
 *   transport defaults unchanged (rule 4 and rule 5).
 *
 * The listener side (`lan-server.ts`, LSYN-017) and the platform socket bridges land with the
 * native shell; this module is runtime-neutral and testable over any injected fetch.
 */
import type { ChannelManifest } from '../share-channels/engine'
import type {
  ChannelTransport,
  FetchLike,
  FetchManifestOptions,
  PublishManifestOptions,
} from '../share-channels/transport'
import { HttpChannelTransport } from '../share-channels/transport'

/** Request headers that carry the session proof. Never logged, never mirrored into responses. */
export const LAN_SESSION_ID_HEADER = 'x-lh-local-session'
export const LAN_SESSION_TOKEN_HEADER = 'x-lh-local-session-token'

export interface LanTransportOptions {
  /**
   * Base URL of the peer's session listener, https only, e.g. https://192.168.1.20:5317 or
   * https://desk-mac.local:5317. The paired-LAN policy validates it on every request.
   */
  baseUrl: string
  /** Runtime-provided fetch from the platform bridge; it pins the paired peer's TLS identity. */
  fetchFn: FetchLike
  /** The session this transport serves; sent on every request so the listener can scope it. */
  sessionId: string
  /** Per-session proof derived by the platform bridge from the pair secret. Opaque here. */
  sessionToken: string
  /** Per-request timeout in ms (default 10_000, the channel transport default). */
  timeoutMs?: number
  /** Max attempts for transient failures (default 3: 1 try + 2 retries). */
  maxAttempts?: number
  /** Base backoff in ms; attempt n waits base * 2^(n-1) (default 250). */
  backoffBaseMs?: number
  /** Test hook overriding the backoff wait. */
  sleepFn?: (ms: number) => Promise<void>
  /** Max response body bytes (default MAX_MANIFEST_BODY_BYTES, 16 MB). */
  maxBodyBytes?: number
  /**
   * Dev and test hook for loopback listeners, mirroring the channel transport's own gate.
   * Off by default; never admits plain http for LAN addresses.
   */
  allowHttpLoopback?: boolean
}

/**
 * Channel transport over a paired peer's LAN listener. Delegates the request mechanics to
 * `HttpChannelTransport` with the paired-LAN policy hardcoded on, adding only the session
 * headers on every call.
 */
export class LanTransport implements ChannelTransport {
  private readonly inner: HttpChannelTransport

  constructor(opts: LanTransportOptions) {
    const sessionFetch: FetchLike = (input, init) => {
      const headers = new Headers(init?.headers)
      headers.set(LAN_SESSION_ID_HEADER, opts.sessionId)
      headers.set(LAN_SESSION_TOKEN_HEADER, opts.sessionToken)
      return opts.fetchFn(input, { ...init, headers })
    }
    this.inner = new HttpChannelTransport({
      baseUrl: opts.baseUrl,
      fetchFn: sessionFetch,
      timeoutMs: opts.timeoutMs,
      maxAttempts: opts.maxAttempts,
      backoffBaseMs: opts.backoffBaseMs,
      sleepFn: opts.sleepFn,
      maxBodyBytes: opts.maxBodyBytes,
      allowHttpLoopback: opts.allowHttpLoopback,
      // The one place the paired-LAN gate is turned on; callers never see the option.
      allowPairedLan: true,
    })
  }

  fetchManifest(channelId: string, opts?: FetchManifestOptions): Promise<ChannelManifest | null> {
    return this.inner.fetchManifest(channelId, opts)
  }

  publishManifest(
    manifest: ChannelManifest,
    opts?: PublishManifestOptions,
  ): Promise<{ accepted: boolean }> {
    return this.inner.publishManifest(manifest, opts)
  }
}
