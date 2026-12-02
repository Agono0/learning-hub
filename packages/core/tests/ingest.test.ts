import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import {
  decodeCaptionEntities,
  decodeHtmlEntities,
  extractArticleFromHtml,
  extractEpubBytes,
  extractSurveyHeadings,
  extractYoutubeCaptionTrack,
  extractYoutubeCaptionTrackFromHtml,
  extractYoutubeVideoId,
  parseYoutubeCaptionPayload,
  parseYoutubeSource,
} from '../src/ingest'

describe('multi-format reading ingestion & SQ3R helpers', () => {
  it('unpacks an EPUB archive in spine order into clean Markdown chapters', () => {
    const epubBytes = zipSync({
      mimetype: strToU8('application/epub+zip'),
      'META-INF/container.xml': strToU8(`<?xml version="1.0"?>
        <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
          <rootfiles>
            <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
          </rootfiles>
        </container>`),
      'OEBPS/content.opf': strToU8(`<?xml version="1.0" encoding="utf-8"?>
        <package xmlns="http://www.idpf.org/2007/opf" version="3.0">
          <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
            <dc:title>Effective Study &amp; Recall</dc:title>
            <dc:creator>Francis P. Robinson</dc:creator>
          </metadata>
          <manifest>
            <item id="ch2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>
            <item id="ch1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
          </manifest>
          <spine>
            <itemref idref="ch1"/>
            <itemref idref="ch2"/>
          </spine>
        </package>`),
      'OEBPS/text/ch1.xhtml': strToU8(`<html><body>
        <h1>Chapter 1: Survey First</h1>
        <p>Scan headings before reading to construct a mental scaffold for incoming ideas.</p>
      </body></html>`),
      'OEBPS/text/ch2.xhtml': strToU8(`<html><body>
        <h2>Chapter 2: Active Recitation</h2>
        <p>Close the book and recite key mechanisms from memory to trigger the testing effect.</p>
      </body></html>`),
    })

    const res = extractEpubBytes(epubBytes)
    expect(res.title).toBe('Effective Study & Recall')
    expect(res.author).toBe('Francis P. Robinson')
    expect(res.chapters).toHaveLength(2)
    // Spine order is ch1 -> ch2 even though manifest listed ch2 first
    expect(res.chapters[0]!.title).toBe('Chapter 1: Survey First')
    expect(res.chapters[1]!.title).toBe('Chapter 2: Active Recitation')
    expect(res.content).toContain('# Chapter 1: Survey First')
    expect(res.content).toContain('## Chapter 2: Active Recitation')
  })

  it('extracts clean Markdown from web HTML while stripping nav, scripts, and footers', () => {
    const html = `<!doctype html>
      <html>
        <head>
          <meta property="og:title" content="Spaced Repetition Deep Dive" />
          <style>.ad { display:block }</style>
          <script>window.evil = 1</script>
        </head>
        <body>
          <nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav>
          <article>
            <h1>Why Spacing Works</h1>
            <p>Distributed practice strengthens long-term storage strength across days and weeks. Over hundreds of experiments since Ebbinghaus (1885), spacing consistently beats cramming by a wide margin.</p>
            <h2>Practical FSRS Tips</h2>
            <ul><li>Keep cards atomic</li><li>Grade honestly</li></ul>
          </article>
          <footer>Copyright 2026</footer>
        </body>
      </html>`

    const article = extractArticleFromHtml(html, 'https://example.com/sr')
    expect(article.title).toBe('Spaced Repetition Deep Dive')
    expect(article.content).toContain('# Why Spacing Works')
    expect(article.content).toContain('- Keep cards atomic')
    expect(article.content).not.toContain('window.evil')
    expect(article.content).not.toContain('Pricing')
    expect(article.content).not.toContain('Copyright 2026')
  })

  it('parses YouTube URLs, watch-page captionTracks, and XML/json3 transcripts', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s')).toBe(
      'dQw4w9WgXcQ',
    )
    expect(extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeVideoId('https://example.com/not-yt')).toBeNull()

    const watchHtml = `<html><head><title>FSRS Lecture - YouTube</title></head><body>
      <script>var ytInitialPlayerResponse = {"captions":{"playerCaptionsTracklistRenderer":{"captionTracks":[{"baseUrl":"https://www.youtube.com/api/timedtext?v=abc&lang=es","languageCode":"es"},{"baseUrl":"https://www.youtube.com/api/timedtext?v=abc&lang=en","languageCode":"en"}]}}};</script>
    </body></html>`
    const meta = extractYoutubeCaptionTrackFromHtml(watchHtml)
    expect(meta.title).toBe('FSRS Lecture')
    expect(meta.captionUrl).toContain('lang=en')

    const xml = `<transcript>
      <text start="2.5" dur="4.0">Welcome to cognitive psychology &amp; memory.</text>
      <text start="68.0" dur="5.0">Now let us examine retrieval practice.</text>
    </transcript>`
    const parsedXml = parseYoutubeCaptionPayload(xml)
    expect(parsedXml).toContain('## [00:02]')
    expect(parsedXml).toContain('Welcome to cognitive psychology & memory.')
    expect(parsedXml).toContain('## [01:08]')

    const json3 = JSON.stringify({
      events: [{ tStartMs: 5000, segs: [{ utf8: 'Hello ' }, { utf8: 'world!' }] }],
    })
    expect(parseYoutubeCaptionPayload(json3)).toContain('Hello world!')
  })

  it('extracts Survey headings from Markdown or topic landmarks from plain prose', () => {
    const md = '# Intro\n\nBody\n\n## Mechanism\n\nMore\n\n### Summary\n\nEnd'
    expect(extractSurveyHeadings(md)).toEqual(['Intro', 'Mechanism', 'Summary'])
  })
})

