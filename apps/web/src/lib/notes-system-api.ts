/**
 * Client for the note system routes: tags, search, typed properties, templates and periodic notes.
 * Every call carries the workspace id (see `pagesRequest`). Types come from the core note-system
 * module so the server and the screen agree on one shape.
 */
import type { Page } from '@learning-hub/core/pages/index'
import type {
  NoteHit,
  PeriodicKind,
  PropertyRow,
  PropertyType,
  PropertyUsage,
  TagNode,
  TemplateChoice,
  WeekStart,
} from '@learning-hub/core/note-system/index'
import { pagesRequest } from './pages-api'

export interface TaggedPage {
  id: string
  title: string
  icon: string | null
  updatedAt: number
}
export interface StoredTemplateChoice extends TemplateChoice {
  chars: number
}
export interface RenderedTemplateReply {
  text: string
  cursor: number | null
  unknown: string[]
  templateId: string
  properties: Record<string, unknown>
}
export interface PeriodicOpened {
  page: Page
  created: boolean
  restored: boolean
  kind: PeriodicKind
  key: string
}

const q = (params: Record<string, string | undefined>) => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined) sp.set(k, v)
  const s = sp.toString()
  return s ? `?${s}` : ''
}

export const noteTags = {
  tree: (ws: string) => pagesRequest<{ tree: TagNode[] }>('note-tags', ws),
  pages: (ws: string, tag: string, nested = true) =>
    pagesRequest<{ pages: TaggedPage[] }>(`note-tags${q({ tag, nested: nested ? '1' : '0' })}`, ws),
  rename: (ws: string, from: string, to: string) =>
    pagesRequest<{ pages: number; tags: number; locked: number }>('note-tags', ws, 'PATCH', {
      from,
      to,
    }),
  rebuild: (ws: string) =>
    pagesRequest<{ indexed: number }>('note-tags', ws, 'POST', { action: 'rebuild' }),
}

export const noteSearch = (ws: string, query: string, limit = 100) =>
  pagesRequest<{ hits: NoteHit[]; truncated: boolean }>(
    `note-search${q({ q: query, limit: String(limit) })}`,
    ws,
  )

export const noteProperties = {
  overview: (ws: string) =>
    pagesRequest<{
      defs: { name: string; type: PropertyType }[]
      usage: PropertyUsage[]
      types: PropertyType[]
    }>('note-properties', ws),
  declare: (ws: string, name: string, type: PropertyType) =>
    pagesRequest('note-properties', ws, 'PUT', { name, type }),
  undeclare: (ws: string, name: string) =>
    pagesRequest(`note-properties${q({ name })}`, ws, 'DELETE'),
  forPage: (ws: string, id: string) =>
    pagesRequest<{ page: Page; rows: PropertyRow[] }>(`note-properties/${id}`, ws),
  set: (ws: string, id: string, name: string, value: unknown, type?: PropertyType) =>
    pagesRequest<{ page: Page; rows: PropertyRow[] }>(`note-properties/${id}`, ws, 'PUT', {
      name,
      value,
      type,
    }),
  rename: (ws: string, id: string, from: string, to: string) =>
    pagesRequest<{ page: Page; rows: PropertyRow[] }>(`note-properties/${id}`, ws, 'PATCH', {
      from,
      to,
    }),
  remove: (ws: string, id: string, name: string) =>
    pagesRequest<{ page: Page; rows: PropertyRow[] }>(
      `note-properties/${id}${q({ name })}`,
      ws,
      'DELETE',
    ),
}

export const noteTemplates = {
  list: (ws: string, query = '') =>
    pagesRequest<{ templates: StoredTemplateChoice[]; variables: string[] }>(
      `note-templates${q({ q: query || undefined })}`,
      ws,
    ),
  save: (
    ws: string,
    input: { id?: string; title: string; markdown: string; properties?: Record<string, unknown> },
  ) => pagesRequest<{ pageId: string; created: boolean }>('note-templates', ws, 'POST', input),
  render: (
    ws: string,
    id: string,
    input: { date: string; localTime?: string; locale?: string; title: string },
  ) => pagesRequest<RenderedTemplateReply>(`note-templates/${id}`, ws, 'POST', input),
}

export const periodicNotes = {
  list: (ws: string, kind: PeriodicKind, date?: string) =>
    pagesRequest<{
      pages: Page[]
      weekStart: WeekStart
      weekStarts: WeekStart[]
      period: { key: string; previous: string; next: string } | null
    }>(`periodic-notes${q({ kind, date })}`, ws),
  open: (
    ws: string,
    input: { kind: PeriodicKind; key?: string; date?: string; locale?: string; localTime?: string },
  ) => pagesRequest<PeriodicOpened>('periodic-notes', ws, 'POST', input),
  setWeekStart: (ws: string, weekStart: WeekStart) =>
    pagesRequest<{ weekStart: WeekStart }>('periodic-notes', ws, 'PUT', { weekStart }),
  template: (ws: string, kind: PeriodicKind) =>
    pagesRequest<{
      template: { pageId: string; markdown: string; variables: string[] } | null
      variables: string[]
    }>(`periodic-notes/template${q({ kind })}`, ws),
  saveTemplate: (ws: string, kind: PeriodicKind, markdown: string) =>
    pagesRequest<{ pageId: string; created: boolean }>('periodic-notes/template', ws, 'PUT', {
      kind,
      markdown,
    }),
}
