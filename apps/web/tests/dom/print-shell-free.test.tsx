// @vitest-environment happy-dom
/**
 * `/print` draws without the app shell (DEF-2, PRK-001 rule 1).
 *
 * The shell hid its chrome with `print:hidden`, which is true of paper and false of the page: the
 * navigation landmark stayed in the DOM and the sidebar and the phone bar sat on screen beside the
 * sheet. The shell now asks `isShellFreeRoute` from core, and this mounts the real `AppShell` at the
 * print addresses and reads the answer off the DOM: no navigation landmark, no skip target, no
 * reminder runner started, and the sheet itself rendered.
 *
 * What this does not prove, and where that is proved instead: that a normal route still gets its
 * frame. Mounting the framed shell needs the browser's own back stack and layout, which this DOM has
 * neither of, so the other half is asserted end to end against the running app in
 * `tests/ui/print-shots.spec.ts` (`/decks` carries a navigation landmark, `/print` does not), and the
 * rule's two answers are unit-tested in `packages/core/tests/print-route-shell.test.ts`.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

/** The route the shell is being asked to draw, changed between cases. */
const route = { current: '/print' }
/** Counts the background reminder runner, which a paper page must not start. */
const schedulerStarts = vi.fn()

vi.mock('next/navigation', () => ({
  usePathname: () => route.current,
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('@/platform/reminders', () => ({
  initReminderScheduler: () => {
    schedulerStarts()
    return () => {}
  },
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: undefined, isLoading: false, error: null }),
  useQueryClient: () => ({ invalidateQueries: () => {}, setQueryData: () => {} }),
  useMutation: () => ({ mutate: () => {}, mutateAsync: async () => ({}), isPending: false }),
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('@/lib/transport', () => ({
  apiGet: () => Promise.resolve({}),
  apiSend: () => Promise.resolve({}),
  apiUpload: () => Promise.resolve({}),
  hubStoragePersistent: () => true,
  onHubStoragePersistence: () => () => {},
  isTauri: false,
}))

vi.mock('@/lib/use-global-timer', () => ({
  GlobalTimerProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useGlobalTimer: () => ({ state: { phase: 'idle' } }),
}))

async function mountAt(pathname: string) {
  route.current = pathname
  const { AppShell } = await import('@/components/AppShell')
  render(
    <AppShell>
      <article data-testid="sheet">the sheet</article>
    </AppShell>,
  )
  // The shell reads its route and mounts its client-only parts after the first paint.
  await waitFor(() => expect(screen.getByTestId('sheet')).toBeTruthy())
}

afterEach(() => {
  cleanup()
  schedulerStarts.mockClear()
})

describe('the app shell on a printed document', () => {
  it('draws the sheet with no navigation, no skip target and no reminder runner', async () => {
    await mountAt('/print')

    expect(screen.queryAllByRole('navigation')).toHaveLength(0)
    expect(screen.queryByRole('banner')).toBeNull()
    // The skip link points at the shell's own main; a page with no frame has neither.
    expect(document.querySelector('#main-content')).toBeNull()
    expect(document.querySelector('a[href="#main-content"]')).toBeNull()
    expect(schedulerStarts).not.toHaveBeenCalled()
  })

  it('keeps a sub-page of the document shell-free instead of framing it one level down', async () => {
    await mountAt('/print/deck/7')

    expect(screen.queryAllByRole('navigation')).toHaveLength(0)
    expect(screen.getByTestId('sheet')).toBeTruthy()
  })
})
