/**
 * The presence surfaces rendered to static markup: the avatar stack cap, the device badge, the
 * empty and failed states, and the Arabic copy with its direction-safe names.
 */
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  PresencePanelView,
  PresenceStack,
  personName,
  type PresencePerson,
} from '../src/components/collab/PresenceStack'
import { copy } from './support/copy'

const person = (over: Partial<PresencePerson> & { userId: string }): PresencePerson => ({
  state: 'viewing',
  deviceCount: 1,
  tabCount: 1,
  color: '#0b7285',
  ...over,
})
const en = createTranslator('en').t
const ar = createTranslator('ar').t
const noop = () => undefined

describe('PresenceStack', () => {
  it('shows 8 avatars and a +3 count for 11 people', () => {
    const people = Array.from({ length: 11 }, (_, i) => person({ userId: `user-${i}` }))
    const html = renderToStaticMarkup(
      React.createElement(PresenceStack, { people, self: 'user-0', t: en }),
    )
    expect(html.match(/data-testid="presence-avatar-/g)).toHaveLength(8)
    expect(html).toContain('+3')
    expect(html).toContain(copy('collab.presence.stack-label', { count: 11 }))
  })

  it('puts a device badge on a person with two devices only', () => {
    const html = renderToStaticMarkup(
      React.createElement(PresenceStack, {
        people: [person({ userId: 'a', deviceCount: 2 }), person({ userId: 'b' })],
        self: 'a',
        t: en,
      }),
    )
    expect(html.match(/presence-device-badge/g)).toHaveLength(1)
  })

  it('names the viewer "You" and keeps Arabic names direction-neutral', () => {
    expect(personName({ userId: 'me' }, 'me', en)).toBe('You')
    expect(personName({ userId: 'me' }, 'me', ar)).toBe('أنت')
    const html = renderToStaticMarkup(
      React.createElement(PresenceStack, {
        people: [person({ userId: 'أحمد علي' })],
        self: 'me',
        t: ar,
      }),
    )
    expect(html).toContain('dir="auto"')
    expect(html).toContain('أع')
    expect(html).toContain('rtl:space-x-reverse')
  })
})

describe('PresencePanelView', () => {
  const view = (over: Partial<Parameters<typeof PresencePanelView>[0]>, t = en) =>
    renderToStaticMarkup(
      React.createElement(PresencePanelView, {
        people: [],
        self: 'me',
        loading: false,
        error: null,
        hidden: false,
        onHiddenChange: noop,
        t,
        ...over,
      }),
    )

  it('says only you are here when nobody else is', () => {
    const html = view({ people: [person({ userId: 'me', state: 'editing' })] })
    expect(html).toContain('Only you are here.')
    expect(html).toContain('Editing')
    expect(html).toContain('You')
  })

  it('lists others with state and counts, without the empty line', () => {
    const html = view({
      people: [
        person({ userId: 'me' }),
        person({ userId: 'sara', state: 'idle', deviceCount: 2, tabCount: 3 }),
      ],
    })
    expect(html).not.toContain('Only you are here.')
    expect(html).toContain('Idle')
    expect(html).toContain('2 devices')
    expect(html).toContain('3 tabs')
  })

  it('shows the failed state without hiding the list, and the loading state', () => {
    expect(view({ error: en('collab.presence.failed') })).toContain('role="alert"')
    expect(view({ loading: true })).toContain('Checking who is here')
  })

  it('renders every state label in Arabic', () => {
    for (const s of ['active', 'idle', 'away', 'viewing', 'editing', 'offline'] as const) {
      const html = view({ people: [person({ userId: 'x', state: s })] }, ar)
      expect(html).not.toContain(`collab.presence.state.${s}`)
    }
    expect(view({}, ar)).toContain('لا تُظهرني للآخرين في هذه الصفحة')
  })

  it('has a labelled opt-out checkbox that reflects the choice', () => {
    expect(view({ hidden: true })).toMatch(/<input[^>]*checked/)
  })
})
