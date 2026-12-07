/**
 * The teaching panel as the course page mounts it, for scripts/browser-render.mjs.
 *
 * The route needs a database, a course and a staff session. This renders the panel inside the app's
 * own providers and stylesheet, answers its GET with a resolved view whose four fields are set by
 * two different layers, and records the POST bodies it sends. What the change is about is the body:
 * the save used to echo back the adaptation's stored presentation half, and nothing ever read it.
 */
import React from 'react'
import { CourseTeachingSystemPanel } from '../../../src/components/CourseTeachingSystemPanel'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const locale = frameLocale()
const requests = frameRequests()
const bodies: unknown[] = []
;(window as unknown as Record<string, unknown>).__teachingBodies = bodies

const base = {
  ok: true,
  course: { systemId: 'spaced-repetition', patch: {} },
  resolved: {
    order: { value: 'blocked', layer: 'course', detail: '' },
    sessionLimit: { value: 25, layer: 'course', detail: '' },
    newItemsPerSession: { value: 8, layer: 'override', detail: '' },
    recognitionAllowed: { value: true, layer: 'course', detail: '' },
  },
  why: ['The course chose blocked practice for this deck.'],
  adaptation: {
    teaching: { sessionLimit: 30 },
    presentation: { theme: 'warm', density: 'compact' },
    label: 'My adaptation',
  },
  systems: [
    {
      id: 'spaced-repetition',
      label: 'Blocked practice',
      blurb: 'One topic at a time, in order.',
      evidence: 'Works when the material is new and the learner needs repetition.',
      caveat: null,
      changes: 'Serves the same deck until it is done.',
    },
    {
      id: 'dual-coding',
      label: 'Interleaved practice',
      blurb: 'Topics alternate.',
      evidence: 'Better for telling similar items apart.',
      caveat: 'Feels harder while it is happening.',
      changes: 'Mixes decks in one session.',
    },
  ],
  profiles: [
    {
      id: 'attention-and-initiation',
      label: 'Shorter blocks',
      blurb: 'Shorter sessions with more breaks.',
      teaching: { sessionLimit: 15 },
      mechanisms: [],
      notYet: [],
    },
  ],
  // Empty on purpose: an invented id has no catalog entry, so its English would be the fixture's.
  rejected: [],
  canManage: true,
}

window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = frameUrl(input)
  requests.push(url)
  const method = (init?.method ?? 'GET').toUpperCase()
  if (url.includes('/api/courses/teaching')) {
    if (method === 'POST') {
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
      bodies.push(body)
      // Answer the way the route does: the resolved view after the write.
      const teaching = { ...base.adaptation.teaching, ...(body.teaching ?? {}) }
      const next = {
        ...base,
        adaptation: { ...base.adaptation, teaching },
        resolved: {
          ...base.resolved,
          sessionLimit: { value: teaching.sessionLimit ?? 25, layer: 'override', detail: '' },
          newItemsPerSession: {
            value: teaching.newItemsPerSession ?? 8,
            layer: 'override',
            detail: '',
          },
        },
      }
      return frameJson(next)
    }
    return frameJson(base)
  }
  return frameJson({ ok: true })
}) as typeof window.fetch

frameMount(<CourseTeachingSystemPanel courseId={1} locale={locale} canEditCourse />)
