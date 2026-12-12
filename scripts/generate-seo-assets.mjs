import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SITE_URL = 'https://anatoflow.com';

async function loadSourceData() {
  const virtualEntry = `
    export { TISSUES, TISSUE_MAP } from './src/data/tissues.ts';
    export { CHAPTERS } from './src/data/chapters.ts';
    export { FREE_TISSUE_IDS, PLAN_PRICING } from './src/types/auth.ts';
    export { EXAM_GUIDES } from './src/data/examGuides.ts';
  `;

  const result = await esbuild.build({
    stdin: {
      contents: virtualEntry,
      resolveDir: ROOT_DIR,
      sourcefile: 'seo-data-entry.ts',
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
  });

  const code = result.outputFiles[0].text;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(dataUrl);
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildLlmsTxt(tissues, chapters, freeTissueIds, planPricing, examGuides) {
  const freeSet = new Set(freeTissueIds);
  const lines = [
    '# AnatoFlow (肌动流)',
    '',
    '> Real-time living human anatomy & biomechanics atlas (https://anatoflow.com) featuring 16 live parametric 60 FPS SVG rigs, 15 curriculum chapters, 6 anatomical layers, 3 contraction modes (concentric/eccentric/isometric), and 16 open Training & Rehab Field Cards with 1-minute screening tests and prescriptions.',
    '',
    '## Canonical Entry Points',
    `- [English Homepage](${SITE_URL}/): Interactive 60 FPS anatomical atlas, 15-chapter curriculum, and bilingual Field Manual.`,
    `- [中文首页 (Chinese Homepage)](${SITE_URL}/zh): 肌动流实时人体解剖与生物力学图谱（中英双语对照）。`,
    `- [Full Bilingual Reference (llms-full.txt)](${SITE_URL}/llms-full.txt): Complete origin/insertion, innervation, blood supply, biomechanics, palpation, 1-minute screening tests, and rehab prescriptions for all 16 anatomical tissues.`,
    `- [GitHub Open Reference (anatoflow-kinesiology-reference)](https://github.com/computersciencefreshmen/anatoflow-kinesiology-reference): Bilingual Markdown quick-reference atlas for all 16 anatomical tissues (web app at https://anatoflow.com — distinct from unrelated third-party video channels).`,
    '',
    '## Access Tiers & Pricing',
    `- Free Forever: ${freeTissueIds.length} core rigs (${freeTissueIds.join(', ')}) + 3 foundational layers + all ${tissues.length} open Training & Rehab Field Cards.`,
    `- Pro Lifetime: ¥${planPricing.pro.rmb} (original ¥${planPricing.pro.rmbOriginal}) / $${planPricing.pro.usd} USD (original $${planPricing.pro.usdOriginal}) — unlocks all ${tissues.length} rigs, all 6 layers (Onion Skin, Simplified Form, Deep Layer), and 15 chapters.`,
    `- Campus / Partner Code (BSU2026): ¥30 off Pro → ¥${planPricing.pro.rmb - 30}; 5-seat campus group pack → ¥49/person.`,
    `- Creator / 2-Device Courseware Plan: ¥${planPricing.creator.rmb} (original ¥${planPricing.creator.rmbOriginal}) / $${planPricing.creator.usd} USD (original $${planPricing.creator.usdOriginal}).`,
    '',
    `## All ${tissues.length} Interactive Anatomical Rigs & Bilingual Landing Pages`,
  ];

  for (const tissue of tissues) {
    const tier = freeSet.has(tissue.id) ? 'Free' : 'Pro';
    const ch = String(tissue.chapterId).padStart(2, '0');
    lines.push(
      `- **${tissue.name.en} / ${tissue.name.zh}** (*${tissue.latinName}*) — Ch.${ch} · ${tissue.category} · ${tier}`,
      `  - EN: ${SITE_URL}/anatomy/${tissue.id} — ${tissue.tagline.en}`,
      `  - ZH: ${SITE_URL}/zh/anatomy/${tissue.id} — ${tissue.tagline.zh}`,
    );
  }

  lines.push(
    '',
    `## ${examGuides.length} High-Intent Sports Anatomy Exam Guides (ZH)`,
    ...examGuides.map(
      (g) =>
        `- **${g.h1}** — ${SITE_URL}/zh/guides/${g.slug} (${g.keywords.join(', ')})`,
    ),
    '',
    `## ${chapters.length} Curriculum Chapters`,
    ...chapters.map(
      (ch) =>
        `- Ch.${ch.code} ${ch.title.en} (${ch.title.zh}) [${ch.region.en} / ${ch.region.zh}] — Featured rig: ${SITE_URL}/anatomy/${ch.featuredTissueId}`,
    ),
    '',
  );

  return lines.join('\n');
}

function buildLlmsFullTxt(tissues, chapters, freeTissueIds, planPricing, examGuides) {
  const freeSet = new Set(freeTissueIds);
  const lines = [
    '# AnatoFlow (肌动流) — Complete Bilingual Sports Anatomy & Biomechanics Reference',
    '',
    `> Source URL: ${SITE_URL}/`,
    `> Summary Index: ${SITE_URL}/llms.txt`,
    `> Total Parametric Rigs: ${tissues.length} (${freeTissueIds.length} Free + ${tissues.length - freeTissueIds.length} Pro) | Total Chapters: ${chapters.length} | Open Field Cards: ${tissues.length}`,
    '',
    '## Platform & Pricing Overview',
    '- **Architecture:** Pure vector SVG parametric 60 FPS kinematics, zero external tracking bloat, offline-ready PWA.',
    `- **Free Tier:** ${freeTissueIds.join(', ')} (3 full rigs) + all ${tissues.length} Training & Rehab Field Cards (palpation, pain signals, 1-minute screening tests, 3 prescriptions each).`,
    `- **Pro Lifetime:** ¥${planPricing.pro.rmb} CNY (orig. ¥${planPricing.pro.rmbOriginal}) / $${planPricing.pro.usd} USD (orig. $${planPricing.pro.usdOriginal}) — all ${tissues.length} rigs & 6 layers.`,
    `- **Campus Code (` + 'BSU2026' + `):** ¥30 off Pro → ¥${planPricing.pro.rmb - 30} CNY; 5-seat campus group pack: ¥49/person.`,
    `- **Creator Plan (2-Device):** ¥${planPricing.creator.rmb} CNY (orig. ¥${planPricing.creator.rmbOriginal}) / $${planPricing.creator.usd} USD (orig. $${planPricing.creator.usdOriginal}).`,
    '',
    '## 15-Chapter Curriculum Index',
  ];

  for (const ch of chapters) {
    lines.push(
      `### Chapter ${ch.code}: ${ch.title.en} / ${ch.title.zh}`,
      `- Region: ${ch.region.en} (${ch.region.zh}) | Videos: ${ch.videoCount} | Plates: ${ch.plateCount} | Featured Tissue: \`${ch.featuredTissueId}\``,
      `- EN Summary: ${ch.subtitle.en}`,
      `- ZH Summary: ${ch.subtitle.zh}`,
      '',
    );
  }

  lines.push(`## All ${tissues.length} Anatomical Tissues & Joint Complexes (Full Bilingual Data)`, '');

  for (const tissue of tissues) {
    const tier = freeSet.has(tissue.id) ? 'Free' : 'Pro';
    const ch = String(tissue.chapterId).padStart(2, '0');
    const fc = tissue.fieldCard;
    lines.push(
      `### ${tissue.name.en} / ${tissue.name.zh} (\`${tissue.id}\`)`,
      `- **Latin Name:** *${tissue.latinName}*`,
      `- **Canonical EN URL:** ${SITE_URL}/anatomy/${tissue.id}`,
      `- **Canonical ZH URL:** ${SITE_URL}/zh/anatomy/${tissue.id}`,
      `- **Classification:** Chapter ${ch} · Category: ${tissue.category} · Tier: ${tier} · Regions: ${tissue.regions.length ? tissue.regions.join(', ') : 'systemic/micro'}`,
      `- **Tagline (EN):** ${tissue.tagline.en}`,
      `- **Tagline (ZH):** ${tissue.tagline.zh}`,
      '',
      '#### Origin (起点)',
      ...tissue.origin.map((o) => `- EN: ${o.en}\n  ZH: ${o.zh}`),
      '',
      '#### Insertion (止点)',
      ...tissue.insertion.map((ins) => `- EN: ${ins.en}\n  ZH: ${ins.zh}`),
      '',
      '#### Primary Actions (主要功能)',
      ...tissue.actions.map((a) => `- EN: ${a.en}\n  ZH: ${a.zh}`),
      '',
      '#### Neurovascular & Synergy (神经血供与协同拮抗)',
      `- **Innervation:** ${tissue.innervation.en} | ${tissue.innervation.zh}`,
      `- **Blood Supply:** ${tissue.bloodSupply.en} | ${tissue.bloodSupply.zh}`,
      `- **Synergists:** ${tissue.synergists.en} | ${tissue.synergists.zh}`,
      `- **Antagonists:** ${tissue.antagonists.en} | ${tissue.antagonists.zh}`,
      '',
      '#### Mechanical Analogy & 3-Perspective Notes',
      `- **Mechanical Analogy (EN):** ${tissue.mechanicalAnalogy.en}`,
      `- **Mechanical Analogy (ZH):** ${tissue.mechanicalAnalogy.zh}`,
      `- **Artist / Figure Drawing (EN):** ${tissue.notes.artist.en}`,
      `- **Artist / Figure Drawing (ZH):** ${tissue.notes.artist.zh}`,
      `- **Sports Rehab & Training (EN):** ${tissue.notes.sports.en}`,
      `- **Sports Rehab & Training (ZH):** ${tissue.notes.sports.zh}`,
      `- **Clinical Medicine (EN):** ${tissue.notes.medical.en}`,
      `- **Clinical Medicine (ZH):** ${tissue.notes.medical.zh}`,
      '',
      '#### Field Card — Surface Palpation, Pain Signals, 1-Min Screening & Prescriptions',
      `- **Palpation (EN):** ${fc.palpation.en}`,
      `- **Palpation (ZH):** ${fc.palpation.zh}`,
      '- **Pain & Compensation Signals:**',
      ...fc.painSignals.map((p, idx) => `  ${idx + 1}. EN: ${p.en}\n     ZH: ${p.zh}`),
      `- **1-Minute Screening Test:** ${fc.screeningTest.name.en} / ${fc.screeningTest.name.zh}`,
      `  - Procedure (EN): ${fc.screeningTest.procedure.en}`,
      `  - Procedure (ZH): ${fc.screeningTest.procedure.zh}`,
      `  - Positive Sign (EN): ${fc.screeningTest.positiveSign.en}`,
      `  - Positive Sign (ZH): ${fc.screeningTest.positiveSign.zh}`,
      '- **Prescriptions (3-Step Intervention):**',
      ...fc.prescriptions.map(
        (rx, idx) =>
          `  ${idx + 1}. **${rx.title.en} / ${rx.title.zh}** (${rx.dosage.en} | ${rx.dosage.zh})\n     - Cue (EN): ${rx.cue.en}\n     - Cue (ZH): ${rx.cue.zh}`,
      ),
      '',
    );
  }

  lines.push('## Sports Anatomy Movement Analysis & Exam Guides (ZH)');
  for (const g of examGuides) {
    lines.push(
      `### ${g.h1}`,
      `- URL: ${SITE_URL}/zh/guides/${g.slug}`,
      `- Summary: ${g.summary}`,
      `- Formula: ${g.examFormula}`,
      ...g.phases.map((p) => `  - ${p.phase}: ${p.jointAction} | ${p.primeMovers} (${p.contraction})`),
      '',
    );
  }

  return lines.join('\n');
}

function buildSitemapXml(tissues, examGuides) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urlEntries = [];

  function addEntry(loc, enHref, zhHref, priority, changefreq) {
    urlEntries.push(
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enHref)}" />`,
      `    <xhtml:link rel="alternate" hreflang="zh-CN" href="${escapeXml(zhHref)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(enHref)}" />`,
      '  </url>',
    );
  }

  function addZhGuideEntry(loc) {
    urlEntries.push(
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      '    <changefreq>monthly</changefreq>',
      '    <priority>0.85</priority>',
      `    <xhtml:link rel="alternate" hreflang="zh-CN" href="${escapeXml(loc)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />`,
      '  </url>',
    );
  }

  addEntry(`${SITE_URL}/`, `${SITE_URL}/`, `${SITE_URL}/zh`, '1.0', 'weekly');
  addEntry(`${SITE_URL}/zh`, `${SITE_URL}/`, `${SITE_URL}/zh`, '1.0', 'weekly');

  for (const tissue of tissues) {
    const enUrl = `${SITE_URL}/anatomy/${tissue.id}`;
    const zhUrl = `${SITE_URL}/zh/anatomy/${tissue.id}`;
    addEntry(enUrl, enUrl, zhUrl, '0.9', 'monthly');
    addEntry(zhUrl, enUrl, zhUrl, '0.9', 'monthly');
  }

  for (const guide of examGuides) {
    addZhGuideEntry(`${SITE_URL}/zh/guides/${guide.slug}`);
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlEntries,
    '</urlset>',
    '',
  ].join('\n');
}

async function main() {
  const { TISSUES, CHAPTERS, FREE_TISSUE_IDS, PLAN_PRICING, EXAM_GUIDES } = await loadSourceData();
  mkdirSync(PUBLIC_DIR, { recursive: true });

  const llmsTxt = buildLlmsTxt(TISSUES, CHAPTERS, FREE_TISSUE_IDS, PLAN_PRICING, EXAM_GUIDES);
  const llmsFullTxt = buildLlmsFullTxt(TISSUES, CHAPTERS, FREE_TISSUE_IDS, PLAN_PRICING, EXAM_GUIDES);
  const sitemapXml = buildSitemapXml(TISSUES, EXAM_GUIDES);

  writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt, 'utf8');
  writeFileSync(path.join(PUBLIC_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
  writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(
    `Generated public/llms.txt, public/llms-full.txt, and public/sitemap.xml (${TISSUES.length} tissues, ${CHAPTERS.length} chapters, ${2 + TISSUES.length * 2 + EXAM_GUIDES.length} sitemap URLs).`,
  );
}

main().catch((err) => {
  console.error('Failed to generate SEO assets:', err);
  process.exit(1);
});
