/**
 * The three telemetry components #2634 moves into a lane, mounted on their own: the calibration
 * card (?view=card) and the radar (?view=radar), in English or Arabic (?lang=ar).
 *
 * Why this exists: on /review they sit below the session, so the card state of the page harness
 * never reaches them, and the longest Arabic strings in the lane live in the calibration card. The
 * meter has its own view in the s60 entry; these two had none.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ToastProvider } from '@/ui/Toast'
import { MetacognitionRadar } from '@/ui/MetacognitionRadar'
import { MetacognitiveCalibrationCard } from '@/ui/MetacognitiveCalibrationCard'
import { ensureCatalog } from '@learning-hub/core/i18n/catalogs/registry'

const params = new URLSearchParams(location.search)
const ar = params.get('lang') === 'ar'
const view = params.get('view') ?? 'card'
document.documentElement.lang = ar ? 'ar' : 'en'
document.documentElement.dir = ar ? 'rtl' : 'ltr'

void (ar ? ensureCatalog('ar') : Promise.resolve(true)).then(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ToastProvider>
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-6">
          {view === 'radar' ? (
            <MetacognitionRadar
              brierScore={0.18}
              bias={0.12}
              status="overconfident"
              difficultyAdjustment="maintain_standard_spacing"
              guidance="review"
              sampleSize={42}
            />
          ) : (
            <MetacognitiveCalibrationCard deckName="Neuroscience 201" />
          )}
        </div>
      </ToastProvider>
    </QueryClientProvider>,
  )
})
