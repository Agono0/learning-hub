/**
 * /api/online/themes through the handler: a package is refused before anything is written, an
 * update must claim the bump its diff justifies, a major asks first, and a rollback spends the
 * replaced version exactly once.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-themes-')), 't.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

type Handler = {
  GET: (req: Request) => Promise<Response>
  POST: (req: Request) => Promise<Response>
}

let R: Handler

const files = [
  { path: 'manifest.json', bytes: 120, sha256: 'a'.repeat(64) },
  { path: 'tokens.json', bytes: 80, sha256: 'b'.repeat(64) },
]

function manifest(overrides: Record<string, unknown> = {}) {
  return {
    id: 'midnight-ledger',
    name: 'Midnight Ledger',
    version: '1.0.0',
    author: 'Sam',
    license: 'CC-BY-4.0',
    paletteBase: 'dark',
    tokenFamilies: ['surface'],
    rtl: false,
    files,
    ...overrides,
  }
}

function post(body: unknown) {
  return R.POST(
    new Request('http://localhost/api/online/themes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

interface Answer {
  ok: boolean
  code?: string
  error?: string
  required?: string
  problem?: { kind: string; path?: string }
  theme?: {
    themeId: string
    version: string
    previousVersion: string | null
    rollbackAvailable: boolean
  }
  rtl?: string
}

beforeAll(async () => {
  R = await import('../src/server/handlers/online/themes/route')
})

describe('install', () => {
  it('refuses a package with no tokens file before anything is written', async () => {
    const res = await post({
      manifest: manifest({ files: [files[0]] }),
      tokens: { '--hub-bg': '#0b0b0f' },
    })
    expect(res.status).toBe(422)
    const json = (await res.json()) as Answer
    expect(json.problem?.kind).toBe('missing_file')
    expect(json.problem?.path).toBe('tokens.json')
  })

  it('refuses script inside a package file', async () => {
    const res = await post({
      manifest: manifest(),
      tokens: { '--hub-bg': '#0b0b0f' },
      contents: { 'tokens.json': '<script>alert(1)</script>' },
    })
    expect(res.status).toBe(422)
    expect(((await res.json()) as Answer).problem?.kind).toBe('executable_content')
  })

  it('refuses a file whose hash does not match what was received', async () => {
    const res = await post({
      manifest: manifest(),
      tokens: { '--hub-bg': '#0b0b0f' },
      receivedHashes: { 'tokens.json': 'c'.repeat(64) },
    })
    expect(res.status).toBe(422)
    expect(((await res.json()) as Answer).problem?.kind).toBe('hash_mismatch')
  })

  it('installs a valid package and says whether it is RTL tuned', async () => {
    const res = await post({ manifest: manifest(), tokens: { '--hub-bg': '#0b0b0f' } })
    expect(res.status).toBe(200)
    const json = (await res.json()) as Answer
    expect(json.ok).toBe(true)
    expect(json.theme?.version).toBe('1.0.0')
    expect(json.theme?.previousVersion).toBeNull()
    expect(json.rtl).toBe('not_rtl_tuned')
  })
})

describe('update', () => {
  it('refuses a patch bump for a change that adds a token', async () => {
    const res = await post({
      manifest: manifest({ version: '1.0.1' }),
      tokens: { '--hub-bg': '#0b0b0f', '--hub-panel': '#12121a' },
      claimedBump: 'patch',
    })
    expect(res.status).toBe(422)
    const json = (await res.json()) as Answer
    expect(json.code).toBe('dishonest_bump')
    expect(json.required).toBe('minor')
  })

  it('refuses a major version rather than replacing the one installed', async () => {
    const res = await post({
      manifest: manifest({ version: '2.0.0', paletteBase: 'light' }),
      tokens: { '--hub-bg': '#0b0b0f' },
      claimedBump: 'major',
    })
    // Rule 5: a major installs beside the old one, and this store keeps one row per theme id.
    expect(res.status).toBe(409)
    expect(((await res.json()) as Answer).code).toBe('side_by_side_required')
  })

  it('asks before a minor version replaces what is installed when updates are manual', async () => {
    const res = await post({
      manifest: manifest({ version: '1.1.0' }),
      tokens: { '--hub-bg': '#101018', '--hub-panel': '#16161f' },
      claimedBump: 'minor',
    })
    expect(res.status).toBe(409)
    const json = (await res.json()) as Answer
    expect(json.code).toBe('confirmation_required')
    expect(json.required).toBe('minor')
  })

  it('applies a minor version the person agreed to and keeps what it replaced', async () => {
    const res = await post({
      manifest: manifest({ version: '1.1.0' }),
      tokens: { '--hub-bg': '#101018', '--hub-panel': '#16161f' },
      claimedBump: 'minor',
      confirm: true,
    })
    expect(res.status).toBe(200)
    const json = (await res.json()) as Answer
    expect(json.theme?.version).toBe('1.1.0')
    expect(json.theme?.previousVersion).toBe('1.0.0')
    expect(json.theme?.rollbackAvailable).toBe(true)
  })
})

describe('rollback and listing', () => {
  it('goes back to the replaced version once, then has nothing left', async () => {
    const first = await post({ action: 'rollback', manifest: manifest() })
    expect(first.status).toBe(200)
    expect(((await first.json()) as Answer).theme?.version).toBe('1.0.0')

    const second = await post({ action: 'rollback', manifest: manifest() })
    expect(second.status).toBe(409)
    expect(((await second.json()) as Answer).code).toBe('nothing_to_roll_back')
  })

  it('lists the installed theme with its licence', async () => {
    const res = await R.GET(new Request('http://localhost/api/online/themes'))
    const json = (await res.json()) as {
      ok: boolean
      themes: { themeId: string; license: string }[]
    }
    expect(json.ok).toBe(true)
    expect(json.themes).toHaveLength(1)
    expect(json.themes[0].themeId).toBe('midnight-ledger')
    expect(json.themes[0].license).toBe('CC-BY-4.0')
  })
})
