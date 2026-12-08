/**
 * /api/diagnostics/capacity — what the app knows about its own size (spec 22.10, REL-1101, REL-1103).
 *
 * The measurement is not taken here: the job that measures is never reachable from a request path
 * (REL-1101 rule 6). This route reads the artifact the capacity check writes, so the console shows
 * one written measurement with the instant and the commit it came from, and says whether that
 * measurement came from the database's own statistics or from a fixture.
 */
import type { CapacityArtifact } from '@learning-hub/core/capacity/table-sizes'
import { CLOSED_DIMENSIONS, OPEN_DIMENSIONS } from '@learning-hub/core/observability/dimensions'
import { NOT_INSTRUMENTED } from '@learning-hub/core/observability/not-instrumented'
import { RECORD_FAMILIES } from '@learning-hub/core/observability/retention'
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'
import { spaceView } from './space-view'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

export const ARTIFACT_PATH = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  'src',
  'capacity',
  'capacity.artifact.json',
)

/**
 * The same artifact, looked up from both working directories this handler is started in: the app's
 * (`apps/web`, which is what Next runs with) and the repository's (a test runner or a script started
 * at the root). The route used to resolve only the app-relative path, so the same handler answered
 * 200 or 404 depending on who started the process, and the 404 read as "no measurement has been
 * written" while the measurement sat on disk.
 */
const ARTIFACT_PATHS = [
  ARTIFACT_PATH,
  artifactPath('packages', 'core', 'src', 'capacity', 'capacity.artifact.json'),
]

/** The first candidate that holds a measurement, or null when none does. */
export async function readFirstCapacityArtifact(): Promise<CapacityArtifact | null> {
  for (const path of ARTIFACT_PATHS) {
    const artifact = await readCapacityArtifact(path)
    if (artifact) return artifact
  }
  return null
}

export async function readCapacityArtifact(
  path: string = ARTIFACT_PATH,
): Promise<CapacityArtifact | null> {
  return readJsonArtifact<CapacityArtifact>(path)
}

/**
 * The observability contract, read from the three modules that state it rather than restated here:
 * how long each record family is kept and who sets that period, which fields a count may group by
 * (a closed set, so a record grows with days and not with people), which fields are refused for the
 * same reason, and what is deliberately not recorded at all. A screen that shows the size of the
 * data without showing these is showing half of what capacity means.
 */
export function observabilityContract() {
  return {
    families: RECORD_FAMILIES.map((family) => ({
      key: family.key,
      days: family.days,
      source: family.source,
      notAnObservabilityRecord: family.notAnObservabilityRecord === true,
    })),
    dimensions: CLOSED_DIMENSIONS.map((dimension) => ({
      key: dimension.key,
      values: dimension.values.length,
    })),
    refusedDimensions: [...OPEN_DIMENSIONS],
    notRecorded: NOT_INSTRUMENTED.map((absence) => ({ key: absence.key, why: absence.why })),
  }
}

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const artifact = await readFirstCapacityArtifact()
  // A build without a measurement says so, rather than inventing an empty one that reads as calm.
  if (!artifact) {
    return Response.json({ ok: false, error: 'no measurement has been written' }, { status: 404 })
  }
  // The space view is read from the live database file, not from the written measurement, and a
  // build that cannot read it leaves the key out rather than failing the whole console.
  let space: ReturnType<typeof spaceView> | undefined
  try {
    space = spaceView()
  } catch {
    space = undefined
  }
  return Response.json({ ok: true, ...artifact, observability: observabilityContract(), space })
})
