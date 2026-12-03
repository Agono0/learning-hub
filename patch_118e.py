import io

# ── 1. The setting's copy, both locales ─────────────────────────────────────
p = 'packages/core/src/i18n/catalogs/lanes/l7-forms-export.ts'
s = io.open(p, encoding='utf-8').read()
en_anchor = "  'l7.run.step.open': 'Open',\n}\n"
ar_anchor = "  'l7.run.step.open': '\u0641\u062a\u062d',\n}\n"
assert s.count(en_anchor) == 1 and s.count(ar_anchor) == 1

en = """  // ORP-001/ORP-002 (spec 14.118): one response per respondent, and what the
  // limit honestly does not stop.
  'l7.forms.oneResponse.label': 'Who may answer',
  'l7.forms.oneResponse.off': 'Anyone, as often as they like',
  'l7.forms.oneResponse.account': 'One response per signed-in account',
  'l7.forms.oneResponse.email': 'One response per verified email address',
  'l7.forms.oneResponse.help':
    'The limit is only as strong as the identity behind it. A determined person with a second email address can answer twice, and no rule at the response level stops that without collecting more about every respondent, which this product refuses to collect. For one answer per person, publish the form to a signed-in member audience instead.',
  'l7.forms.oneResponse.already':
    'You have already answered this form. Your earlier answers are not shown here, because this page cannot prove who is reading it.',
  'l7.forms.oneResponse.turnedOn':
    'Turning this on never deletes an existing response, and a respondent who already answered is held to the limit from now on.',
"""
ar = """  // ORP-001/ORP-002 (spec 14.118): \u0631\u062f \u0648\u0627\u062d\u062f \u0644\u0643\u0644 \u0645\u062c\u064a\u0628\u060c \u0648\u0645\u0627 \u0644\u0627 \u064a\u0645\u0646\u0639\u0647 \u0627\u0644\u062d\u062f \u0628\u0635\u0631\u0627\u062d\u0629.
  'l7.forms.oneResponse.label': '\u0645\u0646 \u064a\u0645\u0643\u0646\u0647 \u0627\u0644\u0625\u062c\u0627\u0628\u0629',
  'l7.forms.oneResponse.off': '\u0623\u064a \u0634\u062e\u0635\u060c \u0628\u0623\u064a \u0639\u062f\u062f \u0645\u0646 \u0627\u0644\u0645\u0631\u0627\u062a',
  'l7.forms.oneResponse.account': '\u0631\u062f \u0648\u0627\u062d\u062f \u0644\u0643\u0644 \u062d\u0633\u0627\u0628 \u0645\u0633\u062c\u0651\u0644 \u0627\u0644\u062f\u062e\u0648\u0644',
  'l7.forms.oneResponse.email': '\u0631\u062f \u0648\u0627\u062d\u062f \u0644\u0643\u0644 \u0628\u0631\u064a\u062f \u0645\u0648\u062b\u0651\u0642',
  'l7.forms.oneResponse.help':
    '\u0627\u0644\u062d\u062f \u0628\u0642\u0648\u0629 \u0627\u0644\u0647\u0648\u064a\u0629 \u0627\u0644\u062a\u064a \u062a\u0642\u0641 \u062e\u0644\u0641\u0647 \u0641\u0642\u0637. \u0634\u062e\u0635 \u0645\u0635\u0645\u0651\u0645 \u0648\u0644\u062f\u064a\u0647 \u0628\u0631\u064a\u062f \u062b\u0627\u0646\u064d \u064a\u0633\u062a\u0637\u064a\u0639 \u0623\u0646 \u064a\u062c\u064a\u0628 \u0645\u0631\u062a\u064a\u0646\u060c \u0648\u0644\u0627 \u0642\u0627\u0639\u062f\u0629 \u0639\u0644\u0649 \u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u0631\u062f \u062a\u0645\u0646\u0639 \u0630\u0644\u0643 \u062f\u0648\u0646 \u062c\u0645\u0639 \u0627\u0644\u0645\u0632\u064a\u062f \u0639\u0646 \u0643\u0644 \u0645\u062c\u064a\u0628\u060c \u0648\u0647\u0648 \u0645\u0627 \u064a\u0631\u0641\u0636 \u0647\u0630\u0627 \u0627\u0644\u0645\u0646\u062a\u062c \u062c\u0645\u0639\u0647. \u0644\u0631\u062f \u0648\u0627\u062d\u062f \u0644\u0643\u0644 \u0634\u062e\u0635\u060c \u0627\u0646\u0634\u0631 \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0644\u062c\u0645\u0647\u0648\u0631 \u0645\u0646 \u0627\u0644\u0623\u0639\u0636\u0627\u0621 \u0627\u0644\u0645\u0633\u062c\u0651\u0644\u064a\u0646.',
  'l7.forms.oneResponse.already':
    '\u0644\u0642\u062f \u0623\u062c\u0628\u062a \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0645\u0646 \u0642\u0628\u0644. \u0644\u0627 \u062a\u0638\u0647\u0631 \u0625\u062c\u0627\u0628\u0627\u062a\u0643 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0647\u0646\u0627\u060c \u0644\u0623\u0646 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629 \u0644\u0627 \u062a\u0633\u062a\u0637\u064a\u0639 \u0625\u062b\u0628\u0627\u062a \u0645\u0646 \u064a\u0642\u0631\u0623\u0647\u0627.',
  'l7.forms.oneResponse.turnedOn':
    '\u062a\u0641\u0639\u064a\u0644 \u0647\u0630\u0627 \u0644\u0627 \u064a\u062d\u0630\u0641 \u0623\u064a \u0631\u062f \u0645\u0648\u062c\u0648\u062f\u060c \u0648\u0645\u0646 \u0623\u062c\u0627\u0628 \u0645\u0646 \u0642\u0628\u0644 \u064a\u0644\u0632\u0645\u0647 \u0627\u0644\u062d\u062f \u0645\u0646 \u0627\u0644\u0622\u0646.',
"""
s = s.replace(en_anchor, en + en_anchor, 1)
s = s.replace(ar_anchor, ar + ar_anchor, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# ── 2. The setting in the owner's panel, with its stated weakness ───────────
p = 'apps/web/src/components/forms/FormSettingsPanel.tsx'
s = io.open(p, encoding='utf-8').read()
old = """      <fieldset className="panel space-y-3">
        <legend className="font-semibold">File uploads</legend>"""
new = """      {/* ORP-001: the limit, its two strengths named in words, and the stated
          weakness beside it (ORP-002: the owner chooses the trade knowingly). */}
      <fieldset className="panel space-y-3">
        <legend className="font-semibold">{tr.t('l7.forms.oneResponse.label')}</legend>
        <SelectField
          label={tr.t('l7.forms.oneResponse.label')}
          hint={tr.t('l7.forms.oneResponse.help')}
          value={oneResponsePer}
          onChange={(e) => setOneResponsePer(e.target.value as 'off' | 'account' | 'email')}
        >
          <option value="off">{tr.t('l7.forms.oneResponse.off')}</option>
          <option value="account">{tr.t('l7.forms.oneResponse.account')}</option>
          <option value="email">{tr.t('l7.forms.oneResponse.email')}</option>
        </SelectField>
        <p className="text-xs text-tertiary">{tr.t('l7.forms.oneResponse.turnedOn')}</p>
      </fieldset>

      <fieldset className="panel space-y-3">
        <legend className="font-semibold">File uploads</legend>"""
assert s.count(old) == 1
s = s.replace(old, new, 1)

old = """  const hideMark = settings.hidePlatformMark === true"""
new = """  const [oneResponsePer, setOneResponsePer] = useState<'off' | 'account' | 'email'>(
    settings.oneResponsePer === 'account' || settings.oneResponsePer === 'email'
      ? settings.oneResponsePer
      : 'off',
  )
  const hideMark = settings.hidePlatformMark === true"""
assert s.count(old) == 1
s = s.replace(old, new, 1)
io.open(p, 'w', encoding='utf-8').write(s)
print('copy + ui done')
