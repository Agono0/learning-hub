/**
 * GET /api/legal/sub-processors - the published sub-processor list (SUB-001 to SUB-003, spec 15.47).
 *
 * The list is a document the deployment publishes, not something a route composes: it is read from
 * the artifact the compliance process writes, and rendered through `subProcessorPage` so the page
 * and the download cannot disagree about what the list says.
 *
 * When nothing has been published the answer says so. It does not answer with an empty list, and it
 * never fills the gap with plausible vendor names: a wrong sub-processor list is worse than a page
 * that says the list is not published yet, and it is the kind of page someone screenshots.
 */
import {
  SUB_PROCESSOR_NOTICE_DAYS,
  SUB_PROCESSOR_PAGE_NOTE,
  subProcessorPage,
  type ProcessorList,
} from '@learning-hub/core/compliance/sub-processors'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { artifactPath, readJsonArtifact } from '@/server/artifact-file'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

export const SUB_PROCESSORS_ARTIFACT = artifactPath(
  '..',
  '..',
  'packages',
  'core',
  'src',
  'compliance',
  'sub-processors.artifact.json',
)

export async function readSubProcessorList(
  path: string = SUB_PROCESSORS_ARTIFACT,
): Promise<ProcessorList | null> {
  return readJsonArtifact<ProcessorList>(path)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const list = await readSubProcessorList()
  const noticeDays = SUB_PROCESSOR_NOTICE_DAYS
  if (!list || !Array.isArray(list.entries) || list.entries.length === 0) {
    return Response.json({
      published: false,
      note: SUB_PROCESSOR_PAGE_NOTE,
      dpaLink: '/legal/dpa#sub-processors',
      readableBy: 'any member',
      noticeDays,
    })
  }
  return Response.json({ published: true, ...subProcessorPage(list), noticeDays })
})
