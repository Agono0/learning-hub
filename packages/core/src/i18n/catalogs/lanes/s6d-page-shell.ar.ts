/**
 * Slice S6-D, the page shell: the Arabic map. Placeholders and plural categories match the English
 * file, and the sentence order is the Arabic one rather than a word-for-word copy.
 */
export const ar: Record<string, string> = {
  's6d.change.title': 'تغيّر منذ آخر زيارة',
  's6d.change.view': 'اعرض ما تغيّر',
  's6d.change.dismiss': 'إخفاء',
  's6d.change.unknownCount': 'تغيّرت هذه الصفحة منذ آخر زيارة لها.',
  's6d.change.floor': 'لم تُحسب بعض النسخ الأقدم.',

  's6d.bulk.selected':
    '{count, plural, zero {لا صفحات محددة} one {صفحة واحدة محددة} two {صفحتان محددتان} few {# صفحات محددة} many {# صفحة محددة} other {# صفحة محددة}}',
  's6d.bulk.announce':
    '{count, plural, zero {لا صفحات محددة} one {صفحة واحدة محددة} two {صفحتان محددتان} few {# صفحات محددة} many {# صفحة محددة} other {# صفحة محددة}}',
  's6d.bulk.selectRow': 'تحديد',
  's6d.bulk.clear': 'إلغاء التحديد',
  's6d.bulk.includeChildren': 'تضمين الصفحات الفرعية',
  's6d.bulk.move': 'نقل',
  's6d.bulk.trash': 'إلى المهملات',
  's6d.bulk.archive': 'أرشفة',
  's6d.bulk.restore': 'استعادة',
  's6d.bulk.skipped':
    '{count, plural, zero {لن تُتجاوز أي صفحة} one {ستُتجاوز صفحة واحدة} two {ستُتجاوز صفحتان} few {ستُتجاوز # صفحات} many {ستُتجاوز # صفحة} other {ستُتجاوز # صفحة}}',
  's6d.bulk.reason.target-in-selection': 'الوجهة داخل التحديد',
  's6d.bulk.reason.locked-target': 'الوجهة مقفلة',
  's6d.bulk.reason.held': 'معلّقة بانتظار موافقة',
  's6d.bulk.reason.comment-only': 'يمكنك التعليق فقط',
  's6d.bulk.reason.no-access': 'لا يمكنك تعديلها',
  's6d.bulk.reason.missing': 'لم تعد موجودة',
  's6d.bulk.limit': 'تقدر تختار لحد {limit, plural, zero {صفر صفحات} one {صفحة واحدة} two {صفحتين} few {# صفحات} many {# صفحة} other {# صفحة}}.',
  's6d.bulk.job': 'تُنفَّذ هذه العملية كمهمة، مع شريط تقدم وزر إلغاء.',
  's6d.bulk.confirmTitle':
    '{count, plural, zero {{action} # صفحات؟} one {{action} صفحة واحدة؟} two {{action} صفحتين؟} few {{action} # صفحات؟} many {{action} # صفحة؟} other {{action} # صفحة؟}}',
  's6d.bulk.confirmTyped': 'اكتب {word} للتأكيد',
  's6d.bulk.externalLinked':
    '{count, plural, zero {لا شيء منها مرتبط من صفحة أخرى} one {واحدة منها مرتبطة من صفحة أخرى} two {اثنتان منها مرتبطتان من صفحات أخرى} few {# منها مرتبطة من صفحات أخرى} many {# منها مرتبطة من صفحات أخرى} other {# منها مرتبطة من صفحات أخرى}}',
  's6d.bulk.done':
    '{count, plural, zero {لم يُنفَّذ الإجراء على أي صفحة.} one {تم تنفيذ الإجراء على صفحة واحدة.} two {تم تنفيذ الإجراء على صفحتين.} few {تم تنفيذ الإجراء على # صفحات.} many {تم تنفيذ الإجراء على # صفحة.} other {تم تنفيذ الإجراء على # صفحة.}}',
  's6d.bulk.undo': 'تراجع',
  's6d.bulk.undoWindow':
    'التراجع متاح {minutes, plural, zero {صفر دقائق} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  's6d.bulk.none': 'حدّد صفحات لتنفّذ عليها إجراءً واحدًا',
  's6d.bulk.failed': 'فشل الإجراء الجماعي.',
  's6d.bulk.needsConfirm': 'هذا العدد من الصفحات يحتاج كتابة العدد قبل التنفيذ. لم يتغيّر شيء.',
  's6d.bulk.confirmMismatch': 'العدد المكتوب لا يطابق العدد المطلوب. لم يتغيّر شيء.',
  's6d.bulk.targetInSelection': 'لا يمكن نقل صفحة إلى داخل نفسها. اختر مكاناً آخر.',

  's6d.surgery.open': 'دمج هذه الصفحة أو تقسيمها',
  's6d.surgery.close': 'إغلاق',
  's6d.surgery.failed': 'لم يكتمل الطلب، ولم يتغيّر شيء.',
  's6d.surgery.refused.unknown': 'لا يمكن تنفيذ ذلك على هذه الصفحة.',
  's6d.surgery.title': 'أدوات الصفحة',
  's6d.merge.title': 'دمج الصفحات',
  's6d.merge.source': 'ادمج هذه الصفحة في',
  's6d.merge.target': 'اختر الصفحة التي تُدمج فيها',
  's6d.merge.preview': 'معاينة',
  's6d.merge.combined':
    '{count, plural, zero {لن تنتقل أي كتلة إلى الصفحة الهدف} one {ستنتقل كتلة واحدة إلى الصفحة الهدف} two {ستنتقل كتلتان إلى الصفحة الهدف} few {ستنتقل # كتل إلى الصفحة الهدف} many {ستنتقل # كتلة إلى الصفحة الهدف} other {ستنتقل # كتلة إلى الصفحة الهدف}}',
  's6d.merge.conflicts':
    '{count, plural, zero {لا خصائص مختلفة} one {خاصية واحدة مختلفة} two {خاصيتان مختلفتان} few {# خصائص مختلفة} many {# خاصية مختلفة} other {# خاصية مختلفة}}',
  's6d.merge.conflictRow': '{key}: هنا {target}، وهناك {source}',
  's6d.merge.keepStub': 'اترك ملاحظة في مكان هذه الصفحة',
  's6d.merge.commit': 'دمج',
  's6d.merge.done': 'دُمجت في {title}',
  's6d.merge.refused.same-note': 'لا تُدمج الصفحة في نفسها.',
  's6d.merge.refused.locked-target': 'الصفحة الهدف مقفلة.',
  's6d.merge.refused.locked-source': 'هذه الصفحة مقفلة.',
  's6d.split.title': 'التقسيم حسب العناوين',
  's6d.split.level': 'التقسيم عند مستوى العنوان {level}',
  's6d.split.preview':
    '{count, plural, zero {لن تُنشأ أي صفحة} one {ستُنشأ صفحة واحدة} two {ستُنشأ صفحتان} few {ستُنشأ # صفحات} many {ستُنشأ # صفحة} other {ستُنشأ # صفحة}}',
  's6d.split.commit': 'تقسيم',
  's6d.split.done':
    '{count, plural, zero {لم تُنشأ أي صفحة} one {أُنشئت صفحة واحدة} two {أُنشئت صفحتان} few {أُنشئت # صفحات} many {أُنشئت # صفحة} other {أُنشئت # صفحة}}',
  's6d.split.refused.no-sections': 'لا يوجد عنوان بهذا المستوى.',
  's6d.split.refused.too-many-sections':
    '{max, plural, zero {سيُنشئ ذلك أكثر من # صفحة.} one {سيُنشئ ذلك أكثر من صفحة واحدة.} two {سيُنشئ ذلك أكثر من صفحتين.} few {سيُنشئ ذلك أكثر من # صفحات.} many {سيُنشئ ذلك أكثر من # صفحة.} other {سيُنشئ ذلك أكثر من # صفحة.}}',
  's6d.extract.title': 'استخراج التحديد',
  's6d.extract.mode.link': 'استبدله برابط',
  's6d.extract.mode.embed': 'استبدله بتضمين',
  's6d.extract.commit': 'استخراج',
  's6d.extract.done': 'أُنشئت {title}',
  's6d.extract.refused.empty-selection': 'حدّد نصًا أولًا.',
  's6d.extract.refused.too-long': 'هذا التحديد أطول من أن يُستخرج.',
  's6d.extract.refused.no-edit-rights': 'لا يمكنك تعديل هذه الصفحة.',
  's6d.extract.noSelection': 'حدّد نصًا في الصفحة لاستخراجه.',
  's6d.passage.copy': 'نسخ رابط المقطع',
}
