export const ar: Record<string, string> = {
  'automation.usage.line':
    'استُخدم {used} من {limit, plural, zero {صفر تشغيل أتمتة} one {تشغيل أتمتة واحد} two {تشغيلي أتمتة} few {# تشغيلات أتمتة} many {# تشغيل أتمتة} other {# تشغيل أتمتة}} هذا الشهر.',
  'automation.usage.lineUnlimited':
    '{used, plural, zero {لا تشغيلات أتمتة} one {تشغيل أتمتة واحد} two {تشغيلا أتمتة} few {# تشغيلات أتمتة} many {# تشغيل أتمتة} other {# تشغيل أتمتة}} هذا الشهر. هذه الخطة لا تضع حدًا للتشغيلات.',
  'automation.usage.reset': 'تبدأ تشغيلات الأتمتة من جديد في {date}.',
  'automation.usage.dropped':
    '{n, plural, zero {لم يُمنع أي تشغيل} one {مُنع تشغيل واحد} two {مُنع تشغيلان} few {مُنعت # تشغيلات} many {مُنع # تشغيلًا} other {مُنع # تشغيل}} هذا الشهر بسبب الحد. القواعد ما زالت مفعّلة.',
  'automation.usage.droppedLast': 'آخر تشغيل مُنع: {rule} في {when}.',
  'automation.usage.unreadable':
    'تعذّرت قراءة حد تشغيلات الأتمتة في الخطة، فتُمنع التشغيلات. لم تُطفأ أي قاعدة.',
  'automation.usage.error': 'تعذّر تحميل استخدام الأتمتة.',
  'automation.usage.perRule':
    '{n, plural, zero {لا تشغيلات هذا الشهر} one {تشغيل واحد هذا الشهر} two {تشغيلان هذا الشهر} few {# تشغيلات هذا الشهر} many {# تشغيلًا هذا الشهر} other {# تشغيل هذا الشهر}}',
  'automation.usage.enabledCount':
    '{count, plural, zero {لا أتمتة} one {أتمتة واحدة} two {أتمتتان} few {# أتمتات} many {# أتمتة} other {# أتمتة}} من {cap, plural, zero {صفر أتمتة} one {أتمتة واحدة} two {أتمتتين} few {# أتمتات} many {# أتمتة} other {# أتمتة}} مفعّلة.',
  'automation.usage.enabledUncapped':
    '{count, plural, zero {لا أتمتة مفعّلة} one {أتمتة واحدة مفعّلة} two {أتمتتان مفعّلتان} few {# أتمتات مفعّلة} many {# أتمتة مفعّلة} other {# أتمتة مفعّلة}}. هذه الخطة لا تضع حدًا لها.',
  'automation.usage.enableRefused':
    '{count, plural, zero {لا أتمتة} one {أتمتة واحدة} two {أتمتتان} few {# أتمتات} many {# أتمتة} other {# أتمتة}} من {cap, plural, zero {صفر أتمتة} one {أتمتة واحدة} two {أتمتتين} few {# أتمتات} many {# أتمتة} other {# أتمتة}} مفعّلة. أطفئ واحدة لتفعيل هذه.',
  'automation.usage.enableUnreadable': 'تعذّرت قراءة حد الأتمتة في الخطة، فلم تُفعَّل هذه القاعدة.',
}
