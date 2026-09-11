const fs = require('fs');
const path = require('path');

const root = path.join(process.cwd(), 'wml_static');
const errors = [];
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();
const canonicals = new Map();
const indexableHtml = new Map();
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  if (!/^<!doctype html>/i.test(html)) errors.push(`${name}: missing HTML doctype`);
  if (!/<meta name="viewport"/i.test(html)) errors.push(`${name}: missing viewport metadata`);
  if (/wix|parastorage|wixstatic/i.test(html)) errors.push(`${name}: contains a Wix reference`);
  if (/data-legacy-redirect/.test(html)) {
    const target = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
    if (!/<meta name="robots" content="noindex,follow">/.test(html)) errors.push(`${name}: legacy redirect must be noindex,follow`);
    if (!target || !fs.existsSync(path.join(root,target))) errors.push(`${name}: invalid legacy redirect target`);
    continue;
  }
  indexableHtml.set(name,html);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]?.trim();
  if (!title || title.length < 20 || title.length > 70) errors.push(`${name}: SEO title should be 20-70 characters`);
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
  if (!detail.match(/<aside class="gallery">([\s\S]*?)<\/aside>/)?.[1].includes(id)) errors.push(`${slug}: missing mapped service image`);
  for (const page of ['index.html','calibration.html']) {
    const html = fs.readFileSync(path.join(root,page),'utf8');
    const cards = [...html.matchAll(/<(?:article|a) class="(?:lab-band[^"\n]*|calibration-card)"[\s\S]*?<\/(?:article|a)>/g)].map(m=>m[0]);
    if (!cards.some(card=>card.includes(`${detailName}.html`) && card.includes(id))) errors.push(`${page}: incorrect image for ${slug}`);
  }
}
if (!fs.existsSync(path.join(root,'sitemap.xml'))) errors.push('missing sitemap.xml');
if (!fs.existsSync(path.join(root,'robots.txt'))) errors.push('missing robots.txt');
const sitemap = fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
for (const legacy of ['about-4.html','about-5.html','about-5-1.html','about-8.html','copy-of-calibration-laboratory-for-an.html','items.html','items-20.html']) if (sitemap.includes(`/${legacy}</loc>`)) errors.push(`sitemap contains legacy URL: ${legacy}`);
if ((sitemap.match(/<url>/g)||[]).length !== canonicals.size) errors.push(`sitemap URL count does not match canonical page count`);
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root,name),'utf8');
  if (/data-legacy-redirect/.test(html)) continue;
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  if (!sitemap.includes(`<loc>${canonical}</loc>`)) errors.push(`${name}: canonical missing from sitemap`);
}
for (const name of indexableHtml.keys()) {
  if (name === 'index.html') continue;
  const inbound = [...indexableHtml.entries()].some(([source,html]) => source !== name && html.includes(`href="${name}`));
  if (!inbound) errors.push(`${name}: no crawlable internal link points to this page`);
}
for (const name of ['hero-calibration-hd-v2.webp','hero-metals-hd.webp','hero-water-hd.webp','hero-power-hd.webp']) {
  const file = path.join(root,'assets','images',name);
  if (!fs.existsSync(file)) errors.push(`missing homepage hero asset: ${name}`);
  else if (fs.statSync(file).size < 100000) errors.push(`homepage hero asset is unexpectedly small: ${name}`);
  if (!fs.readFileSync(path.join(root,'index.html'),'utf8').includes(name)) errors.push(`homepage does not reference hero asset: ${name}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Validated ${htmlFiles.length} HTML pages: all local links and assets resolve, and no Wix references remain.`);
