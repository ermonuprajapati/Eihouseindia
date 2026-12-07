import {
  CircuitComponent,
  PcbBoardShapeSpec,
  PcbComponentPlacement,
  PcbCutoutShape,
  PcbLayout,
  PcbMountingHole,
  PcbOutlinePoint,
  PcbPad,
  PcbShapeParams,
  PcbShapePresetId,
  PcbTrack,
} from '../types';
import { resolvePhysicalSpec } from '../circuit-engine/component-physical-registry';
import { PcbGenerator, isVirtualSchematicSymbol } from './pcb-generator';

export interface ShapeParamDef {
  key: keyof PcbShapeParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}

export interface ShapePresetCatalogItem {
  id: PcbShapePresetId;
  label: string;
  shortLabel: string;
  defaultParams: PcbShapeParams;
  paramDefs: ShapeParamDef[];
}

export interface PcbDimensionGuide {
  id: string;
  paramKey: keyof PcbShapeParams | 'widthMm' | 'heightMm';
  label: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
}

export const SHAPE_PRESET_CATALOG: ShapePresetCatalogItem[] = [
  {
    id: 'rectangle',
    label: 'Rectangle',
    shortLabel: 'Rect',
    defaultParams: {},
    paramDefs: [],
  },
  {
    id: 'rounded_rect',
    label: 'Rounded Rectangle',
    shortLabel: 'Round Rect',
    defaultParams: { cornerRadiusMm: 6 },
    paramDefs: [
      { key: 'cornerRadiusMm', label: 'Corner Radius', min: 0, max: 40, step: 0.5, unit: 'mm' },
    ],
  },
  {
    id: 'circle',
    label: 'Circle / Round',
    shortLabel: 'Circle',
    defaultParams: {},
    paramDefs: [],
  },
  {
    id: 'ring',
    label: 'Ring / Donut',
    shortLabel: 'Ring',
    defaultParams: { ringThicknessMm: 14 },
    paramDefs: [
      { key: 'ringThicknessMm', label: 'Ring Wall Width', min: 4, max: 60, step: 0.5, unit: 'mm' },
      { key: 'innerRadiusMm', label: 'Inner Hole Radius', min: 3, max: 80, step: 0.5, unit: 'mm' },
    ],
  },
  {
    id: 'oval',
    label: 'Oval / Pill',
    shortLabel: 'Oval',
    defaultParams: {},
    paramDefs: [],
  },
  {
    id: 'l_shape',
    label: 'L-Shape',
    shortLabel: 'L-Shape',
    defaultParams: { armWidthMm: 28, armHeightMm: 24 },
    paramDefs: [
      { key: 'armWidthMm', label: 'Vertical Arm Width', min: 10, max: 140, step: 1, unit: 'mm' },
      { key: 'armHeightMm', label: 'Bottom Bar Height', min: 10, max: 140, step: 1, unit: 'mm' },
    ],
  },
  {
    id: 't_shape',
    label: 'T-Shape',
    shortLabel: 'T-Shape',
    defaultParams: { armWidthMm: 28, armHeightMm: 22 },
    paramDefs: [
      { key: 'armWidthMm', label: 'Stem Width', min: 10, max: 140, step: 1, unit: 'mm' },
      { key: 'armHeightMm', label: 'Top Bar Height', min: 10, max: 140, step: 1, unit: 'mm' },
    ],
  },
  {
    id: 'u_shape',
    label: 'U-Shape / Notch',
    shortLabel: 'U-Shape',
    defaultParams: { notchWidthMm: 32, notchDepthMm: 26 },
    paramDefs: [
      { key: 'notchWidthMm', label: 'Notch Width', min: 8, max: 160, step: 1, unit: 'mm' },
      { key: 'notchDepthMm', label: 'Notch Depth', min: 6, max: 160, step: 1, unit: 'mm' },
    ],
  },
  {
    id: 'polygon_ngon',
    label: 'Hexagon / Octagon',
    shortLabel: 'Hex / Oct',
    defaultParams: { sides: 6 },
    paramDefs: [
      { key: 'sides', label: 'Polygon Sides', min: 3, max: 12, step: 1, unit: '' },
    ],
  },
  {
    id: 'star',
    label: 'Star',
    shortLabel: 'Star',
    defaultParams: { starPoints: 5, innerRadiusMm: 14 },
    paramDefs: [
      { key: 'starPoints', label: 'Star Points', min: 4, max: 12, step: 1, unit: '' },
      { key: 'innerRadiusMm', label: 'Inner Valley Radius', min: 4, max: 80, step: 0.5, unit: 'mm' },
    ],
  },
  {
    id: 'heart',
    label: 'Heart',
    shortLabel: 'Heart',
    defaultParams: {},
    paramDefs: [],
  },
  {
    id: 'umbrella',
    label: 'Umbrella / Dome',
    shortLabel: 'Umbrella',
    defaultParams: { canopyRatio: 0.52, handleWidthMm: 8, handleLengthMm: 16 },
    paramDefs: [
      { key: 'canopyRatio', label: 'Canopy Height Ratio', min: 0.3, max: 0.72, step: 0.02, unit: '' },
      { key: 'handleWidthMm', label: 'Shaft / Handle Width', min: 4, max: 30, step: 0.5, unit: 'mm' },
      { key: 'handleLengthMm', label: 'Hook / Tip Length', min: 6, max: 45, step: 0.5, unit: 'mm' },
    ],
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizePointsToBounds(
  pts: PcbOutlinePoint[],
  widthMm: number,
  heightMm: number
): PcbOutlinePoint[] {
  if (pts.length === 0) return pts;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const spanX = Math.max(1e-3, maxX - minX);
  const spanY = Math.max(1e-3, maxY - minY);
  return pts.map((p) => ({
    x: round2(((p.x - minX) / spanX) * widthMm),
    y: round2(((p.y - minY) / spanY) * heightMm),
    ...(p.cx !== undefined && p.cy !== undefined
      ? {
          cx: round2(((p.cx - minX) / spanX) * widthMm),
          cy: round2(((p.cy - minY) / spanY) * heightMm),
        }
      : {}),
    ...(p.cx2 !== undefined && p.cy2 !== undefined
      ? {
          cx2: round2(((p.cx2 - minX) / spanX) * widthMm),
          cy2: round2(((p.cy2 - minY) / spanY) * heightMm),
        }
      : {}),
  }));
}

/**
 * Builds a complete PcbBoardShapeSpec for any catalog preset fitted within [0..widthMm, 0..heightMm].
 */
export function buildPresetBoardShape(
  preset: PcbShapePresetId,
  widthMm: number,
  heightMm: number,
  overrideParams?: PcbShapeParams,
  aspectLocked: boolean = true
): PcbBoardShapeSpec {
  const W = Math.max(20, widthMm);
  const H = Math.max(20, heightMm);
  const meta = SHAPE_PRESET_CATALOG.find((c) => c.id === preset);
  const params: PcbShapeParams = {
    ...(meta?.defaultParams || {}),
    ...(overrideParams || {}),
  };

  const holes: PcbOutlinePoint[][] = [];
  let outlinePoints: PcbOutlinePoint[] = [];

  switch (preset) {
    case 'rectangle': {
      outlinePoints = [
        { x: 0, y: 0 },
        { x: W, y: 0 },
        { x: W, y: H },
        { x: 0, y: H },
      ];
      break;
    }

    case 'rounded_rect': {
      const r = clamp(params.cornerRadiusMm ?? 6, 0, Math.min(W, H) * 0.48);
      params.cornerRadiusMm = round2(r);
      if (r <= 0.1) {
        outlinePoints = [
          { x: 0, y: 0 },
          { x: W, y: 0 },
          { x: W, y: H },
          { x: 0, y: H },
        ];
      } else {
        outlinePoints = [
          { x: round2(r), y: 0 },
          { x: round2(W - r), y: 0 },
          { x: W, y: round2(r), cx: W, cy: 0 },
          { x: W, y: round2(H - r) },
          { x: round2(W - r), y: H, cx: W, cy: H },
          { x: round2(r), y: H },
          { x: 0, y: round2(H - r), cx: 0, cy: H },
          { x: 0, y: round2(r) },
          { x: round2(r), y: 0, cx: 0, cy: 0 },
        ];
        // Avoid duplicating start/end point on quadratic loop: omit redundant final close vertex by merging into index 0
        outlinePoints.pop();
        outlinePoints[0] = { x: round2(r), y: 0, cx: 0, cy: 0 };
      }
      break;
    }

    case 'circle': {
      const rx = W / 2;
      const ry = H / 2;
      const steps = 48;
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        outlinePoints.push({
          x: round2(rx + rx * Math.cos(theta)),
          y: round2(ry + ry * Math.sin(theta)),
        });
      }
      break;
    }

    case 'ring': {
      const rx = W / 2;
      const ry = H / 2;
      const minHalf = Math.min(rx, ry);
      let wall = params.ringThicknessMm ?? round2(minHalf * 0.45);
      if (overrideParams?.innerRadiusMm !== undefined && overrideParams.ringThicknessMm === undefined) {
        wall = minHalf - overrideParams.innerRadiusMm;
      }
      wall = clamp(wall, 4, minHalf - 3);
      const innerR = clamp(minHalf - wall, 3, minHalf - 4);
      params.ringThicknessMm = round2(wall);
      params.innerRadiusMm = round2(innerR);

      const steps = 48;
      for (let i = 0; i < steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        outlinePoints.push({
          x: round2(rx + rx * Math.cos(theta)),
          y: round2(ry + ry * Math.sin(theta)),
        });
      }

      const innerHole: PcbOutlinePoint[] = [];
      const holeRx = Math.max(3, rx - wall);
      const holeRy = Math.max(3, ry - wall);
      for (let i = steps - 1; i >= 0; i--) {
        const theta = (i / steps) * Math.PI * 2;
        innerHole.push({
          x: round2(rx + holeRx * Math.cos(theta)),
          y: round2(ry + holeRy * Math.sin(theta)),
        });
      }
      holes.push(innerHole);
      break;
    }

    case 'oval': {
      const steps = 20;
      if (W >= H) {
        const r = H / 2;
        const leftCx = r;
        const rightCx = W - r;
        const cy = H / 2;
        for (let i = 0; i <= steps; i++) {
          const theta = -Math.PI / 2 + (i / steps) * Math.PI;
          outlinePoints.push({ x: round2(rightCx + r * Math.cos(theta)), y: round2(cy + r * Math.sin(theta)) });
        }
        for (let i = 0; i <= steps; i++) {
          const theta = Math.PI / 2 + (i / steps) * Math.PI;
          outlinePoints.push({ x: round2(leftCx + r * Math.cos(theta)), y: round2(cy + r * Math.sin(theta)) });
        }
      } else {
        const r = W / 2;
        const cx = W / 2;
        const topCy = r;
        const botCy = H - r;
        for (let i = 0; i <= steps; i++) {
          const theta = Math.PI + (i / steps) * Math.PI;
          outlinePoints.push({ x: round2(cx + r * Math.cos(theta)), y: round2(topCy + r * Math.sin(theta)) });
        }
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI;
          outlinePoints.push({ x: round2(cx + r * Math.cos(theta)), y: round2(botCy + r * Math.sin(theta)) });
        }
      }
      break;
    }

    case 'l_shape': {
      const armW = round2(clamp(params.armWidthMm ?? W * 0.38, 8, W - 8));
      const armH = round2(clamp(params.armHeightMm ?? H * 0.4, 8, H - 8));
      params.armWidthMm = armW;
      params.armHeightMm = armH;
      outlinePoints = [
        { x: 0, y: 0 },
        { x: armW, y: 0 },
        { x: armW, y: round2(H - armH) },
        { x: W, y: round2(H - armH) },
        { x: W, y: H },
        { x: 0, y: H },
      ];
      break;
    }

    case 't_shape': {
      const stemW = round2(clamp(params.armWidthMm ?? W * 0.36, 8, W - 8));
      const topH = round2(clamp(params.armHeightMm ?? H * 0.36, 8, H - 8));
      params.armWidthMm = stemW;
      params.armHeightMm = topH;
      const sx1 = round2((W - stemW) / 2);
      const sx2 = round2((W + stemW) / 2);
      outlinePoints = [
        { x: 0, y: 0 },
        { x: W, y: 0 },
        { x: W, y: topH },
        { x: sx2, y: topH },
        { x: sx2, y: H },
        { x: sx1, y: H },
        { x: sx1, y: topH },
        { x: 0, y: topH },
      ];
      break;
    }

    case 'u_shape': {
      const notchW = round2(clamp(params.notchWidthMm ?? W * 0.42, 6, W - 12));
      const notchD = round2(clamp(params.notchDepthMm ?? H * 0.48, 6, H - 10));
      params.notchWidthMm = notchW;
      params.notchDepthMm = notchD;
      const nx1 = round2((W - notchW) / 2);
      const nx2 = round2((W + notchW) / 2);
      outlinePoints = [
        { x: 0, y: 0 },
        { x: nx1, y: 0 },
        { x: nx1, y: notchD },
        { x: nx2, y: notchD },
        { x: nx2, y: 0 },
        { x: W, y: 0 },
        { x: W, y: H },
        { x: 0, y: H },
      ];
      break;
    }

    case 'polygon_ngon': {
      const sides = Math.round(clamp(params.sides ?? 6, 3, 12));
      params.sides = sides;
      const rx = W / 2;
      const ry = H / 2;
      const startAngle = -Math.PI / 2 + (sides % 2 === 0 ? Math.PI / sides : 0);
      const raw: PcbOutlinePoint[] = [];
      for (let i = 0; i < sides; i++) {
        const theta = startAngle + (i / sides) * Math.PI * 2;
        raw.push({ x: rx + rx * Math.cos(theta), y: ry + ry * Math.sin(theta) });
      }
      outlinePoints = normalizePointsToBounds(raw, W, H);
      break;
    }

    case 'star': {
      const ptsCount = Math.round(clamp(params.starPoints ?? 5, 4, 12));
      const outerR = Math.min(W, H) / 2;
      const innerR = clamp(params.innerRadiusMm ?? outerR * 0.44, 4, outerR * 0.85);
      params.starPoints = ptsCount;
      params.outerRadiusMm = round2(outerR);
      params.innerRadiusMm = round2(innerR);
      const scaleX = W / (outerR * 2);
      const scaleY = H / (outerR * 2);
      const raw: PcbOutlinePoint[] = [];
      for (let i = 0; i < ptsCount * 2; i++) {
        const theta = -Math.PI / 2 + (i / (ptsCount * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? outerR : innerR;
        raw.push({
          x: W / 2 + r * Math.cos(theta) * scaleX,
          y: H / 2 + r * Math.sin(theta) * scaleY,
        });
      }
      outlinePoints = normalizePointsToBounds(raw, W, H);
      break;
    }

    case 'heart': {
      const steps = 64;
      const raw: PcbOutlinePoint[] = [];
      for (let i = 0; i < steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        raw.push({ x: hx, y: hy });
      }
      outlinePoints = normalizePointsToBounds(raw, W, H);
      break;
    }

    case 'umbrella': {
      const canopyRatio = clamp(params.canopyRatio ?? 0.52, 0.3, 0.72);
      const stemW = clamp(params.handleWidthMm ?? Math.max(5, W * 0.11), 4, W * 0.35);
      const hookLen = clamp(params.handleLengthMm ?? Math.max(8, W * 0.24), 6, W * 0.45);
      params.canopyRatio = round2(canopyRatio);
      params.handleWidthMm = round2(stemW);
      params.handleLengthMm = round2(hookLen);

      const canopyBottomY = H * canopyRatio;
      const raw: PcbOutlinePoint[] = [];
      // Top canopy arch left -> right
      const archSteps = 28;
      for (let i = 0; i <= archSteps; i++) {
        const theta = Math.PI + (i / archSteps) * Math.PI;
        raw.push({
          x: W / 2 + (W / 2) * Math.cos(theta),
          y: canopyBottomY + canopyBottomY * Math.sin(theta),
        });
      }
      // Scalloped right underside back to shaft right edge
      const shaftRight = W / 2 + stemW / 2;
      const shaftLeft = W / 2 - stemW / 2;
      raw.push({ x: round2(W * 0.78), y: round2(canopyBottomY - H * 0.04) });
      raw.push({ x: round2(shaftRight), y: round2(canopyBottomY) });

      // Shaft down to J-handle bottom
      const handleBottomY = H;
      const hookTipX = Math.max(4, shaftLeft - hookLen);
      const hookInnerY = H - Math.max(6, stemW * 1.15);
      raw.push({ x: round2(shaftRight), y: round2(handleBottomY - stemW * 0.6) });
      raw.push({ x: round2((shaftLeft + hookTipX) / 2), y: round2(handleBottomY) });
      raw.push({ x: round2(hookTipX), y: round2(handleBottomY - stemW * 0.45) });
      raw.push({ x: round2(hookTipX), y: round2(hookInnerY) });
      raw.push({ x: round2(hookTipX + stemW * 0.8), y: round2(hookInnerY) });
      raw.push({ x: round2(hookTipX + stemW * 0.8), y: round2(handleBottomY - stemW * 0.9) });
      raw.push({ x: round2(shaftLeft), y: round2(handleBottomY - stemW * 0.9) });
      raw.push({ x: round2(shaftLeft), y: round2(canopyBottomY) });
      raw.push({ x: round2(W * 0.22), y: round2(canopyBottomY - H * 0.04) });

      outlinePoints = normalizePointsToBounds(raw, W, H);
      break;
    }

    default: {
      outlinePoints = [
        { x: 0, y: 0 },
        { x: W, y: 0 },
        { x: W, y: H },
        { x: 0, y: H },
      ];
      break;
    }
  }

  return {
    preset,
    params,
    aspectLocked,
    aspectRatio: round2(W / H),
    outlinePoints,
    holes: holes.length > 0 ? holes : undefined,
  };
}

/**
 * Generates live dimension guides in mm for the active board shape & parameter sliders.
 */
export function computeDimensionGuides(
  widthMm: number,
  heightMm: number,
  shapeSpec?: PcbBoardShapeSpec
): PcbDimensionGuide[] {
  const guides: PcbDimensionGuide[] = [];
  if (!shapeSpec) return guides;

  const p = shapeSpec.params || {};
  const cx = widthMm / 2;
  const cy = heightMm / 2;

  switch (shapeSpec.preset) {
    case 'rounded_rect': {
      const r = p.cornerRadiusMm ?? 6;
      guides.push({
        id: 'guide_corner_r',
        paramKey: 'cornerRadiusMm',
        label: `R ${r.toFixed(1)}mm`,
        from: { x: r, y: r },
        to: { x: 0, y: 0 },
      });
      break;
    }
    case 'circle': {
      guides.push({
        id: 'guide_diameter',
        paramKey: 'widthMm',
        label: `Ø ${widthMm.toFixed(1)}mm`,
        from: { x: 0, y: cy },
        to: { x: widthMm, y: cy },
      });
      break;
    }
    case 'ring': {
      const wall = p.ringThicknessMm ?? 12;
      const innerR = p.innerRadiusMm ?? Math.max(3, Math.min(cx, cy) - wall);
      guides.push({
        id: 'guide_ring_wall',
        paramKey: 'ringThicknessMm',
        label: `Wall ${wall.toFixed(1)}mm`,
        from: { x: cx + Math.max(2, cx - wall), y: cy },
        to: { x: widthMm, y: cy },
      });
      guides.push({
        id: 'guide_ring_inner',
        paramKey: 'innerRadiusMm',
        label: `ID R ${innerR.toFixed(1)}mm`,
        from: { x: cx, y: cy },
        to: { x: cx - Math.max(2, cx - wall), y: cy },
      });
      break;
    }
    case 'l_shape': {
      const armW = p.armWidthMm ?? widthMm * 0.38;
      const armH = p.armHeightMm ?? heightMm * 0.4;
      guides.push({
        id: 'guide_l_armw',
        paramKey: 'armWidthMm',
        label: `Arm W ${armW.toFixed(1)}mm`,
        from: { x: 0, y: heightMm * 0.25 },
        to: { x: armW, y: heightMm * 0.25 },
      });
      guides.push({
        id: 'guide_l_armh',
        paramKey: 'armHeightMm',
        label: `Bar H ${armH.toFixed(1)}mm`,
        from: { x: widthMm * 0.72, y: heightMm - armH },
        to: { x: widthMm * 0.72, y: heightMm },
      });
      break;
    }
    case 't_shape': {
      const stemW = p.armWidthMm ?? widthMm * 0.36;
      const topH = p.armHeightMm ?? heightMm * 0.36;
      guides.push({
        id: 'guide_t_stem',
        paramKey: 'armWidthMm',
        label: `Stem W ${stemW.toFixed(1)}mm`,
        from: { x: (widthMm - stemW) / 2, y: heightMm * 0.7 },
        to: { x: (widthMm + stemW) / 2, y: heightMm * 0.7 },
      });
      guides.push({
        id: 'guide_t_top',
        paramKey: 'armHeightMm',
        label: `Top H ${topH.toFixed(1)}mm`,
        from: { x: widthMm * 0.18, y: 0 },
        to: { x: widthMm * 0.18, y: topH },
      });
      break;
    }
    case 'u_shape': {
      const notchW = p.notchWidthMm ?? widthMm * 0.42;
      const notchD = p.notchDepthMm ?? heightMm * 0.48;
      guides.push({
        id: 'guide_u_nw',
        paramKey: 'notchWidthMm',
        label: `Notch W ${notchW.toFixed(1)}mm`,
        from: { x: (widthMm - notchW) / 2, y: notchD * 0.5 },
        to: { x: (widthMm + notchW) / 2, y: notchD * 0.5 },
      });
      guides.push({
        id: 'guide_u_nd',
        paramKey: 'notchDepthMm',
        label: `Depth ${notchD.toFixed(1)}mm`,
        from: { x: cx, y: 0 },
        to: { x: cx, y: notchD },
      });
      break;
    }
    case 'star': {
      const innerR = p.innerRadiusMm ?? Math.min(cx, cy) * 0.44;
      guides.push({
        id: 'guide_star_inner',
        paramKey: 'innerRadiusMm',
        label: `Inner R ${innerR.toFixed(1)}mm`,
        from: { x: cx, y: cy },
        to: { x: cx + innerR * Math.cos(-Math.PI / 2 + Math.PI / (p.starPoints ?? 5)), y: cy + innerR * Math.sin(-Math.PI / 2 + Math.PI / (p.starPoints ?? 5)) },
      });
      break;
    }
    case 'umbrella': {
      const cRatio = p.canopyRatio ?? 0.52;
      const stemW = p.handleWidthMm ?? 8;
      const hookLen = p.handleLengthMm ?? 16;
      guides.push({
        id: 'guide_umb_canopy',
        paramKey: 'canopyRatio',
        label: `Canopy ${Math.round(cRatio * 100)}%`,
        from: { x: cx, y: 0 },
        to: { x: cx, y: heightMm * cRatio },
      });
      guides.push({
        id: 'guide_umb_shaft',
        paramKey: 'handleWidthMm',
        label: `Shaft ${stemW.toFixed(1)}mm`,
        from: { x: cx - stemW / 2, y: heightMm * (cRatio + 0.18) },
        to: { x: cx + stemW / 2, y: heightMm * (cRatio + 0.18) },
      });
      guides.push({
        id: 'guide_umb_hook',
        paramKey: 'handleLengthMm',
        label: `Hook ${hookLen.toFixed(1)}mm`,
        from: { x: cx - stemW / 2 - hookLen, y: heightMm - 4 },
        to: { x: cx - stemW / 2, y: heightMm - 4 },
      });
      break;
    }
    default:
      break;
  }

  return guides;
}

/**
 * Samples straight + quadratic + cubic Bezier outline segments into a flat polygon for hit/boolean math.
 */
export function flattenOutlineToPolygon(
  points: PcbOutlinePoint[],
  samplesPerCurve: number = 10
): { x: number; y: number }[] {
  if (!points || points.length === 0) return [];
  const out: { x: number; y: number }[] = [];
  const n = points.length;

  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const curr = points[i];

    if (curr.cx !== undefined && curr.cy !== undefined && curr.cx2 !== undefined && curr.cy2 !== undefined) {
      for (let s = 1; s <= samplesPerCurve; s++) {
        const t = s / samplesPerCurve;
        const mt = 1 - t;
        out.push({
          x: mt * mt * mt * prev.x + 3 * mt * mt * t * curr.cx + 3 * mt * t * t * curr.cx2 + t * t * t * curr.x,
          y: mt * mt * mt * prev.y + 3 * mt * mt * t * curr.cy + 3 * mt * t * t * curr.cy2 + t * t * t * curr.y,
        });
      }
    } else if (curr.cx !== undefined && curr.cy !== undefined) {
      for (let s = 1; s <= samplesPerCurve; s++) {
        const t = s / samplesPerCurve;
        const mt = 1 - t;
        out.push({
          x: mt * mt * prev.x + 2 * mt * t * curr.cx + t * t * curr.x,
          y: mt * mt * prev.y + 2 * mt * t * curr.cy + t * t * curr.y,
        });
      }
    } else {
      out.push({ x: curr.x, y: curr.y });
    }
  }

  return out;
}

/**
 * Standard even-odd ray casting point-in-polygon check.
 */
export function pointInPolygon(x: number, y: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Tests whether a coordinate (with optional clearance radius) lies inside the active board outline and outside cutouts.
 */
export function isPointInBoardShape(
  x: number,
  y: number,
  widthMm: number,
  heightMm: number,
  shapeSpec?: PcbBoardShapeSpec,
  marginMm: number = 0
): boolean {
  const checkSingle = (px: number, py: number): boolean => {
    if (px < 0 || px > widthMm || py < 0 || py > heightMm) return false;
    if (!shapeSpec || !shapeSpec.outlinePoints || shapeSpec.outlinePoints.length < 3) {
      return px >= 0 && px <= widthMm && py >= 0 && py <= heightMm;
    }
    const outerPoly = flattenOutlineToPolygon(shapeSpec.outlinePoints, 8);
    if (!pointInPolygon(px, py, outerPoly)) return false;
    if (shapeSpec.holes && shapeSpec.holes.length > 0) {
      for (const hole of shapeSpec.holes) {
        const holePoly = flattenOutlineToPolygon(hole, 8);
        if (holePoly.length >= 3 && pointInPolygon(px, py, holePoly)) {
          return false;
        }
      }
    }
    return true;
  };

  if (!checkSingle(x, y)) return false;
  if (marginMm <= 0) return true;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (!checkSingle(x + marginMm * Math.cos(a), y + marginMm * Math.sin(a))) {
      return false;
    }
  }
  return true;
}

/**
 * Traces a PcbBoardShapeSpec outer outline and optional holes onto CanvasRenderingContext2D.
 */
export function traceBoardShapePath(
  ctx: CanvasRenderingContext2D,
  shapeSpec: PcbBoardShapeSpec,
  offsetX: number,
  offsetY: number,
  scale: number
): void {
  const traceLoop = (pts: PcbOutlinePoint[]) => {
    if (!pts || pts.length < 2) return;
    const n = pts.length;
    ctx.moveTo(offsetX + pts[0].x * scale, offsetY + pts[0].y * scale);
    for (let i = 1; i <= n; i++) {
      const curr = pts[i % n];
      const tx = offsetX + curr.x * scale;
      const ty = offsetY + curr.y * scale;
      if (curr.cx !== undefined && curr.cy !== undefined && curr.cx2 !== undefined && curr.cy2 !== undefined) {
        ctx.bezierCurveTo(
          offsetX + curr.cx * scale,
          offsetY + curr.cy * scale,
          offsetX + curr.cx2 * scale,
          offsetY + curr.cy2 * scale,
          tx,
          ty
        );
      } else if (curr.cx !== undefined && curr.cy !== undefined) {
        ctx.quadraticCurveTo(offsetX + curr.cx * scale, offsetY + curr.cy * scale, tx, ty);
      } else {
        ctx.lineTo(tx, ty);
      }
    }
    ctx.closePath();
  };

  ctx.beginPath();
  traceLoop(shapeSpec.outlinePoints);
  if (shapeSpec.holes) {
    shapeSpec.holes.forEach((h) => traceLoop(h));
  }
}

/**
 * Rescales an entire PcbBoardShapeSpec when W or H changes while preserving custom vertices & cutouts.
 */
export function resizeBoardShape(
  shapeSpec: PcbBoardShapeSpec,
  oldW: number,
  oldH: number,
  newW: number,
  newH: number
): PcbBoardShapeSpec {
  const sx = oldW > 0 ? newW / oldW : 1;
  const sy = oldH > 0 ? newH / oldH : 1;

  const scalePts = (pts: PcbOutlinePoint[]): PcbOutlinePoint[] =>
    pts.map((pt) => ({
      x: round2(pt.x * sx),
      y: round2(pt.y * sy),
      ...(pt.cx !== undefined && pt.cy !== undefined
        ? { cx: round2(pt.cx * sx), cy: round2(pt.cy * sy) }
        : {}),
      ...(pt.cx2 !== undefined && pt.cy2 !== undefined
        ? { cx2: round2(pt.cx2 * sx), cy2: round2(pt.cy2 * sy) }
        : {}),
    }));

  const nextParams: PcbShapeParams = { ...(shapeSpec.params || {}) };
  if (nextParams.cornerRadiusMm !== undefined) {
    nextParams.cornerRadiusMm = round2(nextParams.cornerRadiusMm * Math.min(sx, sy));
  }
  if (nextParams.ringThicknessMm !== undefined) {
    nextParams.ringThicknessMm = round2(nextParams.ringThicknessMm * Math.min(sx, sy));
  }
  if (nextParams.innerRadiusMm !== undefined) {
    nextParams.innerRadiusMm = round2(nextParams.innerRadiusMm * Math.min(sx, sy));
  }
  if (nextParams.armWidthMm !== undefined) {
    nextParams.armWidthMm = round2(nextParams.armWidthMm * sx);
  }
  if (nextParams.armHeightMm !== undefined) {
    nextParams.armHeightMm = round2(nextParams.armHeightMm * sy);
  }
  if (nextParams.notchWidthMm !== undefined) {
    nextParams.notchWidthMm = round2(nextParams.notchWidthMm * sx);
  }
  if (nextParams.notchDepthMm !== undefined) {
    nextParams.notchDepthMm = round2(nextParams.notchDepthMm * sy);
  }

  // Re-generate clean analytic geometry for parametric presets; scale custom polygons verbatim
  if (shapeSpec.preset !== 'custom' && (!shapeSpec.booleanOps || shapeSpec.booleanOps.length === 0)) {
    return buildPresetBoardShape(shapeSpec.preset, newW, newH, nextParams, shapeSpec.aspectLocked ?? true);
  }

  return {
    ...shapeSpec,
    params: nextParams,
    aspectRatio: round2(newW / Math.max(1, newH)),
    outlinePoints: scalePts(shapeSpec.outlinePoints),
    holes: shapeSpec.holes ? shapeSpec.holes.map(scalePts) : undefined,
  };
}

/**
 * Ramer-Douglas-Peucker simplification + Chaikin curve smoothing for freehand pen strokes.
 */
function rdpSimplify(points: { x: number; y: number }[], epsilon: number): { x: number; y: number }[] {
  if (points.length < 3) return points;
  let maxDist = 0;
  let index = 0;
  const start = points[0];
  const end = points[points.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    let dist = 0;
    if (lenSq === 0) {
      dist = Math.hypot(p.x - start.x, p.y - start.y);
    } else {
      const t = Math.max(0, Math.min(1, ((p.x - start.x) * dx + (p.y - start.y) * dy) / lenSq));
      dist = Math.hypot(p.x - (start.x + t * dx), p.y - (start.y + t * dy));
    }
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }

  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

export function smoothFreehandToOutline(
  rawPoints: { x: number; y: number }[],
  boardWidthMm: number,
  boardHeightMm: number
): PcbOutlinePoint[] {
  if (rawPoints.length < 3) {
    return buildPresetBoardShape('rectangle', boardWidthMm, boardHeightMm).outlinePoints;
  }

  const clamped = rawPoints.map((p) => ({
    x: clamp(p.x, 0, boardWidthMm),
    y: clamp(p.y, 0, boardHeightMm),
  }));

  let simplified = rdpSimplify(clamped, 1.5);
  if (simplified.length < 3) {
    simplified = clamped.filter((_, idx) => idx % Math.max(1, Math.floor(clamped.length / 8)) === 0);
  }

  // One Chaikin corner-cut smoothing pass around the closed loop
  const smoothed: PcbOutlinePoint[] = [];
  const n = simplified.length;
  for (let i = 0; i < n; i++) {
    const p0 = simplified[i];
    const p1 = simplified[(i + 1) % n];
    smoothed.push({
      x: round2(p0.x * 0.75 + p1.x * 0.25),
      y: round2(p0.y * 0.75 + p1.y * 0.25),
    });
    smoothed.push({
      x: round2(p0.x * 0.25 + p1.x * 0.75),
      y: round2(p0.y * 0.25 + p1.y * 0.75),
    });
  }
  return smoothed;
}

/**
 * Performs 2D polygon intersection detection and simple Weiler-Atherton boundary boolean
 * for edge notches ('subtract') and boundary tabs ('add'), plus interior hole cutouts.
 */
interface PolyNode {
  x: number;
  y: number;
  isIntersect?: boolean;
  alpha?: number;
  entering?: boolean;
  neighborIdx?: number;
  visited?: boolean;
}

function segmentIntersection(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number },
  d: { x: number; y: number }
): { x: number; y: number; ua: number; ub: number } | null {
  const denom = (d.y - c.y) * (b.x - a.x) - (d.x - c.x) * (b.y - a.y);
  if (Math.abs(denom) < 1e-9) return null;
  const ua = ((d.x - c.x) * (a.y - c.y) - (d.y - c.y) * (a.x - c.x)) / denom;
  const ub = ((b.x - a.x) * (a.y - c.y) - (b.y - a.y) * (a.x - c.x)) / denom;
  if (ua > 1e-6 && ua < 1 - 1e-6 && ub > 1e-6 && ub < 1 - 1e-6) {
    return {
      x: a.x + ua * (b.x - a.x),
      y: a.y + ua * (b.y - a.y),
      ua,
      ub,
    };
  }
  return null;
}

function ensureCCW(poly: { x: number; y: number }[]): { x: number; y: number }[] {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % poly.length];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  return area >= 0 ? poly : [...poly].reverse();
}

