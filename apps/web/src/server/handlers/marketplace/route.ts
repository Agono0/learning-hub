/**
 * /api/marketplace — runtime-neutral handler for the design marketplace (spec 07, MKT-300 to MKT-303).
 *
 * GET                 the catalog page: `q type source arabic aa license recent sort cursor`
 * GET ?id=<listing>   one listing with its facts, install state, update summary and kept versions
 * POST {action}       preview, publish, unpublish, import, install, update, rollback, remove
 *
 * The catalog is the built-in palettes plus listings published or imported on this device. Nothing here
 * fetches from the network, so browse and install work the same offline (the browser keeps the last page in
 * its own cache for the stale banner).
 */
import { z } from 'zod'
import { redactValue } from '@learning-hub/core/permissions/redact'
import {
  catalogEtag,
  docFingerprint,
  itemState,
  parseSort,
  queryCatalog,
  summarizeChanges,
  type ListingQuery,
} from '@learning-hub/core/marketplace'
import {
  decodeShareString,
  deriveDesign,
  serializeDesignSystem,
  type DesignSystem,
} from '@learning-hub/core/design-systems'
import {
  payloadPreview,
  publishGate,
  screenshotPlan,
  type PublishDraft,
} from '@learning-hub/core/marketplace/publish-preview'
import { checkPublish, quotaLine, LIMITS } from '@learning-hub/core/online/quota'
import {
  DesignConflictError,
  DesignLimitError,
  DesignValidationError,
  getDesign,
} from '@learning-hub/db/repos/designs'
import {
  MarketplaceGateError,
  MarketplaceStateError,
  designHistory,
  getInstall,
  getListing,
  installListing,
  isEditedLocally,
  listCatalog,
  listInstalls,
  publishListing,
  publishQuotaState,
  publishVersionPreview,
  removeInstall,
  rollbackInstall,
  updateInstall,
  withdrawListing,
} from '@learning-hub/db/repos/marketplace'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'
import { safeMessage } from '../errors'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const bool = (v: string | null) => v === '1' || v === 'true'
const LICENSES = ['cc0', 'cc-by', 'all-rights'] as const
const SOURCES = ['builtin', 'own', 'imported'] as const

function swatchOf(s: { bg: string; surface: string; text: string; accent: string }) {
  return { bg: s.bg, surface: s.surface, text: s.text, accent: s.accent }
}

function parseQuery(url: URL): ListingQuery {
  const p = url.searchParams
  const license = p.get('license')
  const source = p.get('source')
  const recent = Number(p.get('recent'))
  return {
    q: (p.get('q') ?? '').slice(0, 120),
    kind: p.get('type') === 'theme' ? 'theme' : undefined,
    source: (SOURCES as readonly string[]).includes(source ?? '')
      ? (source as ListingQuery['source'])
      : undefined,
    arabic: bool(p.get('arabic')) || undefined,
    aa: bool(p.get('aa')) || undefined,
    license: (LICENSES as readonly string[]).includes(license ?? '')
      ? (license as ListingQuery['license'])
      : undefined,
    recentDays: Number.isInteger(recent) && recent > 0 && recent <= 3650 ? recent : undefined,
    sort: parseSort(p.get('sort')),
    cursor: p.get('cursor') ?? undefined,
  }
}

export const GET = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { allowMember: true, capability: 'content.read' })
  // A member reads with a seat in the workspace they joined; the owner already has one everywhere.
  if (!principal.isOwner) requireWorkspaceMember(principal, principal.workspaceId ?? '')
  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  if (id) return itemResponse(id)

  const query = parseQuery(url)
  const all = listCatalog()
  const page = queryCatalog(all, query)
  const installs = Object.fromEntries(listInstalls().map((r) => [r.listingId, r.version]))
  /**
   * The major beside each installed version (MKT-903 rule 3). It travels next to `installs` rather
   * than replacing it, so every existing reader of the version map keeps working.
   */
  const installMajors = Object.fromEntries(listInstalls().map((r) => [r.listingId, r.major]))
  // Browse rows never carry the full document: the detail route returns it.
  const items = page.items.map(({ doc, ...rest }) => ({
    ...rest,
    swatch: { light: swatchOf(doc.seeds.light), dark: swatchOf(doc.seeds.dark) },
  }))
  const etag = catalogEtag(page.items, page.total)
  if (request.headers.get('if-none-match') === etag)
    return new Response(null, { status: 304, headers: { etag } })
  return Response.json(
    { ...page, items, installs, installMajors, fetchedAt: new Date().toISOString() },
    { headers: { etag } },
  )
})

function itemResponse(id: string): Response {
  const found = getListing(id)
  if (!found) return Response.json({ error: 'No such listing.' }, { status: 404 })
  const { listing, withdrawn } = found
  const installed = getInstall(listing.id)
  const current = installed ? getDesign(installed.designId) : null
  const state = itemState({
    listing,
    installed,
    currentFingerprint: current ? docFingerprint(current) : null,
    offline: false,
    ownListing: listing.source === 'own',
  })
  const derived = deriveDesign(listing.doc)
  return Response.json({
    listing,
    withdrawn,
    installed,
    state,
    /** The preview panel's tokens for both modes; the page writes them into the isolated preview root. */
    preview: {
      light: derived.light.tokens,
      dark: derived.dark.tokens,
    },
    /** MKT-301 rule 5: a theme changes the theme only. */
    changes: 'theme' as const,
    update:
      installed && current && listing.version > installed.version
        ? {
            from: installed.version,
            to: listing.version,
            fromMajor: installed.major ?? 1,
            toMajor: listing.major ?? 1,
            summary: summarizeChanges(current, listing.doc),
            editedLocally: isEditedLocally(installed),
          }
        : null,
    history: installed ? designHistory(installed.designId) : [],
  })
}

