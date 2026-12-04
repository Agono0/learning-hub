/**
 * The editor preferences (spec 02.05 BLK-110) and the clipboard's HTML reader: the store keeps
 * unknown keys and survives a bad blob, the settings section draws the rows core lists and writes
 * through the store, and pasted HTML keeps `dir` while scripts and styles are dropped.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { htmlToDrafts } from '@learning-hub/core/blocks/clipboard-bridge'
import { parseClipboardHtml } from '../../src/components/pages/blocks/block-clipboard'
import {
  EDITOR_PREFS_KEY,
  readPageEditorPrefs,
  readUserEditorPrefs,
  writePageEditorPref,
  writeUserEditorPrefs,
} from '../../src/lib/editor-prefs-store'
import { EditorPrefsSection } from '../../src/components/editor-prefs/EditorPrefsSection'
import { EDITOR_PREF_ROWS } from '@learning-hub/core/blocks/editor-prefs-rows'
import { en as enLane } from '@learning-hub/core/i18n/catalogs/lanes/editor-prefs-S6-C'
import { ar as arLane } from '@learning-hub/core/i18n/catalogs/lanes/editor-prefs-S6-C.ar'
import { DEFAULT_EDITOR_PREFS, setPref } from '@learning-hub/core/blocks/editor-prefs'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe('pasted HTML', () => {
  it('keeps dir and Arabic text, drops script and style', () => {
    const nodes = parseClipboardHtml(
      '<style>p{color:red}</style><p dir="rtl">مرحبا <b>hello</b> عالم</p><script>alert(1)</script><p dir="ltr">Hello</p>',
    )
    const drafts = htmlToDrafts(nodes)
    expect(drafts.map((d) => [d.text, d.dir])).toEqual([
      ['مرحبا hello عالم', 'rtl'],
      ['Hello', 'ltr'],
    ])
  })
})

describe('the preference store', () => {
  it('keeps keys it does not know on write', () => {
    localStorage.setItem(EDITOR_PREFS_KEY, JSON.stringify({ width: 'wide', futureKey: { a: 1 } }))
    expect(readUserEditorPrefs().width).toBe('wide')
    expect(writeUserEditorPrefs(setPref(readUserEditorPrefs(), 'font', 'serif'))).toBe(true)
    expect(JSON.parse(localStorage.getItem(EDITOR_PREFS_KEY)!)).toMatchObject({
      width: 'wide',
      font: 'serif',
      futureKey: { a: 1 },
    })
  })

  it('a malformed blob gives the defaults', () => {
    localStorage.setItem(EDITOR_PREFS_KEY, '{nope')
    expect(readUserEditorPrefs()).toEqual(DEFAULT_EDITOR_PREFS)
  })

  it('width and font can be set for one page and cleared again', () => {
    writePageEditorPref('p1', 'width', 'full')
    expect(readPageEditorPrefs('p1')).toEqual({ width: 'full' })
    expect(readPageEditorPrefs('p2')).toEqual({})
    writePageEditorPref('p1', 'width', undefined)
    expect(readPageEditorPrefs('p1')).toEqual({})
  })
})

describe('Settings > Editor', () => {
  it('has an English and an Arabic string for every row and group', () => {
    const keys = EDITOR_PREF_ROWS.flatMap((r) => [r.labelKey, r.hintKey]).filter(
      Boolean,
    ) as string[]
    keys.push('editor.prefs.autoformat.group')
    for (const k of keys) {
      expect(enLane[k], `en ${k}`).toBeTruthy()
      expect(/[\u0600-\u06FF]/.test(arLane[k] ?? ''), `ar ${k}`).toBe(true)
    }
  })

  it('a switch writes through the store', async () => {
    render(<EditorPrefsSection />)
    const label = await screen.findByText('editor.prefs.autoformat.heading')
    const control = document.getElementById(label.getAttribute('for') ?? '') as HTMLElement
    expect(control).toBeTruthy()
    await act(async () => {
      fireEvent.click(control)
    })
    expect(JSON.parse(localStorage.getItem(EDITOR_PREFS_KEY)!).autoformat.heading).toBe(false)
  })
})
