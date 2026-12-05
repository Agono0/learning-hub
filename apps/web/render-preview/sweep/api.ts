/**
 * Sweep server: serves the harness folder statically and answers /api/** from the app's own
 * route modules, on a throwaway sqlite file, with an owner session bootstrapped in-process.
 */
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

process.env.LEARNING_HUB_DB = process.env.LEARNING_HUB_DB ?? '/tmp/sweep/sweep.db'

const web = path.resolve(import.meta.dirname, '../..')
const staticRoot = web
const apiDir = path.join(web, 'app', 'api')
const PORT = Number(process.env.SWEEP_PORT ?? 8124)
const ORIGIN = `http://127.0.0.1:${PORT}`

type Route = { re: RegExp; keys: string[]; file: string }
const table: Route[] = []
function walk(dir: string) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    const st = fs.statSync(full)
    if (st.isDirectory()) walk(full)
    else if (name === 'route.ts') {
      const rel = path.relative(apiDir, dir).split(path.sep)
      const keys: string[] = []
      const parts = rel.map((seg) => {
        const dyn = /^\[(\.\.\.)?(.+)\]$/.exec(seg)
        if (!dyn) return seg
        keys.push(dyn[2])
        return dyn[1] ? '(.*)' : '([^/]+)'
      })
      table.push({ re: new RegExp('^/api/' + parts.join('/') + '/?$'), keys, file: full })
    }
  }
}
walk(apiDir)
console.log(`[sweep] ${table.length} api routes`)

function matchApi(pathname: string) {
  // A literal segment beats a dynamic one: /api/focus/max must reach focus/max/route.ts and never
  // the focus/[id] folder that also matches it.
  let best: { file: string; params: Record<string, string>; keys: number; len: number } | null =
    null
  for (const r of table) {
    const m = r.re.exec(pathname)
    if (!m) continue
    const params: Record<string, string> = {}
    r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])))
    const cand = { file: r.file, params, keys: r.keys.length, len: pathname.length }
    if (!best || cand.keys < best.keys || (cand.keys === best.keys && cand.len > best.len))
      best = cand
  }
  return best ? { file: best.file, params: best.params } : null
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
}

function readBody(req: any): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks)))
  })
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', ORIGIN)
  if (!url.pathname.startsWith('/api/')) {
    let file = path.join(staticRoot, decodeURIComponent(url.pathname))
    if (url.pathname === '/') file = path.join(staticRoot, 'sweep', 'sweep.html')
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain' })
      res.end('not found')
      return
    }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    })
    fs.createReadStream(file).pipe(res)
    return
  }
  const hit = matchApi(url.pathname)
  if (!hit) {
    res.writeHead(404, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'no such api route', path: url.pathname }))
    return
  }
  try {
    const mod: any = await import(pathToFileURL(hit.file).href)
    const handler = mod[req.method ?? 'GET']
    if (!handler) {
      res.writeHead(405, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'method not allowed' }))
      return
    }
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
    headers.set('host', req.headers.host ?? `127.0.0.1:${PORT}`)
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      headers.set('origin', ORIGIN)
      headers.set('sec-fetch-site', 'same-origin')
    }
    const init: RequestInit = { method: req.method, headers }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      // A Node Buffer is a Uint8Array view; RequestInit wants a BodyInit, and the view's
      // backing store is not narrow enough for the DOM types, so hand it the bytes themselves.
      const body = await readBody(req)
      init.body = body.buffer.slice(
        body.byteOffset,
        body.byteOffset + body.byteLength,
      ) as ArrayBuffer
    }
    const request = new Request(ORIGIN + url.pathname + url.search, init)
    const out: Response = await handler(request, { params: Promise.resolve(hit.params) })
    const outHeaders: Record<string, string | string[]> = {}
    out.headers.forEach((v, k) => {
      if (k !== 'set-cookie') outHeaders[k] = v
    })
    const cookies = (out.headers as any).getSetCookie?.() ?? []
    if (cookies.length) outHeaders['set-cookie'] = cookies
    res.writeHead(out.status, outHeaders as any)
    const buf = Buffer.from(await out.arrayBuffer())
    res.end(buf)
  } catch (err: any) {
    console.error('[sweep] handler failed', url.pathname, err?.message)
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'handler crashed', message: String(err?.message ?? err) }))
  }
})

async function bootstrap() {
  const db: any = await import('@learning-hub/db')
  if (db.getOwnerActorId()) {
    console.log('[sweep] owner already paired; cookie not re-issued')
    return
  }
  const issued = db.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' as any })
  const pairMod: any = await import(
    pathToFileURL(path.join(apiDir, 'auth', 'pair', 'route.ts')).href
  )
  const out: Response = await pairMod.POST(
    new Request(`${ORIGIN}/api/auth/pair`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', host: `127.0.0.1:${PORT}`, origin: ORIGIN },
      body: JSON.stringify({ secret: issued.secret, deviceLabel: 'sweep' }),
    }),
  )
  const cookies = (out.headers as any).getSetCookie?.() ?? []
  if (out.status !== 201 || !cookies.length) {
    console.error('[sweep] pairing failed', out.status, await out.text())
    return
  }
  const cookie = cookies[0].split(';')[0]
  fs.writeFileSync('/tmp/sweep/cookie.txt', cookie)
  console.log('[sweep] owner paired:', cookie.slice(0, 24) + '…')
}

async function main() {
  await bootstrap()
  server.listen(PORT, '127.0.0.1', () => console.log(`[sweep] listening ${ORIGIN}`))
}
main().catch((err) => {
  console.error('[sweep] boot failed', err)
  process.exit(1)
})
