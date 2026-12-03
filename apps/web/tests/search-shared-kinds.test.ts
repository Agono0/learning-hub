/**
 * The workspace search over the index: kind filter, site scope, counts, and the Arabic rule
 * (COL-120, NAV-002 rule 6).
 *
 * The index holds a page's own text, its comments and the text of the files it embeds. This drives
 * the route that reads it: a word inside an attached file is found in a workspace search, the kind
 * filter narrows to pages or files, an unknown kind is refused, and an Arabic query typed without
 * harakat finds a word written with them, because the route and the index share one normalizer.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { embedMarkdown } from '@learning-hub/core/vault/embeds'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-shared-kinds-')), 'search.db')

const url = (p: string) => `http://localhost${p}`
const owner = (p: string) => new Request(url(p), { headers: ownerHeaders() })

type Store = typeof import('@learning-hub/db')
type SharedRoute = typeof import('@/server/handlers/search/shared/route')

let store: Store
let route: SharedRoute
let workspaceId = ''
const FILE_WORD = 'paleomagnetism'

type Body = {
  results: { kind: string; pageId: string; blockId: string; text: string }[]
  counts: { page: number; comment: number; attachment: number; total: number }
  truncated: boolean
  kinds: string[] | null
}

beforeAll(async () => {
  store = await import('@learning-hub/db')
  route = await import('@/server/handlers/search/shared/route')
  const workspace = store.createPageWorkspace('Shared kinds')
  workspaceId = workspace.id

  const file = store.storeWorkspaceFile(workspace.id, {
    name: 'field-notes.txt',
    bytes: new TextEncoder().encode(`Field notes.\n\nThe ${FILE_WORD} of the rocks.`),
  })
  const withFile = store.createStoredPage({
    workspaceId,
    title: 'Field notes',
    markdown: `Notes from the field.\n\n${embedMarkdown(file.id, 'notes')}`,
  })
  store.reindexPage({ pageId: withFile.id, workspaceId, nowMs: Date.now() })

  const arabic = store.createStoredPage({
    workspaceId,
    title: 'درس',
    markdown: 'التَّعْلِيم هو الطريق إلى المعرفة.',
  })
  store.reindexPage({ pageId: arabic.id, workspaceId, nowMs: Date.now() })
})

const ask = async (params: string): Promise<Body> => {
  const res = await route.GET(owner(`/api/search/shared?workspaceId=${workspaceId}&${params}`))
  expect(res.status).toBe(200)
  return (await res.json()) as Body
}

describe('the workspace search over the index', () => {
  it('finds a word written inside an attached file and labels the row as a file', async () => {
    const body = await ask(`q=${encodeURIComponent(FILE_WORD)}`)
    expect(body.results).toHaveLength(1)
    expect(body.results[0]?.kind).toBe('attachment')
    expect(body.results[0]?.text).toContain(FILE_WORD)
    expect(body.counts).toEqual({ page: 0, comment: 0, attachment: 1, total: 1 })
    expect(body.truncated).toBe(false)
  })

  it('narrows to the kind asked for and reports the kinds it kept', async () => {
    const files = await ask(`q=${encodeURIComponent(FILE_WORD)}&kind=attachment`)
    expect(files.results.map((row) => row.kind)).toEqual(['attachment'])
    expect(files.kinds).toEqual(['attachment'])

    const pages = await ask(`q=${encodeURIComponent(FILE_WORD)}&kind=page`)
    expect(pages.results).toEqual([])
  })

  it('refuses a kind it does not have', async () => {
    const res = await route.GET(
      owner(`/api/search/shared?workspaceId=${workspaceId}&q=${FILE_WORD}&kind=card`),
    )
    expect(res.status).toBe(400)
  })

  it('finds an Arabic word typed without harakat in text written with them', async () => {
    const bare = await ask(`q=${encodeURIComponent('التعليم')}`)
    expect(bare.results.some((row) => row.text.includes('التَّعْلِيم'))).toBe(true)

    const marked = await ask(`q=${encodeURIComponent('التَّعْلِيم')}`)
    expect(marked.results.some((row) => row.text.includes('التَّعْلِيم'))).toBe(true)
  })
})
