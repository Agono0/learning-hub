import io

p = 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'
s = io.open(p, encoding='utf-8').read()

# Keys the redesign retired: the row links are gone and the send button now says what it does.
for retired in [
    "  'admin.health.open': 'Open',\n",
    "  'admin.import.send': 'Send invitations',\n",
    "  'admin.health.open': 'افتح',\n",
    "  'admin.import.send': 'أرسل الدعوات',\n",
]:
    s = s.replace(retired, '')

en_anchor = "  'admin.import.rowClass.unknown_role': 'Unknown role',\n"
en_add = """  'admin.import.create': 'Create invitations',
  'admin.import.noEmail':
    'Invitations are created here and are not emailed. Copy each link and share it yourself; until it is accepted the person sees the invitation page for this workspace.',
  'admin.import.link': 'Invitation link',
  'admin.import.copyHint': 'Copy this link and send it to {address}.',

  'admin.health.row.plan_and_trial': 'Plan and trial',
  'admin.health.row.meters': 'Meters',
  'admin.health.row.retention': 'Retention',
  'admin.health.row.webhooks': 'Webhooks',
  'admin.health.row.backup': 'Backup',
  'admin.health.row.members': 'Members',
  'admin.health.source.local-default': 'the local settings on this install',
  'admin.health.source.billing': 'billing',
  'admin.health.source.cached': 'the last resolved billing answer',
  'admin.health.source.fallback-free': 'the free plan, after billing stayed unreachable',
  'admin.health.source.unknown': 'a source this screen does not name',
  'admin.plan.free': 'Free',
  'admin.plan.paid': 'Paid',
  'admin.health.plan.line': 'The {plan} plan resolved from {source}.',
  'admin.health.plan.warnings':
    '{count, plural, one {# resolution warning is open.} other {# resolution warnings are open.}}',
  'admin.health.meters.none': 'No meter is at or over its limit.',
  'admin.health.meters.some':
    '{count, plural, one {# meter is at or over its limit:} other {# meters are at or over their limits:}}',
  'admin.health.members.seats':
    '{count, plural, one {# billable seat in use} other {# billable seats in use}}',
  'admin.health.members.invited':
    '{count, plural, one {# pending invitation} other {# pending invitations}}',
  'admin.health.unavailable.line': 'This source could not be read.',
  'admin.meter.ai_requests_monthly': 'AI requests this month',
  'admin.meter.hosted_storage_bytes': 'Hosted storage',
  'admin.meter.published_pages': 'Published pages',
  'admin.meter.automation_runs_monthly': 'Automation runs this month',
  'admin.meter.workspace_seats': 'Workspace seats',
"""
assert en_anchor in s
s = s.replace(en_anchor, en_anchor + en_add, 1)

ar_anchor = "  'admin.import.rowClass.unknown_role': 'دور غير معروف',\n"
ar_add = """  'admin.import.create': 'أنشئ الدعوات',
  'admin.import.noEmail':
    'تُنشأ الدعوات هنا ولا تُرسَل بالبريد. انسخ كل رابط وشاركه بنفسك؛ وإلى أن تُقبل الدعوة، يرى الشخص صفحة الدعوة لهذه المساحة.',
  'admin.import.link': 'رابط الدعوة',
  'admin.import.copyHint': 'انسخ هذا الرابط وأرسله إلى {address}.',

  'admin.health.row.plan_and_trial': 'الخطة والتجربة',
  'admin.health.row.meters': 'العدّادات',
  'admin.health.row.retention': 'مدة الاحتفاظ',
  'admin.health.row.webhooks': 'الويب هوك',
  'admin.health.row.backup': 'النسخ الاحتياطي',
  'admin.health.row.members': 'الأعضاء',
  'admin.health.source.local-default': 'الإعدادات المحلية على هذا التنصيب',
  'admin.health.source.billing': 'الفوترة',
  'admin.health.source.cached': 'آخر نتيجة محفوظة من الفوترة',
  'admin.health.source.fallback-free': 'الخطة المجانية بعد تعذّر الوصول إلى الفوترة',
  'admin.health.source.unknown': 'مصدر لا تسمّيه هذه الشاشة',
  'admin.plan.free': 'المجانية',
  'admin.plan.paid': 'المدفوعة',
  'admin.health.plan.line': 'حُسمت خطة {plan} من {source}.',
  'admin.health.plan.warnings':
    '{count, plural, zero {لا تحذيرات مفتوحة.} one {تحذير واحد مفتوح.} two {تحذيران مفتوحان.} few {# تحذيرات مفتوحة.} many {# تحذيرًا مفتوحًا.} other {# تحذير مفتوح.}}',
  'admin.health.meters.none': 'لا عدّاد عند حدّه أو متجاوزًا له.',
  'admin.health.meters.some':
    '{count, plural, zero {لا عدّاد عند حدّه.} one {عدّاد واحد عند حدّه أو متجاوز له:} two {عدّادان عند حدّهما أو متجاوزان له:} few {# عدّادات عند حدّها أو متجاوزة له:} many {# عدّادًا عند حدّه أو متجاوزًا له:} other {# عدّاد عند حدّه أو متجاوز له:}}',
  'admin.health.members.seats':
    '{count, plural, zero {لا مقاعد محسوبة} one {مقعد واحد محسوب} two {مقعدان محسوبان} few {# مقاعد محسوبة} many {# مقعدًا محسوبًا} other {# مقعد محسوب}}',
  'admin.health.members.invited':
    '{count, plural, zero {لا دعوات معلّقة} one {دعوة واحدة معلّقة} two {دعوتان معلّقتان} few {# دعوات معلّقة} many {# دعوة معلّقة} other {# دعوة معلّقة}}',
  'admin.health.unavailable.line': 'تعذّرت قراءة هذا المصدر.',
  'admin.meter.ai_requests_monthly': 'طلبات الذكاء الاصطناعي هذا الشهر',
  'admin.meter.hosted_storage_bytes': 'التخزين المستضاف',
  'admin.meter.published_pages': 'الصفحات المنشورة',
  'admin.meter.automation_runs_monthly': 'تشغيلات الأتمتة هذا الشهر',
  'admin.meter.workspace_seats': 'مقاعد مساحة العمل',
"""
assert ar_anchor in s
s = s.replace(ar_anchor, ar_anchor + ar_add, 1)

io.open(p, 'w', encoding='utf-8').write(s)
print('catalog patched')
