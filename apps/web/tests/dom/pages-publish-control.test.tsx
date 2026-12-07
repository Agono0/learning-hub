/**
 * The publish control on the page toolbar (#5366): the entry point that opens the per-page publish
 * dialog, and the badge that says the page is already live.
 *
 * The dialog was written against the publish route that already exists - `GET/POST/PATCH/DELETE
 * /api/pages/[id]/publish` - so what these tests hold is that the control reaches that path with a
 * body the route's own schema accepts, rather than a second endpoint or a second copy of the write.
 *
 * The last test is the one worth keeping honest: a read the server refuses must leave the control
 * saying nothing about publishing. A badge invented on a failed read would tell an owner their page
 * is public when it is not.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-publish'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l11b-publish.ar'

const server = vi.hoisted(() => ({
  reads: [] as string[],
  writes: [] as { path: string; method: string; body: unknown }[],
  answer: null as unknown,
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(async (path: string) => {
      server.reads.push(path)
      if (server.answer instanceof Error) throw server.answer
      return server.answer
    }),
    apiSend: vi.fn(async (path: string, method: string, body: unknown) => {
      server.writes.push({ path, method, body })
      return {}
    }),
  }
})

import { PublishControl } from '@/components/pages/PublishDialog'

const tr = createTranslator('en', { en: laneEn, ar: laneAr })
const t = (key: string, params?: Record<string, string | number>) => tr.t(key, params)
const word = (key: string) => laneEn[key]!

const WORKSPACE = 'W'.repeat(26)
const PAGE = 'page-publish-control'
const PATH = `/api/pages/${PAGE}/publish?workspaceId=${WORKSPACE}`

/** The GET body the route answers with, in the two states this control has to tell apart. */
const notPublished = {
  publish: {
    status: 'off',
    token: null,
    address: null,
    addressKnown: false,
    includeChildren: false,
    searchIndex: false,
    visibleProperties: [],
    publishedAt: null,
    expiresAt: null,
    revokedAt: null,
    revokedBy: null,
    revokedReason: null,
  },
  page: {
    id: PAGE,
    title: 'Organic chemistry',
    locked: false,
    hasChildren: true,
    privateBlockCount: 0,
    properties: [],
  },
  linkState: 'anyone',
  canPublish: true,
  rules: { visible: [], never: [] },
}

const published = {
  ...notPublished,
  publish: { ...notPublished.publish, status: 'live', token: 'tok-1', address: '/p/tok-1' },
}

function mount() {
  render(<PublishControl workspaceId={WORKSPACE} pageId={PAGE} t={t} />)
}

afterEach(() => {
  cleanup()
  server.reads.length = 0
  server.writes.length = 0
  server.answer = null
})

describe('PublishControl', () => {
  it('opens the publish dialog for the page it is on, and reads that page\u2019s state from the publish route', async () => {
    server.answer = notPublished
    mount()
    fireEvent.click(await screen.findByRole('button', { name: word('publish.open') }))
    expect(await screen.findByRole('dialog', { name: word('publish.title') })).toBeTruthy()
    expect(server.reads).toContain(PATH)
  })

  it('shows the published badge when the server says the page is live', async () => {
    server.answer = published
    mount()
    await waitFor(() => expect(screen.getByText(word('publish.badge.live'))).toBeTruthy())
    expect(server.reads).toEqual([PATH])
  })

  it('claims nothing about publishing when the read is refused', async () => {
    server.answer = new Error('the hub refused the read')
    mount()
    await waitFor(() => expect(server.reads).toEqual([PATH]))
    expect(screen.queryByText(word('publish.badge.live'))).toBeNull()
    expect(screen.getByRole('button', { name: word('publish.open') })).toBeTruthy()
  })

  it('turns publish on through the page publish route, with a body that route accepts', async () => {
    server.answer = notPublished
    mount()
    fireEvent.click(await screen.findByRole('button', { name: word('publish.open') }))
    fireEvent.click(await screen.findByRole('switch', { name: word('publish.switch') }))
    await waitFor(() => expect(server.writes).toHaveLength(1))
    // `includeChildren` is the only field POST accepts for a first publish of a page that has
    // children; the route's schema is strict, so a stray key would be a 400, not a silent ignore.
    expect(server.writes[0]).toEqual({ path: PATH, method: 'POST', body: { includeChildren: true } })
  })
})
