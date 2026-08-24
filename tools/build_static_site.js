const fs = require('fs');
const path = require('path');

const root = process.cwd();
const sourceDir = path.join(root, 'marketing4779.wixsite.com', 'website-8');
const outDir = path.join(root, 'wml_static');
const imageSource = path.join(root, 'static.wixstatic.com', 'media');
const excluded = new Set(['window.location.html','e.html','feed.html','robots.html','t.html','${s.html','a,location.html','O,location.html']);
const decode = value => value
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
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
  if (!current || fs.statSync(file).size > fs.statSync(current).size) imageById.set(match[1], file);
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
    const text = cleanText(match[2]);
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
for (const page of pages) {
  if (page.slug === 'items') page.title = 'Instrumentation Product Groups';
  if (page.slug === 'items-20') page.title = 'Lab Master Calibrator Products';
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

const serviceLinks = [
  ['Calibration','calibration.html'],['On-site Calibration','on-site-calibration.html'],['Repair Services','repair-services.html'],
  ['Rentals','rentals.html'],['Installation','about-5.html'],['Consultancy','consultancy.html']
];
const industryLinks = [
  ['Oil & Gas','oil-and-gas.html'],['Power','power.html'],['Water & Sewage','water-and-sewage.html'],
  ['Chemical Processing','chemical-processing.html'],['Food & Beverage','food-and-beverage.html'],
  ['Medical & Pharmaceutical','medical-and-pharmaceutical.html'],['Metals & Manufacturing','metals-and-manufacturing.html']
];
const laboratoryLinks = pages.filter(p=>p.slug.startsWith('calibration-laboratory-for-')).map(p=>[p.title,`${p.slug}.html`]);
laboratoryLinks.push(['Calibration Laboratory For Level','copy-of-calibration-laboratory-for-an.html']);

function navList(items) { return items.map(([text,href])=>`<li><a href="${href}">${esc(text)}</a></li>`).join(''); }
function header() { return `<header class="site-header"><div class="header-main"><a class="brand" href="index.html"><img src="${logo}" alt="WML calibration laboratory logo" width="189" height="188"><span>Servtech Weights And Measurements Laboratory</span></a><a class="header-quote" href="request-for-quotation.html">Request a quotation</a><button class="menu-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="main-navigation">Menu</button></div><nav class="main-nav" id="main-navigation" aria-label="Main navigation"><ul class="nav"><li><a href="index.html">Home</a></li><li><a href="about-us.html">About Us</a></li><li class="has-menu"><button type="button" aria-expanded="false">Industries</button><ul>${navList(industryLinks)}</ul></li><li class="has-menu"><button type="button" aria-expanded="false">Services</button><ul>${navList(serviceLinks)}</ul></li><li class="has-menu"><button type="button" aria-expanded="false">Laboratories</button><ul>${navList(laboratoryLinks)}</ul></li><li><a href="shop-instrumentation-division.html">Shop</a></li><li><a href="about-5-1.html">Projects</a></li><li><a href="about-4.html">Contact</a></li></ul></nav></header>`; }
const socialLinks = `<nav class="footer-social" aria-label="Social media"><a class="facebook" href="https://www.facebook.com/profile.php?id=100083346738167" target="_blank" rel="noopener noreferrer" aria-label="WML on Facebook"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 8h3V4.2c-.5-.1-2.2-.2-4.1-.2C9 4 6.3 6.4 6.3 10.8V15H2v4.3h4.3V24h5.2v-4.7h4.2l.7-4.3h-4.9v-3.8C11.5 9.9 11.9 8 14 8Z"/></svg></a><a class="linkedin" href="https://www.linkedin.com/company/90937817/" target="_blank" rel="noopener noreferrer" aria-label="WML on LinkedIn"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5.3 7.8A2.8 2.8 0 1 0 5.3 2a2.8 2.8 0 0 0 0 5.8ZM2.8 9.8h5V24h-5V9.8Zm8 0h4.8v2c.7-1.3 2.4-2.6 5-2.6 5.3 0 6.3 3.5 6.3 8.1V24h-5v-6c0-1.5 0-3.4-2.2-3.4s-2.5 1.6-2.5 3.3V24h-5V9.8Z"/></svg></a><a class="instagram" href="https://www.instagram.com/servtech_wml/" target="_blank" rel="noopener noreferrer" aria-label="WML on Instagram"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="18" cy="6.2" r="1.2" class="solid"/></svg></a><a class="pinterest" href="https://www.pinterest.com/sales_instrumentation/" target="_blank" rel="noopener noreferrer" aria-label="WML on Pinterest"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-1.6 0-3.4.4-5l1.3-5.4s-.3-.8-.3-2c0-1.9 1.1-3.3 2.5-3.3 1.2 0 1.7.9 1.7 2 0 1.2-.7 2.9-1.1 4.5-.3 1.3.7 2.4 2 2.4 2.5 0 4.3-3.1 4.3-6.7 0-2.8-2.3-5-5.9-5-4.3 0-7 3.2-7 6.8 0 1.2.4 2.5 1 3.2.1.2.1.3.1.6l-.4 1.6c-.1.5-.5.7-1 .5-2.6-1.1-3.8-4.2-3.8-7.6C2.2 4 6.4 0 13.8 0 19.9 0 24 4.4 24 9.2c0 6.3-3.5 11-8.7 11-1.8 0-3.4-1-3.9-2.1l-1.1 4.3c-.4 1.5-1.3 3.3-2 4.4A10 10 0 1 0 12 2Z"/></svg></a></nav>`;
function footer() { return `<footer><div class="footer-grid"><div><a href="index.html"><img class="footer-logo" src="${logo}" alt="WML logo"></a>${socialLinks}</div><div><h2>About Us</h2><p>Servtech Weights And Measurements Laboratory is a specialized firm established in 1991 and involved in industrial instrumentation products and services.</p><p><a href="about-us.html">Learn more about WML</a></p></div><div><h2>Contact Us</h2><p>247-106 Al Qusais Industrial Area 4<br>Dubai, UAE</p><p><a href="tel:+97142724034">04 272 4034</a><br><a href="mailto:info@wml.ae">info@wml.ae</a><br>PO Box 60963</p><p><a href="about-4.html">Contact page</a></p></div><div><h2>Services</h2><ul>${navList(serviceLinks)}</ul></div></div><div class="copyright">&copy; ${new Date().getFullYear()} Servtech Weights And Measurements Laboratory</div></footer>`; }

const asset = id => `assets/images/${id}.png`;
const cssAsset = id => `../images/${id}.png`;
const publicOrigin = 'https://www.wml.ae';
const seoDescriptions = {
  index:'ISO-traceable calibration, instrumentation, repair, rental and measurement services from WML in Dubai, UAE. Serving industry since 1991.',
  'about-us':'Learn about Servtech Weights and Measurements Laboratory, a Dubai calibration and industrial instrumentation specialist established in 1991.',
  calibration:'Traceable calibration services in Dubai for pressure, temperature, electrical, mass, force, dimension, level and analyser instruments.',
  'calibration-laboratory-for-temperature':'Temperature instrument calibration in Dubai from -328°C to +1,200°C using traceable baths, dry blocks, thermometers and thermocouples.',
  'calibration-laboratory-for-pressure':'Pressure gauge, transmitter and instrument calibration in Dubai from vacuum to 2,600 bar using traceable reference equipment.',
  'calibration-laboratory-for-weights':'Mass and weight calibration in Dubai from 1 mg to 1,000 kg using traceable F1 and M2 reference weights and precision balances.',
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
  'about-4':'Contact WML in Al Qusais Industrial Area, Dubai for calibration, repair, rental, consultancy and industrial instrumentation requirements.',
  'about-5':'Industrial instrument installation, commissioning and skilled technical manpower support for projects and shutdowns across the UAE.',
  'about-5-1':'Explore WML calibration, instrumentation and maintenance project experience with leading industrial organizations across the UAE.',
  'about-8':'Understand the differences between calibration, verification and adjustment for industrial measuring instruments.',
  items:'Explore WML instrumentation product groups including temperature, pressure, electrical, dimensional, weighing and environmental instruments.',
  'items-20':'Explore laboratory master calibrators for pressure, temperature, mass, dimension, force, gas, level, liquid analysis and electrical measurement.'
};
function canonicalUrl(slug) { return slug === 'index' ? `${publicOrigin}/` : `${publicOrigin}/${slug}.html`; }
function seoHead(page, fallbackDescription) {
  const canonical = canonicalUrl(page.slug);
  const title = page.slug === 'index' ? 'Calibration & Instrumentation Services Dubai | WML' : `${page.title} in Dubai, UAE | WML`;
  const description = (seoDescriptions[page.slug] || fallbackDescription || `WML provides ${page.title.toLowerCase()} services and technical support in Dubai and across the UAE.`).replace(/\s+/g,' ').trim().slice(0,160);
  const image = `${publicOrigin}/${asset('95504a_14e28e2d0bd4465c82c8b67616c6a3e0')}`;
  const business = {'@context':'https://schema.org','@type':['LocalBusiness','ProfessionalService'],'@id':`${publicOrigin}/#business`,name:'Servtech Weights and Measurements Laboratory',alternateName:'WML',url:`${publicOrigin}/`,logo:`${publicOrigin}/${logo}`,image,description:seoDescriptions.index,foundingDate:'1991',telephone:'+97142724034',email:'info@wml.ae',address:{'@type':'PostalAddress',streetAddress:'247-106 Al Qusais Industrial Area 4',addressLocality:'Dubai',addressCountry:'AE',postalCode:'60963'},areaServed:[{'@type':'City',name:'Dubai'},{'@type':'Country',name:'United Arab Emirates'}],sameAs:['https://www.facebook.com/profile.php?id=100083346738167','https://www.linkedin.com/company/90937817/','https://www.instagram.com/servtech_wml/','https://www.pinterest.com/sales_instrumentation/']};
  const structured = page.slug === 'index' ? [business,{'@context':'https://schema.org','@type':'WebSite','@id':`${publicOrigin}/#website`,url:`${publicOrigin}/`,name:'WML',alternateName:'Servtech Weights and Measurements Laboratory',publisher:{'@id':`${publicOrigin}/#business`}}] : [business,{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:`${publicOrigin}/`},{'@type':'ListItem',position:2,name:page.title,item:canonical}]}];
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"><link rel="canonical" href="${canonical}"><link rel="icon" href="${logo}" type="image/png"><meta property="og:type" content="website"><meta property="og:site_name" content="WML"><meta property="og:locale" content="en_AE"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${image}"><meta property="og:image:alt" content="WML calibration and measurement equipment"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${image}"><script type="application/ld+json">${JSON.stringify(structured)}</script><link rel="stylesheet" href="assets/css/site.css"><script defer src="assets/js/site.js"></script>`;
}
function homeHtml(page) {
  const labs = [
    ['Calibration Laboratory For Pressure','For measuring pressure in our calibration laboratory, we calibrate instruments from -1 bar to +2600 bar with accuracies from 0.003% to 1% of reading, depending on the pressure device. Our master devices cover very low and high pressure measurement.','95504a_753344f4854f42bb87a181feaaf0ad51','calibration-laboratory-for-pressure.html'],
    ['Calibration Laboratory For Temperature','For measuring temperature, our laboratory calibrates instruments from -328°C to +1,200°C. Facilities include temperature baths, dry blocks, resistance thermometers, thermocouples and thermo-humidity equipment.','95504a_85d8b0b73cea4f1f90541dffd3a28c26','calibration-laboratory-for-temperature.html'],
    ['Calibration Laboratory For Electrical Instruments','We calibrate AC and DC voltage and current, resistance and capacitance instruments using traceable master equipment including precision calibrators, multimeters and sourcing meters.','95504a_785bafd4757a4ddb9849b68ad7e9ea8c','calibration-laboratory-for-electrical-instruments.html'],
    ['Calibration Laboratory For Weights','We calibrate weights from 1 mg to 1000 kg using class F1 and M2 reference weights and high-precision weighing balances.','95504a_f91b67e6e74240559f2568400d5e6b18','calibration-laboratory-for-weights.html'],
    ['Calibration Laboratory For Dimension','Our dimension laboratory uses traceable length blocks and precision master equipment to establish the actual output of measuring equipment.','95504a_9f01417994a14385a1db6a4ccfb9bc8a','calibration-laboratory-for-dimension.html'],
    ['Calibration Laboratory For Force','Our static torque systems calibrate force and torque measuring instruments across a broad industrial range.','95504a_ac2802ad64b1421fac3fad21bb7809a3','calibration-laboratory-for-force.html'],
    ['Calibration Laboratory For Analyser','Prepared standard solutions and master meters allow us to calibrate analysers across different ranges and outputs.','95504a_130d3acbdf2a414e99efb19b6de996db','calibration-laboratory-for-analyser.html'],
    ['Calibration Laboratory For Level','High-accuracy references are available for level indicators, level transmitters and level switches.','95504a_ac2802ad64b1421fac3fad21bb7809a3','copy-of-calibration-laboratory-for-an.html']
  ];
  const serviceCards = [
    ['Calibration','calibration.html','◉'],['Repair Services','repair-services.html','⚒'],['Rental','rentals.html','RENT'],
    ['Installation','about-5.html','♙'],['Consultancy','consultancy.html','▦'],['Request For Quotation','request-for-quotation.html','▤']
  ];
  const slides = [
    ['95504a_14e28e2d0bd4465c82c8b67616c6a3e0','All tests and calibrations','are completed using instruments and references traceable to International Standards','calibration.html','Explore calibration'],
    ['95504a_52f7ce6c23dd4f8db307a15d6f71749b','Industrial measurement expertise','Reliable calibration and instrumentation support for metals and manufacturing facilities','metals-and-manufacturing.html','View industry services'],
    ['95504a_81ca98d6ddb547049e67ca5ad9b1b6a7','Water and environmental accuracy','Measurement solutions that support efficient water, sewage and environmental operations','water-and-sewage.html','Discover our capabilities'],
    ['95504a_96cde3ffd0e84fc59241c924be9eb0ad','Power-sector confidence','Traceable measurement and technical services for demanding power-generation environments','power.html','Explore power services']
  ];
  const carousel = `<section class="home-hero hero-carousel" aria-roledescription="carousel" aria-label="WML services and industries"><h1 class="visually-hidden">Servtech Weights and Measurements Laboratory</h1>${slides.map(([img,title,text,href,cta],i)=>`<article class="hero-slide${i===0?' active':''}" style="--slide-image:url('${cssAsset(img)}')" aria-hidden="${i===0?'false':'true'}"><div class="hero-message"><strong>${esc(title)}</strong><span>${esc(text)}</span><a href="${href}">${esc(cta)} <b aria-hidden="true">→</b></a></div></article>`).join('')}<div class="carousel-controls" aria-label="Choose slide">${slides.map((_,i)=>`<button type="button" class="carousel-dot${i===0?' active':''}" aria-label="Show slide ${i+1}" aria-pressed="${i===0?'true':'false'}"></button>`).join('')}</div><button class="carousel-arrow previous" type="button" aria-label="Previous slide">‹</button><button class="carousel-arrow next" type="button" aria-label="Next slide">›</button></section>`;
  return `<!doctype html><html lang="en-AE"><head>${seoHead(page,seoDescriptions.index)}</head><body>${header()}<main class="home">${carousel}<section class="service-strip">${serviceCards.map(([name,href,icon])=>`<a href="${href}"><b>${name}</b><span>${icon}</span></a>`).join('')}</section><section class="home-intros"><article><h2>Calibration And Maintenance</h2><p>Are you interested in calibrating or repairing your measuring instruments in our calibration laboratory?</p><a href="calibration-and-maintenance.html">Read More</a></article><article><h2>Master Equipment</h2><p>Are you looking for Master Instruments for your own Laboratory?</p><a href="shop-instrumentation-division.html">Read More</a></article><article><h2>On-Site Calibration</h2><p>Do you wish to witness Calibration being done in your presence?</p><a href="on-site-calibration.html">Read More</a></article><article><h2>Education on Measurement</h2><p>What is the difference between Calibration, Verification and Adjustment?</p><a href="about-8.html">Read More</a></article></section><section class="lab-bands">${labs.map(([title,text,img,href],i)=>`<article class="lab-band ${i%2?'reverse':''}"><div class="lab-image"><img src="${asset(img)}" alt="${esc(title)}" loading="lazy" width="485" height="274"></div><div class="lab-copy"><div><h2>${esc(title)}</h2><p>${esc(text)}</p><a href="${href}">Read More</a></div></div></article>`).join('')}</section></main>${footer()}</body></html>`;
}

