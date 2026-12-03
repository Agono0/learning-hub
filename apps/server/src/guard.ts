/**
 * Learning HUB server: the request guard, on a node socket.
 *
 * The rules are core's (`@learning-hub/core/platform-server/guard` and `/verdict`): the host and
 * origin policy, the token check, the content-type rule, the order of the ladder and which probes
 * answer without a token. This file is the part that needs a socket: read the headers off an
 * `IncomingMessage`, hand them to the ladder as plain values, and write the refusal.
 *
 * Why the rules exist: the headless REST server has no login. A page the user visits can POST to a
 * local server with a CORS "simple" request (no preflight, for example `text/plain`), and a
 * DNS-rebinding page can re-point its own hostname at 127.0.0.1 and read the data. Browsers always
 * send the real `Host` and, on cross-origin writes, an `Origin`, so refusing names and origins we do
 * not serve closes both routes.
 *
 * What this is NOT: a request with no Origin (curl, a script, a local program) passes the origin
 * checks. Only the optional bearer token authenticates non-browser clients, and Origin is never proof
 * of identity (any client can send any value), so off loopback no token means no service.
 *
 * This file used to carry a second copy of the whole ladder. It drifted: the copy knew `/healthz` as
 * the only open probe while this server also opens `/readyz` (REL-2610), and its token rule ignored
 * the allow-unauthenticated opt-out differently from the pure module. One implementation, here.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { GuardConfig } from '@learning-hub/core/platform-server/guard'
import {
  checkRequest,
  type GuardRequestLike,
  type Verdict,
} from '@learning-hub/core/platform-server/verdict'

export {
  LIVENESS_PATH,
  NATIVE_ORIGINS,
  READINESS_PATH,
  isLoopbackBind,
  readGuardConfig,
} from '@learning-hub/core/platform-server/guard'

export type { GuardConfig } from '@learning-hub/core/platform-server/guard'

/** The ladder's verdict, under the name this package has always used for it. */
export type GuardVerdict = Verdict

/** The request fields the ladder reads, under the name this package has always used for them. */
export type GuardRequest = GuardRequestLike

function header(req: IncomingMessage, name: string): string | null {
  const value = req.headers[name]
  return typeof value === 'string' ? value : null
}

/** Run the guard on a node request. Sends the refusal and returns false when it is blocked. */
export function guardRequest(req: IncomingMessage, res: ServerResponse, cfg: GuardConfig): boolean {
  const verdict = checkRequest(
    {
      method: req.method ?? 'GET',
      url: req.url ?? null,
      host: header(req, 'host'),
      origin: header(req, 'origin'),
      secFetchSite: header(req, 'sec-fetch-site'),
      authorization: header(req, 'authorization'),
      contentType: header(req, 'content-type'),
      hasBody: Number(req.headers['content-length'] ?? 0) > 0 || 'transfer-encoding' in req.headers,
    },
    cfg,
  )
  if (verdict.ok) return true
  if (!res.writableEnded) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' }
    if (verdict.status === 401) headers['WWW-Authenticate'] = 'Bearer'
    res.writeHead(verdict.status, headers)
    res.end(JSON.stringify({ error: 'Forbidden', reason: verdict.reason }))
  }
  return false
}

/** Wrap a request handler so the guard runs first. */
export function withGuard(
  handler: (req: IncomingMessage, res: ServerResponse) => void,
  cfg: GuardConfig,
): (req: IncomingMessage, res: ServerResponse) => void {
  return (req, res) => {
    if (guardRequest(req, res, cfg)) handler(req, res)
  }
}