describe('YTV-001 HTML entity decoding', () => {
  it('entity_amp_lt_gt_quot', () => {
    expect(decodeHtmlEntities('&amp;&lt;&gt;&quot;')).toBe('&<>"')
  })

  it('entity_numeric_decimal_hex', () => {
    expect(decodeHtmlEntities('&#x41;&#66;')).toBe('AB')
  })

  it('entity_numeric_arabic_code_point', () => {
    // The spec asked for one Arabic code point here; the old cases were all ASCII.
    expect(decodeHtmlEntities('&#1605;&#1585;&#1581;&#1576;&#1575;')).toBe('مرحبا')
  })

  it('entity_double_encoded_one_level_today', () => {
    // One pass only, so a double encoded text keeps its inner entity. Captions get
    // the bounded second pass; page text does not.
    expect(decodeHtmlEntities('&amp;lt;')).toBe('&lt;')
    expect(decodeHtmlEntities('&amp;#39;')).toBe('&#39;')
  })

  it('entity_overflow_no_longer_throws', () => {
    // Replaces `entity_overflow_throws_today`, which recorded a RangeError from
    // String.fromCodePoint. That can no longer happen: the code point is checked
    // against the Unicode range before it is converted.
    expect(decodeHtmlEntities('&#x110000;')).toBe('&#x110000;')
    expect(decodeHtmlEntities('&#99999999999;')).toBe('&#99999999999;')
    expect(decodeHtmlEntities('a &#x110000; b')).toBe('a &#x110000; b')
  })

  it('entity_surrogate_stays_text', () => {
    expect(decodeHtmlEntities('&#xD800;')).toBe('&#xD800;')
    expect(decodeHtmlEntities('&#55296;')).toBe('&#55296;')
  })

  it('entity_zero_stays', () => {
    expect(decodeHtmlEntities('&#0;x')).toBe('&#0;x')
  })

  it('entity_control_code_stays', () => {
    expect(decodeHtmlEntities('&#1;')).toBe('&#1;')
    expect(decodeHtmlEntities('&#x7F;')).toBe('&#x7F;')
    expect(decodeHtmlEntities('&#9;')).toBe('\t')
    expect(decodeHtmlEntities('&#10;')).toBe('\n')
  })

  it('entity_unknown_name_stays', () => {
    expect(decodeHtmlEntities('&bogus;')).toBe('&bogus;')
  })

  it('entity_named_case_insensitive', () => {
    expect(decodeHtmlEntities('&AMP;')).toBe('&')
    expect(decodeHtmlEntities('&Eacute;')).toBe('É')
  })

  it('entity_eacute_decoded', () => {
    expect(decodeHtmlEntities('&eacute;caf&eacute;')).toBe('écafé')
    expect(decodeHtmlEntities('&euro;5 &times;2 &laquo;q&raquo;')).toBe('€5 ×2 «q»')
  })

  it('caption_double_encoded_decoded_twice', () => {
    expect(decodeCaptionEntities('Hello &amp;#39;world&amp;#39;')).toBe("Hello 'world'")
  })

  it('no_third_pass', () => {
    // Two passes reach `&lt;`; a third would reach `<`, which is not what the
    // caption meant.
    expect(decodeCaptionEntities('&amp;amp;lt;')).toBe('&lt;')
  })

  it('nbsp_becomes_space', () => {
    expect(decodeHtmlEntities('&nbsp;a')).toBe(' a')
  })
})

