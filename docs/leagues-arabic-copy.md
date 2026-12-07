# Arabic copy for the leagues page

The Arabic for every user-visible string in `apps/web/app/leagues/page.tsx`, and the vocabulary the
next page reuses. The page itself is being keyed elsewhere; this is the copy half, written once and in
one voice, so two hands never decide the same word twice.

**Provenance.** A string sheet was cut at 2,059 lines and lost in a sandbox restart, so this was rebuilt
from the page at `origin/main` `9807ed74`, where the file is 2,147 lines. Rows are counted per site, not
per distinct string: a sentence that appears three times is three rows, because each is a place someone
has to change, and whether they share one key is a decision for the change that keys the page.

**How to read the table.** `key` is a proposal, not an authority - map by the English text and the line.
`kind` is what the string is in the markup (a `<th>`, a `<Badge>`, an `<h2>`, a button), because that is
what decides the Arabic. Ten rows needed the file opened to classify and are listed under
"Strings opened the file for".

**Two conventions that are not style choices**, because they are what a plural block usually gets wrong:

- The 11-99 form of a counted noun is the **singular accusative**: `# سؤالًا`, `# دقيقة`.
- After a preposition that governs the genitive, the dual drops its ن: `جلستين`, `سؤالين`, `دقيقتين`.

**«أكثر» in `exam.statistics.repeated.capped` is the superlative** ("the most-missed"), not «أكثر من»
("more than"). That is why the counted noun follows it directly and stays in the oblique form the
sentence already used.


Source: `apps/web/app/leagues/page.tsx` at `origin/main` `9807ed74` (2,147 lines).
Columns: proposed key | line | kind | English | Arabic.

The `key` column is a proposal, not a claim about the other side's names: the page is being keyed
elsewhere, so map by the English text and the line. Kind is what the string *is* in the markup, which
is what decides the Arabic - a column header, a badge and a button do not read the same.

## Hero and tabs

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.title` | 300 | panel title | Leagues | الدوريات |
| `leagues.subtitle` | 301 | panel subtitle | Friendly local leagues: climb from bronze to diamond across weekly rounds, answer recall duels, and play the tournament bracket. | دوريات محلية ودّية: اطلع من البرونزية للماسية عبر جولات أسبوعية، جاوب مبارزات الاسترجاع، والعب جدول البطولة. |
| `leagues.practice.title` | 303 | panel title | Practice leagues | دوريات ودّية |
| `leagues.error.title` | 309 | error panel title | Something went wrong | حصلت مشكلة |
| `leagues.sections.label` | 315 | nav label | League sections | أقسام الدوري |
| `leagues.tab.overview` | 317 | tab | Overview | نظرة عامة |
| `leagues.tab.standings` | 318 | tab | Standings | الترتيب |
| `leagues.tab.duels` | 319 | tab | Duels | المبارزات |
| `leagues.tab.tournaments` | 320 | tab | Tournaments | البطولات |
| `leagues.refresh.failed` | 276 | error line (already a key in the page) | The list did not refresh. | القائمة ما اتحدّثتش. |
| `leagues.points.notCredited` | 856 | notice (already a key) | Points were not credited to {handle}. | النقاط ما اتسجلتش لـ{handle}. |

## Weekly digest

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.digest.title` | 402 | section header | Weekly digest | ملخّص الأسبوع |
| `leagues.digest.empty` | 435 | empty body | No rounds closed yet — the first recap lands after round 0. | لسه ما اتقفلش أي جولة — أول ملخّص بيوصل بعد أول جولة. |
| `leagues.digest.counts` | 403 | summary line | {digest.playerCount} players · {digest.roundsClosed} rounds · {digest.duels.open} open duels | {digest.playerCount} لاعب · {digest.roundsClosed} جولة · {digest.duels.open} مبارزة مفتوحة |
| `leagues.digest.upcoming` | 420 | list item | Round {round} · {date} | جولة {round} · {date} |
| `leagues.digest.openDuel` | 458 | list item | {slug}: {a} vs {b} → {result} | {slug}: {a} ضد {b} ← {result} |
| `leagues.common.draw` | 458 | value | draw | تعادل |

