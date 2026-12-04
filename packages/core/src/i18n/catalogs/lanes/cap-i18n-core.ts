/**
 * Message keys for the core capture share helpers (S4-S35b): the oversize refusal, the byte units
 * and the language source. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'cap.i18n.core.share.oversize':
    'The share is larger than {limit} MB. It was refused, and a retry will not make it smaller.',
  'cap.i18n.core.size.b': '{value} B',
  'cap.i18n.core.size.kb': '{value} KB',
  'cap.i18n.core.size.mb': '{value} MB',
  'cap.i18n.core.languageSource.account': 'account',
}
