/**
 * Browser harness for blocks nested inside a column and inside a tab (#3842).
 *
 * A column's and a tab's body used to be drawn as a Markdown preview; they now render through the
 * editor's own renderer map. The failure this shot exists to catch is a block that draws at the top
 * level and disappears one level down, which no typecheck can see.
 *
 * The task list is the tell: through `SegmentView` it draws a real checkbox, through the preview a
 * plain bullet.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ColumnsBlock } from '../src/components/pages/editor/renderers/ColumnsBlock'
import { TabsBlock } from '../src/components/pages/editor/renderers/TabsBlock'
import { editorRenderers } from '../src/components/pages/editor/renderers'

document.body.className = 'bg-white p-4 text-neutral-900 antialiased'
document.documentElement.lang = 'en'
document.documentElement.dir = 'ltr'

const noop = () => {}

const columns = {
  kind: 'columns' as const,
  columns: [
    { ratio: 0.5, body: '- [ ] a task inside a column\n\nA plain paragraph after it.' },
    { ratio: 0.5, body: 'A second column with no blocks.' },
  ],
}

const tabs = {
  kind: 'tabs' as const,
  tabs: [
    { label: 'One', body: '- [ ] a task inside a tab' },
    { label: 'Two', body: 'nothing here' },
  ],
}

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-3xl space-y-6">
    <ColumnsBlock source="" dir="ltr" meta={columns} activate={noop} readOnly renderers={editorRenderers} />
    <TabsBlock source="" dir="ltr" meta={tabs} activate={noop} readOnly renderers={editorRenderers} />
  </div>,
)
