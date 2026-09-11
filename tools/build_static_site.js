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

const asset = id => copyImage(id);
const serviceImages = require('./service-images.json');
const heroAssets = {
  '95504a_14e28e2d0bd4465c82c8b67616c6a3e0': 'hero-calibration-hd-v2.webp',
  '95504a_52f7ce6c23dd4f8db307a15d6f71749b': 'hero-metals-hd.webp',
  '95504a_81ca98d6ddb547049e67ca5ad9b1b6a7': 'hero-water-hd.webp',
  '95504a_96cde3ffd0e84fc59241c924be9eb0ad': 'hero-power-hd.webp'
};
const cssAsset = id => `../images/${heroAssets[id] || path.basename(asset(id))}`;
function serviceImage(href, fallback) { return serviceImages[href.replace(/\.html$/, '')] || fallback; }
function imageTag(id, alt, extra = '') {
  const src = asset(id);
  if (!src) throw new Error(`Missing image: ${id}`);
  const {width,height} = imageDimensions(path.join(outDir,src));
  return `<img src="${src}" alt="${esc(alt)}" width="${width}" height="${height}" style="max-width:min(100%,${width}px);max-height:${height}px" ${extra}>`;
}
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
  index:'Calibration & Instrumentation Services Dubai | WML',
  'about-us':'About WML Calibration Laboratory Dubai | WML',
  'about-4':'Contact WML Calibration Laboratory Dubai | WML',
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
  index:'Traceable calibration, instrumentation, repair, rental and measurement services from WML in Dubai, UAE. Serving industry since 1991.',
  'about-us':'Learn about Servtech Weights and Measurements Laboratory, a Dubai calibration and industrial instrumentation specialist established in 1991.',
  calibration:'Traceable calibration services in Dubai for pressure, temperature, electrical, mass, force, dimension, level and analyser instruments.',
  'calibration-laboratory-for-temperature':'Temperature instrument calibration in Dubai using traceable baths, dry blocks, thermometers and thermocouples.',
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
function canonicalUrl(slug) { return slug === 'index' ? `${publicOrigin}/` : `${publicOrigin}/${publicSlug(slug)}.html`; }
function primaryImagePath(page) {
  if (page.slug === 'index') return `assets/images/${heroAssets['95504a_14e28e2d0bd4465c82c8b67616c6a3e0']}`;
  if (industryLinks.some(([,href])=>href===`${page.slug}.html`)) {
    const relevant = page.images.find(img => { const size=imageDimensions(path.join(outDir,img)); return size.width>=400 && size.height>=220; });
    if (relevant) return relevant;
  }
  return asset(serviceImages[page.slug] || '95504a_14e28e2d0bd4465c82c8b67616c6a3e0');
}
function breadcrumbEntries(page) {
  const laboratories = page.slug.startsWith('calibration-laboratory-for-') || page.slug === 'copy-of-calibration-laboratory-for-an';
  const industryPage = industryLinks.some(([,href]) => href === `${page.slug}.html`);
  const productPage = ['items','items-20'].includes(page.slug);
  const entries = [['Home','index.html']];
  if (laboratories) entries.push(['Calibration','calibration.html']);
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
  const imageAlt = serviceImages[page.slug] ? page.title : 'WML calibration and measurement equipment';
  const business = {'@context':'https://schema.org','@type':['LocalBusiness','ProfessionalService'],'@id':`${publicOrigin}/#business`,name:'Servtech Weights and Measurements Laboratory',alternateName:'WML',url:`${publicOrigin}/`,logo:`${publicOrigin}/${logo}`,image,description:seoDescriptions.index,foundingDate:'1991',telephone:'+97142724034',email:'info@wml.ae',address:{'@type':'PostalAddress',streetAddress:'247-106 Al Qusais Industrial Area 4',addressLocality:'Dubai',addressCountry:'AE',postOfficeBoxNumber:'60963'},contactPoint:{'@type':'ContactPoint',telephone:'+97142724034',email:'info@wml.ae',contactType:'customer service',areaServed:'AE',availableLanguage:'English'},areaServed:[{'@type':'City',name:'Dubai'},{'@type':'Country',name:'United Arab Emirates'}],sameAs:['https://www.facebook.com/profile.php?id=100083346738167','https://www.linkedin.com/company/90937817/','https://www.instagram.com/servtech_wml/','https://www.pinterest.com/sales_instrumentation/']};
  const webPage = {'@context':'https://schema.org','@type':['shop-instrumentation-division','items','items-20'].includes(page.slug)?'CollectionPage':'WebPage','@id':`${canonical}#webpage`,url:canonical,name:title,description,isPartOf:{'@id':`${publicOrigin}/#website`},about:{'@id':`${publicOrigin}/#business`},inLanguage:'en-AE',primaryImageOfPage:{'@type':'ImageObject',url:image}};
  const structured = page.slug === 'index' ? [business,{'@context':'https://schema.org','@type':'WebSite','@id':`${publicOrigin}/#website`,url:`${publicOrigin}/`,name:'WML',alternateName:'Servtech Weights and Measurements Laboratory',publisher:{'@id':`${publicOrigin}/#business`},inLanguage:'en-AE'},webPage] : [business,webPage,{'@context':'https://schema.org','@type':'BreadcrumbList','@id':`${canonical}#breadcrumb`,itemListElement:breadcrumbEntries(page).map(([name,href],index)=>({'@type':'ListItem',position:index+1,name,item:href==='index.html'?`${publicOrigin}/`:`${publicOrigin}/${href}`}))}];
  const servicePages = new Set(['calibration','calibration-and-maintenance','on-site-calibration','repair-services','rentals','consultancy','about-5',...Object.keys(serviceImages),...industryLinks.map(([,href])=>href.replace('.html',''))]);
  if (servicePages.has(page.slug)) structured.push({'@context':'https://schema.org','@type':'Service',name:page.title,serviceType:page.title,url:canonical,image,description,provider:{'@id':publicOrigin+'/#business'},areaServed:{'@type':'Country',name:'United Arab Emirates'}});
  const dimensions = imageDimensions(path.join(outDir,primaryImagePath(page)));
  const preload = page.slug === 'index' ? `<link rel="preload" as="image" href="${primaryImagePath(page)}" type="image/webp" fetchpriority="high">` : '';
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AE" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${canonical}">${preload}<link rel="icon" href="${logo}" type="image/png"><meta property="og:type" content="website"><meta property="og:site_name" content="WML"><meta property="og:locale" content="en_AE"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="${dimensions.width}"><meta property="og:image:height" content="${dimensions.height}"><meta property="og:image:alt" content="${esc(imageAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${esc(imageAlt)}"><script type="application/ld+json">${JSON.stringify(structured)}</script><link rel="stylesheet" href="assets/css/site.css"><script defer src="assets/js/site.js"></script>`;
}
function breadcrumbs(page) {
  const entries = breadcrumbEntries(page);
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${entries.map(([name,href],index)=>index===entries.length-1?`<li aria-current="page">${esc(name)}</li>`:`<li><a href="${href}">${esc(name)}</a></li>`).join('')}</ol></nav>`;
}
function finalizeHtml(html) {
  for (const [oldSlug,newSlug] of Object.entries(publicSlugs)) html = html.replaceAll(`${oldSlug}.html`,`${newSlug}.html`);
  return html;
}
const list = items => `<ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`;
const contentOverrides = {
  'about-us': `<div class="prose"><h2>Calibration and instrumentation expertise since 1991</h2><p>Servtech Weights and Measurements Laboratory (WML) supports industrial organizations with laboratory and on-site calibration, instrument repair, installation, maintenance, rental equipment and technical manpower. From our Dubai facility, we serve customers in the UAE and support projects across the wider region.</p><h2>What WML provides</h2>${list(['Industrial instruments, devices and spare parts','Instrument testing, repair, calibration and certification','Annual service contracts and maintenance support','Instrumentation technical manpower','Equipment rental and commission-based product support'])}<h2>Traceable measurement</h2><p>WML uses reference equipment with certificates traceable to recognized national and international standards, including UKAS, NPL, NIST and VSL references. The applicable method, environmental conditions and measurement results are recorded for each calibration service.</p><h2>Industries served</h2>${list(['Oil and gas, petrochemical, marine and offshore operations','Power, water and sewage facilities','Chemical and process industries','Metals and manufacturing','Food and beverage, medical and pharmaceutical organizations'])}</div>`,
  'calibration-and-maintenance': `<div class="prose"><h2>Instrument calibration and maintenance in Dubai</h2><p>WML inspects, calibrates and repairs industrial measuring instruments at its Dubai laboratory and, where practical, at customer sites. Each instrument is assessed against the requested service and suitable reference equipment.</p><h2>Service process</h2>${list(['Review the instrument type, condition, range and required accuracy','Inspect and test the instrument against an appropriate reference','Explain repair requirements when a fault or damaged part is identified','Calibrate the instrument and record the results after approved work'])}<p>Send the instrument details, quantity and required completion date through our quotation page so the technical team can confirm scope and availability.</p></div>`,
  'calibration-laboratory-for-analyser': `<div class="prose"><h2>Gas and liquid analyser calibration</h2><p>WML uses prepared standard solutions and master meters to calibrate analysers across the ranges and outputs required by manufacturers, process plants and instrument users.</p><h2>Analyser instruments supported</h2>${list(['pH, alkalinity and acidity analysers with sensors','Conductivity, ORP and TDS analysers with sensors','Hardness and turbidity analysers with sensors','TOC, COD and SAC analysers with sensors','Alkalinity, conductivity and turbidity transmitters'])}<p>Provide the analyser model, sensor type, operating range and process application when requesting a quotation.</p></div>`,
  'calibration-laboratory-for-dimension': `<div class="prose"><h2>Dimensional calibration services</h2><p>WML compares dimensional measuring equipment with traceable length standards and gauge blocks to establish measurement error and confirm performance.</p><h2>Dimensional instruments supported</h2>${list(['Roughness measuring instruments','Thickness measuring instruments','Optical, laser and spirit levels'])}<p>Share the instrument type, range, resolution and required calibration points so the laboratory can confirm the appropriate method.</p></div>`,
  'calibration-laboratory-for-electrical-instruments': `<div class="prose"><h2>Electrical instrument calibration</h2><p>WML calibrates instruments used to measure and source AC/DC voltage, current, resistance and capacitance. Reference equipment includes precision calibrators, multimeters and portable current sources for laboratory and plant work.</p><h2>Measurement capabilities</h2>${list(['AC and DC voltage measurement','AC and DC current measurement','Resistance and capacitance measurement','Earth resistance meters','Electrical transducers and sensors'])}<p>Available ranges and uncertainty depend on the instrument, calibration points, method and environmental conditions. Submit the model and required points for a confirmed scope.</p></div>`,
  'calibration-laboratory-for-force': `<div class="prose"><h2>Force and torque calibration</h2><p>WML uses static torque reference equipment to evaluate force and torque measuring instruments. The archived laboratory scope includes torque measurement from 0 Nm to 2,000 Nm, subject to instrument type and requested method.</p><h2>Instruments supported</h2>${list(['Torque measuring instruments','Cable tensiometers for verification'])}<p>Provide the instrument capacity, unit, accuracy class and required test points so WML can confirm the applicable range and uncertainty.</p></div>`,
  'calibration-laboratory-for-pressure': `<div class="prose"><h2>Pressure calibration from vacuum to high pressure</h2><p>WML calibrates pressure instruments from vacuum through high-pressure applications using suitable pneumatic or hydraulic references. Available equipment includes deadweight testers and pressure controllers selected for the unit under test.</p><h2>Pressure instruments supported</h2>${list(['Digital and analogue pressure gauges','Pressure transmitters and transducers','Pressure chart recorders','Hydraulic pressure controllers','Differential pressure gauges'])}<p>The applicable range, calibration points and uncertainty depend on the instrument and method. Include the pressure medium and connection details with your enquiry.</p></div>`,
  'calibration-laboratory-for-temperature': `<div class="prose"><h2>Temperature and humidity calibration</h2><p>WML calibrates temperature measuring instruments using temperature baths, dry blocks, standard resistance thermometers, thermocouples, thermo-humidity chambers and fixed reference points.</p><h2>Temperature instruments supported</h2>${list(['Temperature transmitters and transducers','Temperature sensors and thermocouples','Humidity sensors','Temperature chart recorders','Temperature controllers'])}<p>Available ranges and uncertainty depend on the sensor, environmental conditions and calibration procedure. Send the instrument model and required temperature points for scope confirmation.</p></div>`,
  'calibration-laboratory-for-weights': `<div class="prose"><h2>Mass and weight calibration</h2><p>WML calibrates weights and weighing instruments using class F1 and M2 reference weights and high-precision balances. The archived scope covers nominal values from 1 mg to 1,000 kg, subject to the item and method.</p><h2>Information required</h2>${list(['Weight or instrument type and quantity','Nominal capacity and resolution','Accuracy class, where applicable','Required calibration points and turnaround'])}<p>The laboratory will confirm the suitable method and achievable uncertainty before accepting the work.</p></div>`,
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
function homeHtml(page) {
  const labs = [
    ['Calibration Laboratory For Pressure','For measuring pressure in our calibration laboratory, we calibrate instruments from -1 bar to +2600 bar with accuracies from 0.003% to 1% of reading, depending on the pressure device. Our master devices cover very low and high pressure measurement.','95504a_753344f4854f42bb87a181feaaf0ad51','calibration-laboratory-for-pressure.html'],
    ['Calibration Laboratory For Temperature','For measuring temperature, our laboratory calibrates temperature measuring instruments. Facilities include temperature baths, dry blocks, resistance thermometers, thermocouples and thermo-humidity equipment.','95504a_85d8b0b73cea4f1f90541dffd3a28c26','calibration-laboratory-for-temperature.html'],
    ['Calibration Laboratory For Electrical Instruments','We calibrate AC and DC voltage and current, resistance and capacitance instruments using traceable master equipment including precision calibrators, multimeters and sourcing meters.','95504a_785bafd4757a4ddb9849b68ad7e9ea8c','calibration-laboratory-for-electrical-instruments.html'],
    ['Calibration Laboratory For Weights','We calibrate weights from 1 mg to 1000 kg using class F1 and M2 reference weights and high-precision weighing balances.','95504a_f91b67e6e74240559f2568400d5e6b18','calibration-laboratory-for-weights.html'],
    ['Calibration Laboratory For Dimension','Our dimension laboratory uses traceable length blocks and precision master equipment to establish the actual output of measuring equipment.','95504a_9f01417994a14385a1db6a4ccfb9bc8a','calibration-laboratory-for-dimension.html'],
    ['Calibration Laboratory For Force','Our static torque systems calibrate force and torque measuring instruments across a broad industrial range.','95504a_ac2802ad64b1421fac3fad21bb7809a3','calibration-laboratory-for-force.html'],
    ['Calibration Laboratory For Analyser','Prepared standard solutions and master meters allow us to calibrate analysers across different ranges and outputs.','95504a_130d3acbdf2a414e99efb19b6de996db','calibration-laboratory-for-analyser.html'],
    ['Calibration Laboratory For Level','High-accuracy references are available for level indicators, level transmitters and level switches.','95504a_ac2802ad64b1421fac3fad21bb7809a3','copy-of-calibration-laboratory-for-an.html']
  ];
  const serviceCards = [
    ['Calibration','calibration.html','95504a_fc07a8229f5e4b3a935bf1cb73d22a07'],['Repair Services','repair-services.html','95504a_aaefcd9f8a8e46d9b272a63c271a85ad'],['Rental','rentals.html','95504a_a66ebabda14443359f35d19070cb1a52'],
    ['Installation','about-5.html','95504a_5d64dea2632d4a3fbdbddb9b4eada5ec'],['Consultancy','consultancy.html','95504a_a2c72fbd5f414e049503e064a6603ab4'],['Request For Quotation','request-for-quotation.html','95504a_8136e701e84d4f7bb74e800a064ef460']
  ];
  const slides = [
    ['95504a_14e28e2d0bd4465c82c8b67616c6a3e0','Calibration and instrumentation services in Dubai','Traceable laboratory and on-site measurement support for industrial instruments across the UAE','calibration.html','Explore calibration'],
    ['95504a_52f7ce6c23dd4f8db307a15d6f71749b','Industrial measurement expertise','Reliable calibration and instrumentation support for metals and manufacturing facilities','metals-and-manufacturing.html','View industry services'],
    ['95504a_81ca98d6ddb547049e67ca5ad9b1b6a7','Water and environmental accuracy','Measurement solutions that support efficient water, sewage and environmental operations','water-and-sewage.html','Discover our capabilities'],
    ['95504a_96cde3ffd0e84fc59241c924be9eb0ad','Power-sector confidence','Traceable measurement and technical services for demanding power-generation environments','power.html','Explore power services']
  ];
  const carousel = `<section class="home-hero hero-carousel" aria-roledescription="carousel" aria-label="WML services and industries">${slides.map(([img,title,text,href,cta],i)=>`<article class="hero-slide${i===0?' active':''}" style="--slide-image:url('${cssAsset(img)}')" aria-hidden="${i===0?'false':'true'}"><div class="hero-message">${i===0?`<h1>${esc(title)}</h1>`:`<h2>${esc(title)}</h2>`}<span>${esc(text)}</span><a href="${href}">${esc(cta)} <b aria-hidden="true">→</b></a></div></article>`).join('')}<div class="carousel-controls" aria-label="Choose slide">${slides.map((_,i)=>`<button type="button" class="carousel-dot${i===0?' active':''}" aria-label="Show slide ${i+1}" aria-pressed="${i===0?'true':'false'}"></button>`).join('')}</div><button class="carousel-arrow previous" type="button" aria-label="Previous slide">‹</button><button class="carousel-arrow next" type="button" aria-label="Next slide">›</button></section>`;
  return `<!doctype html><html lang="en-AE"><head>${seoHead(page,seoDescriptions.index)}</head><body>${header()}<main class="home">${carousel}<section class="service-strip">${serviceCards.map(([name,href,icon])=>`<a href="${href}"><b>${name}</b><span>${imageTag(icon,'')}</span></a>`).join('')}</section><section class="home-intros"><article><h2>Calibration and Maintenance</h2><p>Laboratory support for measuring instruments that require calibration, inspection or repair.</p><a href="calibration-and-maintenance.html">Calibration and maintenance details</a></article><article><h2>Master Equipment</h2><p>Reference instruments and master calibrators for laboratory measurement requirements.</p><a href="shop-instrumentation-division.html">Browse master equipment</a></article><article><h2>On-Site Calibration</h2><p>Portable reference equipment and project support for calibration at customer facilities.</p><a href="on-site-calibration.html">On-site calibration details</a></article><article><h2>Measurement Guide</h2><p>Understand the difference between calibration, verification and adjustment.</p><a href="about-8.html">Read the measurement guide</a></article></section><section class="lab-bands">${labs.map(([title,text,img,href],i)=>`<article class="lab-band ${i%2?'reverse':''}"><div class="lab-image">${imageTag(serviceImage(href,img),title,'loading="lazy"')}</div><div class="lab-copy"><div><h2>${esc(title)}</h2><p>${esc(text)}</p><a href="${href}">Explore ${esc(title.replace('Calibration Laboratory For ',''))} calibration</a></div></div></article>`).join('')}</section></main>${footer()}</body></html>`;
}

function contentHtml(page) {
  if (contentOverrides[page.slug]) return contentOverrides[page.slug];
  if (page.slug === 'about-4') return `<div class="prose"><h2>Contact WML in Dubai</h2><p>Speak with our team about calibration, instrument repair, rentals, installation, consultancy or instrumentation products.</p><p><strong>Servtech Weights &amp; Measurements Laboratory</strong><br>247/106, Al Qusais Industrial Area No. 4<br>Behind Galadari Motor Driving Centre<br>Dubai, United Arab Emirates</p><p>Phone: <a href="tel:+97142724034">04 272 4034</a><br>Fax: +971 4 267 2335<br>Email: <a href="mailto:info@wml.ae">info@wml.ae</a><br>PO Box 60963</p></div>`;
  const boilerplate = /^(Servtech Weights And Measurements Laboratory is a specialized firm|247-106 Al Qusais Industrial Area 4|Discuss your requirement with WML)/i;
  const meaningful = page.blocks.filter(x => (x.text.length > 24 || /^h/.test(x.tag)) && !boilerplate.test(x.text));
  const card = ([title,id,href]) => `<a class="product-card" id="${title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}" href="${href}"><span class="product-image">${id ? imageTag(id,title,'loading="lazy"') : ''}</span><strong>${esc(title)}</strong><span class="product-action">View products <b aria-hidden="true">→</b></span></a>`;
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
      ['Environmental Meters',null,'items.html#environmental-meters'],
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
      ['Temperature Measuring Instruments','95504a_663c6738fcb14524b1f75e219d9abccf','request-for-quotation.html'],
      ['Pressure Measuring Instruments','95504a_81c082eb9715494bb1aa663705fa11b8','request-for-quotation.html'],
      ['Dimensional Measuring Tools','95504a_d49208b4c2c34a4e8775b6e2c29378f1','request-for-quotation.html'],
      ['Weighing and Counting Scales','95504a_b363ace4a54b4346b1f1984d43bde974','request-for-quotation.html'],
      ['Electrical Test Instruments','95504a_9cbf8cb475304189903337ea4afc9dd9','request-for-quotation.html'],
      ['Humidity Test Instruments',null,'request-for-quotation.html'],
      ['Environmental Meters',null,'request-for-quotation.html'],
      ['Portable Laboratory Analysis Testers','95504a_33e5c143d60346a68f759030adc27af1','request-for-quotation.html'],
      ['NDT Testing',null,'request-for-quotation.html'],
      ['Instrumentation and Controls','95504a_b4b078d69f1f4ce89bbfbea33f86b003','request-for-quotation.html'],
      ['Control Valve',null,'request-for-quotation.html'],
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
      ['Pressure','Pressure calibration from -1 bar to +2,600 bar.','95504a_753344f4854f42bb87a181feaaf0ad51','calibration-laboratory-for-pressure.html'],
      ['Weights','Mass and weight calibration from 1 mg to 1,000 kg.','95504a_f91b67e6e74240559f2568400d5e6b18','calibration-laboratory-for-weights.html'],
      ['Electrical Instruments','AC/DC voltage, current, resistance and capacitance.','95504a_785bafd4757a4ddb9849b68ad7e9ea8c','calibration-laboratory-for-electrical-instruments.html'],
      ['Force','Industrial force and torque measurement calibration.','95504a_ac2802ad64b1421fac3fad21bb7809a3','calibration-laboratory-for-force.html'],
      ['Dimension','Precision dimensional and length measurement.','95504a_9f01417994a14385a1db6a4ccfb9bc8a','calibration-laboratory-for-dimension.html'],
      ['Level','Level indicators, transmitters and switches.','95504a_ac2802ad64b1421fac3fad21bb7809a3','copy-of-calibration-laboratory-for-an.html'],
      ['Analyser','Gas and liquid analyser calibration solutions.','95504a_130d3acbdf2a414e99efb19b6de996db','calibration-laboratory-for-analyser.html']
    ];
    return `<section class="calibration-overview"><div class="section-intro"><p class="eyebrow">Traceable to international standards</p><h2>Our Calibration Laboratories</h2><p>All tests and calibrations are performed using instruments and references traceable to international standards. Our master certificates are traceable to UKAS, NIST, VSL and NPL.</p></div><div class="calibration-grid">${laboratories.map(([title,text,img,href])=>`<a class="calibration-card" href="${href}"><span class="calibration-card-image">${imageTag(serviceImage(href,img),`Calibration laboratory for ${title}`,'loading="lazy"')}</span><span class="calibration-card-copy"><small>Calibration laboratory for</small><strong>${esc(title)}</strong><span>${esc(text)}</span><b>Explore laboratory →</b></span></a>`).join('')}</div></section>`;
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
  const contentImages = (serviceImages[page.slug] ? [asset(serviceImages[page.slug])] : page.images).filter(img => {
    const {width,height} = imageDimensions(path.join(outDir,img));
    return serviceImages[page.slug] || (width >= 400 && height >= 220);
  });
  const heroImage = contentImages.find(img => imageDimensions(path.join(outDir,img)).width >= 900);
  const style = heroImage ? ` style="--hero-image:url('../images/${path.basename(heroImage)}')"` : '';
  const isCatalog = ['shop-instrumentation-division','items','items-20'].includes(page.slug);
  const isFullLayout = isCatalog || ['calibration','about-5-1','request-for-quotation'].includes(page.slug);
  const gallery = isFullLayout ? [] : contentImages.filter(x=>x!==heroImage).slice(0,6);
  const description = page.blocks.find(x=>x.tag==='p' && x.text.length>60)?.text || `WML ${page.title} services in Dubai, UAE.`;
  return `<!doctype html><html lang="en-AE"><head>${seoHead(page,description)}</head><body>${header()}<main>${breadcrumbs(page)}<section class="page-hero${heroImage?' has-image':''}"${style}><div><p class="eyebrow">Precision · Traceability · Confidence</p><h1>${esc(page.title)}</h1><p>${esc((seoDescriptions[page.slug]||description).slice(0,240))}</p></div></section><section class="page-content${isCatalog?' catalog-layout':''}${isFullLayout&&!isCatalog?' full-layout':''}">${contentHtml(page)}${gallery.length?`<aside class="gallery">${gallery.map((img,i)=>`${imageTag(path.basename(img).split('.')[0],page.title,'loading="lazy"')}`).join('')}</aside>`:''}</section>${page.slug!=='request-for-quotation'?'<section class="cta"><div><p class="eyebrow">Need a certified measurement partner?</p><h2>Discuss your requirement with WML.</h2></div><a class="button light" href="request-for-quotation.html">Request a quotation</a></section>':''}</main>${footer()}</body></html>`;
}

