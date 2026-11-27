# WML search engine optimization

The current static website was audited on 23 November 2026. All 62 HTML files pass the local validator. The public sitemap contains 42 indexable canonical pages. Two legal drafts use noindex, and 18 older URLs redirect to current content.

## Implemented improvements

- Updated page-specific titles and descriptions for the homepage, company pages, three services and industry detail pages.
- Connected laboratory and product pages to the homepage through relevant service links. Added the missing Food & Beverage sector link.
- Resolved internal links to their final destination and removed redirect chains. Redirect files point to a matching canonical destination.
- Matched social preview images to the current hero, page banner or service illustration and retained descriptive image text.
- Added CollectionPage, AboutPage and ContactPage types where appropriate, plus visible-item lists for Services and Industries. Business, website, service and breadcrumb data remain consistent with page URLs.
- Preserved static HTML content, visible main headings, responsive layouts, image dimensions and reduced-motion support. Images use asynchronous decoding.
- Updated sitemap coverage and robots.txt. The sitemap excludes redirects and the two legal drafts. Rebuilds do not invent last-modified dates.
- Expanded validation to check homepage reachability, redirect destinations and fragments, internal anchors, social images, page language, indexing directives and structured-data URLs.

Local preview checks returned HTTP 200 for all 62 HTML files, robots.txt and sitemap.xml. Representative pages passed desktop and mobile layout checks. Calibration content and resource links were also verified with JavaScript disabled. Live Core Web Vitals and Google indexing require checks on the deployed website.

## Build and audit

Run from the repository root.

```text
node tools/build_static_site.js
node tools/validate_static_site.js
```

Edit the source templates and content before rebuilding. The deployable website is the contents of wml_static.

## Production work

The public WML homepage retrieved during this audit still showed the older website. Deploy the updated contents of wml_static to the HTTPS document root for https://www.wml.ae/. The repository-root index.html is a local preview redirect.

After deployment, verify the host serves the canonical pages with HTTP 200, redirects alternate hosts and HTTP consistently, and returns HTTP 404 for missing URLs. Where the host supports it, replace legacy HTML refreshes with server-side permanent redirects using the same destinations. This project includes static HTML fallbacks.

The live robots.txt and sitemap.xml could not be retrieved through the browsing tool during this audit. Verify both production URLs after deployment and submit https://www.wml.ae/sitemap.xml in the verified Google Search Console property. Use URL Inspection and Page Indexing to check crawlability and indexing. Search Console access and deployment credentials were outside the available workspace.

Publish approved legal copy before removing noindex from privacy-policy.html and terms.html. Those drafts remain accessible through footer links. Keep company contact details, capability claims and accreditation scope current. No new analytics or Search Console verification tokens were supplied, and none were configured in the static project.

