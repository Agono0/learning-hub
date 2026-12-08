/**
 * /api/online/library — Community Deck & Course Library proxy.
 */
import { z } from 'zod'
import { communityItemSchema } from '@learning-hub/core/online'
import {
  LICENSES,
  creditLine,
  offerLocalDuplicate,
  provenanceProblem,
  type LicenseRefusal,
} from '@learning-hub/core/online/license'
import {
  acceptNonce,
  canonicalRequest,
  isFresh,
  receipt,
  refusalMessage,
} from '@learning-hub/core/online/publish'
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  completeness,
  publishTextCheck,
  type LocalizedText,
} from '@learning-hub/core/online/localize'
import { digestHex } from '@learning-hub/core/identity-crypto'
import { getDefaultOnlineServer, getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { getPinnedSender, type PinnedSender } from '@/server/pinned-sender'
import { signWorkerRequest } from '@/server/online-signing'
import { marketState } from '@/server/online-status'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

/**
 * The address-pinned transport, or a refusal (#2752).
 *
 * The library server is a stored destination: the base URL comes from configuration and is resolved
 * on every call, so the send has to open its socket to the address that was checked rather than to
 * whatever the hostname resolves to. Throwing here keeps the existing shape - every caller already
 * catches and falls back to the local featured list, so an unregistered transport degrades to
 * offline instead of sending through the global fetch.
 */
function pinnedOrRefuse(): PinnedSender {
  const send = getPinnedSender()
  if (!send)
    throw new Error('The address-pinned transport is not registered, so this request was refused')
  return send
}

/** A remix names the item and version it came from; an original omits it. */
const originSchema = z.object({
  itemId: z.string().min(1),
  version: z.number().int().min(1),
  license: z.enum(LICENSES),
  authorKey: z.string().min(1),
  authorName: z.string().max(80).optional(),
})

const publishSchema = z.object({
  type: z.enum(['deck', 'course']),
  title: z.string().min(1).max(120),
  description: z.string().max(1000).optional(),
  tags: z.array(z.string()).default([]),
  shareString: z.string().min(1),
  /** Rule 1 (MKT-206): every item declares a licence from the fixed list. */
  license: z.enum(LICENSES),
  derivedFrom: originSchema.optional(),
  /** The same text in more than one language (MKT-403). The plain title is always required. */
  localized: z
    .object({
      name: z.record(z.string(), z.string().max(NAME_MAX)).optional(),
      description: z.record(z.string(), z.string().max(DESCRIPTION_MAX)).optional(),
    })
    .optional(),
  /** Rule 1 (MKT-200): the moment the publish was signed, and a single-use nonce. */
  timestamp: z.number().int(),
  nonce: z.string().min(8).max(80),
})

/** Plain words per licence refusal, so the publish form can say what to change. */
const LICENSE_REFUSAL: Readonly<Record<LicenseRefusal, string>> = {
  license_required: 'Choose a licence before publishing.',
  unknown_license: 'That licence is not one this library accepts.',
  origin_not_remixable: 'The item this was remixed from does not allow republication.',
  more_restrictive: 'A remix cannot be more restrictive than the item it came from.',
}

/**
 * Requests already accepted, keyed by the canonical string their signature covers. A repeat of
 * the same request (same method, path, body digest, timestamp and nonce) is refused, so a double
 * submit cannot publish twice. Process-local, capped: the worker keeps the durable ledger.
 */
const acceptedRequests = new Set<string>()
function claimRequest(key: string): boolean {
  if (!acceptNonce(acceptedRequests, key)) return false
  if (acceptedRequests.size > 1000) acceptedRequests.clear()
  return true
}

const FEATURED_ITEMS = [
  {
    id: 'feat-1',
    type: 'deck',
    title: 'Cognitive Science & Memory Biases',
    description: '30 key heuristics and biases (Kahneman, Tversky) with retrieval questions.',
    author: 'Curator',
    downloads: 142,
    rating: 4.9,
    license: 'CC-BY-4.0',
    tags: ['psychology', 'biases'],
    shareString: 'LH1_featured_cognitive_deck',
    publishedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'feat-2',
    type: 'course',
    title: 'SQL Essentials & Relational Algebra',
    description: 'Interactive course covering joins, subqueries, and window functions.',
    author: 'Curator',
    downloads: 98,
    rating: 4.8,
    license: 'CC0',
    tags: ['sql', 'database'],
    shareString: 'LH1_featured_sql_course',
    publishedAt: '2026-01-01T00:00:00.000Z',
  },
]

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  // A member reads with a seat in the workspace they joined; the owner already has one everywhere.
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  const url = new URL(req.url)
  const q = url.searchParams.get('q') ?? ''
  const type = url.searchParams.get('type') ?? ''
  const server = getDefaultOnlineServer()
  // MKT-207 rules 1 and 2: a worker that is switched off, or that stopped answering, is not asked
  // again for its cached window. The featured items below still answer, so browsing degrades
  // rather than failing, and nothing installed is touched.
  const market = marketState()

  try {
    if (market.closed) throw new Error('marketplace closed')
    const targetUrl = new URL(`${server}/api/v1/library/search`)
    if (q) targetUrl.searchParams.set('q', q)
    if (type) targetUrl.searchParams.set('type', type)

    // pinnedOrRefuse → the address-pinned transport, so the socket opens to the address that was
    // resolved and checked rather than to whatever the hostname answers with (#2752).
    const res = await pinnedOrRefuse()(targetUrl.toString(), {
      signal: AbortSignal.timeout(4000),
    })

    if (res.ok) {
      const data = await res.json()
      return Response.json(data)
    }
  } catch {
    // Worker offline fallback
  }

  // Filter featured items locally if offline
  const filtered = FEATURED_ITEMS.filter((item) => {
    if (type && item.type !== type) return false
    if (q && !item.title.toLowerCase().includes(q.toLowerCase())) return false
    return true
  })

  return Response.json({
    ok: true,
    items: filtered,
    offlineFallback: true,
    reason: market.closed ? market.reason : null,
    installedItemsWork: market.installedItemsWork,
  })
})

