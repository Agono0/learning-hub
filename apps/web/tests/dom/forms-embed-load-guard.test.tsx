/**
 * The embed panel cannot save a list it never read (EMB-001 rule 4).
 *
 * `PATCH /api/forms/:id/embed` sends `origins` as the textarea's lines, and an
 * empty textarea sends an empty list. So before the read lands - and for as long
 * as a failed read leaves the panel empty - pressing Save would replace the
 * owner's allow-list with nothing, and nothing on screen would say it happened.
 * The panel holds the save until it has the settings it is editing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({
  embedFails: false,
  embedState: {} as Record<string, unknown>,
  sent: [] as { path: string; method: string; body: unknown }[],
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      if (path === '/api/forms/f1/embed') {
        if (h.embedFails) throw new Error('read failed')
        return { embed: h.embedState }
      }
      throw new Error(`unexpected read ${path}`)
    },
    apiSend: async (path: string, method: string, body: unknown) => {
      h.sent.push({ path, method, body })
      return { embed: h.embedState }
    },
  }
})

import { FormEmbedPanel } from '@/components/forms/FormEmbedPanel'

beforeEach(() => {
  h.embedFails = false
  h.embedState = {
    mode: 'restricted',
    origins: ['https://school.example'],
    hasFileUpload: false,
    embeddable: true,
    refusal: null,
    frameAncestors: "'self' https://school.example",
    snippet: null,
    singleQuestionFullLink: true,
    questions: [],
  }
  h.sent.length = 0
})

afterEach(cleanup)

describe('FormEmbedPanel holds its save until the settings arrive', () => {
  it('does not save over an allow-list it could not read', async () => {
    h.embedFails = true
    render(<FormEmbedPanel formId="f1" />)
    const save = (await screen.findByRole('button', {
      name: /Save embed settings/,
    })) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    fireEvent.click(save)
    await new Promise((r) => setTimeout(r, 20))
    expect(h.sent).toEqual([])
  })

  it('saves the origins it was shown once the read lands', async () => {
    render(<FormEmbedPanel formId="f1" />)
    const save = (await screen.findByRole('button', {
      name: /Save embed settings/,
    })) as HTMLButtonElement
    await waitFor(() => expect(save.disabled).toBe(false))
    fireEvent.click(save)
    await waitFor(() => expect(h.sent.length).toBe(1))
    expect(h.sent[0].body).toMatchObject({
      mode: 'restricted',
      origins: ['https://school.example'],
    })
  })
})
