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
import QRCode from 'qrcode';
import { TISSUE_MAP } from '../../data/tissues';
import type { LayerState, TissueId } from '../../types/anatomy';
import { copyPngDataUrlToClipboard } from '../../utils/clipboardImage';
import { TissueStageRenderer } from '../animations/TissueStageRenderer';

export interface PromoPosterGeneratorProps {
  defaultRefCode: string;
  defaultDiscountCode?: string;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}

type PosterRigId =
  | 'scapulothoracic-complex'
  | 'rotator-cuff'
  | 'hip-joint-complex'
  | 'ankle-joint-complex'
  | 'quadriceps-femoris'
  | 'biceps-brachii';

const POSTER_RIG_OPTIONS: Array<{
  id: PosterRigId;
  label: string;
  badge: string;
}> = [
  { id: 'scapulothoracic-complex', label: '肩胛胸壁复合体', badge: '2:1 肩肱节律' },
  { id: 'rotator-cuff', label: '肩袖肌群（4肌协同）', badge: '防肩峰撞击' },
  { id: 'hip-joint-complex', label: '髋关节复合体', badge: '臀中肌稳骨盆' },
  { id: 'ankle-joint-complex', label: '踝关节复合体', badge: '防崴脚力学' },
  { id: 'quadriceps-femoris', label: '股四头肌（正面直视）', badge: 'VMO 护膝' },
  { id: 'biceps-brachii', label: '肱二头肌（免费试玩）', badge: '经典入门' },
];

