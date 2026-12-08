/**
 * Browser harness for blocks nested inside a column and inside a tab (#3842).
 *
 * A column's and a tab's body used to be drawn as a Markdown preview; they now render through the
 * editor's own renderer map. The failure this shot exists to catch is a block that draws at the top
 * level and disappears one level down, which no typecheck can see.
 *
 * The page is written as the Markdown a person's page holds, not as hand-built block props: it goes
 * through `splitSegments` and `SegmentView` exactly as the editor draws it, so the carrier comments
 * below are parsed by core rather than restated here. If the parse or the map changes, this shot
 * changes with it.
 *
 * The task list is the tell: through the renderer map it draws a real checkbox; through the old
 * Markdown preview it would draw a plain bullet.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { splitSegments } from '@learning-hub/core/blocks/index'
import { SegmentView } from '../src/components/pages/editor/SegmentView'
import { editorRenderers } from '../src/components/pages/editor/renderers'
import { applyHarnessLocale } from './harness-locale'

document.body.className = 'bg-white p-4 text-neutral-900 antialiased'
applyHarnessLocale()

const noop = () => {}

const carrier = (type: string, props: Record<string, unknown> = {}) =>
  `<!--lh:block ${JSON.stringify({ type, props })}-->`

/** A column holding a task and a paragraph, beside a second column, then a tab holding a task. */
const PAGE = [
  'A page with a nested block in each container.',
  '',
  carrier('column_list'),
  `  ${carrier('column', { ratio: 0.5 })}`,
  '    - [ ] a task inside a column',
  '',
  '    A paragraph after the task.',
  `  ${carrier('column', { ratio: 0.5 })}`,
  '    A second column, with no blocks in it.',
  '',
  carrier('tabs'),
  `  ${carrier('tab', { label: 'One' })}`,
  '    - [ ] a task inside a tab',
  `  ${carrier('tab', { label: 'Two' })}`,
  '    Nothing here.',
].join('\n')

const segments = splitSegments(PAGE)

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-3xl space-y-4">
    {segments.map((segment) => (
      <SegmentView
        key={segment.index}
        segment={segment}
        dir="ltr"
        renderers={editorRenderers}
        readOnly
        placeholder=""
        taskLabel="Task"
        activate={noop}
        setText={noop}
      />
    ))}
  </div>,
)
