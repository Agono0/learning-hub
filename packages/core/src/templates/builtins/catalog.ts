/**
 * Built-in starter templates (spec 04 PGS-124 rule 1 and 2; spec 03 DBS-081 rule 2).
 *
 * The gallery promises "built in, personal and imported templates", and a page created from a
 * starter is meant to arrive with the sections a learner would otherwise build by hand. Until this
 * file, the flag existed and the data did not: `page_templates.builtIn` was always false, so a new
 * workspace opened the gallery on "No templates yet" and every new page was a title with an empty
 * body.
 *
 * The content is static data, in English and in Arabic, with no artwork and no links out. Each body
 * names its variables as `{{topic}}`, `{{course}}` and `{{date}}`; none is required, so a starter
 * always creates a page in one action and the placeholders stay visible until the learner types.
 * `date` is filled with today's local date at creation (see `starterValues` in `./index`).
 *
 * Bodies are markdown, so they go through the same block import as a hand written page: headings,
 * checklists and tables all land as real blocks.
 */
import type { TemplateVariable } from '../variables'

/** One language's copy of a starter. */
export interface BuiltInTemplateText {
  title: string
  description: string
  body: string
}

/** A starter the app ships with. Never stored, never editable, never deletable. */
export interface BuiltInTemplate {
  /** Always prefixed `builtin:`, so a stored template id can never collide with one. */
  id: string
  /** The stored category field: one or more of the fixed gallery categories, comma separated. */
  category: string
  /** The variables the body uses. Declared so the create form has a type and a prompt for each. */
  variables: TemplateVariable[]
  en: BuiltInTemplateText
  ar: BuiltInTemplateText
}

/** The variables every starter shares: a name for the thing, the course it belongs to, a date. */
const VARIABLES: TemplateVariable[] = [
  { name: 'topic', type: 'text', prompt: 'Topic', default: '' },
  { name: 'course', type: 'text', prompt: 'Course', default: '' },
  { name: 'date', type: 'date', prompt: 'Date', default: '' },
]

