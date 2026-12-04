/** S6-AO harness entry: one editor surface per ?screen=. Locale, direction and theme come from the query. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { registerCatalog } from '@learning-hub/core/i18n'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { BlockEditor } from '../../src/components/pages/blocks/BlockEditor'
import { LivePreviewEditor } from '../../src/components/pages/editor/LivePreviewEditor'
import { editorRenderers } from '../../src/components/pages/editor/renderers'
import { ThreadPanel } from '../../src/components/pages/ThreadPanel'
import { NoteRegionsPanel } from '../../src/components/ink/NoteRegionsPanel'
import { RowCursors } from '../../src/components/collab/RowCursors'
import { cursors, liveDoc } from './fixtures'

const q = new URLSearchParams(window.location.search)
const screen = q.get('screen') ?? 'blocks'

registerCatalog('ar', arabicCatalog)

const regionCopy: Record<string, string> = {
  'l6.note.regions.title': 'Regions on this note',
  'l6.note.regions.error': 'The regions could not be loaded.',
  'l6.note.regions.empty': 'No ink region points at this note yet.',
  'l6.note.regions.open': 'Open on the ink page',
  'l6.note.regions.unlink': 'Unlink this region',
  'l6.note.regions.page': 'Page {page}',
  'l6.note.regions.kind.figure': 'Figure',
  'l6.note.regions.kind.note': 'Note',
}
const regionT = (key: string, params?: Record<string, string | number>) => {
  const raw = regionCopy[key] ?? key
  return params ? raw.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? '')) : raw
}

const column = 'mx-auto w-full max-w-3xl px-4 py-6 sm:px-6'
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function Screen() {
  switch (screen) {
    case 'blocks':
    case 'blocks-ro':
      return (
        <article className={column}>
          <BlockEditor pageId="p1" workspaceId="w1" readOnly={screen === 'blocks-ro'} />
        </article>
      )
    case 'live':
      return (
        <article className={column}>
          <LivePreviewEditor
            id="doc"
            label="Notes"
            value={liveDoc}
            onChange={() => {}}
            renderers={editorRenderers}
          />
        </article>
      )
    case 'thread':
      return (
        <div className={column}>
          <ThreadPanel workspaceId="w1" pageId="p1" viewerId="u1" />
        </div>
      )
    case 'regions':
      return (
        <div className="mx-auto w-full max-w-sm p-4">
          <NoteRegionsPanel noteId={12} t={regionT} />
        </div>
      )
    case 'cursors':
      return (
        <div className={column}>
          <div className="relative rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-700">
            <RowCursors
              cursors={cursors}
              self="u1"
              rowWidthPx={320}
              text="The forgetting curve is steepest in the first hour and flat by the end of the week."
              nowMs={Date.now()}
              t={(key: string) => key}
            />
            <p dir="auto">
              The forgetting curve is steepest in the first hour and flat by the end of the week.
            </p>
          </div>
        </div>
      )
    default:
      return <div className={column}>unknown screen</div>
  }
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <QueryClientProvider client={client}>
    <Screen />
  </QueryClientProvider>,
)
