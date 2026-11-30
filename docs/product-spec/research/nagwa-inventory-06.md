> EVIDENCE: Nagwa, replacement for nagwa-inventory-06.md, zero extra credit. Terms restrict automated access, no collection.

# Chunk 06 — Nagwa (Arabic learning tools lane)

- Lane: Arabic learning tools (learning-hub research)
- Retrieval date: 2026-11-29 (Africa/Cairo)
- License check: Nagwa is a proprietary edtech service. Terms URL: https://www.nagwa.com/en/terms/ (retrieved 2026-11-29 01:33 EET; page marked "Last modified: 22 September 2026"). Quoted line: "All Content, and all intellectual property rights in the Services, belong to Nagwa or to our licensors." The terms also prohibit, per the same page, recording/copying content and using "any automated means to access, scrape, or extract Content from the Services." Important distinction: this research fetched publicly rendered pages only (about, terms, catalog landing pages) and did NOT access any restricted content; however, fetching public pages does not by itself resolve the terms' automated-access restriction, and no permission to collect content was inferred or is claimed. Everything below is a behavioral description of the public product pages for evaluation purposes only; no Nagwa content is copied into learning-hub. No source code read.
- Overlap caution: nothing here is claimed new or distinct for learning-hub; the peer holds earlier chunks we cannot check. Comparisons marked candidate/unverified.

## Sources (all retrieved 2026-11-29)

1. https://www.nagwa.com/en/about/ (About Us; last modified 2025-03-05)
2. https://www.nagwa.com/en/terms/ (Terms and Conditions; last modified 2026-09-22)
3. https://www.nagwa.com/en/eg/ (Nagwa Classes, Egypt catalog)
4. https://www.nagwa.com/en/eg/10/ (Egypt First Year of Secondary School catalog)
5. https://www.nagwa.com/en/us/ (Nagwa Stax, US catalog)
6. https://www.nagwa.com/ar/ (Arabic homepage)

## Feature 1: Company and product line

Behavior (as documented):

- Nagwa is a British edtech company with 850+ employees across Windsor and Cairo, serving millions of students worldwide. Mission: "educate the world."
- Two product lines observed:
  - Nagwa Classes (Egypt path, /en/eg/): live interactive classes with expert teachers.
  - Nagwa Stax (US path, /en/us/): "Your books, powered by AI" — AI analyzes textbooks and breaks them into bite-sized, digestible segments for curriculum navigation.
- Apps exist on App Store, Google Play, and AppGallery (badges shown).

## Feature 2: Catalog structure (Egypt Classes)

Behavior (as documented):

- Organized by country curriculum, then school stage (Primary years 1-6 visible), then subject, then term offering.
- Subjects appear in both Arabic-medium and English-medium variants where applicable, e.g., for First Year of Secondary: اللغة العربية, English, الرياضيات, Mathematics, التاريخ, الفلسفة والمنطق, Integrated Science, العلوم المتكاملة.
- Term offerings labeled "First Term • Final Revision" and "Second Term • Full Curriculum".
- Classes marketing points: Interactive Sessions, Chat & Messaging, Realistic Exam Questions.

Parameters / limits / data fields:

- Course identity = (country, stage/year, subject, language-medium variant, term, offering type: final revision vs full curriculum).
- [U] Whether practice question banks, worksheets, or progress reports are exposed per class on the public pages: not visible in fetched pages (marketing-level only).

## Feature 3: Live class mechanics and recording policy (terms)

Behavior (as documented; terms clauses 11.7-11.9):

- Nagwa may record live classes, make recordings available for purchase by other users, and use extracts for marketing.
- Recordings may include student audio and chat messages contributed during the session; a user can opt out of their contribution being used in such material by emailing nagwa@nagwa.com.
- Students must not record, screen-record, download, copy, capture, share, publish, or distribute any part of a live session or recording.
- Subscribed access is a personal, non-exclusive, non-transferable, revocable license for the subscribed class on a personal device (printing individual pages allowed), for personal non-commercial educational use.
- Prohibited: sharing account logins, any commercial use or building competing products from the content, modifying/translating content, reverse engineering, automated access/scraping.

## Feature 4: Nagwa Stax (AI textbook segmentation)

Behavior (as documented):

- AI analyzes textbooks and segments them into "bite-sized, digestible" pieces; positioned as curriculum navigation and topic mastery through "intelligent content organization".
- US catalog structure: Elementary (years 1-5) and Middle School (years 1-3 shown); subjects include English Language Arts, Mathematics, Science, Music, Physical Education, Social Studies, Visual Arts, Technology and Computer Science, Computer Science, Career and Technical Education.
- [U] Whether Stax content is also offered in Arabic: the Arabic homepage leads with Stax (fully Arabic marketing copy) while listing US subject names in English; an Arabic-medium Stax catalog was not observed.

## Arabic / RTL / i18n behavior (observed evidence only)

- The Arabic homepage (/ar/) is fully Arabic-localized chrome and marketing copy (e.g., "تمتع بكتب تفاعلية مدعومة بالذكاء الاصطناعي"), served on a locale path.
- On the Arabic page, US-curriculum subject names remain in English while grade/stage labels are Arabic (mixed-language catalog presentation) — observed.
- The Egypt catalog shows Arabic-subject titles in Arabic script and English-medium subjects in English side by side — a bilingual catalog model where language is a per-subject variant, not a global UI switch only (observed).
- The Arabic app store listing localizes the app name (source context: Apple listing حافظ على تركيزك - Forest was for Forest; for Nagwa: "Nagwa Classes" App Store /ar/ listing exists per search result; the Nagwa Arabic homepage itself confirms Arabic UI).
- [U] Hijri calendar usage in scheduling/term dates: not documented.
- [U] Diacritic (tashkeel) search or Arabic text normalization in search: not documented on fetched pages.

## Proposed place in our app (design only, not implemented)

- Data model: curriculum = (country/system, stage, year, subject, language-medium, term, offering-type); content items attach to a leaf in that tree. Mirrors Nagwa's bilingual catalog where the same subject exists in Arabic-medium and English-medium variants.
- Mechanic: live class recordings sold/viewed later with an explicit consent/opt-out path for student voice and chat in reused recordings (privacy pattern worth copying deliberately).
- Mechanic: AI textbook segmentation into bite-sized pieces mapped to curriculum structure (Stax pattern; candidate for the reader/library side — unverified against the peer's Reader chunk).
- i18n: full Arabic UI on a locale path with per-subject language variants, rather than a single global language toggle (observed Nagwa pattern; candidate design for our Arabic/English product).

## Acceptance criteria (unexecuted — design verification only)

- [ ] Content tree supports country, stage, year, subject, language-medium, and term dimensions.
- [ ] A subject can exist in both Arabic-medium and English-medium variants and is presented as such in the catalog.
- [ ] Recording reuse requires a documented opt-out path for student contributions.
- [ ] Account licenses are per-user and content cannot be exported outside the app by design.

## Gaps / unverified

- [U] Pricing/subscription tiers for Classes and Stax (not on fetched pages).
- [U] Practice question bank size, assessment engine details, parent/teacher dashboards.
- [U] Hijri calendar usage anywhere in the product.
- [U] Arabic search behavior (diacritic-insensitive matching, root-based search).
