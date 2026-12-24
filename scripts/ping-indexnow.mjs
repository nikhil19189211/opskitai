/**
 * Submits all OpsKitAI catalog URLs to IndexNow (Bing, Yandex, Naver).
 * Run manually after deploying: `npm run seo:indexnow`
 */

import { CATALOG_ITEMS } from '../src/data/catalog.js';

const siteOrigin = (process.env.PUBLIC_SITE_URL || 'https://opskitai.pages.dev').replace(/\/+$/g, '');
const host = new URL(siteOrigin).host;
const key = '7f3e9a2c4b8d41e09a6c5d1e8b2f4a7c';

const urlList = [
  `${siteOrigin}/`,
  ...CATALOG_ITEMS.filter((item) => item.downloadUrl?.startsWith('/')).map(
    (item) => `${siteOrigin}${item.downloadUrl}`
  ),
];

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `${siteOrigin}/${key}.txt`,
    urlList,
  }),
});

console.log(`IndexNow response: ${res.status} ${res.statusText} (${urlList.length} URLs submitted)`);
if (!res.ok) {
  console.error(await res.text());
  process.exitCode = 1;
}
