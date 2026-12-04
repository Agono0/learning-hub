/**
 * POST /capture/share-target: the installed app's multipart share target (CAP-9, SNB-001, SHR-003).
 *
 * The manifest's `share_target` posts `title`, `text`, `url` and `file` here. The route writes the
 * file into the handoff container (a bounded directory: ten items, 20 MB held in place, a larger
 * payload kept by reference to its own file) and answers 303 to `/capture/share?handoff=<id>`, so
 * the sheet opens on a GET and a reload never reposts the file. An oversize share is refused with
 * the 25 MB limit named; nothing of it is kept.
 *
 * It is not `/capture/share/route.ts` because Next refuses a route handler and a page at one path.
 * GET with `?handoff=<id>` returns the meta for the sheet (`?file=1` returns the bytes) and DELETE
 * clears the entry once the sheet has saved or dismissed it. The id is 128 random bits and the only
 * key ever looked up; nothing is listed.
 */
import { randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  SHARE_MAX_BYTES,
  acceptsSharedMime,
  isHandoffId,
  type ShareHandoffMeta,
} from '@learning-hub/core/capture/share-payload'
import { HANDOFF_MAX_BYTES, HANDOFF_MAX_ITEMS } from '@learning-hub/core/capture/share-handoff'

export const runtime = 'nodejs'

const ROOT = join(tmpdir(), 'learning-hub-share-handoff')
/** A kept share older than this is dropped on the next write: the sheet opens within seconds. */
const KEEP_MS = 60 * 60 * 1000

function redirect(request: Request, query: Record<string, string>): Response {
  const target = new URL('/capture/share', request.url)
  for (const [key, value] of Object.entries(query)) target.searchParams.set(key, value)
  return new Response(null, { status: 303, headers: { location: target.toString() } })
}

function text(value: FormDataEntryValue | null): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null
}

/** Oldest entries go first until both caps hold, the way `pushHandoff` drops them. */
async function trim(): Promise<void> {
  let names: string[] = []
  try {
    names = (await readdir(ROOT)).filter((name) => name.endsWith('.json'))
  } catch {
    return
  }
  const rows: { id: string; at: number; held: number }[] = []
  for (const name of names) {
    const id = name.slice(0, -5)
    try {
      const meta = JSON.parse(await readFile(join(ROOT, name), 'utf8')) as { savedAt: number }
      const size = (await stat(join(ROOT, `${id}.bin`)).catch(() => null))?.size ?? 0
      rows.push({ id, at: meta.savedAt, held: size > HANDOFF_MAX_BYTES ? 0 : size })
    } catch {
      rows.push({ id, at: 0, held: 0 })
    }
  }
  rows.sort((a, b) => a.at - b.at)
  let held = rows.reduce((sum, row) => sum + row.held, 0)
  const now = Date.now()
  while (
    rows.length > 0 &&
    (rows.length > HANDOFF_MAX_ITEMS - 1 || held > HANDOFF_MAX_BYTES || now - rows[0].at > KEEP_MS)
  ) {
    const old = rows.shift()
    if (old === undefined) break
    held -= old.held
    await remove(old.id)
  }
}

async function remove(id: string): Promise<void> {
  await rm(join(ROOT, `${id}.json`), { force: true })
  await rm(join(ROOT, `${id}.bin`), { force: true })
}

export async function POST(request: Request): Promise<Response> {
  // Refuse on the declared length before the body is read, so 25 MB is never held to be refused.
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > SHARE_MAX_BYTES + 64 * 1024) {
    return redirect(request, { refused: 'too-large', bytes: String(declared) })
  }
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return redirect(request, { refused: 'empty' })
  }
  const upload = form.get('file')
  const file = upload instanceof File && (upload.size > 0 || upload.name !== '') ? upload : null
  const mimeType = file === null ? null : file.type.trim() || null
  const meta: ShareHandoffMeta = {
    id: randomBytes(16).toString('hex'),
    title: text(form.get('title')),
    text: text(form.get('text')),
    url: text(form.get('url')),
    fileName: file === null ? null : file.name || 'shared-file',
    mimeType,
    byteSize: file === null ? null : file.size,
    // CAP-35: a launcher that names itself sends `app` in the form or the address; the sheet reads it back.
    sourceApp:
      text(form.get('app')) ?? new URL(request.url).searchParams.get('app')?.trim() ?? null,
  }
  if (file !== null && file.size > SHARE_MAX_BYTES) {
    return redirect(request, {
      refused: 'too-large',
      bytes: String(file.size),
      file: meta.fileName ?? '',
    })
  }
  if (file !== null && mimeType !== null && !acceptsSharedMime(mimeType)) {
    return redirect(request, { refused: 'unsupported-mime', file: meta.fileName ?? '' })
  }
  if (file === null && meta.text === null && meta.url === null) {
    return redirect(request, { refused: 'empty' })
  }
  await mkdir(ROOT, { recursive: true })
  await trim()
  if (file !== null)
    await writeFile(join(ROOT, `${meta.id}.bin`), Buffer.from(await file.arrayBuffer()))
  await writeFile(join(ROOT, `${meta.id}.json`), JSON.stringify({ ...meta, savedAt: Date.now() }))
  return redirect(request, { handoff: meta.id })
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const id = url.searchParams.get('handoff')
  if (!isHandoffId(id)) return Response.json({ error: 'unknown handoff' }, { status: 404 })
  try {
    if (url.searchParams.get('file') === '1') {
      const meta = JSON.parse(await readFile(join(ROOT, `${id}.json`), 'utf8')) as ShareHandoffMeta
      const bytes = await readFile(join(ROOT, `${id}.bin`))
      return new Response(new Uint8Array(bytes), {
        headers: {
          'content-type': meta.mimeType ?? 'application/octet-stream',
          'content-disposition': 'attachment',
          'x-content-type-options': 'nosniff',
          'cache-control': 'no-store',
        },
      })
    }
    const meta = JSON.parse(
      await readFile(join(ROOT, `${id}.json`), 'utf8'),
    ) as ShareHandoffMeta & {
      savedAt?: number
    }
    delete meta.savedAt
    return Response.json(meta, { headers: { 'cache-control': 'no-store' } })
  } catch {
    return Response.json({ error: 'unknown handoff' }, { status: 404 })
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('handoff')
  if (!isHandoffId(id)) return Response.json({ error: 'unknown handoff' }, { status: 404 })
  await remove(id)
  return Response.json({ ok: true })
}
