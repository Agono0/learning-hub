/**
 * /api/diagnostics/spec-registry — the product-spec tree read as a registry (spec 22.22 neighbour).
 *
 * The analysis is not computed here, for the same reason the spec-honesty route does not compute its
 * own: the tree is 6,000 files, and a page load must not walk it. Two records answer this route, and
 * the check writes both:
 *
 * - `SPEC_REGISTRY_BASELINE` holds the counts, the commit and the instant of the last measurement, and
 *   it is what a build answers from when no fresher measurement exists.
 * - `.spec-registry/artifact.json` holds the same measurement with its per-entry lists. The ratchet
 *   writes it when it is asked to (`UPDATE_SPEC_REGISTRY=1`) and git ignores it, so the panel can offer
 *   clickable rows wherever that file exists and say so plainly where it does not.
 */
import { SPEC_REGISTRY_BASELINE } from '@learning-hub/core/observability/spec-registry.baseline'
import type { SpecRegistryArtifact } from '@learning-hub/core/observability/spec-registry'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

/** Written by packages/core/tests/spec-registry-ratchet.test.ts with UPDATE_SPEC_REGISTRY=1. */
export const ARTIFACT_PATH = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  '.spec-registry',
  'artifact.json',
)

/** The generated lists, or null when this build has none. */
export async function readArtifact(
  path: string = ARTIFACT_PATH,
): Promise<SpecRegistryArtifact | null> {
  return readJsonArtifact<SpecRegistryArtifact>(path)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const artifact = await readArtifact()
  if (artifact) {
    return Response.json({
      ok: true,
      measuredAt: artifact.measuredAt,
      commit: artifact.commit,
      counts: artifact.counts,
      listsAvailable: true,
      problems: artifact.problems,
    })
  }
  return Response.json({
    ok: true,
    measuredAt: SPEC_REGISTRY_BASELINE.measuredAt,
    commit: SPEC_REGISTRY_BASELINE.commit,
    counts: SPEC_REGISTRY_BASELINE.counts,
    listsAvailable: false,
    problems: [],
  })
})
