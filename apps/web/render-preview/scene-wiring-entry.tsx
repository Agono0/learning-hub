import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LocaleBootstrap } from '../src/components/LocaleBootstrap'
import { GlobalTimerProvider } from '../src/lib/use-global-timer'
import { currentPath } from './scene-wiring-navigation'
import FocusPage from '../app/focus/page'
import ScenePage from '../app/scene/page'

/**
 * The Focus Time page and the immersive scene screen, mounted the way the app mounts them: one
 * route at a time, under the app's providers (a query client and the one focus timer), with the
 * router reduced to the hash. `drive-scene-wiring.mjs` drives this document: start a block on
 * /focus, open the scene, change the block there, come back, and read what each screen shows and
 * what was sent to the server.
 */
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
})

function Host() {
  const [path, setPath] = useState(currentPath())
  useEffect(() => {
    const onHash = () => setPath(currentPath())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return path.startsWith('/scene') ? <ScenePage /> : <FocusPage />
}

const el = document.getElementById('root') as HTMLElement
try {
  createRoot(el).render(
    <QueryClientProvider client={client}>
      <GlobalTimerProvider>
        <LocaleBootstrap />
        <Host />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
} catch (error) {
  el.textContent = `MOUNT_THREW: ${String(error)}`
}
