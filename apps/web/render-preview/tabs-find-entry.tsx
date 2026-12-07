/**
 * Mounts the tabs block alone, so a real browser can be asked to find a word that lives inside an
 * inactive tab (#3836, BLK-270 rule 5).
 *
 * The block is drawn with three tabs and the findable word in the second one. What the shot has to
 * show is the platform behaviour the unit tests cannot: the browser revealing a
 * `hidden="until-found"` panel and the block switching to it, rather than two panels ending up open.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import TabsBlock from '@/components/pages/editor/renderers/TabsBlock'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { en } from '@learning-hub/core/i18n/catalogs/en'
import { registerCatalog, registerWholeEnglish } from '@learning-hub/core/i18n/catalogs/registry'
import type { BlockRenderProps } from '@/components/pages/editor/contract'

// The browser loads the Arabic catalog on demand; the harness has no loader, so register it.
registerCatalog('ar', ar)
registerWholeEnglish(en)

const meta: BlockRenderProps['meta'] = {
  kind: 'tabs',
  tabs: [
    { label: 'Brew', body: 'first body' },
    { label: 'Notes', body: 'needle in the second tab' },
    { label: 'Extra', body: 'third body' },
  ],
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-6">
    <TabsBlock
      source=""
      dir="ltr"
      meta={meta}
      activate={() => {}}
      readOnly
      renderers={null}
    />
  </div>,
)