function contentHtml(page) {
  const boilerplate = /^(Servtech Weights And Measurements Laboratory is a specialized firm|247-106 Al Qusais Industrial Area 4|Discuss your requirement with WML)/i;
  const meaningful = page.blocks.filter(x => (x.text.length > 24 || /^h/.test(x.tag)) && !boilerplate.test(x.text));
  const card = ([title,id,href]) => `<a class="product-card" id="${title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}" href="${href}"><span class="product-image"><img src="${asset(id)}" alt="${esc(title)}" loading="lazy" width="237" height="237"></span><strong>${esc(title)}</strong><span class="product-action">View products <b aria-hidden="true">→</b></span></a>`;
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
    return `<section class="product-catalog"><div class="catalog-heading"><p class="eyebrow">Browse our range</p><h2>Instrumentation &amp; Pneumatic Products</h2><p>Select a category to see its available product groups.</p></div><div class="product-grid">${categories.map(card).join('')}</div></section>`;
  }
  if (page.slug === 'items') {
    const products = [
      ['Temperature Measuring Instruments','95504a_e0974a2521c54594a931e9ede8475fa6','request-for-quotation.html'],
      ['Pressure Measuring Instruments','95504a_81c082eb9715494bb1aa663705fa11b8','request-for-quotation.html'],
      ['Dimensional Measuring Tools','95504a_f9ae96b5f538482f902e72e6c86e2e7c','request-for-quotation.html'],
      ['Weighing and Counting Scales','95504a_af08156fef60486cb06eeb4bcf34bdaa','request-for-quotation.html'],
      ['Electrical Test Instruments','95504a_f133c8bd338a4decbb385019ed90f982','request-for-quotation.html'],
      ['Humidity Test Instruments','95504a_6424dff6595d48cc90faf3f461b37c4f','request-for-quotation.html'],
      ['Environmental Meters','95504a_16da8154a90e4f8380baa13de0ebc2cd','request-for-quotation.html'],
      ['Portable Laboratory Analysis Testers','95504a_c4124ef5590e450e8ba83f90998b695d','request-for-quotation.html'],
      ['NDT Testing','95504a_ca1620186d68413093ebe57ae9fe5c1a','request-for-quotation.html'],
      ['Instrumentation and Controls','95504a_b4b078d69f1f4ce89bbfbea33f86b003','request-for-quotation.html'],
      ['Control Valve','95504a_f264fc4cfabf48a695f68ebf8dd7fff4','request-for-quotation.html'],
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
      ['Temperature','Calibration from -328°C to +1,200°C.','95504a_85d8b0b73cea4f1f90541dffd3a28c26','calibration-laboratory-for-temperature.html'],
      ['Pressure','Pressure calibration from -1 bar to +2,600 bar.','95504a_753344f4854f42bb87a181feaaf0ad51','calibration-laboratory-for-pressure.html'],
      ['Weights','Mass and weight calibration from 1 mg to 1,000 kg.','95504a_f91b67e6e74240559f2568400d5e6b18','calibration-laboratory-for-weights.html'],
      ['Electrical Instruments','AC/DC voltage, current, resistance and capacitance.','95504a_785bafd4757a4ddb9849b68ad7e9ea8c','calibration-laboratory-for-electrical-instruments.html'],
      ['Force','Industrial force and torque measurement calibration.','95504a_ac2802ad64b1421fac3fad21bb7809a3','calibration-laboratory-for-force.html'],
      ['Dimension','Precision dimensional and length measurement.','95504a_9f01417994a14385a1db6a4ccfb9bc8a','calibration-laboratory-for-dimension.html'],
      ['Level','Level indicators, transmitters and switches.','95504a_ac2802ad64b1421fac3fad21bb7809a3','copy-of-calibration-laboratory-for-an.html'],
      ['Analyser','Gas and liquid analyser calibration solutions.','95504a_130d3acbdf2a414e99efb19b6de996db','calibration-laboratory-for-analyser.html']
    ];
    return `<section class="calibration-overview"><div class="section-intro"><p class="eyebrow">Traceable to international standards</p><h2>Our Calibration Laboratories</h2><p>All tests and calibrations are performed using instruments and references traceable to international standards. Our master certificates are traceable to UKAS, NIST, VSL and NPL.</p></div><div class="calibration-grid">${laboratories.map(([title,text,img,href])=>`<a class="calibration-card" href="${href}"><span class="calibration-card-image"><img src="${asset(img)}" alt="Calibration laboratory for ${esc(title)}" loading="lazy"></span><span class="calibration-card-copy"><small>Calibration laboratory for</small><strong>${esc(title)}</strong><span>${esc(text)}</span><b>Explore laboratory →</b></span></a>`).join('')}</div></section>`;
  }
  if (page.slug === 'about-5-1') {
    return `<section class="clients-section"><div class="section-intro"><p class="eyebrow">Trusted across the UAE</p><h2>Our Clients</h2><p>WML has supported major organizations through calibration, instrumentation projects and annual maintenance contracts.</p></div><figure class="clients-board"><img src="assets/images/our-clients.png" alt="WML clients including EPPCO, EGA, Siemens, ADNOC, ENOC, Dana Gas and other organizations"><figcaption>Selected organizations served by WML</figcaption></figure></section>`;
  }
  if (page.slug === 'request-for-quotation') {
    return `<section class="quote-layout"><aside class="quote-panel"><img src="${asset('95504a_785bafd4757a4ddb9849b68ad7e9ea8c')}" alt="WML calibration instruments"><div><p class="eyebrow">Start a conversation</p><h2>Precision support for your instruments</h2><p>Tell us what you need and our technical team will review your calibration, repair, rental or instrumentation requirement.</p><ul><li>Traceable calibration services</li><li>On-site and laboratory support</li><li>Industrial instrumentation expertise</li></ul><p><a href="tel:+97142724034">04 272 4034</a><br><a href="mailto:info@wml.ae">info@wml.ae</a></p></div></aside><div class="quote-form-wrap"><p class="eyebrow">Request a quotation</p><h2>How can we help?</h2><p>Complete the details below. Submitting prepares an email request for the WML team.</p><form class="quote-form" id="quote-form"><label>Full name<input name="name" autocomplete="name" required></label><label>Company<input name="company" autocomplete="organization"></label><label>Email address<input type="email" name="email" autocomplete="email" required></label><label>Phone number<input type="tel" name="phone" autocomplete="tel"></label><label class="wide">Service required<select name="service"><option>Calibration</option><option>On-site calibration</option><option>Repair service</option><option>Rental</option><option>Consultancy</option><option>Instrumentation</option></select></label><label class="wide">Tell us about your requirement<textarea name="message" rows="6" placeholder="Instrument type, quantity, range, required service and preferred date" required></textarea></label><button class="button" type="submit">Prepare email request</button></form></div></section>`;
  }
  let html = '';
  let paragraphCount = 0;
  for (const item of meaningful) {
    if (/^h/.test(item.tag)) html += `<h2>${esc(item.text)}</h2>`;
    else if (paragraphCount++ < 24) html += `<p>${esc(item.text)}</p>`;
  }
  return `<div class="prose">${html || `<p>Contact WML for information about ${esc(page.title.toLowerCase())}, availability and technical requirements.</p>`}</div>`;
}

