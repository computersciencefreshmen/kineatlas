import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { TISSUE_MAP } from '../../data/tissues';
import type { LayerState, StageViewMode, TissueId } from '../../types/anatomy';
import { copyPngDataUrlToClipboard } from '../../utils/clipboardImage';
import { PromoPosterGenerator } from '../admin/PromoPosterGenerator';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

interface PartnerVisualStudioProps {
  referralCode: string;
  promoCode: string;
}

type StudioMode = 'clean' | 'promo';

interface CleanVisualPreset {
  id: TissueId;
  label: string;
  badge: string;
  viewMode: StageViewMode;
  phase: number;
  headline: string;
  subtitle: string;
}

const CLEAN_PRESETS: CleanVisualPreset[] = [
  {
    id: 'rotator-cuff',
    label: '肩袖防撞击',
    badge: '小红书高收藏',
    viewMode: 'primary',
    phase: 0.34,
    headline: '为什么一举手就肩峰痛？看懂「肩袖四肌」力学平衡',
    subtitle: '三角肌向上牵拉 vs 冈上/冈下/小圆/肩胛下肌合力下压肱骨头',
  },
  {
    id: 'quadriceps-femoris',
    label: '股四头肌正面(VMO)',
    badge: '深蹲膝痛必备',
    viewMode: 'coronal',
    phase: 0.34,
    headline: '上下楼膝前磨痛？正面直视看清股四头肌与水滴肌 VMO',
    subtitle: '股直肌(AIIS)与股内外侧肌协同轨迹 · 内侧拉稳髌骨防跑偏',
  },
  {
    id: 'hamstrings',
    label: '腘绳肌后正面',
    badge: '短跑拉伤高频',
    viewMode: 'coronal',
    phase: 0.34,
    headline: '腿后拉伤总分不清内外侧？后正面一眼看清起止点',
    subtitle: '外侧股二头肌止腓骨头 vs 内侧半腱/半膜肌止鹅足与胫骨内侧髁',
  },
  {
    id: 'thigh-adductor-lateral',
    label: '大腿内外侧(ITB)',
    badge: '跑步膝破局',
    viewMode: 'primary',
    phase: 0.34,
    headline: '跑5公里膝外侧刺痛？看清髂胫束(ITB)与内收肌拉索',
    subtitle: '阔筋膜张肌移行髂胫束止于 Gerdy 结节 · 别死压膝外侧骨突',
  },
  {
    id: 'scapulothoracic-complex',
    label: '肩胛 2:1 节律',
    badge: '翼状肩纠正',
    viewMode: 'primary',
    phase: 0.42,
    headline: '俯卧撑肩胛翘起？用「2:1 肩肱节律」稳住翼状肩胛',
    subtitle: '前锯肌贴肋 + 上下斜方肌力偶协同完成 180° 上回旋举臂',
  },
  {
    id: 'achilles-tendon',
    label: '跟腱与小腿三头肌',
    badge: '跑跳弹力链',
    viewMode: 'primary',
    phase: 0.34,
    headline: '晨起跟腱僵硬？看清跟腱 2–6 cm 少血供区与弹力回弹',
    subtitle: '腓肠肌跨膝双关节 + 比目鱼肌单关节共同传导跖屈推进力',
  },
];

const CLEAN_LAYERS: LayerState = {
  originInsertion: true,
  vectors: true,
  onionSkin: false,
  simplifiedForm: false,
  deepLayer: false,
  labels: true,
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Character-by-character CJK-safe line wrapper for HTML Canvas.
 */
function wrapTextCjk(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let current = '';

  for (const ch of text) {
    const candidate = current + ch;
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current);
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] =
          last.length > 1 ? `${last.slice(0, last.length - 1)}…` : `${last}…`;
        return lines;
      }
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function serializeStageSvg(svg: SVGSVGElement, width: number, height: number): string {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', '0 0 600 480');
  }
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', '0');
  bgRect.setAttribute('y', '0');
  bgRect.setAttribute('width', '600');
  bgRect.setAttribute('height', '480');
  bgRect.setAttribute('fill', '#FFFFFF');
  clone.insertBefore(bgRect, clone.firstChild);

  return new XMLSerializer().serializeToString(clone);
}

