/**
 * /reading/book/:id as a real component tree, for the entrance proof in
 * `apps/web/tests/browser/motion-entrances/reading-book.mjs`.
 *
 * The route file is a server component (it exists for `generateStaticParams`), so the entry mounts
 * it directly with the segment the URL would carry. One short chapter, no fixed pages, no saved
 * position: the reader opens at the first page the way a fresh import does.
 */
import './browser-env'
import React from 'react'
import { DEFAULT_READER_SETTINGS } from '@learning-hub/core/reading/reader-settings'
import { Providers } from '../../../src/components/Providers'
import Page from '../../../app/reading/book/[id]/page'
import { installEntranceProof } from './motion-proof'
import { standInForRoute, stubFetch } from './motion-fixtures'

standInForRoute({ params: JSON.stringify({ id: '1' }) })

const chapterText = [
  '# Attention as selection',
  '',
  'Attention is not a spotlight that lights a dark room. It is a filter that decides which of the signals already arriving reaches the processes that can act on them.',
  '',
  '## What the filter costs',
  '',
  'Every selection is a refusal. The cost of attending to one thing is the thing that went unseen, and the experiments that measure it measure the refusal, not the choice.',
].join('\n')

const book = {
  sourceId: 1,
  book: {
    title: 'The Psychology of Attention',
    author: 'A. Reader',
    chapters: [
      {
        ordinal: 0,
        id: 'ch-1',
        title: 'Attention as selection',
        markdown: chapterText,
        words: 62,
        depth: 0,
        sections: [],
      },
    ],
    toc: [
      { ordinal: 0, title: 'Attention as selection', depth: 0, offset: 0, sectionId: 'ch-1' },
    ],
    words: 62,
    skipped: 0,
    direction: 'ltr',
    detectedDirection: 'ltr',
    directionPreference: 'auto',
  },
  position: null,
  settings: { ...DEFAULT_READER_SETTINGS },
  layout: 'reflow',
  pages: [],
}

stubFetch((url, method) => {
  if (method !== 'GET') return undefined
  if (url.pathname === '/api/reading/1/book') return book
  if (url.pathname === '/api/highlights') return { highlights: [] }
  if (url.pathname === '/api/reader/highlights') return { highlights: [] }
  return undefined
})

installEntranceProof({
  surface: 'reading.book',
  page: (
    <Providers>
      <Page />
    </Providers>
  ),
})