function render(page) {
  if (page.slug === 'index') return homeHtml(page);
  const contentImages = page.images.filter(img => {
    const {width,height} = imageDimensions(path.join(outDir,img));
    return width >= 400 && height >= 220;
  });
  const heroImage = contentImages.find(img => imageDimensions(path.join(outDir,img)).width >= 900);
  const style = heroImage ? ` style="--hero-image:url('../images/${path.basename(heroImage)}')"` : '';
  const isCatalog = ['shop-instrumentation-division','items','items-20'].includes(page.slug);
  const isFullLayout = isCatalog || ['calibration','about-5-1','request-for-quotation'].includes(page.slug);
  const gallery = isFullLayout ? [] : contentImages.filter(x=>x!==heroImage).slice(0,6);
  const description = page.blocks.find(x=>x.tag==='p' && x.text.length>60)?.text || `WML ${page.title} services in Dubai, UAE.`;
  return `<!doctype html><html lang="en-AE"><head>${seoHead(page,description)}</head><body>${header()}<main><section class="page-hero${heroImage?' has-image':''}"${style}><div><p class="eyebrow">Precision · Traceability · Confidence</p><h1>${esc(page.title)}</h1><p>${esc((seoDescriptions[page.slug]||description).slice(0,240))}</p></div></section><section class="page-content${isCatalog?' catalog-layout':''}${isFullLayout&&!isCatalog?' full-layout':''}">${contentHtml(page)}${gallery.length?`<aside class="gallery">${gallery.map((img,i)=>`<img src="${img}" alt="${esc(page.title)}${i?` ${i+1}`:''}" loading="lazy">`).join('')}</aside>`:''}</section>${page.slug!=='request-for-quotation'?'<section class="cta"><div><p class="eyebrow">Need a certified measurement partner?</p><h2>Discuss your requirement with WML.</h2></div><a class="button light" href="request-for-quotation.html">Request a quotation</a></section>':''}</main>${footer()}</body></html>`;
}