## Your leagues

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.list.title` | 489 | section header | Your leagues | دورياتك |
| `leagues.list.empty.title` | 491 | empty title | No leagues yet | لسه مفيش دوريات |
| `leagues.list.empty.body` | 491 | empty body | Create a season and invite study partners — everyone starts in bronze. | اعمل موسم واعزم زملاء المذاكرة — الكل بيبدأ في البرونزية. |
| `leagues.list.due` | 513 | badge | due | مستحقّة |
| `leagues.list.round` | 511 | badge/meta | round {n} | جولة {n} |
| `leagues.list.meta` | 519 | meta line | {slug} · season from {date} · {days}-day rounds · ↑ {up} ↓ {down} | {slug} · الموسم من {date} · جولات {days} يوم · ↑ {up} ↓ {down} |
| `leagues.list.leader` | 773 | meta line | Leader: {name} | المتصدّر: {name} |
| `leagues.list.players` | 791 | meta line | {count} players | {count} لاعب |

## Create a league

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.create.title` | 532 | section header | Create a league | اعمل دوري |
| `leagues.create.id` | 552 | field label | League id | معرّف الدوري |
| `leagues.create.name` | 558 | field label | Title | الاسم |
| `leagues.create.roundDays` | 564 | field label | Round length (days) | طول الجولة (بالأيام) |
| `leagues.create.submit` | 573 | button | Create league | اعمل الدوري |

## Join a league

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.join.title` | 579 | section header | Join a league | انضم لدوري |
| `leagues.join.handle` | 597 | field label | Your handle | المعرّف بتاعك |
| `leagues.join.submit` | 606 | button | Join in bronze | انضم في البرونزية |

## Export and import

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.transfer.title` | 648 | section header | Export / import | تصدير واستيراد |
| `leagues.transfer.failed` | 655 | error panel title | Transfer failed | النقل ما تمّش |
| `leagues.transfer.exportId` | 663 | field label | League id to export | معرّف الدوري اللي هتصدّره |
| `leagues.transfer.export` | 675 | button | Export | صدّر |
| `leagues.transfer.exported` | 681 | field label | Exported transfer file (copy and save as .json) | ملف النقل المصدَّر (انسخه واحفظه باسم .json) |
| `leagues.transfer.import` | 705 | field label | Import a transfer file (paste its JSON) | استورد ملف نقل (الصق الـJSON بتاعه) |
| `leagues.transfer.importSubmit` | 710 | button | Import as new league | استورده كدوري جديد |
| `leagues.transfer.badJson` | 695 | error line | That is not valid JSON — paste the exported transfer file. | ده مش JSON سليم — الصق ملف النقل اللي صدّرته. |
| `leagues.transfer.imported` | 700 | notice | League imported as a new league. | الدوري اتستورد كدوري جديد. |

## Division, standings, movement

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.division.title` | 1191 | section header | {tier} division | فئة {tier} |
| `leagues.division.players` | 1192 | meta line | {count} players | {count} لاعب |
| `leagues.division.empty` | 1198 | empty body | Empty division. | الفئة فاضية. |
| `leagues.division.points` | 1206 | table cell | {points} pts | {points} نقطة |
| `leagues.division.elo` | 1206 | table cell | · elo {elo} | · إيلو {elo} |
| `leagues.division.noWinners` | 1217 | empty body | No closed rounds named a {tier} winner yet. | لسه مفيش جولة اتقفلت وحدّدت فايز في {tier}. |
| `leagues.division.roundLine` | 1224 | list item | round {n} | جولة {n} |
| `leagues.division.movement` | 1240 | badge | {handle} {kind} (r{n}) | {handle} {kind} (جولة {n}) |
| `leagues.division.roundWinners` | 1215 | section label | Round winners | فايزين الجولات |
| `leagues.division.movementLabel` | 1234 | section label | Movement | الحركة بين الفئات |
| `leagues.division.roundHistory` | 961 | list item | Round {n} · {date} · ↑{up} ↓ {down} | جولة {n} · {date} · ↑{up} ↓ {down} |

## Round control

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.round.title` | 940 | section header | Round control | التحكّم في الجولة |
| `leagues.round.explainer` | 941 | body | Closing a round promotes the top {up} scorers in each division (you must score to advance) and relegates the bottom {down}. | قفل الجولة بيرقّي أعلى {up} في كل فئة (لازم تسجّل نقاط عشان تتقدّم) ويهبّط آخر {down}. |
| `leagues.round.close` | 955 | button | Close round {n} | اقفل الجولة {n} |

