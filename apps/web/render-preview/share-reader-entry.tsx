/**
 * Browser harness for the share reader (spec 11 PRM-100): what a visitor holding a share link sees.
 *
 * Query: `?lang=en|ar` sets the document language and direction, and `?role=viewer|commenter` picks
 * the link's role. The component is mounted with the payload the route returns, including `blocks`,
 * so the shot is the real reader with a real page shape rather than a mock of it.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import type { Translator } from '@learning-hub/core/i18n/index'
import { en as enReader } from '@learning-hub/core/i18n/catalogs/lanes/l11-share-reader'
import { ar as arReader } from '@learning-hub/core/i18n/catalogs/lanes/l11-share-reader.ar'
import { ShareReaderPage } from '../src/components/pages/ShareReader'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
const role = params.get('role') === 'commenter' ? 'commenter' : 'viewer'
const dir = lang === 'ar' ? 'rtl' : 'ltr'
document.documentElement.lang = lang
document.documentElement.dir = dir

/** The lane's own strings, with the one interpolation the reader uses. */
function translator(): Translator {
  const dict = lang === 'ar' ? { ...enReader, ...arReader } : enReader
  return {
    locale: lang,
    dir,
    t: (key: string, values?: Record<string, unknown>) => {
      const template = dict[key] ?? enReader[key] ?? key
      return values
        ? template.replace(/\{(\w+)\}/g, (_m, name: string) => String(values[name] ?? ''))
        : template
    },
    has: (key: string) => key in dict || key in enReader,
  } as unknown as Translator
}

const ar = lang === 'ar'
const title = ar ? 'خطة الأسبوع في الكيمياء' : 'Chemistry: the week ahead'
const workspaceName = ar ? 'مجموعة المذاكرة' : 'Study group'

createRoot(document.getElementById('root') as HTMLElement).render(
  <ShareReaderPage
    t={translator()}
    view={{
      title,
      workspaceName,
      direction: dir,
      role,
      capabilities: ['page.read'],
      text: [],
      blocks: [
        {
          type: 'heading',
          props: { level: 2 },
          text: ar ? 'ما نغطيه هذا الأسبوع' : 'What we cover this week',
        },
        {
          type: 'paragraph',
          text: ar
            ? 'ثلاث جلسات: تفاعلات الأكسدة والاختزال، ثم مسائل الاتزان، ثم مراجعة قصيرة يوم الخميس.'
            : 'Three sessions: redox reactions, then equilibrium problems, then a short review on Thursday.',
        },
        {
          type: 'callout',
          props: { title: ar ? 'تذكير' : 'Reminder' },
          text: ar
            ? 'أحضر الآلة الحاسبة؛ لن تُسمح بالهواتف في جلسة الخميس.'
            : 'Bring a calculator; phones are not allowed in the Thursday session.',
        },
        { type: 'heading', props: { level: 3 }, text: ar ? 'مثال محلول' : 'Worked example' },
        { type: 'code', props: { language: 'text' }, text: '2 Fe2+ + Cl2 -> 2 Fe3+ + 2 Cl-' },
        {
          type: 'quote',
          text: ar
            ? 'الاتزان ليس توقفًا، بل تساوي معدّلين.'
            : 'Equilibrium is not stillness; it is two rates agreeing.',
        },
        { type: 'divider' },
        {
          type: 'paragraph',
          text: ar
            ? 'اكتب سؤالك تحت الجلسة، وسأجيب قبل يوم الخميس.'
            : 'Post your question under the session and I will answer before Thursday.',
        },
      ],
    }}
  />,
)
