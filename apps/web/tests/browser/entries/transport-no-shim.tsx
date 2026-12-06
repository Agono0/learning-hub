/**
 * The app's client transport, imported by an entry that imports no shim.
 *
 * `@/lib/transport` reads `process.env.NEXT_PUBLIC_LEARNING_HUB_TARGET` at module scope to choose
 * the hub worker or plain HTTP. A bundle that defines `process.env.NODE_ENV` and nothing else leaves
 * that reference in the browser, where it throws before anything mounts - which is what this entry
 * is for: it fails the run when the harness stops carrying the bundle contract, instead of leaving
 * the next component that imports the transport to discover it.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { apiGet } from '@/lib/transport'

createRoot(document.getElementById('root')!).render(
  <p id="mounted">{typeof apiGet === 'function' ? 'transport imported' : 'no apiGet'}</p>,
)
