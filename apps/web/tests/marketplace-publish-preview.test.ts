/**
 * What leaves this device before it leaves it (MKT-021.1, MKT-204 rule 7).
 *
 * Two halves: the handler's `preview` action computed from real listing rows, and the panel that
 * renders those facts. The panel test reads the markup, because the thing being fixed is that a
 * person can see the payload and the quota before confirming.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { BUILTIN_DESIGNS, duplicateDesignSystem } from '@learning-hub/core/design-systems'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  PublishPreviewPanel,
  type PublishPreviewFacts,
} from '@/components/marketplace/PublishPreviewPanel'
import { ownerHeaders } from './helpers/principal'
const en = createTranslator('en').t

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-publish-preview-')), 'p.db')

type Route = typeof import('../src/server/handlers/marketplace/route')
let route: Route

const authed = (body: unknown) =>
  new Request('http://localhost/api/marketplace', {
    method: 'POST',
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const design = () => duplicateDesignSystem(BUILTIN_DESIGNS[0]!, 'my-theme', 'My theme')

beforeAll(async () => {
  route = await import('../src/server/handlers/marketplace/route')
})

describe('POST /api/marketplace action=preview', () => {
  it('names the six fields and their sizes without sending anything', async () => {
    const res = await route.POST(authed({ action: 'preview', doc: design() }))
    expect(res.status).toBe(200)
    const facts = await res.json()
    expect(facts.payload.fields.map((f: { field: string }) => f.field)).toEqual([
      'name',
      'description',
      'tags',
      'license',
      'screenshot',
      'document',
    ])
    expect(facts.payload.fields[0]).toMatchObject({ field: 'name', bytes: 'My theme'.length })
    expect(facts.payload.totalBytes).toBeGreaterThan(0)
    expect(facts.gate.blocked).toContain('not_confirmed')
    expect(facts.gate.blocked).toContain('no_screenshot')
    expect(facts.screenshot).toMatchObject({ width: 1200, height: 630, network: false })
    expect(facts.quota).toMatchObject({
      itemsUsed: 0,
      itemsLimit: 20,
      publishesLeft: 5,
      publishesLimit: 5,
    })
    expect(facts.refusal).toBeNull()
    expect(facts.version).toEqual({ created: true, version: 1 })
    expect(facts.untracked).toEqual(['versions_per_day'])
  })

  it('counts the listing once it is published, and keeps its version when the document is unchanged', async () => {
    const doc = design()
    const published = await route.POST(authed({ action: 'publish', doc }))
    expect(published.status).toBeLessThan(400)
    const facts = await (await route.POST(authed({ action: 'preview', doc }))).json()
    expect(facts.quota.itemsUsed).toBe(1)
    expect(facts.quota.bytesUsed).toBeGreaterThan(0)
    expect(facts.version).toEqual({ created: false, version: 1 })
  })

  it('shows the version a changed document would get', async () => {
    const changed = { ...design(), name: 'My theme, renamed' }
    const facts = await (await route.POST(authed({ action: 'preview', doc: changed }))).json()
    expect(facts.version).toEqual({ created: false, version: 2 })
    expect(facts.payload.fields[0].bytes).toBe('My theme, renamed'.length)
  })

  it('refuses a share string that does not decode', async () => {
    const res = await route.POST(authed({ action: 'preview', doc: 'lhd1.not-a-real-payload' }))
    expect(res.status).toBe(400)
  })
})

const facts = (over: Partial<PublishPreviewFacts> = {}): PublishPreviewFacts => ({
  payload: {
    fields: [
      { field: 'name', bytes: 8 },
      { field: 'description', bytes: 0 },
      { field: 'tags', bytes: 0 },
      { field: 'license', bytes: 3 },
      { field: 'screenshot', bytes: 0 },
      { field: 'document', bytes: 1536 },
    ],
    totalBytes: 1547,
  },
  gate: { allowed: false, blocked: ['no_screenshot', 'not_confirmed'] },
  screenshot: { width: 1200, height: 630, network: false },
  quota: {
    itemsUsed: 3,
    itemsLimit: 20,
    bytesUsed: 2048,
    bytesLimit: 5 * 1024 * 1024,
    publishesLeft: 4,
    publishesLimit: 5,
  },
  refusal: null,
  version: { created: true, version: 1 },
  untracked: ['versions_per_day'],
  ...over,
})

const { t } = createTranslator('en') as {
  t: (key: string, params?: Record<string, string | number>) => string
}

const render = (over: Partial<PublishPreviewFacts> = {}, confirmed = false) =>
  renderToStaticMarkup(
    React.createElement(PublishPreviewPanel, {
      t,
      facts: facts(over),
      confirmed,
      onConfirm: () => {},
      onCancel: () => {},
      onPublish: () => {},
    }),
  )

describe('the publish preview panel', () => {
  it('shows every field with its size and the total', () => {
    const html = render()
    expect(html).toContain('Before you publish')
    expect(html).toContain('Name')
    expect(html).toContain('Document')
    expect(html).toContain('1.5 KB')
    expect(html).toContain('Total')
    expect(html).toContain('1.5 KB')
  })

  it('shows the quota, the version and the limits it cannot check', () => {
    const html = render()
    expect(html).toContain('3 of 20 published')
    expect(html).toContain('2.0 KB of 5.0 MB')
    expect(html).toContain('4 of 5 this hour')
    expect(html).toContain('Publishing creates version 1.')
    expect(html).toContain(en('design.preview.untracked'))
  })

  it('keeps publish disabled until the person confirms', () => {
    const unchecked = render({}, false)
    const checked = render({}, true)
    expect(unchecked).toMatch(/<button[^>]*disabled[^>]*>Publish now<\/button>/)
    expect(checked).not.toMatch(/<button[^>]*disabled[^>]*>Publish now<\/button>/)
  })

  it('says why a publish would be refused, and blocks it', () => {
    const html = render({
      refusal: { limit: 'live_items', resetAt: Date.parse('2026-12-02T10:00:00Z') },
    })
    expect(html).toContain('This publish would be refused')
    expect(html).toContain('You have reached 20 live items')
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Publish now<\/button>/)
  })

  it('blocks publish when the content check fails, and names the reason', () => {
    const html = render(
      { gate: { allowed: false, blocked: ['unsafe_text', 'not_confirmed'] } },
      true,
    )
    expect(html).toContain('Content check failed')
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Publish now<\/button>/)
  })
})
