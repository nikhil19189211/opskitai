/**
 * Post-build SEO & SSG generator for OpsKitAI (`npm run build`):
 *   1. Injects crawlable catalog links inside `dist/index.html` `<div id="root">`.
 *   2. Pre-renders individual `dist/item/<id>/index.html` pages with unique
 *      `<title>`, `<meta description>`, `<link rel="canonical">`, OpenGraph,
 *      JSON-LD (`TechArticle` / `SoftwareApplication`), and full semantic HTML.
 *   3. Writes `dist/404.html` (`noindex, nofollow`) so missing routes return 404.
 *   4. Generates `sitemap.xml` and `llms.txt` in both `public/` and `dist/`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOG_ITEMS, SITE_CONFIG } from '../src/data/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');
const siteOrigin = (process.env.PUBLIC_SITE_URL || 'https://opskitai.pages.dev').replace(/\/+$/g, '');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function replaceTagAttr(html, regex, replacement) {
  return regex.test(html) ? html.replace(regex, replacement) : html;
}

function injectNoscriptContent(templateHtml, innerHtml) {
  return replaceTagAttr(
    templateHtml,
    /<noscript>[\s\S]*?<\/noscript>/,
    `<noscript>${innerHtml}</noscript>`
  );
}

function renderItemPreHtml(item, canonicalUrl) {
  const overviewHtml = (item.overview || [])
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('\n      ');
  const highlightsHtml = (item.highlights || []).length
    ? `<h2>Highlights</h2><ul>${item.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>`
    : '';
  const stepsHtml = item.guide?.steps?.length
    ? `<h2>Setup Steps</h2><ol>${item.guide.steps
        .map((s) => `<li><strong>${escapeHtml(s.title)}</strong>${s.note ? ` — ${escapeHtml(s.note)}` : ''}</li>`)
        .join('')}</ol>`
    : '';

  return `
    <main style="max-width:780px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,sans-serif;color:#1C1917;">
      <p><a href="/">Back to OpsKitAI Catalog</a> · ${escapeHtml(item.category)}</p>
      <h1>${escapeHtml(item.title)}</h1>
      <p>${escapeHtml(item.summary)}</p>
      ${overviewHtml}
      ${highlightsHtml}
      ${stepsHtml}
      <p><a href="${escapeHtml(canonicalUrl)}">${escapeHtml(item.title)}</a></p>
    </main>
  `.trim();
}

function buildItemHtml(baseHtml, item) {
  const canonicalUrl = `${siteOrigin}/item/${encodeURIComponent(item.id)}`;
  const fullTitle = `${item.title} — OpsKitAI`;
  const desc = item.summary || SITE_CONFIG.heroSubcopy;
  const schemaType = ['Guide', 'Prompt', 'Resources', 'Setup Guides'].includes(item.category)
    ? 'TechArticle'
    : 'SoftwareApplication';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: item.title,
    ...(schemaType === 'TechArticle' ? { headline: item.title } : { applicationCategory: 'DeveloperApplication' }),
    description: desc,
    url: canonicalUrl,
    author: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: `${siteOrigin}/`,
    },
  };

  let html = baseHtml;
  html = replaceTagAttr(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(fullTitle)}</title>`);
  html = replaceTagAttr(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(desc)}" />`
  );
  html = replaceTagAttr(
    html,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = replaceTagAttr(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = replaceTagAttr(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(fullTitle)}" />`
  );
  html = replaceTagAttr(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(desc)}" />`
  );
  html = replaceTagAttr(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(fullTitle)}" />`
  );
  html = replaceTagAttr(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(desc)}" />`
  );
  html = replaceTagAttr(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
  );

  return injectNoscriptContent(html, renderItemPreHtml(item, canonicalUrl));
}

function buildHomeHtml(baseHtml) {
  const listItems = CATALOG_ITEMS.map(
    (item) =>
      `<li><a href="/item/${escapeHtml(encodeURIComponent(item.id))}">${escapeHtml(item.title)}</a> — ${escapeHtml(item.summary)}</li>`
  ).join('\n        ');

  const preHtml = `
    <main style="max-width:780px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,sans-serif;color:#1C1917;">
      <h1>${escapeHtml(SITE_CONFIG.brandName)} (${escapeHtml(SITE_CONFIG.handle)}) — ${escapeHtml(SITE_CONFIG.heroHeadline)}</h1>
      <p>${escapeHtml(SITE_CONFIG.heroSubcopy)}</p>
      <nav aria-label="Catalog items"><ul>
        ${listItems}
      </ul></nav>
    </main>
  `.trim();

  return injectNoscriptContent(baseHtml, preHtml);
}

function build404Html(baseHtml) {
  let html = replaceTagAttr(baseHtml, /<title>[\s\S]*?<\/title>/, '<title>Page Not Found — OpsKitAI</title>');
  html = replaceTagAttr(html, /\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/, '');
  html = replaceTagAttr(
    html,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
    '<meta name="robots" content="noindex, nofollow" />'
  );
  return injectNoscriptContent(
    html,
    '<main style="max-width:600px;margin:4rem auto;padding:1rem;font-family:system-ui,sans-serif;color:#1C1917;"><h1>404 — Page Not Found</h1><p><a href="/">Return to OpsKitAI Catalog</a></p></main>'
  );
}

function buildSitemapXml(todayIso) {
  const urls = [
    { loc: `${siteOrigin}/`, changefreq: 'weekly', priority: '1.0' },
    ...CATALOG_ITEMS.map((item) => ({
      loc: `${siteOrigin}/item/${encodeURIComponent(item.id)}`,
      changefreq: 'monthly',
      priority: '0.8',
    })),
  ];

  const entries = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${todayIso}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

function buildLlmsTxt() {
  const lines = [
    `# ${SITE_CONFIG.brandName} (${SITE_CONFIG.handle})`,
    ``,
    `> ${SITE_CONFIG.heroSubcopy}`,
    ``,
    `- Website: ${siteOrigin}/`,
    `- Instagram: ${SITE_CONFIG.instagramUrl}`,
    `- Contact: ${SITE_CONFIG.email}`,
    ``,
    `## Setup Guides & Catalog`,
    ...CATALOG_ITEMS.map(
      (item) => `- [${item.title}](${siteOrigin}/item/${encodeURIComponent(item.id)}): ${item.summary}`
    ),
    ``,
  ];
  return lines.join('\n');
}

const templatePath = path.join(distDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  throw new Error(`Missing built index.html at ${templatePath}`);
}

const baseHtml = fs.readFileSync(templatePath, 'utf8');
const todayIso = new Date().toISOString().slice(0, 10);

fs.writeFileSync(templatePath, buildHomeHtml(baseHtml), 'utf8');
fs.writeFileSync(path.join(distDir, '404.html'), build404Html(baseHtml), 'utf8');

// Admin route static entry (noindex, nofollow)
const adminDir = path.join(distDir, 'admin');
fs.mkdirSync(adminDir, { recursive: true });
let adminHtml = replaceTagAttr(baseHtml, /<title>[\s\S]*?<\/title>/, '<title>Admin — OpsKitAI</title>');
adminHtml = replaceTagAttr(adminHtml, /\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/, '');
adminHtml = replaceTagAttr(
  adminHtml,
  /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
  '<meta name="robots" content="noindex, nofollow" />'
);
fs.writeFileSync(path.join(adminDir, 'index.html'), adminHtml, 'utf8');

for (const item of CATALOG_ITEMS) {
  const itemDir = path.join(distDir, 'item', item.id);
  fs.mkdirSync(itemDir, { recursive: true });
  fs.writeFileSync(path.join(itemDir, 'index.html'), buildItemHtml(baseHtml, item), 'utf8');
}

const sitemapXml = buildSitemapXml(todayIso);
const llmsTxt = buildLlmsTxt();

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');
fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf8');

console.log(
  `SEO postbuild complete: pre-rendered ${CATALOG_ITEMS.length} item pages, 404.html, sitemap.xml, and llms.txt.`
);
