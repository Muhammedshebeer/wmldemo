# WML website quality review — 11 September 2026

Local corrections are ready for review. They have not been published. The user will deploy manually; no server changes are in scope. Live hosting, search indexing, approved brand masters and the current calibration scope remain unverified.

## Corrected in the local website

- Centralized all eight laboratory image assignments in `tools/service-images.json`. Home, calibration overview, laboratory detail pages and service social previews now use the same assignments. Force uses the archived FORCE/load-cell graphic; temperature uses baths and temperature instruments; level retains the level-instrument montage.
- Corrected product images for temperature, dimensional tools, weighing scales, electrical instruments and portable laboratory analysis. The previous images included pressure gauges under unrelated categories.
- Removed misleading pressure/level imagery from humidity, environmental meters, NDT and control-valve product cards. Those cards retain their titles and enquiry links. Approved replacements are needed.
- Restored all six archived service icons using the image-to-label associations in the archived homepage. No new artwork was generated.
- Selected archived image variants by pixel dimensions instead of file size. Equipment pictures retain their proportions, fit within their native dimensions and are no longer enlarged on hover. Carousel imagery is also capped at its native size. This cannot restore detail absent from the original files.
- Preserved the existing stylesheet as `tools/site-baseline.css` so rebuilding does not silently revert manual styling. Corrected fixed-width prose overflow and separated carousel controls from the service strip.
- Rebuilt the homepage carousel as a full-bleed responsive hero. Metals and power now use the original 2560-pixel Wix images, water uses its 1024-pixel original, and the 485-pixel calibration montage was faithfully extended to 1672 × 941 using the built-in image editing tool. The generated calibration image preserves the equipment arrangement and adds only a neutral studio background. Optimized WebP files total under 1 MB for all four slides; lossless/high-resolution PNG sources are retained in `tools/hero-source` outside the deployable website.
- Decoded temperature/accuracy symbols correctly. Removed the impossible −328°C range rather than inventing a replacement; WML must confirm the actual calibrated range and units.
- Retained unique titles/descriptions, canonical URLs, robots directives and sitemap. Added laboratory Service structured data and relevant social-preview imagery/alt text. Removed automatically refreshed sitemap last-modified dates, since rebuilding alone does not establish a content change.

## Validation

Run from the repository root:

```text
node tools/build_static_site.js
node tools/validate_static_site.js
```

The validator checks all 32 pages for local link/asset resolution, title and description uniqueness, one H1, structured-data JSON, social metadata, canonical inclusion in the sitemap, image alt attributes, encoded-unit errors and consistent laboratory mappings. Desktop calibration cards and mobile homepage/force-page layouts were inspected in a browser. Mobile homepage and force page had no horizontal overflow; the force image rendered at its native 237-pixel width.

The visual inventory is in `tools/all-assets.jpg`; filenames and dimensions are in `tools/all-assets.txt`. Most laboratory pictures are approximately 485 × 274 pixels, product graphics approximately 237 × 237, and service icons 70 × 70. These are insufficient for large, crisp high-density displays. Supply original higher-resolution files for final image-quality sign-off.

## Remaining decisions and live work

1. Confirm the production domain and hosting. The local canonical origin is `https://www.wml.ae`. A web fetch returned a gateway failure, which does not establish whether the site itself is down. No hosting or Search Console account was available for diagnosis.
2. Serve the contents of `wml_static` at the production document root. The repository-root index is a local redirect into that folder; publishing the entire repository would not match the root-level canonical and sitemap URLs. Verify HTTPS, www/non-www redirects, actual 200 responses, robots headers and real 404 behavior on the host.
3. Inspect the verified Google Search Console property: URL Inspection, Page Indexing and Sitemaps reports. Submit the production sitemap and request recrawling after publishing. Tags and sitemaps do not guarantee visibility: [Google indexing guidance](https://developers.google.com/search/help/crawling-index-faq?hl=en).
4. Obtain approved high-resolution assets for the four text-only categories and the laboratory/banner graphics. Confirm any existing embedded labels in product artwork, client logos, social icons and brand masters with the team. Archived artwork is evidence of prior use, not proof of current approval.
5. Have WML's technical owner confirm service scope, all ranges/accuracies, traceability/accreditation wording and client claims. The archived force text describes torque in Nm and should be checked against the actual force/torque scope. Installation/project pages also reuse a client-logo board; confirm whether that use is intended.
6. The quotation form opens the visitor's email application; it has no server-side delivery. Confirm that this existing workflow meets customer expectations before launch.

The completed local SEO work and required post-deployment indexing steps are documented in `SEO_DEPLOYMENT.md`.

## Future visual changes

Keep a record of the source filename, service association, pixel dimensions, proposed usage and the team's approval for each replacement. Review proposed changes against this inventory before publishing. Do not substitute stock, generated or guessed images to fill missing categories.