/** Stable machine-readable reason for a refused signed publish. */
export function publishRefusalCode(status: number): string {
  if (status === 403) return 'register_required'
  if (status === 503) return 'verification_unavailable'
  if (status === 401) return 'signature_rejected'
  return 'publish_failed'
}

export function publishRefusalMessage(status: number): string {
  if (status === 403) {
    return 'This device is not registered with the online server. Register it in Identity, then publish again.'
  }
  if (status === 503) return 'The online server is not set up for verified publishing yet.'
  if (status === 401) return "The online server rejected this device's signature."
  return 'The online server could not publish this item.'
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, publishSchema)
  const { license, derivedFrom, timestamp, nonce, localized, ...item } = body

  // MKT-403: at least one language for the name and the description, each field inside its own
  // limit. The plain title above is what a reader sees when the item carries no translation.
  if (localized) {
    const issues = publishTextCheck({
      name: (localized.name ?? {}) as LocalizedText,
      description: (localized.description ?? {}) as LocalizedText,
    })
    if (issues.length > 0) {
      return Response.json(
        {
          ok: false,
          code: 'text_refused',
          issues,
          error: 'One of the texts is missing or too long for its field.',
        },
        { status: 422 },
      )
    }
  }
  const languages = completeness([
    (localized?.name ?? {}) as LocalizedText,
    (localized?.description ?? {}) as LocalizedText,
  ])

  // MKT-200 rule 1: refuse a stale or repeated publish with the one generic message, so a client
  // cannot tell which check failed. The cause is deliberately not echoed back.
  const bodyHash = await digestHex(JSON.stringify(item))
  const requestKey = canonicalRequest({
    method: 'POST',
    path: '/api/v1/library/publish',
    bodyHash,
    timestamp,
    nonce,
  })
  if (!isFresh(timestamp, Date.now()) || !claimRequest(requestKey)) {
    return Response.json(
      { ok: false, code: 'refused', error: refusalMessage('stale') },
      { status: 400 },
    )
  }

  // MKT-206 rules 1 and 2: a licence is required, and a remix may not restrict further.
  const provenance = provenanceProblem({ license, derivedFrom })
  if (provenance) {
    return Response.json(
      { ok: false, code: provenance, error: LICENSE_REFUSAL[provenance] },
      { status: 422 },
    )
  }
  const credit = derivedFrom ? creditLine(derivedFrom) : null

  const market = marketState()
  if (market.closed) {
    // Rule 4: the payload is not lost - the person can publish again when it is back.
    return Response.json(
      {
        ok: false,
        code: 'marketplace_closed',
        error: market.stopAsking
          ? 'The library server is not answering. Your item is ready to publish when it is back.'
          : 'The community library is closed right now. Your item is ready to publish when it is back.',
      },
      { status: 503 },
    )
  }

  const server = getDefaultOnlineServer()
  const identity = getOnlineIdentity()

  const payload = {
    ...item,
    author: identity.alias,
    license,
    derivedFrom,
    creditLine: credit,
    localized,
  }

  // MKT-206 rule 3: an all-rights item is never uploaded. The honest alternative is a local
  // duplicate, which the person keeps and which never reaches the community library.
  if (offerLocalDuplicate(license)) {
    const local = communityItemSchema.parse({
      id: `item_local_${Date.now()}`,
      ...payload,
      downloads: 0,
      rating: 0,
      publishedAt: new Date().toISOString(),
    })
    return Response.json({
      ok: true,
      item: local,
      localOnly: true,
      localDuplicate: true,
      license,
      creditLine: credit,
      languages,
      receipt: receipt(local.id, 1, bodyHash),
    })
  }

  try {
    // The worker decides author, id and counters itself; only these fields are sent. A device
    // with a registered key signs the exact body bytes so the worker can attribute the item.
    const publishPath = '/api/v1/library/publish'
    const bodyText = JSON.stringify({ ...item, license, derivedFrom })
    const signed = await signWorkerRequest(server, publishPath, bodyText)
    const res = await pinnedOrRefuse()(`${server}${publishPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(signed ?? {}) },
      body: bodyText,
      signal: AbortSignal.timeout(5000),
    })

    if (res.ok) {
      const data = await res.json()
      // MKT-200 rule 7: the answer names the item and version, so a person can quote them.
      const itemId = typeof data?.item?.id === 'string' ? data.item.id : null
      const version = Number.isInteger(data?.item?.version) ? data.item.version : 1
      return Response.json({
        ...data,
        license,
        creditLine: credit,
        languages,
        receipt: itemId ? receipt(itemId, version, bodyHash) : null,
      })
    }
    // A device with a key always publishes as itself. If the server cannot verify that, say
    // so; never fall back to publishing anonymously (that would silently drop the identity).
    if (signed) {
      return Response.json(
        {
          ok: false,
          code: publishRefusalCode(res.status),
          error: publishRefusalMessage(res.status),
        },
        {
          status: res.status === 401 || res.status === 403 || res.status === 503 ? res.status : 502,
        },
      )
    }
  } catch {
    // Offline simulated publish
  }

  const simulated = communityItemSchema.parse({
    id: `item_local_${Date.now()}`,
    ...payload,
    downloads: 0,
    rating: 0,
    publishedAt: new Date().toISOString(),
  })

  return Response.json({
    ok: true,
    item: simulated,
    localOnly: true,
    license,
    creditLine: credit,
    languages,
    receipt: receipt(simulated.id, 1, bodyHash),
  })
})
