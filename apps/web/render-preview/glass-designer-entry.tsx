/**
 * Harness for the designer's 24 converted surfaces: `LayoutDesigner` and the eight panels it
 * switches between (catalog, settings, a11y, validation, preview, history, print, safe mode).
 *
 * Mounted with `layoutId={null}` so the editor runs its own "no layout yet" path against the
 * transport alias. The tabs are switched after mount, because the point of this page is the
 * panels, and only the selected one is in the DOM.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GlassField } from '@/components/ambient/glass-field'
import { LayoutDesigner } from '@/components/designer/layout/LayoutDesigner'

const params = new URLSearchParams(window.location.search)
window.localStorage.setItem('language.locale', JSON.stringify(params.get('lang') ?? 'en'))
const tab = params.get('tab')

function App() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  React.useEffect(() => {
    if (!tab) return
    const id = setTimeout(() => {
      const button = Array.from(document.querySelectorAll('nav button')).find((b) =>
        (b.textContent ?? '').toLowerCase().includes(tab),
      )
      ;(button as HTMLButtonElement | undefined)?.click()
    }, 600)
    return () => clearTimeout(id)
  }, [])
  return (
    <QueryClientProvider client={qc}>
      <GlassField />
      <div className="mx-auto w-full max-w-md p-4">
        <LayoutDesigner layoutId={null} />
      </div>
    </QueryClientProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
