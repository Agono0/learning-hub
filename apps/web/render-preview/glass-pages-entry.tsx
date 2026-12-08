/**
 * Harness for the four surfaces of PR 1's pages-designer slice: `ArchivedPageList`, `ChecklistBlock`,
 * `PageFindBox` and `DeletePageUndo`. `pages.html` mounts whole routes and none of them is the page
 * designer, so this slice had no frame at all.
 *
 * The props are the smallest that draw each card: one archived page, one checklist item, one text
 * block to search, and the undo toast. No transport is involved - all four take their data as props.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ensureAllLanes } from '@learning-hub/core/i18n/catalogs/registry'
import { GlassField } from '@/components/ambient/glass-field'
import { ArchivedPageList } from '@/components/pages/designer/ArchivedPageList'
import { ChecklistBlock } from '@/components/pages/designer/ChecklistBlock'
import { PageFindBox } from '@/components/pages/designer/PageFindBox'
import { DeletePageUndo } from '@/components/pages/designer/DeletePageUndo'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') ?? 'en'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const archived = [
  { id: 'pg-1', title: 'Week 3 handout', locked: false, archivedAt: Date.now() - 86_400_000 },
  { id: 'pg-2', title: 'Reading notes', locked: true, archivedAt: Date.now() - 3 * 86_400_000 },
] as never[]

const checklist = [
  { id: 'c1', text: 'Print the handout', done: true },
  { id: 'c2', text: 'Book the room', done: false },
] as never[]

const blocks = [
  { id: 'b1', type: 'paragraph', props: {}, spans: [{ t: 'The east meadow was surveyed on Monday.' }], children: [] },
] as never[]

function App() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <ArchivedPageList pages={archived} onOpen={() => undefined} onRestore={async () => undefined} />
      <ChecklistBlock
        items={checklist}
        max={20}
        onToggle={() => undefined}
        onText={() => undefined}
        onEnter={() => undefined}
        onMove={() => undefined}
        onAdd={() => undefined}
      />
      <PageFindBox blocks={blocks} />
      <DeletePageUndo onUndo={() => undefined} />
    </div>
  )
}

void ensureAllLanes().then(() => {
  createRoot(document.getElementById('root')!).render(
    <>
      <GlassField />
      <App />
    </>,
  )
})
