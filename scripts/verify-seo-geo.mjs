#!/usr/bin/env node
/**
 * Black-box acceptance & regression verification script for AnatoFlow SEO/GEO deliverables.
 * Independently verifies R1 (technical SEO/GEO), R2 (32 bilingual prerendered pages,
 * homepages, SW, Vercel routing, SPA routing utils), and R3 (marketing/seo-geo assets)
 * against the source-of-truth TypeScript data files.
 *
 * Usage:
 *   node scripts/verify-seo-geo.mjs
 *   node scripts/verify-seo-geo.mjs --with-preview
 *   node scripts/verify-seo-geo.mjs --preview
 */

import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');
const MARKETING_DIR = path.join(ROOT, 'marketing', 'seo-geo');

const WITH_PREVIEW =
  process.argv.includes('--with-preview') || process.argv.includes('--preview');
const SKIP_MARKETING =
  process.argv.includes('--skip-marketing') || process.argv.includes('--ci');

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

const GEO_PLATFORMS = ['DeepSeek', '豆包', 'Kimi', '腾讯元宝', 'ChatGPT', 'Perplexity'];

let passedCount = 0;
const failures = [];

function pass(label) {
  passedCount += 1;
}

function fail(label, detail = '') {
  const msg = detail ? `${label}: ${detail}` : label;
  failures.push(msg);
  console.error(`  [FAIL] ${msg}`);
}

function assert(condition, label, detail = '') {
  if (condition) {
    pass(label);
    return true;
  }
  fail(label, detail);
  return false;
}

function section(title) {
  console.log(`\n=== ${title} ===`);
}

/**
 * Bundle a TypeScript module from src/ in memory via esbuild and import it as ESM.
 */
async function importTsModule(relPath) {
  const absPath = path.join(ROOT, relPath);
  if (!existsSync(absPath)) {
    throw new Error(`Missing TypeScript source file: ${relPath}`);
  }
  const result = await esbuild.build({
    entryPoints: [absPath],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'node20',
    logLevel: 'silent',
  });
  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

function decodeHtmlEntities(str) {
  const named = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    middot: '·',
    ndash: '–',
    mdash: '—',
    deg: '°',
    rsquo: '’',
    lsquo: '‘',
    ldquo: '“',
    rdquo: '”',
    rarr: '→',
    harr: '↔',
    times: '×',
  };
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-zA-Z]+);/g, (full, name) => (name in named ? named[name] : full));
}

