import type { ContractionMode } from '../types/anatomy';

export interface Point2D {
  x: number;
  y: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPoint(a: Point2D, b: Point2D, t: number): Point2D {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
  };
}

/**
 * Smooth cyclic displacement level in [0, 1] for a normalized phase t in [0, 1).
 * - concentric: smoothly shortens from 0 -> 1 -> 0
 * - eccentric: starts shortened and lengthens under load (1 -> 0 -> 1)
 * - isometric: maintains locked mid-range joint angle (~0.42) with subtle high-frequency micro-tremor
 */
export function getContractionLevel(phase: number, mode: ContractionMode): number {
  const t = ((phase % 1) + 1) % 1;
  if (mode === 'concentric') {
    return 0.5 - 0.5 * Math.cos(Math.PI * 2 * t);
  }
  if (mode === 'eccentric') {
    return 0.5 + 0.5 * Math.cos(Math.PI * 2 * t);
  }
  // isometric: joint angle holds steady while fibers vibrate under maximal tension
  return 0.42 + 0.014 * Math.sin(Math.PI * 16 * t);
}

/**
 * Neural drive / contractile tension intensity in [0, 1].
 * During isometric hold, joint displacement is minimal, but muscle activation pulses strongly.
 */
export function getTensionIntensity(phase: number, mode: ContractionMode): number {
  const t = ((phase % 1) + 1) % 1;
  if (mode === 'isometric') {
    return 0.72 + 0.28 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * t));
  }
  if (mode === 'eccentric') {
    return 0.35 + 0.55 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * t));
  }
  return 0.15 + 0.85 * getContractionLevel(t, 'concentric');
}

export function rotatePoint(
  cx: number,
  cy: number,
  px: number,
  py: number,
  deg: number,
): Point2D {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - cx;
  const dy = py - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

/**
 * Builds a tapering fusiform muscle belly SVG path between p1 and p2.
 * Tendon attachments pinch down at both ends while the mid-belly swells with `bulge`.
 */
export function muscleBellyPath(
  p1: Point2D,
  p2: Point2D,
  bulge: number,
  baseWidth: number,
  bendOffset = 0,
): string {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular unit vector
  const nx = -uy;
  const ny = ux;

  const midX = (p1.x + p2.x) * 0.5 + nx * bendOffset;
  const midY = (p1.y + p2.y) * 0.5 + ny * bendOffset;

  const tipHalf = Math.max(3, baseWidth * 0.22);
  const bellyHalf = baseWidth * (0.52 + bulge * 0.36);

  const q1 = lerpPoint(p1, { x: midX, y: midY }, 0.35);
  const q2 = lerpPoint(p1, { x: midX, y: midY }, 0.65);

  const p1A = { x: p1.x + nx * tipHalf, y: p1.y + ny * tipHalf };
  const p1B = { x: p1.x - nx * tipHalf, y: p1.y - ny * tipHalf };
  const p2A = { x: p2.x + nx * tipHalf, y: p2.y + ny * tipHalf };
  const p2B = { x: p2.x - nx * tipHalf, y: p2.y - ny * tipHalf };

  const c1A = { x: q1.x + nx * bellyHalf * 0.92, y: q1.y + ny * bellyHalf * 0.92 };
  const c2A = { x: q2.x + nx * bellyHalf * 1.05, y: q2.y + ny * bellyHalf * 1.05 };
  const c2B = { x: q2.x - nx * bellyHalf * 0.85, y: q2.y - ny * bellyHalf * 0.85 };
  const c1B = { x: q1.x - nx * bellyHalf * 0.78, y: q1.y - ny * bellyHalf * 0.78 };

  return [
    `M ${p1A.x.toFixed(1)} ${p1A.y.toFixed(1)}`,
    `C ${c1A.x.toFixed(1)} ${c1A.y.toFixed(1)}, ${c2A.x.toFixed(1)} ${c2A.y.toFixed(1)}, ${p2A.x.toFixed(1)} ${p2A.y.toFixed(1)}`,
    `L ${p2B.x.toFixed(1)} ${p2B.y.toFixed(1)}`,
    `C ${c2B.x.toFixed(1)} ${c2B.y.toFixed(1)}, ${c1B.x.toFixed(1)} ${c1B.y.toFixed(1)}, ${p1B.x.toFixed(1)} ${p1B.y.toFixed(1)}`,
    'Z',
  ].join(' ');
}

/**
 * Generates curved fascicle striation paths inside a muscle belly between p1 and p2.
 */
export function fascicleLines(
  p1: Point2D,
  p2: Point2D,
  bulge: number,
  baseWidth: number,
  count = 5,
  bendOffset = 0,
): string[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const bellyHalf = baseWidth * (0.44 + bulge * 0.3);
  const start = { x: p1.x + ux * (len * 0.14), y: p1.y + uy * (len * 0.14) };
  const end = { x: p2.x - ux * (len * 0.14), y: p2.y - uy * (len * 0.14) };
  const midX = (p1.x + p2.x) * 0.5 + nx * bendOffset;
  const midY = (p1.y + p2.y) * 0.5 + ny * bendOffset;

  const lines: string[] = [];
  for (let i = 0; i < count; i++) {
    const ratio = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; // -1..1
    const offset = ratio * bellyHalf * 0.72;
    const s = { x: start.x + nx * offset * 0.25, y: start.y + ny * offset * 0.25 };
    const m = { x: midX + nx * offset, y: midY + ny * offset };
    const e = { x: end.x + nx * offset * 0.25, y: end.y + ny * offset * 0.25 };
    lines.push(
      `M ${s.x.toFixed(1)} ${s.y.toFixed(1)} Q ${m.x.toFixed(1)} ${m.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`,
    );
  }
  return lines;
}

/**
 * Returns interpolated crimson muscle color based on tension intensity [0, 1].
 */
export function tensionColor(tension: number): string {
  const t = clamp(tension, 0, 1);
  const r = Math.round(lerp(205, 187, t));
  const g = Math.round(lerp(116, 61, t));
  const b = Math.round(lerp(116, 61, t));
  return `rgb(${r}, ${g}, ${b})`;
}
