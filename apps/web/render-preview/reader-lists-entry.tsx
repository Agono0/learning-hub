/**
 * One-question harness: how do a numbered list, a bulleted list and a `steps` block draw on a
 * published page? It settled the /p/[token] list-numbering finding (#2826) in pixels: the numbered
 * list draws 1, 1, 1 because every item is its own `<ul class="list-decimal">`, while the `steps`
 * block on the same page draws 1, 2, 3 from one real `<ol>`. Keep the fixture in that shape.
 *
 *   cd apps/web && node render-preview/build.mjs reader-lists
 *   node /tmp/pw/shoot-reader-lists.mjs
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ReaderBlocks, type ReaderBlock } from '@/components/public/Reader'

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const item = (id: string, text: string): ReaderBlock => ({
  id,
  type: 'numbered_list_item',
  props: {},
  spans: [{ t: text }],
  children: [],
})

const bullet = (id: string, text: string): ReaderBlock => ({
  id,
  type: 'bulleted_list_item',
  props: {},
  spans: [{ t: text }],
  children: [],
})

const blocks: ReaderBlock[] = [
  { id: 'h1', type: 'heading', props: { level: 2 }, spans: [{ t: 'How to submit' }], children: [] },
  item('n1', 'Open the form from the link you were sent.'),
  item('n2', 'Fill in your name and the class code.'),
  item('n3', 'Press send and keep the receipt.'),
  { id: 'h2', type: 'heading', props: { level: 2 }, spans: [{ t: 'What you need' }], children: [] },
  bullet('u1', 'Your student number.'),
  bullet('u2', 'The class code from your teacher.'),
  {
    id: 'h3',
    type: 'heading',
    props: { level: 2 },
    spans: [{ t: 'The same three steps as a steps block' }],
    children: [],
  },
  {
    id: 's1',
    type: 'steps',
    props: { steps: [{ text: 'Open the form' }, { text: 'Fill it in' }, { text: 'Press send' }] },
    spans: [],
    children: [],
  },
]

const t = (key: string) => key

createRoot(document.getElementById('root')!).render(
  <div className="dark:bg-neutral-950">
    <article className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold">Week 3 handout</h1>
      <ReaderBlocks blocks={blocks} address="/p/pg_render_0001" t={t} locale="en" />
    </article>
  </div>,
)
