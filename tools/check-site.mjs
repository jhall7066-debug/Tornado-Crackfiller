// Site consistency check. Run from the repo root:  node tools/check-site.mjs
// No dependencies. Exits 1 if anything is wrong.
// (tools/ is blocked from the public site in _redirects.)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://tornadocrackfiller.com';
const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && !f.startsWith('google'));
const slug = f => (f === 'index.html' ? '/' : '/' + f.replace(/\.html$/, ''));
const ids = {}, html = {};
for (const f of pages) {
  const s = read(f);
  html[f] = s;
  const list = [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set();
  list.forEach(id => { if (seen.has(id)) err(f, `duplicate id "${id}"`); seen.add(id); });
  ids[slug(f)] = seen;
}

// ---- Titles, descriptions, canonicals, noindex ----
const titles = {}, descs = {};
const indexable = [];
for (const f of pages) {
  const s = html[f];
  const title = (s.match(/<title>([^<]*)<\/title>/) || [])[1];
  const desc = (s.match(/<meta name="description" content="([^"]*)"/) || [])[1];
  const canon = (s.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(s);
  if (!title) err(f, 'missing <title>');
  else { if (titles[title]) err(f, `title duplicates ${titles[title]}`); titles[title] = f; }
  if (f === '404.html') { if (!noindex) err(f, '404 page should be noindex'); continue; }
  if (noindex) continue;
  indexable.push(slug(f));
  if (!desc) err(f, 'missing meta description');
  else {
    if (descs[desc]) err(f, `description duplicates ${descs[desc]}`); descs[desc] = f;
    if (desc.length > 170) err(f, `description is ${desc.length} chars (keep under ~170)`);
  }
  if (canon !== SITE + slug(f)) err(f, `canonical ${canon} should be ${SITE + slug(f)}`);
  if ((s.match(/<h1[\s>]/g) || []).length !== 1) err(f, 'should have exactly one <h1>');
}

// ---- Sitemap = indexable canonical pages ----
const sm = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(SITE, '') || '/');
for (const u of indexable) if (!sm.includes(u)) err('sitemap.xml', `missing ${u}`);
for (const u of sm) if (!indexable.includes(u)) err('sitemap.xml', `lists ${u}, which is not an indexable page`);

// ---- Internal links, fragments and local files ----
for (const f of pages) {
  const s = html[f];
  for (const m of s.matchAll(/\s(href|src|poster|data-src|data-video|data-poster)="([^"]+)"/g)) {
    const v = m[2];
    if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(v)) continue;
    if (v.startsWith('#')) {
      if (v.length > 1 && !ids[slug(f)].has(v.slice(1))) err(f, `link to missing #${v.slice(1)}`);
      continue;
    }
    const [p, frag] = v.split('#');
    const abs = p.startsWith('/') ? p : '/' + p;
    if (/\.[a-z0-9]+$/i.test(abs) && !abs.endsWith('.html')) {
      if (!fs.existsSync(path.join(ROOT, abs))) err(f, `missing file ${v}`);
      continue;
    }
    if (abs.endsWith('.html')) { err(f, `link uses .html (${v}); use the clean URL`); continue; }
    if (!ids[abs]) { err(f, `link to missing page ${v}`); continue; }
    if (frag && !ids[abs].has(frag)) err(f, `link to missing ${abs}#${frag}`);
  }
}

