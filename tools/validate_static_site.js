const fs = require('fs');
const path = require('path');

const root = path.join(process.cwd(), 'wml_static');
const errors = [];
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();
const indexableHtml = new Map();
const noindex = new Set();
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  if (!/^<!doctype html>/i.test(html)) errors.push(`${name}: missing HTML doctype`);
  if (!/<meta name="viewport"/i.test(html)) errors.push(`${name}: missing viewport metadata`);
  if (/wix|parastorage|wixstatic/i.test(html)) errors.push(`${name}: contains a Wix reference`);
  if (/data-legacy-redirect/.test(html)) {
    const target = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
    if (!/<meta name="robots" content="noindex,follow">/.test(html)) errors.push(`${name}: legacy redirect must be noindex,follow`);
    if (!target || !fs.existsSync(path.join(root,target.split('#')[0]))) errors.push(`${name}: invalid legacy redirect target`);
    continue;
  }
  indexableHtml.set(name,html);
  if (html.includes('name="robots" content="noindex,follow"')) noindex.add(name);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]?.trim();
  if (!title || title.replace(/&amp;/g, "&").length < 20 || title.replace(/&amp;/g, "&").length > 70) errors.push(`${name}: SEO title should be 20-70 characters`);
  if (!description || description.length < 70 || description.length > 165) errors.push(`${name}: meta description should be 70-165 characters`);
  if (title) { if (titles.has(title)) errors.push(`${name}: duplicate title also used by ${titles.get(title)}`); else titles.set(title,name); }
  if (description) { if (descriptions.has(description)) errors.push(`${name}: duplicate description also used by ${descriptions.get(description)}`); else descriptions.set(description,name); }
  if ((html.match(/<h1\b/gi)||[]).length !== 1) errors.push(`${name}: must contain exactly one h1`);
  if (/<h1[^>]*class="[^"]*visually-hidden/.test(html)) errors.push(`${name}: primary heading must be visible`);
  if (/<a\b[^>]*>\s*(?:Read More|Click Here)\s*<\/a>/i.test(html)) errors.push(`${name}: contains non-descriptive link text`);
  if (/&amp;(?:deg|plusmn|hellip);|-328(?:°|&deg;)/.test(html)) errors.push(`${name}: invalid temperature or double-encoded unit`);
  for (const image of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="[^"]*"/.test(image[0])) errors.push(`${name}: image lacks alt attribute`);
  if (!/<link rel="canonical" href="https:\/\/www\.wml\.ae\//i.test(html)) errors.push(`${name}: missing production canonical URL`);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
  if (canonical) { if (canonicals.has(canonical)) errors.push(`${name}: duplicate canonical also used by ${canonicals.get(canonical)}`); else canonicals.set(canonical,name); }
  if (!/<link rel="alternate" hreflang="en-AE"/.test(html) || !/<link rel="alternate" hreflang="x-default"/.test(html)) errors.push(`${name}: missing language alternates`);
  if (name !== 'index.html' && !/<nav class="breadcrumbs" aria-label="Breadcrumb">/.test(html)) errors.push(`${name}: missing visible breadcrumbs`);
  for (const property of ['og:title','og:description','og:url','og:image']) if (!html.includes(`property="${property}"`)) errors.push(`${name}: missing ${property}`);
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  if (!jsonLd) errors.push(`${name}: missing JSON-LD structured data`);
  else { try { const data=JSON.parse(jsonLd); const types=data.flatMap(item=>Array.isArray(item['@type'])?item['@type']:[item['@type']]); if ((!types.includes('WebPage')&&!types.includes('CollectionPage')) || !types.includes('LocalBusiness')) errors.push(`${name}: incomplete page/business structured data`); } catch { errors.push(`${name}: invalid JSON-LD structured data`); } }
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = match[1];
    if (/^(https?:|mailto:|tel:|#)/.test(target)) continue;
    const fileTarget = target.split('#')[0].split('?')[0];
    if (!fs.existsSync(path.join(root, fileTarget))) errors.push(`${name}: missing ${target}`);
  }
  for (const match of html.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
    const target = match[1];
    const resolved = path.resolve(root, 'assets', 'css', target);
    if (!fs.existsSync(resolved)) errors.push(`${name}: missing CSS background ${target}`);
  }
}
const serviceImages = require('./service-images.json');
const publicNames = {'copy-of-calibration-laboratory-for-an':'calibration-laboratory-for-level'};
for (const [slug,id] of Object.entries(serviceImages)) {
  const detailName = publicNames[slug] || slug;
  const detail = fs.readFileSync(path.join(root, `${detailName}.html`),'utf8');
  if (!detail.match(/<aside class="gallery detail-aside">([\s\S]*?)<\/aside>/)?.[1].includes(id)) errors.push(`${slug}: missing mapped service image`);
  for (const page of ['calibration.html']) {
    const html = fs.readFileSync(path.join(root,page),'utf8');
    const cards = [...html.matchAll(/<(?:article|a) class="(?:lab-band[^"\n]*|calibration-card)"[\s\S]*?<\/(?:article|a)>/g)].map(m=>m[0]);
    if (!cards.some(card=>card.includes(`${detailName}.html`) && card.includes(id))) errors.push(`${page}: incorrect image for ${slug}`);
  }
}
if (!fs.existsSync(path.join(root,'sitemap.xml'))) errors.push('missing sitemap.xml');
if (!fs.existsSync(path.join(root,'robots.txt'))) errors.push('missing robots.txt');
const sitemap = fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
for (const legacy of ['about-4.html','about-5.html','about-5-1.html','about-8.html','copy-of-calibration-laboratory-for-an.html','items.html','items-20.html']) if (sitemap.includes(`/${legacy}</loc>`)) errors.push(`sitemap contains legacy URL: ${legacy}`);
if ((sitemap.match(/<url>/g)||[]).length !== canonicals.size - noindex.size) errors.push(`sitemap URL count does not match canonical page count`);
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root,name),'utf8');
  if (/data-legacy-redirect/.test(html)) continue;
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  if (sitemap.includes(`<loc>${canonical}</loc>`) === noindex.has(name)) errors.push(`${name}: incorrect sitemap inclusion`);
}
for (const name of indexableHtml.keys()) {
  if (name === 'index.html') continue;
  const inbound = [...indexableHtml.entries()].some(([source,html]) => source !== name && html.includes(`href="${name}`));
  if (!inbound) errors.push(`${name}: no crawlable internal link points to this page`);
}
const { services } = require('./corporate-content');
const quoteHtml = indexableHtml.get('request-for-quotation.html');
for (const { slug } of services) {
  const filename = slug + '.html';
  for (const source of ['index.html', 'services.html']) {
    if (!indexableHtml.get(source).includes('href="' + filename + '"')) errors.push(source + ': missing service ' + slug);
  }
  if (!indexableHtml.get(filename)?.includes('request-for-quotation.html?service=' + slug)) errors.push(filename + ': missing preselected quote link');
  if (!quoteHtml.includes('<option value="' + slug + '">')) errors.push('Quotation page missing service ' + slug);
}
for (const [name, html] of indexableHtml) {
  for (const [image] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/width="[1-9]\d*"/.test(image) || !/height="[1-9]\d*"/.test(image)) errors.push(name + ': missing image dimensions');
  }
}
const decodeAttribute = value => value.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const redirects = new Map();
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root,name),'utf8');
  if (!html.includes('data-legacy-redirect')) continue;
  const target = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
  if (target) redirects.set(name,decodeAttribute(target));
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  if (target && canonical !== 'https://www.wml.ae/' + target.split('#')[0]) errors.push(name + ': redirect canonical disagrees with destination');
  if (target && redirects.has(target.split('#')[0])) errors.push(name + ': redirect chain');
}
for (const [name,target] of redirects) {
  if (redirects.has(target.split('#')[0])) errors.push(name + ': redirect points to another redirect');
  const fragment = target.split('#')[1];
  if (fragment && !fs.readFileSync(path.join(root,target.split('#')[0]),'utf8').includes('id="' + fragment + '"')) errors.push(name + ': missing redirect fragment');
}
const graph = new Map();
for (const [name,html] of indexableHtml) {
  if (!/<html lang="en-AE"/.test(html)) errors.push(name + ': missing page language');
  if (!/<main\b/.test(html)) errors.push(name + ': missing main landmark');
  if (!/<meta name="robots" content="(?:index|noindex),follow/.test(html)) errors.push(name + ': unclear indexing directive');
  const outbound = [];
  for (const [,rawTarget] of html.matchAll(/href="([^"]+)"/g)) {
    const target = decodeAttribute(rawTarget);
    if (/^(?:https?:|mailto:|tel:)/.test(target)) continue;
    const file = target.split(/[?#]/)[0] || name;
    if (redirects.has(file)) errors.push(name + ': internal link uses redirect ' + file);
    if (indexableHtml.has(file)) outbound.push(file);
    const fragment = target.includes('#') ? target.split('#')[1] : '';
    if (fragment && indexableHtml.has(file) && !indexableHtml.get(file).includes('id="' + fragment + '"')) errors.push(name + ': missing linked fragment ' + target);
  }
  graph.set(name,outbound);
  for (const [,resource] of html.matchAll(/(?:property="og:image"|name="twitter:image") content="https:\/\/www\.wml\.ae\/([^"]+)"/g)) {
    if (!fs.existsSync(path.join(root,resource))) errors.push(name + ': missing social image ' + resource);
  }
  const structured = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const pageEntity = structured.find(item => [].concat(item['@type']).includes('WebPage'));
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)[1];
  if (pageEntity.url !== canonical) errors.push(name + ': structured page URL differs from canonical');
  for (const entity of structured.filter(item => item['@type'] === 'ItemList')) {
    for (const item of entity.itemListElement) {
      const file = new URL(item.url).pathname.slice(1);
      if (!html.includes('href="' + file + '"')) errors.push(name + ': structured list item lacks visible link ' + file);
    }
  }
}
const reachable = new Set();
const queue = ['index.html'];
while (queue.length) {
  const name = queue.shift();
  if (reachable.has(name)) continue;
  reachable.add(name);
  queue.push(...(graph.get(name) || []).filter(file => !reachable.has(file)));
}
for (const name of indexableHtml.keys()) {
  if (!noindex.has(name) && !reachable.has(name)) errors.push(name + ': unreachable from homepage');
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Validated ${htmlFiles.length} HTML pages: ${indexableHtml.size - noindex.size} indexable pages, ${noindex.size} noindex pages and ${redirects.size} redirects. Metadata, structured data, sitemap, crawl paths and assets passed.`);
