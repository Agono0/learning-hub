// Route shim. The implementation is the runtime-neutral handler, which the
// headless server calls too. Web target only: the native apps ship a static
// export with no HTTP server, so route files are excluded there.
import { GET as getManifest } from '@/server/handlers/share-channels/manifest-route'

export const runtime = 'nodejs'

export async function GET(req: Request, ctx: { params: Promise<{ channelId: string }> }) {
  const { channelId } = await ctx.params
  return getManifest(req, decodeURIComponent(channelId))
}
