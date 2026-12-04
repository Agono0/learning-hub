/**
 * The table block inside a page drawn right to left, for scripts/browser-render.mjs.
 *
 * `t` returns the key it is given, so the toolbar reads `editor.block.table.deleteCol` in a
 * screenshot. That is the harness having no translator, not a missing catalog entry - do not file
 * a bug about untranslated buttons.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { TableBlock } from '../../../src/components/pages/blocks/TableBlock'

const t = (key: string) => key

createRoot(document.getElementById('root')!).render(
  <div dir="rtl" id="rtl-table" style={{ padding: 16, fontFamily: 'system-ui' }}>
    <TableBlock
      props={{
        headerRow: false,
        headerCol: false,
        cells: [
          ['مرحبا', 'عالم'],
          ['ثاني', 'سطر'],
        ],
      }}
      t={t}
      onChange={() => {}}
    />
  </div>,
)
