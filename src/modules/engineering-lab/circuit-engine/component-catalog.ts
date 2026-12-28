import { CircuitComponent, PhysicalSpec } from '../types';
import { resolvePhysicalSpec, resolveComponentMetadata } from './component-physical-registry';
import { MASTER_TAXONOMY_ENTRIES, getTaxonomyEntryById } from './taxonomy';
import {
  enforceCatalogDatasheetStandard,
  getCatalogDatasheetId,
} from '@/modules/datasheets/catalog-datasheet-resolver';
import {
  CORE_COMPONENT_CATALOG,
  createComponentInstanceFromTemplate,
  getCorePhysicalSpecForComponent,
} from './core-catalog';

import type { ComponentTemplate } from './taxonomy/types';
export type { ComponentTemplate };

export const COMPONENT_CATALOG: ComponentTemplate[] = [...CORE_COMPONENT_CATALOG];

// Additively merge Master 4-Level Taxonomy entries without mutating original 174 templates
const seenTaxonomyIds = new Set<string>(
  COMPONENT_CATALOG.map((t) => t.templateId).filter((id): id is string => Boolean(id))
);
MASTER_TAXONOMY_ENTRIES.forEach((taxEntry) => {
  if (!seenTaxonomyIds.has(taxEntry.templateId)) {
    seenTaxonomyIds.add(taxEntry.templateId);
    const spec = taxEntry.physicalSpec || resolvePhysicalSpec(taxEntry);
    const meta = resolveComponentMetadata(taxEntry);
    const ep = (taxEntry.electricalParameters || taxEntry.defaultParams || {}) as Record<string, unknown>;
    const ds = (taxEntry.datasheetRatings || {}) as Record<string, unknown>;
    const nameParenMatch = taxEntry.name?.match(/\(([^)]+)\)\s*$/);
    const inferredMfr =
      taxEntry.manufacturer ||
      (typeof ep.mfr === 'string' && ep.mfr) ||
      (typeof ds.mfr === 'string' && ds.mfr) ||
      (nameParenMatch ? nameParenMatch[1].trim() : undefined) ||
      meta.manufacturer;
    const inferredPart =
      taxEntry.partNumber ||
      taxEntry.manufacturerPartNumber ||
      (typeof ep.partNumber === 'string' && ep.partNumber) ||
      taxEntry.subSubType ||
      meta.partNumber;
    const inferredDsUrl =
      taxEntry.datasheetUrl ||
      (typeof ep.datasheet_url === 'string' && ep.datasheet_url) ||
      (typeof ds.datasheet_url === 'string' && ds.datasheet_url) ||
      meta.datasheetUrl;

    const effectiveMount = taxEntry.mountingType || spec.mountingType || 'THT';
    const isSmdEntry = effectiveMount === 'SMD' || taxEntry.packageType === 'SMD' || spec.packageType === 'SMD';

    const rawDefaultParams = {
      ...(taxEntry.electricalParameters || {}),
      ...(taxEntry.defaultParams || {}),
    } as Record<string, string | number | boolean>;
    const rawElectricalParams = {
      ...(taxEntry.defaultParams || {}),
      ...(taxEntry.electricalParameters || {}),
    } as Record<string, string | number | boolean>;
    if (taxEntry.type === 'RESISTOR' && !rawDefaultParams.resistance && Number(rawDefaultParams.resistanceR) > 0) {
      rawDefaultParams.resistance = Number(rawDefaultParams.resistanceR);
      rawElectricalParams.resistance = Number(rawDefaultParams.resistanceR);
    }
    taxEntry.defaultParams = rawDefaultParams;
    taxEntry.electricalParameters = rawElectricalParams;
    taxEntry.physicalSpec = spec.pads
      ? {
          ...spec,
          mountingType: effectiveMount,
          packageType: taxEntry.packageType || spec.packageType || 'THT',
          pads: spec.pads.map((p) => {
            if (isSmdEntry) {
              return { ...p, drillMm: 0 };
            }
            const drill = p.drillMm && p.drillMm > 0 ? p.drillMm : 0.8;
            const minPad = Math.round((drill + 0.5) * 100) / 100;
            return {
              ...p,
              drillMm: drill,
              padDiameterMm: p.padDiameterMm > drill ? p.padDiameterMm : Math.max(minPad, p.padDiameterMm || 1.6),
            };
          }),
        }
      : spec;
    taxEntry.packageType = taxEntry.packageType || spec.packageType || 'THT';
    taxEntry.mountingType = effectiveMount;
    taxEntry.placementClass = taxEntry.placementClass || spec.placementClass || meta.placementClass || 'single-passive';
    taxEntry.libraryTier = taxEntry.libraryTier || meta.libraryTier;
    taxEntry.manufacturer = inferredMfr;
    taxEntry.partNumber = inferredPart;
    taxEntry.manufacturerPartNumber = taxEntry.manufacturerPartNumber || inferredPart;
    taxEntry.datasheetUrl = inferredDsUrl;
    taxEntry.source = taxEntry.source || meta.source;
    taxEntry.simulationModel = taxEntry.simulationModel || meta.simulationModel;
    taxEntry.symbolId = taxEntry.symbolId || taxEntry.symbolSvg || taxEntry.type.toLowerCase();
    taxEntry.footprintId = taxEntry.footprintId || taxEntry.footprint || spec.packageCode;
    taxEntry.model3dId = taxEntry.model3dId || taxEntry.model3d || taxEntry.type.toLowerCase();
    if (taxEntry.operatingTempMinC === undefined || taxEntry.operatingTempMaxC === undefined || !taxEntry.datasheetUrl) {
      enforceCatalogDatasheetStandard(taxEntry);
    }
    COMPONENT_CATALOG.push(taxEntry);
  }
});

