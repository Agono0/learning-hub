/**
 * Compile the routes the specs mutate before any spec runs.
 *
 * `next dev` compiles a route the first time it is hit, and on this repo that cost lands inside the
 * first assertion that touches a route: measured against this harness, a cold `GET /api/workspaces`
 * took 11.6s and a cold `POST /api/workspaces` (a body zod refuses, so nothing is written) took
 * 12.4s, against 0.06-0.9s warm. The pages panel disables itself for the whole request
 * (`disabled={busy}`), so a spec asserting on that panel five seconds after the click is looking at
 * a page that has not finished, and the failure reads like a dead page rather than a cold compiler.
 *
 * The harness is the only place that knows the server is about to be handed to specs, so the cost is
 * paid here once. Best effort by design: a route that will not warm leaves the run exactly as it is
 * today, and a warm-up that failed the suite would be worse than no warm-up.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'

const GET_ROUTES = ['/p', '/api/workspaces']
/** The POST handler compiles on its own first hit; a body zod refuses reaches it and writes nothing. */
const POST_ROUTE = '/api/workspaces'
const REFUSED_BODY = JSON.stringify({ action: 'not-an-action' })
const ATTEMPTS = 3

export default async function warmRoutes(): Promise<void> {
  const port = process.env.UI_SMOKE_PORT ?? 3100
  // The same path the config's `storageState` names, from the config's own directory.
  const state = path.resolve(process.cwd(), '../../data/test-dbs', `ui-owner-${port}.json`)
  const cookies = (
    JSON.parse(readFileSync(state, 'utf8')) as { cookies: { name: string; value: string }[] }
  ).cookies
  const cookie = cookies.map((c) => `${c.name}=${c.value}`).join('; ')
  const origin = `http://localhost:${port}`
  for (const route of GET_ROUTES) {
    await warm(`${origin}${route}`, `GET ${route}`, { headers: { cookie } })
  }
  await warm(`${origin}${POST_ROUTE}`, `POST ${POST_ROUTE}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json', origin },
    body: REFUSED_BODY,
  })
}

async function warm(url: string, label: string, init: RequestInit): Promise<void> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const started = Date.now()
    try {
      const res = await fetch(url, init)
      console.log(`[ui-warm] ${label} -> ${res.status} in ${Date.now() - started}ms`)
      return
    } catch (error) {
      // A dev server drops the connection while it compiles a route, so the first attempt can fail
      // and the second one lands on the warmed module.
      console.log(
        `[ui-warm] ${label} attempt ${attempt} failed in ${Date.now() - started}ms: ${(error as Error).message}`,
      )
    }
  }
}
