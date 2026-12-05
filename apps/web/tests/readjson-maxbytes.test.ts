/**
 * The body cap has to match the schema the route declares. Two routes declared a cap larger than
 * the 1 MiB `readJson` default and passed nothing, so the reader refused a body the schema accepted:
 * a workspace backup over 1 MiB could not be verified or restored, and an EPUB import 413'd on its
 * own 50 MiB limit before the archive was ever looked at.
 *
 * Two-sided on purpose, for each route: a body over 1 MiB is now read, and a body over the declared
 * cap is still refused. The fix moves the cap to the number the schema states; it does not remove it.
 * The bodies are generated, so the suite carries no fixture files.
 */
import { randomBytes } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-readjson-')), 'db.sqlite')

const MiB = 1024 * 1024

let H: {
  ingest: typeof import('@/server/handlers/reading/ingest/route')
  backup: typeof import('@/server/handlers/backup/workspace/route')
  workspaces: typeof import('@/server/handlers/workspaces/route')
  pages: typeof import('@/server/handlers/pages/route')
}

beforeAll(async () => {
  H = {
    ingest: await import('@/server/handlers/reading/ingest/route'),
    backup: await import('@/server/handlers/backup/workspace/route'),
    workspaces: await import('@/server/handlers/workspaces/route'),
    pages: await import('@/server/handlers/pages/route'),
  }
})

const enc = new TextEncoder()

function json(url: string, body: unknown): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

/** A request whose body arrives in chunks, so no Content-Length is declared. */
function streamed(url: string, body: ReadableStream<Uint8Array>): Request {
  return new Request(url, {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/json' },
    // @ts-expect-error Node's fetch needs duplex for stream bodies
    duplex: 'half',
  })
}

interface Probe {
  pulls: number
  cancelled: boolean
}

/** `count` chunks of 1 MiB, produced on demand from one reused buffer. */
function megabyteChunks(count: number, probe: Probe, first = '') {
  const chunk = new Uint8Array(MiB).fill(0x41) // 'A'
  let sent = 0
  return new ReadableStream<Uint8Array>({
    start(controller) {
      if (first) controller.enqueue(enc.encode(first))
    },
    pull(controller) {
      if (sent >= count) return controller.close()
      sent += 1
      probe.pulls += 1
      controller.enqueue(chunk.slice())
    },
    cancel() {
      probe.cancelled = true
    },
  })
}

/**
 * Text with no repetition to compress away, so the zip it ends up in stays close to its own size.
 * A seeded generator was the first attempt and deflate folded it 44:1: an LCG's low bits cycle.
 */
function noise(chars: number): string {
  return randomBytes(Math.ceil((chars * 3) / 4))
    .toString('base64')
    .slice(0, chars)
}

describe('POST /api/reading/ingest body cap', () => {
  // The schema allows 50 MiB of base64 for an EPUB and no bound at all on a Markdown body, so the
  // reader's cap is what decides. It used to be the 1 MiB default.
  const content =
    `# A long book\n\n${'The quick brown fox jumps over the lazy dog. '.repeat(40_000)}`.trim()

  it('reads a Markdown import of more than 1 MiB', async () => {
    expect(enc.encode(JSON.stringify({ content })).length).toBeGreaterThan(1.5 * MiB)
    const res = await H.ingest.POST(
      json('http://localhost/api/reading/ingest', {
        mode: 'markdown',
        title: 'A long book',
        content,
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.characters).toBe(content.length)
  })

  it('still refuses a body past the 50 MiB the schema declares', async () => {
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.ingest.POST(
      streamed(
        'http://localhost/api/reading/ingest',
        megabyteChunks(80, probe, '{"mode":"epub","base64":"'),
      ),
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
    // 50 MiB cap plus its 64 KiB wrapper allowance: the reader stops around the 51st chunk of 80.
    expect(probe.pulls).toBeLessThanOrEqual(55)
  })
})

describe('POST /api/backup/workspace body cap', () => {
  async function workspace(name: string): Promise<string> {
    const res = await H.workspaces.POST(
      json('http://localhost/api/workspaces', { action: 'create', name }),
    )
    const body = await res.json()
    return body.workspace.id as string
  }

  /** A real workspace whose backup is larger than 1 MiB once base64'd. */
  async function largeWorkspace(name: string): Promise<{ id: string; archive: string }> {
    const id = await workspace(name)
    // Five pages at the page schema's 500k-character ceiling, filled with text that does not
    // compress, so the zip stays over 1 MiB.
    for (let i = 0; i < 5; i += 1) {
      const res = await H.pages.POST(
        json(`http://localhost/api/pages?workspaceId=${id}`, {
          title: `Page ${i}`,
          markdown: noise(480_000),
        }),
      )
      expect(res.status).toBe(201)
    }
    const zip = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${id}`),
    )
    expect(zip.status).toBe(200)
    expect(zip.headers.get('x-backup-pages')).toBe('5')
    const archive = Buffer.from(new Uint8Array(await zip.arrayBuffer())).toString('base64')
    expect(archive.length).toBeGreaterThan(1.2 * MiB)
    return { id, archive }
  }

  it('restores an archive of more than 1 MiB into another workspace', async () => {
    const { archive } = await largeWorkspace('Large')
    const target = await workspace('Target')
    const res = await H.backup.POST(
      json(`http://localhost/api/backup/workspace?workspaceId=${target}`, {
        action: 'restore',
        mode: 'merge',
        archive,
      }),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.created).toBe(5)
    // The restore really landed: the target now holds the five pages.
    const after = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${target}`),
    )
    expect(after.headers.get('x-backup-pages')).toBe('5')
  })

  it('still refuses a body past the 64 MiB the schema declares', async () => {
    const target = await workspace('Refuse')
    const probe: Probe = { pulls: 0, cancelled: false }
    const res = await H.backup.POST(
      streamed(
        `http://localhost/api/backup/workspace?workspaceId=${target}`,
        megabyteChunks(66, probe, '{"action":"verify","archive":"'),
      ),
    )
    expect(res.status).toBe(413)
    expect(probe.cancelled).toBe(true)
    expect(probe.pulls).toBeLessThanOrEqual(66)
    // Nothing was created from a body that was never read.
    const after = await H.backup.GET(
      new Request(`http://localhost/api/backup/workspace?workspaceId=${target}`),
    )
    expect(after.headers.get('x-backup-pages')).toBe('0')
  })
})
