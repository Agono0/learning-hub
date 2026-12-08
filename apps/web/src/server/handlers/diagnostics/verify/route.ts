/**
 * `/api/diagnostics/verify` — the last `npm run verify:changed` report, read as a file.
 *
 * The command writes `.verify-changed/report.json` at the repository root and git ignores it, the
 * same shape the spec-honesty and spec-registry measurements use: the check writes, the route reads,
 * and a build with no report says so instead of computing anything on a page load.
 *
 * Reading goes through `readJsonArtifact` rather than `node:fs`, so this handler stays
 * runtime-neutral for the native webview. That also means the answer here is honest about absence:
 * `report: null` is "nothing was measured in this build", never an empty table that looks like a
 * clean run.
 */
import { withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

export const access = { public: false, scope: 'actor', capability: 'settings.read' } as const

/** Written by `node scripts/verify-changed.mjs`; gitignored, and absent on a fresh checkout. */
export const REPORT_PATH = artifactPath('..', '..', '.verify-changed', 'report.json')

export async function readReport(path: string = REPORT_PATH): Promise<unknown | null> {
  return readJsonArtifact<unknown>(path)
}

export const GET = withRoute(async (req: Request) => {
  requireSessionOnly(req, {
    capability: 'settings.read',
    message: "The diagnostics screens report this install's own state. Use a signed-in session.",
  })
  const report = await readReport()
  return Response.json({ ok: true, report })
})
