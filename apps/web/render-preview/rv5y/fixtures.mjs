/**
 * Fixtures for the reading surfaces (S5-RV5y), one set per language.
 *
 * Every payload here has the shape its route returns, read from the page that consumes it:
 * `/api/reading` is `LibraryPage<Source>` (app/reading/page.tsx:239), `/api/reading/<id>` is
 * `{ source, highlights, fragment }` (:270), `/api/reading/<id>/book` is `ReaderBookPayload`
 * (src/components/reading/ReaderBook.tsx:135), `/api/highlights` is the annotation list
 * (`HighlightList` `ListResponse`), and `/api/reader/highlights` is `{ highlights: LostMark[] }`
 * (ReaderLostMarks.tsx:20). The Arabic set is written in Arabic on purpose: a render whose document
 * is English cannot show whether the reader's own direction is respected.
 */

const enSources = [
  {
    id: 1,
    kind: 'epub',
    title: 'The River and Its Delta',
    url: null,
    content:
      'Rivers carry sediment downstream and build deltas where they meet the sea. The delta is the record of everything the river dropped on the way.',
    priority: 2,
    position: 62,
    positionWord: 1200,
    status: 'reading',
    addedAt: '2026-11-20T09:12:00.000Z',
    lastReadAt: '2026-12-03T21:40:00.000Z',
  },
  {
    id: 2,
    kind: 'pdf',
    title: 'Notes on Attention (2nd ed.)',
    url: null,
    content:
      'Attention is a budget, not a virtue. What you spend it on is what you remember, and what you remember is what you can think with.',
    priority: 1,
    position: 18,
    positionWord: 400,
    status: 'unread',
    addedAt: '2026-12-01T07:05:00.000Z',
    lastReadAt: null,
  },
  {
    id: 3,
    kind: 'article',
    title: 'Two Columns, One Page',
    url: 'https://example.org/two-columns',
    content:
      'A two-column page reads down the left column and then down the right. Extraction that runs across both columns scrambles the sentence.',
    priority: 0,
    position: 100,
    positionWord: 260,
    status: 'finished',
    addedAt: '2026-10-02T16:30:00.000Z',
    lastReadAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 4,
    kind: 'youtube',
    title: 'A lecture on sediment transport',
    url: 'https://www.youtube.com/watch?v=fixture',
    content: 'The current slows at the mouth of the river and the load settles out.',
    priority: 1,
    position: 0,
    positionWord: 0,
    status: 'unread',
    addedAt: '2026-12-03T11:00:00.000Z',
    lastReadAt: null,
  },
  {
    id: 5,
    kind: 'markdown',
    title: 'Field notes, 2026',
    url: null,
    content: 'Measure the bank at the same stake every year.',
    priority: 3,
    position: 44,
    positionWord: 90,
    status: 'reading',
    addedAt: '2026-11-29T06:20:00.000Z',
    lastReadAt: '2026-12-02T18:10:00.000Z',
  },
]