// ---- Prices: script.js (Meta/analytics table) vs JSON-LD vs visible comparison table ----
const js = read('script.js');
const priceCents = {};
for (const m of js.matchAll(/'(\d{10,})':\s*([\d.]+)/g)) priceCents[m[1]] = Math.round(parseFloat(m[2]) * 100);
const HANDLE_VARIANTS = {
  'tornado-crackfiller-1-gallon.html': ['50698830414110'],
  'tornado-crackfiller-5-gallon.html': ['50698828546334'],
  'gator-nado-crackfiller.html': ['51911065829662'],
  'mix-master-concrete-repair.html': ['59712301531422', '59712301564190', '59712301596958']
};
for (const f of pages) {
  for (const m of html[f].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { err(f, 'JSON-LD does not parse: ' + e.message); continue; }
    const items = Array.isArray(data) ? data : [data];
    for (const it of items) {
      if (it['@type'] === 'BreadcrumbList') {
        const last = it.itemListElement[it.itemListElement.length - 1];
        if (last.item !== SITE + slug(f)) err(f, `breadcrumb ends at ${last.item}`);
      }
      if (it['@type'] !== 'Product' || !HANDLE_VARIANTS[f]) continue;
      if (it.url !== SITE + slug(f)) err(f, `Product url ${it.url}`);
      const offers = [].concat(it.offers);
      const want = HANDLE_VARIANTS[f].map(v => priceCents[v]).sort((a, b) => a - b);
      const got = offers.map(o => Math.round(parseFloat(o.price) * 100)).sort((a, b) => a - b);
      if (JSON.stringify(want) !== JSON.stringify(got)) err(f, `JSON-LD prices ${got} != script.js ${want}`);
      if (/aggregateRating|review/i.test(m[1])) err(f, 'review/rating markup needs approved reviews');
    }
  }
}
const jug = priceCents['50698830414110'], bucket = priceCents['50698828546334'];
const money = c => '$' + (c / 100).toFixed(2);
const expected = [
  { cents: jug, gallons: 1 },
  { cents: jug * 2, gallons: 3 },  // Buy 2, Get 1 Free: pay for 2 jugs
  { cents: bucket, gallons: 5 }
];
for (const f of ['tornado-crackfiller-1-gallon.html', 'tornado-crackfiller-5-gallon.html']) {
  const t = (html[f].match(/<table[^>]*data-size-table[\s\S]*?<\/table>/) || [])[0];
  if (!t) { err(f, 'size comparison table missing'); continue; }
  const rows = [...t.matchAll(/<tr[^>]*data-cents="(\d+)" data-gallons="(\d+)"[^>]*>([\s\S]*?)<\/tr>/g)];
  if (rows.length !== 3) { err(f, `size table has ${rows.length} rows`); continue; }
  rows.forEach((r, i) => {
    const e = expected[i], cells = [...r[3].matchAll(/<td>([^<]*)<\/td>/g)].map(c => c[1]);
    if (+r[1] !== e.cents || +r[2] !== e.gallons) err(f, `size row ${i + 1} data ${r[1]}/${r[2]} != ${e.cents}/${e.gallons}`);
    if (cells[1] !== money(e.cents)) err(f, `size row ${i + 1} shows ${cells[1]}, expected ${money(e.cents)}`);
    if (cells[2] !== money(Math.round(e.cents / e.gallons))) err(f, `size row ${i + 1} per-gallon ${cells[2]}, expected ${money(Math.round(e.cents / e.gallons))}`);
  });
  const diff = money(bucket - jug * 2);
  if (!html[f].includes(diff + ' more')) err(f, `size note should say ${diff} more`);
}

// ---- Contractor form keeps its Netlify wiring ----
const form = (html['index.html'].match(/<form[\s\S]*?<\/form>/) || [''])[0];
['name="contact"', 'data-netlify="true"', 'netlify-honeypot="bot-field"', 'name="form-name" value="contact"', 'name="bot-field"',
 'name="name"', 'name="email"', 'name="phone"', 'name="customer-type"', 'name="message"', 'name="zip"', 'name="quantity"']
  .forEach(k => { if (!form.includes(k)) err('index.html', `contact form is missing ${k}`); });
if (/<option[^>]*selected[^>]*>Homeowner/.test(form) || /<select name="customer-type"[^>]*>\s*<option>Homeowner/.test(form)) err('index.html', 'form defaults to Homeowner');

if (errors.length) { console.log(errors.join('\n')); console.log(`\n${errors.length} problem(s)`); process.exit(1); }
console.log(`OK: ${pages.length} pages, ${sm.length} sitemap URLs, prices and links consistent.`);