## Friendly points

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.points.title` | 835 | section header | Friendly points (self-reported) | نقاط ودّية (بتسجيلك إنت) |
| `leagues.points.handle` | 889 | field label | Handle | المعرّف |
| `leagues.points.reviews` | 895 | field label | Reviews done | عدد المراجعات اللي خلّصتها |
| `leagues.points.focus` | 901 | field label | Focus minutes | دقايق التركيز |
| `leagues.points.sync` | 934 | button | Sync {handle} from my activity | زامن {handle} من نشاطي |
| `leagues.points.award` | 915 | button | Award points | سجّل النقاط |

## Profile

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.profile.failed` | 1027 | error panel title | Profile failed to load | البروفايل ما اتحمّلش |
| `leagues.profile.practice` | 1046 | badge | practice | تدريبي |
| `leagues.profile.rank` | 1044 | meta line | rank #{n} | المركز #{n} |
| `leagues.profile.elo` | 1045 | meta line | elo {elo} | إيلو {elo} |
| `leagues.profile.seasonPoints` | 1054 | meta line | {points} season · {won} rounds won | {points} في الموسم · كسبت {won} جولة |
| `leagues.profile.record` | 1060 | meta line | {w}W · {d}D · {l}L | {w} فوز · {d} تعادل · {l} خسارة |
| `leagues.profile.thisRound` | 1050 | section label | This round | الجولة دي |
| `leagues.profile.achievements` | 1088 | section label | Achievements ({count}) | الإنجازات ({count}) |
| `leagues.profile.eloTrajectory` | 1069 | section label | Elo trajectory | مسار الإيلو |
| `leagues.profile.noDuels` | 1071 | empty body | No league duels yet. | لسه مفيش مبارزات في الدوري. |
| `leagues.profile.duelsTitle` | 1059 | section label | Duels | المبارزات |
| `leagues.profile.accuracyTies` | 1063 | caption | accuracy first, speed breaks ties | الدقة الأول، والسرعة هي اللي تفصل في التعادل |

