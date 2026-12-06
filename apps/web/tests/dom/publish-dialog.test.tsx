/**
 * VTB-430: the publish dialog, mounted. Publishing waits for the creator's rights confirmation, link
 * access asks a second time, and nothing leaves the device until the button is pressed.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/l11d-template-publish'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/l11d-template-publish.ar'
import { parseTemplateDocument } from '@learning-hub/core/template-doc'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import { PublishDialog } from '@/components/template-studio/PublishDialog'
import { W } from '../helpers/template-words'

const tr = createTranslator('en', { en: laneEn, ar: laneAr })
const t = (key: string, params?: Record<string, string | number>) => tr.t(key, params)
const word = (key: string) => laneEn[key]!

const ROOT = 'r'.repeat(21)
const LEAF = 'a'.repeat(21)
const parsed = parseTemplateDocument({
  schema: 1,
  templateId: 'dlg-one',
  title: 'Dialog one',
  pages: [{ id: 'p', title: 'P', root: ROOT }],
  nodes: {
    [ROOT]: { id: ROOT, kind: 'stack', children: [LEAF] },
    [LEAF]: { id: LEAF, kind: W.text, props: { text: 'hi' } },
  },
  breakpoints: [{ id: 'base', label: 'b', condition: { type: W.none } }],
})
if (!parsed.ok) throw new Error('fixture doc did not parse')
const release: StoredRelease = { version: '1.0.0', createdAt: 1, hash: 'h', doc: parsed.doc }

function mount(over: Partial<React.ComponentProps<typeof PublishDialog>> = {}) {
  const onPublish = vi.fn(async () => ({ ok: true as const, channelId: 'ch-1', version: '1.0.0' }))
  const onClose = vi.fn()
  render(
    <PublishDialog
      release={release}
      hasPreviousRelease={false}
      currentVisibility={null}
      initialHandle="sara"
      onPublish={onPublish}
      onClose={onClose}
      t={t}
      now={() => 4242}
      {...over}
    />,
  )
  return { onPublish, onClose }
}

const publishButton = () => screen.getByRole('button', { name: word('l11d.publish.confirm') })

afterEach(cleanup)

describe('PublishDialog', () => {
  it('keeps the publish button off until rights are confirmed, then publishes once with the time', async () => {
    const { onPublish } = mount()
    expect(publishButton().hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('switch', { name: word('l11d.publish.rights') }))
    expect(publishButton().hasAttribute('disabled')).toBe(false)
    expect(onPublish).not.toHaveBeenCalled()
    fireEvent.click(publishButton())
    await waitFor(() => expect(onPublish).toHaveBeenCalledTimes(1))
    expect(onPublish).toHaveBeenCalledWith({
      handle: 'sara',
      note: '',
      visibility: 'invite',
      rightsConfirmedAt: 4242,
      linkConfirmed: false,
    })
  })

  it('asks a second time before link access and resets that answer when the choice changes', () => {
    mount()
    fireEvent.click(screen.getByRole('switch', { name: word('l11d.publish.rights') }))
    fireEvent.click(screen.getByRole('radio', { name: word('l11d.publish.visibility.link') }))
    expect(screen.getByTestId('publish-link-confirm')).toBeTruthy()
    expect(publishButton().hasAttribute('disabled')).toBe(true)
    fireEvent.click(screen.getByRole('switch', { name: word('l11d.publish.linkConfirm') }))
    expect(publishButton().hasAttribute('disabled')).toBe(false)
    fireEvent.click(screen.getByRole('radio', { name: word('l11d.publish.visibility.invite') }))
    fireEvent.click(screen.getByRole('radio', { name: word('l11d.publish.visibility.link') }))
    expect(publishButton().hasAttribute('disabled')).toBe(true)
  })

  it('keeps invite selected on an existing channel, and widening to link asks again', () => {
    mount({ currentVisibility: 'invite' })
    expect(
      (
        screen.getByRole('radio', {
          name: word('l11d.publish.visibility.invite'),
        }) as HTMLInputElement
      ).checked,
    ).toBe(true)
    expect(screen.queryByTestId('publish-link-confirm')).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: word('l11d.publish.visibility.link') }))
    expect(screen.getByTestId('publish-link-confirm')).toBeTruthy()
  })

  it('asks for nothing more when a link channel stays link', () => {
    mount({ currentVisibility: W.link })
    expect(screen.queryByTestId('publish-link-confirm')).toBeNull()
  })

  it('keeps the choices and offers a retry when publishing fails', async () => {
    const onPublish = vi.fn(async () => ({ ok: false as const, reason: 'offline' }))
    mount({ onPublish })
    fireEvent.click(screen.getByRole('switch', { name: word('l11d.publish.rights') }))
    fireEvent.click(publishButton())
    await screen.findByRole('button', { name: word('l11d.publish.retry') })
    expect(
      screen
        .getByRole('switch', { name: word('l11d.publish.rights') })
        .getAttribute('aria-checked'),
    ).toBe('true')
  })

  it('runs the package check without publishing', async () => {
    const { onPublish } = mount()
    fireEvent.click(screen.getByRole('button', { name: word('l11d.publish.dryRun') }))
    await waitFor(() => expect(screen.getByTestId('publish-dry-run').textContent).not.toBe(''))
    expect(onPublish).not.toHaveBeenCalled()
  })
})
