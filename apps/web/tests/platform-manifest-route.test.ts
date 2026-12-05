/**
 * PWS-002 on the surface that ships it: GET /api/platform/manifest.
 *
 * The rule lives in `packages/core/src/platform/manifest.ts` and the members
 * live in `shipped.ts`; `apps/web/public/manifest.webmanifest` is generated from them. This test holds the route to
 * both: the document it answers passes the module's own checks, and it still
 * carries everything the shipped file carries, so the route adds to the manifest
 * rather than replacing it with a second, thinner one.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  MANIFEST_SHORTCUTS,
  checkManifest,
  withAccessibleInstall,
  type WebAppManifest,
} from '@learning-hub/core/platform/manifest'
import { GET } from '../src/server/handlers/platform/manifest/route'
import { SHIPPED_MANIFEST } from '../src/server/handlers/platform/manifest/shipped'

/** The shipped artifact, parsed. The route cannot import it; a test can read it. */
const shipped = JSON.parse(
  readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'),
) as Record<string, unknown>

async function body(): Promise<WebAppManifest> {
  // The route is created through `withRoute` like every other handler, so it is called the way the
  // framework calls a route - with a Request - rather than with no argument at all.
  const res = await GET(new Request('http://localhost/api/platform/manifest'))
  expect(res.status).toBe(200)
  expect(res.headers.get('content-type')).toBe('application/manifest+json')
  return (await res.json()) as WebAppManifest
}

describe('the manifest route (PWS-002)', () => {
  it('answers a manifest the module accepts, with no findings', async () => {
    expect(checkManifest(await body())).toEqual([])
  })

  it('points the share target at the POST route that takes a file', async () => {
    // The installed app posts to whatever this names. A GET target carries a link and nothing else,
    // so the file half of a share had nowhere to go: the target has to be the multipart route.
    const manifest = (await body()) as WebAppManifest & {
      share_target?: {
        action?: string
        method?: string
        enctype?: string
        params?: { files?: { name?: string; accept?: string[] }[] }
      }
    }
    const target = manifest.share_target
    expect(target?.action).toBe('/capture/share-target')
    expect(target?.method).toBe('POST')
    expect(target?.enctype).toBe('multipart/form-data')
    const files = target?.params?.files
    expect(Array.isArray(files) && files.length > 0).toBe(true)
    expect(files?.[0]?.name).toBe('file')
    expect((files?.[0]?.accept ?? []).length).toBeGreaterThan(0)
    // The path it names is the route that exists and answers a POST.
    const route = await import('../app/capture/share-target/route')
    expect(typeof route.POST).toBe('function')
  })

  it('adds the language, the direction and the two shortcuts', async () => {
    const manifest = await body()
    expect(manifest.lang).toBe('en')
    expect(manifest.dir).toBe('ltr')
    expect(manifest.shortcuts).toEqual(MANIFEST_SHORTCUTS.map((s) => ({ ...s })))
    for (const shortcut of manifest.shortcuts ?? []) {
      expect(shortcut.url.startsWith(manifest.scope)).toBe(true)
    }
  })

  it('serves the same bytes the static file holds, so the two cannot drift', async () => {
    // The static file is generated from the document the route serves (npm run gen:manifest).
    const document = JSON.stringify(withAccessibleInstall(SHIPPED_MANIFEST), null, 2)
    expect(readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8')).toBe(
      `${document}\n`,
    )
    const served = await (await GET(new Request('http://localhost/api/platform/manifest'))).text()
    expect(served).toBe(JSON.stringify(withAccessibleInstall(SHIPPED_MANIFEST)))
  })

  it('keeps everything the shipped file already carried', async () => {
    const manifest = await body()
    // The shipped file is the source of these, so a route that dropped one is a
    // second manifest pretending to be the first.
    expect(manifest.name).toBe(shipped.name)
    expect(manifest.short_name).toBe(shipped.short_name)
    expect(manifest.start_url).toBe(shipped.start_url)
    expect(manifest.scope).toBe(shipped.scope)
    expect(manifest.display).toBe(shipped.display)
    expect(manifest.theme_color).toBe(shipped.theme_color)
    expect(manifest.background_color).toBe(shipped.background_color)
    expect(manifest.icons).toEqual(shipped.icons)
    // share_target is not in the module's own shape: it is one of the members
    // the shipped file carries and this route must not drop.
    const carried = manifest as unknown as Record<string, unknown>
    expect(carried.share_target).toEqual(shipped.share_target)
  })

  it('carries no store links, so a phone installs from the browser', async () => {
    expect((await body()).related_applications).toBeUndefined()
  })

  it('is the manifest the app actually declares to the browser', () => {
    // A route nobody points at is not a surface. The document link is the only
    // thing that makes the browser fetch it.
    const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8')
    expect(layout).toContain("manifest: '/api/platform/manifest'")
  })

  it('is declared public with a reason, so the guard does not treat it as a leak', async () => {
    const { PUBLIC_ROUTES } = await import('@learning-hub/core/permissions/guard')
    expect(Object.keys(PUBLIC_ROUTES)).toContain('api/platform/manifest')
  })
})
