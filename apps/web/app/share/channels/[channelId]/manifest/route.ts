// Route shim. The implementation is the runtime-neutral handler, which the
// headless server calls too. Web target only: the native apps ship a static
// export with no HTTP server, so route files are excluded there.
//
// This is the one public share surface that lives outside /api on purpose: the
// URL is the thing a visitor opens (GET /share/channels/<channelId>/manifest),
// so it must stay readable, unauthenticated and free of an /api prefix that
// would imply a token. There is exactly one route file for it - do not add a
// second at /api/share-channels/manifest; that would be a duplicate surface
// with its own auth behaviour.
//
// It wraps rather than re-exports because the handler takes the channel id as
// a plain argument `GET(req, channelId: string)` - that is the signature the
// headless server calls - while a Next route receives `(req, ctx)`. The wrapper
// is the adapter between the two, and it is the only place the dynamic segment
// is decoded.
import { GET as getManifest } from '@/server/handlers/share-channels/manifest-route'

export const runtime = 'nodejs'

export async function GET(req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await ctx.params
  return getManifest(req, decodeURIComponent(channelId))
}
