import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import { currentPath } from './scene-wiring-navigation'
import FocusPage from '../app/focus/page'
import ScenePage from '../app/scene/page'

/**
 * The Focus Time page and the immersive scene screen, mounted the way the app mounts them: one
 * route at a time, inside the app's own tree (its providers, its shell, its glass layer), with the
 * router reduced to the hash. `drive-scene-wiring.mjs` drives this document: start a block on
 * /focus, open the scene, change the block there, come back, and read what each screen shows and
 * what was sent to the server.
 */
function Host() {
  const [path, setPath] = useState(currentPath())
  useEffect(() => {
    const onHash = () => {
      setPath(currentPath())
      // The shell's highlight follows the hash, since this entry's router is the hash (#8002).
      setHarnessPathname(currentPath())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return path.startsWith('/scene') ? <ScenePage /> : <FocusPage />
}

const el = document.getElementById('root') as HTMLElement
// The route the hash names, so the shell highlights Focus or Scene (#8002). The tree brings its own
// LocaleBootstrap and GlobalTimerProvider, which this entry used to mount by hand.
setHarnessPathname(window.location.hash.replace(/^#/, '') || '/focus')
try {
  createRoot(el).render(
    <LayoutTree>
      <Host />
    </LayoutTree>,
  )
} catch (error) {
  el.textContent = `MOUNT_THREW: ${String(error)}`
}
