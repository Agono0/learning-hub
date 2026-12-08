/** /diagnostics/capacity mounted as the route's own default export, inside the query provider. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutTree, setHarnessPathname } from './layout-tree'
import CapacityPage from '../app/diagnostics/capacity/page'
import { applyHarnessLocale } from './harness-locale'

applyHarnessLocale()

// The route this entry stands in for, so the shell highlights it (#8002).
setHarnessPathname('/diagnostics/capacity')
createRoot(document.getElementById('root') as HTMLElement).render(
  <LayoutTree>
    <CapacityPage />
  </LayoutTree>,
)