export function PartnerVisualStudio({
  referralCode,
  promoCode,
}: PartnerVisualStudioProps) {
  const [studioMode, setStudioMode] = useState<StudioMode>('clean');
  const [selectedPresetId, setSelectedPresetId] = useState<TissueId>('rotator-cuff');
  const [rendering, setRendering] = useState(false);
  const [cleanDataUrl, setCleanDataUrl] = useState<string | null>(null);
  const [copiedClean, setCopiedClean] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);

  const activePreset = useMemo(
    () => CLEAN_PRESETS.find((item) => item.id === selectedPresetId) || CLEAN_PRESETS[0],
    [selectedPresetId],
  );

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    window.setTimeout(() => {
      setFeedbackMsg((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  }, []);

  const renderCleanVisual = useCallback(async () => {
    if (studioMode !== 'clean') return;
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const tissue = TISSUE_MAP[activePreset.id];
    if (!tissue) return;

    setRendering(true);
    let svgUrl: string | null = null;

    try {
      const serialized = serializeStageSvg(svgEl, 860, 688);
      const svgBlob = new Blob([serialized], {
        type: 'image/svg+xml;charset=utf-8',
      });
      svgUrl = URL.createObjectURL(svgBlob);

      const specimenImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('SVG 渲染失败'));
        img.src = svgUrl as string;
      });

      const W = 1080;
      const H = 1440;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D 上下文初始化失败');
      }

      const fontSans =
        '"Plus Jakarta Sans", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      const fontMono =
        '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

      // 1. Warm academic paper background + blueprint grid
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = '#EAE3DC';
      ctx.lineWidth = 1;
      for (let gx = 48; gx < W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 48; gy < H; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Top accent stripe
      ctx.fillStyle = '#BB4D4D';
      ctx.fillRect(0, 0, W, 12);

      // 2. Clean header pill + subtle brand signature (no prices/QR)
      ctx.fillStyle = '#F9ECEC';
      drawRoundedRect(ctx, 60, 52, 268, 42, 21);
      ctx.fill();
      ctx.strokeStyle = 'rgba(187, 77, 77, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#BB4D4D';
      ctx.font = `700 20px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('运动解剖 · 实时力学图解', 82, 74);

      ctx.fillStyle = '#8E8781';
      ctx.font = `600 20px ${fontSans}`;
      ctx.textAlign = 'right';
      ctx.fillText('AnatoFlow 肌动流', W - 60, 74);
      ctx.textAlign = 'left';

      // 3. Punchy 2-line pain-point headline + subtitle
      ctx.fillStyle = '#211D1B';
      ctx.font = `800 44px ${fontSans}`;
      ctx.textBaseline = 'top';
      const headLines = wrapTextCjk(ctx, activePreset.headline, W - 120, 2);
      headLines.forEach((line, idx) => {
        ctx.fillText(line, 60, 118 + idx * 56);
      });

      const subTop = 118 + headLines.length * 56 + 10;
      ctx.fillStyle = '#5E5853';
      ctx.font = `500 24px ${fontSans}`;
      const subLines = wrapTextCjk(ctx, activePreset.subtitle, W - 120, 2);
      subLines.forEach((line, idx) => {
        ctx.fillText(line, 60, subTop + idx * 34);
      });

      // 4. Framed Anatomy Stage Card
      const cardX = 60;
      const cardY = 296;
      const cardW = W - 120;
      const cardH = 748;

      ctx.fillStyle = 'rgba(33, 29, 27, 0.06)';
      drawRoundedRect(ctx, cardX + 4, cardY + 8, cardW, cardH, 24);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
      ctx.fill();
      ctx.strokeStyle = '#E2DBD5';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Stage header bar
      ctx.fillStyle = '#F8F6F4';
      drawRoundedRect(ctx, cardX + 2, cardY + 2, cardW - 4, 64, 22);
      ctx.fill();
      ctx.fillStyle = '#F8F6F4';
      ctx.fillRect(cardX + 2, cardY + 42, cardW - 4, 24);
      ctx.strokeStyle = '#EFE9E3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cardX, cardY + 66);
      ctx.lineTo(cardX + cardW, cardY + 66);
      ctx.stroke();

      ctx.fillStyle = '#211D1B';
      ctx.font = `800 28px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(tissue.name.zh, cardX + 28, cardY + 35);

      ctx.fillStyle = '#8E8781';
      ctx.font = `italic 20px Georgia, serif`;
      ctx.fillText(tissue.latinName, cardX + 360, cardY + 35, 310);

      // Color legend dots on right
      const legendItems = [
        { label: '起点', color: '#2E6295' },
        { label: '力线', color: '#BB4D4D' },
        { label: '止点', color: '#2E8B57' },
      ];
      let lx = cardX + cardW - 24;
      for (let i = legendItems.length - 1; i >= 0; i -= 1) {
        const item = legendItems[i];
        ctx.font = `600 18px ${fontSans}`;
        const tw = ctx.measureText(item.label).width;
        lx -= tw;
        ctx.fillStyle = '#5E5853';
        ctx.fillText(item.label, lx, cardY + 35);
        lx -= 18;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(lx, cardY + 35, 5.5, 0, Math.PI * 2);
        ctx.fill();
        lx -= 18;
      }

      // Specimen SVG drawing centered inside stage
      const svgAreaX = cardX + 44;
      const svgAreaY = cardY + 76;
      const svgAreaW = cardW - 88;
      const svgAreaH = cardH - 96;
      const aspect = 600 / 480;
      let drawW = svgAreaW;
      let drawH = drawW / aspect;
      if (drawH > svgAreaH) {
        drawH = svgAreaH;
        drawW = drawH * aspect;
      }
      const drawX = svgAreaX + (svgAreaW - drawW) / 2;
      const drawY = svgAreaY + (svgAreaH - drawH) / 2;
      ctx.drawImage(specimenImg, drawX, drawY, drawW, drawH);

      // 5. Structured Field Card takeaways (1-Min Screening + Core Prescription)
      const noteY = cardY + cardH + 28;
      const noteH = 266;
      const colGap = 20;
      const colW = (cardW - colGap) / 2;

      const screening = tissue.fieldCard.screeningTest;
      const rx = tissue.fieldCard.prescriptions[0];

      // Left box: 1-min screening
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, cardX, noteY, colW, noteH, 20);
      ctx.fill();
      ctx.strokeStyle = '#E2DBD5';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#F9ECEC';
      drawRoundedRect(ctx, cardX + 20, noteY + 20, 140, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#BB4D4D';
      ctx.font = `700 17px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('1 分钟自测筛查', cardX + 34, noteY + 36);

      ctx.fillStyle = '#211D1B';
      ctx.font = `800 22px ${fontSans}`;
      ctx.textBaseline = 'top';
      const screenTitleLines = wrapTextCjk(ctx, screening.name.zh, colW - 40, 2);
      screenTitleLines.forEach((line, idx) => {
        ctx.fillText(line, cardX + 20, noteY + 66 + idx * 28);
      });

      const screenBodyTop = noteY + 66 + screenTitleLines.length * 28 + 10;
      ctx.fillStyle = '#5E5853';
      ctx.font = `500 19px ${fontSans}`;
      const screenBodyLines = wrapTextCjk(
        ctx,
        screening.positiveSign.zh || screening.procedure.zh,
        colW - 40,
        4,
      );
      screenBodyLines.forEach((line, idx) => {
        ctx.fillText(line, cardX + 20, screenBodyTop + idx * 27);
      });

      // Right box: Core Prescription
      const rxX = cardX + colW + colGap;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, rxX, noteY, colW, noteH, 20);
      ctx.fill();
      ctx.strokeStyle = '#E2DBD5';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#EDF8F2';
      drawRoundedRect(ctx, rxX + 20, noteY + 20, 140, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#1E6B4B';
      ctx.font = `700 17px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('核心激活处方', rxX + 38, noteY + 36);

      ctx.fillStyle = '#211D1B';
      ctx.font = `800 22px ${fontSans}`;
      ctx.textBaseline = 'top';
      const rxTitleLines = wrapTextCjk(
        ctx,
        `${rx.title.zh} · ${rx.dosage.zh}`,
        colW - 40,
        2,
      );
      rxTitleLines.forEach((line, idx) => {
        ctx.fillText(line, rxX + 20, noteY + 66 + idx * 28);
      });

      const rxBodyTop = noteY + 66 + rxTitleLines.length * 28 + 10;
      ctx.fillStyle = '#5E5853';
      ctx.font = `500 19px ${fontSans}`;
      const rxCueLines = wrapTextCjk(ctx, rx.cue.zh, colW - 40, 4);
      rxCueLines.forEach((line, idx) => {
        ctx.fillText(line, rxX + 20, rxBodyTop + idx * 27);
      });

      // 6. Clean minimalist footer (zero hard-sell price/QR clutter)
      const footY = noteY + noteH + 30;
      ctx.strokeStyle = '#E7E1DD';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(60, footY);
      ctx.lineTo(W - 60, footY);
      ctx.stroke();

      ctx.fillStyle = '#5E5853';
      ctx.font = `700 22px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'AnatoFlow 肌动流 · 浏览器打开即用的随身动态解剖小手册',
        60,
        footY + 38,
      );

      ctx.fillStyle = '#8E8781';
      ctx.font = `600 20px ${fontMono}`;
      ctx.textAlign = 'right';
      ctx.fillText('anatoflow.com', W - 60, footY + 38);
      ctx.textAlign = 'left';

      setCleanDataUrl(canvas.toDataURL('image/png'));
    } catch (err) {
      notify('error', err instanceof Error ? err.message : '生成干货配图失败');
    } finally {
      if (svgUrl) URL.revokeObjectURL(svgUrl);
      setRendering(false);
    }
  }, [activePreset, notify, studioMode]);

  useEffect(() => {
    if (studioMode !== 'clean') return;
    const timer = window.setTimeout(() => {
      void renderCleanVisual();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [renderCleanVisual, studioMode]);

  const handleCopyCleanImage = async () => {
    if (!cleanDataUrl) return;
    const res = await copyPngDataUrlToClipboard(cleanDataUrl);
    if (res.ok) {
      setCopiedClean(true);
      window.setTimeout(() => setCopiedClean(false), 2000);
      notify('success', '已复制图片到剪贴板，切到微信或小红书直接粘贴即可');
    } else {
      notify('error', res.error || '复制图片失败，请长按保存或点下载 PNG');
    }
  };

  const handleDownloadCleanImage = () => {
    if (!cleanDataUrl) return;
    const link = document.createElement('a');
    link.href = cleanDataUrl;
    link.download = `anatoflow-card-${activePreset.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify('success', `已下载高清干货配图：${activePreset.label}`);
  };

  return (
    <section className="rounded-3xl border border-[#E7E1DD] bg-white p-5 shadow-sm sm:p-6">
      {/* Offscreen stage for clean knowledge-card rasterization */}
      {studioMode === 'clean' && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-9999px',
            top: '-9999px',
            width: '600px',
            height: '480px',
            pointerEvents: 'none',
          }}
        >
          <TissueStageRenderer
            svgRef={svgRef}
            tissueId={activePreset.id}
            phase={activePreset.phase}
            mode="concentric"
            viewMode={activePreset.viewMode}
            layers={CLEAN_LAYERS}
            lang="zh"
          />
        </div>
      )}

      {/* Mode Switch Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E1DD] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#BB4D4D]">
            <Sparkles className="h-3 w-3" />
            <span>READY-TO-POST VISUAL STUDIO</span>
          </div>
          <h2 className="mt-0.5 text-lg font-extrabold text-[#211D1B]">
            配图与海报（点击直接复制图片或下载）
          </h2>
          <p className="mt-0.5 text-xs text-[#5E5853]">
            发小红书 / 校园墙推荐用<strong>「纯净干货配图」</strong>（无硬广价格和二维码，防限流防反感）；微信群直接收口再切「带专属码推广海报」。
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[#E7E1DD] bg-[#FAF8F5] p-1">
          <button
            type="button"
            onClick={() => setStudioMode('clean')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              studioMode === 'clean'
                ? 'bg-[#211D1B] text-white shadow-sm'
                : 'text-[#5E5853] hover:text-[#211D1B]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>纯净干货配图（零硬广）</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('promo')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              studioMode === 'promo'
                ? 'bg-[#BB4D4D] text-white shadow-sm'
                : 'text-[#5E5853] hover:text-[#211D1B]'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>带专属码推广海报</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-medium ${
            feedbackMsg.type === 'success'
              ? 'border-[#2E7D5B]/30 bg-[#EDF8F2] text-[#1E6B4B]'
              : 'border-[#BB4D4D]/30 bg-[#F9ECEC] text-[#A33D3D]'
          }`}
        >
          {feedbackMsg.text}
        </div>
      )}

      {studioMode === 'clean' ? (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left selector + actions */}
          <div className="space-y-4 lg:col-span-7">
            <div>
              <div className="mb-2 text-xs font-semibold text-[#5E5853]">
                选择要生成的解剖痛点配图（共 6 张，自动带体表筛查 + 激活处方）：
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {CLEAN_PRESETS.map((preset) => {
                  const active = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        active
                          ? 'border-[#BB4D4D] bg-[#F9ECEC]/60'
                          : 'border-[#E7E1DD] bg-[#FAF8F5] hover:border-[#211D1B]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#211D1B]">
                          {preset.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            active
                              ? 'bg-[#BB4D4D] text-white'
                              : 'bg-white text-[#5E5853]'
                          }`}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <div className="mt-1 line-clamp-1 text-[11px] text-[#5E5853]">
                        {preset.headline}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] p-4 text-xs text-[#5E5853]">
              <strong className="text-[#211D1B]">怎么发最容易爆？</strong>
              发小红书或北体校园墙时，点下方「一键复制图片」直接粘贴发 1–2 张这种无广告知识卡，再配一条「真人内测/朋友提意见」短文案。手机用户也可直接<strong>长按右侧图片</strong>保存到相册。
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyCleanImage()}
                disabled={!cleanDataUrl || rendering}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
                  copiedClean
                    ? 'bg-[#1E6B4B] text-white'
                    : 'bg-[#BB4D4D] text-white shadow-sm hover:bg-[#A33D3D]'
                }`}
              >
                {copiedClean ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copiedClean ? '已复制到剪贴板！直接去粘贴' : '一键复制图片（直接粘贴到微信/小红书）'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCleanImage}
                disabled={!cleanDataUrl || rendering}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-4 py-2.5 text-xs font-bold text-[#211D1B] transition hover:border-[#211D1B]/40 disabled:opacity-50"
              >
                {rendering ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>下载高清 PNG (1080×1440)</span>
              </button>
            </div>
          </div>

          {/* Right live 3:4 preview */}
          <div className="lg:col-span-5">
            <div className="mx-auto max-w-[320px] overflow-hidden rounded-2xl border border-[#E7E1DD] bg-[#FAF8F5] shadow-[0_12px_30px_rgba(33,29,27,0.08)]">
              <div className="flex items-center justify-between border-b border-[#E7E1DD] bg-white px-3.5 py-2 font-mono text-[10px] text-[#5E5853]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <ImageIcon className="h-3 w-3 text-[#BB4D4D]" />
                  纯净干货卡预览（可长按保存）
                </span>
                <span>{rendering ? '生成中…' : '1080 × 1440'}</span>
              </div>
              <div className="relative aspect-[3/4] w-full bg-[#FAF8F5]">
                {cleanDataUrl ? (
                  <img
                    src={cleanDataUrl}
                    alt={`AnatoFlow 干货配图 - ${activePreset.label}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-[#8E8781]">
                    正在合成高清知识卡…
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <PromoPosterGenerator
            defaultRefCode={referralCode}
            defaultDiscountCode={promoCode}
            onNotify={notify}
          />
        </div>
      )}
    </section>
  );
}
