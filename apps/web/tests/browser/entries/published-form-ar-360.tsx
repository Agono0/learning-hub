/**
 * The published form page in Arabic, with a fixture form definition.
 *
 * The page's content comes from the server, so a frame of it has to stub the one GET it makes.
 * Everything else is the real component: the real copy module, the real language resolution.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { PublishedForm } from '@/components/forms/PublishedForm'

const FORM = {
  state: 'published' as const,
  title: 'استبيان الرضا',
  description: 'ثلاثة أسئلة قصيرة عن زيارتك الأخيرة.',
  language: 'ar',
  sensitiveDataWarning: true,
  timeLimitMinutes: 5,
  fields: [
    { key: 'name', label: 'اسمك', type: 'shortText', required: true, rules: {} },
    { key: 'note', label: 'ملاحظة', type: 'longText', required: true, rules: {} },
  ],
  uploads: { maxFiles: 3, maxFileBytes: 5 * 1024 * 1024, acceptedMimes: ['image/png', 'application/pdf'] },
  welcome: null,
}

const realFetch = globalThis.fetch
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (url.includes('/api/f/')) {
    return new Response(JSON.stringify(FORM), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  }
  return realFetch(input as RequestInfo, init)
}) as typeof globalThis.fetch

const show = (label: string, detail: string) => {
  const root = document.getElementById('root')
  if (root) root.innerHTML = `<pre data-mount-error>${label}: ${detail}</pre>`
}
globalThis.addEventListener('error', (e) => show('window error', String(e.message)))
globalThis.addEventListener('unhandledrejection', (e) => show('unhandled rejection', String(e.reason)))

try {
  createRoot(document.getElementById('root')!).render(<PublishedForm linkId="fixture-form" />)
} catch (e) {
  show('render threw', String(e))
}
