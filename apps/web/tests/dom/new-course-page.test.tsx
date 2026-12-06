/**
 * The New course page panels (spec 51, CCI-102..105). The transport and the router are stubs and
 * words are catalog keys, so this proves what the panels send and show, not that the routes answer.
 *
 * Each case fails on the code before the slice: the 0 h estimate, the lost server detail, the
 * uncaught clipboard rejection, the dropped non-course file, the silent no-report import and the
 * errors list that ended at twelve without saying so.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn(), push: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: stub.push }) }))
vi.mock('@/lib/useGsapReveal', () => ({ useGsapReveal: () => ({ current: null }) }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { HubApiError } from '@/lib/transport'
import { COPIED_MS, ImportPanel, PromptBuilder } from '../../app/courses/new/new-course-parts'

function wrap(node: React.ReactElement) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(<QueryClientProvider client={qc}>{node}</QueryClientProvider>)
}

const topic = () => screen.getByLabelText(/l51\.courseNew\.field\.topic/) as HTMLInputElement
const build = () =>
  screen.getByRole('button', { name: /l51\.courseNew\.build/ }) as HTMLButtonElement
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } })

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.push.mockReset()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('PromptBuilder', () => {
  it('keeps the button disabled for a one-character topic and sends nothing', () => {
    wrap(<PromptBuilder />)
    expect(build().disabled).toBe(true)
    type(topic(), 'a')
    expect(build().disabled).toBe(true)
    expect(stub.get).not.toHaveBeenCalled()
    type(topic(), 'ab')
    expect(build().disabled).toBe(false)
  })

  it('names a whole-number problem before any request goes out', () => {
    wrap(<PromptBuilder />)
    type(topic(), 'Algebra')
    type(screen.getByLabelText(/l51\.courseNew\.field\.weeks/), '2.5')
    expect(screen.getByRole('alert').textContent).toContain('l51.courseNew.problem.weeks')
    expect(build().disabled).toBe(true)
  })

  it('serializes projects as 0 and drops a cleared number', async () => {
    stub.get.mockResolvedValue({ prompt: 'P' })
    wrap(<PromptBuilder />)
    type(topic(), 'Algebra')
    fireEvent.click(screen.getByLabelText(/l51\.courseNew\.field\.projects/))
    type(screen.getByLabelText(/l51\.courseNew\.field\.weeks/), '')
    fireEvent.click(build())
    await waitFor(() => expect(stub.get).toHaveBeenCalled())
    const [path, query] = stub.get.mock.calls[0]
    expect(path).toBe('/api/curriculum/prompt')
    expect(query.projects).toBe('0')
    expect('weeks' in query).toBe(false)
    expect(query.topic).toBe('Algebra')
  })

  it('shows the messages the server sent, not only the generic error', async () => {
    stub.get.mockRejectedValue(
      new HubApiError(400, 'Invalid request', ['Tell us what you want to learn.']),
    )
    wrap(<PromptBuilder />)
    type(topic(), 'Algebra')
    fireEvent.click(build())
    expect(await screen.findByText('Tell us what you want to learn.')).toBeTruthy()
  })

  it('clears the prompt when any field changes afterwards', async () => {
    stub.get.mockResolvedValue({ prompt: 'THE PROMPT' })
    wrap(<PromptBuilder />)
    type(topic(), 'Algebra')
    fireEvent.click(build())
    const box = (await screen.findByLabelText('l51.courseNew.prompt.label')) as HTMLTextAreaElement
    expect(box.readOnly).toBe(true)
    expect(box.value).toBe('THE PROMPT')
    type(topic(), 'Algebra 2')
    expect(screen.queryByLabelText('l51.courseNew.prompt.label')).toBeNull()
  })

  async function withPrompt() {
    stub.get.mockResolvedValue({ prompt: 'THE PROMPT' })
    wrap(<PromptBuilder />)
    type(topic(), 'Algebra')
    fireEvent.click(build())
    await screen.findByLabelText('l51.courseNew.prompt.label')
  }

  it('flips to Copied for COPIED_MS and then back', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText }, onLine: true })
    await withPrompt()
    vi.useFakeTimers()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /l51\.courseNew\.copy\.button/ }))
    })
    expect(writeText).toHaveBeenCalledWith('THE PROMPT')
    expect(screen.getByRole('button', { name: /l51\.courseNew\.copy\.done/ })).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(COPIED_MS - 1)
    })
    expect(screen.queryByRole('button', { name: /l51\.courseNew\.copy\.button/ })).toBeNull()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.getByRole('button', { name: /l51\.courseNew\.copy\.button/ })).toBeTruthy()
  })

  it('says so when the browser refuses the copy, instead of an uncaught rejection', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    vi.stubGlobal('navigator', { clipboard: { writeText }, onLine: true })
    await withPrompt()
    fireEvent.click(screen.getByRole('button', { name: /l51\.courseNew\.copy\.button/ }))
    expect(await screen.findByText('l51.courseNew.copy.manual')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /l51\.courseNew\.copy\.done/ })).toBeNull()
  })

  it('offers the manual copy when there is no clipboard API at all', async () => {
    vi.stubGlobal('navigator', { onLine: true })
    await withPrompt()
    fireEvent.click(screen.getByRole('button', { name: /l51\.courseNew\.copy\.button/ }))
    expect(await screen.findByText('l51.courseNew.copy.manual')).toBeTruthy()
  })
})

const okPreview = (over: Record<string, unknown> = {}) => ({
  ok: true,
  format: 'json',
  warnings: [],
  fixes: [],
  preview: {
    slug: 'algebra',
    title: 'Algebra',
    subtitle: null,
    emoji: null,
    level: null,
    track: null,
    stats: {
      modules: 1,
      lessons: 3,
      exercises: 9,
      exerciseTypes: { mcq: 5, cloze: 4 },
      projects: 1,
      estMinutes: 20,
    },
    outline: [{ title: 'Basics', lessons: ['a', 'b', 'c'] }],
    updatesExisting: false,
    ...over,
  },
})

const pasteAndCheck = async (text = '{"title":"x"}') => {
  type(screen.getByLabelText(/l51\.courseNew\.import\.label/), text)
  fireEvent.click(screen.getByRole('button', { name: /l51\.courseNew\.import\.check/ }))
}

describe('ImportPanel', () => {
  it('posts a dry run and never says 0 h for a short course', async () => {
    stub.send.mockResolvedValue(okPreview())
    wrap(<ImportPanel />)
    await pasteAndCheck()
    expect(await screen.findByText(/l51\.courseNew\.stat\.minutes.*"count":20/)).toBeTruthy()
    expect(stub.send).toHaveBeenCalledWith('/api/curriculum/import', 'POST', {
      text: '{"title":"x"}',
      filename: undefined,
      dryRun: true,
    })
    expect(screen.queryByText(/stat\.hours/)).toBeNull()
  })

  it('counts exercise types that exist and switches the button for an existing slug', async () => {
    stub.send.mockResolvedValue(okPreview({ updatesExisting: true }))
    wrap(<ImportPanel />)
    await pasteAndCheck()
    expect(await screen.findByText(/stat\.types.*"count":2/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /l51\.courseNew\.action\.update/ })).toBeTruthy()
    expect(screen.getByText('l51.courseNew.preview.updatesExisting')).toBeTruthy()
  })

  it('lists twelve errors and says how many more there are', async () => {
    const errors = Array.from({ length: 15 }, (_, i) => ({ path: `p${i}`, message: `m${i}` }))
    stub.send.mockResolvedValue({ ok: false, format: 'yaml', errors, warnings: [], fixes: [] })
    wrap(<ImportPanel />)
    await pasteAndCheck()
    expect(await screen.findByText('m11')).toBeTruthy()
    expect(screen.queryByText('m12')).toBeNull()
    expect(screen.getByText(/l51\.courseNew\.errors\.more.*"count":3/)).toBeTruthy()
    expect(
      screen.getByText(/l51\.courseNew\.errors\.title.*"count":15.*"kind":"YAML"/),
    ).toBeTruthy()
  })

  it('clears the checked result when the text changes', async () => {
    stub.send.mockResolvedValue(okPreview())
    wrap(<ImportPanel />)
    await pasteAndCheck()
    await screen.findByText('Algebra')
    type(screen.getByLabelText(/l51\.courseNew\.import\.label/), '{"title":"y"}')
    expect(screen.queryByText('Algebra')).toBeNull()
  })

  it('refuses a dropped file that is not a course file and leaves the text alone', async () => {
    wrap(<ImportPanel />)
    const area = screen.getByLabelText(/l51\.courseNew\.import\.label/) as HTMLTextAreaElement
    type(area, 'kept')
    const png = new File(['x'], 'photo.png', { type: 'image/png' })
    fireEvent.drop(area, { dataTransfer: { files: [png] } })
    expect(await screen.findByText(/l51\.courseNew\.import\.unsupported.*photo\.png/)).toBeTruthy()
    expect(area.value).toBe('kept')
  })

  it('loads a dropped json file and shows its name', async () => {
    wrap(<ImportPanel />)
    const area = screen.getByLabelText(/l51\.courseNew\.import\.label/) as HTMLTextAreaElement
    const file = new File(['{"a":1}'], 'course.JSON', { type: 'application/json' })
    fireEvent.drop(area, { dataTransfer: { files: [file] } })
    await waitFor(() => expect(area.value).toBe('{"a":1}'))
    expect(screen.getByText(/l51\.courseNew\.import\.loaded.*course\.JSON/)).toBeTruthy()
  })

  it('disables the check for blank text', () => {
    wrap(<ImportPanel />)
    const btn = screen.getByRole('button', {
      name: /l51\.courseNew\.import\.check/,
    }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
  })

  it('imports and opens the course when a report comes back', async () => {
    stub.send
      .mockResolvedValueOnce(okPreview())
      .mockResolvedValueOnce({ ...okPreview(), report: { courseId: 7 } })
    wrap(<ImportPanel />)
    await pasteAndCheck()
    fireEvent.click(await screen.findByRole('button', { name: /l51\.courseNew\.action\.import/ }))
    await waitFor(() => expect(stub.push).toHaveBeenCalledWith('/courses/course?id=7'))
    expect(stub.send.mock.calls[1][2]).toEqual({ text: '{"title":"x"}', filename: undefined })
  })

  it('stays and says so when the import answers ok without a report', async () => {
    stub.send.mockResolvedValueOnce(okPreview()).mockResolvedValueOnce(okPreview())
    wrap(<ImportPanel />)
    await pasteAndCheck()
    fireEvent.click(await screen.findByRole('button', { name: /l51\.courseNew\.action\.import/ }))
    expect(await screen.findByText('l51.courseNew.import.noReport')).toBeTruthy()
    expect(stub.push).not.toHaveBeenCalled()
  })
})
