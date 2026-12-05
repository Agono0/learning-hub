> EVIDENCE: Edraak, docs only. Terms URL unresolved, license unknown, claims are dated.

# Chunk 07 — Edraak (Arabic learning tools lane)

- Lane: Arabic learning tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: terms-of-service URL not located in fetched sources [license terms URL unknown — no /terms/ page resolved on edraak.org; the official blog's registration walkthrough references agreeing to "شروط الخدمة وسياسة الخصوصية" (terms of service and privacy policy) without a fetched URL]. Documented facts: the Queen Rania Foundation page describes Edraak as a non-profit initiative that "capitalized on regional Arab talent to leverage technology developed by the Harvard-MIT consortium, edX", and states all courses are free. Research used official public pages only (qrf.org, edraak.org, official help centers, official blog). No source code read.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://qrf.org/en/who-we-are/affiliated-organizations/edraak (Queen Rania Foundation page)
2. https://www.edraak.org/ (platform homepage; JS app, limited static content)
3. https://help.edraak.org/hc/ar/articles/31913367621138 (certificates after each course; updated 2026-11-17)
4. https://help.edraak.org/hc/ar (main help center)
5. https://continueslearninghelp.edraak.org/hc/ar/articles/360000597169 (what are Edraak specializations; updated 2022-07-15)
6. https://help.edraak.org/hc/ar/articles/360000030989 (grades page / progress tracking; updated 2026-10-20)
7. https://k12help.edraak.org/hc/ar/articles/360000016045 (K-12 subjects; updated 2025-10-12)
8. https://blog.edraak.org/how-to-use-edraak/ (official blog guide, 2021-04-25)

## Feature 1: Platform positioning and scale

Behavior (as documented):

- Non-profit Arabic MOOC platform, an initiative of the Queen Rania Foundation, launched 2014 by Queen Rania of Jordan.
- Built leveraging "technology developed by the Harvard-MIT consortium, edX".
- Offers free Arabic MOOCs to Arabic-speaking learners worldwide; subjects: business, humanities, arts, self-development, citizenship, innovation, STEM; subjects chosen based on market needs.
- Stated impact: 10 million learners signed up, 300+ courses, 20M+ certificates issued (QRF page).
- Edraak also builds custom platforms for partner organizations (used as internal-training SPOCs or public e-learning platforms).
- Registration: email, full name (appears on the certificate; changeable later), unique public username (shown in course discussions; NOT changeable later; no spaces — underscores/hyphens suggested), password, consent to terms and age confirmation; email activation required. All courses are free with no admission rejection.

## Feature 2: Courses, progress, and certificates

Behavior (as documented):

- Courses are not just videos: they include discussions with classmates and teaching staff, and quizzes/assignments (اختبارات وواجبات).
- The Grades page (صفحة العلامات) tracks per-course marks; a completion certificate is issued when the learner reaches the course's passing grade.
- Certificate rule: a completion certificate is granted after successfully finishing all course requirements; some courses marked as "quick courses" (دورات سريعة) do NOT grant completion certificates (examples given: العصر الجديد للتعليم والتعلم, التوازن بين العمل والحياة).
- Specializations (تخصصات): a series of courses on one topic for deeper mastery; the learner finishes with an exam or a practical project, then can issue a specialization completion certificate. Learners can also take individual courses without joining the full specialization.

## Feature 3: K-12 school platform (إدراك للتعلم المدرسي)

Behavior (as documented):

- Separate platform and help center (k12help.edraak.org).
- Subjects available: Mathematics and English Language for all grades (per help article updated 2025-10-12).
- Queen Rania launched KG-to-grade-5 mathematics curricula on the K-12 platform (QRF press page).
- English URLs exist for K-12 content (e.g., /en/k12/math-g2-eg-vv1/ — "Mathematics for Grade 2 - Egypt"), showing country-tagged curricula (Egypt).

## Arabic / RTL / i18n behavior (observed evidence only)

- The platform is Arabic-first: homepage, registration flow, help centers (main, continuous-learning, K-12) are in Arabic with Arabic UI; the QRF page calls it "the first non-profit Arabic MOOC platform".
- English-locale pages exist for some content (e.g., the K-12 Egypt math page under /en/), observed as a per-content locale rather than a full site mirror [U how complete the English UI is].
- Display-name guidance in Arabic content uses Arabic examples; usernames must be unique without spaces (Arabic username examples given with underscores).
- [U] Hijri calendar usage: not documented in fetched sources.
- [U] Diacritic-insensitive search or Arabic text normalization: not documented in fetched sources.

## Proposed place in our app (design only, not implemented)

- Mechanic: course completion rules — certificate gated on reaching a passing grade, with a visible grades page; a separate "no-certificate" flag for quick/informal courses.
- Mechanic: specialization = ordered series of courses ending in an exam or practical project, with its own certificate; courses can also be taken standalone.
- Mechanic: discussion forums attached to courses with a public immutable username (vs a changeable certificate name) — a two-name identity model.
- Data model: free-access MOOC catalog with country-tagged school curricula (K-12) as a separate vertical.
- i18n: Arabic-first UI with per-content locale variants (observed Edraak pattern; candidate for our Arabic/English product).

## Acceptance criteria (unexecuted — design verification only)

- [ ] A course can be marked certificate-granting or not; completion certificates require meeting the passing grade across required items.
- [ ] A grades page shows per-course progress and marks to the learner.
- [ ] A specialization groups courses, ends with an exam or project, and issues its own certificate.
- [ ] Registration separates a certificate display name (changeable) from a unique public username (immutable).
- [ ] Arabic UI is complete including help content, with English variants per content item where offered.

## Gaps / unverified

- [U] Terms-of-service URL and exact license wording (not located).
- [U] Pricing for anything beyond "all courses free" (e.g., partner/SPOC business terms).
- [U] Hijri support; Arabic search normalization; question-bank formats inside courses.
- [U] Whether certificates are verifiable online (verification portal not fetched).