## Head to head

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.h2h.title` | 1291 | section header | Head-to-head | المواجهات المباشرة |
| `leagues.h2h.failed` | 1298 | error panel title | Head-to-head failed | المواجهات المباشرة ما اتحمّلتش |
| `leagues.h2h.playerA` | 1305 | field label | Player A | اللاعب الأول |
| `leagues.h2h.playerB` | 1314 | field label | Player B | اللاعب التاني |
| `leagues.h2h.compare` | 1331 | button | Compare | قارن |
| `leagues.h2h.practiceBlurb` | 1292 | body | The full friendly rivalry record between two players: every duel they played, accuracy, speed and streaks. | سجل المواجهة الودّية الكامل بين لاعبين: كل مبارزة لعبوها، والدقة، والسرعة، والسلاسل. |
| `leagues.h2h.blurb` | 1292 | body | The full rivalry record between two players: every duel they played, accuracy, speed, streaks and the Elo gap. | سجل المواجهة الكامل بين لاعبين: كل مبارزة لعبوها، والدقة، والسرعة، والسلاسل، وفارق الإيلو. |
| `leagues.h2h.duelCount` | 1338 | summary | {count} duel / {count} duels | مبارزة واحدة / {count} مبارزات |
| `leagues.h2h.leads` | 1341 | summary | {leader} leads by {edge} | {leader} متقدّم بـ{edge} |
| `leagues.h2h.allSquare` | 1344 | summary | All square | متعادلين |
| `leagues.h2h.elo` | 1347 | summary | Elo {a} vs {b} | إيلو {a} ضد {b} |
| `leagues.h2h.record` | 1367 | table cell | {wins} wins · {acc} accuracy · {speed}ms avg correct · streak {streak} | {wins} فوز · دقة {acc} · متوسط {speed} مللي ثانية للإجابة الصح · سلسلة {streak} |
| `leagues.h2h.perDuel` | 1378 | list item | {duelId} → {winner} | {duelId} ← {winner} |

## Duels tab

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.duels.pick.title` | 744 | empty title | Pick a league | اختار دوري |
| `leagues.duels.pick.body` | 744 | empty body | Create or select a league on the Overview tab first. | اعمل دوري أو اختاره من تبويب النظرة العامة الأول. |
| `leagues.duels.inside` | 1444 | empty body | Duels live inside a league season. | المبارزات بتبقى جوّه موسم دوري. |
| `leagues.duels.in` | 1450 | section header | Duels in {league} | المبارزات في {league} |
| `leagues.duels.col.player` | 1455 | column header | player | اللاعب |
| `leagues.duels.col.record` | 1456 | column header | W-L-D | ف-خ-ت |
| `leagues.duels.col.winRate` | 1457 | column header | win% | نسبة الفوز |
| `leagues.duels.col.accuracy` | 1458 | column header | accuracy | الدقة |
| `leagues.duels.col.streak` | 1459 | column header | streak | السلسلة |
| `leagues.duels.bestStreak` | 1472 | table cell | {n}W (best {best}) | {n} فوز (أحسن {best}) |
| `leagues.duels.empty.title` | 1480 | empty title | No duels yet | لسه مفيش مبارزات |
| `leagues.duels.empty.body` | 1480 | empty body | Challenge a rival to a recall duel — accuracy first, speed breaks ties. | اتحدّى حد من المنافسين على مبارزة استرجاع — الدقة الأول، والسرعة هي اللي تفصل في التعادل. |
| `leagues.duels.play` | 1499 | button | Play | العب |
| `leagues.duels.rematch` | 1516 | button | Rematch | مبارزة تانية |
| `leagues.duels.new` | 1531 | button | New duel | مبارزة جديدة |
| `leagues.duels.status.open` | 1520 | badge | open | مفتوحة |
| `leagues.duels.status.wonBy` | 1520 | badge | won by {name} | كسبها {name} |
| `leagues.duels.status.draw` | 1520 | badge | draw | تعادل |

## New duel form

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.duelForm.id` | 1570 | field label | Duel id (auto-generated when empty) | معرّف المبارزة (بيتولّد لوحده لو سِبته فاضي) |
| `leagues.duelForm.challenger` | 1576 | field label | Challenger | المتحدّي |
| `leagues.duelForm.opponent` | 1582 | field label | Opponent | الخصم |
| `leagues.duelForm.fromDeck` | 1589 | section label | Build the duel from one of your decks | اعمل المبارزة من واحد من مجموعاتك |
| `leagues.duelForm.promptCount` | 1610 | field label | Prompt count | عدد الأسئلة |
| `leagues.duelForm.advanced` | 1623 | section label | Advanced: raw deck id or prompt lines | متقدّم: معرّف مجموعة أو أسطر أسئلة خام |
| `leagues.duelForm.deckId` | 1628 | field label | Deck id (build prompts from its cards) | معرّف المجموعة (الأسئلة بتتبني من كروتها) |
| `leagues.duelForm.promptLines` | 1634 | field placeholder | Prompts — one per line: id::question::answer1\|answer2 | الأسئلة — سؤال في كل سطر: id::question::answer1\|answer2 |
| `leagues.duelForm.create` | 1648 | button | Create duel | اعمل المبارزة |

## Playing a duel

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.play.title` | 1654 | section header | Play a duel | العب مبارزة |
| `leagues.play.how` | 1658 | body | Press ▶ next to an open duel — questions come one at a time and your answer time is measured automatically. | اضغط ▶ جنب أي مبارزة مفتوحة — الأسئلة بتيجي واحدة واحدة، ووقت إجابتك بيتقاس أوتوماتيك. |
| `leagues.play.none` | 1663 | empty body | No open duels waiting for answers. | مفيش مبارزات مفتوحة مستنية إجابات. |
| `leagues.play.answersAdvanced` | 1674 | section label | Advanced: paste raw answer lines | متقدّم: الصق أسطر إجابات خام |
| `leagues.play.duelId` | 1700 | field label | Duel id | معرّف المبارزة |
| `leagues.play.sideA` | 1710 | field label | Side A | الطرف الأول |
| `leagues.play.sideB` | 1717 | field label | Side B | الطرف التاني |
| `leagues.play.answerLines` | 1722 | field placeholder | Answers — one per line: promptId::answer::milliseconds | الإجابات — إجابة في كل سطر: promptId::answer::milliseconds |
| `leagues.play.submitAnswers` | 1732 | button | Submit answers | ابعت الإجابات |
| `leagues.play.failed` | 1812 | error panel title | Duel failed to load | المبارزة ما اتحمّلتش |
| `leagues.play.loading` | 1817 | loading line | Loading duel… | بتحميل المبارزة… |
| `leagues.play.playingAs` | 1853 | meta line | {duel} — playing as {player} | {duel} — بتلعب كـ{player} |
| `leagues.play.question` | 1888 | progress line | Question {n} of {total} | سؤال {n} من {total} |
| `leagues.play.yourAnswer` | 1895 | field label | Your answer | إجابتك |
| `leagues.play.next` | 1907 | button | Next question | السؤال اللي بعده |
| `leagues.play.finish` | 1907 | button | Finish duel | خلّص المبارزة |
| `leagues.play.cancel` | 1909 | button | Cancel | إلغاء |
| `leagues.play.timingNote` | 1913 | caption | Your time per question is measured automatically and breaks accuracy ties. | وقتك في كل سؤال بيتقاس أوتوماتيك، وهو اللي يفصل لو الدقة متعادلة. |
| `leagues.play.noPrompts` | 1918 | empty body | This duel has no prompts. | المبارزة دي مفيش فيها أسئلة. |

