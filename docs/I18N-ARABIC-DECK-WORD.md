# One Arabic word for deck

`shell.nav.decks` reads المجموعات والبطاقات, so Arabic says **مجموعة** for a deck. This note records
the strings that do not, and why.

## Swept

Every Arabic value whose English source says "deck" or "decks" was read, and the ones that used a
different noun for the same object now use مجموعة:

- حزمة / حزم, 21 strings across the studios, pause, sharing, hosting, diagnostics and online-library
  lanes.
- رزمة / رزم, 5 strings in `l11b-deck-pause`, including the vacation plural block, which read
  `zero {لا رزم} one {رزمة واحدة} …` and now reads `zero {لا مجموعات} one {مجموعة واحدة} …`.
- الدك / الدكات, 2 strings in `l4c-collab`, where the word was transliterated rather than
  translated.
- 14 content strings in `s4-ar-studios`, where the study material said حزمة FSRS for the same
  object the app calls مجموعة.

Gender follows the noun: مجموعة is feminine, so the pause strings read هذه المجموعة and إيقاف
المجموعة, not هذا المجموعة.

## Deliberately different

- `settings.anki.intro` and `settings.anki.mode.mirror.hint` keep حزم. The noun there is an Anki
  package - a `.apkg` file the app imports or exports - not a deck. Anki's own UI calls that a
  package, and the sentence is about the file, not the collection.
- `exam.packs.total`, `exam.packs.empty.title` and `l12-asset-credits` use حزم for **packs**: an
  exam pack is a bundle of questions and an asset pack is a licence bundle. Their English source
  says "pack", not "deck", so they are outside this sweep.
- Strings whose English says "deck" but whose Arabic names **cards** - بطاقات مكانية, بطاقات
  الاحتفاظ المكاني - describe a card type, not a deck, and keep بطاقات.
- Strings that interpolate a deck name - `in {deck}`, `Saved as a note in {deck}` - carry the
  caller's value and have no word of their own to change.
