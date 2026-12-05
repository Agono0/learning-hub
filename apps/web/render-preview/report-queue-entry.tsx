/**
 * Browser harness for the publisher's report queue (perf audit #3159, row 4).
 *
 * Query: `?lang=en|ar`. The `share-channels` call is stubbed at `window.fetch`, so the component is
 * the real one answering a real page shape: 240 cards with open reports, 512 open reports in total,
 * and three cards on the first page. That is the state the paging controls exist for.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { PublisherReportQueue } from '../src/components/share/PublisherReportQueue'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
/** `?state=empty` photographs the channel with nothing reported. */
const empty = params.get('state') === 'empty'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const PAGE_SIZE = 3
const TOTAL_CARDS = 240
const REPORT_TOTAL = 512

const card = (n: number, reports: number) => ({
  sourceKey: `deck-biology/card-${n}`,
  count: reports,
  firstReportedAt: '2026-11-2' + (n % 9) + 'T09:14:00.000Z',
  kinds: ['wrongAnswer'],
  reports: Array.from({ length: reports }, (_, i) => ({
    id: `report-${n}-${i}`,
    kind: i === 0 ? 'wrongAnswer' : 'typo',
    note: i === 0 ? 'the marked answer is the 1960s, not the 1970s' : null,
    createdAt: '2026-11-2' + (n % 9) + 'T09:14:00.000Z',
  })),
})

const pages: Record<number, ReturnType<typeof card>[]> = {
  0: [card(1, 3), card(2, 2), card(3, 1)],
  3: [card(4, 4), card(5, 1), card(6, 1)],
}

const calls: unknown[] = []
;(window as unknown as { reportQueueHarness: unknown }).reportQueueHarness = { calls: () => calls }

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = url.split('?')[0]!
  if (path !== '/api/share-channels') return realFetch(input as RequestInfo, init)
  const sent = init?.body ? JSON.parse(String(init.body)) : {}
  calls.push(sent)
  const offset = typeof sent.offset === 'number' ? sent.offset : 0
  const out =
    sent.action === 'report-queue'
      ? empty
        ? { ok: true, queue: [], total: 0, reportTotal: 0, limit: PAGE_SIZE, offset: 0 }
        : {
            ok: true,
            queue: pages[offset] ?? [],
            total: TOTAL_CARDS,
            reportTotal: REPORT_TOTAL,
            limit: PAGE_SIZE,
            offset,
          }
      : { ok: true }
  return new Response(JSON.stringify(out), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-3xl p-4">
    <PublisherReportQueue channelId="chan-biology" />
  </div>,
)
