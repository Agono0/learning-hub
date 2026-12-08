/**
 * /api/online/library/bundle — importing a bundle of library items in one go (MKT-505).
 *
 * A bundle is a manifest of entries, each naming the item, its workspace, version, licence and
 * author. The rules are `library-bundle.ts`'s: the manifest is capped, one failing item never stops
 * the others, an all-rights item is refused for that item alone, and an import activates nothing
 * and leaves the workspace default alone.
 *
 * The items themselves are the worker's; what this device holds is a copy. So an import writes a
 * copy per entry into the deck the person chose, through the same repo the single-item import uses -
 * one store for copies, not a second one for bundles.
 */
import { z } from 'zod'
import {
  importBundle,
  validateBundle,
  type BundleEntry,
  type BundleManifest,
  type BundleProblem,
} from '@learning-hub/core/online/library-bundle'
import { LICENSES, type License } from '@learning-hub/core/online/license'
import { copyItem } from '@learning-hub/db/repos/community-copies'
import { itemFor } from '@learning-hub/db/repos/community-items'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const entrySchema = z.object({
  originId: z.string().min(1).max(120),
  originWorkspace: z.string().min(1).max(120),
  name: z.string().min(1).max(200),
  version: z.number().int().min(1),
  license: z.enum(LICENSES),
  authorHandle: z.string().min(1).max(80),
  bytes: z.number().int().nonnegative(),
})

const bundleSchema = z.object({
  manifest: z.object({
    version: z.literal(1),
    entries: z.array(entrySchema).default([]),
    totalBytes: z.number().int().nonnegative().default(0),
  }),
  /** The deck the imported copies go into. An import activates nothing, so this is where they land. */
  deckId: z.string().min(1).max(120),
})

const PROBLEM_MESSAGE: Readonly<Record<BundleProblem, string>> = {
  too_many_items: 'This bundle has more items than one import can carry.',
  too_large: 'This bundle is larger than one import can carry.',
  bad_manifest: 'This bundle file could not be read.',
}

/** The licence the store recorded for an item, in this app's own list, or all-rights. */
function recordedLicense(originId: string): License {
  const line = (itemFor(originId)?.licenceLine ?? '').replace(/\s+/g, '').toUpperCase()
  if (line === 'CC0') return 'CC0'
  if (line === 'CC-BY-4.0' || line === 'CCBY4.0') return 'CC-BY-4.0'
  if (line === 'CC-BY-SA-4.0' || line === 'CCBYSA4.0') return 'CC-BY-SA-4.0'
  return 'ARR'
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bundleSchema)
  const manifest = body.manifest as BundleManifest

  const problems = validateBundle(manifest)
  if (problems.length > 0) {
    return Response.json(
      {
        ok: false,
        code: 'bundle_refused',
        problems: problems.map((problem) => ({ kind: problem, message: PROBLEM_MESSAGE[problem] })),
      },
      { status: 422 },
    )
  }

  const copier = getOnlineIdentity().alias

  /**
   * The bundle's claim about an entry's licence is not trusted over the store: an entry's licence
   * is read from what this device recorded when the item was shared, and an unrecognised line is
   * treated as all-rights, which refuses rather than allows. A licence this app does not know is
   * not a licence it may reuse.
   */
  const entries: BundleEntry[] = manifest.entries.map((entry) => ({
    ...entry,
    license: recordedLicense(entry.originId),
  }))

  const outcome = importBundle(
    entries,
    (entry: BundleEntry, index: number) => `bundle_${index}_${entry.originId}`,
    // Importable when this device has the item and it is still listed. The licence rule is the
    // module's own and refuses an all-rights entry for that entry alone.
    (entry: BundleEntry) => {
      const local = itemFor(entry.originId)
      return local !== null && local.state !== 'unshared'
    },
  )

  const copies: { originId: string; copyId: string }[] = []
  const failed: { originId: string; reason: string }[] = []

  for (const result of outcome.results) {
    if (!result.ok) {
      // The module says "invalid" for anything it will not import; say which of the two it was,
      // so a person reading the result knows whether to look for the item or to ask the author.
      const local = itemFor(result.originId)
      const reason =
        result.reason === 'invalid' && (local === null || local.state === 'unshared')
          ? 'not_listed'
          : result.reason
      failed.push({ originId: result.originId, reason })
      continue
    }
    const copied = copyItem(
      { itemId: result.item.originId, copier, deckId: body.deckId },
      Date.now(),
    )
    if (copied.ok) {
      copies.push({ originId: result.item.originId, copyId: copied.copy.id })
    } else {
      failed.push({
        originId: result.item.originId,
        reason: copied.error.code === 'not_listed' ? 'not_listed' : copied.error.code,
      })
    }
  }

  return Response.json({
    ok: true,
    imported: copies.length,
    failed: failed.length,
    copies,
    failures: failed,
    // Rules 2 and 6: one failing item never stops the others, and an import activates nothing.
    activated: outcome.activated,
    changedDefault: outcome.changedDefault,
  })
})