const arSources = [
  {
    id: 1,
    kind: 'epub',
    title: 'أيام في القاهرة',
    url: null,
    content:
      'وصل القطار إلى محطة مصر في السادسة صباحاً، وكان الضباب لا يزال معلقاً فوق النيل. حملت حقيبتي ونزلت إلى الرصيف.',
    priority: 2,
    position: 62,
    positionWord: 1200,
    status: 'reading',
    addedAt: '2026-11-20T09:12:00.000Z',
    lastReadAt: '2026-12-03T21:40:00.000Z',
  },
  {
    id: 2,
    kind: 'pdf',
    title: 'ملاحظات عن الانتباه (الطبعة الثانية)',
    url: null,
    content: 'الانتباه ميزانية لا فضيلة. ما تنفقه عليه هو ما تتذكره، وما تتذكره هو ما تفكر به.',
    priority: 1,
    position: 18,
    positionWord: 400,
    status: 'unread',
    addedAt: '2026-12-01T07:05:00.000Z',
    lastReadAt: null,
  },
  {
    id: 3,
    kind: 'article',
    title: 'عمودان في صفحة واحدة',
    url: 'https://example.org/two-columns',
    content:
      'الصفحة ذات العمودين تُقرأ نزولاً في العمود الأيسر ثم في العمود الأيمن. والاستخراج الذي يمرّ عبر العمودين يخلط الجملة.',
    priority: 0,
    position: 100,
    positionWord: 260,
    status: 'finished',
    addedAt: '2026-10-02T16:30:00.000Z',
    lastReadAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 4,
    kind: 'youtube',
    title: 'محاضرة عن نقل الرواسب',
    url: 'https://www.youtube.com/watch?v=fixture',
    content: 'يتباطأ التيار عند مصب النهر فتستقر الحمولة.',
    priority: 1,
    position: 0,
    positionWord: 0,
    status: 'unread',
    addedAt: '2026-12-03T11:00:00.000Z',
    lastReadAt: null,
  },
  {
    id: 5,
    kind: 'markdown',
    title: 'ملاحظات ميدانية، 2026',
    url: null,
    content: 'قِس الضفة عند العلامة نفسها كل عام.',
    priority: 3,
    position: 44,
    positionWord: 90,
    status: 'reading',
    addedAt: '2026-11-29T06:20:00.000Z',
    lastReadAt: '2026-12-02T18:10:00.000Z',
  },
]

const enChapters = [
  {
    ordinal: 0,
    id: 'c0',
    title: 'The river',
    markdown:
      '# The river\n\nRivers carry sediment downstream and build deltas where they meet the sea. The load is sand, silt and clay, and the river carries it at 1,200 cubic metres a second in flood.\n\nThe delta is the record of everything the river dropped on the way. A delta grows where the current slows, and its shape is the shape of the floods that made it.',
    words: 60,
  },
  {
    ordinal: 1,
    id: 'c1',
    title: 'The delta',
    markdown:
      '# The delta\n\nMeasure the bank at the same stake every year and the change is the river telling you what it carried.\n\n> The delta is a ledger, and the river writes in it every spring.',
    words: 32,
  },
  {
    ordinal: 2,
    id: 'c2',
    title: 'Field notes',
    markdown:
      '# Field notes\n\nStake 4 moved 11 metres between 2019 and 2026. The figure is small next to the flood of 1994, and large next to a year with no flood at all.',
    words: 30,
  },
]

const arChapters = [
  {
    ordinal: 0,
    id: 'c0',
    title: 'الباب الأول: الوصول',
    markdown:
      '# الباب الأول: الوصول\n\nوصل القطار إلى محطة مصر في السادسة صباحاً، وكان الضباب لا يزال معلقاً فوق النيل. حملت حقيبتي ونزلت إلى الرصيف، حيث كان الباعة يفتحون عرباتهم واحدة بعد الأخرى.\n\nكان في يدي دفتر صغير كتبت فيه ملاحظات الرحلة قبل أن أسافر: أسماء الشوارع التي قرأت عنها، ومقاهٍ قال لي عنها صديق قديم إنها لم تتغير منذ ثلاثين عاماً[^n1].',
    words: 60,
  },
  {
    ordinal: 1,
    id: 'c1',
    title: 'الباب الثاني: أسماء الشوارع',
    markdown:
      '# الباب الثاني: أسماء الشوارع\n\nفي القاهرة ثلاثة أسماء لكل شارع: اسمه الرسمي على اللوحة، والاسم الذي يعرفه به أهل الحي، والاسم الذي يظهر في خرائط الهواتف.\n\n> المدن لا تحفظ أسماءها في اللوحات، بل في أفواه الناس الذين يمشون فيها كل يوم.\n\nزرت مقهى «الندى» في 3 مارس 2026، وكان قد أغلق عام 2009 ثم أُعيد افتتاحه باسم آخر.',
    words: 55,
  },
  {
    ordinal: 2,
    id: 'c2',
    title: 'الباب الثالث: الرجوع',
    markdown:
      '# الباب الثالث: الرجوع\n\nعدت إلى المحطة في السابعة مساءً، والقطار متأخر 20 دقيقة. جلست على حقيبة صغيرة وكتبت في الدفتر سطراً واحداً: الغياب يعيد الأشياء أصغر مما كانت.',
    words: 30,
  },
]

