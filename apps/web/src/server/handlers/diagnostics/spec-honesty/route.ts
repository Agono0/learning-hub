/**
 * /api/diagnostics/spec-honesty — how the spec stands against its own checks (spec 22.22, REL-2402).
 *
 * The analysis is not computed here. The check that fails on growth writes the artifact when it is
 * asked to (`UPDATE_SPEC_HONESTY=1`), and this route reads that artifact, so the panel and the test
 * cannot disagree about the number and a page load costs a file read rather than 7207 file reads.
 * The artifact carries the commit and the instant it measured, and this answer passes both through
 * so a reader sees when the tree was checked instead of assuming now.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SpecHonestyArtifact } from '@learning-hub/core/observability/spec-honesty'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

/** Written by packages/core/tests/spec-honesty-ratchet.test.ts with UPDATE_SPEC_HONESTY=1. */
export const ARTIFACT_PATH = join(
  process.cwd(),
  '..',
  '..',
  'packages',
  'core',
  'src',
  'observability',
  'spec-honesty.artifact.json',
)

export function readArtifact(path: string = ARTIFACT_PATH): SpecHonestyArtifact {
  return JSON.parse(readFileSync(path, 'utf8')) as SpecHonestyArtifact
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const artifact = readArtifact()
  return Response.json({
    ok: true,
    measuredAt: artifact.measuredAt,
    commit: artifact.commit,
    counts: artifact.counts,
    dangling: artifact.dangling,
    duplicates: artifact.duplicates,
    unpinned: artifact.unpinned,
  })
})
