/**
 * /api/diagnostics/capacity — what the app knows about its own size (spec 22.10, REL-1101, REL-1103).
 *
 * The measurement is not taken here: the job that measures is never reachable from a request path
 * (REL-1101 rule 6). This route reads the artifact the capacity check writes, so the console shows
 * one written measurement with the instant and the commit it came from, and says whether that
 * measurement came from the database's own statistics or from a fixture.
 */
import type { CapacityArtifact } from '@learning-hub/core/capacity/table-sizes'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

export const ARTIFACT_PATH = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  'src',
  'capacity',
  'capacity.artifact.json',
)

export async function readCapacityArtifact(
  path: string = ARTIFACT_PATH,
): Promise<CapacityArtifact | null> {
  return readJsonArtifact<CapacityArtifact>(path)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const artifact = await readCapacityArtifact()
  // A build without a measurement says so, rather than inventing an empty one that reads as calm.
  if (!artifact) {
    return Response.json({ ok: false, error: 'no measurement has been written' }, { status: 404 })
  }
  return Response.json({ ok: true, ...artifact })
})
