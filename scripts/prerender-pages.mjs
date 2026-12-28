import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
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
      sourcefile: 'prerender-data-entry.ts',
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

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function serializeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function getCategoryLabel(category, lang) {
  const labels = {
    skeletal: { en: 'Skeletal Muscle', zh: '骨骼肌' },
    joint: { en: 'Joint Complex', zh: '关节复合体' },
    tendon: { en: 'Elastic Tendon', zh: '肌腱弹簧' },
    organ: { en: 'Vital Organ', zh: '呼吸与循环器官' },
    micro: { en: 'Microscopic Unit', zh: '微观收缩单元' },
  };
  return labels[category]?.[lang] ?? category;
}

function getHomepageFaqs(lang, tissues, freeTissueIds, planPricing) {
  if (lang === 'zh') {
    return [
      {
        q: 'AnatoFlow（肌动流）与传统静态解剖图谱或重型 3D 软件有何不同？',
        a: `AnatoFlow 无需下载庞大安装包，在浏览器内以 60 FPS 纯矢量渲染 ${tissues.length} 组参数化肌群与关节模型，支持起止点锚点、肌力矢量、洋葱皮运动轨迹、向心/离心/等长收缩模式切换，并开放全部 ${tissues.length} 份训练与康复现场卡。`,
      },
      {
        q: '哪些解剖模型和康复现场卡（Field Card）可以免费使用？',
        a: `永久免费版开放 ${freeTissueIds.length} 组核心交互模型（肱二头肌、胸大肌、前臂旋前与旋后）及全部 ${tissues.length} 组肌群的训练与康复现场卡（含体表触诊、疼痛信号、1 分钟筛查试验与 3 步处方）。`,
      },
      {
        q: 'AnatoFlow 共覆盖多少组肌群、关节和教学章节？',
        a: `目前完整覆盖 ${tissues.length} 组实时参数化组织与关节复合体，按 15 章系统解剖教学大纲编排，横跨上肢、肩带、髋膝、核心脊柱、踝足绞盘、胸腹膈肌、心肌与肌节微观层。`,
      },
      {
        q: 'Pro 终身版和高校体院优惠码价格是多少？支持离线使用吗？',
        a: `个人 Pro 终身买断价 ¥${planPricing.pro.rmb}（海外 $${planPricing.pro.usd} USD），使用体院/合作优惠码可享 ¥30 减免至 ¥${planPricing.pro.rmb - 30}，5 人拼团价 ¥49/人；同时内置离线 PWA 缓存，手机与平板课堂无网亦可随时演示。`,
      },
    ];
  }

  return [
    {
      q: 'What makes AnatoFlow different from static anatomy atlases or heavy 3D apps?',
      a: `Instead of static textbook plates or heavy 3D downloads, AnatoFlow renders ${tissues.length} deterministic 60 FPS vector rigs in your browser with toggleable origin/insertion pins, force vectors, onion-skin arcs, concentric/eccentric/isometric modes, and ${tissues.length} open Training & Rehab Field Cards.`,
    },
    {
      q: 'Which anatomical rigs and rehab Field Cards are free to use?',
      a: `Three full interactive rigs (Biceps Brachii, Pectoralis Major, and Forearm Pronation & Supination) and all ${tissues.length} Training & Rehab Field Cards (palpation, pain signals, 1-minute screening tests, and 3-step prescriptions) are open for free.`,
    },
    {
      q: 'How many muscles, joints, and chapters are covered in AnatoFlow?',
      a: `AnatoFlow covers ${tissues.length} live parametric tissue and joint-complex rigs organized across a 15-chapter curriculum, spanning skeletal muscles, pivot and ball-and-socket joints, elastic tendons, respiratory/cardiac organs, and the microscopic sarcomere.`,
    },
    {
      q: 'Does AnatoFlow work offline or on mobile devices?',
      a: 'Yes. AnatoFlow ships as an offline-ready Progressive Web App (PWA) with zero external font CDNs and crisp vector rendering on desktop, tablet, and mobile browsers.',
    },
  ];
}

function getTissueFaqs(tissue, lang) {
  const fc = tissue.fieldCard;
  const originText = tissue.origin.map((o) => o[lang]).join('; ');
  const insertionText = tissue.insertion.map((i) => i[lang]).join('; ');
  const actionText = tissue.actions.map((a) => a[lang]).join('; ');
  const painText = fc.painSignals.map((p) => p[lang]).join(' ');
  const rxText = fc.prescriptions
    .map((rx, idx) => `${idx + 1}. ${rx.title[lang]} (${rx.dosage[lang]}): ${rx.cue[lang]}`)
    .join(' ');

  if (lang === 'zh') {
    return [
      {
        q: `${tissue.name.zh}（${tissue.latinName}）的起点与止点在哪里？`,
        a: `起点：${originText}。止点：${insertionText}。`,
      },
      {
        q: `${tissue.name.zh}的主要功能、神经支配与血液供应是什么？`,
        a: `主要功能：${actionText}。神经支配：${tissue.innervation.zh}。血液供应：${tissue.bloodSupply.zh}。`,
      },
      {
        q: `如何体表触诊${tissue.name.zh}？常见的疼痛或代偿信号有哪些？`,
        a: `体表触诊：${fc.palpation.zh} 常见疼痛与代偿信号：${painText}`,
      },
      {
        q: `${tissue.name.zh}的 1 分钟快速筛查试验怎么做？阳性意味着什么？`,
        a: `筛查试验为「${fc.screeningTest.name.zh}」：${fc.screeningTest.procedure.zh} 阳性指征：${fc.screeningTest.positiveSign.zh}`,
      },
      {
        q: `针对${tissue.name.zh}的激活、强化与松解训练处方有哪些？`,
        a: rxText,
      },
    ];
  }

  return [
    {
      q: `What are the origin and insertion of ${tissue.name.en} (${tissue.latinName})?`,
      a: `Origin: ${originText}. Insertion: ${insertionText}.`,
    },
    {
      q: `What are the primary actions, innervation, and blood supply of ${tissue.name.en}?`,
      a: `Primary actions: ${actionText}. Innervation: ${tissue.innervation.en}. Blood supply: ${tissue.bloodSupply.en}.`,
    },
    {
      q: `How do you palpate ${tissue.name.en} and what pain or compensation signals appear?`,
      a: `Palpation: ${fc.palpation.en} Pain & compensation signals: ${painText}`,
    },
    {
      q: `How do you perform the 1-minute screening test for ${tissue.name.en}?`,
      a: `${fc.screeningTest.name.en}: ${fc.screeningTest.procedure.en} Positive sign: ${fc.screeningTest.positiveSign.en}`,
    },
    {
      q: `What are the recommended activation, strength, and release prescriptions for ${tissue.name.en}?`,
      a: rxText,
    },
  ];
}