const packInput = z.union([z.record(z.string(), z.unknown()), z.string().max(64 * 1024)])

const postSchema = z.discriminatedUnion('action', [
  /** `major` is the publisher's own version word (MKT-903 rule 3); the counter never carries one. */
  z.object({
    action: z.literal('publish'),
    doc: packInput,
    major: z.number().int().min(1).max(999).optional(),
  }),
  /** What would leave this device, before anything leaves it (MKT-021.1, MKT-204 rule 7). */
  z.object({ action: z.literal('preview'), doc: packInput }),
  z.object({ action: z.literal('unpublish'), id: z.string().min(1) }),
  /** Import a listing pack: a design document or a share string, listed as someone else's work. */
  z.object({ action: z.literal('import'), doc: packInput }),
  z.object({
    action: z.literal('install'),
    id: z.string().min(1),
    activate: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('update'),
    id: z.string().min(1),
    saveAsNew: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('rollback'),
    id: z.string().min(1),
    version: z.number().int().min(1),
  }),
  z.object({ action: z.literal('remove'), id: z.string().min(1) }),
])

/** A design document, or a share string that decodes to one. */
function designFrom(
  input: unknown,
): { ok: true; doc: DesignSystem } | { ok: false; response: Response } {
  let doc: unknown = input
  if (typeof doc === 'string' && doc.trim().startsWith('lhd1.')) {
    const decoded = decodeShareString(doc)
    if (!decoded.ok) {
      return {
        ok: false,
        response: Response.json(
          { error: 'Share string is not valid.', issues: decoded.issues },
          { status: 400 },
        ),
      }
    }
    doc = decoded.value
  }
  return { ok: true, doc: doc as DesignSystem }
}

function failure(error: unknown): Response {
  if (error instanceof DesignValidationError) {
    return Response.json(
      { error: safeMessage(error), issues: redactValue(error.issues) },
      { status: 400 },
    )
  }
  if (error instanceof MarketplaceGateError) {
    return Response.json({ error: safeMessage(error), failing: error.failing }, { status: 422 })
  }
  if (error instanceof MarketplaceStateError) {
    return Response.json({ error: safeMessage(error) }, { status: error.status })
  }
  if (error instanceof DesignConflictError || error instanceof DesignLimitError) {
    return Response.json({ error: safeMessage(error) }, { status: 409 })
  }
  throw error
}

export const POST = withRoute(async (request: Request) => {
  const principal = requirePrincipal(request, { capability: 'content.edit' })
  const body = await readJson(request, postSchema)
  try {
    switch (body.action) {
      case 'publish':
      case 'import': {
        let doc: unknown = body.doc
        if (typeof doc === 'string' && doc.trim().startsWith('lhd1.')) {
          const decoded = decodeShareString(doc)
          if (!decoded.ok) {
            return Response.json(
              { error: 'Share string is not valid.', issues: decoded.issues },
              { status: 400 },
            )
          }
          doc = decoded.value
        }
        const source = body.action === 'publish' ? 'own' : 'imported'
        const major = body.action === 'publish' ? body.major : undefined
        const result = publishListing({
          doc,
          source,
          major,
          // The publishing workspace, so the listing records whose it is (#5751).
          ownerWorkspaceId: principal.workspaceId ?? null,
        })
        const { doc: _doc, ...listing } = result.listing
        return Response.json(
          { listing, created: result.created, versionBumped: result.versionBumped },
          { status: result.created ? 201 : 200 },
        )
      }
      case 'preview': {
        const parsed = designFrom(body.doc)
        if (!parsed.ok) return parsed.response
        const doc = parsed.doc
        const draft: PublishDraft = {
          name: doc.name,
          description: doc.description ?? '',
          tags: [...(doc.tags ?? [])],
          license: doc.license,
          screenshotBytes: 0,
          document: serializeDesignSystem(doc),
        }
        const now = Date.now()
        const state = publishQuotaState()
        const payload = payloadPreview(draft)
        return Response.json({
          payload,
          gate: publishGate(draft, false),
          screenshot: screenshotPlan(),
          quota: { ...quotaLine(state, now), publishesLimit: LIMITS.publishesPerHour },
          refusal: checkPublish(state, payload.totalBytes, now),
          version: publishVersionPreview(doc),
          /** Limits this preview cannot check yet, named rather than silently dropped. */
          untracked: ['versions_per_day'],
        })
      }
      case 'unpublish':
        return Response.json({
          unpublished: withdrawListing(body.id, {
            workspaceId: principal.workspaceId ?? null,
            isInstallOwner: principal.isOwner,
          }),
        })
      case 'install': {
        const r = installListing(body.id, { activate: body.activate })
        return Response.json(
          { record: r.record, designId: r.design.id, activated: r.activated },
          { status: 201 },
        )
      }
      case 'update': {
        const r = updateInstall(body.id, { saveAsNew: body.saveAsNew })
        return Response.json({ record: r.record, designId: r.design.id, savedAsNew: r.savedAsNew })
      }
      case 'rollback': {
        const r = rollbackInstall(body.id, body.version)
        return Response.json({ record: r.record, designId: r.design.id })
      }
      case 'remove':
        return Response.json({ removed: removeInstall(body.id) })
    }
  } catch (error) {
    return failure(error)
  }
})