## Tournaments

| key | line | kind | English | Arabic |
| --- | --- | --- | --- | --- |
| `leagues.tournament.inside` | 1944 | empty body | Tournaments are seeded from league rivals. | البطولات بتتبني من منافسين الدوري. |
| `leagues.tournament.in` | 1950 | section header | Tournaments in {league} | البطولات في {league} |
| `leagues.tournament.empty.title` | 1952 | empty title | No tournaments yet | لسه مفيش بطولات |
| `leagues.tournament.empty.body` | 1952 | empty body | Seed a single-elimination bracket — byes advance automatically. | ابدأ جدول خروج المغلوب — اللي مالوش خصم بيتأهّل لوحده. |
| `leagues.tournament.new` | 2014 | section header | New tournament | بطولة جديدة |
| `leagues.tournament.id` | 2040 | field label | Tournament id | معرّف البطولة |
| `leagues.tournament.seeds` | 2052 | field label | Seeds (comma-separated handles) | البذور (المعرّفات مفصولة بفاصلة) |
| `leagues.tournament.seedFromStandings` | 2077 | button | Seed from standings | خد البذور من الترتيب |
| `leagues.tournament.create` | 2088 | button | Create bracket | اعمل الجدول |
| `leagues.tournament.record` | 2094 | section header | Record a match result | سجّل نتيجة مباراة |
| `leagues.tournament.round` | 2118 | field label | Round | الجولة |
| `leagues.tournament.position` | 2124 | field label | Position | المركز |
| `leagues.tournament.winner` | 2130 | field label | Winner handle | معرّف الفايز |
| `leagues.tournament.recordSubmit` | 2139 | button | Record result | سجّل النتيجة |
| `leagues.tournament.status.open` | 1964 | badge | open | مفتوحة |
| `leagues.tournament.status.champion` | 1964 | badge | champion: {name} | البطل: {name} |
| `leagues.tournament.match` | 1974 | list item | R{round} #{position}: {a} vs {b} → {winner} | جولة {round} #{position}: {a} ضد {b} ← {winner} |
| `leagues.tournament.wins` | 1998 | table cell | {n} wins | {n} فوز |
| `leagues.common.vs` | 458 | separator | vs | ضد |

## The recurring vocabulary, decided once

