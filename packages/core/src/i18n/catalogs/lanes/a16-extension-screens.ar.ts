/**
 * Arabic side of a16-extension-screens. Same keys as the English file, one line each
 * (tests/i18n-lanes.test.ts). The product name stays in Latin letters, as it does on the blocked
 * page today; everything a person reads is Arabic.
 */
export const ar: Record<string, string> = {
  // The blocked page.

  // The popup.
  'capture.ext.popup.staleMany':
    '{count, plural, zero {لا مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. أرسلها؟} one {مقتطف محفوظ واحد أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} two {مقتطفان محفوظان أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظران. أرسلهما؟} few {# مقتطفات محفوظة أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وتنتظر. أرسلها؟} many {# مقتطفًا محفوظًا أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟} other {# مقتطف محفوظ أقدم من {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} وينتظر. أرسله؟}}',

  'capture.ext.popup.portRange': 'يجب أن يكون المنفذ رقمًا من {min} إلى {max}.',

  // The first run block, the Save page access ask and the capability table.

  // The options page.
  'capture.ext.options.clips':
    '{count, plural, zero {# مقتطفات} one {مقتطف واحد} two {مقتطفان} few {# مقتطفات} many {# مقتطفًا} other {# مقتطف}}',
  'capture.ext.options.remove': 'إزالة',
  'capture.ext.options.removedAll':
    '{count, plural, zero {لم يُزل أي موقع.} one {أُزيل موقع واحد.} two {أُزيل موقعان.} few {أُزيلت # مواقع.} many {أُزيل # موقعًا.} other {أُزيل # موقع.}}',

  // The two context menu items.
}
