/**
 * The waiting-to-sync list (spec 12.22 HIS-280 to HIS-282): what a row shows, that the count behind a
 * capped list is exact, that a row with no readable object shows no name, that every row offers one
 * action, and that the Arabic lane has a real sentence for every English key.
 *
 * The list is rendered from a view built by core, so these tests are about the words and the
 * affordances, not about the store.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import {
  emptyQueue,
  enqueue,
  rejectWith,
  type OfflineQueue,
} from '@learning-hub/core/pages/offline-queue'
import { QUEUE_VIEW_LIMIT, buildQueueView } from '@learning-hub/core/sync/queue-view'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/sync-queue'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/sync-queue.ar'
import { SyncQueueView } from '@/components/settings/SyncQueue'

const NOW = 1_800_000_000_000

/** The lane's words with the simple `{name}` placeholders filled; ICU plural text is left as is. */
function makeT(map: Record<string, string>) {
  return (key: string, params?: Record<string, string | number>): string => {
    const base = map[key] ?? key
    if (params === undefined) return base
    return Object.entries(params).reduce(
      (text, [name, value]) => text.split(`{${name}}`).join(String(value)),
      base,
    )
  }
}

const t = makeT(en)

function render(view = buildQueueView(queue(), { now: NOW })) {
  return renderToStaticMarkup(
    React.createElement(SyncQueueView, { view, t, locale: 'en' }),
  )
}

function queue(): OfflineQueue {
  let q = enqueue(emptyQueue, 'page-1', 'first', {
    kind: 'edit',
    queuedAt: NOW - 1000,
    label: 'Lecture notes',
  })
  q = enqueue(q, 'page-2', 'second', { kind: 'create', queuedAt: NOW - 500, label: null })
  q = rejectWith(q, 2, 'the server refused this change')
  return q
}

describe('waiting to sync', () => {
  it('shows each row with its kind, its state and the name of the object', () => {
    const html = render()
    expect(html).toContain('Edited Lecture notes')
    expect(html).toContain('data-queue-state')
    expect(html).toContain('Queued')
    // The refused row keeps its place and says why it is stuck.
    expect(html).toContain('data-queue-reason="server-refused"')
    expect(html).toContain(en['syncQueue.reason.serverRefused'])
  })

  it('says the name was not recorded when the caller never gave one', () => {
    const q = enqueue(emptyQueue, 'page-7', 'x', { kind: 'edit', queuedAt: NOW })
    const html = render(buildQueueView(q, { now: NOW }))
    expect(html).toContain(en['syncQueue.nameUnknown'])
    // A row that never carried a name must not claim the learner lost access to the object.
    expect(html).not.toContain(en['syncQueue.noName'])
  })

  it('shows no name for an object the learner can no longer read', () => {
    const html = render()
    expect(html).toContain(en['syncQueue.noName'])
    // The row is still there, with its kind, so the person knows something was created.
    expect(html).toContain('New')
  })

  it('offers exactly one action per stuck row', () => {
    const html = render()
    const rows = html.split('data-queue-row=').slice(1)
    expect(rows).toHaveLength(2)
    // The queued row is only waiting its turn: no button that pretends to do something.
    expect(rows[0]).not.toContain('data-queue-action')
    // The refused row gets the one action for its reason, and it is a real control.
    expect(rows[1]).toContain('data-queue-action="retry"')
    expect(rows[1].match(/data-queue-action=/g)).toHaveLength(1)
  })

  it('keeps the count exact when the list is capped', () => {
    let q = emptyQueue
    for (let i = 0; i < QUEUE_VIEW_LIMIT + 25; i++) {
      q = enqueue(q, `page-${i}`, `body ${i}`, { kind: 'edit', queuedAt: NOW, label: `Page ${i}` })
    }
    const html = render(buildQueueView(q, { now: NOW }))
    expect(html).toContain(`data-queue-total="${QUEUE_VIEW_LIMIT + 25}"`)
    expect(html.split('data-queue-row=').length - 1).toBe(QUEUE_VIEW_LIMIT)
    expect(html).toContain('not shown')
  })

  it('says the list is empty when nothing is waiting', () => {
    const html = render(buildQueueView(emptyQueue, { now: NOW }))
    expect(html).toContain(en['syncQueue.empty'])
  })

  it('renders an offline row as a wait, not as a failed retry', () => {
    const q = rejectWith(
      enqueue(emptyQueue, 'page-1', 'x', { kind: 'edit', queuedAt: NOW, label: 'Page' }),
      1,
      'network down',
    )
    const html = render(buildQueueView(q, { now: NOW, online: false }))
    expect(html).toContain('data-queue-reason="offline"')
    expect(html).toContain('data-queue-action="wait"')
    expect(html).not.toContain('data-queue-action="retry"')
  })

  it('shows the error code for a refusal nothing could classify, and offers to copy it', () => {
    const q = rejectWith(
      enqueue(emptyQueue, 'page-1', 'x', { kind: 'edit', queuedAt: NOW, label: 'Page' }),
      1,
      'weird thing',
      { errorCode: 'lh_odd_failure' },
    )
    const html = render(buildQueueView(q, { now: NOW }))
    expect(html).toContain('data-queue-reason="unknown"')
    expect(html).toContain('lh_odd_failure')
    // The row keeps the code the server sent, so a report can carry it.
    expect(html).toContain('data-queue-copy=')
  })

  it('states both numbers for a change the server would not take', () => {
    let q = enqueue(emptyQueue, 'page-1', 'x', { kind: 'edit', queuedAt: NOW, label: 'Page' })
    q = rejectWith(q, 1, 'too large', { code: 'payload-too-large', errorCode: '413' })
    const base = buildQueueView(q, { now: NOW })
    const html = renderToStaticMarkup(
      React.createElement(SyncQueueView, {
        view: {
          ...base,
          rows: base.rows.map((row) => ({
            ...row,
            reason: row.reason && {
              ...row.reason,
              sizeBytes: 6 * 1024 * 1024,
              limitBytes: 4 * 1024 * 1024,
            },
          })),
        },
        t,
        locale: 'en',
      }),
    )
    expect(html).toContain('6 MB')
    expect(html).toContain('4 MB')
  })

  it('sends nothing when the list is opened', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'))
    render()
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })
})

describe('the Arabic lane', () => {
  it('has a key for every English key and no extras', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
  })

  it('carries Arabic words, not English ones copied over', () => {
    for (const key of Object.keys(en)) {
      // A value that is only placeholders and punctuation is a template, not a word.
      const withoutPlaceholders = ar[key].replace(/\{[^}]*\}/g, '')
      if (!/[A-Za-z\u0600-\u06FF]/.test(withoutPlaceholders)) continue
      expect(ar[key], key).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('renders the list in Arabic when the lane is used', () => {
    const html = renderToStaticMarkup(
      React.createElement(SyncQueueView, {
        view: buildQueueView(queue(), { now: NOW }),
        t: makeT(ar),
        locale: 'ar',
      }),
    )
    expect(html).toContain(ar['syncQueue.title'])
    expect(html).toContain(ar['syncQueue.reason.serverRefused'])
    expect(html).not.toContain(en['syncQueue.title'])
  })
})
