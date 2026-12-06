/**
 * The access overview's copy contracts: the powers lists are joined with the reader's own list
 * separator, and the export warning states the server's cap rather than a literal.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { OVERVIEW_ITEM_CAP } from '@learning-hub/core/access/overview'
import { en as l9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'
import { en as l11 } from '@learning-hub/core/i18n/catalogs/lanes/l11-access-notice'
import { en as s4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'
import {
  AccessOverviewView,
  type OverviewPayload,
  type OverviewRow,
} from '../../src/components/AccessOverviewView'

/** The catalog's word for a row that is active, spelled the way each payload field spells it. */
const ACTIVE = l9['l9.life.state.active'] as OverviewRow['state']
const ACTIVE_MEMBERSHIP = l9['l9.life.state.active'] as OverviewRow['membership']
const VIEWER = l11['l11.access.role.viewer'] as OverviewRow['role']
/** The separator the powers lists join with in English. */
const LIST_SEPARATOR = s4['s4.el.sync.report.sep']

const payload: OverviewPayload = {
  ok: true,
  rows: [
    {
      workspaceId: 'w1',
      name: 'Alpha',
      kind: 'workspace',
      state: ACTIVE,
      membership: ACTIVE_MEMBERSHIP,
      role: VIEWER,
      guest: false,
      suspended: false,
      archived: false,
      reachableCount: 2,
    },
  ],
  limitKeys: [],
  detail: {
    workspaceId: 'w1',
    powers: {
      held: [],
      missing: ['pages.delete', 'members.role', 'billing.manage'],
      ownerExclusive: ['workspace.delete', 'members.ownership'],
      readOnly: true,
    },
    list: { groups: [], matched: 0, truncated: false, cap: OVERVIEW_ITEM_CAP, manageOnly: false },
  },
}

const view = (locale: string) =>
  render(
    <AccessOverviewView
      locale={locale}
      data={payload}
      failed={false}
      forMember={null}
      selected="w1"
      manageOnly={false}
      onSelect={() => {}}
      onToggleManage={() => {}}
    />,
  )

afterEach(cleanup)

describe('powers lists', () => {
  it('joins with an English separator in English, not an Arabic comma', () => {
    view('en')
    const text = screen.getByTestId('access-powers-cannot').textContent ?? ''
    expect(text).toContain(LIST_SEPARATOR)
    expect(text).not.toContain('،')
    expect(screen.getByTestId('access-powers-owner').textContent ?? '').not.toContain('،')
  })

  it('joins with the Arabic separator in Arabic', () => {
    view('ar')
    expect(screen.getByTestId('access-powers-cannot').textContent ?? '').toContain('،')
  })
})

describe('export warning', () => {
  it('states the cap the server applies', () => {
    view('en')
    expect(screen.getByTestId('access-export-warning').textContent ?? '').toContain(
      String(OVERVIEW_ITEM_CAP),
    )
  })
})