function booleanPolygonBoundaryOp(
  subjectInput: { x: number; y: number }[],
  clipInput: { x: number; y: number }[],
  op: 'subtract' | 'add'
): { x: number; y: number }[] | null {
  const subj = ensureCCW(subjectInput);
  // Subtle micro-jitter on clip to avoid exact collinear edge degeneracies
  const clipCCW = ensureCCW(clipInput).map((p, idx) => ({
    x: p.x + ((idx % 2 === 0 ? 1 : -1) * 1e-4),
    y: p.y + ((idx % 2 === 0 ? -1 : 1) * 1e-4),
  }));
  const clip = op === 'subtract' ? [...clipCCW].reverse() : clipCCW;

  const subjIntersections: { edgeIdx: number; ua: number; nodeIdx?: number; point: { x: number; y: number }; ub: number; clipEdge: number; entering: boolean }[] = [];

  for (let i = 0; i < subj.length; i++) {
    const a = subj[i];
    const b = subj[(i + 1) % subj.length];
    for (let j = 0; j < clip.length; j++) {
      const c = clip[j];
      const d = clip[(j + 1) % clip.length];
      const inter = segmentIntersection(a, b, c, d);
      if (inter) {
        const prevClipInSubj = pointInPolygon(c.x, c.y, subj);
        // For subtract (clip reversed CW): crossing from outside subject to inside subject
        // For add (clip CCW): crossing from inside subject to outside subject
        const entering = op === 'subtract' ? !prevClipInSubj : prevClipInSubj;
        subjIntersections.push({
          edgeIdx: i,
          ua: inter.ua,
          point: { x: inter.x, y: inter.y },
          ub: inter.ub,
          clipEdge: j,
          entering,
        });
      }
    }
  }

  if (subjIntersections.length < 2 || subjIntersections.length % 2 !== 0) {
    return null;
  }

  // Build augmented vertex lists
  const subjNodes: PolyNode[] = [];
  const subjMap = new Map<object, number>();
  for (let i = 0; i < subj.length; i++) {
    subjNodes.push({ x: subj[i].x, y: subj[i].y });
    const onEdge = subjIntersections
      .filter((x) => x.edgeIdx === i)
      .sort((a, b) => a.ua - b.ua);
    for (const item of onEdge) {
      const idx = subjNodes.length;
      subjNodes.push({
        x: item.point.x,
        y: item.point.y,
        isIntersect: true,
        entering: item.entering,
      });
      subjMap.set(item, idx);
    }
  }

  const clipNodes: PolyNode[] = [];
  for (let j = 0; j < clip.length; j++) {
    clipNodes.push({ x: clip[j].x, y: clip[j].y });
    const onEdge = subjIntersections
      .filter((x) => x.clipEdge === j)
      .sort((a, b) => a.ub - b.ub);
    for (const item of onEdge) {
      const sIdx = subjMap.get(item)!;
      const cIdx = clipNodes.length;
      clipNodes.push({
        x: item.point.x,
        y: item.point.y,
        isIntersect: true,
        entering: !item.entering,
        neighborIdx: sIdx,
      });
      subjNodes[sIdx].neighborIdx = cIdx;
    }
  }

  // Pick a starting subject vertex strictly outside the clip polygon (for subtract) or outside clip for union outer loop
  let startNodeIdx = subjNodes.findIndex((n) => !n.isIntersect && !pointInPolygon(n.x, n.y, clipCCW));
  if (startNodeIdx === -1) {
    startNodeIdx = subjNodes.findIndex((n) => n.isIntersect);
  }
  if (startNodeIdx === -1) return null;

  const result: { x: number; y: number }[] = [];
  let onSubj = true;
  let currIdx = startNodeIdx;
  const maxSteps = (subjNodes.length + clipNodes.length) * 2;

  for (let step = 0; step < maxSteps; step++) {
    const arr = onSubj ? subjNodes : clipNodes;
    const node = arr[currIdx];
    if (result.length > 2 && Math.hypot(node.x - result[0].x, node.y - result[0].y) < 1e-4) {
      break;
    }
    if (node.visited) break;
    node.visited = true;
    result.push({ x: round2(node.x), y: round2(node.y) });

    if (node.isIntersect && node.neighborIdx !== undefined) {
      // Switch polygons at boundary intersections
      const nextSubj: boolean = !onSubj;
      const targetArr = nextSubj ? subjNodes : clipNodes;
      onSubj = nextSubj;
      currIdx = (node.neighborIdx + 1) % targetArr.length;
    } else {
      currIdx = (currIdx + 1) % arr.length;
    }
  }

  return result.length >= 3 ? result : null;
}