fs.mkdirSync(path.join(outDir,'assets','css'), {recursive:true});
fs.mkdirSync(path.join(outDir,'assets','js'), {recursive:true});
for (const page of pages) fs.writeFileSync(path.join(outDir,`${publicSlug(page.slug)}.html`), finalizeHtml(render(page)));
for (const [oldSlug,newSlug] of Object.entries(publicSlugs)) {
  const target = `${newSlug}.html`;
  const page = pages.find(item => item.slug === oldSlug);
  const redirect = `<!doctype html><html lang="en-AE" data-legacy-redirect><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} | WML</title><meta name="robots" content="noindex,follow"><link rel="canonical" href="${canonicalUrl(oldSlug)}"><meta http-equiv="refresh" content="0;url=${target}"></head><body><p>This page has moved to <a href="${target}">${esc(page.title)}</a>.</p></body></html>`;
  fs.writeFileSync(path.join(outDir,`${oldSlug}.html`),redirect);
}

fs.writeFileSync(path.join(outDir,'assets','css','site.css'), fs.readFileSync(path.join(root,'tools','site-baseline.css'),'utf8') + `
/* Preserve the complete equipment image and avoid enlarging archived thumbnails. */
.lab-image,.calibration-card-image{display:flex;align-items:center;justify-content:center}
.lab-image img,.calibration-card-image img,.gallery img{width:auto;height:auto;object-fit:contain}
.lab-band:hover .lab-image img,.calibration-card:hover img,.product-card:hover .product-image img{transform:none}
.product-image:empty{display:none}
.prose{width:100%;min-width:0;text-align:left}
.service-strip span img{width:44px;height:44px;object-fit:contain;margin:auto}
.hero-carousel{height:clamp(500px,38vw,640px);background:#cfd5d9}
.hero-slide{background-repeat:no-repeat;background-size:cover;background-position:center center}
.hero-slide:after{background:linear-gradient(90deg,rgba(13,26,37,.08) 0%,rgba(13,26,37,.14) 48%,rgba(13,26,37,.46) 100%)}
.hero-message{top:50%;transform:translateY(-50%);background:rgba(18,31,42,.82)}
.hero-message h1,.hero-message h2{margin:0 0 6px;color:#fff;font-size:1.12em;line-height:1.25}
.service-strip{margin-top:-46px}
.breadcrumbs{width:min(var(--max),calc(100% - 48px));margin:18px auto;color:#5d6c78;font-size:13px}.breadcrumbs ol{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0;padding:0}.breadcrumbs li+li:before{content:'/';margin-right:8px;color:#9aa6af}.breadcrumbs a{color:var(--orange-dark);font-weight:700}.breadcrumbs a:hover{text-decoration:underline}
@media(max-width:980px){.hero-carousel{height:520px}.hero-slide{background-position:center center}}
@media(max-width:700px){.hero-carousel{height:520px}.hero-slide{background-position:center center}.hero-slide:after{background:linear-gradient(180deg,rgba(13,26,37,.48) 0%,rgba(13,26,37,.08) 58%,rgba(13,26,37,.18) 100%)}.hero-message{top:28px;transform:none}.service-strip{margin-top:-24px}}
`);
const js = `const toggle=document.querySelector('.menu-toggle');const nav=document.querySelector('.main-nav');toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});document.querySelectorAll('.has-menu>button').forEach(button=>button.addEventListener('click',()=>{const item=button.parentElement;const open=item.classList.toggle('open');button.setAttribute('aria-expanded',String(open))}));document.addEventListener('click',event=>{if(!event.target.closest('.site-header')){nav?.classList.remove('open');toggle?.setAttribute('aria-expanded','false')}});const carousel=document.querySelector('.hero-carousel');if(carousel){const slides=[...carousel.querySelectorAll('.hero-slide')];const dots=[...carousel.querySelectorAll('.carousel-dot')];let current=0;let timer;const show=index=>{current=(index+slides.length)%slides.length;slides.forEach((slide,i)=>{const active=i===current;slide.classList.toggle('active',active);slide.setAttribute('aria-hidden',String(!active))});dots.forEach((dot,i)=>{const active=i===current;dot.classList.toggle('active',active);dot.setAttribute('aria-pressed',String(active))})};const stop=()=>clearInterval(timer);const start=()=>{stop();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setInterval(()=>show(current+1),5000)};dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);start()}));carousel.querySelector('.previous')?.addEventListener('click',()=>{show(current-1);start()});carousel.querySelector('.next')?.addEventListener('click',()=>{show(current+1);start()});carousel.addEventListener('pointerenter',stop);carousel.addEventListener('pointerleave',start);carousel.addEventListener('focusin',stop);carousel.addEventListener('focusout',event=>{if(!carousel.contains(event.relatedTarget))start()});start()}const revealTargets=document.querySelectorAll('.service-strip,.home-intros article,.lab-band,.page-content,.cta');if('IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){revealTargets.forEach(element=>element.classList.add('reveal'));const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -40px'});revealTargets.forEach(element=>observer.observe(element))}document.querySelector('#quote-form')?.addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.currentTarget);const subject=encodeURIComponent('WML quotation request - '+(data.get('company')||data.get('name')));const body=encodeURIComponent(['Name: '+data.get('name'),'Company: '+data.get('company'),'Email: '+data.get('email'),'Phone: '+data.get('phone'),'Service: '+data.get('service'),'','Requirements:',''+data.get('message')].join('\\n'));location.href='mailto:info@wml.ae?subject='+subject+'&body='+body});`;
fs.writeFileSync(path.join(outDir,'assets','js','site.js'), js);
fs.writeFileSync(path.join(outDir,'README.md'), '# WML static website\n\nOpen `index.html` directly or serve this directory with any static web server. No Wix runtime, account, database, or build step is required.\n\nFor manual deployment, upload the contents of this directory to the production document root, including assets, robots.txt and sitemap.xml. Do not upload the repository-root redirect or archived source directories. Canonical URLs currently use https://www.wml.ae; confirm that origin before deploying.\n\nSee ../QUALITY_REVIEW.md for corrections, verification and outstanding approved assets.\n');
const siteLastModified = '2026-09-11';
const xmlEsc = value => value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map(page=>`  <url><loc>${xmlEsc(canonicalUrl(page.slug))}</loc><lastmod>${siteLastModified}</lastmod><image:image><image:loc>${xmlEsc(`${publicOrigin}/${primaryImagePath(page)}`)}</image:loc><image:title>${xmlEsc(page.title)}</image:title></image:image></url>`).join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(outDir,'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(outDir,'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${publicOrigin}/sitemap.xml\n`);
console.log(`Built ${pages.length} static HTML pages with ${copied.size} local images in ${outDir}`);