| term | Arabic | why, and what it must not drift into |
| --- | --- | --- |
| league | دوري | The thing you join. A season is *inside* it, so «دوري» is never used for a season. |
| season | موسم | «الموسم من {date}»، «{n} في الموسم». Not «مباراة» and not «دورة» - دورة is a course in this app. |
| round | جولة | The unit that closes and promotes. Never «دور»: in Egyptian «الدور» reads as "turn". |
| division / tier | فئة | «فئة {tier}». The colour names stay transliterated as the app already has them: البرونزية، الفضية، الذهبية، البلاتينية، الماسية. |
| standings | الترتيب | A heading. The ordering inside a division, not the whole league table. |
| points | نقاط | «{n} نقطة». Singular counted form: «نقطة» after 3-10, «نقاط» otherwise - the plural block carries it. |
| Elo | إيلو | Transliterated, capital E in English, «إيلو» in Arabic. Never «التقييم» - that is a review. |
| duel | مبارزة | Recall duel is «مبارزة استرجاع». The verb is «اتحدّى» (challenge), not «تحدّى» in the imperative. |
| streak | سلسلة | «السلسلة»، «أحسن {n}». Not «سلسلة انتصارات» - a streak here can be of answers, not only wins. |
| promotion | ترقية | Verb: «بيرقّي»، noun: «الترقية». |
| relegation | هبوط | Verb: «يهبّط»، noun: «الهبوط». Never «إنزال». |
| tournament | بطولة | The event. The bracket is «الجدول». |
| bracket | جدول | «جدول خروج المغلوب» for single elimination. |
| seed / seeded | بذور / بيتبني من | «البذور» as a noun, «خد البذور من الترتيب» as the button. A bye is «بيتأهّل لوحده» rather than a noun. |
| handle | معرّف | «المعرّف بتاعك». Not «اسم المستخدم» - the page's own word is short. |
| accuracy | الدقة | Speed is «السرعة». The tie-break sentence is fixed: «الدقة الأول، والسرعة هي اللي تفصل في التعادل» and appears three times, so it must read identically in all three. |
| self-reported | بتسجيلك إنت | «نقاط ودّية (بتسجيلك إنت)» - the parenthesis is doing the honesty work, so it stays. |
| friendly / practice | ودّي / تدريبي | A practice league is «دوري ودّي»; the badge on a profile is «تدريبي». Different words on purpose: one is the league's kind, the other is the player's mode. |

Numbers: every counted noun above is written so the plural block can carry it. No Arabic value in this
table contains a bare digit; where the English had one it is either a placeholder or a word («بعد أول
جولة», «مفيش جولة اتقفلت»).

## Strings I opened the file for

The sheet gives a line and a kind; these needed the markup to decide, because the same English word
reads differently as a header, a badge and a button:

- `due` (513) - a `<Badge tone="warning">`, not a due date sentence: «مستحقّة».
- `practice` (1046) - a `<Badge>` on the profile, so the adjective «تدريبي», not the league kind.
- `empty` (796) - a bare `<p>empty</p>`. See flags.
- `Friendly points (self-reported)` (835) and `Round control` (940) - both `<h2>`, so sentence-case headings rather than labels.
- `player`, `W-L-D`, `win%`, `accuracy`, `streak` (1455-1459) - `<th>` column headers, lower case in English. Arabic does not carry that case signal, so they are written as short nouns.
- `Press ▶ next to an open duel…` (1658) - body copy split across lines; the ▶ is markup, so it stays inline in the Arabic.
- `Round winners` (1215) and `Movement` (1234) - small `<p>` section labels above lists, not headings.
- `Duels in {selected}` (1450), `Tournaments in {selected}` (1950), `{tier} division` (1191) - `<h2>` with an interpolated name, so the name stays at the end where Arabic reads it naturally.

## Flagged: should not be a key

| line | string | why |
| --- | --- | --- |
| 796 | `empty` | A debug placeholder in a `<p>` that renders the word "empty" to a reader. It is not copy; it should be a real empty state or nothing. Keying it would preserve the defect in two languages. |
| 452 | `{a.handle} — {a.achievementId}` | Joins a handle to an achievement **id** (not its title) and shows the raw id. A key cannot fix that; it needs the achievement's title, which means a lookup the page does not do. |
| 1114 | `draw` / `won` / `lost` | Three status words built as ternaries inside a data list. They are real copy and I have values for them («تعادل»، «كسبت»، «خسرت»), but they belong to the shared status vocabulary rather than to this page - if another page already has a `*.status.won`, use that key instead of a new one. |
| 365, 397, 1009, 1036, 1410, 2086 | `Promise`, `0 ? 'success' : delta`, `setError('failed to load profile')`, `e.eloAfter`, `d.status === 'open'`) ?? []`, `s.trim()).length` | Extractor noise from my own scan of the file, not strings. Listed so nobody mistakes them for misses. |
| 420, 1974 | `R{round}` / `R{round} #{position}` | An English abbreviation ("R" for round) inside a template. In Arabic it becomes «جولة {round}»، so the letter must not survive as a literal. |