describe('YTV-002 YouTube address parsing', () => {
  it('id_bare_valid', () => {
    expect(parseYoutubeSource('dQw4w9WgXcQ')).toEqual({
      videoId: 'dQw4w9WgXcQ',
      startSeconds: 0,
      problem: null,
    })
  })

  it('id_word_programming_refused', () => {
    // Replaces `id_word_programming_accepted_today`. An eleven letter word used to
    // pass as a video id and fail later at the watch page with an error that named
    // nothing; a bare id now needs a digit or a symbol.
    expect(parseYoutubeSource('programming')).toEqual({
      videoId: null,
      startSeconds: 0,
      problem: 'invalid',
    })
  })

  it('id_all_lowercase_letters_refused', () => {
    expect(parseYoutubeSource('abcdefghijk').videoId).toBeNull()
  })

  it('youtu_be_with_t', () => {
    expect(extractYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=5')).toBe('dQw4w9WgXcQ')
  })

  it('watch_with_list', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x')).toBe(
      'dQw4w9WgXcQ',
    )
  })

  it('shorts_m_host', () => {
    expect(extractYoutubeVideoId('https://m.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('live_with_feature', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?feature=share')).toBe(
      'dQw4w9WgXcQ',
    )
  })

  it('embed_path', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('music_host_ok', () => {
    expect(extractYoutubeVideoId('https://music.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    )
  })

  it('notyoutube_refused', () => {
    // Replaces `notyoutube_accepted_today`. The old host test was `endsWith('youtube.com')`,
    // so a lookalike host passed. It was harmless only because the route rebuilds a
    // canonical address from the id; the host list now says what is a YouTube host.
    expect(parseYoutubeSource('https://notyoutube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      videoId: null,
      startSeconds: 0,
      problem: 'invalid',
    })
  })

  it('no_scheme_retried', () => {
    expect(extractYoutubeVideoId('youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeVideoId('youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ')
  })

  it('short_id_null', () => {
    expect(extractYoutubeVideoId('https://youtube.com/watch?v=short')).toBeNull()
  })

  it('playlist_message', () => {
    expect(parseYoutubeSource('https://www.youtube.com/playlist?list=PLabc').problem).toBe(
      'playlist',
    )
  })

  it('channel_message', () => {
    expect(parseYoutubeSource('https://www.youtube.com/channel/UCabc').problem).toBe('channel')
    expect(parseYoutubeSource('https://www.youtube.com/@someone').problem).toBe('channel')
    expect(parseYoutubeSource('https://www.youtube.com/user/someone').problem).toBe('channel')
  })

  it('t_90_start_seconds', () => {
    expect(parseYoutubeSource('https://youtu.be/dQw4w9WgXcQ?t=90').startSeconds).toBe(90)
    expect(
      parseYoutubeSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s').startSeconds,
    ).toBe(90)
    expect(parseYoutubeSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ').startSeconds).toBe(0)
  })
})

describe('YTV-003 caption track choice and transcript sections', () => {
  const watch = (tracks: object[]) =>
    `<html><head><title>My Talk - YouTube</title></head><body><script>var ytInitialPlayerResponse = ${JSON.stringify(
      { captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } } },
    )};</script></body></html>`

  it('track_manual_en_preferred', () => {
    const meta = extractYoutubeCaptionTrack(
      watch([
        { baseUrl: 'https://x/es', languageCode: 'es' },
        { baseUrl: 'https://x/en-asr', languageCode: 'en', kind: 'asr' },
        { baseUrl: 'https://x/en', languageCode: 'en' },
      ]),
    )
    expect(meta.captionUrl).toBe('https://x/en')
    expect(meta.kind).toBe('manual')
    expect(meta.autoCaptions).toBe(false)
  })

  it('track_asr_en_second', () => {
    const meta = extractYoutubeCaptionTrack(
      watch([
        { baseUrl: 'https://x/es', languageCode: 'es' },
        { baseUrl: 'https://x/en-asr', languageCode: 'en', kind: 'asr' },
      ]),
    )
    expect(meta.captionUrl).toBe('https://x/en-asr')
    expect(meta.kind).toBe('auto')
    expect(meta.autoCaptions).toBe(true)
  })

  it('track_first_when_no_english_documented', () => {
    const meta = extractYoutubeCaptionTrack(
      watch([{ baseUrl: 'https://x/es', languageCode: 'es' }]),
    )
    expect(meta.captionUrl).toBe('https://x/es')
  })

  it('track_language_returned', () => {
    const meta = extractYoutubeCaptionTrack(
      watch([{ baseUrl: 'https://x/es', languageCode: 'es' }]),
    )
    expect(meta.languageCode).toBe('es')
    expect(meta.kind).toBe('manual')
  })

  it('title_suffix_removed', () => {
    expect(extractYoutubeCaptionTrack(watch([])).title).toBe('My Talk')
  })

  it('no_marker_null', () => {
    const meta = extractYoutubeCaptionTrack('<html><title>T</title></html>')
    expect(meta.captionUrl).toBeNull()
    expect(meta.languageCode).toBeNull()
    expect(meta.autoCaptions).toBe(false)
  })

  it('brackets_over_50000_null', () => {
    const filler =
      '{"baseUrl":"https://x/a","languageCode":"en","pad":"' + 'x'.repeat(60_000) + '"}'
    const html = `<script>"captionTracks":[${filler}</script>`
    expect(extractYoutubeCaptionTrack(html).captionUrl).toBeNull()
  })

  it('sections_0_30_joined_61_5_new', () => {
    const xml = `<transcript>
      <text start="0">first</text>
      <text start="30">second</text>
      <text start="61.5">third</text>
      <text start="125">fourth</text>
    </transcript>`
    const out = parseYoutubeCaptionPayload(xml)
    expect(out).toContain('## [00:00]\n\nfirst second')
    expect(out).toContain('## [01:01]\n\nthird')
    expect(out).toContain('## [02:05]\n\nfourth')
  })

  it('section_boundary_59_999_vs_60_000', () => {
    const joined = parseYoutubeCaptionPayload(
      JSON.stringify({
        events: [
          { tStartMs: 0, segs: [{ utf8: 'a' }] },
          { tStartMs: 59_999, segs: [{ utf8: 'b' }] },
        ],
      }),
    )
    expect(joined).toBe('## [00:00]\n\na b')

    const split = parseYoutubeCaptionPayload(
      JSON.stringify({
        events: [
          { tStartMs: 0, segs: [{ utf8: 'a' }] },
          { tStartMs: 60_000, segs: [{ utf8: 'b' }] },
        ],
      }),
    )
    expect(split).toBe('## [00:00]\n\na\n\n## [01:00]\n\nb')
  })

  it('heading_over_an_hour_shows_hours', () => {
    // Was `[62:05]`; a cue past an hour now reads as hours.
    const xml = `<transcript><text start="3725">late</text></transcript>`
    expect(parseYoutubeCaptionPayload(xml)).toContain('## [1:02:05]')
  })

  it('json3_newline_event_dropped', () => {
    const out = parseYoutubeCaptionPayload(
      JSON.stringify({
        events: [
          { tStartMs: 0, segs: [{ utf8: 'real' }] },
          { tStartMs: 10, segs: [{ utf8: '\n' }] },
        ],
      }),
    )
    expect(out).toBe('## [00:00]\n\nreal')
  })

  it('p_t_form_parsed', () => {
    expect(parseYoutubeCaptionPayload('<timedtext><p t="1000">hello</p></timedtext>')).toContain(
      '## [00:01]\n\nhello',
    )
  })

  it('empty_payload_empty', () => {
    expect(parseYoutubeCaptionPayload('')).toBe('')
    expect(parseYoutubeCaptionPayload('<html></html>')).toBe('')
  })

  it('double_encoded_apostrophe_decoded', () => {
    const xml = `<transcript><text start="0">Hello &amp;#39;world&amp;#39;</text></transcript>`
    expect(parseYoutubeCaptionPayload(xml)).toContain("Hello 'world'")
  })
})
