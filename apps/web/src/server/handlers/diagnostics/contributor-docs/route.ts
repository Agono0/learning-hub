/**
 * /api/diagnostics/contributor-docs — the contributor guide against the owner gate, and the docs
 * index against its own tree.
 *
 * Same shape as the spec-registry route: the check writes the measurement, this route reads it, and a
 * build without one answers from the committed baseline and says the lists are missing rather than
 * pretending the tree is clean.
 */
import { CONTRIBUTOR_DOCS_BASELINE } from '@learning-hub/core/observability/contributor-docs.baseline'
import type { LocalGate } from '@learning-hub/core/observability/contributor-docs'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

/** Written by packages/core/tests/contributor-docs-ratchet.test.ts with UPDATE_CONTRIBUTOR_DOCS=1. */
export const ARTIFACT_PATH = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  '.contributor-docs',
  'artifact.json',
)

export interface ContributorDocsArtifact {
  readonly measuredAt: string
  readonly commit: string
  readonly gate: LocalGate
  readonly counts: typeof CONTRIBUTOR_DOCS_BASELINE.counts
  readonly problems: ReadonlyArray<{
    kind: string
    severity: 'block' | 'warn'
    path: string
    line: number
    detail: string
    params: Readonly<Record<string, string | number>>
  }>
}

export async function readArtifact(
  path: string = ARTIFACT_PATH,
): Promise<ContributorDocsArtifact | null> {
  return readJsonArtifact<ContributorDocsArtifact>(path)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const artifact = await readArtifact()
  if (artifact) {
    return Response.json({ ok: true, listsAvailable: true, ...artifact })
  }
  return Response.json({
    ok: true,
    listsAvailable: false,
    measuredAt: CONTRIBUTOR_DOCS_BASELINE.measuredAt,
    commit: CONTRIBUTOR_DOCS_BASELINE.commit,
    gate: { allowed: [], forbidden: [], stated: true },
    counts: CONTRIBUTOR_DOCS_BASELINE.counts,
    problems: [],
  })
})
