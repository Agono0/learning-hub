/**
 * Settings > Platform runtime is reachable (spec PLAT-1775 wiring).
 *
 * The panel is rendered by a component, so this file proves the two things a
 * render cannot: that the route exists as a page module Next will mount, and that
 * the page is in the navigation an operator actually sees. Both are read from the
 * real modules, not from a copy of their content, so neither can go stale when
 * someone renames the route or drops the nav entry.
 */
import React from 'react'
import { describe, expect, it } from 'vitest'

import Page from '../app/settings/platform-runtime/page'
import { ALL_NAV_ITEMS, NAV, navSlug } from '@/components/nav'
import { PlatformRuntimeSettings } from '@/components/PlatformRuntimeSettings'

describe('platform runtime settings page', () => {
  it('exports a component Next can mount as a page', () => {
    expect(typeof Page).toBe('function')
    expect(Page.name.length).toBeGreaterThan(0)
  })

  it('renders the platform runtime settings shell', () => {
    // The page module is compiled with the classic JSX runtime here, so React has
    // to be in scope for the call. This is a test-harness detail, not a page one.
    ;(globalThis as { React?: typeof React }).React = React
    const rendered = Page() as { type?: unknown }
    expect(rendered.type).toBe(PlatformRuntimeSettings)
  })

  it('mounts all three panels, each behind its own lazy boundary', () => {
    // The panels reach ~4.2 MB of @learning-hub/core between them, so the page holds a shell and
    // each panel is its own chunk: what this asserts is that the shell still mounts all three, and
    // that they are three distinct wrappers rather than one component rendered three times.
    ;(globalThis as { React?: typeof React }).React = React
    const shell = PlatformRuntimeSettings() as { props: { children?: unknown[] } }
    const children = shell.props.children as { type?: unknown }[]
    expect(children).toHaveLength(3)
    expect(new Set(children.map((child) => child.type)).size).toBe(3)
  })

  it('is listed in the navigation, once, under Settings', () => {
    const entries = ALL_NAV_ITEMS.filter((item) => item.href === '/settings/platform-runtime')
    expect(entries).toHaveLength(1)
    expect(entries[0]?.label).toBe('Platform runtime')
  })

  it('sits in the same nav group as the other settings pages', () => {
    const group = NAV.find((entry) => entry.items.some((item) => item.href === '/settings'))
    expect(group?.items.some((item) => item.href === '/settings/platform-runtime')).toBe(true)
    expect(navSlug('/settings/platform-runtime')).toBe('settings-platform-runtime')
  })
})