const POSTER_LAYERS: LayerState = {
  originInsertion: true,
  vectors: true,
  onionSkin: true,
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

function triggerFileDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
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

export function PromoPosterGenerator({
  defaultRefCode,
  defaultDiscountCode = 'BSU2026',
  onNotify,
}: PromoPosterGeneratorProps) {
  const [refCode, setRefCode] = useState(defaultRefCode || 'bsu-fjh');
  const [discountCode, setDiscountCode] = useState(defaultDiscountCode);
  const [campusTag, setCampusTag] = useState('北体大 · 运动解剖与康复实践小手册');
  const [selectedRig, setSelectedRig] = useState<PosterRigId>('scapulothoracic-complex');

  const [rendering, setRendering] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedPoster, setCopiedPoster] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (defaultRefCode) {
      setRefCode(defaultRefCode);
    }
  }, [defaultRefCode]);

  const cleanRef = refCode.trim();
  const cleanDiscount = discountCode.trim().toUpperCase();
  const cleanCampusTag = campusTag.trim() || 'AnatoFlow · 随身动态解剖实践小手册';

  const targetUrl = useMemo(() => {
    return cleanRef
      ? `https://anatoflow.com/?ref=${encodeURIComponent(cleanRef)}`
      : 'https://anatoflow.com';
  }, [cleanRef]);

  const activeSpec = TISSUE_MAP[selectedRig as TissueId];

  const renderPosterAndQr = useCallback(async () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    setRendering(true);
    let svgUrl: string | null = null;

    try {
      const standaloneQr = await QRCode.toDataURL(targetUrl, {
        width: 600,
        margin: 3,
        errorCorrectionLevel: 'M',
        color: { dark: '#1F1B18', light: '#FFFFFF' },
      });
      setQrDataUrl(standaloneQr);

      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, targetUrl, {
        width: 224,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: '#1F1B18', light: '#FFFFFF' },
      });

      const serialized = serializeStageSvg(svgEl, 780, 624);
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

      // 1. Bright Warm-White Medical Paper Background
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, W, H);

      // Subtle Blueprint Grid Lines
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

      // Top Crimson Accent Bar
      ctx.fillStyle = '#BB4D4D';
      ctx.fillRect(0, 0, W, 14);

      // 2. Brand Header + Campus Pill
      ctx.fillStyle = '#BB4D4D';
      drawRoundedRect(ctx, 60, 56, 46, 46, 12);
      ctx.fill();

      // Simple vector cross-joint glyph inside logo box
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(74, 88);
      ctx.lineTo(83, 69);
      ctx.lineTo(93, 88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(83, 79, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.fillStyle = '#211D1B';
      ctx.font = `800 32px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('AnatoFlow · 肌动流', 120, 79);

      // Right Campus Tag Pill
      ctx.font = `700 20px ${fontSans}`;
      const tagText = cleanCampusTag.slice(0, 26);
      const tagWidth = Math.min(480, Math.max(220, ctx.measureText(tagText).width + 44));
      const tagX = W - 60 - tagWidth;
      ctx.fillStyle = '#F9ECEC';
      drawRoundedRect(ctx, tagX, 57, tagWidth, 44, 22);
      ctx.fill();
      ctx.strokeStyle = 'rgba(187, 77, 77, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#BB4D4D';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, tagX + tagWidth / 2, 80, tagWidth - 28);
      ctx.textAlign = 'left';

      // 3. Bold Headline & Subheadline
      ctx.fillStyle = '#211D1B';
      ctx.font = `800 50px ${fontSans}`;
      ctx.textBaseline = 'top';
      ctx.fillText('随身动态解剖与康复实践小手册', 60, 124);

      ctx.fillStyle = '#5E5853';
      ctx.font = `600 23px ${fontSans}`;
      ctx.fillText(
        '16组实时力学动图 · 体表触诊 · 代偿信号 · 1分钟筛查 · 激活强化处方',
        60,
        192,
      );

      // 4. Center White Specimen Card (x=60, y=245, w=960, h=640)
      const cardX = 60;
      const cardY = 245;
      const cardW = 960;
      const cardH = 640;

      ctx.save();
      ctx.shadowColor = 'rgba(33, 29, 27, 0.08)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = '#E2DAD2';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
      ctx.stroke();

      // Specimen Header Strip inside card
      ctx.fillStyle = '#F8F7F6';
      drawRoundedRect(ctx, cardX + 2, cardY + 2, cardW - 4, 70, 22);
      ctx.fill();
      ctx.fillRect(cardX + 2, cardY + 46, cardW - 4, 26);

      ctx.strokeStyle = '#EAE3DC';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cardX, cardY + 72);
      ctx.lineTo(cardX + cardW, cardY + 72);
      ctx.stroke();

      const rigTitle = activeSpec?.name.zh ?? '肩胛胸壁复合体';
      const rigLatin = activeSpec?.latinName ?? 'Articulatio scapulothoracica';
      ctx.fillStyle = '#211D1B';
      ctx.font = `800 26px ${fontSans}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(rigTitle, cardX + 28, cardY + 36);

      const titleWidth = ctx.measureText(rigTitle).width;
      ctx.fillStyle = '#6E6761';
      ctx.font = `italic 19px "Newsreader", Georgia, serif`;
      ctx.fillText(rigLatin, cardX + 42 + titleWidth, cardY + 37);

      // Legend Dots on Right of Card Header
      const legends = [
        { label: '起点', color: '#2E66B8' },
        { label: '力线', color: '#BB4D4D' },
        { label: '止点', color: '#2E8B57' },
        { label: '肌腱', color: '#C99A49' },
      ];
      let lx = cardX + cardW - 28;
      ctx.font = `600 18px ${fontSans}`;
      for (let i = legends.length - 1; i >= 0; i -= 1) {
        const item = legends[i];
        const tw = ctx.measureText(item.label).width;
        lx -= tw;
        ctx.fillStyle = '#5E5853';
        ctx.fillText(item.label, lx, cardY + 36);
        lx -= 16;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(lx, cardY + 36, 6, 0, Math.PI * 2);
        ctx.fill();
        lx -= 18;
      }

      // Draw Rasterized SVG Centered inside Card Body
      const svgDrawW = 690;
      const svgDrawH = 552;
      const svgDrawX = cardX + (cardW - svgDrawW) / 2;
      const svgDrawY = cardY + 78 + (cardH - 86 - svgDrawH) / 2;
      ctx.drawImage(specimenImg, svgDrawX, svgDrawY, svgDrawW, svgDrawH);

      // 5. Four Feature Pill Row (y=912)
      const featurePills = [
        '肩胛胸壁 2:1节律',
        '肩袖四肌防撞击',
        '髋关节与臀中肌',
        '踝关节防崴脚',
      ];
      const pillGap = 16;
      const pillW = (960 - pillGap * 3) / 4;
      const pillH = 54;
      const pillY = 912;

      featurePills.forEach((pillText, idx) => {
        const px = 60 + idx * (pillW + pillGap);
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, px, pillY, pillW, pillH, 27);
        ctx.fill();
        ctx.strokeStyle = '#DDD3CA';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#BB4D4D';
        ctx.beginPath();
        ctx.arc(px + 24, pillY + pillH / 2, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#211D1B';
        ctx.font = `700 20px ${fontSans}`;
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, px + 38, pillY + pillH / 2 + 1);
      });

      // 6. Bottom Dark-Espresso Conversion Footer Card (x=60, y=995, w=960, h=385)
      const footX = 60;
      const footY = 995;
      const footW = 960;
      const footH = 385;

      ctx.fillStyle = '#1F1B18';
      drawRoundedRect(ctx, footX, footY, footW, footH, 26);
      ctx.fill();

      // Left Conversion Copy
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 32px ${fontSans}`;
      ctx.fillText('手机浏览器秒开 · 支持存桌面离线查看', footX + 42, footY + 42);

      ctx.fillStyle = '#D8CFC8';
      ctx.font = `600 22px ${fontSans}`;
      ctx.fillText('前 3 组基础肌肉免费试玩 · 零安装零翻墙 · 微信内长按扫码直达', footX + 42, footY + 96);

      // Highlighted Discount / Pricing Box
      ctx.fillStyle = '#2E2622';
      drawRoundedRect(ctx, footX + 42, footY + 150, 560, 118, 16);
      ctx.fill();
      ctx.strokeStyle = '#C99A49';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (cleanDiscount) {
        ctx.fillStyle = '#F6D38A';
        ctx.font = `800 25px ${fontSans}`;
        ctx.fillText(`校园优惠码【${cleanDiscount}】立减 ¥30`, footX + 64, footY + 172);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 24px ${fontSans}`;
        ctx.fillText('永久 Pro 仅 ¥69 · 宿舍 5 人拼团低至 ¥49/人', footX + 64, footY + 216);
      } else {
        ctx.fillStyle = '#F6D38A';
        ctx.font = `800 25px ${fontSans}`;
        ctx.fillText('一次性永久买断 ¥99（无年费）', footX + 64, footY + 172);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 24px ${fontSans}`;
        ctx.fillText('解锁全站 16 组动画 + 实践卡 · 5 人拼团 ¥49/人', footX + 64, footY + 216);
      }

      // Direct URL Pill at Bottom-Left
      ctx.fillStyle = '#A89F98';
      ctx.font = `600 20px ${fontMono}`;
      const displayUrl = cleanRef ? `anatoflow.com/?ref=${cleanRef}` : 'anatoflow.com';
      ctx.fillText(displayUrl, footX + 42, footY + 306, 560);

      // Right QR Box
      const qrBoxSize = 248;
      const qrBoxX = footX + footW - 42 - qrBoxSize;
      const qrBoxY = footY + 36;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 18);
      ctx.fill();

      ctx.drawImage(qrCanvas, qrBoxX + 12, qrBoxY + 12, 224, 224);

      ctx.fillStyle = '#F6D38A';
      ctx.font = `700 20px ${fontSans}`;
      ctx.textAlign = 'center';
      ctx.fillText('微信 / 浏览器扫码直达', qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 24);
      ctx.textAlign = 'left';

      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } catch (err) {
      onNotify?.(
        'error',
        err instanceof Error ? `海报生成失败：${err.message}` : '海报生成失败',
      );
    } finally {
      if (svgUrl) {
        URL.revokeObjectURL(svgUrl);
      }
      setRendering(false);
    }
  }, [activeSpec, cleanCampusTag, cleanDiscount, cleanRef, onNotify, targetUrl]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void renderPosterAndQr();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [renderPosterAndQr]);

  const handleDownloadPoster = () => {
    if (!previewDataUrl) return;
    const suffix = cleanRef || 'home';
    triggerFileDownload(previewDataUrl, `anatoflow-poster-${suffix}.png`);
    onNotify?.('success', `已下载高清推广海报（归因渠道：${cleanRef || '默认主页'}）`);
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const suffix = cleanRef || 'home';
    triggerFileDownload(qrDataUrl, `anatoflow-qr-${suffix}.png`);
    onNotify?.('success', `已下载专属二维码 PNG（${targetUrl}）`);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify?.('error', '复制直达链接失败');
    }
  };

  const handleCopyPoster = async () => {
    if (!previewDataUrl) return;
    const res = await copyPngDataUrlToClipboard(previewDataUrl);
    if (res.ok) {
      setCopiedPoster(true);
      window.setTimeout(() => setCopiedPoster(false), 2000);
      onNotify?.('success', '已复制高清海报图片到剪贴板，可直接粘贴到微信或小红书');
    } else {
      onNotify?.('error', res.error || '复制海报图片失败');
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E7E1DD] bg-white p-5">
      {/* Hidden Offscreen SVG Stage for High-Res Rasterization */}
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
          tissueId={selectedRig}
          phase={0.58}
          mode="concentric"
          layers={POSTER_LAYERS}
          lang="zh"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E1DD] pb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#BB4D4D]">
            <Sparkles className="h-3 w-3" />
            <span>CAMPAIGN POSTER & QR STUDIO</span>
          </div>
          <h3 className="mt-0.5 text-sm font-extrabold text-[#211D1B]">
            一键生成高清亮色推广海报 + 专属直达二维码
          </h3>
          <p className="mt-0.5 text-[11px] text-[#5E5853]">
            专为校园墙小程序 / 朋友圈 / 小红书打造：暖白医学底色防手机反色，微信长按或扫码直接进站并绑定渠道归因。
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Controls (7 Cols) */}
        <div className="space-y-4 lg:col-span-7">
          {/* Quick Ref Code + Presets */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                归因渠道码 (?ref=)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {defaultRefCode && (
                  <button
                    type="button"
                    onClick={() => setRefCode(defaultRefCode)}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      cleanRef === defaultRefCode
                        ? 'border-[#BB4D4D] bg-[#F9ECEC] text-[#BB4D4D]'
                        : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:text-[#211D1B]'
                    }`}
                  >
                    当前账号 ({defaultRefCode})
                  </button>
                )}
                {defaultRefCode !== 'bsu-fjh' && (
                  <button
                    type="button"
                    onClick={() => setRefCode('bsu-fjh')}
                    className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      cleanRef === 'bsu-fjh'
                        ? 'border-[#BB4D4D] bg-[#F9ECEC] text-[#BB4D4D]'
                        : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:text-[#211D1B]'
                    }`}
                  >
                    北体大专场 (bsu-fjh)
                  </button>
                )}
              </div>
            </div>
            <input
              type="text"
              value={refCode}
              onChange={(e) => setRefCode(e.target.value)}
              placeholder="例如 bsu-fjh"
              className="mt-1.5 h-9 w-full rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-3 font-mono text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                海报展示折扣码（留空显示原价）
              </label>
              <input
                type="text"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                placeholder="BSU2026"
                className="mt-1.5 h-9 w-full rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-3 font-mono text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
                校园 / 场景标签
              </label>
              <input
                type="text"
                value={campusTag}
                onChange={(e) => setCampusTag(e.target.value)}
                placeholder="北体大 · 运动解剖与康复实践小手册"
                className="mt-1.5 h-9 w-full rounded-lg border border-[#E7E1DD] bg-[#F8F7F6] px-3 text-xs text-[#211D1B] focus:border-[#BB4D4D] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Specimen Selector */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5E5853]">
              海报主图解剖模型（亮底红肌矢量渲染）
            </label>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {POSTER_RIG_OPTIONS.map((item) => {
                const active = selectedRig === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedRig(item.id)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-[#BB4D4D] bg-[#F9ECEC]/70 text-[#211D1B]'
                        : 'border-[#E7E1DD] bg-[#F8F7F6] text-[#5E5853] hover:border-[#211D1B]/30 hover:bg-white'
                    }`}
                  >
                    <span className="text-xs font-bold">{item.label}</span>
                    <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#BB4D4D] ring-1 ring-[#E7E1DD]">
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target QR URL Preview */}
          <div className="rounded-xl border border-[#E7E1DD] bg-[#F8F7F6] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8E8781]">
                二维码扫码落地地址
              </span>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#BB4D4D] hover:underline"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3 w-3 text-[#2E8B57]" />
                    <span className="text-[#2E8B57]">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>复制地址</span>
                  </>
                )}
              </button>
            </div>
            <div className="mt-1 truncate font-mono text-xs font-semibold text-[#211D1B]">
              {targetUrl}
            </div>
          </div>

          {/* Download Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadPoster}
              disabled={!previewDataUrl || rendering}
              className="inline-flex items-center gap-2 rounded-full bg-[#BB4D4D] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#A33D3D] disabled:opacity-50"
            >
              {rendering ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>一键下载高清海报 PNG (1080×1440)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyPoster()}
              disabled={!previewDataUrl || rendering}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition-colors disabled:opacity-50 ${
                copiedPoster
                  ? 'border-[#2E7D5B]/40 bg-[#EDF8F2] text-[#1E6B4B]'
                  : 'border-[#E7E1DD] bg-white text-[#211D1B] hover:border-[#BB4D4D]/50 hover:text-[#BB4D4D]'
              }`}
            >
              {copiedPoster ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copiedPoster ? '已复制图片' : '复制海报图片'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl || rendering}
              className="inline-flex items-center gap-2 rounded-full border border-[#E7E1DD] bg-white px-4 py-2.5 text-xs font-bold text-[#211D1B] transition-colors hover:border-[#211D1B]/30 hover:bg-[#F8F7F6] disabled:opacity-50"
            >
              <QrCode className="h-4 w-4 text-[#5E5853]" />
              <span>单独下载专属二维码 PNG</span>
            </button>
          </div>
        </div>

        {/* Right Live 3:4 Poster Preview (5 Cols) */}
        <div className="lg:col-span-5">
          <div className="mx-auto max-w-[300px] overflow-hidden rounded-xl border border-[#E7E1DD] bg-[#FAF8F5] shadow-[0_12px_30px_rgba(33,29,27,0.08)]">
            <div className="flex items-center justify-between border-b border-[#E7E1DD] bg-white px-3 py-2 text-[10px] font-mono text-[#5E5853]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <ImageIcon className="h-3 w-3 text-[#BB4D4D]" />
                3:4 实时预览
              </span>
              <span>{rendering ? '渲染中...' : '1080 × 1440'}</span>
            </div>
            <div className="relative aspect-[3/4] w-full bg-[#FAF8F5]">
              {previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt="AnatoFlow 推广海报预览"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#8E8781]">
                  正在合成高清海报...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
