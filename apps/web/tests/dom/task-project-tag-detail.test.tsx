/**
 * Task project and tag detail pages (spec folder 53): destructive confirm, localized chrome,
 * saved/duplicated feedback. jsdom, not a browser.
 *
 * Before this change both Delete buttons fired the DELETE on one click with no confirm, and the
 * project empty state was an English literal in every locale.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as studiosEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import { ar as studiosAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios.ar'
import { en as leftEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { ar as leftAr } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers.ar'

const h = vi.hoisted(() => ({
  get: vi.fn(),
  send: vi.fn(),
  push: vi.fn(),
  locale: 'en' as 'en' | 'ar',
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: h.get, apiSend: h.send }
})
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: h.push }),
  useSearchParams: () => new URLSearchParams('id=7'),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () =>
    createTranslator(h.locale, {
      ar: { ...studiosAr, ...leftAr },
      en: { ...studiosEn, ...leftEn },
    }),
}))

import ProjectDetailPage from '../../app/tasks/projects/detail/page'
import TagDetailPage from '../../app/tasks/tags/detail/page'

const task = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  title: `task ${id}`,
  projectId: 7,
  tagIds: [7],
  isDone: false,
  wonthado: false,
  due: null,
  timeSpentOnDay: {},
  ...extra,
})

/**
 * A catalog value as the page will render it.
 *
 * These tests used to spell the copy out, which made every copy change a test failure and taught
 * nothing: the tag dialog's title became the name-interpolated 'حذف الوسم "{name}"؟' and the confirm
 * label 'Delete tag', and the assertions still expected the older sentences. Reading the value from
 * the same catalog the page reads means the test fails when the page renders the wrong key, not when
 * a translator improves a sentence.
 */
function catalog(lane: Record<string, string>, key: string, values: Record<string, string> = {}) {
  const value = lane[key]
  if (value === undefined) throw new Error(`${key} is not in the lane catalog`)
  return Object.entries(values).reduce((text, [name, replacement]) => text.split(`{${name}}`).join(replacement), value)
}

/** Text with the bidi isolates React inserts around a Latin name inside Arabic prose removed. */
function plain(text: string | null) {
  return (text ?? '').replace(/[\u2066-\u2069]/g, '')
}

function mount(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>)
}

function route(tasks: unknown[]) {
  h.get.mockImplementation(async (url: string) => {
    if (url.startsWith('/api/tasks-projects/7'))
      return {
        project: {
          id: 7,
          title: 'Thesis',
          notes: null,
          backlogFlag: false,
          color: 'teal',
          archivedAt: null,
        },
      }
    if (url.startsWith('/api/tasks-tags')) return { tags: [{ id: 7, name: 'deep', color: 'rose' }] }
    return { tasks }
  })
  h.send.mockResolvedValue({})
}

const deleteCalls = () => h.send.mock.calls.filter((c) => c[1] === 'DELETE')

beforeEach(() => {
  h.get.mockReset()
  h.send.mockReset()
  h.push.mockReset()
  h.locale = 'en'
})
afterEach(cleanup)

describe('project detail', () => {
  it('asks before deleting, names the task count and the inbox, and only then deletes', async () => {
    route([task(1), task(2)])
    mount(<ProjectDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: /Delete project/ }))
    expect(deleteCalls()).toHaveLength(0)
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('Its 2 tasks move to the inbox')
    expect(dialog.textContent).toContain('cannot be undone')
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deleteCalls()).toHaveLength(1))
    expect(deleteCalls()[0]![0]).toBe('/api/tasks-projects/7')
    await waitFor(() => expect(h.push).toHaveBeenCalledWith('/tasks/projects'))
  })

  it('cancel closes the dialog and sends nothing', async () => {
    route([task(1)])
    mount(<ProjectDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: /Delete project/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(deleteCalls()).toHaveLength(0)
    expect(h.push).not.toHaveBeenCalled()
  })

  it('says so after a save and after a duplicate', async () => {
    route([])
    mount(<ProjectDetailPage />)
    const input = await screen.findByRole('textbox', { name: /Name|Title/i })
    fireEvent.change(input, { target: { value: 'renamed' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
    expect((await screen.findByRole('status')).textContent).toBe('Saved.')
    fireEvent.click(screen.getByRole('button', { name: /Duplicate/ }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('duplicated'))
  })

  it('prints the empty state and the delete dialog in Arabic with no English left', async () => {
    h.locale = 'ar'
    route([])
    mount(<ProjectDetailPage />)
    await screen.findByRole('heading', { level: 1 })
    expect(document.body.textContent).toContain('لا مهام في هذا المشروع بعد')
    expect(document.body.textContent).not.toContain('No tasks in this project')
    fireEvent.click(screen.getByRole('button', { name: /حذف المشروع/ }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('حذف هذا المشروع؟')
    expect(dialog.textContent).toContain('إلغاء')
  })
})

describe('tag detail', () => {
  it('asks before deleting and says the tasks are kept', async () => {
    route([task(1), task(2), task(3)])
    mount(<TagDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: /Delete tag/ }))
    expect(deleteCalls()).toHaveLength(0)
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog.textContent).toContain('removed from its 3 tasks')
    expect(dialog.textContent).toContain('not deleted')
    // The confirm label and the title come from the catalog, not from this test's memory of them:
    // 'Delete tag' today, 'Delete' before the tag dialog named what it deletes.
    expect(plain(dialog.textContent)).toContain(catalog(studiosEn, 's4r.tags.08', { name: 'deep' }))
    fireEvent.click(screen.getByRole('button', { name: catalog(studiosEn, 's4r.tags.10') }))
    await waitFor(() => expect(deleteCalls()).toHaveLength(1))
    expect(deleteCalls()[0]![0]).toBe('/api/tasks-tags/7')
    await waitFor(() => expect(h.push).toHaveBeenCalledWith('/tasks/tags'))
  })

  it('surfaces the 409 name clash and keeps the page', async () => {
    route([])
    h.send.mockRejectedValue(Object.assign(new Error('Tag name already exists'), { status: 409 }))
    mount(<TagDetailPage />)
    const input = await screen.findByRole('textbox', { name: /Name|Title/i })
    fireEvent.change(input, { target: { value: 'renamed' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows the not-found alert when the id is missing from the list', async () => {
    h.get.mockImplementation(async (url: string) =>
      url.startsWith('/api/tasks-tags') ? { tags: [] } : { tasks: [] },
    )
    mount(<TagDetailPage />)
    expect((await screen.findByRole('alert')).textContent).toBeTruthy()
  })

  it('prints the delete dialog in Arabic', async () => {
    h.locale = 'ar'
    route([task(1)])
    mount(<TagDetailPage />)
    fireEvent.click(await screen.findByRole('button', { name: /حذف الوسم/ }))
    expect(plain((await screen.findByRole('alertdialog')).textContent)).toContain(
      catalog(studiosAr, 's4r.tags.08', { name: 'deep' }),
    )
  })
})

it('keeps the Arabic project deletion consequence explicit', () => {
  const sentence = leftAr['s4l.tasks-detail.projectDeleteBody']!
  expect(sentence).toContain('سيُزال المشروع')
  expect(sentence).toContain('وتنتقل مهامه')
  expect(sentence).toContain('إلى صندوق الوارد')
  expect(sentence).toContain('لا يمكن التراجع')
})
