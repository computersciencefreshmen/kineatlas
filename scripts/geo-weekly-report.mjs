#!/usr/bin/env node
/**
 * Live health & GEO signal snapshot for AnatoFlow (https://anatoflow.com)
 * and its companion GitHub reference repository.
 * Writes marketing/seo-geo/reports/health-<YYYY-MM-DD>.md.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { proxyFetch } from './lib/proxy-fetch.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(ROOT_DIR, 'marketing', 'seo-geo', 'reports');

const SITE_URL = (process.env.SITE_URL || 'https://anatoflow.com').replace(/\/+$/, '');
const GITHUB_REPO = 'computersciencefreshmen/anatoflow-kinesiology-reference';

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    return await proxyFetch(url, { ...options, signal: controller.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

async function checkEndpoint(urlPath) {
  const url = `${SITE_URL}${urlPath}`;
  try {
    const res = await fetchWithTimeout(url);
    const text = await res.text();
    return { url, status: res.status, length: text.length, text };
  } catch (err) {
    return { url, status: 0, length: 0, text: '', error: err.message };
  }
}

async function checkGitHubRepo() {
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}`;
  try {
    const ghHeaders = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'anatoflow-seo-report/1.0',
    };
    if (process.env.GITHUB_TOKEN) {
      ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetchWithTimeout(apiUrl, { headers: ghHeaders });
    if (!res.ok) {
      return { ok: false, status: res.status, error: `GitHub API HTTP ${res.status}` };
    }
    const data = await res.json();
    return {
      ok: true,
      status: res.status,
      stars: data.stargazers_count ?? 0,
      forks: data.forks_count ?? 0,
      watchers: data.subscribers_count ?? 0,
      issues: data.open_issues_count ?? 0,
      topics: Array.isArray(data.topics) ? data.topics : [],
      pushedAt: data.pushed_at ?? 'unknown',
    };
  } catch (err) {
    return { ok: false, status: 0, error: err.message };
  }
}

function checkEntityDisambiguation(html) {
  const hasAlternate = html.includes('alternateName') && html.includes('AnatoFlow 肌动流');
  const hasSameAs = html.includes('sameAs') && html.includes(GITHUB_REPO);
  return { hasAlternate, hasSameAs };
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);

  const [robots, sitemap, llms, llmsFull, enRotator, zhQuads, gh] = await Promise.all([
    checkEndpoint('/robots.txt'),
    checkEndpoint('/sitemap.xml'),
    checkEndpoint('/llms.txt'),
    checkEndpoint('/llms-full.txt'),
    checkEndpoint('/anatomy/rotator-cuff'),
    checkEndpoint('/zh/anatomy/quadriceps-femoris'),
    checkGitHubRepo(),
  ]);

  const sitemapCount = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].length;
  const enDisambig = checkEntityDisambiguation(enRotator.text);
  const zhDisambig = checkEntityDisambiguation(zhQuads.text);
  const allHttpOk = [robots, sitemap, llms, llmsFull, enRotator, zhQuads].every((r) => r.status === 200);

  mkdirSync(REPORTS_DIR, { recursive: true });
  const reportPath = path.join(REPORTS_DIR, `health-${today}.md`);

  const lines = [
    `# AnatoFlow SEO / GEO 自动化健康快照（${today}）`,
    '',
    `> 生成时间：${new Date().toISOString()} · 目标站点：${SITE_URL}`,
    '',
    '## 1. 官网核心端点状态',
    '',
    '| 端点 | HTTP 状态 | 内容大小 | 关键校验 |',
    '|---|---:|---:|---|',
    `| \`/robots.txt\` | ${robots.status} | ${robots.length} B | 含 Sitemap: ${robots.text.includes('sitemap.xml') ? 'Yes' : 'No'} |`,
    `| \`/sitemap.xml\` | ${sitemap.status} | ${sitemap.length} B | URL 数: **${sitemapCount}** |`,
    `| \`/llms.txt\` | ${llms.status} | ${llms.length} B | 含 GitHub 消歧引用: ${llms.text.includes(GITHUB_REPO) ? 'Yes' : 'No'} |`,
    `| \`/llms-full.txt\` | ${llmsFull.status} | ${llmsFull.length} B | 全量双语参考 |`,
    `| \`/anatomy/rotator-cuff\` | ${enRotator.status} | ${enRotator.length} B | alternateName=${enDisambig.hasAlternate ? 'Yes' : 'No'}, sameAs=${enDisambig.hasSameAs ? 'Yes' : 'No'} |`,
    `| \`/zh/anatomy/quadriceps-femoris\` | ${zhQuads.status} | ${zhQuads.length} B | alternateName=${zhDisambig.hasAlternate ? 'Yes' : 'No'}, sameAs=${zhDisambig.hasSameAs ? 'Yes' : 'No'} |`,
    '',
    '## 2. GitHub 公开知识库信源指标',
    '',
    ...(gh.ok
      ? [
          `- 仓库：https://github.com/${GITHUB_REPO}`,
          `- Stars：**${gh.stars}** · Forks：**${gh.forks}** · Watchers：**${gh.watchers}** · Open Issues：**${gh.issues}**`,
          `- Topics（${gh.topics.length}）：\`${gh.topics.join('`, `')}\``,
          `- 最近推送：\`${gh.pushedAt}\``,
        ]
      : [`- GitHub API 查询异常（HTTP ${gh.status}）：${gh.error}`]),
    '',
    '## 3. 待配合抽检的 6 大 AI 平台（参考 `marketing/seo-geo/geo-monitoring-checklist.md`）',
    '',
    '- [ ] DeepSeek（联网模式 + 新对话）',
    '- [ ] 豆包 Doubao（联网模式 + 新对话）',
    '- [ ] Kimi（联网模式 + 新对话）',
    '- [ ] 腾讯元宝（联网模式 + 新对话）',
    '- [ ] ChatGPT Search（无痕新对话）',
    '- [ ] Perplexity（无痕新对话）',
    '',
  ];

  writeFileSync(reportPath, lines.join('\n'), 'utf8');
  console.log(
    `SEO/GEO health snapshot written to ${path.relative(ROOT_DIR, reportPath)} (HTTP all ok=${allHttpOk}, sitemap=${sitemapCount}, GitHub stars=${gh.ok ? gh.stars : 'n/a'}).`,
  );

  if (!allHttpOk || sitemapCount < 46) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('Fatal weekly report error:', err);
  process.exit(1);
});