## Three values that keep Latin on purpose

- The two placeholder examples (`id::question::answer1|answer2` and `promptId::answer::milliseconds`) are
  **parser syntax, not prose**: the reader types those tokens, so the tokens stay exactly as the code
  parses them. Only the words around them are Arabic. Translating `answer` there would make the example
  wrong.
- `.json` and `JSON` stay Latin in three values. It is a file format, the same way the app already keeps
  `.txt` and `Anki` Latin in its Arabic copy. If the Arabic gate flags them, they need a bidi-isolated
  keep rather than a translation.

## Two things the other side needs to know

1. **Two keys already exist in the page and are not in this table's count**: `leagues.refresh.failed` and
   `leagues.points.notCredited` (both already called through `t`). I included their Arabic above so the
   page does not end up half-translated, but they are not new strings.
2. **Three sentences repeat verbatim** and must be one key each, not three: the accuracy tie-break line
   (1063, 1480, 1913), `Duels` as a tab and as a section label, and `draw` as a value in three places.
   The English repeats because the page repeats it; the Arabic repeating three times is how a locale
   drifts.


## The counted values, with all six Arabic categories

Shape is the one the catalogs already use (`a11-metacognition.ar.ts`, `a11-weakness-history.ar.ts`):
`{var, plural, zero {…} one {…} two {…} few {# …} many {# …} other {# …}}`, with words in `zero`, `one`
and `two`, and `#` in the rest.

The first three are single keys. The fourth row is not a string but **nine** catalog keys that all hold
the same `{minutes} min`, so what follows covers twelve keys in total, and the plural gate's unclassified
count falls by twelve when these land.


Shape is the one the catalogs already use (`a11-metacognition.ar.ts`, `a11-weakness-history.ar.ts`):
`{var, plural, zero {…} one {…} two {…} few {# …} many {# …} other {# …}}`. Words in `zero`, `one`
and `two`; `#` in `few`, `many` and `other`.

## 1. `exam.statistics.repeated.capped` - are-analytics

Arabic (replaces `تُعرض أكثر {shown} سؤالا خطأ؛ وهناك {more} غيرها أُخطئ فيها مرتين أو أكثر.`):

```
تُعرض أكثر {shown, plural, zero {صفر سؤال} one {سؤال واحد} two {سؤالين} few {# أسئلة} many {# سؤالًا} other {# سؤال}} خطأ؛ وهناك {more, plural, zero {صفر سؤال آخر} one {سؤال آخر} two {سؤالين آخرين} few {# أسئلة أخرى} many {# سؤالًا آخر} other {# سؤال آخر}} أُخطئ فيها مرتين أو أكثر.
```

English, which needs the same two counts so the pair stays readable:

```
Showing the {shown, plural, one {# most-missed question} other {# most-missed questions}}; {more, plural, one {# more has} other {# more have}} been missed twice or more.
```

Note on «أكثر»: it is the superlative ("the most-missed"), not «أكثر من» ("more than"). That is why the
counted noun follows it directly and why `two` is «سؤالين» rather than «سؤالان» - the noun stays in the
oblique form the existing sentence already put it in.

## 2. `exam.board.tile.meanSuppressed` - are-board

Arabic (replaces `يظهر متوسط الصف بعد {min} جلسات مصححة`):

```
يظهر متوسط الصف بعد {min, plural, zero {صفر جلسة مصححة} one {جلسة مصححة واحدة} two {جلستين مصححتين} few {# جلسات مصححة} many {# جلسة مصححة} other {# جلسة مصححة}}
```

