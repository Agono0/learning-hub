'use client'

/**
 * Device-local store for the editing preferences (spec 02.05 BLK-110), the browser half of
 * `core/blocks/editor-prefs`. The per-user values live in one JSON blob; width and font can also be
 * set for one page, and the page value wins over the user value for that page. Unknown keys in the
 * stored blob are kept on every write, a malformed blob falls back to the defaults and says so once
 * on the console, and a change reaches every open editor without a reload.
 *
 * Like `settings-store.ts`, both scopes persist on this device until the settings sync API lands.
 */
import { useEffect, useState } from 'react'
import {
  BLOCK_WIDTHS,
  DEFAULT_EDITOR_PREFS,
  FONTS,
  mergePrefs,
  readPrefs,
  writePrefs,
  type BlockWidth,
  type EditorPrefs,
  type FontFamily,
} from '@learning-hub/core/blocks/editor-prefs'

export const EDITOR_PREFS_KEY = 'lh.editor.prefs'
export const EDITOR_PREFS_CHANGED_EVENT = 'lh-editor-prefs-changed'

const pageKey = (pageId: string): string => `lh.editor.page.${pageId}`

type PageValues = Partial<Pick<EditorPrefs, 'width' | 'font'>>

function readItem(key: string): string | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key)
  } catch {
    return null
  }
}

let warned = false

/** The person's own values, validated; a bad blob gives the defaults and one console warning. */
export function readUserEditorPrefs(): EditorPrefs {
  const read = readPrefs(readItem(EDITOR_PREFS_KEY))
  if (read.malformed && !warned) {
    warned = true
    console.warn('The stored editor preferences could not be read; the defaults are in use.')
  }
  return read.prefs
}

/** The values set for one page. Only width and font are page scoped; anything else is ignored. */
export function readPageEditorPrefs(pageId: string): PageValues {
  const raw = readItem(pageKey(pageId))
  if (raw === null) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {}
  }
  if (typeof parsed !== 'object' || parsed === null) return {}
  const { width, font } = parsed as Record<string, unknown>
  const out: PageValues = {}
  if ((BLOCK_WIDTHS as readonly unknown[]).includes(width)) out.width = width as BlockWidth
  if ((FONTS as readonly unknown[]).includes(font)) out.font = font as FontFamily
  return out
}

function broadcast(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EDITOR_PREFS_CHANGED_EVENT))
}

/** Writes the per-user blob, keeping the keys this version does not know. */
export function writeUserEditorPrefs(next: EditorPrefs): boolean {
  try {
    const { unknown } = readPrefs(readItem(EDITOR_PREFS_KEY))
    localStorage.setItem(EDITOR_PREFS_KEY, writePrefs(next, unknown))
    broadcast()
    return true
  } catch {
    return false
  }
}

/** Sets or clears (`undefined`) one page's width or font. */
export function writePageEditorPref<K extends 'width' | 'font'>(
  pageId: string,
  key: K,
  value: EditorPrefs[K] | undefined,
): boolean {
  try {
    const current: Record<string, unknown> = { ...readPageEditorPrefs(pageId) }
    if (value === undefined) delete current[key]
    else current[key] = value
    if (Object.keys(current).length === 0) localStorage.removeItem(pageKey(pageId))
    else localStorage.setItem(pageKey(pageId), JSON.stringify(current))
    broadcast()
    return true
  } catch {
    return false
  }
}

/** The merged view for one page (or the person's own values with no page), live across editors. */
export function useEditorPrefs(pageId?: string): {
  prefs: EditorPrefs
  user: EditorPrefs
  page: PageValues
} {
  const read = () => ({
    user: readUserEditorPrefs(),
    page: pageId ? readPageEditorPrefs(pageId) : {},
  })
  const [state, setState] = useState(() => ({
    user: { ...DEFAULT_EDITOR_PREFS } as EditorPrefs,
    page: {} as PageValues,
  }))
  useEffect(() => {
    const sync = () => setState(read())
    sync()
    window.addEventListener(EDITOR_PREFS_CHANGED_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EDITOR_PREFS_CHANGED_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
    // read closes over pageId only.
  }, [pageId])
  return { prefs: mergePrefs(state.user, state.page), user: state.user, page: state.page }
}
