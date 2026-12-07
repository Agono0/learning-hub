/**
 * The skill graph editor in Arabic, with a fixture graph.
 *
 * The screen reads its subjects and its graph from the route, so a frame of it stubs the two
 * GETs it makes. Everything else is the real component: the real copy module, the real lane, the
 * real counts and link rows.
 *
 * The graph is a fixture, not a claim about a real subject: it exists so the count sentences and
 * the link rows have something to count.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SkillGraphEditor } from '@/components/SkillGraphEditor'

// The editor takes its language from the device setting, which is where a signed-in person's
// choice lives. This is the same key the settings store reads.
window.localStorage.setItem('language.locale', JSON.stringify('ar'))

const SUBJECTS = {
  subjects: [
    { id: 's1', name: 'الرياضيات' },
    { id: 's2', name: 'اللغة العربية' },
  ],
}

const GRAPH = {
  subject: { id: 's1', name: 'الرياضيات' },
  nodes: [
    { id: 'n1', title: 'الجمع' },
    { id: 'n2', title: 'الطرح' },
    { id: 'n3', title: 'الضرب' },
    { id: 'n4', title: 'القسمة' },
  ],
  edges: [
    { from: 'n1', to: 'n2', redundant: false },
    { from: 'n1', to: 'n3', redundant: false },
    { from: 'n1', to: 'n4', redundant: false },
    { from: 'n2', to: 'n4', redundant: false },
    { from: 'n3', to: 'n4', redundant: false },
  ],
}

const calls: string[] = []
;(globalThis as unknown as { __calls: string[] }).__calls = calls

const realFetch = globalThis.fetch
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  calls.push(url)
  if (url.includes('/api/skill-graph')) {
    const body = url.includes('subjectId=') ? GRAPH : SUBJECTS
    return new Response(JSON.stringify(body), {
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
  createRoot(document.getElementById('root')!).render(<SkillGraphEditor />)
} catch (e) {
  show('render threw', String(e))
}
