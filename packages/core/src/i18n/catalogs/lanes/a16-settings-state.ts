/**
 * Message keys owned by lane 16.73 for binary choices and confirmations of state (BIN-001 to BIN-008).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a16.state.on': 'On',
  'a16.state.off': 'Off',
  'a16.state.unsaved':
    '{count, plural, one {# change is not saved} other {# changes are not saved}}',
  'a16.state.save': 'Save changes',
  'a16.state.reset': 'Reset to the saved values',
  'a16.state.revertCountdown':
    '{seconds, plural, one {Undoing in # second} other {Undoing in # seconds}}',
  'a16.state.revertConfirm': 'Keep the change',
  'a16.state.revertExtend': 'Give me more time',
  'a16.state.changed': '{label}: {state}',
  'a16.state.offBecauseParent': 'Off because {parent} is off',
  'a16.state.goToParent': 'Go to {parent}',
  'a16.state.syncSynced': 'Synced with your other devices',
  'a16.state.syncLocalOnly': 'Kept on this device only',
  'a16.state.syncPending': 'Not synced yet',
  'a16.state.restoreConfirm':
    '{changed, plural, =0 {Nothing to restore} one {Restore # setting to its default?} other {Restore # settings to their defaults?}}',
  'a16.state.restoreDone':
    '{changed, plural, =0 {Nothing changed} one {# setting restored} other {# settings restored}}',
  'a16.state.restoreUndo': 'Undo the restore',
  'a16.state.exportBefore': 'Export the current settings first',
}

export const ar: Record<string, string> = {
  'a16.state.on': 'مفعّل',
  'a16.state.off': 'متوقف',
  'a16.state.unsaved':
    '{count, plural, zero {لا تغييرات غير محفوظة} one {تغيير واحد غير محفوظ} two {تغييران غير محفوظين} few {# تغييرات غير محفوظة} many {# تغييرًا غير محفوظ} other {# تغيير غير محفوظ}}',
  'a16.state.save': 'حفظ التغييرات',
  'a16.state.reset': 'إرجاع إلى القيم المحفوظة',
  'a16.state.revertCountdown':
    '{seconds, plural, zero {سيُلغى الآن} one {سيُلغى بعد ثانية واحدة} two {سيُلغى بعد ثانيتين} few {سيُلغى بعد # ثوانٍ} many {سيُلغى بعد # ثانية} other {سيُلغى بعد # ثانية}}',
  'a16.state.revertConfirm': 'الاحتفاظ بالتغيير',
  'a16.state.revertExtend': 'أعطني وقتًا أطول',
  'a16.state.changed': '{label}: {state}',
  'a16.state.offBecauseParent': 'متوقف لأن {parent} متوقف',
  'a16.state.goToParent': 'الانتقال إلى {parent}',
  'a16.state.syncSynced': 'متزامن مع أجهزتك الأخرى',
  'a16.state.syncLocalOnly': 'محفوظ على هذا الجهاز فقط',
  'a16.state.syncPending': 'لم تتم المزامنة بعد',
  'a16.state.restoreConfirm':
    '{changed, plural, zero {لا شيء لإرجاعه} =0 {لا شيء لإرجاعه} one {إرجاع إعداد واحد إلى وضعه الافتراضي؟} two {إرجاع إعدادين إلى وضعهما الافتراضي؟} few {إرجاع # إعدادات إلى أوضاعها الافتراضية؟} many {إرجاع # إعدادًا إلى وضعه الافتراضي؟} other {إرجاع # إعداد إلى وضعه الافتراضي؟}}',
  'a16.state.restoreDone':
    '{changed, plural, zero {لم يتغيّر شيء} =0 {لم يتغيّر شيء} one {أُرجع إعداد واحد} two {أُرجع إعدادان} few {أُرجعت # إعدادات} many {أُرجع # إعدادًا} other {أُرجعت # إعداد}}',
  'a16.state.restoreUndo': 'التراجع عن الإرجاع',
  'a16.state.exportBefore': 'تصدير الإعدادات الحالية أولًا',
}
