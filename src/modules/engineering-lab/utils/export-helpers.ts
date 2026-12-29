import { EngineeringProject } from '../types';

const MAX_PROJECT_JSON_BYTES = 2 * 1024 * 1024;
const MAX_PROJECT_COMPONENTS = 500;
const MAX_PROJECT_WIRES = 2000;
const MAX_FIRMWARE_CODE_CHARS = 200_000;
const POISON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeParsedValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map(sanitizeParsedValue);
  }
  if (val && typeof val === 'object') {
    const clean: Record<string, unknown> = {};
    for (const key of Object.keys(val as Record<string, unknown>)) {
      if (POISON_KEYS.has(key)) continue;
      clean[key] = sanitizeParsedValue((val as Record<string, unknown>)[key]);
    }
    return clean;
  }
  return val;
}

/**
 * Safely parses an EngineeringProject JSON payload (direct or `{ project }` wrapper):
 * - enforces 2 MB raw length limit
 * - strips `__proto__`, `constructor`, and `prototype` keys recursively
 * - bounds components (<= 500), wires (<= 2000), and firmware code (<= 200k chars)
 */
export function safeParseProjectJson(jsonText: string): EngineeringProject | null {
  if (typeof jsonText !== 'string' || !jsonText.trim() || jsonText.length > MAX_PROJECT_JSON_BYTES) {
    return null;
  }
  try {
    const parsedRaw = JSON.parse(jsonText) as unknown;
    const sanitized = sanitizeParsedValue(parsedRaw) as Record<string, unknown> | null;
    if (!sanitized || typeof sanitized !== 'object') return null;

    const candidate =
      sanitized.project && typeof sanitized.project === 'object'
        ? (sanitized.project as Record<string, unknown>)
        : sanitized;

    if (!Array.isArray(candidate.components) || !Array.isArray(candidate.wires)) {
      return null;
    }
    if (
      candidate.components.length > MAX_PROJECT_COMPONENTS ||
      candidate.wires.length > MAX_PROJECT_WIRES
    ) {
      return null;
    }

    const firmware = candidate.firmware as Record<string, unknown> | undefined;
    if (
      firmware &&
      typeof firmware === 'object' &&
      typeof firmware.code === 'string' &&
      firmware.code.length > MAX_FIRMWARE_CODE_CHARS
    ) {
      return null;
    }

    return candidate as unknown as EngineeringProject;
  } catch {
    return null;
  }
}

/**
 * Universal browser file download helper using Blob and URL.createObjectURL
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Create versioned EI House Project Schema (.eihouse.json)
 */
export function createEihouseProjectPayload(project: EngineeringProject) {
  return {
    schemaVersion: '1.0.0',
    generator: 'EI House India Virtual Lab',
    exportedAt: new Date().toISOString(),
    project: {
      id: project.id,
      title: project.title,
      components: project.components,
      wires: project.wires,
      pcb: project.pcb,
      firmware: project.firmware,
      instruments: project.instruments,
    },
  };
}

/**
 * Parse and validate either an .eihouse.json payload or legacy raw EngineeringProject
 */
export function parseEihouseProject(jsonText: string): EngineeringProject | null {
  return safeParseProjectJson(jsonText);
}

/**
 * Exports an HTML5 Canvas (including WebGL Three.js canvas with preserveDrawingBuffer) as PNG
 */
export function exportCanvasToPng(canvas: HTMLCanvasElement, fileName: string): boolean {
  try {
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, fileName);
      }
    }, 'image/png');
    return true;
  } catch (err) {
    console.error('Canvas PNG export failed:', err);
    return false;
  }
}

/**
 * Exports an SVG Element cleanly as an .svg vector graphic
 */
export function exportSvgElement(svgElement: SVGSVGElement, fileName: string): boolean {
  try {
    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(svgElement);
    if (!svgString.match(/^<svg[^>]+xmlns="http\:\/\/www\.w3\.org\/2000\/svg"/)) {
      svgString = svgString.replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, fileName);
    return true;
  } catch (err) {
    console.error('SVG export failed:', err);
    return false;
  }
}

/**
 * Formats BOM CSV from components array
 */
export function generateBomCsv(components: EngineeringProject['components']): string {
  const header = ['Designator', 'Label', 'Type', 'Value', 'Footprint', 'Quantity'].join(',');
  const rows = components.map((c) => {
    const des = `"${(c.designator || c.id).replace(/"/g, '""')}"`;
    const lbl = `"${(c.label || '').replace(/"/g, '""')}"`;
    const typ = `"${(c.type || '').replace(/"/g, '""')}"`;
    const val = `"${(c.value || '').replace(/"/g, '""')}"`;
    const fp = `"${(c.footprint || '').replace(/"/g, '""')}"`;
    return [des, lbl, typ, val, fp, '1'].join(',');
  });
  return [header, ...rows].join('\n');
}
