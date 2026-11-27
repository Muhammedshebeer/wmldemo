const fs = require('fs');
const path = require('path');

const root = process.cwd();
const sourceDir = path.join(root, 'marketing4779.wixsite.com', 'website-8');
const outDir = path.join(root, 'wml_static');
const imageSource = path.join(root, 'static.wixstatic.com', 'media');
const excluded = new Set(['window.location.html','e.html','feed.html','robots.html','t.html','${s.html','a,location.html','O,location.html']);
const decode = value => value
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
  .replace(/&deg;/gi, '°').replace(/&plusmn;/gi, '±').replace(/&hellip;/gi, '…')
  .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const cleanText = value => decode(value.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' '))
  .replace(/\s+/g, ' ').trim();
const esc = value => value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const label = slug => slug.split('-').map(x => x ? x[0].toUpperCase() + x.slice(1) : '').join(' ');

function walk(dir) {
  return fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
}

function imageDimensions(file) {
  const data = fs.readFileSync(file);
  if (data.length >= 30 && data.toString('ascii', 8, 16) === 'WEBPVP8 ') {
    return {width:data.readUInt16LE(26) & 0x3fff, height:data.readUInt16LE(28) & 0x3fff};
  }
  if (data.length >= 30 && data.toString('ascii', 8, 16) === 'WEBPVP8X') {
    return {width:data.readUIntLE(24, 3) + 1, height:data.readUIntLE(27, 3) + 1};
  }
  if (data.length >= 25 && data.toString('ascii', 8, 16) === 'WEBPVP8L' && data[20] === 0x2f) {
    const dimensions = data.readUInt32LE(21);
    return {width:(dimensions & 0x3fff) + 1, height:((dimensions >>> 14) & 0x3fff) + 1};
  }
  if (data.length >= 24 && data.toString('ascii', 1, 4) === 'PNG') {
    return {width:data.readUInt32BE(16), height:data.readUInt32BE(20)};
  }
  if (data.length >= 4 && data[0] === 0xff && data[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < data.length) {
      if (data[offset] !== 0xff) { offset++; continue; }
      const marker = data[offset + 1];
      if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
        return {width:data.readUInt16BE(offset + 7), height:data.readUInt16BE(offset + 5)};
      }
      if (marker === 0xd8 || marker === 0xd9) { offset += 2; continue; }
      const length = data.readUInt16BE(offset + 2);
      if (!length) break;
      offset += 2 + length;
    }
  }
  return {width:0,height:0};
}

const allImages = walk(imageSource);
const imageById = new Map();
for (const file of allImages) {
  const match = file.match(/(95504a_[a-f0-9]+|11062b_[a-f0-9]+|e316f544f9094143b9eac01f1f19e697)/i);
  if (!match) continue;
  const current = imageById.get(match[1]);
  const size = imageDimensions(file);
  const previous = current ? imageDimensions(current) : {width:0,height:0};
  if (!current || size.width * size.height > previous.width * previous.height) imageById.set(match[1], file);
}

const sources = [{slug:'index', file:path.join(root,'marketing4779.wixsite.com','website-8.html')}];
for (const name of fs.readdirSync(sourceDir)) {
  const file = path.join(sourceDir, name);
  if (!name.endsWith('.html') || excluded.has(name) || fs.statSync(file).size < 100000) continue;
  sources.push({slug:path.basename(name,'.html'), file});
}

const common = new Set([
  'home','about us','industries','calibration','services','repair services','rentals','consultancy',
  'shop instrumentation division','request for quotation','contact us','read more','explore',
  'servtech weights and measurements laboratory','wml','search','facebook','linkedin','instagram','menu'
]);