fs.mkdirSync(path.join(outDir,'assets','css'), {recursive:true});
fs.mkdirSync(path.join(outDir,'assets','js'), {recursive:true});
for (const page of pages) fs.writeFileSync(path.join(outDir,`${page.slug}.html`), render(page));

const css = `:root{--ink:#11263b;--blue:#1262a3;--cyan:#18a6c9;--gold:#e0a92c;--paper:#f4f7f9;--white:#fff;--muted:#637487;--line:#dce5eb}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:var(--ink);font:16px/1.7 Arial,Helvetica,sans-serif;background:#fff}a{color:inherit;text-decoration:none}img{max-width:100%;display:block}.topbar{min-height:38px;padding:7px max(4vw,20px);display:flex;justify-content:flex-end;gap:25px;align-items:center;background:var(--ink);color:#dce8f1;font-size:13px}.header-main{min-height:92px;padding:10px max(4vw,20px);display:flex;align-items:center;justify-content:space-between;gap:28px;background:#fff;border-bottom:1px solid var(--line);position:relative}.brand{display:flex;align-items:center;gap:12px}.brand img{width:66px;height:66px;object-fit:contain}.brand span{display:flex;flex-direction:column}.brand strong{font-size:24px;letter-spacing:.15em;color:var(--blue)}.brand small{font-size:11px;text-transform:uppercase;letter-spacing:.08em}.nav,.nav ul,footer ul{list-style:none;padding:0;margin:0}.nav{display:flex;align-items:center;gap:5px}.nav>li>a,.nav>li>button{display:block;padding:12px 13px;border:0;background:none;color:var(--ink);font:700 13px Arial;text-transform:uppercase;cursor:pointer}.nav>li>a:hover,.nav>li>button:hover{color:var(--blue)}.has-menu{position:relative}.has-menu ul{display:none;position:absolute;z-index:20;top:100%;left:0;min-width:255px;background:#fff;border-top:3px solid var(--gold);box-shadow:0 15px 40px #11263b26;padding:8px}.has-menu:hover ul,.has-menu:focus-within ul{display:block}.has-menu li a{display:block;padding:8px 12px;font-size:14px}.has-menu li a:hover{background:var(--paper);color:var(--blue)}.nav .nav-cta{background:var(--gold);color:#142333;padding:12px 18px}.menu-toggle{display:none}.page-hero{min-height:390px;padding:80px max(7vw,24px);display:flex;align-items:center;background:linear-gradient(120deg,#0e2944,#1262a3);color:#fff;position:relative;overflow:hidden}.page-hero.has-image{background-image:linear-gradient(90deg,#0c263fea 0%,#0e315fd9 48%,#0e315f69 100%),var(--hero-image);background-size:cover;background-position:center}.page-hero>div{width:min(760px,100%);position:relative}.eyebrow{margin:0 0 10px;text-transform:uppercase;letter-spacing:.18em;font-size:12px;font-weight:700;color:#80ddf0}.page-hero h1{font-size:clamp(38px,5.5vw,72px);line-height:1.05;margin:0 0 24px;letter-spacing:-.03em}.page-hero p:not(.eyebrow){max-width:680px;font-size:18px;color:#e6f0f6}.button{display:inline-block;border:0;padding:13px 22px;background:var(--gold);color:#142333;font-weight:800;text-transform:uppercase;letter-spacing:.06em;cursor:pointer}.page-content{width:min(1180px,92%);margin:auto;padding:78px 0 92px;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:70px}.prose h2{font-size:clamp(25px,3vw,36px);line-height:1.2;margin:45px 0 16px;color:var(--blue)}.prose h2:first-child{margin-top:0}.prose p{color:#465a6d;margin:0 0 19px}.gallery{display:grid;align-content:start;gap:18px;position:sticky;top:20px}.gallery img{width:100%;max-height:270px;object-fit:cover;background:var(--paper);border:1px solid var(--line);padding:8px}.cta{padding:55px max(7vw,24px);background:var(--blue);color:#fff;display:flex;align-items:center;justify-content:space-between;gap:30px}.cta h2{font-size:clamp(28px,4vw,46px);margin:0}.button.light{background:#fff;color:var(--blue);white-space:nowrap}.quote-form{display:grid;grid-template-columns:1fr 1fr;gap:22px;background:var(--paper);padding:32px;border-top:4px solid var(--gold)}.quote-form label{display:grid;gap:6px;font-weight:700;font-size:14px}.quote-form .wide{grid-column:1/-1}.quote-form input,.quote-form select,.quote-form textarea{width:100%;border:1px solid #bfcdd7;background:#fff;padding:12px;font:inherit}.quote-form button{justify-self:start}footer{background:#0b1c2c;color:#c5d3df;padding:65px max(5vw,24px) 0}.footer-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1.3fr;gap:45px;max-width:1300px;margin:auto}.footer-logo{width:100px;margin-bottom:18px}.footer-grid h2{color:#fff;font-size:15px;text-transform:uppercase;letter-spacing:.12em}.footer-grid a:hover{color:#80ddf0}.footer-grid li{margin:7px 0}.copyright{border-top:1px solid #284056;margin-top:50px;padding:20px 0;text-align:center;font-size:13px}.site-header{position:relative;z-index:10}@media(max-width:980px){.menu-toggle{display:block;border:1px solid var(--line);background:#fff;padding:10px 14px;font-weight:700}.header-main nav{display:none;position:absolute;top:100%;left:0;right:0;background:#fff;border-bottom:3px solid var(--gold);box-shadow:0 20px 30px #11263b26}.header-main nav.open{display:block}.nav{display:block;padding:12px 22px}.nav>li>a,.nav>li>button{width:100%;text-align:left}.has-menu ul{position:static;box-shadow:none;border:0;padding-left:18px}.has-menu.open ul{display:block}.page-content{grid-template-columns:1fr}.gallery{position:static;grid-template-columns:repeat(2,1fr)}.footer-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:620px){.topbar{display:none}.brand small{display:none}.header-main{min-height:76px}.brand img{width:54px;height:54px}.page-hero{min-height:350px;padding-block:60px}.page-content{padding-block:55px;gap:40px}.gallery,.footer-grid,.quote-form{grid-template-columns:1fr}.quote-form .wide{grid-column:auto}.cta{align-items:flex-start;flex-direction:column}}`;
const legacyCss = `
:root{--orange:#ef7435}
body{color:#111;font:14px/1.45 Arial,Helvetica,sans-serif;border-top:2px solid #246bd2}
.visually-hidden{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.site-header{background:#fff}
.header-main{width:min(980px,96%);min-height:108px;margin:auto;padding:8px 0;border:0}
.brand{gap:18px;font-size:16px}.brand img{width:90px;height:90px}.brand span{display:block}
.header-quote{padding:9px 14px;background:var(--orange);color:#fff;font-size:11px;font-weight:700;text-transform:uppercase}
.main-nav{width:min(980px,96%);margin:auto;background:var(--orange)}
.main-nav .nav{justify-content:center;gap:0}.main-nav .nav>li>a,.main-nav .nav>li>button{padding:9px 16px;color:#fff;font-size:10px}.main-nav .nav>li>a:hover,.main-nav .nav>li>button:hover{background:#d95f25;color:#fff}
.home-hero{height:365px;background:#ddd var(--home-hero) center/cover no-repeat;position:relative}.hero-message{position:absolute;right:17%;top:0;width:360px;padding:25px;background:#666c;color:#fff;text-align:center;font-size:20px}.hero-message strong,.hero-message span{display:block}
.service-strip{width:min(980px,96%);height:100px;margin:-1px auto 0;display:grid;grid-template-columns:repeat(6,1fr);position:relative;z-index:2}.service-strip a{background:var(--orange);border-right:2px solid #fff;color:#fff;text-align:center;text-transform:uppercase;padding:15px 5px;font-size:11px}.service-strip b,.service-strip span{display:block}.service-strip span{margin-top:8px;font-size:18px}
.home-intros{min-height:160px;display:grid;grid-template-columns:repeat(4,1fr);align-items:center;text-align:center;gap:7%;padding:20px 8%}.home-intros h2{font-size:13px;margin:0 0 6px}.home-intros p{font-size:10px;margin:0 auto 6px;max-width:210px}.home-intros a,.lab-copy a{font-size:10px;color:var(--orange);font-weight:700}
.lab-band{display:grid;grid-template-columns:1fr 1fr;min-height:325px}.lab-band.reverse .lab-image{order:2}.lab-band.reverse .lab-copy{order:1}.lab-image{background:#d5d5d5;overflow:hidden}.lab-image img{width:100%;height:100%;object-fit:cover}.lab-copy{display:flex;align-items:center;justify-content:center;background:#fff}.lab-copy>div{width:min(430px,76%)}.lab-copy h2{font-size:14px;margin:0 0 14px}.lab-copy p{font-size:12px;line-height:1.65;margin:0 0 8px}
footer{background:var(--orange);color:#fff;padding:46px 20px}.footer-grid{width:min(980px,96%);grid-template-columns:110px 1.5fr 1fr 1fr;gap:28px}.footer-logo{width:95px}.footer-grid h2{font-size:13px;letter-spacing:0;color:#fff}.footer-grid p,.footer-grid li{font-size:11px;margin:4px 0}.footer-grid a:hover{color:#222}
.page-hero{min-height:310px;background-color:#d4d4d4}.page-hero.has-image{background-image:linear-gradient(90deg,#0008,#0001),var(--hero-image)}.page-hero h1{font-size:42px}.page-content{width:min(980px,92%);padding:55px 0}.prose h2{font-size:23px;color:#111}.prose p{color:#222}.cta{background:var(--orange)}
@media(max-width:980px){.header-quote{display:none}.main-nav{display:none;width:100%;position:absolute;top:100%;left:0;right:0;background:#fff;border-bottom:3px solid var(--orange);box-shadow:0 20px 30px #11263b26}.main-nav.open{display:block}.main-nav .nav{display:block;padding:12px 22px}.main-nav .nav>li>a,.main-nav .nav>li>button{color:#111;padding:11px;width:100%;text-align:left}.main-nav .nav>li>a:hover,.main-nav .nav>li>button:hover{background:#f5f5f5;color:var(--orange)}}
@media(max-width:800px){.home-hero{height:300px}.hero-message{right:5%;width:55%;font-size:16px}.service-strip{height:auto;grid-template-columns:repeat(3,1fr)}.home-intros{grid-template-columns:repeat(2,1fr);gap:30px}.lab-band{grid-template-columns:1fr;min-height:0}.lab-band .lab-image,.lab-band.reverse .lab-image{order:1;height:260px}.lab-band .lab-copy,.lab-band.reverse .lab-copy{order:2;padding:45px 0}.footer-grid{grid-template-columns:1fr 1fr}}
@media(max-width:520px){.header-main{min-height:82px}.brand img{width:64px;height:64px}.brand span{font-size:12px}.hero-message{width:75%}.service-strip{grid-template-columns:repeat(2,1fr)}.home-intros{grid-template-columns:1fr}.footer-grid{grid-template-columns:1fr}}
`;
const modernCss = `
:root{--orange:#f36f32;--orange-dark:#d9571e;--navy:#142536;--surface:#f5f7f9;--max:1320px;--radius:16px;--shadow:0 14px 40px rgba(20,37,54,.1)}
html{scroll-padding-top:150px}
body{border-top:0;color:var(--navy);font:16px/1.65 Arial,Helvetica,sans-serif;background:#fff;overflow-x:hidden}
a,button{transition:color .25s ease,background-color .25s ease,transform .25s ease,box-shadow .25s ease}
.site-header{position:sticky;top:0;z-index:100;background:#fff;box-shadow:0 4px 24px rgba(20,37,54,.08)}
.header-main{width:min(var(--max),calc(100% - 48px));min-height:106px;padding:10px 4px}
.brand{gap:18px;font-size:clamp(15px,1.25vw,19px);font-weight:700;letter-spacing:-.015em}.brand img{width:82px;height:82px}.brand span{max-width:540px}
.header-quote{padding:13px 20px;border-radius:8px;box-shadow:0 8px 20px rgba(243,111,50,.22);font-size:12px;letter-spacing:.04em}.header-quote:hover{background:var(--orange-dark);transform:translateY(-2px)}
.main-nav{width:min(var(--max),calc(100% - 48px));border-radius:10px 10px 0 0;background:var(--orange)}
.main-nav .nav{min-height:50px}.main-nav .nav>li>a,.main-nav .nav>li>button{padding:17px clamp(12px,1.35vw,22px);font-size:11px;letter-spacing:.045em}.main-nav .nav>li>a:hover,.main-nav .nav>li>button:hover{background:rgba(151,45,0,.22)}
.has-menu ul{min-width:285px;border:0;border-radius:0 0 10px 10px;padding:10px;box-shadow:var(--shadow)}.has-menu li a{padding:10px 12px;border-radius:6px;font-size:13px;text-transform:none}.has-menu li a:hover{transform:translateX(3px)}
.home{padding-bottom:80px}.home-hero{width:min(var(--max),calc(100% - 48px));height:clamp(430px,36vw,560px);margin:0 auto;background-position:center;border-radius:0 0 var(--radius) var(--radius);overflow:hidden;box-shadow:var(--shadow)}
.home-hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent 38%,rgba(8,20,30,.18))}
.hero-message{z-index:1;right:clamp(28px,6vw,90px);top:clamp(28px,5vw,76px);width:min(410px,42%);padding:32px;border:1px solid rgba(255,255,255,.22);border-radius:14px;background:rgba(18,31,42,.68);box-shadow:0 18px 45px rgba(0,0,0,.18);backdrop-filter:blur(8px);font-size:clamp(18px,1.5vw,23px);line-height:1.48}.hero-message strong{font-size:1.12em;margin-bottom:4px}
.hero-carousel{isolation:isolate;background:#d9dde0}.hero-carousel:after{display:none}.hero-slide{position:absolute;z-index:0;inset:0;opacity:0;visibility:hidden;background:#d9dde0 var(--slide-image) center/cover no-repeat;transition:opacity .9s ease,visibility .9s}.hero-slide:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,26,37,.06),rgba(13,26,37,.2))}.hero-slide.active{z-index:1;opacity:1;visibility:visible}.hero-slide .hero-message{position:absolute;z-index:2;color:#fff;text-align:center}.hero-slide .hero-message span{display:block}.hero-slide .hero-message a{display:inline-flex;align-items:center;gap:8px;margin-top:20px;padding:10px 15px;border-radius:7px;background:var(--orange);color:#fff;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase}.hero-slide .hero-message a:hover{background:var(--orange-dark);transform:translateY(-2px)}.carousel-controls{position:absolute;z-index:5;bottom:22px;left:50%;display:flex;gap:10px;transform:translateX(-50%)}.carousel-dot{width:11px;height:11px;padding:0;border:2px solid #fff;border-radius:50%;background:rgba(20,37,54,.55);box-shadow:0 2px 8px rgba(0,0,0,.2);cursor:pointer}.carousel-dot.active{background:var(--orange);border-color:var(--orange);transform:scale(1.18)}.carousel-arrow{position:absolute;z-index:5;top:50%;width:42px;height:42px;border:1px solid rgba(255,255,255,.5);border-radius:50%;background:rgba(20,37,54,.45);color:#fff;font:30px/1 Arial;cursor:pointer;transform:translateY(-50%);backdrop-filter:blur(4px)}.carousel-arrow:hover{background:var(--orange)}.carousel-arrow.previous{left:18px}.carousel-arrow.next{right:18px}.social-rail{position:absolute;z-index:6;right:12px;bottom:70px;display:grid;gap:7px}.social-rail a{display:grid;width:36px;height:36px;place-items:center;border-radius:7px;background:#fff;color:var(--navy);box-shadow:0 6px 18px rgba(0,0,0,.2);font-size:17px;font-weight:800}.social-rail a:hover{background:var(--orange);color:#fff;transform:translateX(-3px)}
.service-strip{width:min(1180px,calc(100% - 80px));height:auto;margin:-48px auto 0;border-radius:14px;overflow:hidden;box-shadow:0 18px 38px rgba(20,37,54,.18)}.service-strip a{min-height:126px;padding:24px 10px;border-right:1px solid rgba(255,255,255,.38);display:flex;flex-direction:column;justify-content:center;font-size:12px;letter-spacing:.025em}.service-strip a:hover{background:var(--orange-dark);transform:translateY(-4px)}.service-strip span{font-size:21px}
.home-intros{width:min(var(--max),calc(100% - 48px));min-height:0;margin:0 auto;padding:86px 0 76px;gap:24px;align-items:stretch}.home-intros article{padding:30px 24px;border:1px solid #e6ebef;border-radius:var(--radius);background:#fff;box-shadow:0 10px 30px rgba(20,37,54,.06);display:flex;flex-direction:column}.home-intros article:hover{transform:translateY(-5px);box-shadow:var(--shadow)}.home-intros h2{font-size:18px;line-height:1.3;margin:0 0 14px}.home-intros p{max-width:280px;font-size:14px;line-height:1.65;margin-bottom:18px}.home-intros a,.lab-copy a{margin-top:auto;font-size:12px;letter-spacing:.05em;text-transform:uppercase}
.lab-bands{width:min(var(--max),calc(100% - 48px));margin:auto}.lab-band{min-height:420px;margin-bottom:28px;border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}.lab-image img{transition:transform .7s ease}.lab-band:hover .lab-image img{transform:scale(1.035)}.lab-copy{background:var(--surface)}.lab-copy>div{width:min(500px,78%)}.lab-copy h2{font-size:clamp(23px,2.2vw,34px);line-height:1.2;margin-bottom:20px}.lab-copy p{font-size:15px;line-height:1.8;color:#465565;margin-bottom:20px}
.page-hero{min-height:440px;padding:90px max(calc((100% - var(--max))/2 + 24px),6vw)}.page-hero h1{font-size:clamp(40px,5vw,68px)}.page-content{width:min(var(--max),calc(100% - 48px));padding:80px 0 100px;gap:80px}.prose h2{font-size:clamp(26px,3vw,38px);color:var(--navy)}.prose p{font-size:16px;line-height:1.8;color:#465565}.gallery img{border:0;border-radius:12px;padding:0;box-shadow:0 10px 28px rgba(20,37,54,.12)}
.cta{padding:60px max(calc((100% - var(--max))/2 + 24px),6vw);background:linear-gradient(120deg,var(--orange-dark),var(--orange))}.button{border-radius:8px}.button:hover{transform:translateY(-2px);box-shadow:0 10px 25px rgba(0,0,0,.15)}
footer{padding:70px 24px 0;background:#142536}.footer-grid{width:min(var(--max),100%);grid-template-columns:150px 1.4fr 1fr 1fr;gap:60px}.footer-logo{width:110px}.footer-grid h2{font-size:14px}.footer-grid p,.footer-grid li{font-size:14px;line-height:1.7}.footer-social{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}.footer-social a{display:grid;width:38px;height:38px;place-items:center;border-radius:4px;color:#fff;box-shadow:0 5px 14px rgba(0,0,0,.2)}.footer-social a.facebook{background:#4267a9}.footer-social a.linkedin{background:#087eae}.footer-social a.instagram{background:#e91e63}.footer-social a.pinterest{background:#d5002b}.footer-social svg{width:24px;height:24px;fill:#fff}.footer-social .instagram svg{fill:none;stroke:#fff;stroke-width:1.9}.footer-social .instagram .solid{fill:#fff;stroke:none}.footer-social a:hover{filter:brightness(1.12);transform:translateY(-3px);box-shadow:0 9px 20px rgba(0,0,0,.28)}.copyright{max-width:var(--max);margin-inline:auto}
.page-content.catalog-layout{display:block;width:min(1180px,calc(100% - 48px));padding-top:70px}.product-catalog{width:100%}.catalog-heading{text-align:center;max-width:760px;margin:0 auto 42px}.catalog-heading .eyebrow{color:var(--orange);margin-bottom:8px}.catalog-heading h2{font-size:clamp(30px,4vw,48px);line-height:1.15;margin:0 0 14px;letter-spacing:-.025em}.catalog-heading>p:last-child{margin:0;color:#62707c;font-size:16px}.back-link{display:inline-block;margin-bottom:25px;color:var(--orange-dark);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em}.back-link:hover{transform:translateX(-4px)}
.product-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px}.product-card{position:relative;display:flex;min-width:0;flex-direction:column;border:2px solid #f0a17c;border-radius:12px;background:#fff;overflow:hidden;box-shadow:0 8px 24px rgba(20,37,54,.07)}.product-card:hover,.product-card:focus-visible,.product-card:target{border-color:var(--orange);transform:translateY(-6px);box-shadow:0 18px 38px rgba(20,37,54,.16)}.product-card:target{animation:catalogPulse 1.2s ease}.product-image{display:flex;height:235px;align-items:center;justify-content:center;padding:12px;background:#fff;overflow:hidden}.product-image img{width:100%;height:100%;object-fit:contain;transition:transform .45s ease}.product-card:hover .product-image img{transform:scale(1.055)}.product-card>strong{display:flex;min-height:62px;align-items:center;justify-content:center;padding:13px 16px;background:var(--orange);color:#fff;text-align:center;font-size:13px;line-height:1.35;text-transform:uppercase}.product-action{display:flex;justify-content:space-between;align-items:center;padding:11px 16px;color:#5b6873;font-size:12px;font-weight:700}.product-action b{font-size:19px;color:var(--orange)}@keyframes catalogPulse{0%,100%{box-shadow:0 18px 38px rgba(20,37,54,.16)}50%{box-shadow:0 0 0 7px rgba(243,111,50,.2),0 18px 38px rgba(20,37,54,.16)}}
.page-content.full-layout{display:block;width:min(var(--max),calc(100% - 48px));padding-top:76px}.section-intro{max-width:780px;margin:0 auto 44px;text-align:center}.section-intro .eyebrow{color:var(--orange)}.section-intro h2{font-size:clamp(32px,4vw,50px);line-height:1.15;margin:0 0 16px;letter-spacing:-.03em}.section-intro>p:last-child{font-size:17px;line-height:1.75;color:#586876}
.calibration-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.calibration-card{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:245px;border:1px solid #e3e9ed;border-radius:var(--radius);overflow:hidden;background:#fff;box-shadow:0 10px 30px rgba(20,37,54,.07)}.calibration-card:hover{transform:translateY(-5px);border-color:#f0a17c;box-shadow:var(--shadow)}.calibration-card-image{overflow:hidden;background:#eef1f3}.calibration-card-image img{width:100%;height:100%;object-fit:cover;transition:transform .5s ease}.calibration-card:hover img{transform:scale(1.045)}.calibration-card-copy{display:flex;flex-direction:column;padding:27px}.calibration-card-copy small{color:var(--orange-dark);font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.calibration-card-copy strong{margin:4px 0 12px;font-size:26px;line-height:1.15}.calibration-card-copy>span{color:#5d6c78;font-size:14px;line-height:1.6}.calibration-card-copy b{margin-top:auto;padding-top:18px;color:var(--orange-dark);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.clients-board{margin:0;padding:24px;border:1px solid #e4e9ed;border-radius:var(--radius);background:#fff;box-shadow:var(--shadow)}.clients-board img{width:100%;height:auto;border-radius:10px}.clients-board figcaption{text-align:center;padding:18px 0 2px;color:#65727d;font-size:13px}
.quote-layout{display:grid;grid-template-columns:minmax(320px,.82fr) minmax(0,1.18fr);gap:42px;align-items:stretch}.quote-panel{margin:0;border-radius:var(--radius);overflow:hidden;background:var(--navy);color:#fff;box-shadow:var(--shadow)}.quote-panel>img{width:100%;height:310px;object-fit:cover;background:#eef1f3}.quote-panel>div{padding:38px}.quote-panel h2{font-size:clamp(28px,3vw,40px);line-height:1.15;margin:0 0 18px}.quote-panel p{color:#d5dce1;line-height:1.75}.quote-panel ul{padding-left:20px;color:#fff;line-height:2}.quote-panel a{color:#fff;font-weight:700}.quote-form-wrap{padding:42px;border:1px solid #e1e7eb;border-radius:var(--radius);background:#fff;box-shadow:var(--shadow)}.quote-form-wrap>.eyebrow{color:var(--orange)}.quote-form-wrap>h2{font-size:clamp(30px,3.5vw,46px);line-height:1.1;margin:0 0 12px}.quote-form-wrap>p{color:#60707d}.quote-form{margin-top:28px;padding:0;border:0;background:transparent;gap:20px}.quote-form label{color:var(--navy);font-size:13px}.quote-form input,.quote-form select,.quote-form textarea{border:1px solid #cad4db;border-radius:8px;padding:13px 14px;background:#f8fafb;transition:border-color .2s ease,box-shadow .2s ease,background .2s ease}.quote-form input:focus,.quote-form select:focus,.quote-form textarea:focus{outline:0;border-color:var(--orange);background:#fff;box-shadow:0 0 0 4px rgba(243,111,50,.12)}.quote-form button{margin-top:4px;border-radius:8px}
.reveal{opacity:0;transform:translateY(28px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1)}.reveal.is-visible{opacity:1;transform:none}
@media(max-width:1100px){.main-nav .nav>li>a,.main-nav .nav>li>button{padding-inline:11px}.home-intros{grid-template-columns:repeat(2,1fr)}.product-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.calibration-card{grid-template-columns:170px minmax(0,1fr)}.quote-layout{grid-template-columns:1fr}.quote-panel{display:grid;grid-template-columns:.9fr 1.1fr}.quote-panel>img{height:100%}.footer-grid{gap:35px}}
@media(max-width:980px){html{scroll-padding-top:88px}.site-header{position:sticky}.header-main{width:min(100% - 32px,760px);min-height:84px}.brand img{width:64px;height:64px}.menu-toggle{display:block;border:0;border-radius:7px;padding:11px 15px;background:var(--orange);color:#fff}.main-nav{width:100%;border-radius:0;max-height:calc(100vh - 84px);overflow:auto}.main-nav .nav{padding:14px 20px}.main-nav .nav>li>a,.main-nav .nav>li>button{padding:13px;color:var(--navy);font-size:12px}.has-menu ul{min-width:0;background:#f7f8f9}.home-hero{width:100%;height:470px;border-radius:0}.service-strip{width:calc(100% - 40px);grid-template-columns:repeat(3,1fr)}.lab-band{min-height:360px}.page-content{gap:45px}.footer-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:700px){.brand span{font-size:13px;line-height:1.3}.home-hero{height:430px;background-position:42% center}.hero-message{right:20px;top:24px;width:calc(100% - 40px);padding:24px;font-size:17px}.service-strip{margin-top:-28px;grid-template-columns:repeat(2,1fr)}.service-strip a{min-height:105px;padding:18px 8px}.home-intros{width:calc(100% - 32px);grid-template-columns:1fr;padding:64px 0}.lab-bands{width:calc(100% - 32px)}.lab-band{margin-bottom:20px}.lab-copy>div{width:calc(100% - 40px)}.page-content,.page-content.catalog-layout,.page-content.full-layout{width:calc(100% - 32px);padding:55px 0}.page-hero{min-height:370px;padding:65px 24px}.product-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.product-image{height:190px}.product-card>strong{min-height:66px;padding:11px 8px;font-size:11px}.product-action{padding:9px 11px}.calibration-grid{grid-template-columns:1fr}.calibration-card{grid-template-columns:135px minmax(0,1fr);min-height:220px}.calibration-card-copy{padding:22px}.calibration-card-copy strong{font-size:22px}.clients-board{padding:10px}.quote-panel{display:block}.quote-panel>img{height:250px}.quote-panel>div,.quote-form-wrap{padding:28px}.quote-form{grid-template-columns:1fr}.quote-form .wide{grid-column:auto}.footer-grid{grid-template-columns:1fr;gap:26px}}
@media(max-width:700px){.hero-slide{background-position:40% center}.carousel-arrow{top:auto;bottom:13px;width:34px;height:34px;font-size:24px;transform:none}.carousel-arrow.previous{left:14px}.carousel-arrow.next{right:14px}.carousel-controls{bottom:25px}.social-rail{right:12px;bottom:62px}.social-rail a{width:32px;height:32px}}
@media(max-width:520px){.calibration-card{display:block}.calibration-card-image{display:block;height:210px}.quote-layout{gap:22px}}
@media(max-width:430px){.product-grid{grid-template-columns:1fr}.product-image{height:245px}}
@media(max-width:460px){.header-main{width:calc(100% - 24px)}.brand img{width:56px;height:56px}.brand span{max-width:185px;font-size:11px}.menu-toggle{font-size:0}.menu-toggle:after{content:'Menu';font-size:12px}.service-strip{width:calc(100% - 24px)}.home-intros,.lab-bands{width:calc(100% - 24px)}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{scroll-behavior:auto!important;transition:none!important;animation:none!important}.reveal{opacity:1;transform:none}}
`;
fs.writeFileSync(path.join(outDir,'assets','css','site.css'), css + legacyCss + modernCss);
const js = `const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.main-nav');toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});document.querySelectorAll('.has-menu>button').forEach(button=>button.addEventListener('click',()=>{const item=button.parentElement;const open=item.classList.toggle('open');button.setAttribute('aria-expanded',String(open))}));document.addEventListener('click',event=>{if(!event.target.closest('.site-header')){nav?.classList.remove('open');toggle?.setAttribute('aria-expanded','false')}});const carousel=document.querySelector('.hero-carousel');if(carousel){const slides=[...carousel.querySelectorAll('.hero-slide')];const dots=[...carousel.querySelectorAll('.carousel-dot')];let current=0;let timer;const show=index=>{current=(index+slides.length)%slides.length;slides.forEach((slide,i)=>{const active=i===current;slide.classList.toggle('active',active);slide.setAttribute('aria-hidden',String(!active))});dots.forEach((dot,i)=>{const active=i===current;dot.classList.toggle('active',active);dot.setAttribute('aria-pressed',String(active))})};const stop=()=>clearInterval(timer);const start=()=>{stop();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>show(current+1),5000)};dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);start()}));carousel.querySelector('.previous')?.addEventListener('click',()=>{show(current-1);start()});carousel.querySelector('.next')?.addEventListener('click',()=>{show(current+1);start()});carousel.addEventListener('pointerenter',stop);carousel.addEventListener('pointerleave',start);carousel.addEventListener('focusin',stop);carousel.addEventListener('focusout',event=>{if(!carousel.contains(event.relatedTarget))start()});start()}const revealTargets=document.querySelectorAll('.service-strip,.home-intros article,.lab-band,.page-content,.cta');if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){revealTargets.forEach(element=>element.classList.add('reveal'));const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -40px'});revealTargets.forEach(element=>observer.observe(element))}document.querySelector('#quote-form')?.addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.currentTarget);const subject=encodeURIComponent('WML quotation request - '+(data.get('company')||data.get('name')));const body=encodeURIComponent(['Name: '+data.get('name'),'Company: '+data.get('company'),'Email: '+data.get('email'),'Phone: '+data.get('phone'),'Service: '+data.get('service'),'','Requirements:',''+data.get('message')].join('\\n'));location.href='mailto:info@wml.ae?subject='+subject+'&body='+body});`;
fs.writeFileSync(path.join(outDir,'assets','js','site.js'), js);
fs.writeFileSync(path.join(outDir,'README.md'), '# WML static website\n\nOpen `index.html` directly or serve this directory with any static web server. No Wix runtime, account, database, or build step is required.\n');
const lastmod = new Date().toISOString().slice(0,10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(page=>`  <url><loc>${canonicalUrl(page.slug).replace(/&/g,'&amp;')}</loc><lastmod>${lastmod}</lastmod><changefreq>${page.slug==='index'?'weekly':'monthly'}</changefreq><priority>${page.slug==='index'?'1.0':['calibration','shop-instrumentation-division','request-for-quotation','industries'].includes(page.slug)?'0.9':'0.7'}</priority></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(outDir,'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outDir,'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${publicOrigin}/sitemap.xml\n`);
console.log(`Built ${pages.length} static HTML pages with ${copied.size} local images in ${outDir}`);
