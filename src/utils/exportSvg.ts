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

function cloneSvgWithBackground(
  svg: SVGSVGElement,
  targetWidth?: number,
  targetHeight?: number,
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

export function exportSvgFile(svg: SVGSVGElement, filename: string): void {
  const safeName = filename.toLowerCase().endsWith('.svg') ? filename : `${filename}.svg`;
  const serialized = cloneSvgWithBackground(svg);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    triggerDownload(url, safeName);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function exportPngFile(
  svg: SVGSVGElement,
  filename: string,
  scale = 2,
): Promise<void> {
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

    const pngBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    });

    if (pngBlob) {
      const pngUrl = URL.createObjectURL(pngBlob);
      try {
        triggerDownload(pngUrl, safeName);
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
      }
    } else {
      triggerDownload(canvas.toDataURL('image/png'), safeName);
    }
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
