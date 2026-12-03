/**
 * Message keys owned by lane A16 for conversion fidelity (spec 17.09). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.conversion.loss.link': 'links kept as text only',
  'capture.conversion.loss.image': 'images not saved',
  'capture.conversion.loss.table': 'tables flattened',
  'capture.conversion.loss.tableHeaderGuess': 'tables that had to guess their header',
  'capture.conversion.loss.tableSpan': 'merged cells repeated',
  'capture.conversion.loss.tableTooLarge': 'tables kept as plain lines',
  'capture.conversion.loss.nestedTable': 'tables inside tables flattened',
  'capture.conversion.loss.orderedList': 'numbered lists turned into bullets',
  'capture.conversion.loss.nestedList': 'nested lists flattened',
  'capture.conversion.loss.listStyle': 'lettered lists renumbered',
  'capture.conversion.loss.listDepth': 'deeply nested lists flattened',
  'capture.conversion.loss.footnote': 'footnotes dropped',
  'capture.conversion.loss.math': 'formulas dropped',
  'capture.conversion.loss.video': 'embedded video dropped',
  'capture.conversion.loss.unknownTag': 'parts of the page not understood',
  'capture.conversion.loss.largeCode': 'very large code blocks',
  'capture.conversion.convertedFully': 'This page converted fully.',
  'capture.conversion.openSource': 'Open the saved source',
  'capture.conversion.noSnapshot': 'No saved source was kept for this item.',
  'capture.conversion.snapshotGone':
    'The saved source is gone, so this item cannot be converted again.',
  'capture.conversion.editedRefused':
    'You edited this item, so it is not converted again. Your text stays as you wrote it.',
  'capture.conversion.reconverted': 'Converted again with the newer converter.',
}

export const ar: Record<string, string> = {
  'capture.conversion.loss.link': 'روابط حُفظت كنص فقط',
  'capture.conversion.loss.image': 'صور لم تُحفظ',
  'capture.conversion.loss.table': 'جداول سُوّيت نصًا',
  'capture.conversion.loss.tableHeaderGuess': 'جداول خُمّن عنوانها',
  'capture.conversion.loss.tableSpan': 'خلايا مدمجة تكرّر نصها',
  'capture.conversion.loss.tableTooLarge': 'جداول حُفظت كأسطر عادية',
  'capture.conversion.loss.nestedTable': 'جداول داخل جداول سُوّيت',
  'capture.conversion.loss.orderedList': 'قوائم مرقّمة صارت نقاطًا',
  'capture.conversion.loss.nestedList': 'قوائم متداخلة سُوّيت',
  'capture.conversion.loss.listStyle': 'قوائم حرفية أُعيد ترقيمها',
  'capture.conversion.loss.listDepth': 'قوائم شديدة التداخل سُوّيت',
  'capture.conversion.loss.footnote': 'حواشٍ سقطت',
  'capture.conversion.loss.math': 'معادلات سقطت',
  'capture.conversion.loss.video': 'فيديو مضمّن سقط',
  'capture.conversion.loss.unknownTag': 'أجزاء من الصفحة لم تُفهم',
  'capture.conversion.loss.largeCode': 'كتل شيفرة كبيرة جدًا',
  'capture.conversion.convertedFully': 'حُوّلت هذه الصفحة بالكامل.',
  'capture.conversion.openSource': 'افتح المصدر المحفوظ',
  'capture.conversion.noSnapshot': 'لم يُحفظ مصدر لهذا العنصر.',
  'capture.conversion.snapshotGone':
    'المصدر المحفوظ لم يعد موجودًا، فلا يمكن تحويل هذا العنصر مرة أخرى.',
  'capture.conversion.editedRefused': 'حرّرت هذا العنصر، فلا يُحوّل مرة أخرى. نصّك يبقى كما كتبته.',
  'capture.conversion.reconverted': 'حُوّل مرة أخرى بالمحوّل الأحدث.',
}
