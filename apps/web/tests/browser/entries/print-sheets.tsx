/**
 * The printout's sheets (PrintSheets) for scripts/browser-render.mjs, with a plain paragraph body
 * in place of the read-only editor (the editor pulls node-only modules the bundle cannot take). Exposes
 * `window.renderPrint(pages, locale)` so a spec can render several states and print each one to PDF.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { PrintSheets, type Loaded } from '../../../src/components/pages/PrintSheets'

const root = createRoot(document.getElementById('root')!)
;(window as unknown as { renderPrint: (p: Loaded[], l: string) => void }).renderPrint = (
  pages,
  locale,
) =>
  root.render(
    <PrintSheets
      pages={pages}
      locale={locale}
      renderBody={(p) => (
        <div>
          {p.markdown.split('\n\n').map((t, i) => (
            <p key={i} style={{ margin: '0 0 10px' }}>
              {t}
            </p>
          ))}
        </div>
      )}
    />,
  )

// The harness waits for something visible inside #root before the first step.
root.render(<p>ready</p>)
