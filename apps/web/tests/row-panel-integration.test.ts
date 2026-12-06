import React from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { RowPanel } from '../src/components/databases/RowPanel'
import { RowTemplatePicker } from '../src/components/databases/RowTemplatePicker'
import type { DatabaseState } from '@learning-hub/core/databases/index'
const row = {
  id: 'row-1',
  pageId: 'page-1',
  title: 'Reading note',
  values: {},
  position: 'a',
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
}
const database = {
  id: 'db',
  title: 'Reading',
  properties: [
    { id: 'title', name: 'Title', type: 'title', config: {}, position: 'a', deletedAt: null },
  ],
  rows: [row],
  views: [],
} as unknown as DatabaseState
it('renders the mounted row panel and the template choice at phone and desktop widths', () => {
  for (const width of [360, 1100]) {
    const html = renderToString(
      React.createElement(RowPanel, {
        database,
        row,
        viewportWidth: width,
        order: [row.id],
        onNavigate: () => {},
        onClose: () => {},
        onOpenAsPage: () => {},
        locale: 'en',
      }),
    )
    expect(html).toContain('Reading note')
    expect(html).toContain('role="dialog"')
    expect(html).toContain('Open as page')
    writeFileSync(`/tmp/row-panel-${width}.html`, html)
  }
  const picker = renderToString(
    React.createElement(RowTemplatePicker, {
      templates: [
        {
          id: 't',
          databaseId: 'db',
          name: 'Study note',
          values: {},
          body: [],
          isDefault: false,
          position: 'a',
        },
      ],
      onPick: () => {},
      onBlank: () => {},
    }),
  )
  expect(picker).toContain('Study note')
})
