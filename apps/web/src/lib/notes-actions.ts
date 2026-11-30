/**
 * App-level notes actions behind the command bus: create a page, open today's
 * daily note. Each takes a `request` function so tests can fake the network;
 * the host component passes `pagesRequest`.
 */
import { localDateKey } from '@learning-hub/core/pages/index'
import type { PeriodicKind } from '@learning-hub/core/note-system/index'
import { pageLink } from './page-navigation'

export type PagesRequest = <T>(
  path: string,
  workspaceId?: string,
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: unknown,
) => Promise<T>

/** `HH:MM` in the runtime's time zone, the shape /api/pages/daily expects. */
export function localTimeString(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

/** The workspace /p last used, else the first one, else null. */
export async function resolveWorkspaceId(
  request: PagesRequest,
  stored: string | null,
): Promise<string | null> {
  if (stored) return stored
  const r = await request<{ workspaces: Array<{ id: string }> }>('workspaces')
  return r.workspaces[0]?.id ?? null
}

/** Create a page and return the link to open it, or null when no workspace exists. */
export async function createPageLink(
  request: PagesRequest,
  workspaceId: string | null,
  title: string,
): Promise<string | null> {
  if (!workspaceId) return null
  const r = await request<{ page: { id: string } }>('pages', workspaceId, 'POST', { title })
  return pageLink(r.page.id)
}

/** Open (or create) the daily note for `now` and return its link. */
export async function openDailyLink(
  request: PagesRequest,
  workspaceId: string | null,
  now: Date,
  locale: string,
): Promise<string | null> {
  if (!workspaceId) return null
  const r = await request<{ page: { id: string } }>('pages/daily', workspaceId, 'POST', {
    date: localDateKey(now),
    locale,
    localTime: localTimeString(now),
  })
  return pageLink(r.page.id)
}

/**
 * Open (or create) the weekly, monthly, quarterly or yearly note that holds `now` and return its
 * link. The server picks the period key from the local date and the workspace's week start.
 */
export async function openPeriodicLink(
  request: PagesRequest,
  workspaceId: string | null,
  kind: PeriodicKind,
  now: Date,
  locale: string,
): Promise<string | null> {
  if (!workspaceId) return null
  const r = await request<{ page: { id: string } }>('periodic-notes', workspaceId, 'POST', {
    kind,
    date: localDateKey(now),
    locale,
    localTime: localTimeString(now),
  })
  return pageLink(r.page.id)
}
