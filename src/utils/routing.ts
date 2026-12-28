import { TISSUE_MAP } from '../data/tissues';
import type { Lang, TissueId } from '../types/anatomy';

export const SITE_URL = 'https://anatoflow.com';
export const DEFAULT_TISSUE_ID: TissueId = 'biceps-brachii';

export interface ParsedRoute {
  tissueId: TissueId;
  lang: Lang;
  isTissueRoute: boolean;
}

function isValidTissueId(value: string): value is TissueId {
  return Object.prototype.hasOwnProperty.call(TISSUE_MAP, value);
}

export function parseRoute(
  pathname: string,
  search: string,
  navigatorLang?: string,
): ParsedRoute {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const langParam = params.get('lang');
  const refParam = params.get('ref');

  let pathLang: Lang | null = null;
  let tissueId: TissueId = DEFAULT_TISSUE_ID;
  let isTissueRoute = false;

  const zhTissueMatch = normalizedPath.match(/^\/zh\/anatomy\/([^/]+)$/);
  const enTissueMatch = normalizedPath.match(/^\/anatomy\/([^/]+)$/);

  if (zhTissueMatch) {
    pathLang = 'zh';
    const candidate = decodeURIComponent(zhTissueMatch[1]);
    if (isValidTissueId(candidate)) {
      tissueId = candidate;
      isTissueRoute = true;
    }
  } else if (enTissueMatch) {
    pathLang = 'en';
    const candidate = decodeURIComponent(enTissueMatch[1]);
    if (isValidTissueId(candidate)) {
      tissueId = candidate;
      isTissueRoute = true;
    }
  } else if (normalizedPath === '/zh') {
    pathLang = 'zh';
  }

  let lang: Lang;
  if (langParam === 'zh' || langParam === 'en') {
    lang = langParam;
  } else if (pathLang !== null) {
    lang = pathLang;
  } else if (refParam && refParam.toLowerCase().startsWith('bsu')) {
    lang = 'zh';
  } else if (navigatorLang && navigatorLang.toLowerCase().startsWith('zh')) {
    lang = 'zh';
  } else {
    lang = 'en';
  }

  return { tissueId, lang, isTissueRoute };
}

export function buildRoutePath(
  tissueId: TissueId | null,
  lang: Lang,
  isTissueRoute: boolean,
): string {
  if (isTissueRoute && tissueId) {
    return lang === 'zh' ? `/zh/anatomy/${tissueId}` : `/anatomy/${tissueId}`;
  }
  return lang === 'zh' ? '/zh' : '/';
}

export function getRouteMetadata(
  tissueId: TissueId,
  lang: Lang,
  isTissueRoute: boolean,
): {
  htmlLang: 'en' | 'zh-CN';
  title: string;
  description: string;
  canonicalUrl: string;
} {
  const isZh = lang === 'zh';
  const htmlLang = isZh ? 'zh-CN' : 'en';

  if (isTissueRoute) {
    const tissue = TISSUE_MAP[tissueId];
    const chCode = String(tissue.chapterId).padStart(2, '0');
    const canonicalUrl = `${SITE_URL}${buildRoutePath(tissueId, lang, true)}`;
    const title = isZh
      ? `${tissue.name.zh}起止点、功能与神经支配（附60fps动图）| AnatoFlow 肌动流`
      : `${tissue.name.en}: Origin, Insertion, Innervation & 60 FPS Motion | AnatoFlow`;
    const description = isZh
      ? `${tissue.name.zh}（${tissue.latinName}，第${chCode}章）：${tissue.tagline.zh}。含起止点、${tissue.innervation.zh}神经支配、60fps 向心/离心动图、${tissue.fieldCard.screeningTest.name.zh}与3步处方。`
      : `Interactive 60 FPS ${tissue.name.en} (${tissue.latinName}, Ch.${chCode}) atlas: origin, insertion, ${tissue.innervation.en}, actions, ${tissue.fieldCard.screeningTest.name.en} & 3 rehab cues.`;
    return { htmlLang, title, description, canonicalUrl };
  }

  return {
    htmlLang,
    title: isZh
      ? 'AnatoFlow 肌动流 — 运动解剖学 60fps 动态图谱·肌肉起止点与50题自测'
      : 'AnatoFlow — 60 FPS Interactive Human Anatomy & Biomechanics Atlas',
    description: isZh
      ? '16 组实时参数化肌群与关节 60fps 动态模型、15 章图谱、50 题期末自测与 16 份免费康复现场卡：拖一下看清起止点锚点、向心/离心力线与 1 分钟筛查测试。'
      : 'Interactive 60 FPS human anatomy & biomechanics atlas with 16 parametric SVG rigs, 15 chapters, origin-to-insertion vectors, and 16 open Training & Rehab Field Cards.',
    canonicalUrl: `${SITE_URL}${buildRoutePath(null, lang, false)}`,
  };
}