function normalizeText(str) {
  return decodeHtmlEntities(String(str ?? ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function stripHtmlTags(html) {
  return normalizeText(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

function parseTagAttributes(tagStr) {
  const attrs = {};
  const re = /([a-zA-Z_:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let m;
  while ((m = re.exec(tagStr)) !== null) {
    const key = m[1].toLowerCase();
    const val = decodeHtmlEntities(m[2] ?? m[3] ?? m[4] ?? '');
    attrs[key] = val;
  }
  return attrs;
}

function extractMetaTags(html) {
  const metas = [];
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    metas.push(parseTagAttributes(m[0]));
  }
  return metas;
}

function extractLinkTags(html) {
  const links = [];
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    links.push(parseTagAttributes(m[0]));
  }
  return links;
}

function extractAnchorHrefs(html) {
  const hrefs = [];
  const re = /<a\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = parseTagAttributes(m[0]);
    if (attrs.href) hrefs.push(attrs.href);
  }
  return hrefs;
}

/**
 * Extracts the inner HTML of `<div id="root">...</div>` while tracking nested `<div>` depth.
 */
function extractRootInnerHtml(html) {
  const openMatch = /<div\b[^>]*\bid\s*=\s*(?:"root"|'root'|root\b)[^>]*>/i.exec(html);
  if (!openMatch) return null;
  const startIdx = openMatch.index + openMatch[0].length;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = startIdx;
  let depth = 1;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    if (m[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return html.slice(startIdx, m.index);
      }
    } else if (!m[0].endsWith('/>')) {
      depth += 1;
    }
  }
  return null;
}

function extractJsonLdObjects(html) {
  const blocks = [];
  const re = /<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    blocks.push(m[1].trim());
  }
  return blocks;
}

function flattenJsonLdNodes(parsed) {
  const nodes = [];
  const visit = (item) => {
    if (!item || typeof item !== 'object') return;
    if (Array.isArray(item)) {
      item.forEach(visit);
      return;
    }
    nodes.push(item);
    if (Array.isArray(item['@graph'])) {
      item['@graph'].forEach(visit);
    }
  };
  visit(parsed);
  return nodes;
}

function hasSchemaType(node, expectedType) {
  const t = node?.['@type'];
  if (typeof t === 'string') return t === expectedType;
  if (Array.isArray(t)) return t.includes(expectedType);
  return false;
}

function collectFilesRecursively(dir) {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursively(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath);
  const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const validMagic = buf.length >= 24 && buf.subarray(0, 8).equals(PNG_MAGIC);
  if (!validMagic) {
    return { validMagic: false, ihdr: '', width: 0, height: 0 };
  }
  const ihdr = buf.subarray(12, 16).toString('ascii');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { validMagic, ihdr, width, height };
}

function parseRobotsBlocks(content) {
  const lines = content.split(/\r?\n/);
  const blocks = [];
  let currentAgents = [];
  let currentDirectives = [];
  let sawDirective = false;

  const flush = () => {
    if (currentAgents.length > 0) {
      blocks.push({ agents: currentAgents, directives: currentDirectives });
    }
    currentAgents = [];
    currentDirectives = [];
    sawDirective = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) {
      if (sawDirective) flush();
      continue;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();

    if (key === 'user-agent') {
      if (sawDirective) flush();
      currentAgents.push(val);
    } else if (key !== 'sitemap') {
      sawDirective = true;
      currentDirectives.push({ key, val });
    }
  }
  flush();
  return blocks;
}

function checkRobotsTxt(filePath, labelPrefix) {
  if (!assert(existsSync(filePath), `${labelPrefix} robots.txt exists`)) return;
  const content = readFileSync(filePath, 'utf8');
  assert(
    /^Sitemap:\s*https:\/\/anatoflow\.com\/sitemap\.xml$/im.test(content),
    `${labelPrefix} robots.txt declares Sitemap: https://anatoflow.com/sitemap.xml`
  );

  const blocks = parseRobotsBlocks(content);
  const requiredAgents = ['*', ...REQUIRED_BOTS];
  for (const bot of requiredAgents) {
    const matchingBlocks = blocks.filter((b) =>
      b.agents.some((a) => a.toLowerCase() === bot.toLowerCase())
    );
    const hasAllowRoot = matchingBlocks.some((b) =>
      b.directives.some((d) => d.key === 'allow' && d.val === '/')
    );
    const hasDisallowApi = matchingBlocks.some((b) =>
      b.directives.some((d) => d.key === 'disallow' && d.val === '/api/')
    );
    assert(
      matchingBlocks.length > 0 && hasAllowRoot && hasDisallowApi,
      `${labelPrefix} robots.txt allows "/" and disallows "/api/" for ${bot}`
    );
  }
}

function checkOgImage(filePath, labelPrefix) {
  if (!assert(existsSync(filePath), `${labelPrefix} exists`)) return;
  const { validMagic, ihdr, width, height } = readPngDimensions(filePath);
  assert(validMagic, `${labelPrefix} has valid PNG magic header`);
  assert(
    ihdr === 'IHDR' && width === 1200 && height === 630,
    `${labelPrefix} dimensions are 1200x630`,
    `got ${ihdr} ${width}x${height}`
  );
}

function checkLlmsFiles(baseDir, labelPrefix, tissues) {
  const llmsPath = path.join(baseDir, 'llms.txt');
  const llmsFullPath = path.join(baseDir, 'llms-full.txt');

  if (assert(existsSync(llmsPath), `${labelPrefix} llms.txt exists`)) {
    const text = readFileSync(llmsPath, 'utf8');
    assert(text.length > 500, `${labelPrefix} llms.txt is non-empty (${text.length} chars)`);
    assert(
      text.includes('https://anatoflow.com/') && text.includes('https://anatoflow.com/zh'),
      `${labelPrefix} llms.txt references EN and ZH homepages`
    );
    for (const t of tissues) {
      assert(
        text.includes(`/anatomy/${t.id}`) && text.includes(`/zh/anatomy/${t.id}`),
        `${labelPrefix} llms.txt covers ${t.id} EN & ZH URLs`
      );
    }
  }

  if (assert(existsSync(llmsFullPath), `${labelPrefix} llms-full.txt exists`)) {
    const text = readFileSync(llmsFullPath, 'utf8');
    assert(
      text.length > 5000,
      `${labelPrefix} llms-full.txt has comprehensive content (${text.length} chars)`
    );
    for (const t of tissues) {
      assert(
        text.includes(`/anatomy/${t.id}`) &&
          text.includes(`/zh/anatomy/${t.id}`) &&
          text.includes(t.name.en) &&
          text.includes(t.name.zh),
        `${labelPrefix} llms-full.txt covers ${t.id} URLs and bilingual names`
      );
      const testEn = t.fieldCard.screeningTest.name.en;
      const testZh = t.fieldCard.screeningTest.name.zh;
      assert(
        text.includes(testEn) && text.includes(testZh),
        `${labelPrefix} llms-full.txt includes screening test for ${t.id}`
      );
    }
  }
}

function checkSitemapXml(filePath, labelPrefix, tissues, examGuides = []) {
  if (!assert(existsSync(filePath), `${labelPrefix} exists`)) return;
  const xml = readFileSync(filePath, 'utf8');

  assert(
    xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"') &&
      xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"') &&
      xml.includes('</urlset>'),
    `${labelPrefix} has valid urlset namespaces and closing tag`
  );

  // Check there are no unescaped ampersands
  const unescapedAmp = xml.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, '').includes('&');
  assert(!unescapedAmp, `${labelPrefix} has no unescaped XML ampersands`);

  const expectedCount = 2 + tissues.length * 2 + examGuides.length;
  const urlBlocks = [...xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  const openUrls = (xml.match(/<url\b/g) || []).length;
  const closeUrls = (xml.match(/<\/url>/g) || []).length;
  assert(
    openUrls === closeUrls && urlBlocks.length === expectedCount,
    `${labelPrefix} contains exact ${expectedCount} <url> entries`,
    `found open=${openUrls}, close=${closeUrls}, blocks=${urlBlocks.length}`
  );

  const expectedPairs = [
    {
      en: 'https://anatoflow.com/',
      zh: 'https://anatoflow.com/zh',
      xDefault: 'https://anatoflow.com/',
    },
    ...tissues.map((t) => ({
      en: `https://anatoflow.com/anatomy/${t.id}`,
      zh: `https://anatoflow.com/zh/anatomy/${t.id}`,
      xDefault: `https://anatoflow.com/anatomy/${t.id}`,
    })),
  ];

  const seenLocs = new Set();
  const blockByLoc = new Map();
  for (const block of urlBlocks) {
    const locMatch = /<loc>([^<]+)<\/loc>/.exec(block);
    if (locMatch) {
      const loc = locMatch[1].trim();
      seenLocs.add(loc);
      blockByLoc.set(loc, block);
    }
  }

  for (const pair of expectedPairs) {
    for (const loc of [pair.en, pair.zh]) {
      if (!assert(seenLocs.has(loc), `${labelPrefix} includes ${loc}`)) continue;
      const block = blockByLoc.get(loc);
      const links = [...block.matchAll(/<xhtml:link\b[^>]*>/g)].map((m) =>
        parseTagAttributes(m[0])
      );
      const enAlt = links.find((l) => l.rel === 'alternate' && l.hreflang === 'en');
      const zhAlt = links.find((l) => l.rel === 'alternate' && l.hreflang === 'zh-CN');
      const defAlt = links.find((l) => l.rel === 'alternate' && l.hreflang === 'x-default');
      assert(
        enAlt?.href === pair.en &&
          zhAlt?.href === pair.zh &&
          defAlt?.href === pair.xDefault,
        `${labelPrefix} hreflang alternates valid on ${loc}`
      );
    }
  }

  for (const guide of examGuides) {
    const guideLoc = `https://anatoflow.com/zh/guides/${guide.slug}`;
    assert(seenLocs.has(guideLoc), `${labelPrefix} includes ${guideLoc}`);
  }
}

function checkPageSeoAndContent({
  html,
  pageLabel,
  expectedHtmlLang,
  expectedCanonical,
  expectedEnAlt,
  expectedZhAlt,
  expectedXDefault,
  expectedOgType,
  expectedOgImageSuffix,
  seenTitles,
  seenDescriptions,
  tissues,
  examGuides = [],
  tissueSpec = null,
  lang = 'en',
}) {
  assert(
    !/googleapis\.com|gstatic\.com/i.test(html),
    `${pageLabel} has zero googleapis.com / gstatic.com references`
  );

  const htmlTagMatch = /<html\b[^>]*>/i.exec(html);
  const htmlAttrs = htmlTagMatch ? parseTagAttributes(htmlTagMatch[0]) : {};
  assert(
    htmlAttrs.lang === expectedHtmlLang,
    `${pageLabel} has <html lang="${expectedHtmlLang}">`,
    `got "${htmlAttrs.lang}"`
  );

  const titleMatches = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
  assert(titleMatches.length === 1, `${pageLabel} has exactly 1 <title> tag`);
  const titleText = normalizeText(titleMatches[0]?.[1] ?? '');
  assert(
    titleText.length > 10 && !seenTitles.has(titleText),
    `${pageLabel} has unique non-empty <title>`,
    `title="${titleText}"`
  );
  seenTitles.add(titleText);

  const metas = extractMetaTags(html);
  const links = extractLinkTags(html);

  const descMeta = metas.find((m) => m.name === 'description');
  const descText = normalizeText(descMeta?.content ?? '');
  assert(
    descText.length > 25 && !seenDescriptions.has(descText),
    `${pageLabel} has unique non-empty meta description`,
    `desc="${descText.slice(0, 60)}"`
  );
  seenDescriptions.add(descText);

  const canonicalLink = links.find((l) => l.rel === 'canonical');
  assert(
    canonicalLink?.href === expectedCanonical,
    `${pageLabel} canonical equals ${expectedCanonical}`,
    `got "${canonicalLink?.href}"`
  );

  const altEn = links.find((l) => l.rel === 'alternate' && l.hreflang === 'en');
  const altZh = links.find((l) => l.rel === 'alternate' && l.hreflang === 'zh-CN');
  const altDef = links.find((l) => l.rel === 'alternate' && l.hreflang === 'x-default');
  assert(
    altEn?.href === expectedEnAlt &&
      altZh?.href === expectedZhAlt &&
      altDef?.href === expectedXDefault,
    `${pageLabel} hreflang links (en, zh-CN, x-default) match canonical URLs`
  );

  const getMetaProp = (prop) => metas.find((m) => m.property === prop)?.content ?? '';
  const getMetaTwitter = (name) =>
    metas.find((m) => m.name === name || m.property === name)?.content ?? '';

  assert(
    getMetaProp('og:type') === expectedOgType &&
      Boolean(getMetaProp('og:site_name')) &&
      Boolean(getMetaProp('og:locale')) &&
      Boolean(getMetaProp('og:title')) &&
      Boolean(getMetaProp('og:description')) &&
      getMetaProp('og:url') === expectedCanonical &&
      getMetaProp('og:image').endsWith(expectedOgImageSuffix) &&
      getMetaProp('og:image:width') === '1200' &&
      getMetaProp('og:image:height') === '630',
    `${pageLabel} has complete Open Graph tags`
  );

  assert(
    getMetaTwitter('twitter:card') === 'summary_large_image' &&
      Boolean(getMetaTwitter('twitter:title')) &&
      Boolean(getMetaTwitter('twitter:description')) &&
      getMetaTwitter('twitter:image').endsWith(expectedOgImageSuffix),
    `${pageLabel} has complete Twitter Card tags`
  );

  // JSON-LD checks
  const jsonLdBlocks = extractJsonLdObjects(html);
  assert(jsonLdBlocks.length > 0, `${pageLabel} contains JSON-LD script block(s)`);
  const allNodes = [];
  for (let i = 0; i < jsonLdBlocks.length; i += 1) {
    try {
      const parsed = JSON.parse(jsonLdBlocks[i]);
      allNodes.push(...flattenJsonLdNodes(parsed));
    } catch (err) {
      fail(`${pageLabel} JSON-LD block #${i + 1} valid JSON`, err.message);
    }
  }

  const hasSoftApp = allNodes.some((n) => hasSchemaType(n, 'SoftwareApplication'));
  const hasMedPage = allNodes.some((n) => hasSchemaType(n, 'MedicalWebPage'));
  const faqNode = allNodes.find((n) => hasSchemaType(n, 'FAQPage'));
  assert(hasSoftApp, `${pageLabel} JSON-LD includes SoftwareApplication`);
  assert(hasMedPage, `${pageLabel} JSON-LD includes MedicalWebPage`);
  assert(
    Boolean(faqNode) && Array.isArray(faqNode.mainEntity) && faqNode.mainEntity.length > 0,
    `${pageLabel} JSON-LD includes FAQPage with non-empty mainEntity`
  );

  // Root DOM checks
  const rootInner = extractRootInnerHtml(html);
  if (!assert(rootInner !== null, `${pageLabel} contains <div id="root">...</div>`)) return;
  const rootText = stripHtmlTags(rootInner);

  if (tissueSpec) {
    assert(
      rootText.length > 1500,
      `${pageLabel} #root visible text > 1500 chars (${rootText.length})`
    );
    assert(
      rootText.includes(normalizeText(tissueSpec.name[lang])),
      `${pageLabel} #root contains localized tissue name`
    );
    assert(
      rootText.includes(normalizeText(tissueSpec.latinName)),
      `${pageLabel} #root contains Latin name`
    );
    const hasOrigin = tissueSpec.origin.some((o) => rootText.includes(normalizeText(o[lang])));
    const hasInsertion = tissueSpec.insertion.some((ins) =>
      rootText.includes(normalizeText(ins[lang]))
    );
    assert(hasOrigin && hasInsertion, `${pageLabel} #root contains Origin & Insertion text`);
    assert(
      rootText.includes(normalizeText(tissueSpec.fieldCard.screeningTest.name[lang])),
      `${pageLabel} #root contains Field Card screening test name`
    );

    const rootHrefs = extractAnchorHrefs(rootInner);
    const otherTissues = tissues.filter((t) => t.id !== tissueSpec.id);
    const expectedPrefix = lang === 'zh' ? '/zh/anatomy/' : '/anatomy/';
    const missingCrossLinks = otherTissues.filter(
      (other) =>
        !rootHrefs.some(
          (href) =>
            href === `${expectedPrefix}${other.id}` ||
            href === `${expectedPrefix}${other.id}/` ||
            href === `https://anatoflow.com${expectedPrefix}${other.id}`
        )
    );
    assert(
      missingCrossLinks.length === 0,
      `${pageLabel} #root links to all 15 other tissues`,
      missingCrossLinks.map((t) => t.id).join(', ')
    );
  } else {
    assert(
      rootText.length > 500,
      `${pageLabel} #root is non-empty (${rootText.length} chars)`
    );
    const rootHrefs = extractAnchorHrefs(rootInner);
    const expectedPrefix = lang === 'zh' ? '/zh/anatomy/' : '/anatomy/';
    const missingLinks = tissues.filter(
      (t) =>
        !rootHrefs.some(
          (href) =>
            href === `${expectedPrefix}${t.id}` ||
            href === `${expectedPrefix}${t.id}/` ||
            href === `https://anatoflow.com${expectedPrefix}${t.id}`
        )
    );
    assert(
      missingLinks.length === 0,
      `${pageLabel} #root contains crawlable links for all 16 tissues`,
      missingLinks.map((t) => t.id).join(', ')
    );

    if (examGuides.length > 0) {
      const missingGuideLinks = examGuides.filter(
        (g) =>
          !rootHrefs.some(
            (href) =>
              href === `/zh/guides/${g.slug}` ||
              href === `/zh/guides/${g.slug}/` ||
              href === `https://anatoflow.com/zh/guides/${g.slug}`
          )
      );
      assert(
        missingGuideLinks.length === 0,
        `${pageLabel} #root contains crawlable links for all ${examGuides.length} exam guides`,
        missingGuideLinks.map((g) => g.slug).join(', ')
      );
    }
  }

  // Visible FAQ parity check
  if (faqNode && Array.isArray(faqNode.mainEntity)) {
    let allFaqMatched = true;
    for (const qItem of faqNode.mainEntity) {
      const qText = normalizeText(qItem?.name ?? '');
      const aText = normalizeText(qItem?.acceptedAnswer?.text ?? '');
      if (!qText || !aText || !rootText.includes(qText) || !rootText.includes(aText)) {
        allFaqMatched = false;
        fail(
          `${pageLabel} visible FAQ matches JSON-LD`,
          `missing in #root: "${qText.slice(0, 50)}"`
        );
      }
    }
    if (allFaqMatched && faqNode.mainEntity.length > 0) {
      pass(`${pageLabel} visible FAQ matches all ${faqNode.mainEntity.length} JSON-LD Q&As`);
    }
  }
}

async function verifyServiceWorkerBehavior(swCode) {
  const listeners = {};
  const cachePutCalls = [];
  const cacheStore = new Map([
    ['/index.html', { ok: true, body: 'cached-index' }],
    ['/', { ok: true, body: 'cached-root' }],
  ]);

  const mockCache = {
    async addAll() {},
    async match(req) {
      const key = typeof req === 'string' ? req : req.url;
      return cacheStore.get(key) ?? null;
    },
    async put(req, res) {
      const key = typeof req === 'string' ? req : req.url;
      cachePutCalls.push(key);
      cacheStore.set(key, res);
    },
  };

  const sandbox = {
    URL,
    Response: {
      error: () => ({ ok: false, status: 500 }),
    },
    self: {
      location: { origin: 'https://anatoflow.com' },
      skipWaiting: () => {},
      clients: { claim: () => Promise.resolve() },
      addEventListener: (type, fn) => {
        listeners[type] = fn;
      },
    },
    caches: {
      open: async () => mockCache,
      keys: async () => [],
      delete: async () => true,
    },
    fetch: async (req) => ({
      ok: true,
      type: 'basic',
      url: req.url,
      clone() {
        return { ...this };
      },
    }),
  };

  vm.runInNewContext(swCode, sandbox);
  assert(typeof listeners.fetch === 'function', 'public/sw.js registers a fetch listener');
  if (typeof listeners.fetch !== 'function') return;

  const dispatchFetch = async (url, mode, accept = 'text/html') => {
    let respondedWith = null;
    const waitPromises = [];
    const event = {
      request: {
        method: 'GET',
        mode,
        url,
        headers: {
          get: (h) => (h.toLowerCase() === 'accept' ? accept : null),
        },
      },
      respondWith(p) {
        respondedWith = p;
      },
      waitUntil(p) {
        waitPromises.push(p);
      },
    };
    listeners.fetch(event);
    if (respondedWith) await respondedWith;
    await Promise.all(waitPromises);
    return respondedWith !== null;
  };

  // 1. Navigating to /anatomy/rotator-cuff must NOT overwrite '/index.html' cache
  cachePutCalls.length = 0;
  await dispatchFetch('https://anatoflow.com/anatomy/rotator-cuff', 'navigate', 'text/html');
  assert(
    !cachePutCalls.includes('/index.html'),
    'public/sw.js does NOT overwrite /index.html cache when navigating to /anatomy/rotator-cuff',
    `cache.put calls: ${JSON.stringify(cachePutCalls)}`
  );

  // 2. Navigating to /zh/anatomy/quadriceps-femoris must NOT overwrite '/index.html' cache
  cachePutCalls.length = 0;
  await dispatchFetch('https://anatoflow.com/zh/anatomy/quadriceps-femoris', 'navigate', 'text/html');
  assert(
    !cachePutCalls.includes('/index.html'),
    'public/sw.js does NOT overwrite /index.html cache when navigating to /zh/anatomy/quadriceps-femoris',
    `cache.put calls: ${JSON.stringify(cachePutCalls)}`
  );

  // 3. Navigating to /zh must NOT overwrite '/index.html' cache
  cachePutCalls.length = 0;
  await dispatchFetch('https://anatoflow.com/zh', 'navigate', 'text/html');
  assert(
    !cachePutCalls.includes('/index.html'),
    'public/sw.js does NOT overwrite /index.html cache when navigating to /zh',
    `cache.put calls: ${JSON.stringify(cachePutCalls)}`
  );

  // 4. Crawler/SEO endpoints must be skipped by SW (not intercepted)
  for (const seoPath of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/llms-full.txt']) {
    const handledNav = await dispatchFetch(`https://anatoflow.com${seoPath}`, 'navigate', 'text/html');
    const handledCors = await dispatchFetch(`https://anatoflow.com${seoPath}`, 'cors', 'text/plain');
    assert(
      !handledNav && !handledCors,
      `public/sw.js skips ${seoPath} without intercepting`
    );
  }
}

function computeVitePrecacheBuildHash(distDir) {
  const assetsDir = path.join(distDir, 'assets');
  const assetFiles = collectFilesRecursively(assetsDir)
    .map((absPath) => ({
      absPath,
      urlPath: '/' + path.relative(distDir, absPath).split(path.sep).join('/'),
    }))
    .filter(({ urlPath }) => {
      const lower = urlPath.toLowerCase();
      if (lower.endsWith('.js') || lower.endsWith('.css')) return true;
      if (lower.endsWith('.woff2') && lower.includes('-latin-')) return true;
      return false;
    })
    .sort((a, b) => a.urlPath.localeCompare(b.urlPath));

  const hash = createHash('sha256');
  const shellFiles = [
    'index.html',
    'manifest.webmanifest',
    'icon.svg',
    'apple-touch-icon.png',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
  ];
  for (const rel of shellFiles) {
    const abs = path.join(distDir, rel);
    if (existsSync(abs)) {
      hash.update(rel);
      hash.update(readFileSync(abs));
    }
  }
  for (const item of assetFiles) {
    hash.update(item.urlPath);
    hash.update(readFileSync(item.absPath));
  }
  return {
    buildHash: hash.digest('hex').slice(0, 12),
    indexSha256: createHash('sha256').update(readFileSync(path.join(distDir, 'index.html'))).digest('hex'),
    assetFiles,
  };
}

function checkVercelJson() {
  const vercelPath = path.join(ROOT, 'vercel.json');
  if (!assert(existsSync(vercelPath), 'vercel.json exists')) return;
  let cfg;
  try {
    cfg = JSON.parse(readFileSync(vercelPath, 'utf8'));
    pass('vercel.json is valid JSON');
  } catch (err) {
    fail('vercel.json valid JSON', err.message);
    return;
  }

  assert(cfg.cleanUrls === true, 'vercel.json cleanUrls is true');
  assert(cfg.trailingSlash === false, 'vercel.json trailingSlash is false');
  const rewrites = Array.isArray(cfg.rewrites) ? cfg.rewrites : [];

  assert(
    rewrites.some((r) => r.source === '/api/(.*)' && r.destination === '/api/$1'),
    'vercel.json preserves /api/(.*) rewrite'
  );
  assert(
    rewrites.some(
      (r) => r.source === '/anatomy/:id' && r.destination === '/anatomy/:id/index.html'
    ),
    'vercel.json routes /anatomy/:id -> /anatomy/:id/index.html'
  );
  assert(
    rewrites.some(
      (r) => r.source === '/zh/anatomy/:id' && r.destination === '/zh/anatomy/:id/index.html'
    ),
    'vercel.json routes /zh/anatomy/:id -> /zh/anatomy/:id/index.html'
  );
  assert(
    rewrites.some((r) => r.source === '/zh' && r.destination === '/zh/index.html'),
    'vercel.json routes /zh -> /zh/index.html'
  );

  const catchAll = rewrites.find((r) => r.destination === '/index.html');
  if (!assert(Boolean(catchAll?.source), 'vercel.json has catch-all rewrite to /index.html')) {
    return;
  }

  const requiredExcludedTokens = [
    '.well-known/',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'llms-full.txt',
    'anatomy/',
    'zh',
    '[^/]+',
  ];
  for (const token of requiredExcludedTokens) {
    const escaped = token.replace(/\./g, '\\.');
    assert(
      catchAll.source.includes(token) || catchAll.source.includes(escaped),
      `vercel.json catch-all negative lookahead protects "${token}"`
    );
  }

  let catchAllRe;
  try {
    catchAllRe = new RegExp(`^${catchAll.source}$`);
    pass('vercel.json catch-all pattern compiles as RegExp');
  } catch (err) {
    fail('vercel.json catch-all pattern RegExp compilation', err.message);
    return;
  }

  const mustNotMatchCatchAll = [
    '/api/health',
    '/anatomy/rotator-cuff',
    '/anatomy/nonexistent-id',
    '/zh',
    '/zh/anatomy/quadriceps-femoris',
    '/zh/unknown',
    '/robots.txt',
    '/sitemap.xml',
    '/llms.txt',
    '/llms-full.txt',
    '/og-default.png',
    '/og-zh.png',
    '/.well-known/acme-challenge/token',
    '/google123456.html',
    '/baidu_verify_code-123.html',
    '/sw.js',
    '/manifest.webmanifest',
  ];
  for (const p of mustNotMatchCatchAll) {
    assert(!catchAllRe.test(p), `vercel.json catch-all does NOT hijack "${p}"`);
  }
  assert(catchAllRe.test('/'), 'vercel.json catch-all matches "/"');
}

async function checkRoutingModule(tissues) {
  let mod;
  try {
    mod = await importTsModule('src/utils/routing.ts');
    pass('src/utils/routing.ts bundles and imports cleanly');
  } catch (err) {
    fail('src/utils/routing.ts bundle/import', err.message);
    return;
  }

  const { parseRoute, buildRoutePath } = mod;
  if (
    !assert(
      typeof parseRoute === 'function' && typeof buildRoutePath === 'function',
      'src/utils/routing.ts exports parseRoute and buildRoutePath'
    )
  ) {
    return;
  }

  for (const t of tissues) {
    const enPath = buildRoutePath(t.id, 'en', true);
    const zhPath = buildRoutePath(t.id, 'zh', true);
    assert(enPath === `/anatomy/${t.id}`, `buildRoutePath EN ${t.id}`);
    assert(zhPath === `/zh/anatomy/${t.id}`, `buildRoutePath ZH ${t.id}`);

    const parsedEn = parseRoute(enPath, '');
    const parsedEnSlash = parseRoute(`${enPath}/`, '');
    assert(
      parsedEn.tissueId === t.id &&
        parsedEn.lang === 'en' &&
        parsedEn.isTissueRoute === true &&
        parsedEnSlash.tissueId === t.id &&
        parsedEnSlash.lang === 'en' &&
        parsedEnSlash.isTissueRoute === true,
      `parseRoute EN + trailing slash for ${t.id}`
    );

    const parsedZh = parseRoute(zhPath, '');
    const parsedZhSlash = parseRoute(`${zhPath}/`, '');
    assert(
      parsedZh.tissueId === t.id &&
        parsedZh.lang === 'zh' &&
        parsedZh.isTissueRoute === true &&
        parsedZhSlash.tissueId === t.id &&
        parsedZhSlash.lang === 'zh' &&
        parsedZhSlash.isTissueRoute === true,
      `parseRoute ZH + trailing slash for ${t.id}`
    );
  }

  // Homepage routes & overrides
  assert(buildRoutePath('biceps-brachii', 'en', false) === '/', 'buildRoutePath home EN');
  assert(buildRoutePath('biceps-brachii', 'zh', false) === '/zh', 'buildRoutePath home ZH');

  const zhHome = parseRoute('/zh', '');
  const zhHomeSlash = parseRoute('/zh/', '');
  assert(
    zhHome.lang === 'zh' &&
      zhHome.isTissueRoute === false &&
      zhHomeSlash.lang === 'zh' &&
      zhHomeSlash.isTissueRoute === false,
    'parseRoute /zh and /zh/ resolve to ZH homepage'
  );

  const langOverrideZh = parseRoute('/anatomy/rotator-cuff', '?lang=zh');
  assert(
    langOverrideZh.lang === 'zh' &&
      langOverrideZh.tissueId === 'rotator-cuff' &&
      langOverrideZh.isTissueRoute === true,
    'parseRoute ?lang=zh overrides /anatomy/<id> language'
  );

  const langOverrideEn = parseRoute('/zh/anatomy/rotator-cuff', '?lang=en');
  assert(
    langOverrideEn.lang === 'en' &&
      langOverrideEn.tissueId === 'rotator-cuff' &&
      langOverrideEn.isTissueRoute === true,
    'parseRoute ?lang=en overrides /zh/anatomy/<id> language'
  );

  const bsuRef = parseRoute('/', '?ref=bsu-fjh', 'en-US');
  assert(bsuRef.lang === 'zh' && bsuRef.isTissueRoute === false, 'parseRoute ?ref=bsu-fjh defaults to ZH');

  const navZh = parseRoute('/', '', 'zh-CN');
  assert(navZh.lang === 'zh', 'parseRoute respects zh navigatorLang on "/"');

  const navEn = parseRoute('/', '', 'en-US');
  assert(navEn.lang === 'en', 'parseRoute respects en navigatorLang on "/"');

  const pathBeatsNavEn = parseRoute('/anatomy/rotator-cuff', '', 'zh-CN');
  assert(pathBeatsNavEn.lang === 'en', 'parseRoute /anatomy/<id> overrides zh navigatorLang');

  const pathBeatsNavZh = parseRoute('/zh/anatomy/rotator-cuff', '', 'en-US');
  assert(pathBeatsNavZh.lang === 'zh', 'parseRoute /zh/anatomy/<id> overrides en navigatorLang');

  const invalidEn = parseRoute('/anatomy/nonexistent-id', '');
  const invalidZh = parseRoute('/zh/anatomy/nonexistent-id', '');
  assert(
    invalidEn.tissueId === 'biceps-brachii' && invalidEn.lang === 'en',
    'parseRoute invalid EN tissue ID falls back safely to biceps-brachii'
  );
  assert(
    invalidZh.tissueId === 'biceps-brachii' && invalidZh.lang === 'zh',
    'parseRoute invalid ZH tissue ID falls back safely to biceps-brachii'
  );

  // Regression check: src/App.tsx guards onPopState against hash-only #anchor navigation
  const appTsxPath = path.join(ROOT, 'src', 'App.tsx');
  if (assert(existsSync(appTsxPath), 'src/App.tsx exists')) {
    const appTsx = readFileSync(appTsxPath, 'utf8');
    const popStateMatch = /const\s+onPopState\s*=\s*\([^)]*\)\s*=>\s*\{([\s\S]*?)\};\s*window\.addEventListener\(\s*['"]popstate['"]/.exec(
      appTsx
    );
    const popBody = popStateMatch?.[1] ?? '';
    const hasHashOnlyGuard =
      popBody.length > 0 &&
      /pathname/.test(popBody) &&
      /search/.test(popBody) &&
      /return\s*;/.test(popBody) &&
      popBody.indexOf('return;') < popBody.indexOf('setLang(');
    assert(
      hasHashOnlyGuard,
      'src/App.tsx guards onPopState against hash-only (#anchor) navigation when pathname+search are unchanged'
    );

    // Ensure the tracked route key ref/state is also updated around pushState calls
    const pushStateCount = (appTsx.match(/window\.history\.pushState\(/g) || []).length;
    assert(
      pushStateCount >= 2,
      'src/App.tsx keeps pushState route synchronization for tissue selection and language toggle'
    );
  }
}

function checkMarketingAssets(tissues) {
  const requiredFiles = [
    'zhihu-wechat-longform.md',
    'github-knowledge-base/README.md',
    'xhs-bilibili-scripts.md',
    'geo-monitoring-checklist.md',
    'webmaster-submission-guide.md',
  ];

  for (const rel of requiredFiles) {
    const abs = path.join(MARKETING_DIR, rel);
    const exists = existsSync(abs);
    if (assert(exists, `marketing/seo-geo/${rel} exists`)) {
      const size = statSync(abs).size;
      assert(size > 500, `marketing/seo-geo/${rel} is non-empty (${size} bytes)`);
    }
  }

  // 1. GitHub Knowledge Base README.md strict zero-source-code & zero-leakage check + 16-tissue fidelity
  const kbPath = path.join(MARKETING_DIR, 'github-knowledge-base/README.md');
  if (existsSync(kbPath)) {
    const kb = readFileSync(kbPath, 'utf8');
    const forbiddenPatterns = [
      { name: 'import ... from', re: /\bimport\s+[^;\n]+\s+from\s+['"]/ },
      { name: 'export function', re: /\bexport\s+(?:async\s+)?function\b/ },
      { name: 'createClient', re: /\bcreateClient\b/ },
      { name: 'bcryptjs', re: /\bbcryptjs\b/i },
      { name: 'jsonwebtoken', re: /\bjsonwebtoken\b/i },
      { name: 'CREATE TABLE', re: /\bCREATE\s+TABLE\b/i },
      { name: 'SUPABASE_', re: /\bSUPABASE_/i },
      { name: 'JWT_SECRET', re: /\bJWT_SECRET\b/i },
      { name: 'VercelRequest', re: /\bVercelRequest\b/ },
      { name: 'afdian', re: /\bafdian\b/i },
      { name: 'BSU-FANJUNHUA-ADMIN', re: /BSU-FANJUNHUA-ADMIN/i },
      { name: 'ANATOFLOW-FOUNDER-ADMIN', re: /ANATOFLOW-FOUNDER-ADMIN/i },
      { name: 'BSU2026', re: /BSU2026/i },
      { name: 'localStorage', re: /\blocalStorage\b/ },
      { name: '/api/', re: /\/api\// },
      { name: 'postgresql', re: /\bpostgresql\b/i },
      {
        name: 'fenced code block (tsx/ts/typescript/javascript/js/sql)',
        re: /```(?:tsx|ts|typescript|javascript|js|sql)\b/i,
      },
    ];

    for (const { name, re } of forbiddenPatterns) {
      assert(!re.test(kb), `github-knowledge-base/README.md contains zero "${name}"`);
    }

    assert(
      !/14\s*(?:组|个)?\s*(?:tissues?|rigs?|肌群|模型|肌肉)/i.test(kb),
      'github-knowledge-base/README.md has no stale "14 tissues" claim'
    );

    for (const t of tissues) {
      assert(
        kb.includes(t.id) &&
          (kb.includes(t.name.en) || kb.includes(t.name.zh)),
        `github-knowledge-base/README.md covers ${t.id}`
      );
      const normKb = normalizeText(kb);
      const testEn = normalizeText(t.fieldCard.screeningTest.name.en);
      const testZh = normalizeText(t.fieldCard.screeningTest.name.zh);
      assert(
        normKb.includes(testEn) || normKb.includes(testZh),
        `github-knowledge-base/README.md includes screening test for ${t.id}`
      );
    }
  }

  // 2. GEO Monitoring Checklist
  const geoPath = path.join(MARKETING_DIR, 'geo-monitoring-checklist.md');
  if (existsSync(geoPath)) {
    const geo = readFileSync(geoPath, 'utf8');
    const qMatches = [...geo.matchAll(/\bQ0*([1-9]|[12]\d|30)\b/g)].map((m) => Number(m[1]));
    const uniqueQs = new Set(qMatches);
    let questionCount = uniqueQs.size;
    if (questionCount < 20) {
      const numberedLines = geo.match(/^\s*\d+\.\s+\S+/gm) || [];
      questionCount = Math.max(questionCount, numberedLines.length);
    }
    assert(
      questionCount >= 20 && questionCount <= 30,
      `geo-monitoring-checklist.md contains 20–30 numbered prompts (found ${questionCount})`
    );

    for (const platform of GEO_PLATFORMS) {
      assert(
        geo.includes(platform),
        `geo-monitoring-checklist.md covers platform "${platform}"`
      );
    }
    assert(
      !/14\s*(?:组|个)?\s*(?:tissues?|rigs?|肌群|模型|肌肉)/i.test(geo),
      'geo-monitoring-checklist.md has no stale "14 tissues" claim'
    );
  }

  // 3. Zhihu & WeChat Longform
  const zhihuPath = path.join(MARKETING_DIR, 'zhihu-wechat-longform.md');
  if (existsSync(zhihuPath)) {
    const zhihu = readFileSync(zhihuPath, 'utf8');
    assert(
      !/14\s*(?:组|个)?\s*(?:tissues?|rigs?|肌群|模型|肌肉)/i.test(zhihu),
      'zhihu-wechat-longform.md has no stale "14 tissues" claim'
    );
    assert(zhihu.includes('结论'), 'zhihu-wechat-longform.md has conclusion-first section');
    assert((zhihu.match(/^\|.+\|/gm) || []).length >= 6, 'zhihu-wechat-longform.md contains structured comparison tables');
    assert(
      zhihu.includes('anatoflow.com') &&
        zhihu.includes('16') &&
        (zhihu.includes('Speed') || zhihu.includes('Hawkins') || zhihu.includes('Trendelenburg')),
      'zhihu-wechat-longform.md aligns with 16 tissues & screening tests'
    );
  }

  // 4. Xiaohongshu & Bilibili Scripts
  const xhsPath = path.join(MARKETING_DIR, 'xhs-bilibili-scripts.md');
  if (existsSync(xhsPath)) {
    const xhs = readFileSync(xhsPath, 'utf8');
    assert(
      !/14\s*(?:组|个)?\s*(?:tissues?|rigs?|肌群|模型|肌肉)/i.test(xhs),
      'xhs-bilibili-scripts.md has no stale "14 tissues" claim'
    );
    assert(
      xhs.includes('小红书') &&
        /B\s*站|Bilibili/i.test(xhs) &&
        xhs.includes('16') &&
        xhs.includes('99'),
      'xhs-bilibili-scripts.md covers XHS, Bilibili, 16 tissues, and pricing'
    );
  }

  // 5. Webmaster Submission Guide
  const webmasterPath = path.join(MARKETING_DIR, 'webmaster-submission-guide.md');
  if (existsSync(webmasterPath)) {
    const guide = readFileSync(webmasterPath, 'utf8');
    assert(
      !/14\s*(?:组|个)?\s*(?:tissues?|rigs?|肌群|模型|肌肉)/i.test(guide),
      'webmaster-submission-guide.md has no stale "14 tissues" claim'
    );
    assert(
      guide.includes('Google Search Console') &&
        /Bing Webmaster/i.test(guide) &&
        guide.includes('百度') &&
        guide.includes('sitemap.xml') &&
        guide.includes('robots.txt') &&
        guide.includes('hreflang') &&
        guide.includes('anatoflow.com'),
      'webmaster-submission-guide.md covers GSC, Bing, Baidu, sitemap, robots, and hreflang'
    );
  }
}

async function runPreviewSmokeTest() {
  section('Preview Server HTTP Smoke Test (--with-preview)');
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!assert(existsSync(viteBin), 'node_modules/vite/bin/vite.js exists')) return;

  const extractTitle = (html) =>
    normalizeText(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '');

  const homeEnTitle = extractTitle(readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8'));
  const homeZhTitle = extractTitle(readFileSync(path.join(DIST_DIR, 'zh', 'index.html'), 'utf8'));
  const rotatorEnTitle = extractTitle(
    readFileSync(path.join(DIST_DIR, 'anatomy', 'rotator-cuff', 'index.html'), 'utf8')
  );
  const quadsZhTitle = extractTitle(
    readFileSync(path.join(DIST_DIR, 'zh', 'anatomy', 'quadriceps-femoris', 'index.html'), 'utf8')
  );

  assert(
    Boolean(homeEnTitle) &&
      Boolean(homeZhTitle) &&
      Boolean(rotatorEnTitle) &&
      Boolean(quadsZhTitle) &&
      rotatorEnTitle !== homeEnTitle &&
      quadsZhTitle !== homeZhTitle,
    'Prerendered HTML files have distinct expected <title> values for preview comparison'
  );

  const port = 4173;
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let serverLogs = '';
  child.stdout?.on('data', (d) => {
    serverLogs += d.toString();
  });
  child.stderr?.on('data', (d) => {
    serverLogs += d.toString();
  });

  try {
    let ready = false;
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(`${baseUrl}/`);
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    if (!assert(ready, `vite preview listening on ${baseUrl}`, serverLogs.slice(0, 400))) {
      return;
    }

    const checks = [
      {
        path: '/',
        assertFn: async (res) => {
          const text = await res.text();
          return (
            res.status === 200 &&
            /<html\b[^>]*lang="en"/i.test(text) &&
            extractTitle(text) === homeEnTitle &&
            (extractRootInnerHtml(text) || '').length > 500 &&
            !/googleapis\.com|gstatic\.com/i.test(text)
          );
        },
      },
      {
        path: '/zh',
        assertFn: async (res) => {
          const text = await res.text();
          const title = extractTitle(text);
          return (
            res.status === 200 &&
            /<html\b[^>]*lang="zh-CN"/i.test(text) &&
            title === homeZhTitle &&
            title !== homeEnTitle &&
            (extractRootInnerHtml(text) || '').length > 500
          );
        },
      },
      {
        path: '/robots.txt',
        assertFn: async (res) => {
          const text = await res.text();
          return (
            res.status === 200 &&
            text.includes('Allow: /') &&
            text.includes('https://anatoflow.com/sitemap.xml')
          );
        },
      },
      {
        path: '/sitemap.xml',
        assertFn: async (res) => {
          const text = await res.text();
          return (
            res.status === 200 &&
            text.includes('<urlset') &&
            text.includes('https://anatoflow.com/anatomy/rotator-cuff')
          );
        },
      },
      {
        path: '/llms.txt',
        assertFn: async (res) => {
          const text = await res.text();
          return res.status === 200 && text.includes('/anatomy/rotator-cuff');
        },
      },
      {
        path: '/llms-full.txt',
        assertFn: async (res) => {
          const text = await res.text();
          return res.status === 200 && text.includes('Hawkins-Kennedy');
        },
      },
      {
        path: '/og-default.png',
        assertFn: async (res) => {
          const buf = Buffer.from(await res.arrayBuffer());
          return (
            res.status === 200 &&
            buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
          );
        },
      },
      {
        path: '/og-zh.png',
        assertFn: async (res) => {
          const buf = Buffer.from(await res.arrayBuffer());
          return (
            res.status === 200 &&
            buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
          );
        },
      },
      {
        path: '/anatomy/rotator-cuff',
        assertFn: async (res) => {
          const text = await res.text();
          const title = extractTitle(text);
          const rootInner = extractRootInnerHtml(text) || '';
          return (
            res.status === 200 &&
            /<html\b[^>]*lang="en"/i.test(text) &&
            title === rotatorEnTitle &&
            title !== homeEnTitle &&
            rootInner.includes('Rotator Cuff') &&
            stripHtmlTags(rootInner).length > 1500
          );
        },
      },
      {
        path: '/zh/anatomy/quadriceps-femoris',
        assertFn: async (res) => {
          const text = await res.text();
          const title = extractTitle(text);
          const rootInner = extractRootInnerHtml(text) || '';
          return (
            res.status === 200 &&
            /<html\b[^>]*lang="zh-CN"/i.test(text) &&
            title === quadsZhTitle &&
            title !== homeEnTitle &&
            title !== homeZhTitle &&
            rootInner.includes('股四头肌') &&
            stripHtmlTags(rootInner).length > 1500
          );
        },
      },
    ];

    for (const item of checks) {
      const res = await fetch(`${baseUrl}${item.path}`);
      const ok = await item.assertFn(res);
      assert(ok, `HTTP 200 & valid payload for GET ${item.path}`, `status=${res.status}`);
    }
  } finally {
    if (!child.killed) {
      child.kill();
    }
  }
}

async function main() {
  console.log('AnatoFlow SEO/GEO Black-Box Acceptance Suite');
  console.log(`Workspace: ${ROOT}`);

  // Load source-of-truth TypeScript modules in memory
  section('Source-of-Truth Data Loading');
  const tissuesMod = await importTsModule('src/data/tissues.ts');
  const chaptersMod = await importTsModule('src/data/chapters.ts');
  const authMod = await importTsModule('src/types/auth.ts');
  const guidesMod = await importTsModule('src/data/examGuides.ts');

  const TISSUES = tissuesMod.TISSUES;
  const CHAPTERS = chaptersMod.CHAPTERS;
  const FREE_TISSUE_IDS = authMod.FREE_TISSUE_IDS;
  const EXAM_GUIDES = guidesMod.EXAM_GUIDES;

  assert(Array.isArray(TISSUES) && TISSUES.length === 16, 'TISSUES has exact 16 items');
  assert(Array.isArray(CHAPTERS) && CHAPTERS.length === 15, 'CHAPTERS has exact 15 items');
  assert(
    Array.isArray(FREE_TISSUE_IDS) && FREE_TISSUE_IDS.length === 3,
    'FREE_TISSUE_IDS has exact 3 items'
  );
  assert(Array.isArray(EXAM_GUIDES) && EXAM_GUIDES.length === 12, 'EXAM_GUIDES has exact 12 items');
  const uniqueGuideSlugs = new Set((EXAM_GUIDES || []).map((g) => g.slug));
  assert(
    uniqueGuideSlugs.size === (EXAM_GUIDES || []).length,
    'EXAM_GUIDES slugs are all unique'
  );
  const validTissueIds = new Set(TISSUES.map((t) => t.id));
  assert(
    (EXAM_GUIDES || []).every(
      (g) =>
        Array.isArray(g.recommendedTissues) &&
        g.recommendedTissues.length > 0 &&
        g.recommendedTissues.every((tid) => validTissueIds.has(tid))
    ),
    'EXAM_GUIDES recommendedTissues are non-empty and valid TissueIds'
  );

  // R1 checks (public/ and dist/)
  section('R1 Technical SEO/GEO Assets (public/ and dist/)');
  checkRobotsTxt(path.join(PUBLIC_DIR, 'robots.txt'), 'public/');
  checkRobotsTxt(path.join(DIST_DIR, 'robots.txt'), 'dist/');

  checkOgImage(path.join(PUBLIC_DIR, 'og-default.png'), 'public/og-default.png');
  checkOgImage(path.join(PUBLIC_DIR, 'og-zh.png'), 'public/og-zh.png');
  checkOgImage(path.join(DIST_DIR, 'og-default.png'), 'dist/og-default.png');
  checkOgImage(path.join(DIST_DIR, 'og-zh.png'), 'dist/og-zh.png');

  checkLlmsFiles(PUBLIC_DIR, 'public/', TISSUES);
  checkLlmsFiles(DIST_DIR, 'dist/', TISSUES);

  checkSitemapXml(path.join(PUBLIC_DIR, 'sitemap.xml'), 'public/sitemap.xml', TISSUES, EXAM_GUIDES);
  checkSitemapXml(path.join(DIST_DIR, 'sitemap.xml'), 'dist/sitemap.xml', TISSUES, EXAM_GUIDES);

  // R2 checks
  section('R2 Prerendered Pages, Homepages, SW, Vercel & Routing');
  const seenTitles = new Set();
  const seenDescriptions = new Set();

  const homeEnPath = path.join(DIST_DIR, 'index.html');
  const homeZhPath = path.join(DIST_DIR, 'zh', 'index.html');

  if (assert(existsSync(homeEnPath), 'dist/index.html exists')) {
    checkPageSeoAndContent({
      html: readFileSync(homeEnPath, 'utf8'),
      pageLabel: 'dist/index.html',
      expectedHtmlLang: 'en',
      expectedCanonical: 'https://anatoflow.com/',
      expectedEnAlt: 'https://anatoflow.com/',
      expectedZhAlt: 'https://anatoflow.com/zh',
      expectedXDefault: 'https://anatoflow.com/',
      expectedOgType: 'website',
      expectedOgImageSuffix: '/og-default.png',
      seenTitles,
      seenDescriptions,
      tissues: TISSUES,
      examGuides: EXAM_GUIDES,
      lang: 'en',
    });
  }

  if (assert(existsSync(homeZhPath), 'dist/zh/index.html exists')) {
    checkPageSeoAndContent({
      html: readFileSync(homeZhPath, 'utf8'),
      pageLabel: 'dist/zh/index.html',
      expectedHtmlLang: 'zh-CN',
      expectedCanonical: 'https://anatoflow.com/zh',
      expectedEnAlt: 'https://anatoflow.com/',
      expectedZhAlt: 'https://anatoflow.com/zh',
      expectedXDefault: 'https://anatoflow.com/',
      expectedOgType: 'website',
      expectedOgImageSuffix: '/og-zh.png',
      seenTitles,
      seenDescriptions,
      tissues: TISSUES,
      examGuides: EXAM_GUIDES,
      lang: 'zh',
    });
  }

  // Exact count = 16 EN + 16 ZH = 32 tissue landing pages
  const enAnatomyDir = path.join(DIST_DIR, 'anatomy');
  const zhAnatomyDir = path.join(DIST_DIR, 'zh', 'anatomy');

  const enDirs = existsSync(enAnatomyDir)
    ? readdirSync(enAnatomyDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(path.join(enAnatomyDir, d.name, 'index.html')))
        .map((d) => d.name)
    : [];
  const zhDirs = existsSync(zhAnatomyDir)
    ? readdirSync(zhAnatomyDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(path.join(zhAnatomyDir, d.name, 'index.html')))
        .map((d) => d.name)
    : [];

  assert(
    enDirs.length === 16 && zhDirs.length === 16 && enDirs.length + zhDirs.length === 32,
    'Exact count = 32 tissue landing pages (16 EN + 16 ZH)',
    `found EN=${enDirs.length}, ZH=${zhDirs.length}`
  );

  for (const t of TISSUES) {
    const enPage = path.join(enAnatomyDir, t.id, 'index.html');
    const zhPage = path.join(zhAnatomyDir, t.id, 'index.html');

    if (assert(existsSync(enPage), `dist/anatomy/${t.id}/index.html exists`)) {
      checkPageSeoAndContent({
        html: readFileSync(enPage, 'utf8'),
        pageLabel: `dist/anatomy/${t.id}/index.html`,
        expectedHtmlLang: 'en',
        expectedCanonical: `https://anatoflow.com/anatomy/${t.id}`,
        expectedEnAlt: `https://anatoflow.com/anatomy/${t.id}`,
        expectedZhAlt: `https://anatoflow.com/zh/anatomy/${t.id}`,
        expectedXDefault: `https://anatoflow.com/anatomy/${t.id}`,
        expectedOgType: 'article',
        expectedOgImageSuffix: '/og-default.png',
        seenTitles,
        seenDescriptions,
        tissues: TISSUES,
        tissueSpec: t,
        lang: 'en',
      });
    }

    if (assert(existsSync(zhPage), `dist/zh/anatomy/${t.id}/index.html exists`)) {
      checkPageSeoAndContent({
        html: readFileSync(zhPage, 'utf8'),
        pageLabel: `dist/zh/anatomy/${t.id}/index.html`,
        expectedHtmlLang: 'zh-CN',
        expectedCanonical: `https://anatoflow.com/zh/anatomy/${t.id}`,
        expectedEnAlt: `https://anatoflow.com/anatomy/${t.id}`,
        expectedZhAlt: `https://anatoflow.com/zh/anatomy/${t.id}`,
        expectedXDefault: `https://anatoflow.com/anatomy/${t.id}`,
        expectedOgType: 'article',
        expectedOgImageSuffix: '/og-zh.png',
        seenTitles,
        seenDescriptions,
        tissues: TISSUES,
        tissueSpec: t,
        lang: 'zh',
      });
    }
  }

  const zhGuidesDir = path.join(DIST_DIR, 'zh', 'guides');
  const zhGuideDirs = existsSync(zhGuidesDir)
    ? readdirSync(zhGuidesDir, { withFileTypes: true })
        .filter((d) => d.isDirectory() && existsSync(path.join(zhGuidesDir, d.name, 'index.html')))
        .map((d) => d.name)
    : [];
  assert(
    zhGuideDirs.length === EXAM_GUIDES.length,
    `Exact count = ${EXAM_GUIDES.length} ZH exam guide pages`,
    `found ${zhGuideDirs.length}`
  );

  for (const guide of EXAM_GUIDES) {
    const guidePage = path.join(DIST_DIR, 'zh', 'guides', guide.slug, 'index.html');
    const pageLabel = `dist/zh/guides/${guide.slug}/index.html`;
    if (assert(existsSync(guidePage), `${pageLabel} exists`)) {
      const gHtml = readFileSync(guidePage, 'utf8');
      const expectedCanonical = `https://anatoflow.com/zh/guides/${guide.slug}`;
      const metas = extractMetaTags(gHtml);
      const links = extractLinkTags(gHtml);
      const canonicalHref = links.find((l) => l.rel === 'canonical')?.href;
      const htmlAttrs = parseTagAttributes((/<html\b[^>]*>/i.exec(gHtml) || [''])[0]);

      const titleMatches = [...gHtml.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)];
      const titleText = normalizeText(titleMatches[0]?.[1] ?? '');
      assert(
        titleMatches.length === 1 && titleText.length > 10 && !seenTitles.has(titleText),
        `${pageLabel} has unique non-empty <title>`,
        `title="${titleText}"`
      );
      seenTitles.add(titleText);

      const descText = normalizeText(metas.find((m) => m.name === 'description')?.content ?? '');
      assert(
        descText.length > 25 && !seenDescriptions.has(descText),
        `${pageLabel} has unique non-empty meta description`,
        `desc="${descText.slice(0, 60)}"`
      );
      seenDescriptions.add(descText);

      const normalizedVisible = normalizeText(stripHtmlTags(gHtml));
      assert(
        htmlAttrs.lang === 'zh-CN' &&
          canonicalHref === expectedCanonical &&
          normalizedVisible.includes(normalizeText(guide.h1)) &&
          !/googleapis\.com|gstatic\.com/i.test(gHtml) &&
          !gHtml.includes('10 题'),
        `${pageLabel} has zh-CN lang, canonical, normalized H1, zero external font links, and no stale 10-question copy`
      );

      const jsonLdBlocks = extractJsonLdObjects(gHtml);
      const allNodes = [];
      for (const block of jsonLdBlocks) {
        try {
          allNodes.push(...flattenJsonLdNodes(JSON.parse(block)));
        } catch (err) {
          fail(`${pageLabel} JSON-LD valid JSON`, err.message);
        }
      }
      const hasLearningResource = allNodes.some((n) => hasSchemaType(n, 'LearningResource'));
      const faqNode = allNodes.find((n) => hasSchemaType(n, 'FAQPage'));
      assert(
        hasLearningResource && Boolean(faqNode) && Array.isArray(faqNode.mainEntity) && faqNode.mainEntity.length > 0,
        `${pageLabel} JSON-LD includes LearningResource and non-empty FAQPage`
      );
    }
  }

  // Service Worker checks
  const publicSwPath = path.join(PUBLIC_DIR, 'sw.js');
  const distSwPath = path.join(DIST_DIR, 'sw.js');
  if (assert(existsSync(publicSwPath), 'public/sw.js exists')) {
    const publicSw = readFileSync(publicSwPath, 'utf8');
    await verifyServiceWorkerBehavior(publicSw);
  }
  if (assert(existsSync(distSwPath), 'dist/sw.js exists') && existsSync(homeEnPath)) {
    const distSw = readFileSync(distSwPath, 'utf8');
    const { buildHash, indexSha256, assetFiles } = computeVitePrecacheBuildHash(DIST_DIR);
    assert(
      !distSw.includes("'__BUILD_HASH__'") && !distSw.includes('/* __PRECACHE_ASSETS__ */'),
      'dist/sw.js has no unreplaced build placeholders'
    );
    assert(
      distSw.includes(buildHash),
      `dist/sw.js precache build hash matches final dist/index.html + assets (${buildHash})`
    );
    // If dist/sw.js also embeds an explicit SHA-256 for /index.html, verify it matches
    const explicitHashMatch = /['"]\/index\.html['"]\s*:\s*['"]([0-9a-f]{64})['"]/i.exec(distSw);
    if (explicitHashMatch) {
      assert(
        explicitHashMatch[1].toLowerCase() === indexSha256,
        'dist/sw.js explicit /index.html SHA-256 matches dist/index.html'
      );
    }
    assert(
      assetFiles.some((f) => f.urlPath.endsWith('.js') && distSw.includes(f.urlPath)),
      'dist/sw.js precaches built JS bundle(s)'
    );
  }

  // vercel.json & src/utils/routing.ts
  checkVercelJson();
  await checkRoutingModule(TISSUES);

  // R3 checks
  if (!SKIP_MARKETING) {
    section('R3 Marketing & GEO Assets (marketing/seo-geo/)');
    checkMarketingAssets(TISSUES);
  } else {
    console.log('\nSkipping R3 marketing/seo-geo checks (--skip-marketing / --ci).');
  }

  if (WITH_PREVIEW) {
    await runPreviewSmokeTest();
  }

  section('Summary');
  console.log(`Passed checks: ${passedCount}`);
  console.log(`Failed checks: ${failures.length}`);
  if (failures.length > 0) {
    process.exitCode = 1;
  } else {
    console.log('ALL ACCEPTANCE CHECKS PASSED.');
  }
}

main().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
