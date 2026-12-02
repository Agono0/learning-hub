/**
 * /api/diagnostics/spec-honesty — how the spec stands against its own checks (spec 22.22, REL-2404).
 *
 * The analysis is not computed here. Two records answer this route, and both are written by the
 * check rather than typed by hand:
 *
 * - `SPEC_HONESTY_BASELINE` holds the counts, the commit and the instant of the last measurement, and
 *   it is what a production build answers from, because the per-file lists are not committed.
 * - `.spec-honesty/artifact.json` holds the same measurement with its lists. The check writes it when
 *   it is asked to (`UPDATE_SPEC_HONESTY=1`) and it is ignored by git, so the panel can offer the
 *   clickable lists wherever that file exists and say so plainly where it does not.
 *
 * Either way a page load costs a file read, never 7207, and the answer carries the commit and the
 * instant it measured so a reader sees when the tree was checked instead of assuming now.
 */
import { SPEC_HONESTY_BASELINE } from '@learning-hub/core/observability/spec-honesty.baseline'
import type { SpecHonestyArtifact } from '@learning-hub/core/observability/spec-honesty'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

/** Written by packages/core/tests/spec-honesty-ratchet.test.ts with UPDATE_SPEC_HONESTY=1. */
export const ARTIFACT_PATH = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  '.spec-honesty',
  'artifact.json',
)

/** The generated lists, or null when this build has none. */
export async function readArtifact(
  path: string = ARTIFACT_PATH,
): Promise<SpecHonestyArtifact | null> {
  return readJsonArtifact<SpecHonestyArtifact>(path)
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
      dangling: artifact.dangling,
      duplicates: artifact.duplicates,
      unpinned: artifact.unpinned,
    })
  }
  return Response.json({
    ok: true,
    measuredAt: SPEC_HONESTY_BASELINE.measuredAt,
    commit: SPEC_HONESTY_BASELINE.commit,
    counts: SPEC_HONESTY_BASELINE.counts,
    listsAvailable: false,
    dangling: [],
    duplicates: [],
    unpinned: [],
  })
})
