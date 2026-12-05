import { describe, expect, it, vi } from 'vitest'
import {
  createPageLink,
  localTimeString,
  openDailyLink,
  openPeriodicLink,
  resolveWorkspaceId,
  type PagesRequest,
} from '../src/lib/notes-actions'

const fake = (impl: (path: string, ws?: string, method?: string, body?: unknown) => unknown) =>
  vi.fn(async (path: string, ws?: string, method?: string, body?: unknown) =>
    impl(path, ws, method, body),
  ) as unknown as PagesRequest & ReturnType<typeof vi.fn>

describe('localTimeString', () => {
  it('zero pads', () => {
    expect(localTimeString(new Date(2026, 10, 30, 1, 5))).toBe('01:05')
  })
})

describe('resolveWorkspaceId', () => {
  it('prefers the stored id, else the first workspace, else null', async () => {
    const r = fake(() => ({ workspaces: [{ id: 'W1' }] }))
    expect(await resolveWorkspaceId(r, 'STORED')).toBe('STORED')
    expect(r).not.toHaveBeenCalled()
    expect(await resolveWorkspaceId(r, null)).toBe('W1')
    expect(
      await resolveWorkspaceId(
        fake(() => ({ workspaces: [] })),
        null,
      ),
    ).toBeNull()
  })
})

describe('createPageLink', () => {
  it('posts and returns the page link', async () => {
    const r = fake(() => ({ page: { id: '01ABC' } }))
    expect(await createPageLink(r, 'W1', 'Hello')).toBe('/p?pageId=01ABC')
    expect(r).toHaveBeenCalledWith('pages', 'W1', 'POST', { title: 'Hello' })
  })
  it('does nothing without a workspace', async () => {
    expect(
      await createPageLink(
        fake(() => ({})),
        null,
        'x',
      ),
    ).toBeNull()
  })
})

describe('openDailyLink', () => {
  it('sends the local date, locale and time', async () => {
    const r = fake(() => ({ page: { id: 'D1' } }))
    const link = await openDailyLink(r, 'W1', new Date(2026, 10, 30, 9, 7), 'en-US')
    expect(link).toBe('/p?pageId=D1')
    expect(r).toHaveBeenCalledWith('pages/daily', 'W1', 'POST', {
      date: '2026-11-30',
      locale: 'en-US',
      localTime: '09:07',
    })
  })
  it('does nothing without a workspace', async () => {
    expect(
      await openDailyLink(
        fake(() => ({})),
        null,
        new Date(),
        'en',
      ),
    ).toBeNull()
  })
})

describe('openPeriodicLink', () => {
  it('sends the kind with the local date, locale and time', async () => {
    const r = fake(() => ({ page: { id: 'P1' } }))
    const link = await openPeriodicLink(r, 'W1', 'weekly', new Date(2026, 10, 30, 9, 7), 'en-US')
    expect(link).toBe('/p?pageId=P1')
    expect(r).toHaveBeenCalledWith('periodic-notes', 'W1', 'POST', {
      kind: 'weekly',
      date: '2026-11-30',
      locale: 'en-US',
      localTime: '09:07',
    })
  })
  it('does nothing without a workspace', async () => {
    const r = fake(() => ({}))
    expect(await openPeriodicLink(r, null, 'yearly', new Date(), 'en')).toBeNull()
    expect(r).not.toHaveBeenCalled()
  })
})
