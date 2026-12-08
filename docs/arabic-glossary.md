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

## Studio terms

The four recall studios (`successiverelearning`, `memorypalace`, `sleepconsolidation`, `mindmap`)
name objects the rest of the product does not. A research term keeps its learned Arabic form and the
sentence around it stays Egyptian: the term is the thing, the sentence is the voice. Each row says
what the object is and why that word, so the next translator does not relitigate it.

| Concept | Word | Why |
| ------- | ---- | --- |
| successive relearning | إعادة التعلّم المتتابعة | The research term (Rawson & Dunlosky): relearning the same material across spaced sessions. «المتتابعة» carries the across-sessions meaning that «المتكررة» loses. |
| memory palace | قصر الذاكرة | The established Arabic name for the mnemonic; «قصر» is a place you walk through, which is the whole method. |
| method of loci | طريقة المواقع | Loci are the places you put things in; «المواقع» says place, «الأماكن» reads like a casual location. |
| sleep consolidation | تثبيت الذاكرة في النوم | Consolidation here is what sleep does to a memory, not «توحيد» (merging) and not «دمج» (integration). |
| targeted memory reactivation (TMR) | إعادة تنشيط الذاكرة المستهدفة | Reactivation is the mechanism; the acronym TMR stays Latin where the label is a technical badge. |
| mind map | خريطة ذهنية | The standard Arabic term; «خريطة» keeps the map metaphor the studio is built on. |
| threshold (concept) | الحدّ | A threshold concept is a gate in understanding. «الحدّ» is the word already used in `s4m.threshold.*`, and the index beside it is «مؤشر دلالة الحدّ». |
| schema | مخطط | Already the word in `s4m.schemadistillation.*` («مخطط المرساة الجذرية»); one word for the object across both studios. |
| anchor | مرساة | A mnemonic anchor holds a memory in place; «مرساة» is the object, «مثبّت» is an action. |
| cue | مفتاح تذكير | A cue is what starts a recall, not a hint about the answer. |
| streak | سلسلة | The run of correct recalls. «سلسلة» matches the review flow; «تتابع» would collide with إعادة التعلّم المتتابعة. |
| wave (relearning) | موجة | A spaced pass over the same material. «دورة» is already the sleep-cycle word, so the two do not merge. |
| cohort (of items) | دفعة | A set of items worked together. Not مجموعة: that is a deck, and the studios show both on one screen. |
| item | عنصر | One thing being learned; «بطاقة» is the card that carries it, and the studios count both. |
| trial | محاولة | One attempt at a recall, the unit the criterion counts. |
| criterion | المعيار | The target the session is measured against («المعيار: {n} استرجاعات صح»). |
| retrieval | الاسترجاع | Pulling an answer out of memory; «التذكر» is remembering in general and does not name the act. |
| savings (Ebbinghaus) | التوفير | Ebbinghaus's savings method measures the trials a second learning saves; «التوفير» is the saving itself, and it is what the percentage column shows. |
| spacing interval | فاصل التباعد | The gap between waves; «الفاصل» is the gap, «التباعد» is what the schedule does. |
| outlier (item) | عنصر شاذ | An item taking far more trials than its cohort. «شاذ» marks it as off the distribution, not as wrong. |
| earcon | نغمة تذكير | An earcon is a sound that stands for an object; «نغمة» is what a reader hears, «أيقونة صوتية» is a description of one. |
| whisper (volume) | الهمس | The ceiling is the loudest a cue may play at night, so the word is the level, not the act of speaking. |
| white / pink / brown noise | ضوضاء بيضاء / وردية / بنية | The three colour names are the standard Arabic ones and each maps to its spectrum (flat, 1/f, 1/f²). |
| guided tour | جولة إرشادية | The palace walkthrough; «إرشادية» says someone is leading, which is what makes it a tour and not a walk. |
| scene | مشهد | A saved palace arrangement; «المشهد» is what you return to. |
| fullscreen | ملء الشاشة | The standard Arabic UI term; the button label is the state it moves to. |
| SWS (slow-wave sleep) | موجات النوم البطيئة (SWS) | Named in full once and abbreviated after; the acronym stays Latin. |
| REM (sleep) | نوم حركة العين السريعة (REM) | Same shape as SWS: full Arabic name, Latin acronym. |
| synaptic gain | مكسب تشابكي | What replay is predicted to add; «مكسب» is a gain, «زيادة» is any increase. |
| decay constant (λ) | ثابت التلاشي (λ) | The curve's constant; «التلاشي» is what a memory does, «الاضمحلال» is radioactive. |

Two rules for these studios, both already implied above and both easy to get wrong:

- A label ending in a colon keeps the colon: «المعيار:», «دفعة:». It is a field name, not a sentence.
- A research citation (Rawson & Dunlosky, Ebbinghaus, Nelson & Leonesio, Rasch & Born, Simonides)
  and a format token (FSRS, WebXR, Markdown, JSON, dBA, Hz) stay Latin. Nothing else does.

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
| بطاقة                   | `l9-courses-social.ar.ts` uses the بطاقة family 68 times and كارت zero; `l7-review-flow.ar.ts` now matches it, كارت zero and بطاق 128. The split this list closed was 112 against 9.                        |
| مجموعة                  | `shell.nav.decks`, and the sweep recorded in `I18N-ARABIC-DECK-WORD.md`.                                                                                                                                   |
| تاني / كويس             | `l7.review.grade.*`; two surfaces still say جيد: `t1-schedule-sitting.ar.ts` lines 6, 16, 17, 19, 25, 26 and `s4-ar-studios.ar.ts` lines 1090, 1130, 1131, 1161, 2607. `l10a-arena-economy.ar.ts` and `l6-learning-capture.ar.ts` no longer say it (كويس 2 and 3), and `s57-hud-keys.ar.ts` uses جيدًا, an adverb, not the grade word. |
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
