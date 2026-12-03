/**
 * Message keys for the billing and tax panel: the tax identity and billing address, kept in the
 * vault and shown on the billing screen (spec 15.16 BCT-002). Add this lane's keys here, in both
 * locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'tax.title': 'Billing and tax',
  'tax.subtitle': 'The tax identifier and billing address that appear on this workspace invoices.',
  'tax.where.title': 'Kept in the vault',
  'tax.where.body':
    'These fields identify your money and your tax identity, so they are sealed with your vault key and never written to a database table. They are readable only while the vault is unlocked, and only by you and a billing contact.',
  'tax.locked.body':
    'The vault is locked, so there is nothing to show or change. Unlock it to see or edit the tax details.',
  'tax.locked.action': 'Open the private vault',
  'tax.none.body':
    'There is no private vault on this device yet. Create one to add the tax details, and only you can open it.',
  'tax.none.action': 'Create the private vault',
  'tax.field.country': 'Country',
  'tax.country.other': 'Another country (not checked)',
  'tax.field.taxId': 'Tax identifier',
  'tax.field.legalName': 'Legal name',
  'tax.field.line1': 'Address line 1',
  'tax.field.line2': 'Address line 2',
  'tax.field.city': 'City',
  'tax.field.region': 'Region',
  'tax.field.postalCode': 'Postal code',
  'tax.refused': 'That was not accepted: expected {expected}.',
  'tax.action': 'Save tax details',
  'tax.checked': 'Format checked',
  'tax.unchecked': 'Not checked',
  'tax.saved': 'Saved in the vault.',
  'tax.expected.country': 'a country and at least an address',
  'tax.expected.locked': 'the vault to be unlocked',
}

export const ar: Record<string, string> = {
  'tax.title': 'الفوترة والضرائب',
  'tax.subtitle': 'الرقم الضريبي وعنوان الفوترة الذي يظهر على فواتير هذه المساحة.',
  'tax.where.title': 'محفوظة في الخزنة',
  'tax.where.body':
    'هذه الحقول تعرّف أموالك وهُويتك الضريبية، لذا تُختم بمفتاح خزنتك ولا تُكتب في جدول بقاعدة البيانات. لا تُقرأ إلا والخزنة مفتوحة، ولا يراها غيرك وغير جهة الفوترة.',
  'tax.locked.body':
    'الخزنة مقفلة، فلا شيء لعرضه أو تعديله. افتحها لعرض بيانات الضرائب أو تعديلها.',
  'tax.locked.action': 'افتح الخزنة الخاصة',
  'tax.none.body':
    'لا توجد خزنة خاصة على هذا الجهاز بعد. أنشئ واحدة لإضافة بيانات الضرائب، وأنت وحدك من يفتحها.',
  'tax.none.action': 'أنشئ الخزنة الخاصة',
  'tax.field.country': 'الدولة',
  'tax.country.other': 'دولة أخرى (دون تحقق)',
  'tax.field.taxId': 'الرقم الضريبي',
  'tax.field.legalName': 'الاسم القانوني',
  'tax.field.line1': 'العنوان، السطر الأول',
  'tax.field.line2': 'العنوان، السطر الثاني',
  'tax.field.city': 'المدينة',
  'tax.field.region': 'المنطقة',
  'tax.field.postalCode': 'الرمز البريدي',
  'tax.refused': 'لم يُقبل: المتوقع {expected}.',
  'tax.action': 'احفظ بيانات الضرائب',
  'tax.checked': 'تم التحقق من الصيغة',
  'tax.unchecked': 'دون تحقق',
  'tax.saved': 'حُفظت في الخزنة.',
  'tax.expected.country': 'دولة وعنواناً على الأقل',
  'tax.expected.locked': 'أن تكون الخزنة مفتوحة',
}