const enHighlights = [
  {
    id: 101,
    sourceId: 1,
    sourceTitle: 'The River and Its Delta',
    sourceUrl: null,
    sourceAddedAt: '2026-11-20T09:12:00.000Z',
    sourceLastReadAt: '2026-12-03T21:40:00.000Z',
    text: 'The delta is the record of everything the river dropped on the way.',
    note: 'Compare with the ledger metaphor in chapter 2.',
    triaged: 1,
    cardId: 77,
    createdAt: '2026-11-25T19:02:00.000Z',
  },
  {
    id: 102,
    sourceId: 1,
    sourceTitle: 'The River and Its Delta',
    sourceUrl: null,
    sourceAddedAt: '2026-11-20T09:12:00.000Z',
    sourceLastReadAt: '2026-12-03T21:40:00.000Z',
    text: 'A delta grows where the current slows, and its shape is the shape of the floods that made it.',
    note: null,
    triaged: 0,
    cardId: null,
    createdAt: '2026-11-26T08:15:00.000Z',
  },
  {
    id: 103,
    sourceId: 2,
    sourceTitle: 'Notes on Attention (2nd ed.)',
    sourceUrl: null,
    sourceAddedAt: '2026-12-01T07:05:00.000Z',
    sourceLastReadAt: null,
    text: 'Attention is a budget, not a virtue.',
    note: 'Worth a card: the budget framing.',
    triaged: 1,
    cardId: null,
    createdAt: '2026-12-02T22:31:00.000Z',
  },
  {
    id: 104,
    sourceId: 3,
    sourceTitle: 'Two Columns, One Page',
    sourceUrl: 'https://example.org/two-columns',
    sourceAddedAt: '2026-10-02T16:30:00.000Z',
    sourceLastReadAt: '2026-11-28T08:00:00.000Z',
    text: 'Extraction that runs across both columns scrambles the sentence.',
    note: null,
    triaged: 2,
    cardId: null,
    createdAt: '2026-11-28T08:05:00.000Z',
  },
]

const arHighlights = [
  {
    id: 101,
    sourceId: 1,
    sourceTitle: 'أيام في القاهرة',
    sourceUrl: null,
    sourceAddedAt: '2026-11-20T09:12:00.000Z',
    sourceLastReadAt: '2026-12-03T21:40:00.000Z',
    text: 'الغياب يعيد الأشياء أصغر مما كانت.',
    note: 'هذه الجملة تستحق بطاقة: صياغة قابلة للنقل إلى موقف آخر.',
    triaged: 1,
    cardId: 77,
    createdAt: '2026-11-25T19:02:00.000Z',
  },
  {
    id: 102,
    sourceId: 1,
    sourceTitle: 'أيام في القاهرة',
    sourceUrl: null,
    sourceAddedAt: '2026-11-20T09:12:00.000Z',
    sourceLastReadAt: '2026-12-03T21:40:00.000Z',
    text: 'المدن لا تحفظ أسماءها في اللوحات، بل في أفواه الناس.',
    note: null,
    triaged: 0,
    cardId: null,
    createdAt: '2026-11-26T08:15:00.000Z',
  },
  {
    id: 103,
    sourceId: 2,
    sourceTitle: 'ملاحظات عن الانتباه (الطبعة الثانية)',
    sourceUrl: null,
    sourceAddedAt: '2026-12-01T07:05:00.000Z',
    sourceLastReadAt: null,
    text: 'الانتباه ميزانية لا فضيلة.',
    note: 'قارن مع «الميزانية» في الكتاب الثاني، ص. 42.',
    triaged: 1,
    cardId: null,
    createdAt: '2026-12-02T22:31:00.000Z',
  },
  {
    id: 104,
    sourceId: 3,
    sourceTitle: 'عمودان في صفحة واحدة',
    sourceUrl: 'https://example.org/two-columns',
    sourceAddedAt: '2026-10-02T16:30:00.000Z',
    sourceLastReadAt: '2026-11-28T08:00:00.000Z',
    text: 'الاستخراج الذي يمرّ عبر العمودين يخلط الجملة.',
    note: null,
    triaged: 2,
    cardId: null,
    createdAt: '2026-11-28T08:05:00.000Z',
  },
]