Google determines ranking and indexing. The changes improve discovery, page understanding and search-result presentation. They cannot guarantee first position. Follow the official [SEO starter guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [title guidance](https://developers.google.com/search/docs/appearance/title-link) and [canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## Per-page audit

Each row passed the applicable checks. Indexable pages have unique titles and descriptions, one visible H1, a self-consistent canonical URL, structured data, resolved assets and a crawl path from the homepage. Redirect rows show the final target.

| HTML file | Indexing status | Title or final destination |
| --- | --- | --- |
| about-4.html | Redirect | contact.html |
| about-5-1.html | Redirect | projects.html |
| about-5.html | Redirect | technical-manpower-amc.html |
| about-8.html | Redirect | measuring-instruments-guide.html |
| about-us.html | Indexable | About Servtech WML — Calibration Laboratory Dubai |
| accreditations.html | Indexable | ISO/IEC 17025 Calibration Accreditation Dubai — WML |
| aviation.html | Indexable | Aviation Ground Instrument Calibration UAE — Servtech WML |
| bms-btu-meter-services.html | Redirect | services.html#additional-technical-services |
| calibration-and-maintenance.html | Indexable | Calibration & Maintenance Services Dubai — WML |
| calibration-laboratory-for-analyser.html | Indexable | Analyser Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-dimension.html | Indexable | Dimensional Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-electrical-instruments.html | Indexable | Electrical Instrument Calibration Dubai — WML |
| calibration-laboratory-for-force.html | Indexable | Force & Torque Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-level.html | Indexable | Level Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-pressure.html | Indexable | Pressure Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-temperature.html | Indexable | Temperature Calibration Laboratory Dubai — WML |
| calibration-laboratory-for-weights.html | Indexable | Mass & Weight Calibration Laboratory Dubai — WML |
| calibration-services.html | Indexable | Instrument Calibration Services Dubai — Servtech WML |
| calibration.html | Indexable | Instrument Calibration Services Dubai — WML |
| careers.html | Indexable | Calibration & Technical Careers in Dubai — Servtech WML |
| chemical-processing.html | Indexable | Chemical Processing Instrumentation UAE — WML |
| clients.html | Indexable | Servtech WML Clients — Industrial & Commercial Customers UAE |
| commercial-buildings.html | Indexable | Commercial Building Metering & Instrumentation UAE — WML |
| construction-infrastructure.html | Indexable | Construction Instrumentation & Site Support UAE — WML |
| consultancy.html | Redirect | services.html |
| contact.html | Indexable | Contact Servtech WML — Dubai, UAE |
| copy-of-calibration-laboratory-for-an.html | Redirect | calibration-laboratory-for-level.html |
| electrical-instrumentation.html | Redirect | calibration-services.html |
| equipment-rental.html | Redirect | instrumentation-industrial-supply.html |
| facilities-management.html | Indexable | Facility Instrumentation & Metering Support UAE — WML |
| food-and-beverage.html | Indexable | Food & Beverage Calibration Services UAE — WML |
| hospitality-hotels.html | Indexable | Hotel Calibration & Building Instrumentation UAE — WML |
| hvac-mep-services.html | Redirect | services.html#additional-technical-services |
| index.html | Indexable | Calibration & Instrumentation Services Dubai — Servtech WML |
| industries.html | Indexable | Industries We Serve — Calibration & Technical Services UAE |
| instrument-installation.html | Redirect | technical-manpower-amc.html |
| instrumentation-industrial-supply.html | Indexable | Industrial Instruments Supply & Rental UAE — Servtech |
| instrumentation-products.html | Indexable | Industrial Measuring Instruments Dubai — WML |
| items-20.html | Redirect | master-calibrators.html |
| items.html | Redirect | instrumentation-products.html |
| marine-industrial.html | Indexable | Marine & Industrial Instrument Support UAE — Servtech WML |
| master-calibrators.html | Indexable | Master Calibration Equipment Dubai — WML |
| measuring-instruments-guide.html | Indexable | Measuring Instrument Calibration Guide — WML Dubai |
| medical-and-pharmaceutical.html | Indexable | Medical & Pharmaceutical Calibration UAE — WML |
| metals-and-manufacturing.html | Indexable | Manufacturing Calibration Services UAE — WML |
| oil-and-gas.html | Indexable | Oil & Gas Calibration Services UAE — WML |
| on-site-calibration.html | Indexable | On-Site Calibration Services UAE — WML |
| power.html | Indexable | Power Industry Calibration Services UAE — WML |
| privacy-policy.html | Noindex draft | Website Privacy & Enquiry Information — Servtech WML |
| projects.html | Indexable | Calibration & Instrumentation Equipment Gallery — WML |
| rentals.html | Redirect | instrumentation-industrial-supply.html |
| repair-services.html | Redirect | calibration-services.html |
| request-for-quotation.html | Indexable | Request a Quote — Calibration, Supply & Manpower UAE |
| resources.html | Indexable | Calibration Resources, Guides & Documents — Servtech WML |
| services.html | Indexable | Calibration, Instruments & Manpower Services UAE — WML |
| shop-instrumentation-division.html | Indexable | Instrumentation Products Dubai UAE — WML |
| specialized-engineering.html | Redirect | services.html#additional-technical-services |
| technical-manpower-amc.html | Indexable | Technical Manpower Supply UAE — Servtech |
| terms.html | Noindex draft | Service Enquiries & Commercial Terms — Servtech WML |
| testing-inspection.html | Redirect | services.html#additional-technical-services |
| valve-services.html | Redirect | instrumentation-industrial-supply.html |
| water-and-sewage.html | Indexable | Water & Sewage Calibration Services UAE — WML |
