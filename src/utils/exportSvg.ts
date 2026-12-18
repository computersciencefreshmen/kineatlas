import { saveNativeExportFile, shareNativeExportFile } from '../services/nativeFiles';
import { isAndroidNative } from './platform';

export interface ExportFileResult {
  ok: boolean;
  filename: string;
  mimeType: string;
  base64Data: string;
  location?: string;
}

function getSvgViewBoxDimensions(svg: SVGSVGElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const viewBoxAttr = svg.getAttribute('viewBox');
  if (viewBoxAttr) {
    const parts = viewBoxAttr
      .trim()
      .split(/[\s,]+/)
      .map((n) => Number(n));
    if (parts.length === 4 && parts.every((n) => Number.isFinite(n)) && parts[2] > 0 && parts[3] > 0) {
      return {
        x: parts[0],
        y: parts[1],
        width: parts[2],
        height: parts[3],
      };
    }
  }

  const rect = svg.getBoundingClientRect();
  return {
    x: 0,
    y: 0,
    width: rect.width > 0 ? rect.width : 600,
    height: rect.height > 0 ? rect.height : 480,
  };
}

function appendSvgWatermark(
  clone: SVGSVGElement,
  vb: { x: number; y: number; width: number; height: number },
  watermarkText: string,
): void {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const text = watermarkText.trim();
  if (!text) return;

  const fontSize = Math.max(10, Math.round(vb.height * 0.022));
  const pillH = Math.round(fontSize * 2.1);
  const pillW = Math.round(text.length * fontSize * 0.58 + 26);
  const margin = Math.max(10, Math.round(vb.width * 0.02));
  const pillX = vb.x + vb.width - margin - pillW;
  const pillY = vb.y + vb.height - margin - pillH;

  const group = document.createElementNS(SVG_NS, 'g');
  group.setAttribute('opacity', '0.9');

  const pill = document.createElementNS(SVG_NS, 'rect');
  pill.setAttribute('x', String(pillX));
  pill.setAttribute('y', String(pillY));
  pill.setAttribute('width', String(pillW));
  pill.setAttribute('height', String(pillH));
  pill.setAttribute('rx', String(pillH / 2));
  pill.setAttribute('fill', '#F8F7F6');
  pill.setAttribute('fill-opacity', '0.92');
  pill.setAttribute('stroke', '#E7E1DD');
  pill.setAttribute('stroke-width', '1');

  const dot = document.createElementNS(SVG_NS, 'circle');
  dot.setAttribute('cx', String(pillX + 11));
  dot.setAttribute('cy', String(pillY + pillH / 2));
  dot.setAttribute('r', '2.5');
  dot.setAttribute('fill', '#BB4D4D');

  const label = document.createElementNS(SVG_NS, 'text');
  label.setAttribute('x', String(pillX + 19));
  label.setAttribute('y', String(pillY + pillH / 2 + fontSize * 0.34));
  label.setAttribute(
    'font-family',
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  );
  label.setAttribute('font-size', String(fontSize));
  label.setAttribute('font-weight', '600');
  label.setAttribute('fill', '#5E5853');
  label.textContent = text;

  group.appendChild(pill);
  group.appendChild(dot);
  group.appendChild(label);
  clone.appendChild(group);
}

function drawCanvasWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  watermarkText: string,
): void {
  const text = watermarkText.trim();
  if (!text) return;

  const fontSize = Math.round(10.5 * scale);
  ctx.save();
  ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
  const textWidth = ctx.measureText(text).width;

  const margin = 12 * scale;
  const pillH = Math.round(22 * scale);
  const dotRadius = 2.5 * scale;
  const pillW = Math.round(textWidth + 28 * scale);
  const pillX = width - margin - pillW;
  const pillY = height - margin - pillH;
  const radius = pillH / 2;

  ctx.beginPath();
  ctx.moveTo(pillX + radius, pillY);
  ctx.lineTo(pillX + pillW - radius, pillY);
  ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + radius);
  ctx.quadraticCurveTo(
    pillX + pillW,
    pillY + pillH,
    pillX + pillW - radius,
    pillY + pillH,
  );
  ctx.lineTo(pillX + radius, pillY + pillH);
  ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + radius);
  ctx.quadraticCurveTo(pillX, pillY, pillX + radius, pillY);
  ctx.closePath();

  ctx.fillStyle = 'rgba(248, 247, 246, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(1, scale);
  ctx.strokeStyle = '#E7E1DD';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pillX + 11 * scale, pillY + pillH / 2, dotRadius, 0, Math.PI * 2);
  ctx.fillStyle = '#BB4D4D';
  ctx.fill();

  ctx.fillStyle = '#5E5853';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, pillX + 19 * scale, pillY + pillH / 2 + 0.5 * scale);
  ctx.restore();
}

