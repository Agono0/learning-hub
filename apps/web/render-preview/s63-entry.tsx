/** S4-S63 host: ?s=tonight|errors, ar by default (the shoot script sets dir and lang before load). */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { buildTonightPlan } from '@learning-hub/core/tmr/sleep-architecture'
import { TonightConsolidationPanel } from '@/components/TonightConsolidationPanel'
import { Bidi, Callout, LtrBlock } from '@/ui'

const q = new URLSearchParams(window.location.search)
const s = q.get('s') ?? 'tonight'

const cards = [1, 2, 3, 4, 5].map((i) => ({
  cardId: i,
  stability: i,
  difficulty: 5,
  baseFrequency: 440,
  harmonicType: 'major_triad' as const,
  title: `card ${i}`,
}))

if (s === 'tonight') {
  const realFetch = window.fetch.bind(window)
  window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes('/api/cognitive/tmr')) {
      const plan = buildTonightPlan(
        {
          bedtime: '23:00',
          wakeTime: '07:00',
          sleepDebtHours: 0,
          personalNeedHours: 8,
          sleepDebtHours: 0,
          maxAcousticDba: 35,
        },
        cards,
      )
      return new Response(JSON.stringify({ ok: true, plan, candidateCount: 5 }), {
        headers: { 'content-type': 'application/json' },
      })
    }
    return realFetch(input, init)
  }) as typeof fetch
}

function Errors() {
  return (
    <div className="space-y-4 p-4">
      <Callout tone="danger" title="تعذر تحميل الدورات">
        <Bidi>Network request failed: upstream timed out after 30 s.</Bidi>
      </Callout>
      <Callout tone="warning" title="تفاصيل الخطأ">
        <Bidi>Cannot read properties of undefined (reading 'title').</Bidi>
      </Callout>
      <Callout tone="neutral" title="ملاحظة المحرك">
        <LtrBlock as="p">Engine note: always English. Keep device volume low.</LtrBlock>
      </Callout>
      <p className="text-sm">
        اكتمل <bdi dir="auto">Introduction to Algorithms (2nd ed.)</bdi> بنجاح.
      </p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <div className="mx-auto max-w-3xl p-3">
      {s === 'tonight' ? <TonightConsolidationPanel /> : <Errors />}
    </div>
  </QueryClientProvider>,
)
