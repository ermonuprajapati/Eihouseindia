import type {
  ComponentCategory,
  PhysicalSpec,
  SimulationSupportStatus,
  LibraryTier,
  MountingType,
  PlacementClass,
} from '../../types';

export interface Cad3dDescriptor {
  bodyShape:
    | 'axial'
    | 'radial_disc'
    | 'smd_chip'
    | 'cement_block'
    | 'chassis_finned'
    | 'trimpot'
    | 'rotary_pot'
    | 'slide_pot'
    | 'dip_ic'
    | 'sip_network'
    | 'kelvin_4pin';
  bodyColor?: string;
  bandColors?: string[];
  markingText?: string;
  smdBreakoutAdapter?: boolean;
}

export interface ComponentTemplate {
  templateId?: string;
  category25Id?: string;
  familyType?: string;
  subType?: string;
  subSubType?: string;
  series?: string;
  datasheetRatings?: Record<string, string | number | boolean>;
  cad3dDescriptor?: Cad3dDescriptor;
  operatingTempMinC?: number;
  operatingTempMaxC?: number;
  lockedDatasheetRatings?: boolean;
  type: string;
  name: string;
  componentName?: string;
  designatorPrefix: string;
  category: ComponentCategory;
  subCategory?: string;
  libraryTier?: LibraryTier;
  manufacturer?: string;
  partNumber?: string;
  datasheetUrl?: string;
  source?: string;
  simulationModel?: string;
  simulationStatus?: SimulationSupportStatus;
  symbolId?: string;
  footprintId?: string;
  model3dId?: string;
  placementClass?: PlacementClass;
  mountingType?: MountingType;
  packageType?: 'THT' | 'SMD' | 'Module' | 'Chassis';
  physicalSpec?: PhysicalSpec;
  defaultValue: string;
  defaultParams: Record<string, number | string | boolean>;
  electricalParameters?: Record<string, number | string | boolean>;
  pins: { id: string; name: string; x: number; y: number; pinType: 'input' | 'output' | 'bidirectional' | 'power' | 'passive' }[];
  footprint: string;
  model3d?: string;
  width: number;
  height: number;
  symbolSvg: string;
  description: string;
  manufacturerPartNumber?: string;
}

export interface ComponentTaxonomyEntry extends ComponentTemplate {
  templateId: string; // Unique immutable slug (e.g. 'res_carbon_film_cfr25_10k')
  category25Id: string; // One of exact 25 IDs in MASTER_25_CATEGORIES (e.g. 'resistors')
  familyType: string; // Level 2: Type (e.g. 'Carbon Film Resistors')
  subType: string; // Level 3: Subtype (e.g. 'General Carbon Film')
  subSubType: string; // Level 4: Sub-Subtype / Datasheet Variant (e.g. 'CFR-25 10kΩ 5% 0.25W')
  series?: string; // Component Series / Lineage (e.g. 'CFR-25', 'MRS25', 'RC0805')
  datasheetRatings: Record<string, string | number | boolean>;
  cad3dDescriptor?: Cad3dDescriptor;
  operatingTempMinC?: number;
  operatingTempMaxC?: number;
  lockedDatasheetRatings?: boolean;
}
