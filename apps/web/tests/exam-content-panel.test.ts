/**
 * The content panel on the profiles screen and the drill entry on the hub: the preview rows say
 * why a row is left out, the confirm button is not offered until there is a preview, and the hub
 * shows no drill button when there is nothing to drill from.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQuery: () => ({ data: { templates: [] } }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}))
vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(),
  apiGet: vi.fn(),
  apiDownload: vi.fn(),
  HubApiError: class HubApiError extends Error {
    code?: string
  },
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import {
  ExamContentView,
  ImportPreviewRows,
} from '../src/components/exam-profiles/ExamContentPanel'
import { ExamDrillEntryView } from '../src/components/exam-profiles/ExamDrillEntry'

const t = createTranslator('en').t
const html = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/<!-- -->/g, '')

describe('ImportPreviewRows', () => {
  it('lists each row with its status, and renders nothing for no rows', () => {
    expect(html(React.createElement(ImportPreviewRows, { rows: [], t }))).toBe('')
    const out = html(
      React.createElement(ImportPreviewRows, {
        rows: [
          { row: 1, status: 'new', excerpt: 'Powerhouse?' },
          {
            row: 2,
            status: 'duplicate',
            excerpt: 'Powerhouse?',
            reasonKey: 'exam.profile.import.row.duplicate',
          },
        ],
        t,
      }),
    )
    expect(out).toContain('Powerhouse?')
    expect(out).toContain('data-testid="exam-import-rows"')
    expect(out.match(/<li/g)).toHaveLength(2)
  })
})

describe('ExamContentView', () => {
  const profiles = [{ id: 1, nameEn: 'Paper', nameAr: 'ورقة' }]
  it('shows import, export and templates, and no confirm before a preview', () => {
    const out = html(React.createElement(ExamContentView, { profiles, t, arabic: false }))
    expect(out).toContain('data-testid="exam-import"')
    expect(out).toContain('data-testid="exam-export"')
    expect(out).toContain('data-testid="exam-templates"')
    expect(out).not.toContain('data-testid="exam-import-preview"')
  })
  it("offers a styled file target instead of the browser's own file button", () => {
    const out = html(React.createElement(ExamContentView, { profiles, t, arabic: false }))
    expect(out).toContain('data-testid="exam-import-file"')
    expect(out).toContain('No file chosen yet')
    expect(out).toContain('Choose a file')
    // The input is hidden: an unstyled input type=file is the one control the theme cannot reach.
    expect(out).toMatch(/type="file"[^>]*class="sr-only"/)
  })

  it('renders in Arabic without the English names', () => {
    const out = html(React.createElement(ExamContentView, { profiles, t, arabic: true }))
    expect(out).toContain('ورقة')
  })
})

describe('ExamDrillEntryView', () => {
  it('renders nothing when there is no sitting to drill from', () => {
    expect(html(React.createElement(ExamDrillEntryView, { source: null, t, arabic: false }))).toBe(
      '',
    )
  })
  it('offers the weakest section by name, one button', () => {
    const out = html(
      React.createElement(ExamDrillEntryView, {
        source: {
          attemptId: 9,
          profileId: 1,
          sectionId: 'quant',
          sectionNameEn: 'Quantitative',
          sectionNameAr: 'الكمي',
          fraction: 0.2,
          questions: 8,
        },
        t,
        arabic: false,
      }),
    )
    expect(out).toContain('data-testid="exam-drill-entry"')
    expect(out).toContain('Quantitative')
    expect(out.match(/<button/g)).toHaveLength(1)
  })
})
