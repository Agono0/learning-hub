/**
 * The danger variant as an unfilled control, next to the primary it must not
 * compete with. Both are the real `Button`; the primary is filled, the danger
 * is a red label and border on the surface.
 *
 * Also the measurement page: contrast-outline.mjs walks every palette in both
 * modes and reads the computed colours off these two elements.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'

import { Button } from '@/ui/Button'

function App() {
  return (
    <main className="min-h-screen p-4">
      <h1 className="text-lg font-semibold">Danger, unfilled</h1>
      <p className="mt-1 mb-4 text-xs text-secondary">
        data-theme {document.documentElement.getAttribute('data-theme') ?? '(none)'} ·
        dark {String(document.documentElement.classList.contains('dark'))}
      </p>

      <section className="panel mb-4 space-y-3">
        <h2 className="text-sm font-semibold">Course</h2>
        <p className="text-xs text-secondary">Course file (JSON, YAML or Markdown)</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" data-testid="primary">Load example course</Button>
          <Button variant="danger" data-testid="danger">Clear</Button>
        </div>
      </section>

      <section className="panel space-y-2">
        <h2 className="text-sm font-semibold">One destructive action, one shape</h2>
        <p className="text-xs text-secondary">
          The only filled button on the screen is the safe one.
        </p>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
