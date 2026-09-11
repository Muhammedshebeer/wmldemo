# WML SEO deployment checklist

The local website is search-engine ready, but search visibility begins only after these files are published at the production document root. Upload the **contents** of `wml_static`, including `assets`, `robots.txt`, `sitemap.xml` and every HTML file.

## Before deployment

1. Confirm that `https://www.wml.ae/` is the preferred public origin. All canonical, social and sitemap URLs use this origin.
2. Run:

   ```text
   node tools/build_static_site.js
   node tools/validate_static_site.js
   ```

3. Confirm that the generated validator reports all pages as valid.

## URL changes

The website now links to readable public URLs. Compatibility HTML redirects are included for old bookmarks:

| Old URL | Preferred URL |
|---|---|
| `/about-4.html` | `/contact.html` |
| `/about-5.html` | `/instrument-installation.html` |
| `/about-5-1.html` | `/projects.html` |
| `/about-8.html` | `/measuring-instruments-guide.html` |
| `/copy-of-calibration-laboratory-for-an.html` | `/calibration-laboratory-for-level.html` |
| `/items.html` | `/instrumentation-products.html` |
| `/items-20.html` | `/master-calibrators.html` |

If the hosting platform supports redirect rules, configure permanent HTTP 301 redirects for this table. Server redirects are stronger and faster than the included HTML compatibility redirects.

## Checks immediately after deployment

1. Open the homepage, several service pages, `robots.txt` and `sitemap.xml` over HTTPS.
2. Confirm that each preferred URL returns HTTP 200 and unknown URLs return a real HTTP 404.
3. Confirm that HTTP and the non-preferred hostname redirect once to the canonical HTTPS `www` URL.
4. Test the homepage and one laboratory page with Google's Rich Results Test.
5. Check mobile layout and page speed using PageSpeed Insights.

## Google indexing

1. Verify the domain property in Google Search Console.
2. Submit `https://www.wml.ae/sitemap.xml` in the Sitemaps report.
3. Use URL Inspection on the homepage, calibration page and key laboratory pages. Test the live URL, then request indexing.
4. Review Page Indexing, Crawl Stats, Core Web Vitals and Enhancements after Google recrawls the site.
5. Claim or update WML's Google Business Profile with the same company name, telephone, address, website and approved photographs used on the site.

Google explains that crawlable links, a sitemap and unblocked resources help discovery, while indexing and ranking are never guaranteed. See the official [developer SEO guide](https://developers.google.com/search/docs/fundamentals/get-started-developers), [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [title guidance](https://developers.google.com/search/docs/appearance/title-link) and [business details guidance](https://developers.google.com/search/docs/appearance/establish-business-details).

## Ongoing content work

- Publish original, useful content about WML's actual calibration capabilities, supported instruments and completed projects.
- Keep technical ranges, uncertainties, standards and accreditation wording approved by the laboratory's technical owner.
- Add approved high-resolution photographs with descriptive alternative text.
- Earn relevant references from customers, suppliers, industry directories and professional associations. Do not purchase bulk or unrelated links.
- Update the fixed `siteLastModified` date in `tools/build_static_site.js` only when page content materially changes.
- Review Search Console queries and landing pages monthly. Improve pages around relevant customer needs rather than repeating keywords.
