# Song navigation and SEO — December 13, 2026

Local implementation; no deployment, push, account interaction or browser testing.

- `/songs` now leads with three substantial language cards: Malayalam, English and Hindi. The channel recording directory is secondary. The misleading channel/hymn-only landing search and theme filters are removed; each language retains its own title/first-line search and paginated catalog.
- The landing page uses the same React component for initial HTML and client rendering. Existing song URLs and lyric datasets are unchanged.
- Archive detail titles now use the complete song name followed by language and “lyrics” (or “song video” for video-only records). Individual song metadata omits the long brand suffix in HTML and client navigation. Example: `Aa karatharil mughamonnamarthy — Malayalam lyrics`.
- Repeated lyric section labels remain visible as paragraphs instead of duplicate headings. Hymn refrains have verse-specific headings. Recording titles are paragraphs because they can repeat the song H1.
- Song pages have WhatsApp/email sharing links. No tracking SDK or automatic third-party sharing request is added.
- Existing canonical URLs, descriptions, language-tagged lyric blocks, structured data, video metadata, sitemap and related-song links remain.

The song checker now checks every archive page for one H1, unique headings, complete title, no redundant brand suffix and sharing links; it also checks the language-first landing page. Existing checks preserve every supplied lyric line and verify channel/video mappings.

Limits: this is shared technical/on-page improvement, not a manual editorial review of every song. No fabricated writer credits, dates, song meanings, translations or filler were added. Repeated choruses are legitimate lyrics and are retained. The screenshot's recommended word count is not a requirement to expand songs with padding. Domain length and earned backlinks cannot be corrected through page metadata. No Seobility score or Google ranking is guaranteed. The external score has not been rerun.

Validation passed: production build, TypeScript, content checks (2,132 archive pages and 82 channel uploads), SEO checks (8,751 HTML documents / 7,560 canonical sitemap URLs), security, 10 redirect cases and git diff whitespace checks. No browser or external-score validation.