function buildOffers(planPricing) {
  return [
    { '@type': 'Offer', name: 'Free Plan', price: '0', priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Pro Lifetime (CNY)', price: String(planPricing.pro.rmb), priceCurrency: 'CNY' },
    { '@type': 'Offer', name: 'Pro Lifetime (USD)', price: String(planPricing.pro.usd), priceCurrency: 'USD' },
    { '@type': 'Offer', name: 'Creator 2-Device Plan (CNY)', price: String(planPricing.creator.rmb), priceCurrency: 'CNY' },
    { '@type': 'Offer', name: 'Creator 2-Device Plan (USD)', price: String(planPricing.creator.usd), priceCurrency: 'USD' },
  ];
}

function buildHeadMetaHtml({
  lang,
  title,
  description,
  canonicalUrl,
  enUrl,
  zhUrl,
  ogType,
  ogImageAlt,
  jsonLdObj,
}) {
  const isZh = lang === 'zh';
  const ogImage = isZh ? `${SITE_URL}/og-zh.png` : `${SITE_URL}/og-default.png`;
  const ogLocale = isZh ? 'zh_CN' : 'en_US';
  const ogLocaleAlt = isZh ? 'en_US' : 'zh_CN';

  return `    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
${enUrl ? `    <link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />` : ''}
${zhUrl ? `    <link rel="alternate" hreflang="zh-CN" href="${escapeHtml(zhUrl)}" />` : ''}
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(enUrl || zhUrl)}" />
    <meta property="og:type" content="${escapeHtml(ogType)}" />
    <meta property="og:site_name" content="AnatoFlow · 肌动流" />
    <meta property="og:locale" content="${ogLocale}" />
    <meta property="og:locale:alternate" content="${ogLocaleAlt}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script type="application/ld+json">
${serializeJsonLd(jsonLdObj)}
    </script>`;
}

function buildHomepageRootHtml({ lang, tissues, chapters, freeTissueIds, faqs, examGuides = [] }) {
  const isZh = lang === 'zh';
  const freeSet = new Set(freeTissueIds);
  const altHref = isZh ? '/' : '/zh';
  const altLabel = isZh ? 'English Version' : '切换中文图谱';

  const tissueCardsHtml = tissues
    .map((t) => {
      const href = isZh ? `/zh/anatomy/${t.id}` : `/anatomy/${t.id}`;
      const tier = freeSet.has(t.id)
        ? isZh
          ? '免费开放'
          : 'Free'
        : 'Pro';
      const ch = String(t.chapterId).padStart(2, '0');
      return `          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <div class="flex items-center justify-between gap-2 text-xs text-[#6E6761]">
              <span>Ch.${ch} · ${escapeHtml(getCategoryLabel(t.category, lang))}</span>
              <span>${escapeHtml(tier)}</span>
            </div>
            <h3 class="mt-1.5 text-base font-bold text-[#211D1B]">
              <a href="${href}" class="hover:text-[#BB4D4D]">${escapeHtml(t.name[lang])}</a>
            </h3>
            <p class="font-serif text-xs italic text-[#5E5853]">${escapeHtml(t.latinName)}</p>
            <p class="mt-2 text-sm text-[#5E5853]">${escapeHtml(t.tagline[lang])}</p>
          </article>`;
    })
    .join('\n');

  const chaptersHtml = chapters
    .map((ch) => {
      const href = isZh ? `/zh/anatomy/${ch.featuredTissueId}` : `/anatomy/${ch.featuredTissueId}`;
      return `          <li class="rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] p-3">
            <div class="font-mono text-xs text-[#BB4D4D]">Ch.${escapeHtml(ch.code)} · ${escapeHtml(ch.region[lang])}</div>
            <a href="${href}" class="mt-1 block font-bold text-[#211D1B] hover:text-[#BB4D4D]">${escapeHtml(ch.title[lang])}</a>
            <p class="mt-1 text-xs text-[#5E5853]">${escapeHtml(ch.subtitle[lang])}</p>
          </li>`;
    })
    .join('\n');

  const guidesHtml = examGuides
    .map((g) => {
      const href = `/zh/guides/${encodeURIComponent(g.slug)}`;
      const shortTitle = g.title.split('（')[0];
      return `          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <div class="font-mono text-xs text-[#BB4D4D]">${escapeHtml(g.badge)}</div>
            <h3 class="mt-1 text-sm font-bold text-[#211D1B]">
              <a href="${href}" class="hover:text-[#BB4D4D]">${escapeHtml(shortTitle)}</a>
            </h3>
            <p class="mt-1.5 text-xs text-[#5E5853]">${escapeHtml(g.description)}</p>
          </article>`;
    })
    .join('\n');

  const faqHtml = faqs
    .map(
      (item) => `        <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
          <h3 class="text-base font-bold text-[#211D1B]">${escapeHtml(item.q)}</h3>
          <p class="mt-2 text-sm leading-relaxed text-[#5E5853]">${escapeHtml(item.a)}</p>
        </article>`,
    )
    .join('\n');

  return `<div class="min-h-screen bg-white text-[#211D1B]">
      <header class="border-b border-[#E7E1DD] bg-[#F8F7F6]">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:py-4">
          <a href="${isZh ? '/zh' : '/'}" class="inline-flex min-h-[36px] items-center text-lg font-extrabold tracking-tight text-[#211D1B]">
            <span>Anato<span class="text-[#BB4D4D]">Flow</span>${isZh ? ' · 肌动流' : ''}</span>
          </a>
          <nav aria-label="Primary" class="flex flex-wrap items-center gap-2 text-sm font-semibold sm:gap-4">
            <a href="#studio" class="inline-flex min-h-[36px] items-center text-[#5E5853] hover:text-[#BB4D4D]">${isZh ? '动态工作室' : 'Interactive Studio'}</a>
            <a href="#chapters" class="inline-flex min-h-[36px] items-center text-[#5E5853] hover:text-[#BB4D4D]">${isZh ? '15 章大纲' : '15 Chapters'}</a>
            <a href="#faq" class="inline-flex min-h-[36px] items-center text-[#5E5853] hover:text-[#BB4D4D]">FAQ</a>
            <a href="${altHref}" class="inline-flex min-h-[36px] items-center rounded-full border border-[#E7E1DD] bg-white px-3 text-xs text-[#211D1B]">${altLabel}</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-6xl space-y-12 px-4 py-10">
        <section class="rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-6 sm:p-10">
          <p class="font-mono text-xs font-semibold uppercase tracking-widest text-[#BB4D4D]">
            ${isZh ? '16 组实时参数化模型 · 15 章图谱 · 60 FPS 运动学' : '16 Live Parametric Rigs · 15 Chapters · 60 FPS Kinematics'}
          </p>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
            ${
              isZh
                ? 'AnatoFlow 肌动流 — 实时人体解剖与生物力学图谱'
                : 'AnatoFlow — Living Human Anatomy & Tissue Motion Atlas'
            }
          </h1>
          <p class="mt-4 max-w-3xl text-base leading-relaxed text-[#5E5853]">
            ${
              isZh
                ? '告别死记硬背肌肉起止点与静态平面图谱。在浏览器内以 60 FPS 实时推演骨骼肌向心/离心/等长收缩、关节力矩、起止点锚点与洋葱皮轨迹，并免费查阅全部 16 组肌群的体表触诊、1 分钟筛查试验与康复训练处方。'
                : 'See where muscles start, where they attach, and how human tissues move at 60 FPS. Explore toggleable origin/insertion pins, force vectors, onion-skin motion arcs, and 16 open Training & Rehab Field Cards with 1-minute screening protocols.'
            }
          </p>
        </section>

        <section id="tissues" aria-labelledby="tissues-heading">
          <h2 id="tissues-heading" class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? `全部 ${tissues.length} 组动态解剖与关节复合体` : `All ${tissues.length} Interactive Anatomical Rigs & Field Cards`}
          </h2>
          <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
${tissueCardsHtml}
          </div>
        </section>

        <section id="chapters" aria-labelledby="chapters-heading">
          <h2 id="chapters-heading" class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? `15 章系统解剖教学大纲` : `15-Chapter Structured Curriculum`}
          </h2>
          <ul class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
${chaptersHtml}
          </ul>
        </section>

        <section id="exam-guides" aria-labelledby="exam-guides-heading">
          <h2 id="exam-guides-heading" class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? `${examGuides.length} 篇运动解剖学动作分析与期末考点专题` : `${examGuides.length} Movement Biomechanics & Exam Guides (ZH)`}
          </h2>
          <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
${guidesHtml}
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-heading" class="space-y-3">
          <h2 id="faq-heading" class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? '常见问题（FAQ）' : 'Frequently Asked Questions'}
          </h2>
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
${faqHtml}
          </div>
        </section>
      </main>
      <footer class="border-t border-[#E7E1DD] bg-[#F8F7F6] px-4 py-8 text-xs text-[#5E5853]">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <span class="font-bold text-[#211D1B]">AnatoFlow · 肌动流</span>
            <span class="mx-2 text-[#D5CDC7]">|</span>
            <span>${isZh ? '客服与支持邮箱：' : 'Support: '}<a href="mailto:support@anatoflow.com" class="font-semibold text-[#BB4D4D] hover:underline">support@anatoflow.com</a></span>
          </div>
          <nav aria-label="Legal" class="flex flex-wrap items-center gap-4">
            <a href="/privacy" class="hover:text-[#BB4D4D]">${isZh ? '隐私政策 (Privacy)' : 'Privacy Policy'}</a>
            <a href="/terms" class="hover:text-[#BB4D4D]">${isZh ? '服务条款 (Terms)' : 'Terms of Service'}</a>
            <a href="/refund" class="hover:text-[#BB4D4D]">${isZh ? '7 天退款政策 (Refund)' : 'Refund Policy'}</a>
          </nav>
        </div>
      </footer>
    </div>`;
}

function buildTissueRootHtml({ tissue, lang, chapters, tissues, freeTissueIds, faqs, examGuides = [] }) {
  const isZh = lang === 'zh';
  const isFree = freeTissueIds.includes(tissue.id);
  const chapter = chapters.find((c) => c.id === tissue.chapterId);
  const chCode = String(tissue.chapterId).padStart(2, '0');
  const homeHref = isZh ? '/zh' : '/';
  const altLangHref = isZh ? `/anatomy/${tissue.id}` : `/zh/anatomy/${tissue.id}`;
  const fc = tissue.fieldCard;

  const originList = tissue.origin.map((o) => `<li>${escapeHtml(o[lang])}</li>`).join('\n            ');
  const insertionList = tissue.insertion.map((i) => `<li>${escapeHtml(i[lang])}</li>`).join('\n            ');
  const actionList = tissue.actions.map((a) => `<li>${escapeHtml(a[lang])}</li>`).join('\n            ');
  const painList = fc.painSignals.map((p) => `<li>${escapeHtml(p[lang])}</li>`).join('\n            ');
  const rxList = fc.prescriptions
    .map(
      (rx) => `          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h3 class="font-bold text-[#211D1B]">${escapeHtml(rx.title[lang])}</h3>
            <p class="mt-1 font-mono text-xs text-[#BB4D4D]">${escapeHtml(rx.dosage[lang])}</p>
            <p class="mt-2 text-sm text-[#5E5853]">${escapeHtml(rx.cue[lang])}</p>
          </article>`,
    )
    .join('\n');

  const faqHtml = faqs
    .map(
      (item) => `          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h3 class="text-base font-bold text-[#211D1B]">${escapeHtml(item.q)}</h3>
            <p class="mt-2 text-sm leading-relaxed text-[#5E5853]">${escapeHtml(item.a)}</p>
          </article>`,
    )
    .join('\n');

  const relatedGuides = isZh
    ? examGuides.filter((g) => Array.isArray(g.recommendedTissues) && g.recommendedTissues.includes(tissue.id))
    : [];
  const relatedGuidesHtml = relatedGuides.length
    ? `        <section aria-labelledby="related-guides-heading" class="rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-5 sm:p-6">
          <h2 id="related-guides-heading" class="text-lg font-extrabold text-[#211D1B]">
            涉及「${escapeHtml(tissue.name.zh)}」的期末/考研动作分析专题
          </h2>
          <p class="mt-1 text-xs text-[#5E5853]">直接背诵踩分答题模板、分阶段原动肌表格与易错代偿考点：</p>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
${relatedGuides
  .map(
    (g) => `            <a href="/zh/guides/${encodeURIComponent(g.slug)}" class="rounded-xl border border-[#E7E1DD] bg-white p-4 transition hover:border-[#BB4D4D]">
              <div class="font-mono text-[11px] font-semibold text-[#BB4D4D]">${escapeHtml(g.badge)}</div>
              <div class="mt-1 text-sm font-bold text-[#211D1B]">${escapeHtml(g.title.split('（')[0])} →</div>
              <p class="mt-1.5 text-xs leading-relaxed text-[#5E5853]">${escapeHtml(g.examFormula)}</p>
            </a>`,
  )
  .join('\n')}
          </div>
        </section>

`
    : '';

  const siblingLinks = tissues
    .filter((t) => t.id !== tissue.id)
    .map((t) => {
      const href = isZh ? `/zh/anatomy/${t.id}` : `/anatomy/${t.id}`;
      return `          <a href="${href}" class="rounded-lg border border-[#E7E1DD] bg-white px-3 py-2 text-xs font-semibold text-[#211D1B] hover:border-[#BB4D4D] hover:text-[#BB4D4D]">${escapeHtml(t.name[lang])}</a>`;
    })
    .join('\n');

  return `<div class="min-h-screen bg-white text-[#211D1B]">
      <header class="border-b border-[#E7E1DD] bg-[#F8F7F6]">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:gap-3 sm:py-4">
          <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5E5853]">
            <a href="${homeHref}" class="inline-flex min-h-[36px] items-center font-bold text-[#211D1B] hover:text-[#BB4D4D]">AnatoFlow${isZh ? ' 肌动流' : ''}</a>
            <span>/</span>
            <span>${isZh ? `第 ${chCode} 章` : `Chapter ${chCode}`}${chapter ? `: ${escapeHtml(chapter.title[lang])}` : ''}</span>
            <span>/</span>
            <span class="font-semibold text-[#BB4D4D]">${escapeHtml(tissue.name[lang])}</span>
          </nav>
          <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <a href="${altLangHref}" class="inline-flex min-h-[36px] items-center rounded-full border border-[#E7E1DD] bg-white px-3 text-[#211D1B]">
              ${isZh ? 'English' : '中文版'}
            </a>
            <a href="#studio" class="inline-flex min-h-[36px] items-center rounded-full bg-[#BB4D4D] px-3.5 text-white">
              ${isZh ? '进入 60 FPS 动态工作室' : 'Open Interactive Studio'}
            </a>
          </div>
        </div>
      </header>

      <main class="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <section class="rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-6 sm:p-8">
          <div class="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span class="rounded-full bg-white px-2.5 py-0.5 text-[#5E5853]">Ch.${chCode} · ${escapeHtml(tissue.tissueTypeLabel[lang])}</span>
            <span class="rounded-full bg-[#BB4D4D]/10 px-2.5 py-0.5 font-semibold text-[#BB4D4D]">${
              isFree ? (isZh ? '免费完整交互模型' : 'Free Interactive Rig') : 'Pro Interactive Rig'
            }</span>
            <span class="rounded-full bg-white px-2.5 py-0.5 text-[#2E8B57]">${isZh ? '康复现场卡免费开放' : 'Open Rehab Field Card'}</span>
          </div>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-[#211D1B] sm:text-4xl">
            ${escapeHtml(tissue.name[lang])}
          </h1>
          <p class="mt-1 font-serif text-base italic text-[#5E5853]">${escapeHtml(tissue.latinName)}</p>
          <p class="mt-3 text-base leading-relaxed text-[#211D1B]">${escapeHtml(tissue.tagline[lang])}</p>
        </section>

        <section class="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div class="rounded-xl border border-[#E7E1DD] bg-white p-5">
            <h2 class="text-sm font-bold uppercase tracking-wider text-[#2E66B8]">${isZh ? '起点（Origin）' : 'Origin'}</h2>
            <ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-[#211D1B]">
            ${originList}
            </ul>
          </div>
          <div class="rounded-xl border border-[#E7E1DD] bg-white p-5">
            <h2 class="text-sm font-bold uppercase tracking-wider text-[#2E8B57]">${isZh ? '止点（Insertion）' : 'Insertion'}</h2>
            <ul class="mt-3 list-disc space-y-2 pl-5 text-sm text-[#211D1B]">
            ${insertionList}
            </ul>
          </div>
        </section>

        <section class="rounded-xl border border-[#E7E1DD] bg-white p-6 space-y-4">
          <h2 class="text-xl font-bold text-[#211D1B]">${isZh ? '主要功能、神经血供与协同拮抗' : 'Primary Actions, Neurovascular & Synergy'}</h2>
          <ul class="list-disc space-y-1.5 pl-5 text-sm text-[#211D1B]">
            ${actionList}
          </ul>
          <dl class="grid grid-cols-1 gap-3 border-t border-[#E7E1DD] pt-4 text-sm sm:grid-cols-2">
            <div><dt class="font-bold text-[#211D1B]">${isZh ? '神经支配' : 'Innervation'}</dt><dd class="text-[#5E5853]">${escapeHtml(tissue.innervation[lang])}</dd></div>
            <div><dt class="font-bold text-[#211D1B]">${isZh ? '血液供应' : 'Blood Supply'}</dt><dd class="text-[#5E5853]">${escapeHtml(tissue.bloodSupply[lang])}</dd></div>
            <div><dt class="font-bold text-[#211D1B]">${isZh ? '协同肌' : 'Synergists'}</dt><dd class="text-[#5E5853]">${escapeHtml(tissue.synergists[lang])}</dd></div>
            <div><dt class="font-bold text-[#211D1B]">${isZh ? '拮抗肌' : 'Antagonists'}</dt><dd class="text-[#5E5853]">${escapeHtml(tissue.antagonists[lang])}</dd></div>
          </dl>
          <div class="rounded-lg bg-[#F8F7F6] p-4 text-sm text-[#211D1B]">
            <strong>${isZh ? '力学比喻：' : 'Mechanical Analogy: '}</strong>${escapeHtml(tissue.mechanicalAnalogy[lang])}
          </div>
        </section>

        <section class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h2 class="text-sm font-bold text-[#BB4D4D]">${isZh ? '艺用解剖视角' : 'Artist Perspective'}</h2>
            <p class="mt-2 text-sm text-[#5E5853]">${escapeHtml(tissue.notes.artist[lang])}</p>
          </article>
          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h2 class="text-sm font-bold text-[#2E66B8]">${isZh ? '运动康复与训练视角' : 'Sports & Rehab Perspective'}</h2>
            <p class="mt-2 text-sm text-[#5E5853]">${escapeHtml(tissue.notes.sports[lang])}</p>
          </article>
          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h2 class="text-sm font-bold text-[#2E8B57]">${isZh ? '临床医学视角' : 'Clinical Medicine Perspective'}</h2>
            <p class="mt-2 text-sm text-[#5E5853]">${escapeHtml(tissue.notes.medical[lang])}</p>
          </article>
        </section>

        <section class="rounded-2xl border border-[#E7E1DD] bg-[#F8F7F6] p-6 space-y-6">
          <h2 class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? '训练与康复现场卡（Field Card）：触诊、筛查与处方' : 'Training & Rehab Field Card: Palpation, Screening & Prescriptions'}
          </h2>
          <div>
            <h3 class="font-bold text-[#211D1B]">${isZh ? '体表触诊定位' : 'Surface Palpation'}</h3>
            <p class="mt-1 text-sm text-[#5E5853]">${escapeHtml(fc.palpation[lang])}</p>
          </div>
          <div>
            <h3 class="font-bold text-[#211D1B]">${isZh ? '常见代偿与疼痛信号' : 'Pain & Compensation Signals'}</h3>
            <ul class="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#5E5853]">
            ${painList}
            </ul>
          </div>
          <div class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h3 class="font-bold text-[#BB4D4D]">${isZh ? '1 分钟筛查试验：' : '1-Minute Screening Test: '}${escapeHtml(fc.screeningTest.name[lang])}</h3>
            <p class="mt-2 text-sm text-[#211D1B]"><strong>${isZh ? '操作方法：' : 'Procedure: '}</strong>${escapeHtml(fc.screeningTest.procedure[lang])}</p>
            <p class="mt-1.5 text-sm text-[#5E5853]"><strong>${isZh ? '阳性指征：' : 'Positive Sign: '}</strong>${escapeHtml(fc.screeningTest.positiveSign[lang])}</p>
          </div>
          <div>
            <h3 class="font-bold text-[#211D1B]">${isZh ? '3 步激活、强化与松解处方' : '3-Step Activation, Strength & Release Prescriptions'}</h3>
            <div class="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
${rxList}
            </div>
          </div>
        </section>

        <section id="faq" aria-labelledby="tissue-faq-heading" class="space-y-4">
          <h2 id="tissue-faq-heading" class="text-2xl font-bold text-[#211D1B]">
            ${isZh ? `${tissue.name.zh}常见问题（FAQ）` : `${tissue.name.en} FAQ`}
          </h2>
          <div class="space-y-3">
${faqHtml}
          </div>
        </section>

${relatedGuidesHtml}        <nav aria-label="${isZh ? '其他 15 组肌群与关节导航' : 'Other 15 Anatomical Rigs'}" class="border-t border-[#E7E1DD] pt-6">
          <h2 class="text-sm font-bold uppercase tracking-wider text-[#5E5853]">
            ${isZh ? '探索全部 16 组肌群与关节模型' : 'Explore All 16 Anatomical Rigs'}
          </h2>
          <div class="mt-3 flex flex-wrap gap-2">
            <a href="${homeHref}" class="rounded-lg border border-[#BB4D4D]/40 bg-[#F9ECEC] px-3 py-2 text-xs font-semibold text-[#BB4D4D]">${isZh ? '返回首页图谱' : 'Atlas Home'}</a>
${siblingLinks}
          </div>
        </nav>
      </main>
    </div>`;
}

function buildExamGuideRootHtml({ guide, tissueMap, allGuides }) {
  const phaseRowsHtml = guide.phases
    .map(
      (p) => `              <tr class="border-b border-[#E7E1DD]">
                <td class="px-3 py-2.5 font-bold text-[#211D1B]">${escapeHtml(p.phase)}</td>
                <td class="px-3 py-2.5 text-[#5E5853]">${escapeHtml(p.jointAction)}</td>
                <td class="px-3 py-2.5 text-[#211D1B]">${escapeHtml(p.primeMovers)}</td>
                <td class="px-3 py-2.5 font-mono text-xs text-[#BB4D4D]">${escapeHtml(p.contraction)}</td>
                <td class="px-3 py-2.5 text-xs text-[#5E5853]">${escapeHtml(p.keyCue)}</td>
              </tr>`,
    )
    .join('\n');

  const trapItemsHtml = guide.commonTraps
    .map((trap) => `            <li class="rounded-xl border border-[#BB4D4D]/25 bg-[#F9ECEC]/50 px-4 py-3 text-sm text-[#211D1B]">${escapeHtml(trap)}</li>`)
    .join('\n');

  const tissueButtonsHtml = guide.recommendedTissues
    .map((tid) => {
      const spec = tissueMap[tid];
      if (!spec) return '';
      return `            <a href="/zh/anatomy/${encodeURIComponent(tid)}?ref=seo-guide" class="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-3.5 transition hover:border-[#BB4D4D]">
              <div class="text-sm font-bold text-[#211D1B]">${escapeHtml(spec.name.zh)} →</div>
              <div class="font-serif text-xs italic text-[#6E6761]">${escapeHtml(spec.latinName)}</div>
              <p class="mt-1 text-xs text-[#5E5853]">${escapeHtml(spec.tagline.zh)}</p>
            </a>`;
    })
    .filter(Boolean)
    .join('\n');

  const faqItemsHtml = guide.faqs
    .map(
      (item) => `          <article class="rounded-xl border border-[#E7E1DD] bg-white p-4">
            <h3 class="text-base font-bold text-[#211D1B]">${escapeHtml(item.q)}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-[#5E5853]">${escapeHtml(item.a)}</p>
          </article>`,
    )
    .join('\n');

  const siblingGuidesHtml = allGuides
    .filter((g) => g.slug !== guide.slug)
    .map(
      (g) =>
        `<a href="/zh/guides/${encodeURIComponent(g.slug)}" class="inline-flex min-h-[36px] items-center rounded-lg border border-[#E7E1DD] bg-white px-3 py-1.5 text-xs font-medium text-[#211D1B] hover:border-[#BB4D4D]">${escapeHtml(g.h1.split('（')[0])}</a>`,
    )
    .join('\n          ');

  return `<div class="min-h-screen bg-[#FAF8F5] text-[#211D1B]">
      <header class="border-b border-[#E7E1DD] bg-white/95 px-4 py-2.5 sm:px-6 sm:py-4">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 sm:gap-3">
          <a href="/zh?ref=seo-guide" class="inline-flex min-h-[36px] items-center text-sm font-extrabold tracking-tight text-[#211D1B] sm:text-base"><span>Anato<span class="text-[#BB4D4D]">Flow</span> 肌动流 · 运动解剖专题</span></a>
          <nav class="flex flex-wrap items-center gap-1.5 text-xs font-semibold sm:gap-3">
            <a href="/zh?ref=seo-guide" class="inline-flex min-h-[36px] items-center rounded-full px-2.5 text-[#5E5853] hover:text-[#BB4D4D]">中文首页图谱</a>
            <a href="/zh?ref=seo-guide#exam-quiz" class="inline-flex min-h-[36px] items-center rounded-full border border-[#E7E1DD] bg-white px-3 text-[#211D1B] hover:border-[#BB4D4D]">50 题期末自测</a>
            <a href="/zh/anatomy/biceps-brachii?ref=seo-guide" class="inline-flex min-h-[36px] items-center rounded-full bg-[#BB4D4D] px-3 text-white hover:bg-[#A33D3D]">打开 60fps 动态工作室 →</a>
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6 shadow-sm sm:p-8">
          <span class="font-mono text-xs font-bold uppercase tracking-wider text-[#BB4D4D]">${escapeHtml(guide.badge)}</span>
          <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">${escapeHtml(guide.h1)}</h1>
          <p class="mt-3 text-sm leading-relaxed text-[#5E5853] sm:text-base">${escapeHtml(guide.summary)}</p>
          <div class="mt-4 rounded-xl border border-[#2E8B57]/30 bg-[#EAF6EF] px-4 py-3 text-sm font-bold text-[#1E6B4B]">
            标准答题踩分公式：${escapeHtml(guide.examFormula)}
          </div>
          <div class="mt-5 flex flex-wrap gap-3">
            <a href="/zh?ref=seo-guide#exam-quiz" class="inline-flex min-h-[40px] items-center rounded-full bg-[#BB4D4D] px-5 py-2 text-xs font-bold text-white hover:bg-[#A33D3D]">免费做 50 题期末自测 &amp; 领 A4 速记 PDF →</a>
            <a href="/zh?ref=bsu-wall" class="inline-flex min-h-[40px] items-center rounded-full border border-[#E7E1DD] bg-[#F8F7F6] px-5 py-2 text-xs font-bold text-[#211D1B] hover:border-[#211D1B]">注册秒送 3 天全站 16 组 Pro（校园价 ¥69）</a>
          </div>
        </section>

        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6">
          <h2 class="text-lg font-extrabold text-[#211D1B]">一、分阶段动作分析表（关节运动 · 原动肌 · 收缩形式）</h2>
          <div class="mt-4 overflow-x-auto rounded-xl border border-[#E7E1DD]">
            <table class="w-full border-collapse text-left text-xs sm:text-sm">
              <thead class="bg-[#F8F7F6] text-[#211D1B]">
                <tr>
                  <th class="border-b border-[#E7E1DD] px-3 py-2.5 font-bold">动作阶段</th>
                  <th class="border-b border-[#E7E1DD] px-3 py-2.5 font-bold">关节运动</th>
                  <th class="border-b border-[#E7E1DD] px-3 py-2.5 font-bold">核心原动肌 / 固定肌</th>
                  <th class="border-b border-[#E7E1DD] px-3 py-2.5 font-bold">收缩形式</th>
                  <th class="border-b border-[#E7E1DD] px-3 py-2.5 font-bold">考点精析</th>
                </tr>
              </thead>
              <tbody>
${phaseRowsHtml}
              </tbody>
            </table>
          </div>
        </section>

        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6">
          <h2 class="text-lg font-extrabold text-[#211D1B]">二、考场高发易错点与代偿筛查</h2>
          <ul class="mt-3 space-y-2.5">
${trapItemsHtml}
          </ul>
        </section>

        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6">
          <h2 class="text-lg font-extrabold text-[#211D1B]">三、对应 60 FPS 动态模型直达（实时拖拽起止点与力线）</h2>
          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
${tissueButtonsHtml}
          </div>
        </section>

        <section class="space-y-3">
          <h2 class="text-lg font-extrabold text-[#211D1B]">四、高频真题问答</h2>
${faqItemsHtml}
        </section>

        <nav class="rounded-2xl border border-[#E7E1DD] bg-white p-5">
          <h2 class="text-xs font-bold uppercase tracking-wider text-[#5E5853]">更多运动解剖学高频考点专题</h2>
          <div class="mt-3 flex flex-wrap gap-2">
          ${siblingGuidesHtml}
          </div>
        </nav>
      </main>
    </div>`;
}

const LEGAL_PAGES = [
  {
    slug: 'privacy',
    title: 'Privacy Policy | AnatoFlow · 肌动流',
    description:
      'AnatoFlow (anatoflow.com) Privacy Policy: how account data, purchase entitlements via Creem and Afdian, and support requests at support@anatoflow.com are handled.',
    badge: 'LEGAL · PRIVACY POLICY',
    h1: 'Privacy Policy / 隐私政策',
    updatedDate: '2026-12-17',
    intro:
      'AnatoFlow (“we”, “us”, or “our”) operates the interactive human anatomy and biomechanics learning web application at https://anatoflow.com. This Privacy Policy explains what limited information we collect, how payments are processed securely by Merchant of Record partners, and how you can access or delete your data.',
    sections: [
      {
        heading: '1. Information We Collect / 收集的信息',
        paragraphs: [
          'Account Information: When you register an AnatoFlow account, we collect your email address, chosen display name, optional referral code, and a one-way cryptographic password hash (bcrypt). We never store plaintext passwords.',
          'Entitlement & Order Records: When you unlock a paid plan, we store your plan tier (e.g., 14-Day Exam Pass, Pro Lifetime, Creator), expiration timestamp (if time-limited), and provider transaction reference (order ID) to grant access across sessions.',
          'Local Browser Storage: Essential authentication tokens and UI preferences (such as selected language EN/ZH) are stored locally in your browser so the studio functions reliably offline as a Progressive Web App (PWA).',
        ],
      },
      {
        heading: '2. Payment Processing & Merchant of Record / 支付与第三方结算',
        paragraphs: [
          'International card and digital payments are processed by Creem (creem.io), and CNY domestic payments are processed by Afdian (afdian.com). AnatoFlow never collects, processes, or stores your credit card numbers, CVV codes, or bank account credentials on our servers.',
          'When you initiate checkout, we send only your internal order reference and account identifier/email needed to automatically fulfill your license upon webhook confirmation.',
        ],
      },
      {
        heading: '3. Zero Ad Trackers & Data Sharing / 不出售数据与无广告追踪',
        paragraphs: [
          'We do not sell, rent, or trade your personal information to data brokers or advertisers, and we do not embed third-party behavioral advertising pixels.',
          'Infrastructure providers used strictly to operate the service include Vercel (web hosting and serverless API execution) and Supabase (managed PostgreSQL database for user accounts and order records).',
        ],
      },
      {
        heading: '4. Your Rights, Retention & Contact / 数据删除与联系我们',
        paragraphs: [
          'You may request access to, correction of, or permanent deletion of your AnatoFlow account and associated personal data at any time by emailing support@anatoflow.com from your registered email address. Deletion requests are processed within 7 business days.',
        ],
      },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms of Service | AnatoFlow · 肌动流',
    description:
      'AnatoFlow (anatoflow.com) Terms of Service: license tiers (Free, 14-Day Exam Pass, Pro Lifetime, Creator Commercial), acceptable use, educational disclaimer, and support contact.',
    badge: 'LEGAL · TERMS OF SERVICE',
    h1: 'Terms of Service / 服务条款',
    updatedDate: '2026-12-17',
    intro:
      'By accessing or using AnatoFlow (https://anatoflow.com), including our interactive 60 FPS anatomical rigs, 50-question exam bank, printable study sheets, and paid plans, you agree to these Terms of Service.',
    sections: [
      {
        heading: '1. Digital Products & Transparent Pricing / 产品方案与一次性付费说明',
        paragraphs: [
          'Free Tier ($0): Free access to 3 core interactive rigs, 16 open Training & Rehab Field Cards, the 50-question sports anatomy self-check quiz, and printable A4 study sheets.',
          '14-Day Exam Pass ($9 USD / ¥19 CNY): One-time non-renewing 14-day access to all 16 parametric rigs, all 6 dissection layers, concentric/eccentric/isometric contraction modes, and watermark-free PNG/SVG export.',
          'Pro Lifetime ($39 USD / ¥99 CNY; campus promo ¥69 CNY): One-time lifetime personal license (no recurring subscription fees) for 1 active personal session at a time.',
          'Creator Plan ($99 USD / ¥249 CNY): One-time lifetime commercial license for educators, coaches, and content creators allowing up to 2 simultaneous active devices plus commercial use in classroom presentations, courses, and educational videos.',
        ],
      },
      {
        heading: '2. License Scope & Acceptable Use / 授权范围与使用规范',
        paragraphs: [
          'Your paid license grants a non-transferable right to use AnatoFlow for study, coaching, or (under Creator Plan) commercial educational instruction. Reselling account credentials, automated bulk scraping of rendered assets for competing databases, or bypassing access controls is strictly prohibited.',
        ],
      },
      {
        heading: '3. Educational Disclaimer / 教学用途与非医疗诊断声明',
        paragraphs: [
          'AnatoFlow is strictly an anatomical, kinesiology, and biomechanical educational visualization tool. Content, screening tests, and exercise cues are provided for learning and teaching purposes only and do not constitute medical diagnosis, clinical treatment, or individualized physical therapy advice.',
        ],
      },
      {
        heading: '4. Support & Governing Contact / 客服支持',
        paragraphs: [
          'For licensing questions, classroom group purchases, or technical support, contact us at support@anatoflow.com.',
        ],
      },
    ],
  },
  {
    slug: 'refund',
    title: 'Refund Policy | AnatoFlow · 肌动流',
    description:
      'AnatoFlow 7-day no-questions-asked refund policy for all one-time digital purchases (14-Day Exam Pass, Pro Lifetime, Creator Plan). Contact support@anatoflow.com.',
    badge: 'LEGAL · 7-DAY REFUND POLICY',
    h1: 'Refund Policy / 7 天无理由退款政策',
    updatedDate: '2026-12-17',
    intro:
      'All paid AnatoFlow plans (14-Day Exam Pass, Pro Lifetime, and Creator Plan) are one-time digital purchases with zero automatic renewal. We stand behind our product with a clear 7-day refund guarantee.',
    sections: [
      {
        heading: '1. 7-Day Full Refund Guarantee / 7 天全额退款承诺',
        paragraphs: [
          'Within 7 calendar days of your purchase date, if AnatoFlow does not meet your study, teaching, or workflow expectations for any reason, you are eligible for a full 100% refund — no complicated paperwork required.',
        ],
      },
      {
        heading: '2. How to Request a Refund / 如何申请退款',
        paragraphs: [
          'Send an email to support@anatoflow.com with the subject line "Refund Request" and include: (1) your AnatoFlow registered email address, and (2) your Creem or Afdian order ID (or payment receipt screenshot).',
          'We review and approve eligible requests within 1–3 business days. Refunds are returned directly to your original payment method via our payment partner (Creem or Afdian), typically appearing on your statement within 3–7 business days depending on your card issuer.',
        ],
      },
      {
        heading: '3. License Deactivation After Refund / 退款后权益变更',
        paragraphs: [
          'Once a refund is issued, the associated paid license (Pro or Creator) is deactivated and your account reverts to the Free Forever tier, while keeping your account access to free rigs and Field Cards intact.',
        ],
      },
    ],
  },
  {
    slug: 'delete-account',
    title: 'Account & Data Deletion | AnatoFlow · 肌动流',
    description:
      'How to permanently delete your AnatoFlow account and associated personal data via the Android/Web app or by emailing support@anatoflow.com.',
    badge: 'GOOGLE PLAY & PRIVACY · ACCOUNT DELETION',
    h1: 'Account & Data Deletion / 账号与数据永久注销指南',
    updatedDate: '2026-12-18',
    intro:
      'AnatoFlow users can permanently delete their account and associated data directly inside the AnatoFlow Android app and Web app at any time, or submit a request via email.',
    sections: [
      {
        heading: '1. Self-Service Deletion Inside the App / 应用内自助注销（即时生效）',
        paragraphs: [
          '1) Open AnatoFlow on Android or Web (https://anatoflow.com) and sign in to your account.',
          '2) Tap the "Account / 我的" tab (bottom navigation on mobile) or click your nickname badge in the top-right header to open "My Account / 我的账号".',
          '3) Expand "Delete Account & Personal Data / 注销并永久删除账号", enter your password, and confirm permanent deletion. Your account record is erased immediately.',
        ],
      },
      {
        heading: '2. Email Deletion Request / 无法登录时的邮件注销通道',
        paragraphs: [
          'If you no longer have access to your password, email support@anatoflow.com from your registered email address with the subject "Account Deletion Request". We verify ownership and permanently delete your account within 7 business days.',
        ],
      },
      {
        heading: '3. Data Deleted & Retention Scope / 删除与保留说明',
        paragraphs: [
          'What is permanently deleted: your user profile (email address, nickname, bcrypt password hash), active session tokens, redemption history, order logs tied to your user ID, and referral records.',
          'Payment processor records: Merchant of Record partners (Google Play / Creem / Afdian) may retain statutory financial transaction invoices solely where required by applicable tax law.',
        ],
      },
    ],
  },
];

function buildLegalPageRootHtml(page) {
  const sectionsHtml = page.sections
    .map(
      (sec) => `        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6">
          <h2 class="text-lg font-extrabold text-[#211D1B]">${escapeHtml(sec.heading)}</h2>
          <div class="mt-3 space-y-3 text-sm leading-relaxed text-[#5E5853]">
            ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n            ')}
          </div>
        </section>`,
    )
    .join('\n');

  const legalNavLinks = LEGAL_PAGES.map((item) => {
    const active = item.slug === page.slug;
    return `<a href="/${item.slug}" class="${
      active
        ? 'inline-flex min-h-[36px] items-center rounded-full bg-[#211D1B] px-3 text-white'
        : 'inline-flex min-h-[36px] items-center rounded-full border border-[#E7E1DD] bg-white px-3 text-[#5E5853] hover:border-[#BB4D4D] hover:text-[#BB4D4D]'
    }">${escapeHtml(item.h1.split(' / ')[0])}</a>`;
  }).join('\n            ');

  return `<div class="min-h-screen bg-[#FAF8F5] text-[#211D1B]">
      <header class="border-b border-[#E7E1DD] bg-white/95 px-4 py-2.5 sm:px-6 sm:py-4">
        <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 sm:gap-3">
          <a href="/" class="inline-flex min-h-[36px] items-center text-sm font-extrabold tracking-tight text-[#211D1B] sm:text-base"><span>Anato<span class="text-[#BB4D4D]">Flow</span> · Legal &amp; Compliance</span></a>
          <nav class="flex flex-wrap items-center gap-1.5 text-xs font-semibold sm:gap-2">
            <a href="/" class="inline-flex min-h-[36px] items-center rounded-full px-2.5 text-[#5E5853] hover:text-[#BB4D4D]">English Atlas</a>
            <a href="/zh" class="inline-flex min-h-[36px] items-center rounded-full px-2.5 text-[#5E5853] hover:text-[#BB4D4D]">中文首页</a>
            ${legalNavLinks}
          </nav>
        </div>
      </header>
      <main class="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <section class="rounded-2xl border border-[#E7E1DD] bg-white p-6 shadow-sm sm:p-8">
          <span class="font-mono text-xs font-bold uppercase tracking-wider text-[#BB4D4D]">${escapeHtml(page.badge)}</span>
          <h1 class="mt-2 text-2xl font-extrabold tracking-tight text-[#211D1B] sm:text-3xl">${escapeHtml(page.h1)}</h1>
          <p class="mt-2 font-mono text-xs text-[#6E6761]">Last updated: ${escapeHtml(page.updatedDate)} · Contact: <a href="mailto:support@anatoflow.com" class="font-semibold text-[#BB4D4D] hover:underline">support@anatoflow.com</a></p>
          <p class="mt-4 text-sm leading-relaxed text-[#5E5853] sm:text-base">${escapeHtml(page.intro)}</p>
        </section>
${sectionsHtml}
      </main>
      <footer class="border-t border-[#E7E1DD] bg-white px-4 py-6 text-xs text-[#5E5853] sm:px-6">
        <div class="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <span>© ${new Date().getFullYear()} AnatoFlow · Support: <a href="mailto:support@anatoflow.com" class="font-semibold text-[#BB4D4D] hover:underline">support@anatoflow.com</a></span>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href="/privacy" class="inline-flex min-h-[36px] items-center hover:text-[#BB4D4D]">Privacy Policy</a>
            <a href="/terms" class="inline-flex min-h-[36px] items-center hover:text-[#BB4D4D]">Terms of Service</a>
            <a href="/refund" class="inline-flex min-h-[36px] items-center hover:text-[#BB4D4D]">Refund Policy</a>
            <a href="/delete-account" class="inline-flex min-h-[36px] items-center hover:text-[#BB4D4D]">Account Deletion</a>
          </div>
        </div>
      </footer>
    </div>`;
}

function renderTemplate(templateHtml, { lang, headMetaHtml, rootHtml, stripSpaScript = false }) {
  const htmlLang = lang === 'zh' ? 'zh-CN' : 'en';
  let output = templateHtml.replace(/<html\s+lang="[^"]*"/i, `<html lang="${htmlLang}"`);

  if (stripSpaScript) {
    output = output.replace(/<script\b[^>]*\btype=["']module["'][^>]*>[\s\S]*?<\/script>/gi, '');
  }

  const seoPattern = /<!--\s*SEO_META_START\s*-->[\s\S]*?<!--\s*SEO_META_END\s*-->/;
  if (!seoPattern.test(output)) {
    throw new Error('Missing SEO_META_START/END markers in dist/index.html');
  }
  output = output.replace(
    seoPattern,
    `<!-- SEO_META_START -->\n${headMetaHtml}\n    <!-- SEO_META_END -->`,
  );

  const rootMarkerPattern = /<!--\s*APP_ROOT_START\s*-->[\s\S]*?<!--\s*APP_ROOT_END\s*-->/;
  const fallbackRootPattern = /<div\s+id="root"><\/div>/i;
  if (rootMarkerPattern.test(output)) {
    output = output.replace(
      rootMarkerPattern,
      `<!-- APP_ROOT_START --><div id="root">${rootHtml}</div><!-- APP_ROOT_END -->`,
    );
  } else if (fallbackRootPattern.test(output)) {
    output = output.replace(fallbackRootPattern, `<div id="root">${rootHtml}</div>`);
  } else {
    throw new Error('Could not locate #root container in dist/index.html');
  }

  return output;
}

function collectFilesRecursively(dir) {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function shouldPrecacheAsset(relPosixPath) {
  const lower = relPosixPath.toLowerCase();
  if (lower.endsWith('.js') || lower.endsWith('.css')) return true;
  if (lower.endsWith('.woff2') && lower.includes('-latin-')) return true;
  return false;
}

function syncDistServiceWorkerHash() {
  const swPath = path.join(DIST_DIR, 'sw.js');
  if (!existsSync(swPath)) return null;

  const assetsDir = path.join(DIST_DIR, 'assets');
  const assetFiles = collectFilesRecursively(assetsDir)
    .map((absPath) => ({
      absPath,
      urlPath: '/' + path.relative(DIST_DIR, absPath).split(path.sep).join('/'),
    }))
    .filter(({ urlPath }) => shouldPrecacheAsset(urlPath))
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
    const abs = path.join(DIST_DIR, rel);
    if (existsSync(abs)) {
      hash.update(rel);
      hash.update(readFileSync(abs));
    }
  }
  for (const item of assetFiles) {
    hash.update(item.urlPath);
    hash.update(readFileSync(item.absPath));
  }
  const newBuildHash = hash.digest('hex').slice(0, 12);

  const rawSw = readFileSync(swPath, 'utf8');
  const match = rawSw.match(/const BUILD_HASH = '([a-f0-9]{12})';/);
  if (!match) {
    throw new Error('Could not find 12-char BUILD_HASH token inside dist/sw.js');
  }
  const oldBuildHash = match[1];
  const updatedSw = rawSw.split(oldBuildHash).join(newBuildHash);
  writeFileSync(swPath, updatedSw, 'utf8');
  return { oldBuildHash, newBuildHash };
}

async function main() {
  const distIndexPath = path.join(DIST_DIR, 'index.html');
  if (!existsSync(distIndexPath)) {
    throw new Error('dist/index.html not found. Run vite build first.');
  }

  const templateHtml = readFileSync(distIndexPath, 'utf8');
  const { TISSUES, TISSUE_MAP, CHAPTERS, FREE_TISSUE_IDS, PLAN_PRICING, EXAM_GUIDES } = await loadSourceData();
  const offers = buildOffers(PLAN_PRICING);

  // 1. Render EN homepage -> dist/index.html & ZH homepage -> dist/zh/index.html
  for (const lang of ['en', 'zh']) {
    const isZh = lang === 'zh';
    const canonicalUrl = isZh ? `${SITE_URL}/zh` : `${SITE_URL}/`;
    const title = isZh
      ? 'AnatoFlow 肌动流 — 运动解剖学 60fps 动态图谱·肌肉起止点与50题自测'
      : 'AnatoFlow — 60 FPS Interactive Human Anatomy & Biomechanics Atlas';
    const description = isZh
      ? '16 组实时参数化肌群与关节 60fps 动态模型、15 章图谱、50 题期末自测与 16 份免费康复现场卡：拖一下看清起止点锚点、向心/离心力线与 1 分钟筛查测试。'
      : 'Interactive 60 FPS human anatomy & biomechanics atlas with 16 parametric SVG rigs, 15 chapters, origin-to-insertion vectors, and 16 open Training & Rehab Field Cards.';
    const faqs = getHomepageFaqs(lang, TISSUES, FREE_TISSUE_IDS, PLAN_PRICING);

    const jsonLdObj = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: title,
          alternateName: ['肌动流', 'AnatoFlow 肌动流', 'AnatoFlow Living Anatomy'],
          sameAs: [
            'https://anatoflow.com',
            'https://github.com/computersciencefreshmen/anatoflow-kinesiology-reference',
          ],
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Web',
          url: canonicalUrl,
          inLanguage: isZh ? 'zh-CN' : 'en',
          description,
          offers,
        },
        {
          '@type': 'MedicalWebPage',
          name: title,
          url: canonicalUrl,
          inLanguage: isZh ? 'zh-CN' : 'en',
          description,
          about: {
            '@type': 'AnatomicalStructure',
            name: isZh ? '人体骨骼肌、关节、肌腱与呼吸循环运动系统' : 'Human Musculoskeletal & Cardiorespiratory Motion Systems',
            description,
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
      ],
    };

    const headMetaHtml = buildHeadMetaHtml({
      lang,
      title,
      description,
      canonicalUrl,
      enUrl: `${SITE_URL}/`,
      zhUrl: `${SITE_URL}/zh`,
      ogType: 'website',
      ogImageAlt: title,
      jsonLdObj,
    });

    const rootHtml = buildHomepageRootHtml({
      lang,
      tissues: TISSUES,
      chapters: CHAPTERS,
      freeTissueIds: FREE_TISSUE_IDS,
      faqs,
      examGuides: EXAM_GUIDES,
    });

    const finalHtml = renderTemplate(templateHtml, { lang, headMetaHtml, rootHtml });
    const outPath = isZh ? path.join(DIST_DIR, 'zh', 'index.html') : distIndexPath;
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, finalHtml, 'utf8');
  }

  // 2. Render 32 tissue pages (16 EN + 16 ZH)
  let tissuePagesCount = 0;
  for (const tissue of TISSUES) {
    const chCode = String(tissue.chapterId).padStart(2, '0');
    const enUrl = `${SITE_URL}/anatomy/${tissue.id}`;
    const zhUrl = `${SITE_URL}/zh/anatomy/${tissue.id}`;

    for (const lang of ['en', 'zh']) {
      const isZh = lang === 'zh';
      const canonicalUrl = isZh ? zhUrl : enUrl;
      const title = isZh
        ? `${tissue.name.zh}起止点、功能与神经支配（附60fps动图）| AnatoFlow 肌动流`
        : `${tissue.name.en}: Origin, Insertion, Innervation & 60 FPS Motion | AnatoFlow`;
      const description = isZh
        ? `${tissue.name.zh}（${tissue.latinName}，第${chCode}章）：${tissue.tagline.zh}。含起止点、${tissue.innervation.zh}神经支配、60fps 向心/离心动图、${tissue.fieldCard.screeningTest.name.zh}与3步处方。`
        : `Interactive 60 FPS ${tissue.name.en} (${tissue.latinName}, Ch.${chCode}) atlas: origin, insertion, ${tissue.innervation.en}, actions, ${tissue.fieldCard.screeningTest.name.en} & 3 rehab cues.`;

      const faqs = getTissueFaqs(tissue, lang);
      const structureType = tissue.category === 'skeletal' ? 'Muscle' : 'AnatomicalStructure';

      const jsonLdObj = {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'SoftwareApplication',
            name: isZh
              ? `AnatoFlow 肌动流 — ${tissue.name.zh} 60 FPS 动态模型`
              : `AnatoFlow — ${tissue.name.en} 60 FPS Interactive Rig`,
            alternateName: ['肌动流', 'AnatoFlow 肌动流', 'AnatoFlow Living Anatomy'],
            sameAs: [
              'https://anatoflow.com',
              'https://github.com/computersciencefreshmen/anatoflow-kinesiology-reference',
            ],
            applicationCategory: 'EducationalApplication',
            operatingSystem: 'Web',
            url: canonicalUrl,
            inLanguage: isZh ? 'zh-CN' : 'en',
            description,
            offers,
          },
          {
            '@type': 'MedicalWebPage',
            name: title,
            url: canonicalUrl,
            inLanguage: isZh ? 'zh-CN' : 'en',
            description,
            about: {
              '@type': structureType,
              name: tissue.name[lang],
              alternateName: tissue.latinName,
              description: tissue.tagline[lang],
            },
            breadcrumb: {
              '@type': 'BreadcrumbList',
              itemListElement: [
                {
                  '@type': 'ListItem',
                  position: 1,
                  name: isZh ? 'AnatoFlow 肌动流首页' : 'AnatoFlow Atlas',
                  item: isZh ? `${SITE_URL}/zh` : `${SITE_URL}/`,
                },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: tissue.name[lang],
                  item: canonicalUrl,
                },
              ],
            },
          },
          {
            '@type': 'FAQPage',
            mainEntity: faqs.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
              },
            })),
          },
        ],
      };

      const headMetaHtml = buildHeadMetaHtml({
        lang,
        title,
        description,
        canonicalUrl,
        enUrl,
        zhUrl,
        ogType: 'article',
        ogImageAlt: `${tissue.name[lang]} (${tissue.latinName}) — AnatoFlow`,
        jsonLdObj,
      });

      const rootHtml = buildTissueRootHtml({
        tissue,
        lang,
        chapters: CHAPTERS,
        tissues: TISSUES,
        freeTissueIds: FREE_TISSUE_IDS,
        faqs,
        examGuides: EXAM_GUIDES,
      });

      const finalHtml = renderTemplate(templateHtml, { lang, headMetaHtml, rootHtml });
      const outDir = isZh
        ? path.join(DIST_DIR, 'zh', 'anatomy', tissue.id)
        : path.join(DIST_DIR, 'anatomy', tissue.id);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(path.join(outDir, 'index.html'), finalHtml, 'utf8');
      tissuePagesCount += 1;
    }
  }

  // 3. Render standalone ZH exam guides -> dist/zh/guides/<slug>/index.html
  let guidesCount = 0;
  for (const guide of EXAM_GUIDES) {
    const canonicalUrl = `${SITE_URL}/zh/guides/${guide.slug}`;
    const jsonLdObj = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'LearningResource',
          name: guide.h1,
          headline: guide.h1,
          description: guide.description,
          inLanguage: 'zh-CN',
          url: canonicalUrl,
          educationalLevel: 'Undergraduate Sports Biomechanics & Exercise Anatomy',
          provider: {
            '@type': 'Organization',
            name: 'AnatoFlow · 肌动流',
            url: `${SITE_URL}/zh`,
          },
          isPartOf: {
            '@type': 'WebApplication',
            name: 'AnatoFlow · 肌动流',
            url: `${SITE_URL}/zh`,
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: guide.faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'AnatoFlow 肌动流首页',
              item: `${SITE_URL}/zh`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: '运动解剖期末专题',
              item: `${SITE_URL}/zh/guides/sports-anatomy-exam-cheatsheet`,
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: guide.h1,
              item: canonicalUrl,
            },
          ],
        },
      ],
    };

    const headMetaHtml = buildHeadMetaHtml({
      lang: 'zh',
      title: guide.title,
      description: guide.description,
      canonicalUrl,
      enUrl: '',
      zhUrl: canonicalUrl,
      ogType: 'article',
      ogImageAlt: guide.h1,
      jsonLdObj,
    });

    const rootHtml = buildExamGuideRootHtml({
      guide,
      tissueMap: TISSUE_MAP,
      allGuides: EXAM_GUIDES,
    });

    const finalHtml = renderTemplate(templateHtml, {
      lang: 'zh',
      headMetaHtml,
      rootHtml,
      stripSpaScript: true,
    });

    const outDir = path.join(DIST_DIR, 'zh', 'guides', guide.slug);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, 'index.html'), finalHtml, 'utf8');
    guidesCount += 1;
  }

  // 4. Render 3 standalone legal & compliance pages (/privacy, /terms, /refund)
  let legalCount = 0;
  for (const page of LEGAL_PAGES) {
    const canonicalUrl = `${SITE_URL}/${page.slug}`;
    const jsonLdObj = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: page.title,
      description: page.description,
      url: canonicalUrl,
      inLanguage: 'en',
      publisher: {
        '@type': 'Organization',
        name: 'AnatoFlow',
        url: SITE_URL,
        email: 'support@anatoflow.com',
      },
    };

    const headMetaHtml = buildHeadMetaHtml({
      lang: 'en',
      title: page.title,
      description: page.description,
      canonicalUrl,
      enUrl: canonicalUrl,
      zhUrl: '',
      ogType: 'website',
      ogImageAlt: page.h1,
      jsonLdObj,
    });

    const rootHtml = buildLegalPageRootHtml(page);
    const finalHtml = renderTemplate(templateHtml, {
      lang: 'en',
      headMetaHtml,
      rootHtml,
      stripSpaScript: true,
    });

    const outDir = path.join(DIST_DIR, page.slug);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, 'index.html'), finalHtml, 'utf8');
    legalCount += 1;
  }

  // 5. Re-sync dist/sw.js precache hash after updating dist/index.html
  const swSync = syncDistServiceWorkerHash();
  console.log(
    `Prerendered 2 homepages + ${tissuePagesCount} tissue pages + ${guidesCount} exam guides + ${legalCount} legal pages (${2 + tissuePagesCount + guidesCount + legalCount} total).` +
      (swSync ? ` Synced dist/sw.js precache hash: ${swSync.oldBuildHash} -> ${swSync.newBuildHash}` : ''),
  );
}

main().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