function cloneSvgWithBackground(
  svg: SVGSVGElement,
  targetWidth?: number,
  targetHeight?: number,
  watermarkText?: string,
): string {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const vb = getSvgViewBoxDimensions(svg);

  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.width} ${vb.height}`);
  }
  if (targetWidth && targetHeight) {
    clone.setAttribute('width', String(targetWidth));
    clone.setAttribute('height', String(targetHeight));
  }

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', String(vb.x));
  bgRect.setAttribute('y', String(vb.y));
  bgRect.setAttribute('width', String(vb.width));
  bgRect.setAttribute('height', String(vb.height));
  bgRect.setAttribute('fill', '#FFFFFF');

  clone.insertBefore(bgRect, clone.firstChild);

  if (watermarkText) {
    appendSvgWatermark(clone, vb, watermarkText);
  }

  const serializer = new XMLSerializer();
  return serializer.serializeToString(clone);
}

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode export blob'));
    reader.readAsDataURL(blob);
  });
}

export async function exportSvgFile(
  svg: SVGSVGElement,
  filename: string,
  watermarkText?: string,
): Promise<ExportFileResult> {
  const safeName = filename.toLowerCase().endsWith('.svg') ? filename : `${filename}.svg`;
  const serialized = cloneSvgWithBackground(svg, undefined, undefined, watermarkText);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const base64Data = await blobToBase64(blob);

  if (isAndroidNative()) {
    const nativeRes = await saveNativeExportFile({
      filename: safeName,
      mimeType: 'image/svg+xml',
      base64Data,
    });
    return {
      ok: Boolean(nativeRes?.saved),
      filename: safeName,
      mimeType: 'image/svg+xml',
      base64Data,
      location: nativeRes?.location,
    };
  }

  const url = URL.createObjectURL(blob);
  try {
    triggerDownload(url, safeName);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return {
    ok: true,
    filename: safeName,
    mimeType: 'image/svg+xml',
    base64Data,
  };
}

export async function exportPngFile(
  svg: SVGSVGElement,
  filename: string,
  scale = 2,
  watermarkText?: string,
): Promise<ExportFileResult> {
  const safeName = filename.toLowerCase().endsWith('.png') ? filename : `${filename}.png`;
  const width = Math.round(600 * scale);
  const height = Math.round(480 * scale);

  const serialized = cloneSvgWithBackground(svg, width, height);
  const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load serialized SVG for PNG export'));
      image.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    if (watermarkText) {
      drawCanvasWatermark(ctx, width, height, scale, watermarkText);
    }

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });

    let base64Data = '';
    if (pngBlob) {
      base64Data = await blobToBase64(pngBlob);
    } else {
      const dataUrl = canvas.toDataURL('image/png');
      const commaIdx = dataUrl.indexOf(',');
      base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    }

    if (isAndroidNative()) {
      const nativeRes = await saveNativeExportFile({
        filename: safeName,
        mimeType: 'image/png',
        base64Data,
      });
      return {
        ok: Boolean(nativeRes?.saved),
        filename: safeName,
        mimeType: 'image/png',
        base64Data,
        location: nativeRes?.location,
      };
    }

    if (pngBlob) {
      const pngUrl = URL.createObjectURL(pngBlob);
      try {
        triggerDownload(pngUrl, safeName);
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
      }
    } else {
      triggerDownload(`data:image/png;base64,${base64Data}`, safeName);
    }

    return {
      ok: true,
      filename: safeName,
      mimeType: 'image/png',
      base64Data,
    };
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

export async function shareExportedFile(result: ExportFileResult, title?: string): Promise<boolean> {
  if (isAndroidNative()) {
    return shareNativeExportFile({
      filename: result.filename,
      mimeType: result.mimeType,
      base64Data: result.base64Data,
      title,
    });
  }
  return false;
}
