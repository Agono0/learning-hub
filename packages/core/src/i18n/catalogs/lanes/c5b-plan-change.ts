/**
 * Message keys owned by C5 billing, the plan-change surface (spec 15.36, PLC-001 to PLC-003): the ask
 * with the limit that fired and the price difference, and the owner's decision with the money in front
 * of it. Keys are unique across the whole catalog, so every key here is prefixed `billing.c5bpc.`.
 */
export const en: Record<string, string> = {
  'billing.c5bpc.heading': 'Changing the plan',
  'billing.c5bpc.body':
    'A member who cannot change the plan asks for the one that lifts the limit that blocked them. The owner decides, with the price difference in front of them.',
  'billing.c5bpc.price.difference': 'Price difference: {amount} {currency}',
  'billing.c5bpc.price.unknown': 'No price is available yet, so none is shown.',
  'billing.c5bpc.delivery': 'Goes to the owners, and it is a task in their list.',
  'billing.c5bpc.delivery.contact': 'Goes to the owners and the billing contact, as a task in their list.',
  'billing.c5bpc.asks.heading': 'Asks on this workspace',
  'billing.c5bpc.asks.empty': 'Nobody has asked for a different plan.',
  'billing.c5bpc.asks.limit': 'The limit that blocked them',
  'billing.c5bpc.asks.to': 'Asking for',
  'billing.c5bpc.asks.state': 'State',
  'billing.c5bpc.asks.reason': 'Their reason',
  'billing.c5bpc.asks.expires': 'Lapses on {date}',
  'billing.c5bpc.decide.approve': 'Approve',
  'billing.c5bpc.decide.decline': 'Decline',
  'billing.c5bpc.decide.note': 'One line for the member (a decline needs one)',
  'billing.c5bpc.decide.done': 'The decision is recorded and the member is told.',
  'billing.c5bpc.ask.heading': 'Ask the owner for a bigger plan',
  'billing.c5bpc.ask.body':
    'Nothing changes until the owner decides, and the price shown is the current one.',
  'billing.c5bpc.ask.limit': 'The limit that blocked you',
  'billing.c5bpc.ask.plan': 'The plan that lifts it',
  'billing.c5bpc.ask.reason': 'One line on why you need it',
  'billing.c5bpc.ask.send': 'Send the ask',
  'billing.c5bpc.ask.sent': 'The owner has the ask. You will see the answer here.',
  'billing.c5bpc.error.load': 'This section could not load: {message}',
  'billing.c5bpc.busy': 'Working…',
}

export const ar: Record<string, string> = {
  'billing.c5bpc.heading': 'تغيير الخطة',
  'billing.c5bpc.body':
    'العضو الذي لا يستطيع تغيير الخطة يطلب الخطة التي ترفع الحد الذي أوقفه. والمالك يقرر، وأمامه فرق السعر.',
  'billing.c5bpc.price.difference': 'فرق السعر: {amount} {currency}',
  'billing.c5bpc.price.unknown': 'لا يتوفر سعر بعد، لذا لا يُعرض سعر.',
  'billing.c5bpc.delivery': 'يصل إلى المالكين، ويصبح مهمة في قائمتهم.',
  'billing.c5bpc.delivery.contact': 'يصل إلى المالكين وجهة اتصال الفوترة، كمهمة في قائمتهم.',
  'billing.c5bpc.asks.heading': 'الطلبات في مساحة العمل هذه',
  'billing.c5bpc.asks.empty': 'لم يطلب أحد خطة مختلفة.',
  'billing.c5bpc.asks.limit': 'الحد الذي أوقفهم',
  'billing.c5bpc.asks.to': 'يطلب',
  'billing.c5bpc.asks.state': 'الحالة',
  'billing.c5bpc.asks.reason': 'سببهم',
  'billing.c5bpc.asks.expires': 'ينتهي في {date}',
  'billing.c5bpc.decide.approve': 'موافقة',
  'billing.c5bpc.decide.decline': 'رفض',
  'billing.c5bpc.decide.note': 'سطر واحد للعضو (الرفض يحتاج سطرًا)',
  'billing.c5bpc.decide.done': 'سُجّل القرار وأُبلغ العضو.',
  'billing.c5bpc.ask.heading': 'اطلب من المالك خطة أكبر',
  'billing.c5bpc.ask.body': 'لا شيء يتغير حتى يقرر المالك، والسعر المعروض هو السعر الحالي.',
  'billing.c5bpc.ask.limit': 'الحد الذي أوقفك',
  'billing.c5bpc.ask.plan': 'الخطة التي ترفعه',
  'billing.c5bpc.ask.reason': 'سطر واحد عن سبب حاجتك',
  'billing.c5bpc.ask.send': 'أرسل الطلب',
  'billing.c5bpc.ask.sent': 'وصل الطلب إلى المالك. سترى الجواب هنا.',
  'billing.c5bpc.error.load': 'تعذر تحميل هذا القسم: {message}',
  'billing.c5bpc.busy': 'جارٍ العمل…',
}
