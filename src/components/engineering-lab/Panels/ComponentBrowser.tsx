'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  CORE_COMPONENT_CATALOG,
  ComponentTemplate,
  createCoreComponentInstance,
} from '@/modules/engineering-lab/circuit-engine/core-catalog';
import type { CircuitComponent } from '@/modules/engineering-lab/types';
import {
  MASTER_25_CATEGORIES,
  getCategory25ForComponent,
  getSimulationBadgeInfo,
} from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import {
  Search,
  Plus,
  Layers,
  ChevronDown,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';

type LoadedCatalogApi = {
  catalog: ComponentTemplate[];
  createInstance: typeof createCoreComponentInstance;
};

let cachedFullCatalogPromise: Promise<LoadedCatalogApi> | null = null;
let cachedFullCatalogApi: LoadedCatalogApi | null = null;

function loadFullCatalogAsync(): Promise<LoadedCatalogApi> {
  if (cachedFullCatalogApi) return Promise.resolve(cachedFullCatalogApi);
  if (!cachedFullCatalogPromise) {
    cachedFullCatalogPromise = import('@/modules/engineering-lab/circuit-engine/component-catalog')
      .then((mod) => {
        cachedFullCatalogApi = {
          catalog: mod.COMPONENT_CATALOG,
          createInstance: mod.createComponentInstance,
        };
        return cachedFullCatalogApi;
      })
      .catch((err) => {
        cachedFullCatalogPromise = null;
        throw err;
      });
  }
  return cachedFullCatalogPromise;
}

interface ComponentBrowserProps {
  onAddComponent: (comp: CircuitComponent) => void;
  existingComponents?: CircuitComponent[];
  isOpen: boolean;
  onToggleOpen: () => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}

// Compact IEEE Schematic Symbol Preview for EDA Library Grid
function LibrarySymbolGlyph({ type }: { type: string; symbolSvg?: string }) {
  const stroke = '#34D399';
  const fill = '#0F172A';

  switch (type) {
    case 'RESISTOR':
      return (
        <svg viewBox="-25 -10 50 20" className="w-9 h-5">
          <path d="M -22,0 L -14,0 L -10,-6 L -4,6 L 2,-6 L 8,6 L 14,0 L 22,0" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'POTENTIOMETER':
      return (
        <svg viewBox="-25 -15 50 30" className="w-9 h-6">
          <path d="M -22,0 L -14,0 L -10,-5 L -4,5 L 2,-5 L 8,5 L 14,0 L 22,0" fill="none" stroke={stroke} strokeWidth="1.6" />
          <path d="M 0,10 L 0,2 M -3,5 L 0,2 L 3,5" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
        </svg>
      );
    case 'CAPACITOR':
      return (
        <svg viewBox="-20 -12 40 24" className="w-9 h-5">
          <line x1="-16" y1="0" x2="-5" y2="0" stroke={stroke} strokeWidth="1.8" />
          <line x1="-5" y1="-9" x2="-5" y2="9" stroke={stroke} strokeWidth="2" />
          <line x1="5" y1="-9" x2="5" y2="9" stroke={stroke} strokeWidth="2" />
          <line x1="5" y1="0" x2="16" y2="0" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'INDUCTOR':
      return (
        <svg viewBox="-22 -10 44 20" className="w-9 h-5">
          <path d="M -20,0 L -14,0 A 3.5,3.5 0 0,1 -7,0 A 3.5,3.5 0 0,1 0,0 A 3.5,3.5 0 0,1 7,0 A 3.5,3.5 0 0,1 14,0 L 20,0" fill="none" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 'DIODE':
    case 'ZENER_DIODE':
    case 'SCHOTTKY_DIODE':
      return (
        <svg viewBox="-20 -10 40 20" className="w-9 h-5">
          <line x1="-16" y1="0" x2="-6" y2="0" stroke={stroke} strokeWidth="1.5" />
          <polygon points="-6,-7 6,0 -6,7" fill={fill} stroke={stroke} strokeWidth="1.6" />
          <line x1="6" y1="-7" x2="6" y2="7" stroke={stroke} strokeWidth="2" />
          <line x1="6" y1="0" x2="16" y2="0" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'LED':
    case 'LED_RGB':
      return (
        <svg viewBox="-20 -12 40 24" className="w-9 h-6">
          <line x1="-16" y1="0" x2="-6" y2="0" stroke="#EF4444" strokeWidth="1.5" />
          <polygon points="-6,-6 6,0 -6,6" fill="#EF4444" stroke="#EF4444" strokeWidth="1.6" />
          <line x1="6" y1="-6" x2="6" y2="6" stroke="#EF4444" strokeWidth="2" />
          <line x1="6" y1="0" x2="16" y2="0" stroke="#EF4444" strokeWidth="1.5" />
          <path d="M 2,-7 L 8,-12 M 7,-12 L 8,-12 L 8,-10" fill="none" stroke="#F59E0B" strokeWidth="1.2" />
        </svg>
      );
    case 'BJT_NPN':
    case 'BJT_PNP':
      return (
        <svg viewBox="-15 -15 30 30" className="w-7 h-7">
          <circle cx="0" cy="0" r="12" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <line x1="-6" y1="-8" x2="-6" y2="8" stroke={stroke} strokeWidth="2" />
          <line x1="-12" y1="0" x2="-6" y2="0" stroke={stroke} strokeWidth="1.5" />
          <line x1="-6" y1="-4" x2="7" y2="-10" stroke={stroke} strokeWidth="1.5" />
          <line x1="-6" y1="4" x2="7" y2="10" stroke={stroke} strokeWidth="1.5" />
          <polygon points="7,10 2,7 4,11" fill={stroke} />
        </svg>
      );
    case 'MOSFET_N':
    case 'MOSFET_P':
      return (
        <svg viewBox="-15 -15 30 30" className="w-7 h-7">
          <circle cx="0" cy="0" r="12" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <line x1="-6" y1="-7" x2="-6" y2="7" stroke={stroke} strokeWidth="2" />
          <line x1="-2" y1="-8" x2="-2" y2="-3" stroke={stroke} strokeWidth="1.5" />
          <line x1="-2" y1="-1" x2="-2" y2="1" stroke={stroke} strokeWidth="1.5" />
          <line x1="-2" y1="3" x2="-2" y2="8" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'GROUND':
    case 'GND':
      return (
        <svg viewBox="-12 -8 24 20" className="w-6 h-5">
          <line x1="0" y1="-6" x2="0" y2="2" stroke={stroke} strokeWidth="2" />
          <line x1="-9" y1="2" x2="9" y2="2" stroke={stroke} strokeWidth="2" />
          <line x1="-6" y1="6" x2="6" y2="6" stroke={stroke} strokeWidth="1.6" />
          <line x1="-3" y1="10" x2="3" y2="10" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'DC_VOLTAGE':
    case 'BATTERY':
      return (
        <svg viewBox="-15 -10 30 20" className="w-7 h-5">
          <line x1="0" y1="-9" x2="0" y2="-3" stroke={stroke} strokeWidth="1.5" />
          <line x1="-8" y1="-3" x2="8" y2="-3" stroke="#10B981" strokeWidth="2" />
          <line x1="-4" y1="3" x2="4" y2="3" stroke={stroke} strokeWidth="3" />
          <line x1="0" y1="3" x2="0" y2="9" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 'SWITCH_SPST':
    case 'PUSHBUTTON':
      return (
        <svg viewBox="-15 -10 30 20" className="w-7 h-5">
          <circle cx="-9" cy="0" r="2" fill="none" stroke={stroke} strokeWidth="1.5" />
          <circle cx="9" cy="0" r="2" fill="none" stroke={stroke} strokeWidth="1.5" />
          <line x1="-7" y1="-2" x2="6" y2="-7" stroke="#F59E0B" strokeWidth="1.8" />
        </svg>
      );
    default:
      // Generic IC / MCU box
      return (
        <svg viewBox="-16 -12 32 24" className="w-8 h-6">
          <rect x="-12" y="-9" width="24" height="18" rx="2" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <path d="M -15,-6 L -12,-6 M -15,0 L -12,0 M -15,6 L -12,6 M 12,-6 L 15,-6 M 12,0 L 15,0 M 12,6 L 15,6" stroke="#94A3B8" strokeWidth="1.2" />
        </svg>
      );
  }
}

export const ComponentBrowser = React.memo(function ComponentBrowser({
  onAddComponent,
  existingComponents,
  isOpen,
  onToggleOpen,
  width = 300,
  onWidthChange,
}: ComponentBrowserProps) {
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<'all' | 'generic' | 'real' | 'industrial'>('all');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedFamilyType, setSelectedFamilyType] = useState<string>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedSubSubType, setSelectedSubSubType] = useState<string>('all');
  const [displayLimit, setDisplayLimit] = useState<number>(120);
  const [customCatalog, setCustomCatalog] = useState<ComponentTemplate[]>([]);
  const [fullCatalogApi, setFullCatalogApi] = useState<LoadedCatalogApi | null>(() => cachedFullCatalogApi);
  const [isLoadingFullCatalog, setIsLoadingFullCatalog] = useState(false);
  const isResizingRef = useRef(false);

  const ensureFullCatalogLoaded = React.useCallback(() => {
    if (fullCatalogApi || cachedFullCatalogApi) {
      if (!fullCatalogApi && cachedFullCatalogApi) setFullCatalogApi(cachedFullCatalogApi);
      return;
    }
    setIsLoadingFullCatalog(true);
    loadFullCatalogAsync()
      .then((api) => {
        setFullCatalogApi(api);
      })
      .catch(() => {
        toast.error('Could not load extended component taxonomy.');
      })
      .finally(() => {
        setIsLoadingFullCatalog(false);
      });
  }, [fullCatalogApi]);

  // Automatically stream full 8,800+ taxonomy only when user actively searches or filters beyond core 174 parts
  useEffect(() => {
    if (fullCatalogApi) return;
    const needsFullCatalog =
      search.trim().length >= 2 ||
      selectedTier !== 'all' ||
      selectedGroup !== 'all' ||
      selectedFamilyType !== 'all' ||
      selectedSubCategory !== 'all' ||
      selectedSubSubType !== 'all';
    if (needsFullCatalog) {
      ensureFullCatalogLoaded();
    }
  }, [
    fullCatalogApi,
    search,
    selectedTier,
    selectedGroup,
    selectedFamilyType,
    selectedSubCategory,
    selectedSubSubType,
    ensureFullCatalogLoaded,
  ]);

  // Load custom library
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ei_lab_user_custom_library');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCustomCatalog(parsed);
      }
    } catch {}
  }, []);

  // Panel resize listener
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current || !onWidthChange) return;
      const newWidth = Math.max(260, Math.min(500, e.clientX));
      onWidthChange(newWidth);
    };
    const handleMouseUp = () => {
      isResizingRef.current = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [onWidthChange]);

  const allTemplates = useMemo(() => {
    const base = fullCatalogApi ? fullCatalogApi.catalog : CORE_COMPONENT_CATALOG;
    return [...base, ...customCatalog];
  }, [fullCatalogApi, customCatalog]);

  // Intermediate category + search filtered templates for dynamic subcategory derivation
  const categoryFilteredTemplates = useMemo(() => {
    let list = allTemplates;

    // 1. Tier filtering (All | Generic | Real Parts | Industrial)
    if (selectedTier !== 'all') {
      list = list.filter((item) => (item.libraryTier || 'generic') === selectedTier);
    }

    // 2. Category filtering (25-Category Master Hierarchy + Legacy Group Aliases)
    if (selectedGroup !== 'all') {
      list = list.filter((item) => {
        const cat25 = getCategory25ForComponent(item);
        if (cat25.id === selectedGroup) return true;
        // Legacy group aliases
        if (selectedGroup === 'passives') return ['resistors', 'capacitors', 'inductors_transformers'].includes(cat25.id);
        if (selectedGroup === 'semiconductors') return ['diodes', 'transistors', 'thyristors_power_semis'].includes(cat25.id);
        if (selectedGroup === 'mcus') return cat25.id === 'microcontrollers_processors';
        if (selectedGroup === 'logic') return cat25.id === 'integrated_circuits';
        if (selectedGroup === 'sensors') return cat25.id === 'sensors_transducers';
        if (selectedGroup === 'power') return ['batteries_power_sources', 'generators_power_conversion', 'protection_devices'].includes(cat25.id);
        return false;
      });
    }

    // 3. Multi-field search across Name, Type, Value, Family, Subtype, Sub-Subtype, MPN, PartNumber, Manufacturer, Package, Category
    const q = search.toLowerCase().trim();
    if (q) {
      list = list.filter((item) => {
        const cat25 = getCategory25ForComponent(item);
        return (
          item.name.toLowerCase().includes(q) ||
          item.type.toLowerCase().includes(q) ||
          item.defaultValue.toLowerCase().includes(q) ||
          (item.familyType && item.familyType.toLowerCase().includes(q)) ||
          (item.subType && item.subType.toLowerCase().includes(q)) ||
          (item.subSubType && item.subSubType.toLowerCase().includes(q)) ||
          (item.series && item.series.toLowerCase().includes(q)) ||
          (item.description && item.description.toLowerCase().includes(q)) ||
          (item.manufacturerPartNumber && item.manufacturerPartNumber.toLowerCase().includes(q)) ||
          (item.partNumber && item.partNumber.toLowerCase().includes(q)) ||
          (item.manufacturer && item.manufacturer.toLowerCase().includes(q)) ||
          (item.physicalSpec?.packageCode && item.physicalSpec.packageCode.toLowerCase().includes(q)) ||
          cat25.name.toLowerCase().includes(q) ||
          cat25.number.includes(q)
        );
      });
    }

    return list;
  }, [allTemplates, selectedTier, selectedGroup, search]);

  // Derived available Level 2 Family Types
  const availableFamilyTypes = useMemo(() => {
    const families = new Set<string>();
    categoryFilteredTemplates.forEach((item) => {
      if (item.familyType) families.add(item.familyType);
    });
    return Array.from(families).sort();
  }, [categoryFilteredTemplates]);

  // Templates filtered by Level 2 Family Type
  const familyFilteredTemplates = useMemo(() => {
    if (selectedFamilyType === 'all') return categoryFilteredTemplates;
    return categoryFilteredTemplates.filter((item) => item.familyType === selectedFamilyType);
  }, [categoryFilteredTemplates, selectedFamilyType]);

  // Derived available Level 3 Subtypes dynamically from active family
  const availableSubCategories = useMemo(() => {
    const subs = new Set<string>();
    familyFilteredTemplates.forEach((item) => {
      const sub = item.subType || item.subCategory;
      if (sub) subs.add(sub);
    });
    return Array.from(subs).sort();
  }, [familyFilteredTemplates]);

  // Templates filtered by Level 3 Subtype
  const subFilteredTemplates = useMemo(() => {
    if (selectedSubCategory === 'all') return familyFilteredTemplates;
    return familyFilteredTemplates.filter((item) => (item.subType || item.subCategory) === selectedSubCategory);
  }, [familyFilteredTemplates, selectedSubCategory]);

  // Derived available Level 4 Sub-Subtypes dynamically from active subtype
  const availableSubSubTypes = useMemo(() => {
    const subSubs = new Set<string>();
    subFilteredTemplates.forEach((item) => {
      if (item.subSubType) subSubs.add(item.subSubType);
    });
    return Array.from(subSubs).sort();
  }, [subFilteredTemplates]);

  // Clean deduped electrical types for the component browser
  const displayTemplates = useMemo(() => {
    let list = subFilteredTemplates;

    if (selectedSubSubType !== 'all') {
      list = list.filter((item) => item.subSubType === selectedSubSubType);
    }

    const q = search.toLowerCase().trim();
    // Deduplicate duplicate fixed resistors & duplicate capacitors to prevent visual clutter,
    // but preserve distinct taxonomy items (with templateId or distinct familyType/subType)
    const seenTypes = new Set<string>();
    const deduped: ComponentTemplate[] = [];

    list.forEach((item) => {
      // If user is searching specifically, viewing a tier, or item is a taxonomy preset, preserve it
      if (q || selectedTier !== 'all' || item.templateId) {
        deduped.push(item);
        return;
      }

      // Group identical types together into clean component types
      const key = `${item.type}_${item.subCategory || ''}`;
      if (['RESISTOR', 'CAPACITOR'].includes(item.type)) {
        if (!seenTypes.has(key)) {
          seenTypes.add(key);
          deduped.push(item);
        }
      } else {
        deduped.push(item);
      }
    });

    return deduped;
  }, [subFilteredTemplates, selectedSubSubType, search, selectedTier]);

  useEffect(() => {
    setDisplayLimit(120);
  }, [search, selectedTier, selectedGroup, selectedFamilyType, selectedSubCategory, selectedSubSubType]);

  const visibleTemplates = useMemo(
    () => displayTemplates.slice(0, displayLimit),
    [displayTemplates, displayLimit]
  );

  const handleAdd = (template: ComponentTemplate) => {
    let placeX = 340;
    let placeY = 240;
    outer: for (let ring = 0; ring <= 8; ring++) {
      for (let ry = 0; ry <= ring; ry++) {
        for (let rx = 0; rx <= ring; rx++) {
          const cx = 340 + rx * 180;
          const cy = 240 + ry * 150;
          const overlaps = (existingComponents || []).some(
            (c) => Math.abs(c.x - cx) < 150 && Math.abs(c.y - cy) < 120
          );
          if (!overlaps) {
            placeX = cx;
            placeY = cy;
            break outer;
          }
        }
      }
    }
    const createFn = fullCatalogApi?.createInstance || createCoreComponentInstance;
    const instance = createFn(template.templateId || template, placeX, placeY, existingComponents);
    onAddComponent(instance);
    toast.success(`Placed ${instance.designator || instance.label}`);
  };

  if (!isOpen) return null;

  return (
    <aside
      style={{ width }}
      className="h-full bg-[#08101E] border-r border-slate-800 flex flex-col fixed lg:relative inset-y-0 left-0 z-40 lg:z-20 select-none shrink-0 text-slate-200 shadow-2xl lg:shadow-none max-w-[85vw]"
    >
      {/* Header */}
      <div className="h-10 border-b border-slate-800/80 px-3 flex items-center justify-between bg-slate-900/70">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span className="font-mono text-xs font-bold tracking-tight text-white uppercase">
            Component Library
          </span>
          <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800/50 text-[10px] px-1.5 py-0.2 rounded font-mono font-semibold">
            {displayTemplates.length}
          </span>
          {!fullCatalogApi && (
            <button
              type="button"
              onClick={ensureFullCatalogLoaded}
              disabled={isLoadingFullCatalog}
              className="text-[9px] px-1.5 py-0.5 rounded border border-cyan-700/60 bg-cyan-950/60 hover:bg-cyan-900/60 text-cyan-300 font-mono transition-colors cursor-pointer flex items-center gap-1"
              title="Load full 8,800+ extended taxonomy components"
            >
              {isLoadingFullCatalog ? (
                <>
                  <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                  <span>Loading 8.8k...</span>
                </>
              ) : (
                <span>+ 8.8k Parts</span>
              )}
            </button>
          )}
        </div>

        <button
          onClick={onToggleOpen}
          className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
          title="Collapse Panel (B)"
        >
          ✕
        </button>
      </div>

      {/* STEP 1: SINGLE CLEAN, MULTI-FUNCTIONAL FILTER BAR */}
      <div className="p-2 border-b border-slate-800/80 bg-slate-900/40 space-y-1.5">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search parts, MPN, package, category..."
            className="w-full bg-slate-950 border border-slate-800 rounded-md pl-8 pr-7 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs leading-none"
            >
              ✕
            </button>
          )}
        </div>

        {/* 3-Tier Database Filter Pills */}
        <div className="grid grid-cols-4 gap-1 bg-slate-950/70 p-0.5 rounded border border-slate-800">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'generic', label: 'Generic' },
              { id: 'real', label: 'Real Parts' },
              { id: 'industrial', label: 'Industrial' },
            ] as const
          ).map((tier) => {
            const active = selectedTier === tier.id;
            return (
              <button
                key={tier.id}
                onClick={() => {
                  setSelectedTier(tier.id);
                  setSelectedSubCategory('all');
                  setSelectedSubSubType('all');
                }}
                className={`py-0.5 px-1 rounded text-[10px] font-mono font-medium transition-all text-center truncate ${
                  active
                    ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/60 font-semibold shadow-xs'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
                title={`Filter by ${tier.label} library tier`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>

        {/* Level 1 Category & Level 2 Family Type Row */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="relative">
            <select
              value={selectedGroup}
              onChange={(e) => {
                setSelectedGroup(e.target.value);
                setSelectedFamilyType('all');
                setSelectedSubCategory('all');
                setSelectedSubSubType('all');
              }}
              className="w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-md px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer pr-5 truncate"
              title="Filter by 25 Master Engineering Categories (Level 1)"
            >
              <option value="all">⚡ All Categories (25)</option>
              {MASTER_25_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={selectedFamilyType}
              onChange={(e) => {
                setSelectedFamilyType(e.target.value);
                setSelectedSubCategory('all');
                setSelectedSubSubType('all');
              }}
              disabled={availableFamilyTypes.length === 0}
              className="w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-md px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer pr-5 truncate"
              title="Filter by Family Type (Level 2)"
            >
              <option value="all">📦 All Family Types</option>
              {availableFamilyTypes.map((fam) => (
                <option key={fam} value={fam}>
                  {fam}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Level 3 Subtype & Level 4 Sub-Subtype Row */}
        {(availableSubCategories.length > 0 || availableSubSubTypes.length > 0) && (
          <div className="grid grid-cols-1 gap-1.5">
            {availableSubCategories.length > 0 && (
              <div className="relative">
                <select
                  value={selectedSubCategory}
                  onChange={(e) => {
                    setSelectedSubCategory(e.target.value);
                    setSelectedSubSubType('all');
                  }}
                  className="w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-md px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer pr-5 truncate"
                  title="Filter by Subtype (Level 3)"
                >
                  <option value="all">🏷️ All Subtypes</option>
                  {availableSubCategories.map((sub) => {
                    const label = sub
                      .replace(/_/g, ' ')
                      .replace(/\b\w/g, (c) => c.toUpperCase());
                    return (
                      <option key={sub} value={sub}>
                        {label}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}

            {availableSubSubTypes.length > 0 && (
              <div className="relative">
                <select
                  value={selectedSubSubType}
                  onChange={(e) => setSelectedSubSubType(e.target.value)}
                  className="w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-md px-2 py-1 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer pr-5 truncate"
                  title="Filter by Sub-Subtype / Variant (Level 4)"
                >
                  <option value="all">🔬 All Sub-Subtypes ({availableSubSubTypes.length})</option>
                  {availableSubSubTypes.map((subSub) => (
                    <option key={subSub} value={subSub}>
                      {subSub}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* STEP 1: PRO EDA COMPACT 2-COLUMN GRID DISPLAY */}
      <div className="flex-1 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-800">
        {displayTemplates.length === 0 ? (
          <div className="text-center py-12 text-xs text-slate-500 font-mono space-y-2">
            <div>No components matching active search &amp; filter.</div>
            <button
              onClick={() => {
                setSearch('');
                setSelectedTier('all');
                setSelectedGroup('all');
                setSelectedFamilyType('all');
                setSelectedSubCategory('all');
                setSelectedSubSubType('all');
              }}
              className="text-emerald-400 hover:underline text-[11px]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {visibleTemplates.map((item) => {
              const displayName = item.subSubType || item.name;
              const shortName = displayName
                .replace(/\(ATmega2560\)/gi, '')
                .replace(/\(ATmega328P\)/gi, '')
                .replace(/R3|V3/gi, '')
                .replace(/\s+/g, ' ')
                .trim();

              const simInfo = getSimulationBadgeInfo(item.simulationStatus);
              const pkgCode = item.physicalSpec?.packageCode || item.packageType || 'THT';
              const rawMount = (item.mountingType || item.physicalSpec?.mountingType || item.packageType || 'THT').toUpperCase();
              const isSmdBadge = rawMount === 'SMD' || item.packageType === 'SMD';
              const mountLabel = isSmdBadge ? 'SMD' : rawMount.includes('DIN') || rawMount === 'CHASSIS' ? 'CHASSIS' : item.packageType === 'Module' ? 'MOD' : 'THT';
              const mountBadgeCls = isSmdBadge
                ? 'bg-amber-950/90 text-amber-300 border border-amber-700/60'
                : mountLabel === 'CHASSIS'
                ? 'bg-purple-950/90 text-purple-300 border border-purple-700/60'
                : mountLabel === 'MOD'
                ? 'bg-indigo-950/90 text-indigo-300 border border-indigo-700/60'
                : 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60';

              return (
                <div
                  key={item.templateId || (item.type + item.name)}
                  onClick={() => handleAdd(item)}
                  className="group bg-slate-900/70 hover:bg-slate-800/90 border border-slate-800/80 hover:border-emerald-500/70 rounded-lg p-2 transition-all flex flex-col justify-between gap-1 shadow-sm cursor-pointer select-none relative"
                  title={`${item.familyType || ''} → ${item.subType || item.subCategory || ''} → ${item.subSubType || item.name} (${item.defaultValue}) [${mountLabel} · ${pkgCode} · ${item.pins.length}P] — Click to place`}
                >
                  {/* Top: IEEE Vector Symbol Glyph */}
                  <div className="h-7 w-full flex items-center justify-center bg-slate-950/60 rounded border border-slate-800/60 group-hover:border-emerald-500/40 transition-colors">
                    <LibrarySymbolGlyph symbolSvg={item.symbolSvg} type={item.type} />
                  </div>

                  {/* Middle: Short Name & Default Value */}
                  <div className="min-w-0">
                    <h4 className="text-[11px] font-semibold text-slate-200 group-hover:text-emerald-300 transition-colors truncate">
                      {shortName}
                    </h4>
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 mt-0.5">
                      <span className="text-emerald-400 font-semibold truncate max-w-[52px]" title={item.defaultValue}>
                        {item.defaultValue}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {/* SMD vs THT Badge */}
                        <span
                          className={`text-[7.5px] font-mono px-1 py-0 rounded font-bold uppercase ${mountBadgeCls}`}
                          title={`Mounting: ${mountLabel} · Footprint: ${item.footprint || pkgCode}`}
                        >
                          {mountLabel}
                        </span>
                        {/* Simulation Status Badge */}
                        <span
                          className={`text-[8px] font-mono px-1 py-0 rounded font-semibold uppercase ${simInfo.badgeClass}`}
                          title={`Simulation: ${simInfo.label} (${item.simulationStatus || 'full_mna'})`}
                        >
                          {simInfo.label}
                        </span>
                        {/* Package Code & Pin Count */}
                        <span
                          className="text-slate-400 uppercase text-[8px] max-w-[38px] truncate"
                          title={pkgCode}
                        >
                          {pkgCode}
                        </span>
                        <span className="text-[7.5px] font-mono px-1 py-0 rounded bg-slate-950 text-emerald-400 border border-slate-800">
                          {item.pins.length}P
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Subtle hover plus badge */}
                  <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-emerald-600 text-white rounded p-0.5">
                    <Plus className="w-2.5 h-2.5" />
                  </div>
                </div>
              );
              })}
            </div>
            {displayTemplates.length > visibleTemplates.length && (
              <button
                type="button"
                onClick={() => setDisplayLimit((prev) => prev + 120)}
                className="w-full mt-2 py-1.5 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-mono text-emerald-400 transition-colors"
              >
                Load More ({visibleTemplates.length} / {displayTemplates.length})
              </button>
            )}
          </>
        )}
      </div>

      {/* Footer Status Bar */}
      <div className="p-2 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between text-[10px] text-slate-400 font-mono">
        <span>{displayTemplates.length} distinct types</span>
        <span className="text-slate-500">Click to place</span>
      </div>

      {/* Draggable Resize Handle */}
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          isResizingRef.current = true;
        }}
        className="absolute top-0 right-0 w-1.5 h-full cursor-col-resize hover:bg-emerald-500/60 active:bg-emerald-500 transition-colors z-30"
        title="Drag to resize library panel"
      />
    </aside>
  );
});
