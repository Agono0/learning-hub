/**
 * Learning HUB headless server — route composition + dispatcher.
 *
 * Split from the former routes.ts monolith (TD-11). Area modules each own
 * their handlers and a Route[] table; this file concatenates them in the
 * original registration order and exposes the node:http dispatch entry.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { jsonError, sendError } from '../http'
import { systemRoutes } from './system'
import { reviewRoutes } from './review'
import { interleavingRoutes } from './interleaving'
import { cognitiveRoutes } from './cognitive'
import { advancedRoutes } from './advanced'
import { studiosRoutes } from './studios'
import { curriculumRoutes } from './curriculum'
import { ideasRoutes } from './ideas'
import { focusRoutes } from './focus'
import { habitsRoutes } from './habits'
import { notesRoutes } from './notes'
import { embodiedLearningRoutes } from './embodied-learning'
import { implementationIntentionRoutes } from './implementation-intentions'
import { leaguesRoutes } from './leagues'
import { feedbackRoutes } from './feedback'
import { shareChannelRoutes } from './share-channels'
import { tasksRoutes } from './tasks'
import { planningRoutes } from './planning'
import { goalsRoutes } from './goals'
import { pairingRoutes } from './pairing'
import { vaultHistoryRoutes } from './vault-history'
import { describeRoutes, platformRoutes } from './platform'
import { type Route } from './shared'

/**
 * All REST routes served by the headless server. The first six groups
 * reproduce the original routes.ts registration order (TD-11 split); the
 * domain groups below close the parity gaps — these domains were previously
 * served only by the web app, MCP and CLI.
 */
export type { Route } from './shared'

/** The domain area tables, before the platform routes that describe them. */
const areaRoutes: Route[] = [
  ...systemRoutes,
  ...reviewRoutes,
  ...interleavingRoutes,
  ...cognitiveRoutes,
  ...advancedRoutes,
  ...studiosRoutes,
  ...curriculumRoutes,
  ...ideasRoutes,
  ...focusRoutes,
  ...habitsRoutes,
  ...notesRoutes,
  ...embodiedLearningRoutes,
  ...implementationIntentionRoutes,
  ...leaguesRoutes,
  ...feedbackRoutes,
  ...shareChannelRoutes,
  ...tasksRoutes,
  ...planningRoutes,
  ...goalsRoutes,
  ...pairingRoutes,
  ...vaultHistoryRoutes,
]

/**
 * The served table: the areas above, plus the two platform routes that describe
 * this process. The platform routes are handed the table so their manifest
 * includes every route, themselves included.
 */
export const routes: Route[] = [...areaRoutes, ...platformRoutes]

// The manifest describes the finished table, itself included.
describeRoutes(routes)

/**
 * Call one route of the headless server from a test or a parity check, and answer the status the
 * route really sent with the body it really wrote.
 *
 * It goes through `dispatch`, so it matches routes exactly as the server does — including a route
 * whose `match` is a pattern rather than a path — and a handler that throws is mapped to the same
 * 400/404/500 envelope a real request gets. It used to call the handler directly and read
 * `res.statusCode` off a fake response that only ever set a local variable, so every answer,
 * including a refusal, was reported as 200 (#5658).
 */
export async function prototypeExemplarRouteJson(
  method: 'GET' | 'POST',
  path: string,
  body?: unknown,
): Promise<{ status: number; data: Record<string, unknown> }> {
  const stream = Readable.from(body !== undefined ? [Buffer.from(JSON.stringify(body))] : [])
  const req = stream as unknown as IncomingMessage
  req.method = method
  req.url = path
  req.headers = { 'content-type': 'application/json' }
  let responseData = ''
  const res = {
    statusCode: 200,
    setHeader: () => {},
    // The real response records the code on the object `dispatch` reads back below; keeping it in a
    // local made the recorded status invisible to the caller.
    writeHead: (code: number) => {
      res.statusCode = code
      return res
    },
    end: (chunk?: string | Buffer) => {
      if (chunk) responseData += chunk.toString()
    },
  } as unknown as ServerResponse
  await dispatch(req, res)
  return {
    status: res.statusCode,
    data: responseData ? (JSON.parse(responseData) as Record<string, unknown>) : {},
  }
}

/**
 * Match the incoming request against the route table and run the handler with
 * error mapping (400/404/500 envelope). Unknown method+path → 404.
 */

export async function dispatch(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const method = (req.method ?? 'GET').toUpperCase()
    const route = routes.find(
      (r) => r.method === method && (r.match ? r.match(url) : r.path === url.pathname),
    )
    if (!route) {
      jsonError(res, 404, `Not found: ${method} ${url.pathname}`)
      return
    }
    await route.handler(req, res, url)
  } catch (err) {
    sendError(res, err)
  }
}