export const BUILT_IN_TEMPLATES: readonly BuiltInTemplate[] = [
  {
    id: 'builtin:cornell-note',
    category: 'study',
    variables: VARIABLES,
    en: {
      title: 'Cornell note',
      description: 'Cues, notes and a summary you write from memory, plus the review steps.',
      body: `# {{topic}}

**Course:** {{course}} · **Date:** {{date}}

## Cues
Write a question for each idea after the lecture, never during it.

-
-

## Notes
One idea per line. Skip nothing that was said twice.

-
-

## Summary
Close the notes first, then write the main idea from memory in two sentences.

>

## Recall
- [ ] Cover the notes and answer every cue from memory
- [ ] Turn the two hardest cues into cards
- [ ] Re-read the summary tomorrow before anything new
`,
    },
    ar: {
      title: 'ملاحظة كورنيل',
      description: 'أسئلة استدعاء وملاحظات وخلاصة تكتبها من الذاكرة، مع خطوات المراجعة.',
      body: `# {{topic}}

**المقرر:** {{course}} · **التاريخ:** {{date}}

## أسئلة الاستدعاء
اكتب سؤالاً لكل فكرة بعد المحاضرة، لا أثناءها.

-
-

## الملاحظات
فكرة واحدة في كل سطر. ما قيل مرتين لا تخطَّه.

-
-

## الخلاصة
أغلق الملاحظات أولاً، ثم اكتب الفكرة الأساسية من الذاكرة في جملتين.

>

## المراجعة
- [ ] غطِّ الملاحظات وأجب عن كل سؤال من الذاكرة
- [ ] حوِّل أصعب سؤالين إلى بطاقات
- [ ] أعد قراءة الخلاصة غداً قبل أي شيء جديد
`,
    },
  },
  {
    id: 'builtin:lecture-capture',
    category: 'study',
    variables: VARIABLES,
    en: {
      title: 'Lecture capture',
      description:
        'Before, during and after a lecture, with the follow-up work that makes it stick.',
      body: `# {{topic}} — lecture

**Course:** {{course}} · **Date:** {{date}}

## Before
- [ ] Skim the reading so the words are familiar
- [ ] One question I expect the lecture to answer:

## During
One idea per line, and the cue column stays empty until the lecture ends.

| Cue | What was said |
| --- | --- |
|  |  |
|  |  |

## After, within a day
- [ ] Say the lecture out loud in sixty seconds
- [ ] Fill every cue with a question
- [ ] Make cards for the ideas I could not explain
- [ ] The one thing I still do not understand:
`,
    },
    ar: {
      title: 'تدوين المحاضرة',
      description: 'قبل المحاضرة وأثناءها وبعدها، مع العمل اللاحق الذي يثبّت المادة.',
      body: `# {{topic}} — محاضرة

**المقرر:** {{course}} · **التاريخ:** {{date}}

## قبل المحاضرة
- [ ] تصفّح القراءة حتى تألف المصطلحات
- [ ] سؤال واحد أتوقع أن تجيب عنه المحاضرة:

## أثناء المحاضرة
فكرة واحدة في كل سطر، ويبقى عمود السؤال فارغاً حتى تنتهي المحاضرة.

| سؤال | ما قيل |
| --- | --- |
|  |  |
|  |  |

## بعد المحاضرة، خلال يوم
- [ ] اشرح المحاضرة بصوت عالٍ في ستين ثانية
- [ ] اكتب سؤالاً لكل فكرة
- [ ] اصنع بطاقات للأفكار التي لم أستطع شرحها
- [ ] الشيء الوحيد الذي ما زلت لا أفهمه:
`,
    },
  },
  {
    id: 'builtin:course-hub',
    category: 'courses',
    variables: VARIABLES,
    en: {
      title: 'Course hub',
      description: 'One page per course: why, syllabus, key terms, practice and the next action.',
      body: `# {{course}}

## Why this course
What changes for me when I can do this?

## Syllabus
- [ ] Module 1
- [ ] Module 2
- [ ] Module 3

## Key terms
| Term | In my own words | Card made? |
| --- | --- | --- |
|  |  |  |

## Practice
Link the problem sets and past papers here as they arrive.

## Next action
The smallest thing I can do in ten minutes:

## Review log
| Date | What I reviewed | What still felt shaky |
| --- | --- | --- |
| {{date}} |  |  |
`,
    },
    ar: {
      title: 'صفحة المقرر',
      description: 'صفحة واحدة لكل مقرر: السبب والمنهج والمصطلحات والتدريب والخطوة التالية.',
      body: `# {{course}}

## لماذا هذا المقرر
ما الذي سيتغير عندي حين أستطيع فعل هذا؟

## المنهج
- [ ] الوحدة 1
- [ ] الوحدة 2
- [ ] الوحدة 3

## المصطلحات الأساسية
| المصطلح | بكلماتي | بطاقة أُنشئت؟ |
| --- | --- | --- |
|  |  |  |

## التدريب
أضف روابط المسائل والامتحانات السابقة هنا حين تصل.

## الخطوة التالية
أصغر شيء أستطيع فعله في عشر دقائق:

## سجل المراجعة
| التاريخ | ما راجعته | ما لم يثبت بعد |
| --- | --- | --- |
| {{date}} |  |  |
`,
    },
  },
  {
    id: 'builtin:exam-plan',
    category: 'exam-prep',
    variables: VARIABLES,
    en: {
      title: 'Exam plan',
      description: 'What is examined, weakest topics first, a weekly plan and a past-paper log.',
      body: `# {{course}} — exam plan

**Exam date:** {{date}}

## What is actually examined
The topics the exam can ask about, not the whole syllabus.

-

## Weakest first
| Topic | Confidence (1 to 5) | Next study block |
| --- | --- | --- |
|  |  |  |

## Weekly plan
| Week | Focus | Cards to clear | Past paper |
| --- | --- | --- | --- |
| 1 |  |  |  |

## Past papers
| Date | Paper | Score | What cost me marks |
| --- | --- | --- | --- |
|  |  |  |  |

## Two days before
- [ ] Reviews and sleep only, no new material
- [ ] Re-read the "what cost me marks" column
`,
    },
    ar: {
      title: 'خطة الامتحان',
      description: 'ما يُسأل عنه فعلاً، والأضعف أولاً، وخطة أسبوعية وسجل للامتحانات السابقة.',
      body: `# {{course}} — خطة الامتحان

**موعد الامتحان:** {{date}}

## ما يُسأل عنه فعلاً
الموضوعات التي يمكن أن يأتي عنها الامتحان، لا المنهج كله.

-

## الأضعف أولاً
| الموضوع | الثقة (1 إلى 5) | جلسة الدراسة التالية |
| --- | --- | --- |
|  |  |  |

## الخطة الأسبوعية
| الأسبوع | التركيز | بطاقات يجب إتمامها | امتحان سابق |
| --- | --- | --- | --- |
| 1 |  |  |  |

## الامتحانات السابقة
| التاريخ | الورقة | الدرجة | ما أضاع الدرجات |
| --- | --- | --- | --- |
|  |  |  |  |

## قبل الامتحان بيومين
- [ ] مراجعة ونوم فقط، لا مادة جديدة
- [ ] أعد قراءة عمود «ما أضاع الدرجات»
`,
    },
  },
  {
    id: 'builtin:reading-note',
    category: 'reading',
    variables: VARIABLES,
    en: {
      title: 'Reading note',
      description:
        'The claim, the evidence, where you disagree, and the questions to recall it by.',
      body: `# {{topic}}

**Source:**
**Read on:** {{date}}

## The claim
In one sentence, what does this source argue?

## The evidence it gives
-

## Where I disagree
The strongest objection I can make:

## What it changes for me
- [ ] One idea to keep:
- [ ] One idea to test against my own experience:

## Recall questions
1.
2.
3.
`,
    },
    ar: {
      title: 'ملاحظة قراءة',
      description: 'الدعوى والأدلة وأين تخالف، والأسئلة التي تطرحها عليك لاحقاً.',
      body: `# {{topic}}

**المصدر:**
**تاريخ القراءة:** {{date}}

## الدعوى
بجملة واحدة: ما الذي يزعمه هذا المصدر؟

## الأدلة التي يقدمها
-

## أين أخالف
أقوى اعتراض أستطيع صياغته:

## ما الذي يغيّره عندي
- [ ] فكرة أحتفظ بها:
- [ ] فكرة أختبرها بتجارتي:

## أسئلة الاستدعاء
1.
2.
3.
`,
    },
  },
  {
    id: 'builtin:weekly-review',
    category: 'planning',
    variables: VARIABLES,
    en: {
      title: 'Weekly review',
      description: 'What you did, what moved, what stalled, and the three things for next week.',
      body: `# Week of {{date}}

## What I actually did
| Day | Study | Minutes |
| --- | --- | --- |
|  |  |  |

## What moved
The one thing that is better than last week:

## What stalled
What I avoided, and the smallest first step back into it:

## Cards and reviews
- Due now:
- Cards to rewrite:

## Next week
Three things, no more:
1.
2.
3.

## One question to answer next week
`,
    },
    ar: {
      title: 'مراجعة الأسبوع',
      description: 'ما فعلته وما تحرّك وما تعطّل، وثلاثة أشياء للأسبوع القادم.',
      body: `# أسبوع {{date}}

## ما فعلته فعلاً
| اليوم | الدراسة | الدقائق |
| --- | --- | --- |
|  |  |  |

## ما تحرّك
الشيء الواحد الذي صار أفضل من الأسبوع الماضي:

## ما تعطّل
ما تجنّبته، وأصغر خطوة للعودة إليه:

## البطاقات والمراجعات
- المستحق الآن:
- بطاقات تحتاج إعادة صياغة:

## الأسبوع القادم
ثلاثة أشياء، لا أكثر:
1.
2.
3.

## سؤال واحد أجيب عنه الأسبوع القادم
`,
    },
  },
]
