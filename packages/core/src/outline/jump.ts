/**
 * OTL-007: previous and next section, with the edges said out loud.
 */
import { flattenOutline, type OutlineEntry } from './types'

export interface Jump {
  /** Where to go, or null at the edge of the document. */
  id: string | null
  /** True when the reader is already at the start or the end. */
  atEdge: boolean
  /** Localized announcement, so a keyboard user hears the move. */
  announce: {
    key: 'outline.jump.start' | 'outline.jump.end' | 'outline.jump.section'
    params: { title: string }
  }
}

export function nextSection(entries: OutlineEntry[], currentId: string | null): Jump {
  const flat = flattenOutline(entries)
  if (flat.length === 0) {
    return { id: null, atEdge: true, announce: { key: 'outline.jump.end', params: { title: '' } } }
  }
  const index = currentId ? flat.findIndex((e) => e.id === currentId) : -1
  const next = flat[index + 1]
  if (!next) {
    return {
      id: null,
      atEdge: true,
      announce: { key: 'outline.jump.end', params: { title: flat[flat.length - 1]!.title } },
    }
  }
  return {
    id: next.id,
    atEdge: false,
    announce: { key: 'outline.jump.section', params: { title: next.title } },
  }
}

export function previousSection(entries: OutlineEntry[], currentId: string | null): Jump {
  const flat = flattenOutline(entries)
  if (flat.length === 0) {
    return {
      id: null,
      atEdge: true,
      announce: { key: 'outline.jump.start', params: { title: '' } },
    }
  }
  const index = currentId ? flat.findIndex((e) => e.id === currentId) : 0
  const previous = flat[index - 1]
  if (!previous) {
    return {
      id: null,
      atEdge: true,
      announce: { key: 'outline.jump.start', params: { title: flat[0]!.title } },
    }
  }
  return {
    id: previous.id,
    atEdge: false,
    announce: { key: 'outline.jump.section', params: { title: previous.title } },
  }
}
