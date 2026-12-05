/**
 * Browser harness for the wrong-answer report panel, the page audit of `/course-authoring/report`.
 *
 * Query: `?lang=en|ar` sets the document language through the settings registry the app itself reads,
 * and `?as=item|standalone` picks whether the panel is mounted with the item id known (an item view)
 * or on the standalone route, where the learner types the id.
 *
 * The outcomes call is stubbed at `window.fetch`, so the panel is the real one answering a real shape.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ReportWrongAnswer } from '../src/components/course-authoring/ReportWrongAnswer'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const as = params.get('as') === 'standalone' ? 'standalone' : 'item'

document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'

// The settings registry stores JSON, not a raw string: a bare 'ar' reads back as the default locale.
window.localStorage.setItem('language.locale', JSON.stringify(lang))
window.localStorage.setItem('pages-active-workspace', '01JKMNPQRSTVWXYZ0123456789')

window.fetch = async () =>
  new Response(
    JSON.stringify({
      outcomes: [
        {
          report: { id: 'report-1', itemId: 'bank-item-9', state: 'accepted' },
          message:
            lang === 'ar'
              ? 'شكرًا. راجعنا العنصر وصحّحنا الإجابة المعلَّمة.'
              : 'Thank you. We checked this item and corrected its marked answer.',
        },
      ],
    }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  )

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto w-[390px] p-3">
    <ReportWrongAnswer {...(as === 'item' ? { itemId: 'bank-item-9' } : {})} />
  </div>,
)
