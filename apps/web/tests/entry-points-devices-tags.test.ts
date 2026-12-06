/**
 * Two routes that had no entry point at all.
 *
 * #3112: `/settings/devices` (the full paired-devices view) could only be reached by typing the
 * URL — nothing in the app linked to it, and the settings section that talks about devices did
 * not mention it. #3120: `/tags` (the tag registry, spec 04.02 PGS-050) had no nav entry and no
 * in-app link; its page header says the nav link was left to be added with the shell.
 *
 * This holds both entry points in place. It reads the nav the app renders and the markup the
 * section renders, so a later restyle that drops the link fails here rather than leaving a screen
 * nobody can reach.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ALL_NAV_ITEMS } from '../src/components/nav'
import { DiscoverySyncSection } from '../app/settings/sections/DiscoverySyncSection'

describe('entry points for the paired-devices page and the tag registry', () => {
  it('links /settings/devices from the settings section about nearby devices', () => {
    const html = renderToStaticMarkup(React.createElement(DiscoverySyncSection))
    expect(html).toContain('href="/settings/devices"')
    // The link carries the destination's own name, not a second invented label.
    expect(html).toContain('Paired devices')
  })

  it('gives /tags a nav entry that does not collide with the task tag list', () => {
    const registry = ALL_NAV_ITEMS.filter((item) => item.href === '/tags')
    expect(registry).toHaveLength(1)
    const list = ALL_NAV_ITEMS.find((item) => item.href === '/tasks/tags')
    expect(list, 'the task tag list keeps its entry').toBeTruthy()
    // Two different surfaces, so two different labels: a reader looking at the sidebar must be
    // able to tell the registry from the task list.
    expect(registry[0].label).not.toBe(list?.label)
  })
})
