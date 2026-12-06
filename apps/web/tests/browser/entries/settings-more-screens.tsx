/**
 * The `/settings` "more screens" group for scripts/browser-render.mjs.
 *
 * The group is a card per settings route that has no sidebar row. Mounting it on its own proves what
 * a guard cannot: that the cards lay out, that every card is a link to the route it names, and that
 * the labels are the catalog's words rather than a raw key or a missing string. The page around it
 * (the inline settings forms) is not part of this render.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SubScreensSection } from '../../../app/settings/sections/SubScreensSection'

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-3xl p-6">
    <SubScreensSection />
  </div>,
)
