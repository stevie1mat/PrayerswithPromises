# Search-driven content and interactive Bible reading

Existing landing pages now share reviewed metadata, contextual notes, Bible references and original diagrams between their initial HTML and client navigation. The new invocation topic includes a complete Scripture collection, original guidance and an opening prayer. Existing Scripture, historical dictionary wording, song lyrics, source credits, theme and fonts are preserved.

All Scripture navigation opens the interactive `/read/` reader, including verse fragments and new-tab links. Legacy `/bible/` chapter visits use that reader after JavaScript loads. Existing canonical URLs, sitemap URLs and JSON Bible data remain compatible. Extended chapter guides remain available below the reader.

Static JavaScript, CSS, images, fonts, Bible JSON, robots.txt and sitemap.xml bypass Worker execution. Baseline security headers are included in `public/_headers`. HTML and APIs retain their existing Worker handling.

## Validation

Use Node 22. The build, typecheck, content suite, site-wide SEO checks, security checks and ten canonical redirect checks pass. Reader regression checks cover 28,076 reading links across 8,852 generated documents. Main-page checks pass 23/23. No real-account or sign-in tests were performed.

`npm run check:search-performance` validates public page coverage, rendered context, images, verse anchors and the invocation page. `npm run check:reader-links` verifies interactive destinations while preserving canonicals and data-file URLs. These checks use public-path coverage fixtures; private Search Console exports and operational reports are excluded from publication.

Reviewed content sources are in `scripts/search-performance/`; generated public content is in `src/search-performance*.json`. To revise the editorial notes, use `scripts/build-search-performance.py` with an owner-supplied local Search Console export and a current build, then regenerate diagrams with `scripts/build-search-diagrams.py`. Local exports belong under ignored `seo-audits/`. Rankings and indexing improvements require later observation and are not guaranteed by these checks.
