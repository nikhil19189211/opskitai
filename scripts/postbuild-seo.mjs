/**
 * Post-build SEO generator for OpsKitAI (`npm run build`):
 *   1. Injects crawlable catalog links inside `dist/index.html` `<noscript>`.
 *   2. Writes `dist/404.html` and `dist/admin/index.html` (`noindex, nofollow`).
 *   3. Generates `sitemap.xml` and `llms.txt` in both `public/` and `dist/`
 *      pointing directly to `/` and public PDF guides.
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

function getItemPublicUrl(item) {
  if (item.downloadUrl && item.downloadUrl.startsWith('/')) {
    return `${siteOrigin}${item.downloadUrl}`;
  }
  return `${siteOrigin}/#item-${encodeURIComponent(item.id)}`;
}

function buildHomeHtml(baseHtml) {
  const listItems = CATALOG_ITEMS.map((item) => {
    const href = item.downloadUrl?.startsWith('/')
      ? escapeHtml(item.downloadUrl)
      : `/#item-${escapeHtml(encodeURIComponent(item.id))}`;
    return `<li><a href="${href}">${escapeHtml(item.title)}</a> — ${escapeHtml(item.summary || item.category)}</li>`;
  }).join('\n        ');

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
    ...CATALOG_ITEMS.filter((item) => item.downloadUrl?.startsWith('/')).map((item) => ({
      loc: `${siteOrigin}${item.downloadUrl}`,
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
    `## PDF Guides & Catalog`,
    ...CATALOG_ITEMS.map(
      (item) => `- [${item.title}](${getItemPublicUrl(item)}) (${item.category}): ${item.summary || ''}`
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

// Clean up legacy /item/ folder if present from previous builds
const legacyItemDir = path.join(distDir, 'item');
if (fs.existsSync(legacyItemDir)) {
  fs.rmSync(legacyItemDir, { recursive: true, force: true });
}

const sitemapXml = buildSitemapXml(todayIso);
const llmsTxt = buildLlmsTxt();

fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');
fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsTxt, 'utf8');

console.log(
  `SEO postbuild complete: home, 404.html, admin/index.html, sitemap.xml (${CATALOG_ITEMS.length} catalog PDFs), and llms.txt.`
);
