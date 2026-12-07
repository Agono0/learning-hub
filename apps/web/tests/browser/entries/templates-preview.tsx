/**
 * The template studio for scripts/browser-render.mjs (#2584).
 *
 * The question this entry exists to answer is visual: does a draft opened through its row's preview
 * action arrive with the editor's outlines hidden and the preview toggle pressed? A DOM test can see
 * the `data-preview` attribute; only a real browser shows whether the page reads as a preview.
 *
 * The transport is stubbed at the fetch seam so the studio works from the device store, which is the
 * path a reader is on when the routes are unreachable.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { TemplateStudio } from '../../../src/components/template-studio/TemplateStudio'

globalThis.fetch = (async () =>
  new Response(JSON.stringify({ message: 'offline' }), {
    status: 503,
    headers: { 'content-type': 'application/json' },
  })) as typeof fetch

createRoot(document.getElementById('root')!).render(<TemplateStudio />)
