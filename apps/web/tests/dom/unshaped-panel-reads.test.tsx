/**
 * A read that answers without its shape is a failed read, not a crash (#6662).
 *
 * Three panels stored whatever the route answered and then read a list off it. A quiet `{}` from
 * the route therefore threw during render and took the whole route down: no header, no failure
 * sentence, nothing to press. Each read now treats an answer without its list as the failure it is,
 * so the panel draws the sentence it already had, with its retry.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { en as l9 } from '@learning-hub/core/i18n/catalogs/lanes/l9-courses-social'

const { get } = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: get, apiSend: vi.fn(), apiDelete: vi.fn() }))

import { SafeguardingPanel } from '@/components/SafeguardingPanel'
import { StudyBuddiesPanel } from '@/components/StudyBuddiesPanel'
import { SubjectReportPanel } from '@/components/SubjectReportPanel'

afterEach(() => {
  cleanup()
  get.mockReset()
})

/** Every read answers, with a body that carries none of the fields the panel reads. */
const answersEmpty = () => get.mockImplementation(async () => ({}))

describe('StudyBuddiesPanel', () => {
  it('says the pairings could not be read instead of throwing on `rows.length`', async () => {
    answersEmpty()
    render(<StudyBuddiesPanel />)
    expect(await screen.findByText(l9['l9.buddies.error']!)).toBeTruthy()
    expect(screen.getByRole('button', { name: l9['l9.buddies.retry']! })).toBeTruthy()
  })
})

describe('SubjectReportPanel', () => {
  it('says the reports could not be read instead of throwing on `reports.length`', async () => {
    answersEmpty()
    render(<SubjectReportPanel guildId={1} alias="ann" />)
    expect(await screen.findByText(l9['l9.reports.error']!)).toBeTruthy()
  })
})

describe('SafeguardingPanel', () => {
  it('says safeguarding did not load instead of throwing on `view.filed.length`', async () => {
    answersEmpty()
    render(<SafeguardingPanel />)
    expect(await screen.findByText(l9['l9.safety.error']!)).toBeTruthy()
  })
})
