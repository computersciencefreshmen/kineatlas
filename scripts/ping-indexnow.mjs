#!/usr/bin/env node
/**
 * Pushes all canonical URLs from https://anatoflow.com/sitemap.xml to IndexNow
 * (notifying Bing, ChatGPT Search / OAI upstream index, Yandex, Naver, Seznam).
 */

import { proxyFetch } from './lib/proxy-fetch.mjs';

const HOST = 'anatoflow.com';
const SITE_URL = `https://${HOST}`;
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'a4f8c2e19b7d4035a6e1f9c08d2b73e4';
const KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

async function main() {
  // 1. Verify live IndexNow key file
  const keyRes = await proxyFetch(KEY_LOCATION);
  if (keyRes.status !== 200) {
    throw new Error(`Key file ${KEY_LOCATION} returned HTTP ${keyRes.status}`);
  }
  const keyText = (await keyRes.text()).trim();
  if (keyText !== INDEXNOW_KEY) {
    throw new Error(`Key mismatch at ${KEY_LOCATION}: got "${keyText}"`);
  }

  // 2. Fetch live sitemap.xml and extract all <loc> URLs
  const sitemapRes = await proxyFetch(`${SITE_URL}/sitemap.xml`);
  if (sitemapRes.status !== 200) {
    throw new Error(`Sitemap ${SITE_URL}/sitemap.xml returned HTTP ${sitemapRes.status}`);
  }
  const sitemapXml = await sitemapRes.text();
  const urlList = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (urlList.length < 1) {
    throw new Error('No <loc> URLs found in live sitemap.xml');
  }

  // 3. POST batch notification to api.indexnow.org
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  const res = await proxyFetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await res.text();
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow API returned HTTP ${res.status}: ${body}`);
  }

  console.log(`IndexNow ping succeeded: HTTP ${res.status} (${urlList.length} URLs submitted for ${HOST}).`);
}

main().catch((err) => {
  console.error('IndexNow ping failed:', err);
  process.exit(1);
});
