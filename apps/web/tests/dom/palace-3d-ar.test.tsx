/**
 * The 3D memory palace page speaks the reader's language, failures included.
 *
 * The page printed its header, the view switcher, the palace and room-style pickers, the room-style
 * names themselves, the empty states, the walk pad's six accessible names and the loci list in
 * English. The two load failures fell through to English callouts, so a reader met an Arabic frame
 * around an English sentence exactly when something had gone wrong.
 *
 * Run locally on 2026-12-08 against main's catalogs, with the rest of the Arabic DOM suite; the PR
 * body names the pass count.
 */
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import Palace3dPage from '../../app/palace-3d/page'
import { ar as s4Ar } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers.ar'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

/** The translator isolates a substituted value in an RTL sentence: U+2068 ... U+2069. */
const isolate = (text: string) => '\u2068' + text + '\u2069'

const transport = vi.hoisted(() => ({
  apiGet: vi.fn(async (url: string) => {
    if (url.includes('/api/palace')) {
      return { palaces: [{ palace: { id: 1, name: 'Riverside' }, items: [] }] }
    }
    return {
      ok: true,
      persisted: false,
      palaceName: 'Riverside',
      scene: {
        palaceId: 1,
        environmentArchetype: 'roman_villa',
        cameraStartPos: null,
        spatialLoci: [],
        audioPanningEnabled: true,
      },
    }
  }),
  apiSend: vi.fn(async () => ({})),
}))

vi.mock('@/lib/transport', () => transport)
vi.mock('next/dynamic', () => ({ default: () => () => <div data-testid="palace-studio" /> }))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/query-cache-persist', () => ({ cachedPlaceholder: () => undefined }))
vi.mock('@/lib/useReducedMotion', () => ({ useReducedMotion: () => false }))
// The real module, with only the surface flattened: a mock that lists one export breaks the
// moment a component in this tree reaches for another one (`ease`, the tokens).
vi.mock('@/motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/motion')>()),
  MotionSurface: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
// The switcher is real enough to click: the page keeps the scene behind the classic mode, so a
// test that never chooses it never reaches the palace and room-style pickers.
vi.mock('@/components/ui/chip-picker', () => ({
  ChipPicker: ({
    label,
    items,
    value,
    onChange,
  }: {
    label: string
    items: Array<{ value: string; label: string }>
    value: string
    onChange: (next: string) => void
  }) => (
    <div>
      <span>{label}</span>
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          aria-pressed={item.value === value}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  ),
}))
vi.mock('@/lib/three/palace-walk-scene', () => ({
  createPalaceWalk: () => ({ setCamera: () => {}, setSelected: () => {}, dispose: () => {} }),
}))

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  transport.apiGet.mockClear()
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

it('renders the header, the view switcher and the room styles in Arabic', async () => {
  render(<Palace3dPage />, { wrapper })

  expect(await screen.findByText(s4Ar['s4.palace3d.title'])).toBeTruthy()
  const text = document.body.textContent ?? ''
  expect(text).toContain(s4Ar['s4.palace3d.subtitle'])
  expect(text).toContain(s4Ar['s4.palace3d.viewMode.label'])
  expect(text).toContain(s4Ar['s4.palace3d.viewMode.studio'])
  expect(text).toContain(s4Ar['s4.palace3d.viewMode.classic'])
  expect(text).not.toContain(s4En['s4.palace3d.title'])
})

it('names every room style from the catalog and leaves no dotted key on the page', async () => {
  render(<Palace3dPage />, { wrapper })
  await screen.findByText(s4Ar['s4.palace3d.title'])
  // The room-style list lands with the scene, inside the classic view; the page opens in studio.
  fireEvent.click(
    await screen.findByRole('button', { name: s4Ar['s4.palace3d.viewMode.classic'] }),
  )
  await screen.findByText(s4Ar['s4.palace3d.archetype.roman'])

  const text = document.body.textContent ?? ''
  for (const key of [
    's4.palace3d.archetype.roman',
    's4.palace3d.archetype.gallery',
    's4.palace3d.archetype.cyber',
    's4.palace3d.archetype.library',
    's4.palace3d.archetype.zen',
  ] as const) {
    expect(text).toContain(s4Ar[key])
    expect(text).not.toContain(s4En[key])
  }
  expect(text).not.toContain('s4.palace3d.')
  expect(text).not.toContain('failure.what')
})

it('says the palace-list failure in Arabic, naming the palaces in Arabic', async () => {
  transport.apiGet.mockImplementation(async () => {
    throw new Error('boom')
  })

  render(<Palace3dPage />, { wrapper })

  const failures = await screen.findAllByTestId('localized-load-failure')
  const said = failures.map((node) => node.textContent ?? '').join(' ')
  const expected = s4Ar['s4.el.failure.loadTitle'].replace('{what}', isolate(s4Ar['s4.palace3d.what.palaces'],))
  expect(said).toContain(expected)
  expect(said).not.toContain('failure.what')
})

it('says the scene failure in Arabic when the palace list loaded and the scene did not', async () => {
  transport.apiGet.mockImplementation(async (url: string) => {
    if (url.includes('/api/palace')) {
      return { palaces: [{ palace: { id: 1, name: 'Riverside' }, items: [] }] }
    }
    throw new Error('boom')
  })

  render(<Palace3dPage />, { wrapper })

  // The scene is rendered inside the classic view; the page opens in studio.
  fireEvent.click(
    await screen.findByRole('button', { name: s4Ar['s4.palace3d.viewMode.classic'] }),
  )

  const failures = await screen.findAllByTestId('localized-load-failure')
  const said = failures.map((node) => node.textContent ?? '').join(' ')
  const expected = s4Ar['s4.el.failure.loadTitle'].replace('{what}', isolate(s4Ar['s4.palace3d.what.scene']))
  expect(said).toContain(expected)
  expect(said).not.toContain(s4En['s4.palace3d.what.scene'])
})
