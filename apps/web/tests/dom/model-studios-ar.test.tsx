/**
 * The four model studios speak the reader's language (#2457).
 *
 * The 205 keys landed English-only, so on an Arabic account these four studios painted keys where
 * their copy should be. `model-studios-arabic.test.ts` proves the Arabic exists and renders its
 * counts; this one proves the components read it - the words they paint are the lane's Arabic and no
 * key reaches the screen.
 */
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CounterfactualStudio } from '../../src/components/CounterfactualStudio'
import { EmbodiedLearningStudio } from '../../src/components/EmbodiedLearningStudio'
import { ModelInquiryStudio } from '../../src/components/ModelInquiryStudio'
import { SystemDynamicsStudio } from '../../src/components/SystemDynamicsStudio'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'

// EmbodiedLearningStudio fetches its library before it paints anything, and the fetch is not what
// this test is about: an empty library still paints the chrome, which is where its words are.
vi.mock('@/lib/transport', () => ({
  apiGet: async () => ({
    scenarios: [
      {
        id: 's1',
        title: 'Scenario one',
        domain: 'physics',
        concept: 'torque',
        whyEmbodied: 'why',
        gesturePlan: [],
        ladder: { concept: 'torque', rungs: [] },
        tracingExercise: 'trace',
        enactmentTask: { verbalVersion: 'v', enactedVersion: 'e', domain: 'physics' },
        reflectionPrompts: [],
        citations: [],
      },
    ],
    phases: [],
  }),
  apiSend: async () => ({}),
}))

beforeEach(() => {
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
})

afterEach(() => {
  window.localStorage.removeItem('language.locale')
})

const STUDIOS: Array<[string, () => React.JSX.Element]> = [
  ['CounterfactualStudio', CounterfactualStudio],
  ['EmbodiedLearningStudio', EmbodiedLearningStudio],
  ['ModelInquiryStudio', ModelInquiryStudio],
  ['SystemDynamicsStudio', SystemDynamicsStudio],
]

/** A studio that fetches gets a client of its own; one that does not ignores it. */
const renderStudio = (Studio: () => React.JSX.Element) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Studio />
    </QueryClientProvider>,
  )

/** The lane's Arabic values, so an assertion can name a word without typing it. */
const arabicValues = Object.entries(s4Ar)
  .filter(([key]) => key.startsWith('s4m.'))
  .map(([, value]) => value)

describe.each(STUDIOS)('%s on an Arabic screen', (_name, Studio) => {
  it('paints its lane’s Arabic and leaves no catalog key on the screen', async () => {
    const { container } = renderStudio(Studio)
    await waitFor(() => {
      const text = container.textContent ?? ''
      const painted = arabicValues.filter((value) => text.includes(value))
      expect(painted.length, 'the studio painted no Arabic from its lane').toBeGreaterThan(3)
    })
    expect(container.textContent ?? '').not.toMatch(/s4m\.[a-z]+\.\d+/)
  })
})