function extractPage({slug,file}) {
  let raw = fs.readFileSync(file, 'utf8');
  raw = raw.split('<script type="application/json" id="wix-viewer-model">')[0];
  const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? cleanText(titleMatch[1])
    .replace(/^WML\s*\|\s*/i,'')
    .replace(/\s*\|\s*WML$/i,'')
    .replace(/\s*\|\s*Servtech Weights And Measurements Laboratory\s*\|\s*Dubai$/i,'') : label(slug);
  const blocks = [];
  const seen = new Set();
  for (const match of raw.matchAll(/<(h[1-4]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const tag = match[1].toLowerCase();
    const text = cleanText(match[2]).replace(/in the range from -328 °C … \+1,200 °C/, 'across a range of temperatures');
    const key = text.toLowerCase();
    if (text.length < 3 || seen.has(key) || common.has(key) || /^(©|tel:|mailto:)/i.test(text)) continue;
    if (text.length > 1200) continue;
    seen.add(key);
    blocks.push({tag,text});
  }
  const ids = [...raw.matchAll(/(95504a_[a-f0-9]+|11062b_[a-f0-9]+|e316f544f9094143b9eac01f1f19e697)/gi)].map(x=>x[1]);
  const imageIds = [...new Set(ids)].filter(id => !id.includes('e4d953a9f35d421f914e821a469047be'));
  return {slug,title:title || label(slug),blocks,imageIds};
}

const pages = sources.map(extractPage);
const displayTitles = {
  'about-4':'Contact Us','about-5':'Instrument Installation','about-5-1':'Projects',
  'about-8':'Measuring Instrument Guide','calibration-and-maintenance':'Calibration and Maintenance',
  industries:'Industries','on-site-calibration':'On-Site Calibration',rentals:'Equipment Rental',
  'request-for-quotation':'Request a Quotation',items:'Instrumentation Products',
  'items-20':'Master Calibration Equipment','shop-instrumentation-division':'Instrumentation Products'
};
for (const page of pages) {
  if (displayTitles[page.slug]) page.title = displayTitles[page.slug];
}
fs.mkdirSync(path.join(outDir,'assets','images'), {recursive:true});

const copied = new Map();
function copyImage(id) {
  if (copied.has(id)) return copied.get(id);
  const src = imageById.get(id);
  if (!src) return null;
  const ext = path.extname(src).toLowerCase() || '.png';
  const name = `${id}${ext}`;
  fs.copyFileSync(src, path.join(outDir,'assets','images',name));
  copied.set(id, `assets/images/${name}`);
  return copied.get(id);
}
for (const page of pages) page.images = page.imageIds.map(copyImage).filter(Boolean);
const logoId = '95504a_e4d953a9f35d421f914e821a469047be';
const logo = copyImage(logoId) || 'assets/images/logo.png';

const asset = id => copyImage(id);
const { createCorporatePages, legalName, images, services, industryNames, retiredServices, pageImageKey } = require('./corporate-pages');
const serviceImages = require('./service-images.json');
const { industries } = require('./corporate-content');
function serviceImage(href, fallback) { return serviceImages[href.replace(/\.html$/, '')] || fallback; }
function img(filename, alt, extra = '') {
  const src = 'assets/images/' + filename;

  const {width,height} = imageDimensions(path.join(outDir,src));
  return `<img src="${src}" alt="${esc(alt)}" width="${width}" height="${height}" ${extra.includes('decoding=') ? '' : 'decoding="async"'}${extra ? " " + extra : ""}>`;
}
const imageTag = (id, alt, extra) => img(path.basename(asset(id)), alt, extra);
const publicOrigin = 'https://www.wml.ae';
const publicSlugs = {
  'about-4':'contact',
  'about-5':'instrument-installation',
  'about-5-1':'projects',
  'about-8':'measuring-instruments-guide',
  'copy-of-calibration-laboratory-for-an':'calibration-laboratory-for-level',
  items:'instrumentation-products',
  'items-20':'master-calibrators'
};
const publicSlug = slug => publicSlugs[slug] || slug;
const seoTitles = {
  'calibration-services':'Instrument Calibration Services Dubai | Servtech WML',
  'instrumentation-industrial-supply':'Industrial Instruments Supply & Rental UAE | Servtech',
  'technical-manpower-amc':'Technical Manpower Supply UAE | Servtech',
  index:'Servtech WML | Calibration, Instrumentation & Technical Services UAE',
  'about-us':'About Servtech | Technical Services Company in Dubai',
  'about-4':'Contact Servtech WML | Dubai, UAE',
  'about-5':'Industrial Instrument Installation UAE | WML',
  'about-5-1':'Calibration & Instrumentation Projects UAE | WML',
  'about-8':'Measuring Instrument Calibration Guide | WML Dubai',
  calibration:'Instrument Calibration Services Dubai | WML',
  'calibration-and-maintenance':'Calibration & Maintenance Services Dubai | WML',
  'calibration-laboratory-for-analyser':'Analyser Calibration Laboratory Dubai | WML',
  'calibration-laboratory-for-dimension':'Dimensional Calibration Laboratory Dubai | WML',
  'calibration-laboratory-for-electrical-instruments':'Electrical Instrument Calibration Dubai | WML',
  'calibration-laboratory-for-force':'Force & Torque Calibration Laboratory Dubai | WML',
  'calibration-laboratory-for-pressure':'Pressure Calibration Laboratory Dubai | WML',
  'calibration-laboratory-for-temperature':'Temperature Calibration Laboratory Dubai | WML',
  'calibration-laboratory-for-weights':'Mass & Weight Calibration Laboratory Dubai | WML',
  'copy-of-calibration-laboratory-for-an':'Level Calibration Laboratory Dubai | WML',
  industries:'Industries Served by WML in the UAE | WML',
  'oil-and-gas':'Oil & Gas Calibration Services UAE | WML',
  power:'Power Industry Calibration Services UAE | WML',
  'water-and-sewage':'Water & Sewage Calibration Services UAE | WML',
  'chemical-processing':'Chemical Processing Instrumentation UAE | WML',
  'food-and-beverage':'Food & Beverage Calibration Services UAE | WML',
  'medical-and-pharmaceutical':'Medical & Pharmaceutical Calibration UAE | WML',
  'metals-and-manufacturing':'Manufacturing Calibration Services UAE | WML',
  'on-site-calibration':'On-Site Calibration Services UAE | WML',
  'repair-services':'Instrument Repair Services Dubai | WML',
  rentals:'Calibration Equipment Rental UAE | WML',
  consultancy:'Instrumentation Consultancy Dubai UAE | WML',
  'shop-instrumentation-division':'Instrumentation Products Dubai UAE | WML',
  items:'Industrial Measuring Instruments Dubai | WML',
  'items-20':'Master Calibration Equipment Dubai | WML',
  'request-for-quotation':'Request a Calibration Quotation Dubai | WML'
};
const seoDescriptions = {
  index:'Servtech WML provides instrumentation and calibration, industrial instrument supply and rental, and technical manpower across Dubai and the UAE.',
  calibration:'Traceable calibration services in Dubai for pressure, temperature, electrical, mass, force, dimension, level and analyser instruments.',
  'calibration-laboratory-for-temperature':'Temperature instrument calibration in Dubai using traceable baths, dry blocks, thermometers and thermocouples.',
  'calibration-laboratory-for-pressure':'Pressure gauge, transmitter and instrument calibration in Dubai using pneumatic and hydraulic reference equipment.',
  'calibration-laboratory-for-weights':'Mass and weight calibration in Dubai using reference weights and precision balances, with scope confirmed for each instrument.',
  'calibration-laboratory-for-electrical-instruments':'Electrical instrument calibration in Dubai for AC/DC voltage, current, resistance and capacitance using traceable precision standards.',
  'calibration-laboratory-for-force':'Force and torque instrument calibration in Dubai using traceable static torque systems for a wide range of industrial equipment.',
  'calibration-laboratory-for-dimension':'Dimensional instrument calibration in Dubai using traceable gauge blocks and precision references for accurate length measurement.',
  'calibration-laboratory-for-analyser':'Gas and liquid analyser calibration in Dubai using prepared standard solutions and traceable master measurement equipment.',
  'copy-of-calibration-laboratory-for-an':'Level indicator, transmitter and switch calibration in Dubai using high-accuracy, traceable level measurement references.',
  'on-site-calibration':'Professional on-site instrument calibration across Dubai and the UAE using traceable reference standards and experienced technicians.',
  'repair-services':'Industrial measuring instrument inspection and repair services in Dubai for pressure, temperature, electrical and process equipment.',
  rentals:'Rent calibrated measuring instruments and skilled technical manpower for industrial projects, shutdowns and temporary requirements in the UAE.',
  consultancy:'Measurement, calibration laboratory and industrial instrumentation consultancy from experienced WML specialists in Dubai, UAE.',
  'shop-instrumentation-division':'Browse industrial measuring instruments, calibrators, test equipment, weighing scales, analysers and instrumentation products in Dubai.',
  'request-for-quotation':'Request a quotation from WML Dubai for instrument calibration, on-site service, repair, rental, consultancy or measurement equipment.',
  industries:'Calibration and instrumentation solutions for oil and gas, power, water, chemical, food, pharmaceutical and manufacturing industries in the UAE.',
  'about-4':'Contact Servtech WML | Dubai, UAE',
  'about-5':'Industrial instrument installation, commissioning and skilled technical manpower support for projects and shutdowns across the UAE.',
  'about-5-1':'Explore WML calibration, instrumentation and maintenance project experience with leading industrial organizations across the UAE.',
  'about-8':'Understand the differences between calibration, verification and adjustment for industrial measuring instruments.',
  items:'Explore WML instrumentation product groups including temperature, pressure, electrical, dimensional, weighing and environmental instruments.',
  'items-20':'Explore laboratory master calibrators for pressure, temperature, mass, dimension, force, gas, level, liquid analysis and electrical measurement.',
  'calibration-and-maintenance':'Calibration and maintenance services in Dubai for industrial measuring instruments, with laboratory support and traceable reference equipment.',
  'oil-and-gas':'Calibration, instrumentation and technical support for pressure, temperature, electrical and process measurement in UAE oil and gas operations.',
  power:'Traceable calibration and instrumentation services for power generation equipment, plant maintenance and industrial measurement across the UAE.',
  'water-and-sewage':'Calibration and instrumentation support for flow, pressure, level and analytical measurement in UAE water and sewage facilities.',
  'chemical-processing':'Industrial calibration and instrumentation support for accurate, dependable measurement in chemical processing facilities across the UAE.',
  'food-and-beverage':'Calibration and measurement support for temperature, pressure, weighing and process instruments used by UAE food and beverage facilities.',
  'medical-and-pharmaceutical':'Calibration and measurement services for controlled, accurate instrumentation in UAE medical and pharmaceutical operations.',
  'metals-and-manufacturing':'Calibration, maintenance and instrumentation support for measuring equipment used by metals and manufacturing facilities across the UAE.'
};
Object.assign(seoTitles, {
  index:'Calibration & Instrumentation Services Dubai | Servtech WML',
  'about-us':'About Servtech WML | Calibration Laboratory Dubai',
  services:'Calibration, Instruments & Manpower Services UAE | WML',
  industries:'Industries We Serve | Calibration & Technical Services UAE',
  clients:'Servtech WML Clients | Industrial & Commercial Customers UAE',
  accreditations:'ISO/IEC 17025 Calibration Accreditation Dubai | WML',
  careers:'Calibration & Technical Careers in Dubai | Servtech WML',
  resources:'Calibration Resources, Guides & Documents | Servtech WML',
  'about-5-1':'Calibration & Instrumentation Equipment Gallery | WML',
  'request-for-quotation':'Request a Quote | Calibration, Supply & Manpower UAE',
  'privacy-policy':'Website Privacy & Enquiry Information | Servtech WML',
  terms:'Service Enquiries & Commercial Terms | Servtech WML',
  aviation:'Aviation Ground Instrument Calibration UAE | Servtech WML',
  'marine-industrial':'Marine & Industrial Instrument Support UAE | Servtech WML',
  'construction-infrastructure':'Construction Instrumentation & Site Support UAE | WML',
  'hospitality-hotels':'Hotel Calibration & Building Instrumentation UAE | WML',
  'facilities-management':'Facility Instrumentation & Metering Support UAE | WML',
  'commercial-buildings':'Commercial Building Metering & Instrumentation UAE | WML'
});
Object.assign(seoDescriptions, {
  index:'Servtech WML in Dubai provides laboratory and on-site calibration, industrial instrument supply and rental, and technical manpower across the UAE.',
  'about-us':'Established in Dubai in 1991, Servtech WML supports calibration, industrial instrument supply and rental, and technical manpower requirements in the UAE.',
  services:'Explore three Servtech WML services in the UAE: instrumentation and calibration, industrial instruments supply and rental, and technical manpower.',
  'calibration-services':'Request laboratory or on-site instrument calibration in Dubai and the UAE. Review pressure, temperature, flow, electrical and weighing calibration support.',
  'instrumentation-industrial-supply':'Source or rent industrial instruments in Dubai and the UAE, including pressure gauges, flow meters, data loggers and portable electrical test equipment.',
  'technical-manpower-amc':'Enquire about instrumentation, electrical and mechanical technicians, operators and project personnel for UAE maintenance, shutdown and installation work.',
  'about-4':'Contact Servtech WML in Al Qusais Industrial Area 4, Dubai, for instrument calibration, industrial equipment supply and rental, and technical manpower.',
  'about-5-1':'Browse calibration and instrumentation equipment imagery from WML, covering dimensional, pressure, weighing, electrical, flow and level measurement.',
  'request-for-quotation':'Prepare a quote request for calibration, instrument supply and rental or technical manpower. Send equipment details and project requirements to WML.',
  industries:'Explore calibration, instrument supply and manpower applications for oil and gas, power, water, manufacturing, hotels and other UAE industries.',
  clients:'View selected client references and explore how Servtech WML supports industrial and commercial measurement, instrumentation and maintenance requirements.',
  accreditations:'Review Servtech WML’s EIAC calibration accreditation listing, applicable ISO/IEC 17025 scope and guidance on requesting calibration documentation.',
  resources:'Find the WML measuring instruments guide and links to request company profiles, technical literature and accreditation documents.',
  careers:'Explore potential calibration, instrumentation, engineering, technical sales and project support careers with Servtech WML in Dubai, UAE.',
  aviation:'Discuss calibration of aviation ground-use measuring instruments with WML in Dubai. Confirm instrument parameters, applicable scope and documentation.',
  'marine-industrial':'Discuss marine and industrial instrument calibration, valve testing and technical maintenance requirements with Servtech WML in Dubai and the UAE.',
  'construction-infrastructure':'Plan instrument supply, testing and commissioning support or technical personnel for UAE construction and infrastructure projects with Servtech WML.',
  'hospitality-hotels':'Enquire about hotel kitchen instrument calibration, building controls, energy metering and HVAC instrumentation support from Servtech WML in the UAE.',
  'facilities-management':'Discuss BMS and BTU metering, electrical test instruments, equipment rental and maintenance personnel for UAE facilities with Servtech WML.',
  'commercial-buildings':'Plan energy and BTU metering, BMS inspection and HVAC instrumentation support for commercial buildings with Servtech WML in Dubai and the UAE.'
});

function resolvePublicTarget(target) {
  const [file, anchor] = target.split('#');
  const slug = file.replace(/\.html$/, '');
  const publicFile = publicSlug(slug) + '.html';
  const destination = retiredServices[publicSlug(slug)];
  return destination || publicFile + (anchor ? '#' + anchor : '');
}

function canonicalUrl(slug) { return slug === 'index' ? `${publicOrigin}/` : `${publicOrigin}/${publicSlug(slug)}.html`; }
function primaryImagePath(page) {
  if (page.slug === 'index') return 'assets/images/wml-hero-12s-poster.webp';
  const bannerKey = pageImageKey(page);
  if (bannerKey) return 'assets/images/' + images[bannerKey][0];
  const service = services.find(item => item.slug === page.slug);
  if (service) return 'assets/images/' + images[service.image][0];
  const industry = industries.find(item => item[4] === page.slug);
  if (industry) return 'assets/images/' + images[industry[2]][0];
  if (Object.hasOwn(industryNames, page.slug)) {
    const relevant = page.images.find(img => {
      const size = imageDimensions(path.join(outDir, img));
      return size.width >= 400 && size.height >= 220;
    });
    if (relevant) return relevant;
  }
  return asset(serviceImages[page.slug] || '95504a_14e28e2d0bd4465c82c8b67616c6a3e0');
}
function breadcrumbEntries(page) {
  const laboratories = page.slug.startsWith('calibration-laboratory-for-') || page.slug === 'copy-of-calibration-laboratory-for-an';
  const industryPage = Object.hasOwn(industryNames, page.slug) || industries.some(item => item[4] === page.slug);
  const productPage = ['items','items-20'].includes(page.slug);
  const entries = [['Home','index.html']];
  if (services.some(service => service.slug === page.slug)) entries.push(['Services','services.html']);
  else if (page.slug === 'about-8') entries.push(['Resources','resources.html']);
  else if (laboratories) entries.push(['Calibration','calibration.html']);
  else if (industryPage) entries.push(['Industries','industries.html']);
  else if (productPage) entries.push(['Instrumentation Products','shop-instrumentation-division.html']);
  entries.push([page.title,`${publicSlug(page.slug)}.html`]);
  return entries;
}
function seoHead(page, fallbackDescription) {
  const canonical = canonicalUrl(page.slug);
  const title = seoTitles[page.slug] || `${page.title} Dubai UAE | WML`;
  const description = (seoDescriptions[page.slug] || fallbackDescription || `WML provides ${page.title.toLowerCase()} services and technical support in Dubai and across the UAE.`).replace(/\s+/g,' ').trim().slice(0,160);
  const image = `${publicOrigin}/${primaryImagePath(page)}`;
  const serviceImageKey = services.find(service => service.slug === page.slug)?.image;
  const bannerKey = pageImageKey(page);
  const imageAlt = page.slug === 'index' ? 'Calibration work shown in the Servtech WML homepage video' : bannerKey ? images[bannerKey][1] : serviceImageKey ? images[serviceImageKey][1] : page.title;
  const business = {'@context':'https://schema.org','@type':['LocalBusiness','ProfessionalService'],'@id':`${publicOrigin}/#business`,name:legalName,alternateName:'Servtech WML',foundingDate:'1991',url:`${publicOrigin}/`,logo:`${publicOrigin}/${logo}`,image,description:seoDescriptions.index,telephone:'+97142724034',email:'info@wml.ae',address:{'@type':'PostalAddress',streetAddress:'247-106 Al Qusais Industrial Area 4',addressLocality:'Dubai',addressCountry:'AE',postOfficeBoxNumber:'60963'},contactPoint:{'@type':'ContactPoint',telephone:'+97142724034',email:'info@wml.ae',contactType:'customer service',areaServed:'AE',availableLanguage:'English'},areaServed:[{'@type':'City',name:'Dubai'},{'@type':'Country',name:'United Arab Emirates'}],sameAs:['https://www.facebook.com/profile.php?id=100083346738167','https://www.linkedin.com/company/90937817/','https://www.instagram.com/servtech_wml/','https://www.pinterest.com/sales_instrumentation/']};
  const webPage = {'@context':'https://schema.org','@type':['services','industries','resources','clients','about-5-1','shop-instrumentation-division','items','items-20'].includes(page.slug)?['WebPage','CollectionPage']:page.slug === 'about-us'?['WebPage','AboutPage']:page.slug === 'about-4'?['WebPage','ContactPage']:'WebPage','@id':`${canonical}#webpage`,url:canonical,name:title,description,isPartOf:{'@id':`${publicOrigin}/#website`},about:{'@id':`${publicOrigin}/#business`},inLanguage:'en-AE',primaryImageOfPage:{'@type':'ImageObject',url:image}};
  const structured = page.slug === 'index' ? [business,{'@context':'https://schema.org','@type':'WebSite','@id':`${publicOrigin}/#website`,url:`${publicOrigin}/`,name:'WML',alternateName:'Servtech Weights and Measurements Laboratory',publisher:{'@id':`${publicOrigin}/#business`},inLanguage:'en-AE'},webPage] : [business,webPage,{'@context':'https://schema.org','@type':'BreadcrumbList','@id':`${canonical}#breadcrumb`,itemListElement:breadcrumbEntries(page).map(([name,href],index)=>({'@type':'ListItem',position:index+1,name,item:href==='index.html'?`${publicOrigin}/`:`${publicOrigin}/${href}`}))}];
  const servicePages = new Set(['calibration','calibration-and-maintenance','on-site-calibration','repair-services','rentals','consultancy','about-5',...Object.keys(serviceImages),...services.map(service => service.slug)]);
  if (servicePages.has(page.slug)) structured.push({'@context':'https://schema.org','@type':'Service',name:page.title,serviceType:page.title,url:canonical,image,description,provider:{'@id':publicOrigin+'/#business'},areaServed:{'@type':'Country',name:'United Arab Emirates'}});
  const listedItems = page.slug === 'services' ? services.map(item => ({name:item.title, slug:item.slug})) :
    page.slug === 'industries' ? industries.map(item => ({name:item[0], slug:item[4]})) : [];
  if (listedItems.length) structured.push({
    '@context':'https://schema.org', '@type':'ItemList', name:page.title,
    itemListElement:listedItems.map((item,index) => ({'@type':'ListItem',position:index+1,name:item.name,url:canonicalUrl(item.slug)}))
  });
  const dimensions = imageDimensions(path.join(outDir,primaryImagePath(page)));
  const preload = page.slug === 'index' ? `<link rel="preload" as="image" href="assets/images/wml-hero-12s-poster.webp" type="image/webp" fetchpriority="high">` : '';
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${page.noindex ? "noindex,follow" : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AE" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${canonical}">${preload}<link rel="icon" href="${logo}" type="image/png"><meta property="og:type" content="website"><meta property="og:site_name" content="WML"><meta property="og:locale" content="en_AE"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="${dimensions.width}"><meta property="og:image:height" content="${dimensions.height}"><meta property="og:image:alt" content="${esc(imageAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${esc(imageAlt)}"><script type="application/ld+json">${JSON.stringify(structured).replace(/</g,'\\u003c')}</script><link rel="stylesheet" href="assets/css/site.css"><script>document.documentElement.classList.add('js-enabled');</script><script defer src="assets/js/site.js"></script>`;
}
function breadcrumbs(page) {
  const entries = breadcrumbEntries(page);
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${entries.map(([name,href],index)=>index===entries.length-1?`<li aria-current="page">${esc(name)}</li>`:`<li><a href="${href}">${esc(name)}</a></li>`).join('')}</ol></nav>`;
}
function finalizeHtml(html) {
  html = html.replace(/href="([^"]+\.html(?:#[^"]*)?)"/g, (match, target) => {
    if (/^(?:https?:|mailto:)/.test(target)) return match;
    return 'href="' + resolvePublicTarget(target) + '"';
  });
  return html;
}
const list = items => `<ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`;
const contentOverrides = {
  'calibration-and-maintenance': `<div class="prose"><h2>Instrument calibration and maintenance in Dubai</h2><p>WML inspects, calibrates and repairs industrial measuring instruments at its Dubai laboratory and, where practical, at customer sites. Each instrument is assessed against the requested service and suitable reference equipment.</p><h2>Service process</h2>${list(['Review the instrument type, condition, range and required accuracy','Inspect and test the instrument against an appropriate reference','Explain repair requirements when a fault or damaged part is identified','Calibrate the instrument and record the results after approved work'])}<p>Send the instrument details, quantity and required completion date through our quotation page so the technical team can confirm scope and availability.</p></div>`,
  'calibration-laboratory-for-analyser': `<div class="prose"><h2>Gas and liquid analyser calibration</h2><p>WML uses prepared standard solutions and master meters to calibrate analysers across the ranges and outputs required by manufacturers, process plants and instrument users.</p><h2>Analyser instruments supported</h2>${list(['pH, alkalinity and acidity analysers with sensors','Conductivity, ORP and TDS analysers with sensors','Hardness and turbidity analysers with sensors','TOC, COD and SAC analysers with sensors','Alkalinity, conductivity and turbidity transmitters'])}<p>Provide the analyser model, sensor type, operating range and process application when requesting a quotation.</p></div>`,
  'calibration-laboratory-for-dimension': `<div class="prose"><h2>Dimensional calibration services</h2><p>WML compares dimensional measuring equipment with traceable length standards and gauge blocks to establish measurement error and confirm performance.</p><h2>Dimensional instruments supported</h2>${list(['Roughness measuring instruments','Thickness measuring instruments','Optical, laser and spirit levels'])}<p>Share the instrument type, range, resolution and required calibration points so the laboratory can confirm the appropriate method.</p></div>`,
  'calibration-laboratory-for-electrical-instruments': `<div class="prose"><h2>Electrical instrument calibration</h2><p>WML calibrates instruments used to measure and source AC/DC voltage, current, resistance and capacitance. Reference equipment includes precision calibrators, multimeters and portable current sources for laboratory and plant work.</p><h2>Measurement capabilities</h2>${list(['AC and DC voltage measurement','AC and DC current measurement','Resistance and capacitance measurement','Earth resistance meters','Electrical transducers and sensors'])}<p>Available ranges and uncertainty depend on the instrument, calibration points, method and environmental conditions. Submit the model and required points for a confirmed scope.</p></div>`,
  'calibration-laboratory-for-force': `<div class="prose"><h2>Force and torque calibration</h2><p>WML uses static torque reference equipment to evaluate force and torque measuring instruments.</p><h2>Instruments supported</h2>${list(['Torque measuring instruments','Cable tensiometers for verification'])}<p>Provide the instrument capacity, unit, accuracy class and required test points so WML can confirm the applicable range and uncertainty.</p></div>`,
  'calibration-laboratory-for-pressure': `<div class="prose"><h2>Pressure calibration from vacuum to high pressure</h2><p>WML calibrates pressure instruments from vacuum through high-pressure applications using suitable pneumatic or hydraulic references. Available equipment includes deadweight testers and pressure controllers selected for the unit under test.</p><h2>Pressure instruments supported</h2>${list(['Digital and analogue pressure gauges','Pressure transmitters and transducers','Pressure chart recorders','Hydraulic pressure controllers','Differential pressure gauges'])}<p>The applicable range, calibration points and uncertainty depend on the instrument and method. Include the pressure medium and connection details with your enquiry.</p></div>`,
  'calibration-laboratory-for-temperature': `<div class="prose"><h2>Temperature and humidity calibration</h2><p>WML calibrates temperature measuring instruments using temperature baths, dry blocks, standard resistance thermometers, thermocouples, thermo-humidity chambers and fixed reference points.</p><h2>Temperature instruments supported</h2>${list(['Temperature transmitters and transducers','Temperature sensors and thermocouples','Humidity sensors','Temperature chart recorders','Temperature controllers'])}<p>Available ranges and uncertainty depend on the sensor, environmental conditions and calibration procedure. Send the instrument model and required temperature points for scope confirmation.</p></div>`,
  'calibration-laboratory-for-weights': `<div class="prose"><h2>Mass and weight calibration</h2><p>WML calibrates weights and weighing instruments using class F1 and M2 reference weights and high-precision balances.</p><h2>Information required</h2>${list(['Weight or instrument type and quantity','Nominal capacity and resolution','Accuracy class, where applicable','Required calibration points and turnaround'])}<p>The laboratory will confirm the suitable method and achievable uncertainty before accepting the work.</p></div>`,
  'copy-of-calibration-laboratory-for-an': `<div class="prose"><h2>Level instrument calibration</h2><p>WML uses high-accuracy reference equipment to evaluate industrial level measuring instruments across the ranges required by customers and process applications.</p><h2>Level instruments supported</h2>${list(['Level indicators','Level transmitters','Level switches'])}<p>Provide the instrument model, range, output signal, process connection and required test points for a confirmed quotation.</p></div>`,
  'on-site-calibration': `<div class="prose"><h2>Calibration at your facility</h2><p>WML can bring portable reference instruments to customer locations across the UAE, allowing calibration to be witnessed and reducing the need to remove suitable instruments from the plant.</p><h2>Project support</h2><p>For larger contracts, WML can transport a portable container and establish a temporary calibration workspace at the site. Scope depends on the instrument type, site conditions, utilities, safety requirements and required accuracy.</p><p>Send an instrument list, location and preferred schedule so the team can assess mobilization and technical requirements.</p></div>`,
  'repair-services': `<div class="prose"><h2>Industrial instrument inspection and repair</h2><p>WML diagnoses faults, advises on repair options and sources suitable spare parts for supported measuring instruments. Calibration can be completed after repair when required.</p><h2>Typical instruments repaired</h2>${list(['Electronic balances','Pressure and temperature transmitters','Pressure and temperature chart recorders','Level transmitters'])}<p>Repair feasibility depends on the model, fault, spare-part availability and condition. Include photographs, model details and a description of the fault with your enquiry.</p></div>`,
  rentals: `<div class="prose"><h2>Calibration equipment and technical manpower rental</h2><p>WML supplies selected measuring equipment and skilled technical personnel for temporary requirements, shutdowns and project work in the UAE.</p><h2>Available rental support</h2>${list(['Engineers and technicians for defined project work','Class F1 and M2 weight sets','Portable temperature dry blocks','Selected instrumentation products, subject to availability'])}<p>Provide the location, rental period, equipment range or personnel requirement and project dates so availability can be confirmed.</p></div>`,
  consultancy: `<div class="prose"><h2>Instrumentation and measurement consultancy</h2><p>WML advises organizations on practical calibration, repair, installation, maintenance and instrument-management requirements based on its project and laboratory experience.</p><h2>Consultancy areas</h2>${list(['Calibration and third-party instrument certification planning','Instrument repair, installation and site support','Technical manpower and equipment rental planning','Annual plant instrumentation maintenance','Instrument registers, identification and tracking','Instrumentation product representation and commission arrangements'])}<p>Consultancy scope is agreed for each assignment. Describe the facility, objectives, available records and expected deliverables when requesting a proposal.</p></div>`,
  'about-5': `<div class="prose"><h2>Instrument installation and commissioning support</h2><p>WML provides skilled personnel for on-site instrument installation and commissioning, including project and planned-shutdown requirements across the UAE.</p><h2>Planning an installation</h2>${list(['Define the instrument list, drawings and installation scope','Confirm site access, safety and scheduling requirements','Coordinate installation and commissioning activities','Record completed work and outstanding actions'])}<p>Share the project location, instrument schedule and required dates so WML can assess manpower and technical support.</p></div>`,
  'about-8': `<div class="prose"><h2>Calibration, verification and adjustment</h2><p><strong>Calibration</strong> compares the value shown by a measuring instrument with a traceable reference value. The results document the observed error, environmental conditions and reference equipment used.</p><p><strong>Verification</strong> checks whether an instrument meets defined requirements. The result is normally expressed as pass or fail against a regulatory, manufacturer, process or user specification.</p><p><strong>Adjustment</strong> changes an instrument to reduce its deviation from the reference value. Because adjustment alters the instrument, calibration is normally performed afterward to record its resulting performance.</p><p>The appropriate service depends on the instrument, intended use and acceptance criteria. WML can review these requirements before quotation.</p></div>`
};
function industryContent(title,context,measurements) {
  return `<div class="prose"><h2>${esc(title)} calibration and instrumentation</h2><p>${esc(context)}</p><p>Accurate measurement supports process control, product consistency, maintenance decisions and safe operation. WML provides laboratory and on-site support for relevant instruments used in these facilities.</p><h2>Services for this industry</h2>${list(['Supply of industrial measuring and instrumentation products',`Testing, repair and calibration of ${measurements}`,'Planned and annual instrumentation maintenance','Technical manpower for projects and shutdowns','Rental instruments and temporary measurement support'])}<p>Submit the instrument list, required ranges, site location and schedule for a service proposal.</p></div>`;
}
Object.assign(contentOverrides, {
  'oil-and-gas':industryContent('Oil and gas','Oil, gas and petrochemical operations depend on instrumentation throughout exploration, production, processing, storage and distribution.','pressure, temperature, electrical and process instruments'),
  power:industryContent('Power industry','Power generation, transmission and distribution facilities use measurement systems to monitor performance, reduce faults and maintain stable operating conditions.','power-plant and utility instruments'),
  'water-and-sewage':industryContent('Water and sewage','Water and wastewater facilities rely on continuous measurement to respond to variations in flow, pressure, level, temperature and analytical conditions.','flow, pressure, level and analytical instruments'),
  'chemical-processing':industryContent('Chemical processing','Chemical and petrochemical plants require dependable measurement as raw materials pass through controlled reactions and production stages.','process measurement and control instruments'),
  'food-and-beverage':industryContent('Food and beverage','Food and beverage facilities use measurement to maintain repeatable recipes, controlled temperatures, product quantity and consistent quality.','temperature, pressure, weighing and process instruments'),
  'medical-and-pharmaceutical':industryContent('Medical and pharmaceutical','Medical, laboratory and pharmaceutical operations require reliable measurement to support controlled processes and confidence in instrument results.','laboratory, environmental and process instruments'),
  'metals-and-manufacturing':industryContent('Metals and manufacturing','Manufacturing facilities monitor process parameters to support plant reliability, product quality and consistent production under demanding conditions.','dimensional, pressure, temperature, electrical and process instruments')
});
function contentHtml(page) {
  if (contentOverrides[page.slug]) return contentOverrides[page.slug];
  const boilerplate = /^(Servtech Weights And Measurements Laboratory is a specialized firm|247-106 Al Qusais Industrial Area 4|Discuss your requirement with WML)/i;
  const meaningful = page.blocks.filter(x => (x.text.length > 24 || /^h/.test(x.tag)) && !boilerplate.test(x.text));
  const card = ([title,id,href,group]) => {
    const isEnquiry = href === 'request-for-quotation.html';
    const destination = isEnquiry ? `${href}?service=instrumentation-industrial-supply&product=${encodeURIComponent(title)}` : href;
    const productImage = id?.startsWith('shop/') ? img(id, title + ' — illustrative category image', 'loading="lazy"') : id ? `<span class="product-cutout">${imageTag(id,title,'loading="lazy"')}</span>` : '<span class="product-placeholder">Contact us for product details</span>';
    return `<a class="product-card"${group ? ` data-shop-group="${esc(group)}"` : ''} id="${title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}" href="${destination}"><span class="product-image">${productImage}</span><strong>${esc(title)}</strong><span class="product-action">${isEnquiry ? 'Request a quote' : 'View products'}</span></a>`;
  };
  if (page.slug === 'shop-instrumentation-division') {
    const categories = [
      ['Temperature Measuring Instruments','95504a_663c6738fcb14524b1f75e219d9abccf','items.html#temperature-measuring-instruments'],
      ['Pressure Measuring Instruments','95504a_0139387944bf4a72a20c4578878286f7','items.html#pressure-measuring-instruments'],
      ['Level Measurements','95504a_f264fc4cfabf48a695f68ebf8dd7fff4','items.html#level-measurements'],
      ['Weights and Weighing Scales','95504a_b363ace4a54b4346b1f1984d43bde974','items.html#weighing-and-counting-scales'],
      ['Dimensional Measuring Tools','95504a_d49208b4c2c34a4e8775b6e2c29378f1','items.html#dimensional-measuring-tools'],
      ['Flow Instruments','95504a_d9f496db9ad64516a3472b044f86e02a','items.html#instrumentation-and-controls'],
      ['Lab Master Calibrators','95504a_a8ce0ad7cd3a4928a6531e1cf017f602','items-20.html'],
      ['Liquid Analysis','95504a_493529d5d3834cc39a9c7be0fe66ebfe','items.html#portable-laboratory-analysis-testers'],
      ['Sound Measurement','95504a_d445e9487e404ded9b4548b8cd1972ea','items.html#environmental-meters'],
      ['Force Instruments','95504a_3ecfea01244c48c48be3cbd3a8a14014','items-20.html#force'],
      ['Environmental Meters','95504a_35a6f187e4a342f5a528e3d65d349834','items.html#environmental-meters'],
      ['Electrical Test Instruments','95504a_9cbf8cb475304189903337ea4afc9dd9','items.html#electrical-test-instruments'],
      ['On-site Instruments','95504a_b4b078d69f1f4ce89bbfbea33f86b003','items.html#instrumentation-and-controls'],
      ['Safety Equipment','95504a_3ca4206714f848b6bdc779802b6aa385','items.html#ndt-testing'],
      ['Hand Tools','95504a_88709f2e88024b049ad830cfc723cdd9','items.html#dimensional-measuring-tools'],
      ['Accessories','95504a_725d7afac40b4d4db0dfeb9fcabd1ee7','items.html']
    ];
    const groups = ['Process measurement', 'Test & measurement', 'Laboratory & calibration', 'Tools & accessories'];
    const categoryGroups = [0, 0, 0, 1, 1, 0, 2, 2, 1, 1, 1, 1, 0, 3, 3, 3];
    return `<section class="product-catalog shop-catalog" aria-labelledby="shop-title"><div class="shop-intro"><div><p class="eyebrow">Browse our range</p><h2 id="shop-title">Instrumentation &amp; Pneumatic Products</h2><p>Select a category to explore our range. Our team can confirm specifications, availability and pricing for your application.</p></div><a class="button" href="request-for-quotation.html?service=instrumentation-industrial-supply">Ask our technical team</a></div><form class="shop-controls" role="search" aria-label="Search product categories" hidden><label for="shop-search">Search instruments<input id="shop-search" type="search" placeholder="e.g. pressure, scales, calibrators" autocomplete="off"></label><label for="shop-group">Product range<select id="shop-group"><option value="">All product ranges</option>${groups.map(group => `<option>${esc(group)}</option>`).join('')}</select></label><button class="shop-reset" type="reset">Clear filters</button></form><p class="shop-status" role="status" aria-live="polite" hidden></p><div class="product-grid">${categories.map((category, index) => card([...category, groups[categoryGroups[index]]])).join('')}</div><div class="shop-empty" hidden><h3>No matching categories</h3><p>Try another search or clear the filters to browse the full range.</p><a href="request-for-quotation.html?service=instrumentation-industrial-supply">Ask our team about your instrument</a></div><div class="shop-note"><h3>Need help choosing an instrument?</h3><p>Send the required measuring range, accuracy, quantity and application. WML will review your requirement and prepare a quotation.</p><a href="contact.html">Contact WML</a></div></section>`;
  }
  if (page.slug === 'items') {
    const products = [
      ['Temperature Measuring Instruments','95504a_663c6738fcb14524b1f75e219d9abccf','request-for-quotation.html'],
      ['Pressure Measuring Instruments','95504a_81c082eb9715494bb1aa663705fa11b8','request-for-quotation.html'],
      ['Dimensional Measuring Tools','95504a_d49208b4c2c34a4e8775b6e2c29378f1','request-for-quotation.html'],
      ['Weighing and Counting Scales','95504a_b363ace4a54b4346b1f1984d43bde974','request-for-quotation.html'],
      ['Electrical Test Instruments','95504a_9cbf8cb475304189903337ea4afc9dd9','request-for-quotation.html'],
      ['Humidity Test Instruments','shop/humidity-instruments.png','request-for-quotation.html'],
      ['Environmental Meters','95504a_35a6f187e4a342f5a528e3d65d349834','request-for-quotation.html'],
      ['Portable Laboratory Analysis Testers','95504a_33e5c143d60346a68f759030adc27af1','request-for-quotation.html'],
      ['NDT Testing','shop/ndt-testing.png','request-for-quotation.html'],
      ['Instrumentation and Controls','95504a_b4b078d69f1f4ce89bbfbea33f86b003','request-for-quotation.html'],
      ['Control Valve','shop/control-valve.png','request-for-quotation.html'],
      ['Level Measurements','95504a_f264fc4cfabf48a695f68ebf8dd7fff4','request-for-quotation.html']
    ];
    return `<section class="product-catalog"><div class="catalog-heading"><a class="back-link" href="shop-instrumentation-division.html">← All product categories</a><p class="eyebrow">Instrumentation range</p><h2>Available Product Groups</h2><p>Select a product group to request specifications, availability and pricing.</p></div><div class="product-grid">${products.map(card).join('')}</div></section>`;
  }
  if (page.slug === 'items-20') {
    const products = [
      ['Pressure Calibrator','95504a_88474f0e3f774b0fad18b802f152eefd','request-for-quotation.html'],
      ['Temperature Calibrators','95504a_714858ac62404a73998b164b56186f76','request-for-quotation.html'],
      ['Mass','95504a_0e338149cb984e00b64b633813f21104','request-for-quotation.html'],
      ['Dimensions','95504a_162a50a960d741bda9b1cb444c56ca98','request-for-quotation.html'],
      ['Force','95504a_8ec1a6b30da44497a5664b679b42b98b','request-for-quotation.html'],
      ['Gas Detector','95504a_e4b24ebc6b0a4653aaa0e3316af91b91','request-for-quotation.html'],
      ['Level','95504a_a07b42b7d6554fa18da61805daffdf4f','request-for-quotation.html'],
      ['Liquid Analyzers','95504a_33e5c143d60346a68f759030adc27af1','request-for-quotation.html'],
      ['Electrical Calibrator','95504a_bd6d8f553ccd4733895fba5b08d71526','request-for-quotation.html']
    ];
    return `<section class="product-catalog"><div class="catalog-heading"><a class="back-link" href="shop-instrumentation-division.html">← All product categories</a><p class="eyebrow">Laboratory equipment</p><h2>Lab Master Calibrator Products</h2><p>Select a calibrator group to request specifications, availability and pricing.</p></div><div class="product-grid">${products.map(card).join('')}</div></section>`;
  }
  if (page.slug === 'calibration') {
    const laboratories = [
      ['Temperature','Calibration of temperature measuring instruments.','95504a_85d8b0b73cea4f1f90541dffd3a28c26','calibration-laboratory-for-temperature.html'],
      ['Pressure','Calibration for pressure gauges and transmitters.','95504a_753344f4854f42bb87a181feaaf0ad51','calibration-laboratory-for-pressure.html'],
      ['Weights','Calibration for weights and weighing instruments.','95504a_f91b67e6e74240559f2568400d5e6b18','calibration-laboratory-for-weights.html'],
      ['Electrical Instruments','AC/DC voltage, current, resistance and capacitance.','95504a_785bafd4757a4ddb9849b68ad7e9ea8c','calibration-laboratory-for-electrical-instruments.html'],
      ['Force','Industrial force and torque measurement calibration.','95504a_ac2802ad64b1421fac3fad21bb7809a3','calibration-laboratory-for-force.html'],
      ['Dimension','Precision dimensional and length measurement.','95504a_9f01417994a14385a1db6a4ccfb9bc8a','calibration-laboratory-for-dimension.html'],
      ['Level','Level indicators, transmitters and switches.','95504a_ac2802ad64b1421fac3fad21bb7809a3','copy-of-calibration-laboratory-for-an.html'],
      ['Analyser','Gas and liquid analyser calibration solutions.','95504a_130d3acbdf2a414e99efb19b6de996db','calibration-laboratory-for-analyser.html']
    ];
    return `<section class="calibration-overview"><div class="section-intro"><p class="eyebrow">Calibration equipment and applications</p><h2>Our Calibration Laboratories</h2><p>Contact WML for applicable ranges and documentation. For accredited work, check the published EIAC scope.</p></div><div class="calibration-grid">${laboratories.map(([title,text,img,href])=>`<a class="calibration-card" href="${href}"><span class="calibration-card-image">${imageTag(serviceImage(href,img),`Calibration laboratory for ${title}`,'loading="lazy"')}</span><span class="calibration-card-copy"><small>Calibration laboratory for</small><strong>${esc(title)}</strong><span>${esc(text)}</span><b>Explore laboratory →</b></span></a>`).join('')}</div></section>`;
  }
  let html = '';
  let paragraphCount = 0;
  for (const item of meaningful) {
    if (/^h/.test(item.tag)) html += `<h2>${esc(item.text)}</h2>`;
    else if (paragraphCount++ < 24) html += `<p>${esc(item.text)}</p>`;
  }
  return `<div class="prose">${html || `<p>Contact WML for information about ${esc(page.title.toLowerCase())}, availability and technical requirements.</p>`}</div>`;
}

const corporate = createCorporatePages({ esc, img, logo, contentHtml, serviceImages, asset, publicSlug, breadcrumbs, seoHead });
for (const [slug, { title, description }] of Object.entries(corporate.infoPages)) {
  if (!pages.some(page => page.slug === slug)) pages.push({ slug, title, description, images: [] });
}
for (const { slug, title, summary } of services) pages.push({ slug, title, description: summary, images: [] });
for (const page of pages) {
  page.description = seoDescriptions[page.slug] || page.description;
  fs.writeFileSync(path.join(outDir, `${publicSlug(page.slug)}.html`), finalizeHtml(corporate.render(page)));
}
for (const [oldSlug,newSlug] of Object.entries(publicSlugs)) {
  const target = resolvePublicTarget(newSlug + '.html');
  const page = pages.find(item => item.slug === oldSlug);
  const redirect = `<!doctype html><html lang="en-AE" data-legacy-redirect><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} | WML</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="${publicOrigin}/${target.split('#')[0]}"><meta http-equiv="refresh" content="0;url=${target}"></head><body><p>This page has moved to <a href="${target}">${esc(page.title)}</a>.</p></body></html>`;
  fs.writeFileSync(path.join(outDir,`${oldSlug}.html`),redirect);
}

for (const [slug, target] of Object.entries(retiredServices)) {
  const destination = target.split('#')[0];
  fs.writeFileSync(path.join(outDir, slug + '.html'), `<!doctype html><html lang="en-AE" data-legacy-redirect><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Servtech WML Services in Dubai</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="${publicOrigin}/${destination}"><meta http-equiv="refresh" content="0;url=${target}"></head><body><p><a href="${target}">Explore Servtech WML services</a></p></body></html>`);
}

fs.mkdirSync(path.join(outDir, 'assets', 'css'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'assets', 'js'), { recursive: true });
fs.copyFileSync(path.join(root, 'tools', 'site-baseline.css'), path.join(outDir, 'assets', 'css', 'site.css'));
fs.copyFileSync(path.join(root, 'tools', 'site.js'), path.join(outDir, 'assets', 'js', 'site.js'));
const xmlEsc = value => value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.filter(page => !corporate.infoPages[page.slug]?.noindex && !retiredServices[publicSlug(page.slug)]).map(page=>`  <url><loc>${xmlEsc(canonicalUrl(page.slug))}</loc><image:image><image:loc>${xmlEsc(`${publicOrigin}/${primaryImagePath(page)}`)}</image:loc><image:title>${xmlEsc(page.title)}</image:title></image:image></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(outDir,'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outDir,'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${publicOrigin}/sitemap.xml\n`);
console.log(`Built ${pages.length} static HTML pages with ${copied.size} local images in ${outDir}`);
