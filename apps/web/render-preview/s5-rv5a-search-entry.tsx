/**
 * Browser harness for the reader's find-in-document panel (spec 18/15 TLR-004, slice S5-RV5A).
 *
 * Mounts the real `DocTextSearch` with the real translator and a stubbed search answer, so the shots show
 * the shipped copy in both locales and both directions. State comes from the query string:
 *   ?locale=ar|en        interface language and direction
 *   ?state=mixed         native and recognized hits over three pages (default)
 *   ?state=scan          a document with no text yet
 *   ?state=none          a query nothing matches
 * Below the panel a stand-in for the page reports the last jump, so a shot shows what the click did.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createAppTranslator } from '@/lib/app-translator'
import { ar } from '@learning-hub/core/i18n/catalogs/ar'
import { registerCatalog } from '@learning-hub/core/i18n/catalogs/registry'
import { ar as arTextSearch } from '@learning-hub/core/i18n/catalogs/lanes/s5-rv5a-textsearch.ar'
import { ar as arOcrLayer } from '@learning-hub/core/i18n/catalogs/lanes/l18-ocr-text-layer.ar'
import {
import { harnessLocale } from './harness-locale'
  DocTextSearch,
  type TextSearchJump,
  type TextSearchResponse,
} from '@/components/reading/DocTextSearch'

const params = new URLSearchParams(window.location.search)
const locale = harnessLocale()
const state = params.get('state') ?? 'mixed'
registerCatalog('ar', { ...ar, ...arTextSearch, ...arOcrLayer })
document.documentElement.classList.toggle('dark', params.get('theme') === 'dark')
document.documentElement.lang = locale
document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'

// The match is the first occurrence of `word` in the line, so the marked span is always the word itself.
const hit = (
  kind: 'native' | 'recognized',
  context: string,
  word: string,
  offset: number,
  band?: 'high' | 'medium' | 'low',
) => ({
  kind,
  context,
  matchStart: context.indexOf(word),
  matchLength: word.length,
  offset,
  box: null,
  ...(band ? { band, noteKey: 'read.ocr.note.recognized' } : {}),
})

const en = {
  q: 'membrane',
  groups: [
    {
      page: 2,
      count: 2,
      hits: [
        hit(
          'native',
          'The cell membrane separates the inside of the cell from its surroundings.',
          'membrane',
          9,
        ),
        hit('native', 'A membrane protein can span the whole lipid bilayer.', 'membrane', 120),
      ],
    },
    {
      page: 5,
      count: 1,
      hits: [
        hit(
          'recognized',
          'Plasma membrane transport, handwritten lecture notes',
          'membrane',
          7,
          'medium',
        ),
      ],
    },
    {
      page: 9,
      count: 1,
      hits: [
        hit('recognized', 'membrane potential at rest is about -70 mV', 'membrane', 301, 'low'),
      ],
    },
  ],
}
const arabic = {
  q: 'الخلية',
  groups: [
    {
      page: 2,
      count: 2,
      hits: [
        hit('native', 'تفصل غشاء الخلية داخل الخلية عن محيطها وتنظم ما يدخل إليها.', 'الخلية', 10),
        hit('native', 'تحتوي الخلية على النواة والعضيات الدقيقة.', 'الخلية', 120),
      ],
    },
    {
      page: 5,
      count: 1,
      hits: [
        hit(
          'recognized',
          'نقل المواد عبر غشاء الخلية، ملاحظات المحاضرة بخط اليد',
          'الخلية',
          18,
          'medium',
        ),
      ],
    },
  ],
}
const sample = locale === 'ar' ? arabic : en

const respond = async (_id: number, _q: string): Promise<TextSearchResponse> => {
  if (state === 'scan') return { status: 'no-text-yet', total: 0, stalePages: [], groups: [] }
  if (state === 'none') return { status: 'ok', total: 0, stalePages: [], groups: [] }
  const total = sample.groups.reduce((n, g) => n + g.count, 0)
  return { status: 'ok', total, stalePages: state === 'stale' ? [4] : [], groups: sample.groups }
}

function Frame() {
  const t = createAppTranslator(locale, 'auto').t
  const [jump, setJump] = React.useState<TextSearchJump | null>(null)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3 p-4" data-testid="harness-frame">
      <DocTextSearch
        documentId={1}
        t={t}
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        onJump={setJump}
        fetchSearch={respond}
      />
      <p className="rounded border p-2 text-sm" data-testid="harness-jump">
        {jump ? `page ${jump.page}, offset ${jump.offset}, length ${jump.length}` : 'no jump yet'}
      </p>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<Frame />)
