/**
 * The refresh button's name, on an Arabic screen (#7123).
 *
 * `aria-label` is not visible text, so a screenshot cannot show whether it was translated: the frame
 * looks the same either way. The proof is the rendered DOM - the accessible name a screen reader
 * gets - in both locales. These cases mount the real panel, with the Arabic catalog registered the
 * way a screen that carries it does, and read the button by its name.
 *
 * The expected words are read from the catalogs rather than typed here: a copy of a product sentence
 * in a test is a second place for it to go stale, and `check-copy-literals` refuses it. The Arabic
 * row is held separately - it has to carry Arabic letters and differ from the English - so a row
 * filled with the English words fails even though the component would happily render it.
 *
 * What this does not cover: the panel's visible words ("Refresh", the heading, the paragraph) are
 * still English literals on main. That is the copy lane's class, not this label.
 */
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { registerCatalog } from '@learning-hub/core/i18n'
import { en as C6_PLATFORM_EN } from '../../../packages/core/src/i18n/catalogs/lanes/c6-platform-server'
import { ar as C6_PLATFORM_AR } from '../../../packages/core/src/i18n/catalogs/lanes/c6-platform-server.ar'

// The report is not what this file is about: a promise that never settles keeps the panel in its
// loading state, which is the state the header renders in on every open.
vi.mock('@/lib/transport', () => ({ apiGet: () => new Promise(() => {}) }))

import { PlatformRuntimeSurfacePanel } from '@/components/PlatformRuntimeSurfacePanel'

const KEY = 'c6.platform.runtime.refreshReport'
const ARABIC = C6_PLATFORM_AR[KEY]!
const ENGLISH = C6_PLATFORM_EN[KEY]!
const ARABIC_LETTERS = /[\u0600-\u06FF]/

function mount(locale: 'en' | 'ar') {
  window.localStorage.setItem('language.locale', JSON.stringify(locale))
  return render(<PlatformRuntimeSurfacePanel />)
}

const refreshButton = () => screen.getByRole('button', { name: ARABIC_LETTERS })

beforeEach(() => {
  window.localStorage.clear()
  registerCatalog('ar', C6_PLATFORM_AR)
})

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('the platform runtime panel names its refresh button in the reader language', () => {
  it('carries Arabic words in the Arabic row, not the English ones', () => {
    expect(ENGLISH.length).toBeGreaterThan(0)
    expect(ARABIC).not.toBe(ENGLISH)
    expect(ARABIC).toMatch(ARABIC_LETTERS)
  })

  it('reads the Arabic name on an Arabic screen', () => {
    mount('ar')
    expect(refreshButton().getAttribute('aria-label')).toBe(ARABIC)
    expect(screen.queryByRole('button', { name: ENGLISH })).toBeNull()
  })

  it('keeps the English name on an English screen', () => {
    mount('en')
    expect(screen.getByRole('button', { name: ENGLISH }).getAttribute('aria-label')).toBe(ENGLISH)
  })
})
