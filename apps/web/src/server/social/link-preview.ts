/**
 * The server's preview fetcher for a link in a group message (spec 21 SOC-1707).
 *
 * This is the one place on the branch that opens a socket to an address a user typed, so the guard is
 * here and it is on addresses, at connect time:
 *
 * - `previewLookup` is the resolver the socket itself uses. It resolves the name, refuses every answer
 *   that is loopback, private, link-local, unique-local, unspecified, multicast or the cloud metadata
 *   address, and hands the socket the one address it validated. Because the socket connects to the
 *   address the lookup returned, there is no second resolution and no window between the check and the
 *   connect: a name cannot answer publicly for the check and privately for the connection.
 * - the same check runs on every redirect hop, because the rules call the fetcher once per hop and every
 *   call goes through this lookup.
 * - the request carries no cookies, no referrer and no credentials, and follows no redirect: it reports
 *   the Location and the rules decide whether the next hop is allowed.
 * - the timeout covers the whole exchange, and the body is capped by bytes actually read rather than by
 *   content-length, which a chunked response never sends.
 *
 * A host that does not answer, or answers with something that is not public, is a link with no preview
 * rather than a failed message.
 */
import { lookup } from 'node:dns/promises'
import { request as httpRequest } from 'node:http'
import { request as httpsRequest, type RequestOptions } from 'node:https'
import {
  classifyIp,
  type PreviewFetcher,
  type PreviewHostResolver,
} from '@learning-hub/core/groups'

/** Enough for a page's head; a preview never needs the rest and the rules only read meta tags. */
const MAX_BODY_BYTES = 200_000
const TIMEOUT_MS = 4000

/** The shape node's own `lookup` option takes, so this can be handed straight to the socket. */
export type ConnectLookup = (
  hostname: string,
  options: { family?: number; all?: boolean },
  callback: (
    error: NodeJS.ErrnoException | null,
    /** node hands back one address, or every address it found when asked for all. */
    address: string | { address: string; family: number }[],
    family?: number,
  ) => void,
) => void

/** Resolves a host to every address it answers with, so the guard can refuse a non-public answer. */
export const resolveHostAddresses: PreviewHostResolver = async (hostname) => {
  const answers = await lookup(hostname, { all: true, verbatim: true })
  return answers.map((answer) => answer.address)
}

/**
 * The lookup the socket uses. It validates every address the name answers with and refuses the host
 * when any of them is not public, then connects to the one it validated.
 */
export function previewLookup(resolve: PreviewHostResolver = resolveHostAddresses): ConnectLookup {
  return (hostname, _options, callback) => {
    const refuse = (reason: string) => {
      const error = new Error(`preview host refused: ${reason}`) as NodeJS.ErrnoException
      error.code = 'EHOSTREFUSED'
      callback(error, '', undefined)
    }
    resolve(hostname).then(
      (addresses) => {
        if (addresses.length === 0) return refuse('no addresses')
        for (const address of addresses) {
          const reason = classifyIp(address)
          if (reason !== null && reason !== 'not-an-ip') return refuse(reason)
        }
        const chosen = addresses[0]!
        const family = classifyIp(chosen) === 'not-an-ip' ? 4 : chosen.includes(':') ? 6 : 4
        callback(null, chosen, family)
      },
      () => refuse('resolution failed'),
    )
  }
}

async function readCapped(
  stream: NodeJS.ReadableStream & { destroy: () => void },
  done: (text: string) => void,
): Promise<void> {
  const chunks: Buffer[] = []
  let bytes = 0
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    done(Buffer.concat(chunks).toString('utf8'))
  }
  stream.on('data', (chunk: Buffer) => {
    if (finished) return
    const room = MAX_BODY_BYTES - bytes
    if (chunk.length >= room) {
      chunks.push(chunk.subarray(0, Math.max(0, room)))
      bytes = MAX_BODY_BYTES
      stream.destroy()
      finish()
      return
    }
    chunks.push(chunk)
    bytes += chunk.length
  })
  stream.on('end', finish)
  stream.on('error', finish)
}

export interface PreviewFetchOptions {
  /** Overridden in tests, which have to reach a loopback server to exercise the transport. */
  lookup?: ConnectLookup
}

export function makePreviewFetcher(options: PreviewFetchOptions = {}): PreviewFetcher {
  const connectLookup = options.lookup ?? previewLookup()
  return (request) =>
    new Promise((resolve) => {
      let settled = false
      const settle = (value: { status: number; location?: string | null; body?: string }) => {
        if (settled) return
        settled = true
        resolve(value)
      }
      let url: URL
      try {
        url = new URL(request.url)
      } catch {
        return settle({ status: 0 })
      }
      const send = url.protocol === 'https:' ? httpsRequest : httpRequest
      // No redirect following: node's request never follows one, and the rules walk the hops and
      // check each host themselves.
      const reqOptions: RequestOptions = {
        protocol: url.protocol,
        hostname: url.hostname,
        port: url.port || undefined,
        path: `${url.pathname}${url.search}`,
        method: 'GET',
        headers: request.headers,
        lookup: connectLookup,
      }
      const req = send(
        reqOptions,
        (response) => {
          const status = response.statusCode ?? 0
          const location = (response.headers.location as string | undefined) ?? null
          if (status < 200 || status >= 300) {
            response.resume()
            return settle({ status, location })
          }
          void readCapped(response, (body) => settle({ status, location, body }))
        },
      )
      req.setTimeout(TIMEOUT_MS, () => {
        req.destroy()
        settle({ status: 0 })
      })
      req.on('error', () => settle({ status: 0 }))
      req.end()
    })
}

/** The fetcher the route uses: the validating lookup, nothing overridden. */
export const serverPreviewFetcher: PreviewFetcher = makePreviewFetcher()

/** The options the rules need: the fetcher above, and the resolver that makes the guard real. */
export const previewOptions = { resolveHost: resolveHostAddresses }
