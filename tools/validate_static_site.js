const fs = require('fs');
const path = require('path');

const root = path.join(process.cwd(), 'wml_static');
const errors = [];
const htmlFiles = fs.readdirSync(root).filter(name => name.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();
for (const name of htmlFiles) {
  const html = fs.readFileSync(path.join(root, name), 'utf8');
  if (!/^<!doctype html>/i.test(html)) errors.push(`${name}: missing HTML doctype`);
  if (!/<meta name="viewport"/i.test(html)) errors.push(`${name}: missing viewport metadata`);
  if (/wix|parastorage|wixstatic/i.test(html)) errors.push(`${name}: contains a Wix reference`);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  const description = html.match(/<meta name="description" content="([^"]+)"/i)?.[1]?.trim();
  if (!title || title.length < 20 || title.length > 70) errors.push(`${name}: SEO title should be 20-70 characters`);
  if (!description || description.length < 70 || description.length > 165) errors.push(`${name}: meta description should be 70-165 characters`);
  if (title) { if (titles.has(title)) errors.push(`${name}: duplicate title also used by ${titles.get(title)}`); else titles.set(title,name); }
  if (description) { if (descriptions.has(description)) errors.push(`${name}: duplicate description also used by ${descriptions.get(description)}`); else descriptions.set(description,name); }
  if ((html.match(/<h1\b/gi)||[]).length !== 1) errors.push(`${name}: must contain exactly one h1`);
  if (!/<link rel="canonical" href="https:\/\/www\.wml\.ae\//i.test(html)) errors.push(`${name}: missing production canonical URL`);
  for (const property of ['og:title','og:description','og:url','og:image']) if (!html.includes(`property="${property}"`)) errors.push(`${name}: missing ${property}`);
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i)?.[1];
  if (!jsonLd) errors.push(`${name}: missing JSON-LD structured data`);
  else { try { JSON.parse(jsonLd); } catch { errors.push(`${name}: invalid JSON-LD structured data`); } }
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
if (!fs.existsSync(path.join(root,'sitemap.xml'))) errors.push('missing sitemap.xml');
if (!fs.existsSync(path.join(root,'robots.txt'))) errors.push('missing robots.txt');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Validated ${htmlFiles.length} HTML pages: all local links and assets resolve, and no Wix references remain.`);
