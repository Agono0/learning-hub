/**
 * /api/support/log-export — the log file a person reads before sending it (spec 27.47, ENC-463).
 *
 * The export is produced here, offline, from the header and the lines the app has: each line is
 * rebuilt through `logLine`, so a line that somehow carried a value, a title, a file name, a note, a
 * body or a message leaves with only its five fields (rule 6). This build keeps no device log, so
 * the file carries the version, the platform and the device label and no lines, and says so by being
 * that file rather than by pretending to have lines.
 */
import { exportText } from '@learning-hub/core/vault/log-export'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { APP_VERSION } from '@/lib/updates'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const MAX_DEVICE_LABEL = 80

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const asked = new URL(req.url).searchParams.get('device') ?? 'this device'
  const exported = exportText({
    version: APP_VERSION || 'dev',
    platform: `${process.platform} ${process.arch}, node ${process.version}`,
    deviceLabel: asked.slice(0, MAX_DEVICE_LABEL),
    lines: [],
  })
  return new Response(exported.text, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'content-disposition': 'attachment; filename="log-export.txt"',
      'x-log-lines': String(exported.lineCount),
      'x-log-filtered-lines': String(exported.filteredLines),
    },
  })
})
