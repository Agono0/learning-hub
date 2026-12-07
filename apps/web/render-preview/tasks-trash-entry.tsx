/**
 * Harness for the trash view at 360: two entries, one with a title long enough to be clipped and a
 * recent deletion stamp, one deleted years ago. The stamps are full ISO strings, the way the store
 * writes them, so a row that prints the raw value shows it.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TrashView } from '../src/components/tasks/TrashView'
import { ensureCatalog } from '@learning-hub/core/i18n/index'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'ar'
window.localStorage.setItem('language.locale', JSON.stringify(lang))
const today = new Date().toISOString().slice(0, 10)
import { createTrashEntry } from '@learning-hub/core/tasks/trash'

// Built through the store's own factory, so the entry carries every field the schema requires
// (the snapshot included) instead of a hand-written object the list would silently drop.
window.localStorage.setItem(
  'lh:task-trash',
  JSON.stringify([
    createTrashEntry(
      {
        taskId: 1,
        snapshot: { id: 1, title: 'Finish the reading notes on chapter seven and send them to the study group' },
        title: 'Finish the reading notes on chapter seven and send them to the study group',
        deletedVia: 'task-row',
      },
      '2026-12-05T09:12:00.000Z',
    ),
    createTrashEntry(
      {
        taskId: 2,
        snapshot: { id: 2, title: 'Email the tutor about the deadline' },
        title: 'Email the tutor about the deadline',
        deletedVia: 'bulk',
      },
      '2020-01-01T08:00:00.000Z',
    ),
  ]),
)

if (lang === 'ar') void ensureCatalog('ar')

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function Fixture() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <TrashView today={today} onRestored={() => {}} />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <Fixture />
  </QueryClientProvider>,
)
