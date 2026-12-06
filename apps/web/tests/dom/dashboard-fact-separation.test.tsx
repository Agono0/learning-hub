/** Element boundaries do not prove bidi layout; Chromium screenshots cover the pixels. */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BUILT_IN_WIDGETS } from '@/components/dashboard/widgets'
import type { DashboardData } from '@/server/handlers/dashboard/route'

afterEach(cleanup)
const Loops = BUILT_IN_WIDGETS.find((w) => w.id === 'open-loops')!.component
const Quote = BUILT_IN_WIDGETS.find((w) => w.id === 'quote')!.component
const data = {
  openLoops: [
    { kind: 'lesson', href: '/courses/demo', title: 'Read chapter.', context: 'Science course' },
  ],
  quote: { text: 'Keep learning.', author: 'Reader', context: 'Notebook' },
} as unknown as DashboardData

for (const dir of ['ltr', 'rtl'] as const) {
  describe(`dashboard fact separation under ${dir}`, () => {
    it('isolates loop title and detail without a separator text node', () => {
      const { container } = render(
        <div dir={dir}>
          <Loops data={data} />
        </div>,
      )
      const row = container.querySelector('li')!
      const facts = [...row.querySelectorAll('bdi')]
      expect(facts.map((node) => node.textContent)).toEqual(['Read chapter.', 'Science course'])
      expect(row.textContent).not.toContain('·')
      expect(facts[1].parentElement?.classList.contains('ms-1.5')).toBe(true)
      expect(facts[0].contains(facts[1])).toBe(false)
    })
    it('isolates the quote context from the author without a separator', () => {
      const { container } = render(
        <QueryClientProvider client={new QueryClient()}>
          <div dir={dir}>
            <Quote data={data} />
          </div>
        </QueryClientProvider>,
      )
      const footer = container.querySelector('footer')!
      const facts = [...footer.querySelectorAll('bdi')]
      expect(facts.map((node) => node.textContent)).toEqual(['Reader', 'Notebook'])
      expect(footer.textContent).not.toContain('·')
      expect(facts[1].parentElement?.classList.contains('ms-1.5')).toBe(true)
    })
  })
}