English (replaces `Class average shows after {min} scored sittings`):

```
Class average shows after {min, plural, one {# scored sitting} other {# scored sittings}}
```

«بعد» takes the genitive, which is why `two` is «جلستين» and the 11+ form is the singular «جلسة».

## 3. `exam.resume.timeLeft` - l8-platform-a11y

Arabic (replaces `متبقي {minutes} دقيقة`):

```
متبقي {minutes, plural, zero {صفر دقيقة} one {دقيقة واحدة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}
```

English stays `{minutes} min left`: "min" does not inflect, so the English side gains nothing from a block
and the Arabic side is the one carrying the categories.

## 4. The nine `{minutes} دقيقة` keys

The gate's table lists one row per catalog key, so the row that read as a single string is nine keys. All
nine hold the identical English `{minutes} min` and the identical Arabic `{minutes} دقيقة` on current main,
so this is one decision recorded once and applied nine times.

| key | lane | what the number is |
| --- | --- | --- |
| `a14.hand.plan.blockMinutes` | a14-hand-marks | the length of one block in a hand-built plan |
| `c4.scene.dayTotals.row` | c4-focus-scene | a day's total in the focus scene |
| `focWeek.pvd.minutes` | foc-week | planned and focused minutes for a row of planned-vs-done |
| `template.widget.studyTimer.minutes` | l11-template-builder | the study timer widget's set minutes |
| `planner.day.blocksMinutes` | l11b-planner-day | the day's block minutes in the planner |
| `path.effort` | l2-pages-collab | a learning-path step's time estimate (`step.effortMinutes`) |
| `exam.profiles.minutes` | l8-platform-a11y | an exam profile's total time (`config.timing.totalMinutes`) |
| `s54.flowstate.minutes.value` | s54-hud-keys | minutes in the flow-state HUD |
| `widgets.preview.minutes` | wgt-home-widgets | focus minutes today, in the widget preview |

I read each call site rather than trusting the shared string, because `path.effort` and
`planner.day.blocksMinutes` could have been something else - effort as a rating, a count of blocks. They
are not: all nine render a duration in minutes next to a label, so one block is right and nine blocks would
only invite nine words for one thing.

The block, and the same value in all nine:

```
{minutes, plural, zero {صفر دقيقة} one {دقيقة واحدة} two {دقيقتان} few {# دقائق} many {# دقيقة} other {# دقيقة}}
```

**Why `two` is «دقيقتان» here and «دقيقتين» in section 3.** These nine render a bare count beside a label,
so the dual is nominative. Section 3's `exam.resume.timeLeft` follows «متبقي», which governs the genitive,
so its dual keeps the «ين» form. Same noun, different position in the sentence: a block copied from one
into the other is wrong in exactly one number.

**Zero is not decoration.** `widgets.preview.minutes` is called with `snapshot?.focusMinutesToday ?? 0`, so
zero reaches the shipped UI and needs a word rather than `# دقيقة`.

**The ratchet.** `scripts/check-plural-forms.mjs:150` walks `Object.entries(ALL_AR)`, so these land as nine
rows and the gate's unclassified count falls by nine, not by one.

## Vocabulary settled here

| counted noun | zero | one | two | few | many | other |
| --- | --- | --- | --- | --- | --- | --- |
| سؤال (question) | صفر سؤال | سؤال واحد | سؤالين | # أسئلة | # سؤالًا | # سؤال |
| جلسة مصححة (scored sitting) | صفر جلسة مصححة | جلسة مصححة واحدة | جلستين مصححتين | # جلسات مصححة | # جلسة مصححة | # جلسة مصححة |
| دقيقة (minute) | صفر دقيقة | دقيقة واحدة | دقيقتين | # دقائق | # دقيقة | # دقيقة |

Two conventions worth stating because they are what a wrong plural block usually gets wrong: the 11-99
form is the **singular accusative** («سؤالًا»، «دقيقة»), and after a preposition that governs the genitive
the dual loses its ن («جلستين»، «سؤالين»، «دقيقتين»). Neither is a choice; both follow from the number.
Note that «دقيقة» has two duals in play: «دقيقتان» when it stands as a bare count (section 4) and
«دقيقتين» when something governs it (section 3).
