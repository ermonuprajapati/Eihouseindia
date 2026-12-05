import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import {
  COMPONENT_CATALOG,
  createComponentInstance,
  findCatalogEntryByDatasheetSlug,
} from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { MASTER_TAXONOMY_ENTRIES } from '@/modules/engineering-lab/circuit-engine/taxonomy';
import {
  resolveCatalogDatasheetLinks,
  isVerifiedExternalDatasheetUrl,
} from '@/modules/datasheets/catalog-datasheet-resolver';
import {
  resolve3DModelType,
  getDynamicTaxonomyPins3D,
} from '@/modules/engineering-lab/studio-3d/resolve-3d-model';
import { PropertiesInspector } from '@/components/engineering-lab/Panels/PropertiesInspector';
import { ComponentBrowser } from '@/components/engineering-lab/Panels/ComponentBrowser';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { GET as getCatalogDatasheets } from '@/app/api/datasheets/catalog/route';
import { NextRequest } from 'next/server';

describe('0.0001% ZERO-SKIP: Catalog-Wide Datasheet Enforcement across ALL 8,880 Entries (17 Categories + 174 Legacy)', () => {
  it('enforces valid 4-level taxonomy, operating temp, ratings, and working datasheet links on ALL 8,880 entries with ZERO skips', () => {
    expect(MASTER_TAXONOMY_ENTRIES.length).toBe(8706);
    expect(COMPONENT_CATALOG.length).toBe(8880);

    const failures: string[] = [];
    const seenDsIds = new Set<string>();
    let verifiedCount = 0;

    for (const entry of COMPONENT_CATALOG) {
      const id = entry.templateId || `${entry.type}:${entry.name}`;

      if (!entry.category25Id) failures.push(`missing category25Id: ${id}`);
      if (!entry.familyType?.trim()) failures.push(`missing familyType: ${id}`);
      if (!entry.subType?.trim()) failures.push(`missing subType: ${id}`);
      if (!entry.subSubType?.trim()) failures.push(`missing subSubType: ${id}`);
      if (!entry.series?.trim()) failures.push(`missing series: ${id}`);
      if (!entry.manufacturer?.trim()) failures.push(`missing manufacturer: ${id}`);
      if (!entry.partNumber?.trim()) failures.push(`missing partNumber: ${id}`);

      if (
        typeof entry.operatingTempMinC !== 'number' ||
        typeof entry.operatingTempMaxC !== 'number' ||
        entry.operatingTempMinC >= entry.operatingTempMaxC
      ) {
        failures.push(`invalid temp bounds: ${id}`);
      }

      const ratings = entry.datasheetRatings || {};
      if (Object.keys(ratings).length === 0) {
        failures.push(`empty datasheetRatings: ${id}`);
      }

      const dsUrl = (entry.datasheetUrl || '').trim();
      if (!dsUrl) {
        failures.push(`empty datasheetUrl: ${id}`);
      } else if (
        dsUrl.includes('wikipedia.org') ||
        dsUrl.includes('eihouseindia.in') ||
        dsUrl.includes('eihouse.in') ||
        dsUrl === 'https://www.alldatasheet.com' ||
        dsUrl === 'https://www.ti.com' ||
        dsUrl === 'https://www.se.com/datasheets'
      ) {
        failures.push(`invalid/dead datasheetUrl (${dsUrl}): ${id}`);
      } else if (!dsUrl.startsWith('/datasheets/') && !isVerifiedExternalDatasheetUrl(dsUrl)) {
        failures.push(`unverified external datasheetUrl (${dsUrl}): ${id}`);
      }

      const links = resolveCatalogDatasheetLinks(entry);
      if (!links.localDatasheetUrl.startsWith('/datasheets/')) {
        failures.push(`bad localDatasheetUrl: ${id}`);
      }
      if (seenDsIds.has(links.id)) {
        failures.push(`duplicate datasheet id (${links.id}): ${id}`);
      }
      seenDsIds.add(links.id);

      const resolvedBack = findCatalogEntryByDatasheetSlug(links.id);
      if (!resolvedBack) {
        failures.push(`slug lookup miss (${links.id}): ${id}`);
      }

      const model = resolve3DModelType(entry.type, entry.footprint, {
        ...(entry.defaultParams || {}),
        ...(entry.templateId ? { templateId: entry.templateId } : {}),
        ...(entry.mountingType ? { mountingType: entry.mountingType } : {}),
        ...(entry.packageType ? { packageType: entry.packageType } : {}),
      });
      if (!model) failures.push(`missing 3d model: ${id}`);

      if (
        !entry.templateId &&
        model === 'TERMINAL_BLOCK' &&
        !entry.type.includes('CONN') &&
        !entry.type.includes('HEADER') &&
        !entry.type.includes('TERMINAL')
      ) {
        failures.push(`non-connector legacy fell back to TERMINAL_BLOCK: ${id}`);
      }

      const dynPins = getDynamicTaxonomyPins3D(entry.type, {
        templateId: entry.templateId,
        footprint: entry.footprint,
        mountingType: entry.mountingType,
        packageType: entry.packageType,
        pins: entry.pins,
        parameters: entry.defaultParams,
        value: entry.defaultValue,
        partNumber: entry.partNumber,
      });
      if (!dynPins || dynPins.length !== entry.pins.length) {
        failures.push(`3d pin count mismatch: ${id}`);
      }

      verifiedCount++;
    }

    expect(failures).toEqual([]);
    expect(verifiedCount).toBe(8880);
  });

  it('resolves legacy /datasheets/motors, /datasheets/magnetics, and /datasheets/instruments paths cleanly without 404', () => {
    expect(findCatalogEntryByDatasheetSlug(['magnetics', 'ind_ww_axial_al0307_1u.pdf'])?.templateId).toBe(
      'ind_ww_axial_al0307_1u'
    );
    expect(findCatalogEntryByDatasheetSlug(['motors', 'mot_001_three_phase_induction_mo_01.pdf'])?.templateId).toBe(
      'mot_001_three_phase_induction_mo_01'
    );
    expect(findCatalogEntryByDatasheetSlug(['instruments', 'meas_01_dmm_handheld_cat3_01'])?.templateId).toBe(
      'meas_01_dmm_handheld_cat3_01'
    );
  });

  it('renders working View Datasheet modal and 4-level specs in PropertiesInspector for both legacy and taxonomy components', () => {
    const legacyRes = createComponentInstance('RESISTOR', 100, 100);
    const { container, getByText } = render(
      <PropertiesInspector
        component={legacyRes}
        onUpdateComponent={() => {}}
        onRotateComponent={() => {}}
        onDeleteComponent={() => {}}
        onClose={() => {}}
        isOpen={true}
      />
    );

    expect(container.textContent).toContain('Datasheet & Package Specifications');
    expect(container.textContent).toContain('View Datasheet');

    fireEvent.click(getByText('View Datasheet'));
    expect(container.textContent).toContain('Interactive Engineering Datasheet');
    expect(container.textContent).toContain('Pin Configuration & Terminal Functions');
  });

  it('renders full CatalogDatasheetView with taxonomy, footprint SVG, working principle, ratings, and pinout table', () => {
    const motor = findCatalogEntryByDatasheetSlug('mot_001_three_phase_induction_mo_01')!;
    expect(motor).toBeDefined();
    const { container } = render(<CatalogDatasheetView entry={motor} isModal />);
    expect(container.textContent).toContain('Three-phase Induction Motor');
    expect(container.textContent).toContain('A. AC Induction Motors');
    expect(container.textContent).toContain('Working Principle & In-Circuit Operation');
    expect(container.textContent).toContain('Pinout Function Map:');
    expect(container.textContent).toContain('Pin Configuration & Terminal Functions');
  });

  it('verifies 4-level taxonomy filtering (Category -> Family -> Subtype -> Sub-Subtype) across ComponentBrowser and /api/datasheets/catalog', async () => {
    // 1. ComponentBrowser exposes Level 1..4 cascading selectors & pin counts across all 8,880 entries
    const { container, getByTitle } = render(
      <ComponentBrowser
        onAddComponent={() => {}}
        existingComponents={[]}
        isOpen={true}
        onToggleOpen={() => {}}
      />
    );
    expect(getByTitle('Filter by 25 Master Engineering Categories (Level 1)')).toBeTruthy();
    expect(getByTitle('Filter by Family Type (Level 2)')).toBeTruthy();
    expect(getByTitle('Filter by Subtype (Level 3)')).toBeTruthy();
    expect(getByTitle('Filter by Sub-Subtype / Variant (Level 4)')).toBeTruthy();
    expect(container.textContent).toContain('P');

    // Narrow to Sensors & Transducers (Cat 10) -> Level 2 -> Level 3 -> Level 4
    fireEvent.change(getByTitle('Filter by 25 Master Engineering Categories (Level 1)'), {
      target: { value: 'sensors_transducers' },
    });
    const famSelect = getByTitle('Filter by Family Type (Level 2)') as HTMLSelectElement;
    expect(famSelect.options.length).toBeGreaterThan(2);

    // 2. /api/datasheets/catalog supports full 4-level filtering including subSubType & returns unified fields
    const res1 = await getCatalogDatasheets(
      new NextRequest('http://localhost:3000/api/datasheets/catalog?cat25=sensors_transducers&limit=12')
    );
    expect(res1.status).toBe(200);
    const data1 = await res1.json();
    expect(data1.total).toBe(8880);
    expect(data1.familyTypes.length).toBeGreaterThan(1);
    expect(data1.subTypes.length).toBeGreaterThan(1);
    expect(data1.subSubTypes.length).toBeGreaterThan(1);

    const targetFam = data1.familyTypes[0];
    const resFam = await getCatalogDatasheets(
      new NextRequest(
        `http://localhost:3000/api/datasheets/catalog?cat25=sensors_transducers&family=${encodeURIComponent(targetFam)}&limit=12`
      )
    );
    const dataFam = await resFam.json();
    expect(dataFam.subTypes.length).toBeGreaterThan(0);

    const targetSub = dataFam.subTypes[0];
    const res2 = await getCatalogDatasheets(
      new NextRequest(
        `http://localhost:3000/api/datasheets/catalog?cat25=sensors_transducers&family=${encodeURIComponent(targetFam)}&subType=${encodeURIComponent(targetSub)}&limit=12`
      )
    );
    const data2 = await res2.json();
    expect(data2.subSubTypes.length).toBeGreaterThan(0);

    const targetSubSub = data2.subSubTypes[0];
    const res3 = await getCatalogDatasheets(
      new NextRequest(
        `http://localhost:3000/api/datasheets/catalog?cat25=sensors_transducers&family=${encodeURIComponent(targetFam)}&subType=${encodeURIComponent(targetSub)}&subSubType=${encodeURIComponent(targetSubSub)}&limit=12`
      )
    );
    const data3 = await res3.json();
    expect(data3.items.length).toBeGreaterThan(0);
    for (const item of data3.items) {
      expect(item.familyType).toBe(targetFam);
      expect(item.subType).toBe(targetSub);
      expect(item.subSubType).toBe(targetSubSub);
      expect(item.pinCount).toBeGreaterThan(0);
      expect(item.mountingType).toBeTruthy();
      expect(item.packageType).toBeTruthy();
      expect(item.simulationStatus).toBeTruthy();
    }
  });
});
