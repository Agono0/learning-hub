/**
 * The bundled sample document (spec 18/49 WLC-001). Our own text, in both languages, held as static
 * data so it opens offline and has no third party content. It carries one of each annotation type the
 * reader supports, so a first reading can try every one.
 */
export type SampleLocale = 'en' | 'ar'
export type SampleAnnotationType = 'highlight' | 'note' | 'bookmark' | 'ink'

/** The annotation types a reader can make. The sample must show each of them (rule 5). */
export const SAMPLE_ANNOTATION_TYPES: readonly SampleAnnotationType[] = [
  'highlight',
  'note',
  'bookmark',
  'ink',
]

export interface SampleBlock {
  id: string
  text: string
  /** One annotation on this block, if any. */
  annotation?: { type: SampleAnnotationType; label: string }
}

export interface SampleDocument {
  locale: SampleLocale
  title: string
  blocks: SampleBlock[]
  /** The same text as Markdown, for adding a copy to the library. */
  markdown: string
}

const EN: Omit<SampleDocument, 'markdown'> = {
  locale: 'en',
  title: 'A short sample: how reading works here',
  blocks: [
    { id: 'p1', text: 'This page is yours to mark up. Nothing you do here leaves your device.' },
    {
      id: 'p2',
      text: 'Select a sentence to highlight it, like this one, and the highlight stays with the text.',
      annotation: { type: 'highlight', label: 'Highlight' },
    },
    {
      id: 'p3',
      text: 'Add a note to a passage when you want to say why it matters.',
      annotation: { type: 'note', label: 'Note: it matters because you will forget the reason.' },
    },
    {
      id: 'p4',
      text: 'Bookmark a place to come back to. Your position is also kept for you.',
      annotation: { type: 'bookmark', label: 'Bookmark' },
    },
    {
      id: 'p5',
      text: 'Draw in the margin with a pen when a word is not enough.',
      annotation: { type: 'ink', label: 'Ink' },
    },
    { id: 'p6', text: 'Delete this sample from your library whenever you like.' },
  ],
}

const AR: Omit<SampleDocument, 'markdown'> = {
  locale: 'ar',
  title: 'عيّنة قصيرة: إزاي القراءة بتشتغل هنا',
  blocks: [
    { id: 'p1', text: 'الصفحة دي بتاعتك تعلّم عليها. مفيش حاجة بتعملها هنا بتسيب جهازك.' },
    {
      id: 'p2',
      text: 'حدّد جملة عشان تعمل لها تظليل، زي الجملة دي، والتظليل بيفضل مع النص.',
      annotation: { type: 'highlight', label: 'تظليل' },
    },
    {
      id: 'p3',
      text: 'ضيف ملاحظة على فقرة لما تحب تكتب ليه هي مهمة.',
      annotation: { type: 'note', label: 'ملاحظة: مهمة لأنك هتنسى السبب.' },
    },
    {
      id: 'p4',
      text: 'حط علامة على مكان ترجعله. مكانك كمان بيتحفظ لوحده.',
      annotation: { type: 'bookmark', label: 'علامة' },
    },
    {
      id: 'p5',
      text: 'ارسم في الهامش بالقلم لما الكلمة متكفّيش.',
      annotation: { type: 'ink', label: 'رسم' },
    },
    { id: 'p6', text: 'امسح العيّنة دي من مكتبتك في أي وقت.' },
  ],
}

function withMarkdown(doc: Omit<SampleDocument, 'markdown'>): SampleDocument {
  return {
    ...doc,
    markdown: [`# ${doc.title}`, ...doc.blocks.map((b) => b.text)].join('\n\n'),
  }
}

export function sampleDocument(locale: string): SampleDocument {
  return withMarkdown(locale === 'ar' || locale.startsWith('ar-') ? AR : EN)
}

/** Which annotation types a sample document shows. */
export function sampleAnnotationTypes(doc: SampleDocument): SampleAnnotationType[] {
  const seen = new Set<SampleAnnotationType>()
  for (const b of doc.blocks) if (b.annotation) seen.add(b.annotation.type)
  return SAMPLE_ANNOTATION_TYPES.filter((t) => seen.has(t))
}
