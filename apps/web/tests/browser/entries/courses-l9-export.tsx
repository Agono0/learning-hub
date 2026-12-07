/**
 * The learner export panel (the `l9.exp` group), mounted the way the course page mounts it.
 *
 * The panel fetches its own info on mount, so this entry answers that one request with a fixture and
 * answers anything else the providers ask with a bare ok. The frame exists for one question: at 360
 * the run button's Egyptian label is longer than the English it replaced, and a longer label in a
 * narrow control either fits on one line or wraps. That is a measurement, not an impression.
 */
import React from 'react'
import { LearnerExportPanel } from '../../../src/components/LearnerExportPanel'
import type { ExportInfo } from '../../../src/components/LearnerExportPanel'
import { frameJson, frameLocale, frameMount, frameRequests, frameUrl } from './frame-mount'

const requests = frameRequests()

const info: ExportInfo = {
  format: 'Markdown',
  copyNote: 'A copy for you. Your account keeps every record.',
  excludes: [
    { what: 'Other learners', why: 'The file is yours alone.' },
    { what: 'Grades not released', why: 'Nothing unreleased leaves the course.' },
  ],
}

window.fetch = (async (input: RequestInfo | URL) => {
  const url = frameUrl(input)
  requests.push(url)
  if (url.includes('/api/curriculum/learner-export')) return frameJson(info)
  return frameJson({ ok: true })
}) as typeof window.fetch

frameLocale()

frameMount(
  <div className="mx-auto w-full max-w-3xl px-4 py-6">
    <LearnerExportPanel />
  </div>,
)
