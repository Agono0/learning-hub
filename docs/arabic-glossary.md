# Arabic glossary

One word per object, in Egyptian dialect. This is the reference every Arabic catalog file is
converted against, so that the same thing is called the same thing on every screen.

Scope: the 316 files that still carry MSA convert forward from this list. `l9-courses-social.ar.ts`
is not reconverted - it was written in this voice already, and where it and an entry here disagree,
`l9` is the evidence and this list is what changes.

## Objects

| Concept                  | Word                 | Notes                                                                   |
| ------------------------ | -------------------- | ----------------------------------------------------------------------- |
| deck                     | مجموعة               | Feminine: هذه المجموعة, إيقاف المجموعة. See `I18N-ARABIC-DECK-WORD.md`. |
| card                     | بطاقة, plural بطاقات | Never كارت. `shell.nav.decks` already reads المجموعات والبطاقات.        |
| review (the activity)    | مراجعة               | Noun. The verb is راجع.                                                 |
| session                  | جلسة                 | طاقة الجلسة, not طاقة المراجعة.                                         |
| settings                 | الإعدادات            | Never تظبيط: تظبيط means repairing something broken.                    |
| note                     | ملاحظة               |                                                                         |
| a learner's wrong answer | غلطة, plural غلطات   | Verb بتغلط. See the carve-out below.                                    |
| a system fault           | خطأ, plural أخطاء    | Diagnostic only. Not the same object as غلطة.                           |

## Grades

The four buttons, in the review flow and everywhere they repeat:

| Button | Word |
| ------ | ---- |
| again  | تاني |
| hard   | صعب  |
| good   | كويس |
| easy   | سهل  |

In a sentence: قيّمت البطاقة بـ«كويس» في {reviewedAt}. In a keyboard hint: تاني، صعب، كويس، سهل.

`صعب` and `سهل` are the same in both registers, so they were never the split. The split was تاني/أعد
and كويس/جيد, and كويس is the target.

## Verbs

| English | Arabic |
| ------- | ------ |
| review  | راجع   |
| grade   | قيّم    |
| correct | صحّح    |
| focus   | ركّز    |
| undo | تراجع | «تراجع عن التقييم», «تراجع عن المسح» - the verb takes its object. |

Short imperatives: راجع, قيّم, صحّح. Not قم بـ..., which reads formal even when every noun around it
is dialect.

## Register rules

1. Present tense for what the app does, imperative for what the reader does.
2. No «يمكنك» followed by a verbal noun. That construction is the strongest MSA marker in the
   catalog and it survives translation of the nouns around it.
3. Negation: «مش» for a state, «ما...ش» where the verb needs it. «لم» and «ليس» go.
4. Everything is translated except proper names of research and file formats: Rawson و Dunlosky
   (2011), FSRS, CSV. Those stay Latin. There is no other loanword policy - the voice does not leave
   English words in a sentence.

## Numbers

A number is written the way the reader's system writes numbers, whether it arrived as a `#` inside a
plural case or as a plain `{n}` argument beside one. Both go through the app's number formatter, so
on `ar` they are Arabic-Indic and grouped, and a sentence that mixes them is a bug rather than a
style.

Two exceptions, both about the caller, not the catalog: a value passed as a string is never touched,
so a name that happens to hold a digit stays as written; and an explicit `latn` preference keeps
Latin digits, with grouping.

A value that is legitimately Latin today is one a call site passes preformatted -
`cards.browser.preview.coverage`'s `7`, `l6.rcopy.hlSkippedCap`'s `2`, the percent strings. Those
are fixed at the call site, not by rewriting the sentence.

## Carve-outs

- **غلطة versus خطأ.** A learner's wrong answer is غلطة. A system fault is خطأ: خطأ حسابي, خطأ غير
  متوقع, صدرت بالخطأ. These are two different objects and unifying them is wrong.
- **A grade word converts with its file's body, never before it.** A colloquial كويس inside a body
  that is still MSA reads as two voices, which is worse than the MSA word. So a file that keeps
  «جيد» keeps it until that file's own pass.
- **بطاقة in every register.** Even where كارت is what someone would say out loud, a certificate or
  an exam screen says بطاقة. One word, because a mixed set names the same object two ways depending
  on the screen.
- **Anki packages and exam packs are not decks.** حزمة stays for an `.apkg` file and for a pack of
  questions or assets.

## Where the entries come from

| Entry                   | Evidence                                                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| بطاقة                   | `l9-courses-social.ar.ts` uses the بطاقة family 68 times and كارت zero; `l7-review-flow.ar.ts` uses كارت 112 times and بطاق 9, which is the split this list closes.                                        |
| مجموعة                  | `shell.nav.decks`, and the sweep recorded in `I18N-ARABIC-DECK-WORD.md`.                                                                                                                                   |
| تاني / كويس             | `l7.review.grade.*`; the six MSA surfaces that say جيد are `l10a-arena-economy.ar.ts:91,92,258,259`, `l6-learning-capture.ar.ts:33,34,146,170`, `s4-ar-studios.ar.ts:1053,1093`, `s57-hud-keys.ar.ts:390`. |
| الإعدادات               | تظبيط has zero instances in the catalog; the settings lanes already read الإعدادات.                                                                                                                        |
| غلطة                    | `l7-review-flow.ar.ts` twelve times, consistently; `tch-teaching.ar.ts:88` uses بالغلط.                                                                                                                    |
| خطأ as diagnostics only | `l9.mod.reason.arithmetic_error`, `l9.recert.why.error`, `l9.cert.reason.issued_in_error`.                                                                                                                 |
| No loanwords            | Every Latin token in `l9` and `l7` is a placeholder name, a citation author, or a format token.                                                                                                            |

## Running a pass

1. Read the file's English source and its current Arabic, side by side, before changing anything.
2. Convert the body first, then the grade words and the object nouns in the same commit.
3. Run the gates: `check-i18n-parity.mjs`, `check-plural-forms.mjs`, `npm run check:arabic`.
4. Read one frame at 360 in Arabic and confirm the locale actually applied. A frame labelled Arabic
   that reads English proves nothing.