export function buildShapeFromPoints(
  kind: 'rect' | 'circle',
  x1: number,
  y1: number,
  x2: number,
  y2: number
): PcbOutlinePoint[] {
  const minX = round2(Math.min(x1, x2));
  const maxX = round2(Math.max(x1, x2));
  const minY = round2(Math.min(y1, y2));
  const maxY = round2(Math.max(y1, y2));
  if (kind === 'circle') {
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const rx = Math.max(1.5, (maxX - minX) / 2);
    const ry = Math.max(1.5, (maxY - minY) / 2);
    const pts: PcbOutlinePoint[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push({ x: round2(cx + rx * Math.cos(a)), y: round2(cy + ry * Math.sin(a)) });
    }
    return pts;
  }
  return [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ];
}

/**
 * Applies an interactive Boolean Add or Cutout/Notch Subtract operation to the active board shape.
 */
export function applyBooleanCutout(
  currentShape: PcbBoardShapeSpec | undefined,
  widthMm: number,
  heightMm: number,
  shapePoints: PcbOutlinePoint[],
  kind: 'rect' | 'circle' | 'polygon',
  op: 'subtract' | 'add'
): PcbBoardShapeSpec {
  const baseSpec: PcbBoardShapeSpec = currentShape
    ? {
        ...currentShape,
        outlinePoints: [...currentShape.outlinePoints],
        holes: currentShape.holes ? currentShape.holes.map((h) => [...h]) : undefined,
        booleanOps: currentShape.booleanOps ? [...currentShape.booleanOps] : [],
      }
    : buildPresetBoardShape('rectangle', widthMm, heightMm);

  const outerPoly = flattenOutlineToPolygon(baseSpec.outlinePoints, 8);
  const opPoly = flattenOutlineToPolygon(shapePoints, 8);
  if (opPoly.length < 3 || outerPoly.length < 3) return baseSpec;

  const opRecord: PcbCutoutShape = {
    id: `bool_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    op,
    points: shapePoints,
  };

  const allClipInsideOuter = opPoly.every((p) => pointInPolygon(p.x, p.y, outerPoly));

  if (op === 'subtract' && allClipInsideOuter) {
    // Clean interior cutout / slot / mounting opening
    const nextHoles = [...(baseSpec.holes || []), shapePoints];
    return {
      ...baseSpec,
      holes: nextHoles,
      booleanOps: [...(baseSpec.booleanOps || []), opRecord],
    };
  }

  const merged = booleanPolygonBoundaryOp(outerPoly, opPoly, op);
  if (merged && merged.length >= 3) {
    return {
      ...baseSpec,
      preset: 'custom',
      outlinePoints: merged,
      booleanOps: [...(baseSpec.booleanOps || []), opRecord],
    };
  }

  // Fallback for subtract touching border where intersection is tangent: still preserve as hole
  if (op === 'subtract') {
    return {
      ...baseSpec,
      holes: [...(baseSpec.holes || []), shapePoints],
      booleanOps: [...(baseSpec.booleanOps || []), opRecord],
    };
  }

  return baseSpec;
}

/**
 * Translates an existing PCB component (or creates one from schematic data) to (targetX, targetY)
 * while preserving pads and keeping attached trace endpoints connected.
 */
export function placeOrMoveComponentOnPcb(
  pcb: PcbLayout,
  schematicComp: CircuitComponent,
  targetX: number,
  targetY: number
): PcbLayout {
  const snappedX = round2(clamp(targetX, 2, pcb.widthMm - 2));
  const snappedY = round2(clamp(targetY, 2, pcb.heightMm - 2));

  const existingComp = pcb.components?.find((c) => c.componentId === schematicComp.id);
  const existingPads = pcb.pads.filter((p) => p.componentId === schematicComp.id);

  if (existingComp) {
    const deltaX = snappedX - existingComp.x;
    const deltaY = snappedY - existingComp.y;

    const updatedComponents: PcbComponentPlacement[] = (pcb.components || []).map((c) =>
      c.componentId === schematicComp.id
        ? { ...c, x: snappedX, y: snappedY, isCustomMoved: true }
        : c
    );

    const padMapping = new Map<string, { oldX: number; oldY: number; newX: number; newY: number }>();
    let updatedPads: PcbPad[];

    if (existingPads.length > 0) {
      updatedPads = pcb.pads.map((p) => {
        if (p.componentId === schematicComp.id) {
          const newX = round2(p.x + deltaX);
          const newY = round2(p.y + deltaY);
          padMapping.set(p.id, { oldX: p.x, oldY: p.y, newX, newY });
          return { ...p, x: newX, y: newY };
        }
        return p;
      });
    } else {
      const freshPads = PcbGenerator.calculateFootprintPads(
        schematicComp,
        snappedX,
        snappedY,
        existingComp.rotation || 0
      );
      updatedPads = [...pcb.pads, ...freshPads];
    }

    const updatedTracks: PcbTrack[] = pcb.tracks.map((t) => {
      let from = { ...t.from };
      let to = { ...t.to };
      for (const [, m] of padMapping) {
        if (Math.hypot(t.from.x - m.oldX, t.from.y - m.oldY) < 0.35) {
          from = { x: m.newX, y: m.newY };
        }
        if (Math.hypot(t.to.x - m.oldX, t.to.y - m.oldY) < 0.35) {
          to = { x: m.newX, y: m.newY };
        }
      }
      return { ...t, from, to };
    });

    return {
      ...pcb,
      components: updatedComponents,
      pads: updatedPads,
      tracks: updatedTracks,
    };
  }

  // Component not yet present in pcb.components: stage it onto PCB cleanly
  const newPlacement: PcbComponentPlacement = {
    componentId: schematicComp.id,
    designator: schematicComp.designator || schematicComp.label,
    type: schematicComp.type,
    label: schematicComp.label,
    value: schematicComp.value || '',
    footprint: schematicComp.footprint || '',
    x: snappedX,
    y: snappedY,
    rotation: schematicComp.rotation || 0,
    parameters: schematicComp.parameters,
    isCustomMoved: true,
  };
  const newPads = PcbGenerator.calculateFootprintPads(
    schematicComp,
    snappedX,
    snappedY,
    schematicComp.rotation || 0
  );

  return {
    ...pcb,
    components: [...(pcb.components || []), newPlacement],
    pads: [...pcb.pads, ...newPads],
  };
}

/**
 * Courtyard-aware Auto-Place strictly inside the active PCB board outline (avoiding holes & cutouts),
 * preserving existing pads and shifting attached track endpoints cleanly.
 */
export function autoPlaceComponentsInsideShape(
  pcb: PcbLayout,
  schematicComps: CircuitComponent[],
  onlyOutsideOrUnplaced: boolean = false
): { nextPcb: PcbLayout; placedCount: number; outsideRemaining: number } {
  const physicalSchComps = schematicComps.filter((c) => !isVirtualSchematicSymbol(c.type));
  const compById = new Map<string, CircuitComponent>(physicalSchComps.map((c) => [c.id, c]));

  interface RelPadSpec {
    dx: number;
    dy: number;
    diameterMm: number;
    holeMm: number;
    layer: 'all' | 'top' | 'bottom';
    netId?: string;
  }

  const items: {
    id: string;
    schComp?: CircuitComponent;
    pcbComp?: PcbComponentPlacement;
    cw: number;
    cd: number;
    relPads: RelPadSpec[];
    wasInside: boolean;
  }[] = [];

  const seenIds = new Set<string>();
  const getRotatedCourtyard = (cwRaw: number, cdRaw: number, rotDeg: number) => {
    const rot = ((rotDeg % 360) + 360) % 360;
    return rot === 90 || rot === 270 ? { cw: cdRaw, cd: cwRaw } : { cw: cwRaw, cd: cdRaw };
  };

  (pcb.components || []).forEach((pc) => {
    if (isVirtualSchematicSymbol(pc.type)) return;
    seenIds.add(pc.componentId);
    const spec = resolvePhysicalSpec(pc.type, pc.footprint);
    const rawCw = Math.max(spec.courtyardMm?.width || spec.bodyDimensionsMm?.width || 10, 8);
    const rawCd = Math.max(spec.courtyardMm?.depth || spec.bodyDimensionsMm?.depth || 8, 6);
    const { cw, cd } = getRotatedCourtyard(rawCw, rawCd, pc.rotation || 0);

    const existingPads = pcb.pads.filter((p) => p.componentId === pc.componentId);
    const relPads: RelPadSpec[] = existingPads.map((p) => ({
      dx: p.x - pc.x,
      dy: p.y - pc.y,
      diameterMm: p.diameterMm || 1.8,
      holeMm: p.holeMm || 0,
      layer: p.layer || 'all',
      netId: p.netId,
    }));

    const halfW = cw / 2;
    const halfD = cd / 2;
    const centerOk = isPointInBoardShape(pc.x, pc.y, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.5);
    const cornersOk =
      isPointInBoardShape(pc.x - halfW * 0.8, pc.y - halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
      isPointInBoardShape(pc.x + halfW * 0.8, pc.y - halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
      isPointInBoardShape(pc.x - halfW * 0.8, pc.y + halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
      isPointInBoardShape(pc.x + halfW * 0.8, pc.y + halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0);
    const padsOk = relPads.every((rp) =>
      isPointInBoardShape(
        pc.x + rp.dx,
        pc.y + rp.dy,
        pcb.widthMm,
        pcb.heightMm,
        pcb.boardShape,
        rp.diameterMm / 2 + 1.05
      )
    );

    items.push({
      id: pc.componentId,
      schComp: compById.get(pc.componentId),
      pcbComp: pc,
      cw,
      cd,
      relPads,
      wasInside: centerOk && cornersOk && padsOk,
    });
  });

  physicalSchComps.forEach((sc) => {
    if (seenIds.has(sc.id)) return;
    const spec = resolvePhysicalSpec({ ...sc });
    const rawCw = Math.max(spec.courtyardMm?.width || spec.bodyDimensionsMm?.width || 10, 8);
    const rawCd = Math.max(spec.courtyardMm?.depth || spec.bodyDimensionsMm?.depth || 8, 6);
    const { cw, cd } = getRotatedCourtyard(rawCw, rawCd, sc.rotation || 0);
    const calcPads = PcbGenerator.calculateFootprintPads(sc, 0, 0, sc.rotation || 0);
    const relPads: RelPadSpec[] = calcPads.map((p) => ({
      dx: p.x,
      dy: p.y,
      diameterMm: p.diameterMm || 1.8,
      holeMm: p.holeMm || 0,
      layer: p.layer || 'all',
      netId: p.netId,
    }));
    items.push({ id: sc.id, schComp: sc, cw, cd, relPads, wasInside: false });
  });

  // Largest footprint first for reliable packing inside irregular contours
  items.sort((a, b) => b.cw * b.cd - a.cw * a.cd);

  const holes: PcbMountingHole[] = pcb.mountingHoles || [];
  const occupiedBoxes: { x: number; y: number; cw: number; cd: number }[] = [];
  const occupiedPads: { componentId: string; x: number; y: number; diameterMm: number; holeMm: number; layer: string; netId?: string }[] = [];

  if (onlyOutsideOrUnplaced) {
    items.forEach((it) => {
      if (it.wasInside && it.pcbComp) {
        occupiedBoxes.push({ x: it.pcbComp.x, y: it.pcbComp.y, cw: it.cw, cd: it.cd });
        it.relPads.forEach((rp) => {
          occupiedPads.push({
            componentId: it.id,
            x: it.pcbComp!.x + rp.dx,
            y: it.pcbComp!.y + rp.dy,
            diameterMm: rp.diameterMm,
            holeMm: rp.holeMm,
            layer: rp.layer,
            netId: rp.netId,
          });
        });
      }
    });
  }

  let workingPcb: PcbLayout = {
    ...pcb,
    components: [...(pcb.components || [])],
    pads: [...pcb.pads],
    tracks: [...pcb.tracks],
  };

  let placedCount = 0;
  let outsideRemaining = 0;
  const gridStep = 1.27;
  const cx = pcb.widthMm / 2;
  const cy = pcb.heightMm / 2;

  for (const item of items) {
    if (onlyOutsideOrUnplaced && item.wasInside && item.pcbComp) {
      continue;
    }

    const halfW = item.cw / 2;
    const halfD = item.cd / 2;
    let bestSpot: { x: number; y: number; score: number } | null = null;

    for (let y = 3; y <= pcb.heightMm - 3; y += gridStep) {
      for (let x = 3; x <= pcb.widthMm - 3; x += gridStep) {
        if (!isPointInBoardShape(x, y, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.5)) {
          continue;
        }
        const cornersOk =
          isPointInBoardShape(x - halfW * 0.8, y - halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
          isPointInBoardShape(x + halfW * 0.8, y - halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
          isPointInBoardShape(x - halfW * 0.8, y + halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0) &&
          isPointInBoardShape(x + halfW * 0.8, y + halfD * 0.8, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0);
        if (!cornersOk) continue;

        // Every physical pad must lie strictly inside active board outline + >= 1.1mm edge clearance
        let padsValid = true;
        for (const rp of item.relPads) {
          const px = x + rp.dx;
          const py = y + rp.dy;
          if (!isPointInBoardShape(px, py, pcb.widthMm, pcb.heightMm, pcb.boardShape, rp.diameterMm / 2 + 1.1)) {
            padsValid = false;
            break;
          }
          for (const mh of holes) {
            const hx = mh.xMm ?? mh.x ?? 0;
            const hy = mh.yMm ?? mh.y ?? 0;
            const hr = (mh.outerMm || 6.0) / 2;
            if (Math.hypot(px - hx, py - hy) < hr + rp.diameterMm / 2 + 0.8) {
              padsValid = false;
              break;
            }
          }
          if (!padsValid) break;

          // Pad-to-pad & drill-hole DRC clearance against already placed components
          for (const op of occupiedPads) {
            const dist = Math.hypot(px - op.x, py - op.y);
            const sameNet = Boolean(rp.netId && op.netId && rp.netId === op.netId);
            const layerOverlap = rp.layer === 'all' || op.layer === 'all' || rp.layer === op.layer;
            if (!sameNet && layerOverlap && dist < (rp.diameterMm + op.diameterMm) / 2 + 0.45) {
              padsValid = false;
              break;
            }
            if (rp.holeMm > 0 && op.holeMm > 0 && dist < (rp.holeMm + op.holeMm) / 2 + 0.65) {
              padsValid = false;
              break;
            }
          }
          if (!padsValid) break;
        }
        if (!padsValid) continue;

        // Mounting hole vs component body clearance (only for mounting holes actually inside board)
        let hitsHole = false;
        for (const mh of holes) {
          const hx = mh.xMm ?? mh.x ?? 0;
          const hy = mh.yMm ?? mh.y ?? 0;
          if (pcb.boardShape && !isPointInBoardShape(hx, hy, pcb.widthMm, pcb.heightMm, pcb.boardShape, 1.0)) {
            continue;
          }
          const hr = (mh.outerMm || 6.0) / 2 + 1.2;
          if (Math.hypot(x - hx, y - hy) < Math.max(halfW, halfD) * 0.65 + hr) {
            hitsHole = true;
            break;
          }
        }
        if (hitsHole) continue;

        // Avoid other placed component courtyards
        let overlaps = false;
        for (const box of occupiedBoxes) {
          const minSepX = (item.cw + box.cw) / 2 + 3.0;
          const minSepY = (item.cd + box.cd) / 2 + 3.0;
          if (Math.abs(x - box.x) < minSepX && Math.abs(y - box.y) < minSepY) {
            overlaps = true;
            break;
          }
        }
        if (overlaps) continue;

        const score = Math.hypot(x - cx, y - cy);
        if (!bestSpot || score < bestSpot.score) {
          bestSpot = { x: round2(x), y: round2(y), score };
        }
      }
    }

    if (bestSpot) {
      const fallbackRot = (((item.pcbComp?.rotation ?? 0) % 360 + 360) % 360);
      const validRot: 0 | 90 | 180 | 270 =
        fallbackRot === 90 || fallbackRot === 180 || fallbackRot === 270 ? fallbackRot : 0;
      const targetComp: CircuitComponent =
        item.schComp || {
          id: item.id,
          type: item.pcbComp?.type || 'RESISTOR',
          label: item.pcbComp?.label || item.id,
          designator: item.pcbComp?.designator || item.id,
          category: 'passive',
          value: item.pcbComp?.value || '',
          footprint: item.pcbComp?.footprint || '',
          x: bestSpot.x,
          y: bestSpot.y,
          rotation: validRot,
          pins: [],
          parameters: (item.pcbComp?.parameters || {}) as Record<string, number | string | boolean>,
        };

      workingPcb = placeOrMoveComponentOnPcb(workingPcb, targetComp, bestSpot.x, bestSpot.y);
      occupiedBoxes.push({ x: bestSpot.x, y: bestSpot.y, cw: item.cw, cd: item.cd });
      item.relPads.forEach((rp) => {
        occupiedPads.push({
          componentId: item.id,
          x: bestSpot!.x + rp.dx,
          y: bestSpot!.y + rp.dy,
          diameterMm: rp.diameterMm,
          holeMm: rp.holeMm,
          layer: rp.layer,
          netId: rp.netId,
        });
      });
      placedCount++;
    } else {
      outsideRemaining++;
    }
  }

  return { nextPcb: workingPcb, placedCount, outsideRemaining };
}

/**
 * Normalizes a closed PCB outline or hole polygon into a non-degenerate winding order
 * safe for Three.js ExtrudeGeometry & Earcut triangulation.
 */
export function sanitizeOutlinePolygonForExtrusion(
  points: PcbOutlinePoint[],
  targetWinding: 'ccw' | 'cw' = 'ccw',
  samplesPerCurve: number = 12
): { x: number; y: number }[] | null {
  const flat = flattenOutlineToPolygon(points, samplesPerCurve);
  if (flat.length < 3) return null;

  const deduped: { x: number; y: number }[] = [];
  for (const pt of flat) {
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.05) {
      deduped.push({ x: round2(pt.x), y: round2(pt.y) });
    }
  }
  if (
    deduped.length > 2 &&
    Math.hypot(deduped[0].x - deduped[deduped.length - 1].x, deduped[0].y - deduped[deduped.length - 1].y) < 0.05
  ) {
    deduped.pop();
  }
  if (deduped.length < 3) return null;

  let signedArea = 0;
  for (let i = 0; i < deduped.length; i++) {
    const a = deduped[i];
    const b = deduped[(i + 1) % deduped.length];
    signedArea += a.x * b.y - b.x * a.y;
  }
  if (Math.abs(signedArea) < 1.0) return null;

  const isCCW = signedArea > 0;
  if ((targetWinding === 'ccw' && !isCCW) || (targetWinding === 'cw' && isCCW)) {
    return [...deduped].reverse();
  }
  return deduped;
}

/**
 * Inserts a new vertex at the midpoint of segment `segIdx`.
 */
export function insertOutlineVertexOnSegment(
  shapeSpec: PcbBoardShapeSpec,
  segIdx: number
): { nextShape: PcbBoardShapeSpec; insertedIdx: number } {
  const pts = shapeSpec.outlinePoints.map((p) => ({ ...p }));
  const n = pts.length;
  if (n < 2) return { nextShape: shapeSpec, insertedIdx: 0 };

  const i1 = ((segIdx % n) + n) % n;
  const i2 = (i1 + 1) % n;
  const a = pts[i1];
  const b = pts[i2];
  const midPt: PcbOutlinePoint = {
    x: round2((a.x + b.x) / 2),
    y: round2((a.y + b.y) / 2),
  };

  const insertAt = i1 + 1;
  pts.splice(insertAt, 0, midPt);
  return {
    nextShape: { ...shapeSpec, preset: 'custom', outlinePoints: pts },
    insertedIdx: insertAt,
  };
}

/**
 * Toggles a quadratic Bezier curve handle (cx, cy) on vertex `vIdx`.
 */
export function toggleOutlineVertexCurve(
  shapeSpec: PcbBoardShapeSpec,
  vIdx: number,
  boardWidthMm: number,
  boardHeightMm: number
): PcbBoardShapeSpec {
  const pts = shapeSpec.outlinePoints.map((p) => ({ ...p }));
  const n = pts.length;
  if (vIdx < 0 || vIdx >= n) return shapeSpec;

  const curr = pts[vIdx];
  if (curr.cx !== undefined && curr.cy !== undefined) {
    const { cx: _cx, cy: _cy, cx2: _cx2, cy2: _cy2, ...straight } = curr;
    pts[vIdx] = straight;
  } else {
    const prev = pts[(vIdx - 1 + n) % n];
    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const offset = Math.min(8, Math.max(3, len * 0.25));
    const nx = -dy / len;
    const ny = dx / len;
    pts[vIdx] = {
      ...curr,
      cx: round2(clamp(midX + nx * offset, 0, boardWidthMm)),
      cy: round2(clamp(midY + ny * offset, 0, boardHeightMm)),
    };
  }

  return { ...shapeSpec, preset: 'custom', outlinePoints: pts };
}

/**
 * Removes an internal cutout hole at `holeIdx` cleanly without affecting board components/tracks.
 */
export function deleteOutlineCutoutHole(
  shapeSpec: PcbBoardShapeSpec,
  holeIdx: number
): PcbBoardShapeSpec {
  if (!shapeSpec.holes || holeIdx < 0 || holeIdx >= shapeSpec.holes.length) return shapeSpec;
  const nextHoles = shapeSpec.holes.filter((_, idx) => idx !== holeIdx);
  return {
    ...shapeSpec,
    holes: nextHoles.length > 0 ? nextHoles : undefined,
  };
}

/**
 * Converts a closed sequence of points into smooth cubic Bezier curve segments
 * using Catmull-Rom spline tangents, preserving any user-dragged custom handles.
 */
export function smoothPointsToCurveOutline(
  points: PcbOutlinePoint[],
  tension: number = 0.24
): PcbOutlinePoint[] {
  const n = points.length;
  if (n < 3) return points;

  return points.map((curr, idx) => {
    if (curr.cx !== undefined && curr.cy !== undefined) {
      return curr;
    }
    const p0 = points[(idx - 2 + n) % n];
    const p1 = points[(idx - 1 + n) % n];
    const p3 = points[(idx + 1) % n];

    const cx = round2(p1.x + (curr.x - p0.x) * tension);
    const cy = round2(p1.y + (curr.y - p0.y) * tension);
    const cx2 = round2(curr.x - (p3.x - p1.x) * tension);
    const cy2 = round2(curr.y - (p3.y - p1.y) * tension);

    return {
      x: curr.x,
      y: curr.y,
      cx,
      cy,
      cx2,
      cy2,
    };
  });
}

/**
 * Filters auto-routed tracks so segments outside non-rectangular outlines/cutouts are removed
 * while preserving all manual user traces intact.
 */
export function filterTracksInsideBoardShape(
  tracks: PcbTrack[],
  widthMm: number,
  heightMm: number,
  boardShape?: PcbBoardShapeSpec,
  marginMm: number = 0.8
): PcbTrack[] {
  if (!boardShape || boardShape.outlinePoints.length < 3) return tracks;
  return tracks.filter((t) => {
    if (t.isManual) return true;
    const midX = (t.from.x + t.to.x) / 2;
    const midY = (t.from.y + t.to.y) / 2;
    return (
      isPointInBoardShape(t.from.x, t.from.y, widthMm, heightMm, boardShape, marginMm) &&
      isPointInBoardShape(midX, midY, widthMm, heightMm, boardShape, marginMm) &&
      isPointInBoardShape(t.to.x, t.to.y, widthMm, heightMm, boardShape, marginMm)
    );
  });
}

export type ShapeHitTarget =
  | { kind: 'control'; vertexIdx: number; controlWhich: 1 | 2 }
  | { kind: 'vertex'; vertexIdx: number }
  | { kind: 'midpoint'; segIdx: number }
  | { kind: 'segment'; segIdx: number }
  | { kind: 'hole'; holeIdx: number };

/**
 * Unified hit tester for outer vertices, Bezier handles, edge midpoints, outline segments, and cutout holes.
 */
export function hitTestBoardShapeElement(
  shapeSpec: PcbBoardShapeSpec | undefined,
  mmX: number,
  mmY: number,
  tolMm: number = 2.6
): ShapeHitTarget | null {
  if (!shapeSpec || !shapeSpec.outlinePoints || shapeSpec.outlinePoints.length < 3) return null;
  const pts = shapeSpec.outlinePoints;
  const n = pts.length;

  // 1. Bezier control handles
  for (let i = 0; i < n; i++) {
    const pt = pts[i];
    if (pt.cx2 !== undefined && pt.cy2 !== undefined && Math.hypot(pt.cx2 - mmX, pt.cy2 - mmY) < tolMm) {
      return { kind: 'control', vertexIdx: i, controlWhich: 2 };
    }
    if (pt.cx !== undefined && pt.cy !== undefined && Math.hypot(pt.cx - mmX, pt.cy - mmY) < tolMm) {
      return { kind: 'control', vertexIdx: i, controlWhich: 1 };
    }
  }

  // 2. Vertices
  for (let i = 0; i < n; i++) {
    if (Math.hypot(pts[i].x - mmX, pts[i].y - mmY) < tolMm) {
      return { kind: 'vertex', vertexIdx: i };
    }
  }

  // 3. Segment midpoints
  if (n <= 40) {
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if (Math.hypot(b.x - a.x, b.y - a.y) < 3.5) continue;
      if (Math.hypot((a.x + b.x) / 2 - mmX, (a.y + b.y) / 2 - mmY) < tolMm * 0.85) {
        return { kind: 'midpoint', segIdx: i };
      }
    }
  }

  // 4. Outer segments (including curved subsamples)
  let bestSeg = -1;
  let bestDist = tolMm;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const samples: { x: number; y: number }[] = [a];
    if (b.cx !== undefined && b.cy !== undefined && b.cx2 !== undefined && b.cy2 !== undefined) {
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        const mt = 1 - t;
        samples.push({
          x: mt * mt * mt * a.x + 3 * mt * mt * t * b.cx + 3 * mt * t * t * b.cx2 + t * t * t * b.x,
          y: mt * mt * mt * a.y + 3 * mt * mt * t * b.cy + 3 * mt * t * t * b.cy2 + t * t * t * b.y,
        });
      }
    } else if (b.cx !== undefined && b.cy !== undefined) {
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        const mt = 1 - t;
        samples.push({
          x: mt * mt * a.x + 2 * mt * t * b.cx + t * t * b.x,
          y: mt * mt * a.y + 2 * mt * t * b.cy + t * t * b.y,
        });
      }
    } else {
      samples.push(b);
    }

    for (let k = 0; k < samples.length - 1; k++) {
      const s1 = samples[k];
      const s2 = samples[k + 1];
      const dx = s2.x - s1.x;
      const dy = s2.y - s1.y;
      const lenSq = dx * dx + dy * dy;
      const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((mmX - s1.x) * dx + (mmY - s1.y) * dy) / lenSq));
      const d = Math.hypot(mmX - (s1.x + t * dx), mmY - (s1.y + t * dy));
      if (d < bestDist) {
        bestDist = d;
        bestSeg = i;
      }
    }
  }
  if (bestSeg >= 0) {
    return { kind: 'segment', segIdx: bestSeg };
  }

  // 5. Cutout holes
  if (shapeSpec.holes && shapeSpec.holes.length > 0) {
    const hIdx = shapeSpec.holes.findIndex((holePts) => {
      const poly = flattenOutlineToPolygon(holePts, 6);
      return poly.length >= 3 && pointInPolygon(mmX, mmY, poly);
    });
    if (hIdx >= 0) {
      return { kind: 'hole', holeIdx: hIdx };
    }
  }

  return null;
}
