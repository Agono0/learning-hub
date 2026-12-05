/**
 * Browser harness for the wrong-answer report panel, the page audit of `/course-authoring/report`.
 *
 * Query: `?lang=en|ar` sets the document language through the settings registry the app itself reads,
 * and `?as=item|standalone` picks whether the panel is mounted with the item id known (an item view)
 * or on the standalone route, where the learner types the id.
 *
 * The outcomes call is stubbed at `window.fetch`, so the panel is the real one answering a real shape.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ReportWrongAnswer } from '../src/components/course-authoring/ReportWrongAnswer'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const as = params.get('as') === 'standalone' ? 'standalone' : 'item'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// The settings registry stores JSON, not a raw string: a bare 'ar' reads back as the default locale.
window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('pages-active-workspace', '01JKMNPQRSTVWXYZ0123456789')

/**
 * The fixture server for /api/course-authoring: it keeps its reports, the learner view reads them
 * back, and `itemReport.seen` retires an outcome. The accepted outcome the shot photographs is a
 * report the server already holds at load (as the page would find it after a review); a report sent
 * from the panel is stored as pending and has no outcome, because nothing here has reviewed it.
 */
interface Held {
  id: string
  itemId: string
  state: 'accepted' | 'pending'
  seen: boolean
  answer?: string
}
const held: Held[] = [{ id: 'report-1', itemId: 'bank-item-9', state: 'accepted', seen: false }]
const calls: { method: string; path: string; body: unknown; status: number }[] = []
;(window as unknown as { authoringReportHarness: unknown }).authoringReportHarness = {
  calls: () => calls,
  reports: () => held,
}
const outcomeMessage =
  lang === 'ar'
    ? 'شكرًا. راجعنا العنصر وصحّحنا الإجابة المعلَّمة.'
    : 'Thank you. We checked this item and corrected its marked answer.'

function respond(method: string, path: string, sent: unknown, status: number, out: unknown) {
  calls.push({ method, path, body: sent, status })
  return new Response(JSON.stringify(out), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const method = (init?.method ?? 'GET').toUpperCase()
  const path = url.split('?')[0]!
  if (path !== '/api/course-authoring') return realFetch(input as RequestInfo, init)
  const sent = init?.body ? JSON.parse(String(init.body)) : undefined
  if (method === 'GET')
    return respond(method, path, sent, 200, {
      outcomes: held
        .filter((r) => r.state === 'accepted' && !r.seen)
        .map((r) => ({
          report: { id: r.id, itemId: r.itemId, state: r.state },
          message: outcomeMessage,
        })),
    })
  if (method === 'POST' && sent?.action === 'itemReport.send') {
    // A report with no item to point at is refused, so a panel that sends one gets the failure copy.
    if (typeof sent.itemId !== 'string' || sent.itemId.trim() === '')
      return respond(method, path, sent, 400, { error: 'itemId required' })
    const id = `report-${held.length + 1}`
    held.push({ id, itemId: sent.itemId, state: 'pending', seen: false, answer: sent.answer })
    return respond(method, path, sent, 200, { ok: true, report: { id, state: 'pending' } })
  }
  if (method === 'POST' && sent?.action === 'itemReport.seen') {
    const hit = held.find((r) => r.id === sent.id)
    if (!hit) return respond(method, path, sent, 404, { error: 'no such report' })
    hit.seen = true
    return respond(method, path, sent, 200, { ok: true })
  }
  return respond(method, path, sent, 400, { error: 'unsupported action' })
}

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px] p-3">
    <ReportWrongAnswer {...(as === 'item' ? { itemId: 'bank-item-9' } : {})} />
  </div>,
)
