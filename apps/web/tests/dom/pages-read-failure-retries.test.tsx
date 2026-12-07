/**
 * Two panels whose failure sentence had nothing to press (#2854 category B).
 *
 * Both drew their sentence and stopped: the reader was told the read failed and given no way to ask
 * again. The sentences stay exactly as they were; each now carries the retry beside it, and pressing
 * it runs the read.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as pagesEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'

import { AuditLogPanel } from '@/components/pages/AuditLogPanel'
import { GraphMetricsPanel } from '@/components/pages/GraphMetricsPanel'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

let auditCalls = 0
let metricsCalls = 0
let auditAnswers = false

beforeEach(() => {
  auditCalls = 0
  metricsCalls = 0
  auditAnswers = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (String(url).includes('/audit')) {
        auditCalls += 1
        return auditAnswers ? json({ entries: [] }) : json({ error: 'boom' }, 500)
      }
      metricsCalls += 1
      return json({ error: 'boom' }, 500)
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('a failed read with a retry beside it', () => {
  it('AuditLogPanel keeps its sentence and offers the retry', async () => {
    render(<AuditLogPanel workspaceId="ws-1" pageId="p1" />)
    expect(await screen.findByText(pagesEn['audit.failed']!)).toBeTruthy()
    expect(screen.getByRole('button', { name: pagesEn['audit.retry']! })).toBeTruthy()
  })

  it('AuditLogPanel runs the read again and the answered state replaces the failure', async () => {
    render(<AuditLogPanel workspaceId="ws-1" pageId="p1" />)
    await screen.findByText(pagesEn['audit.failed']!)
    auditAnswers = true
    fireEvent.click(screen.getByRole('button', { name: pagesEn['audit.retry']! }))
    await waitFor(() => expect(screen.queryByText(pagesEn['audit.failed']!)).toBeNull())
    expect(auditCalls).toBe(2)
  })

  it('GraphMetricsPanel keeps its sentence and runs the read again when pressed', async () => {
    render(<GraphMetricsPanel workspaceId="ws-1" />)
    expect(await screen.findByText(pagesEn['metrics.failed']!)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: pagesEn['metrics.retry']! }))
    await waitFor(() => expect(metricsCalls).toBe(2))
  })
})
