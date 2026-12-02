/**
 * /api/diagnostics/capacity — what the app knows about its own size (spec 22.10, REL-1101, REL-1103).
 *
 * The measurement is not taken here: the job that measures is never reachable from a request path
 * (REL-1101 rule 6). This route reads the artifact the capacity check writes, so the console shows
 * one written measurement with the instant and the commit it came from, and says whether that
 * measurement came from the database's own statistics or from a fixture.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { CapacityArtifact } from '@learning-hub/core/capacity/table-sizes'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const ARTIFACT_PATH = join(
  process.cwd(),
  '..',
  '..',
  'packages',
  'core',
  'src',
  'capacity',
  'capacity.artifact.json',
)

export function readCapacityArtifact(path: string = ARTIFACT_PATH): CapacityArtifact {
  return JSON.parse(readFileSync(path, 'utf8')) as CapacityArtifact
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const artifact = readCapacityArtifact()
  return Response.json({ ok: true, ...artifact })
})