// O(1) lookup indexes across all 8,880 catalog + taxonomy entries
const CATALOG_BY_TEMPLATE_ID = new Map<string, ComponentTemplate>();
const CATALOG_BY_TYPE_UPPER = new Map<string, ComponentTemplate>();
const CATALOG_BY_DATASHEET_ID = new Map<string, ComponentTemplate>();
const CATALOG_BY_PART_UPPER = new Map<string, ComponentTemplate>();
for (const entry of COMPONENT_CATALOG) {
  if (entry.templateId && !CATALOG_BY_TEMPLATE_ID.has(entry.templateId)) {
    CATALOG_BY_TEMPLATE_ID.set(entry.templateId, entry);
  }
  const typeKey = (entry.type || '').toUpperCase();
  if (typeKey && !CATALOG_BY_TYPE_UPPER.has(typeKey)) {
    CATALOG_BY_TYPE_UPPER.set(typeKey, entry);
  }
  const dsId = getCatalogDatasheetId(entry);
  if (dsId && !CATALOG_BY_DATASHEET_ID.has(dsId.toLowerCase())) {
    CATALOG_BY_DATASHEET_ID.set(dsId.toLowerCase(), entry);
  }
  const partKey = (entry.manufacturerPartNumber || entry.partNumber || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (partKey && !CATALOG_BY_PART_UPPER.has(partKey)) {
    CATALOG_BY_PART_UPPER.set(partKey, entry);
  }
}

export function findCatalogEntryByDatasheetSlug(slugSegments: string | string[]): ComponentTemplate | undefined {
  const segments = Array.isArray(slugSegments) ? slugSegments : [slugSegments];
  const rawLast = decodeURIComponent(segments[segments.length - 1] || '').trim();
  if (!rawLast) return undefined;
  const noExt = rawLast.replace(/\.(pdf|html|json)$/i, '');

  const byDsId = CATALOG_BY_DATASHEET_ID.get(noExt.toLowerCase()) || CATALOG_BY_TEMPLATE_ID.get(noExt);
  if (byDsId) return byDsId;

  const byTax = getTaxonomyEntryById(noExt);
  if (byTax) return byTax;

  const byType = CATALOG_BY_TYPE_UPPER.get(noExt.toUpperCase());
  if (byType) return byType;

  const normPart = noExt.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (normPart) {
    const byPart = CATALOG_BY_PART_UPPER.get(normPart);
    if (byPart) return byPart;
  }

  const slugLower = noExt.toLowerCase();
  return COMPONENT_CATALOG.find(
    (c) =>
      c.subSubType?.toLowerCase().replace(/[^a-z0-9]+/g, '_') === slugLower ||
      c.partNumber?.toLowerCase().replace(/[^a-z0-9]+/g, '_') === slugLower
  );
}

export function findCatalogTemplate(typeOrId: string, templateId?: string): ComponentTemplate | undefined {
  if (templateId) {
    const byTid = getTaxonomyEntryById(templateId) || CATALOG_BY_TEMPLATE_ID.get(templateId);
    if (byTid) return byTid;
  }
  if (!typeOrId) return undefined;
  const exact =
    CATALOG_BY_TEMPLATE_ID.get(typeOrId) ||
    getTaxonomyEntryById(typeOrId) ||
    CATALOG_BY_TYPE_UPPER.get(typeOrId.toUpperCase());
  if (exact) return exact;
  return undefined;
}

export function getPhysicalSpecForComponent(
  type: string,
  packageType?: 'THT' | 'SMD' | 'Module' | 'Chassis',
  footprint?: string
): PhysicalSpec {
  if (footprint || packageType) {
    return resolvePhysicalSpec({ type, packageType, footprint });
  }
  const found = CATALOG_BY_TYPE_UPPER.get((type || '').toUpperCase());
  if (found?.physicalSpec) {
    return found.physicalSpec;
  }
  return getCorePhysicalSpecForComponent(type, packageType, footprint);
}

export function createComponentInstance(
  templateOrId: ComponentTemplate | string,
  x: number,
  y: number,
  existingComponents?: CircuitComponent[]
): CircuitComponent {
  let template: ComponentTemplate;
  if (typeof templateOrId === 'string') {
    const exact = findCatalogTemplate(templateOrId);
    const fromPrefix = exact
      ? undefined
      : COMPONENT_CATALOG.find((t) => t.templateId && t.templateId.startsWith(templateOrId));
    template = exact || fromPrefix || COMPONENT_CATALOG[0];
  } else {
    template = templateOrId;
  }

  return createComponentInstanceFromTemplate(template, x, y, existingComponents);
}
