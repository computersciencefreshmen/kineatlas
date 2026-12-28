#!/usr/bin/env node
/**
 * Live production SEO & GEO audit for AnatoFlow (https://anatoflow.com).
 * Validates robots.txt, sitemap.xml (46+ URLs), llms.txt, llms-full.txt,
 * OG images, IndexNow key file, every sitemap URL's title/canonical/JSON-LD/prerendered DOM,
 * zero external Google Fonts links, and strict 404 handling for missing routes.
 */

import { getDetectedProxyUrl, proxyFetch } from './lib/proxy-fetch.mjs';

const SITE_URL = (process.env.SITE_URL || 'https://anatoflow.com').replace(/\/+$/, '');
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || 'a4f8c2e19b7d4035a6e1f9c08d2b73e4';

const REQUIRED_BOTS = [
  'Googlebot',
  'Bingbot',
  'Baiduspider',
  'GPTBot',
  'OAI-SearchBot',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Google-Extended',
  'Bytespider',
];

let passed = 0;
let failed = 0;

function check(condition, label, detail = '') {
  if (condition) {
    passed += 1;
    return true;
  }
  failed += 1;
  console.error(`  [FAIL] ${label}${detail ? `: ${detail}` : ''}`);
  return false;
}

async function fetchUrl(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    return await proxyFetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

function extractRootInnerHtml(html) {
  const startMatch = /<div\b[^>]*\bid=["']root["'][^>]*>/i.exec(html);
  if (!startMatch) return '';
  const startIdx = startMatch.index + startMatch[0].length;
  const scriptIdx = html.indexOf('<script', startIdx);
  const endBodyIdx = html.indexOf('</body>', startIdx);
  const sliceEnd =
    scriptIdx !== -1 && (endBodyIdx === -1 || scriptIdx < endBodyIdx) ? scriptIdx : endBodyIdx;
  const snippet = sliceEnd !== -1 ? html.slice(startIdx, sliceEnd) : html.slice(startIdx);
  return snippet.replace(/<\/div>\s*$/i, '').trim();
}

async function auditPage(url) {
  const res = await fetchUrl(url);
  if (!check(res.status === 200, `${url} returns HTTP 200`, `got ${res.status}`)) {
    return;
  }
  const html = await res.text();

  const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
  check(Boolean(titleMatch && titleMatch[1].trim().length > 5), `${url} has non-empty <title>`);
  check(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i.test(html), `${url} has canonical link`);
  check(
    !/googleapis\.com|gstatic\.com/i.test(html),
    `${url} has zero googleapis.com / gstatic.com references`
  );

  const rootContent = extractRootInnerHtml(html);
  check(rootContent.length > 200, `${url} has non-empty prerendered #root content`, `len=${rootContent.length}`);

  const ldMatches = [...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  if (check(ldMatches.length >= 1, `${url} has >= 1 JSON-LD block`, `found ${ldMatches.length}`)) {
    ldMatches.forEach((m, idx) => {
      try {
        JSON.parse(m[1].trim());
        check(true, `${url} JSON-LD[${idx}] parses cleanly`);
      } catch (err) {
        check(false, `${url} JSON-LD[${idx}] valid JSON`, err.message);
      }
    });
  }
}

async function main() {
  const detectedProxy = getDetectedProxyUrl(SITE_URL);
  console.log(
    `Auditing live SEO & GEO endpoints on ${SITE_URL}${detectedProxy ? ` (via proxy ${detectedProxy})` : ''} ...`,
  );

  // 1. robots.txt
  const robotsRes = await fetchUrl(`${SITE_URL}/robots.txt`);
  check(robotsRes.status === 200, '/robots.txt returns HTTP 200', `got ${robotsRes.status}`);
  const robotsText = await robotsRes.text();
  check(
    robotsText.includes(`Sitemap: ${SITE_URL}/sitemap.xml`),
    '/robots.txt declares Sitemap URL'
  );
  for (const bot of REQUIRED_BOTS) {
    check(robotsText.includes(bot), `/robots.txt mentions ${bot}`);
  }

  // 2. sitemap.xml
  const sitemapRes = await fetchUrl(`${SITE_URL}/sitemap.xml`);
  check(sitemapRes.status === 200, '/sitemap.xml returns HTTP 200', `got ${sitemapRes.status}`);
  const sitemapXml = await sitemapRes.text();
  const rawLocs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  check(rawLocs.length >= 46, '/sitemap.xml contains >= 46 <loc> URLs', `found ${rawLocs.length}`);

  // Support testing against a preview origin while still checking every sitemap path
  const targetUrls = rawLocs.map((loc) => {
    try {
      const parsed = new URL(loc);
      return `${SITE_URL}${parsed.pathname}${parsed.search}`;
    } catch {
      return loc;
    }
  });

  // 3. llms.txt & llms-full.txt
  const llmsRes = await fetchUrl(`${SITE_URL}/llms.txt`);
  check(llmsRes.status === 200, '/llms.txt returns HTTP 200', `got ${llmsRes.status}`);
  const llmsText = await llmsRes.text();
  check(llmsText.length > 1000, '/llms.txt > 1000 bytes', `len=${llmsText.length}`);

  const llmsFullRes = await fetchUrl(`${SITE_URL}/llms-full.txt`);
  check(llmsFullRes.status === 200, '/llms-full.txt returns HTTP 200', `got ${llmsFullRes.status}`);
  const llmsFullText = await llmsFullRes.text();
  check(llmsFullText.length > 20000, '/llms-full.txt > 20000 bytes', `len=${llmsFullText.length}`);

  // 4. OG images
  for (const ogPath of ['/og-default.png', '/og-zh.png']) {
    const ogRes = await fetchUrl(`${SITE_URL}${ogPath}`);
    check(ogRes.status === 200, `${ogPath} returns HTTP 200`, `got ${ogRes.status}`);
    const ct = ogRes.headers.get('content-type') || '';
    check(ct.includes('image/png'), `${ogPath} content-type includes image/png`, ct);
  }

  // 5. IndexNow key file
  const keyRes = await fetchUrl(`${SITE_URL}/${INDEXNOW_KEY}.txt`);
  check(keyRes.status === 200, `/${INDEXNOW_KEY}.txt returns HTTP 200`, `got ${keyRes.status}`);
  const keyBody = (await keyRes.text()).trim();
  check(keyBody === INDEXNOW_KEY, `/${INDEXNOW_KEY}.txt matches expected IndexNow key`);

  // 6. All sitemap URLs in batches of 4
  const BATCH_SIZE = 4;
  for (let i = 0; i < targetUrls.length; i += BATCH_SIZE) {
    const batch = targetUrls.slice(i, i + BATCH_SIZE);
    await Promise.all(batch.map((url) => auditPage(url)));
  }

  // 7. Missing route returns HTTP 404
  const notFoundRes = await fetchUrl(`${SITE_URL}/anatomy/nonexistent-test`);
  check(notFoundRes.status === 404, '/anatomy/nonexistent-test returns HTTP 404', `got ${notFoundRes.status}`);

  console.log(`\nLive SEO/GEO audit summary: ${passed} passed, ${failed} failed (${targetUrls.length} URLs checked).`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal live audit error:', err);
  process.exit(1);
});