function counts(rows) {
  const state = { new: 0, kept: 0, discarded: 0 }
  for (const r of rows) {
    if (r.triaged === 1) state.kept += 1
    else if (r.triaged === 2) state.discarded += 1
    else state.new += 1
  }
  const linked = rows.filter((r) => r.cardId !== null).length
  return { total: rows.length, state, card: { linked, unlinked: rows.length - linked } }
}

function book(locale) {
  const ar = locale === 'ar'
  const chapters = ar ? arChapters : enChapters
  return {
    sourceId: 1,
    book: {
      title: ar ? 'أيام في القاهرة' : 'The River and Its Delta',
      author: ar ? 'كاتب مصري' : 'A. Fixture',
      direction: ar ? 'rtl' : 'ltr',
      detectedDirection: ar ? 'rtl' : 'ltr',
      directionPreference: 'auto',
      words: chapters.reduce((n, c) => n + c.words, 0),
      skipped: 0,
      chapters,
      toc: chapters.map((c) => ({ ordinal: c.ordinal, title: c.title, depth: 0 })),
    },
    position: {
      ordinal: 0,
      charOffset: 120,
      percent: 34,
      device: 'laptop',
      updatedAt: '2026-12-03T21:40:00.000Z',
    },
    settings: { fontId: 'noto-naskh-arabic', sizeLevel: 3, lineHeight: 1.8, direction: 'auto' },
    layout: 'reflow',
    pages: [],
  }
}

/** Every path the four surfaces read, per language. */
export function fixturesFor(locale) {
  const ar = locale === 'ar'
  const sources = ar ? arSources : enSources
  const highlights = ar ? arHighlights : enHighlights
  return {
    '/api/focus/max': { ok: true, lock: null },
    '/api/reading': { sources, hasMore: false, nextOffset: null, total: sources.length },
    '/api/reading/1': { source: sources[0], highlights, fragment: { text: sources[0].content } },
    '/api/reading/2': { source: sources[1], highlights, fragment: { text: sources[1].content } },
    '/api/reading/3': { source: sources[2], highlights, fragment: { text: sources[2].content } },
    '/api/reading/1/book': book(locale),
    '/api/reading/1/search': { hits: [] },
    '/api/reading/highlights': {
      resurface: highlights.slice(0, 2).map((h) => ({ ...h, sourceTitle: h.sourceTitle })),
      highlights,
      counts: counts(highlights),
      total: highlights.length,
    },
    '/api/reading/trash': { sources: [] },
    '/api/reading/exposure': {
      tokens: [],
      cards: [],
      coverage: [],
      coverageAnalysis: { coveragePercent: 86, zone: 'optimal' },
      limit: 40,
    },
    '/api/reading/sq3r': {
      ok: true,
      session: { questions: [], reciteNotes: '', completedSteps: [] },
    },
    '/api/highlights': { highlights, counts: counts(highlights), total: highlights.length },
    '/api/highlights/search': { hits: [] },
    '/api/reader/highlights': {
      highlights: [
        {
          key: 'm1',
          quote: ar ? 'ثلاثين عاماً' : 'thirty years',
          status: 'detached',
          note: ar ? 'الهامش الأصلي على اسم المقهى.' : 'The original margin note on the cafe name.',
        },
      ],
    },
    '/api/cards': { cards: [] },
    '/api/decks': { decks: [] },
    '/api/workload': { overdueCount: 0 },
  }
}
