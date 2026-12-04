/**
 * The two pieces this slice adds to the reading surface, mounted for the render harness: the empty
 * states (WLC-006, now on /reading and the notes list) and the highlight legend (AMB-4, whose
 * landmark name and hint were English literals inside the component).
 *
 * `?lang=ar` is read from the shell's own `lang`, which registers the Arabic catalog before the
 * first render the way `support-entry.tsx` does.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arabicCatalog } from '@learning-hub/core/i18n/catalogs/ar'
import { HighlightPalette } from '@/components/reading/HighlightPalette'
import { ReadingEmptyState } from '@/components/reading/ReadingEmptyState'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import { useHighlightPalette } from '@/lib/highlight-palette'
// The reading surface's own lane registration, the module /reading/highlights imports: without it
// the legend's words are keys in a harness that has no Next runtime.
import '../app/reading/reading-lane-catalogs'

const lang = document.documentElement.lang === 'ar' ? 'ar' : 'en'
if (lang === 'ar') registerCatalog('ar', arabicCatalog)

function Parts() {
  const { t } = useReadingTranslator()
  const { colors, setMeaning } = useHighlightPalette()
  const names = {
    yellow: t('s5rv5y.palette.slotYellow'),
    green: t('s5rv5y.palette.slotGreen'),
    blue: t('s5rv5y.palette.slotBlue'),
    pink: t('s5rv5y.palette.slotPink'),
  }
  return (
    <main className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <ReadingEmptyState kind="library" />
      <ReadingEmptyState kind="notes" />
      <HighlightPalette
        colors={colors}
        names={names}
        onMeaning={setMeaning}
      />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Parts />)
