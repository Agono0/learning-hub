/**
 * The remaining S6-AJ reader views: heading anchors (KNW-680), the human id panel (KNW-480) and
 * the external link checks (KNW-510/511).
 *
 * What matters here: each view renders its lane strings in English and Arabic, the copy and save
 * actions call back, refused anchors and refused links show their reasons, and a due badge is the
 * only one that stands out.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/s6aj-home-links.ar'

Object.assign(CATALOGS.en, laneEn)
Object.assign(CATALOGS.ar, laneAr)

const en = createTranslator('en').t
const ar = createTranslator('ar').t

import { HeadingAnchorsView } from '../../src/components/pages/HeadingAnchorsPanel'
import { HumanIdView } from '../../src/components/pages/HumanIdPanel'
import { ExternalLinksView } from '../../src/components/pages/ExternalLinksPanel'

afterEach(cleanup)

describe('HeadingAnchorsView', () => {
  const anchors = [
    {
      blockId: 'b1',
      anchorId: 'a1b2c3',
      slug: 'intro',
      text: 'Intro',
      level: 1,
      href: '#a1b2c3',
    },
  ]

  it('lists the headings with their anchor ids and copy buttons', () => {
    const onCopy = vi.fn()
    render(<HeadingAnchorsView anchors={anchors} refused={0} onCopy={onCopy} t={en} />)
    expect(screen.getByText('Intro')).toBeTruthy()
    expect(screen.getByText('a1b2c3')).toBeTruthy()
    fireEvent.click(screen.getByLabelText(en('anchor.copyLink')))
    expect(onCopy).toHaveBeenCalledWith(anchors[0])
  })

  it('says so when a rename hit the anchor limit', () => {
    render(<HeadingAnchorsView anchors={anchors} refused={1} t={en} />)
    expect(screen.getByText(en('anchor.refused'))).toBeTruthy()
  })

  it('renders in Arabic', () => {
    render(<HeadingAnchorsView anchors={anchors} refused={0} t={ar} />)
    expect(screen.getByText(ar('s6aj.anchors.title'))).toBeTruthy()
  })
})

describe('HumanIdView', () => {
  it('shows the page id and the format picker for the owner', () => {
    const onSave = vi.fn()
    render(
      <HumanIdView
        humanId="ZK-0007"
        config={{
          format: { kind: 'prefix', prefix: 'ZK' },
          counter: 7,
          inUse: 7,
          next: 'ZK-0008',
        }}
        canEdit
        onSave={onSave}
        t={en}
      />,
    )
    expect(screen.getByTestId('human-id-value').textContent).toBe('ZK-0007')
    expect(screen.getByText(en('s6aj.humanId.next', { id: 'ZK-0008' }))).toBeTruthy()
    fireEvent.click(screen.getByText(en('s6aj.humanId.save')))
    expect(onSave).toHaveBeenCalledWith({ kind: 'prefix', prefix: 'ZK' })
  })

  it('says so when no format is chosen yet', () => {
    render(
      <HumanIdView
        humanId={null}
        config={{ format: null, counter: 0, inUse: 0, next: null }}
        canEdit={false}
        t={en}
      />,
    )
    expect(screen.getByText(en('s6aj.humanId.none'))).toBeTruthy()
    expect(screen.getByText(en('s6aj.humanId.noId'))).toBeTruthy()
  })

  it('renders in Arabic', () => {
    render(
      <HumanIdView
        humanId="ZK-0007"
        config={{ format: { kind: 'prefix', prefix: 'ZK' }, counter: 7, inUse: 7, next: null }}
        canEdit={false}
        t={ar}
      />,
    )
    expect(screen.getByText(ar('s6aj.humanId.title'))).toBeTruthy()
  })
})

describe('ExternalLinksView', () => {
  const links = [
    {
      url: 'https://example.com/a',
      display: 'example.com/a',
      allowed: true,
      refusal: null,
      state: 'timeout',
      stateLabelKey: 'external.state.timeout',
      badge: true,
      crossHostRedirect: false,
      checkedAt: 1,
      due: true,
    },
    {
      url: 'http://192.168.0.1/x',
      display: '192.168.0.1/x',
      allowed: false,
      refusal: 'private' as const,
      state: null,
      stateLabelKey: null,
      badge: false,
      crossHostRedirect: false,
      checkedAt: null,
      due: false,
    },
  ]

  it('shows the due badge and the refused reason, and checks on demand', () => {
    const onCheck = vi.fn()
    render(<ExternalLinksView links={links} checking={false} onCheck={onCheck} t={en} />)
    expect(screen.getByTestId('external-badge-timeout').textContent).toBe(
      en('external.state.timeout'),
    )
    expect(screen.getByText(en('s6aj.external.refused.private'))).toBeTruthy()
    fireEvent.click(screen.getByText(en('s6aj.external.check')))
    expect(onCheck).toHaveBeenCalled()
  })

  it('renders in Arabic', () => {
    render(<ExternalLinksView links={links} checking={false} t={ar} />)
    expect(screen.getByText(ar('s6aj.external.title'))).toBeTruthy()
    expect(screen.getByText(ar('s6aj.external.refused.private'))).toBeTruthy()
  })
})
