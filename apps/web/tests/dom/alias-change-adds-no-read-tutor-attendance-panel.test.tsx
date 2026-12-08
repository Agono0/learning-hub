/**
 * TutorAttendancePanel does not read again when the alias changes (#3963).
 *
 * The load callback listed `alias` in its dependency list while its request is keyed on the guild,
 * and the body never reads the alias - Biome reported it as "more dependencies than necessary".
 * Dropping it stops a refetch when the signed-in handle changes, which cannot change the answer: the
 * request carries no alias, and the "mine" marks are computed in render from the prop.
 *
 * The count is a delta, not a total: a panel decides how many reads one load is, and a test that
 * pinned the total would be asserting that number instead of the thing under test. The transport
 * refuses, so the panel renders its own error state and nothing here reaches the network or a clock.
 *
 * Nothing was run when this file was written.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { TutorAttendancePanel } from '../../src/components/TutorAttendancePanel'
import { primeRefusal, reads, settle } from '../helpers/panel-fetch-count'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return { ...actual, apiGet: transport.get, apiSend: transport.send }
})
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/use-app-translator', () => {
  const word = (key: string) => key
  const t = Object.assign(word, { t: word })
  return { useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t }) }
})

beforeEach(() => primeRefusal(transport))
afterEach(cleanup)

describe('TutorAttendancePanel', () => {
  it('adds no read when the alias changes', async () => {
    const { rerender } = render(<TutorAttendancePanel alias="first" locale="en" />)
    await settle()
    const before = reads(transport)
    expect(before).toBeGreaterThan(0)

    rerender(<TutorAttendancePanel alias="second" locale="en" />)
    await settle()
    expect(reads(transport)).toBe(before)
  })
})
