import io

# ---------------------------------------------------------------- catalog text fixes
p = 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'
s = io.open(p, encoding='utf-8').read()

pairs = [
    # 5) plan names read as common nouns inside a sentence.
    ("  'admin.plan.free': 'Free',\n  'admin.plan.paid': 'Paid',\n",
     "  'admin.plan.free': 'free',\n  'admin.plan.paid': 'paid',\n"),
    # 2) nothing is emailed, so nothing is "sent".
    ("  'admin.import.sentCount':\n    '{count, plural, one {# invitation sent} other {# invitations sent}}',\n",
     "  'admin.import.sentCount':\n    '{count, plural, one {# invitation created} other {# invitations created}}',\n"),
    ("  'admin.import.sentCount':\n    '{count, plural, zero {لا دعوات أُرسلت} one {دعوة واحدة أُرسلت} two {دعوتان أُرسلتا} few {# دعوات أُرسلت} many {# دعوة أُرسلت} other {# دعوة أُرسلت}}',\n",
     "  'admin.import.sentCount':\n    '{count, plural, zero {لم تُنشأ أي دعوة} one {أُنشئت دعوة واحدة} two {أُنشئت دعوتان} few {أُنشئت # دعوات} many {أُنشئت # دعوة} other {أُنشئت # دعوة}}',\n"),
    # 3) Arabic plural sentences that read as Arabic.
    ("  'admin.import.failedCount':\n    '{count, plural, zero {لم تُرفض أي} one {رُفضت واحدة} two {رُفضت اثنتان} few {رُفضت #} many {رُفض #} other {رُفض #}}',\n",
     "  'admin.import.failedCount':\n    '{count, plural, zero {لم تُرفض أي دعوة} one {رُفضت دعوة واحدة} two {رُفضت دعوتان} few {رُفضت # دعوات} many {رُفضت # دعوة} other {رُفضت # دعوة}}',\n"),
    ("  'admin.import.skippedCount':\n    '{count, plural, zero {لم يُتجاوز سطر} one {تُجُوّز سطر واحد} two {تُجُوّز سطران} few {تُجُوّزت # سطور} many {تُجُوّز # سطرًا} other {تُجُوّز # سطر}}',\n",
     "  'admin.import.skippedCount':\n    '{count, plural, zero {لم يُتجاوز أي سطر} one {تُجُوّه سطر واحد} two {تُجُوّه سطران} few {تُجُوّهت # سطور} many {تُجُوّه # سطرًا} other {تُجُوّه # سطر}}',\n"),
    # Meters: a meter that reached its limit, in Arabic that is "بلغ حدّه أو تجاوزه".
    ("  'admin.health.meters.some':\n    '{count, plural, zero {لا عدّاد عند حدّه.} one {عدّاد واحد عند حدّه أو متجاوز له:} two {عدّادان عند حدّهما أو متجاوزان له:} few {# عدّادات عند حدّها أو متجاوزة له:} many {# عدّادًا عند حدّه أو متجاوزًا له:} other {# عدّاد عند حدّه أو متجاوز له:}}',\n",
     "  'admin.health.meters.some':\n    '{count, plural, zero {لا عدّاد بلغ حدّه.} one {عدّاد واحد بلغ حدّه أو تجاوزه:} two {عدّادان بلغا حدّهما أو تجاوزاه:} few {# عدّادات بلغت حدّها أو تجاوزته:} many {# عدّادًا بلغ حدّه أو تجاوزه:} other {# عدّاد بلغ حدّه أو تجاوزه:}}',\n"),
    ("  'admin.health.meters.none': 'لا عدّاد عند حدّه أو متجاوزًا له.',\n",
     "  'admin.health.meters.none': 'لا عدّاد بلغ حدّه أو تجاوزه.',\n"),
]
for old, new in pairs:
    assert old in s, old[:60]
    s = s.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8').write(s)

# ---------------------------------------------------------------- harness: security panel
p = 'apps/web/tests/visual/admin-console-preview.mjs'
s = io.open(p, encoding='utf-8').read()

old = """function catalog(locale) {
  const src = readFileSync(
    join(REPO, 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'),
    'utf8',
  )"""
new = """function catalog(locale, lane = 'l15b-admin-console') {
  const src = readFileSync(
    join(REPO, `packages/core/src/i18n/catalogs/lanes/${lane}.ts`),
    'utf8',
  )"""
assert old in s
s = s.replace(old, new)

old = """    ${section(
      t(cat, 'admin.security.title', null, locale),
      `<div class="callout">${t(cat, 'admin.security.body', null, locale)}</div>`,
    )}
  </div>`
}"""
new = """    ${section(
      t(cat, 'admin.security.title', null, locale),
      `<p class="hint">${t(cat, 'admin.security.body', null, locale)}</p>
       <ul class="hrows">${SECURITY_TITLES.map(
         (key) =>
           `<li class="hrow"><span class="lbl">${t(sec, key, null, locale)}</span><span class="state healthy">${t(sec, 'security.saved', null, locale)}</span></li>`,
       ).join('')}</ul>`,
    )}
  </div>`
}"""
assert old in s
s = s.replace(old, new)

old = """function panel(cat, locale) {"""
new = """const SECURITY_TITLES = [
  'security.twoFactor.title',
  'security.sso.title',
  'security.ip.title',
  'security.session.title',
  'security.password.title',
]

function panel(cat, locale, sec) {"""
assert old in s
s = s.replace(old, new)

old = """function page(locale, dark) {
  const cat = catalog(locale)"""
new = """function page(locale, dark) {
  const cat = catalog(locale)
  const sec = catalog(locale, 'l15-security-settings')"""
assert old in s
s = s.replace(old, new)

s = s.replace("""${panel(cat, locale)}</div>""", """${panel(cat, locale, sec)}</div>""")

io.open(p, 'w', encoding='utf-8').write(s)
print('catalog and harness patched')
