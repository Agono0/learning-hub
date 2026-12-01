/**
 * @file apps/web/tests/implementation-intentions-integration.test.ts
 * @description Integration tests for the Implementation Intentions & Habit
 * Formation Studio: SSR rendering, navigation registration, and handler
 * route behavior.
 */

import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { instantiateTemplate } from '@learning-hub/core/implementation-intentions'
import { ImplementationIntentionsStudio } from '../src/components/ImplementationIntentionsStudio'
import ImplementationIntentionsPage from '../app/implementation-intentions/page'
import { ALL_NAV_ITEMS } from '../src/components/nav'

describe('Implementation Intentions Studio Web Integration', () => {
  it('renders the studio with tabs and the plan builder', () => {
    const html = renderToString(React.createElement(ImplementationIntentionsStudio))
    expect(html).toContain('Plan builder')
    expect(html).toContain('Automaticity')
    expect(html).toContain('Deck')
    expect(html).toContain('Start from a template')
    expect(html).toContain('IF (critical situation)')
  })

  it('renders the Next.js page entrypoint without crashing', () => {
    const html = renderToString(React.createElement(ImplementationIntentionsPage))
    expect(html).toContain('Implementation Intentions')
    expect(html).toContain('Plan builder')
  })

  it('registers /implementation-intentions in the navigation model', () => {
    const item = ALL_NAV_ITEMS.find((i) => i.href === '/implementation-intentions')
    expect(item).toBeDefined()
    expect(item?.label).toBe('Implementation Intentions')
    expect(item?.icon).toBeDefined()
  })

  it('template instantiation works end-to-end through the engine', () => {
    const plan = instantiateTemplate('ii-exercise-morning', 'Run a 10k in spring')
    expect(plan.triggerKind).toBe('event')
    expect(plan.obstacle).toBeTruthy()
  })
})
