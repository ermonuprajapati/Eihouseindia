import type { ComponentTaxonomyEntry } from './types';

export const RESISTOR_TAXONOMY_ENTRIES: ComponentTaxonomyEntry[] = [
  {
    "templateId": "res_carbon_comp_rc07_10k",
    "category25Id": "resistors",
    "familyType": "Carbon Composition Resistors",
    "subType": "Standard Carbon Composition",
    "subSubType": "RC07 10kΩ 5% 0.25W Axial",
    "series": "RC07",
    "type": "RESISTOR",
    "name": "10kΩ Carbon Composition Resistor 0.25W (RC07)",
    "componentName": "10kΩ Carbon Composition Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Carbon Composition",
    "libraryTier": "real",
    "manufacturer": "Stackpole Electronics / Ohmite",
    "partNumber": "RC14JT10K0",
    "manufacturerPartNumber": "RC14JT10K0",
    "datasheetUrl": "https://www.seielect.com/catalog/sei-rc.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.05,
      "powerRatingW": 0.25,
      "voltageMaxV": 250,
      "tcrPpm": 1200
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±5%",
      "Power Rating": "0.25 W @ 70°C",
      "Max Working Voltage": "250 V",
      "Dielectric Withstanding Voltage": "500 V",
      "TCR": "±1200 ppm/°C",
      "Pulse Energy": "High pulse withstand / Non-inductive",
      "Operating Temp": "-55°C to +150°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#5c4033",
      "bandColors": [
        "#964B00",
        "#000000",
        "#FFA500",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Solid carbon composition resistor with superior pulse energy absorption and zero inductance."
  },
  {
    "templateId": "res_carbon_comp_rc20_470k",
    "category25Id": "resistors",
    "familyType": "Carbon Composition Resistors",
    "subType": "Half-Watt Carbon Composition",
    "subSubType": "RC20 470kΩ 5% 0.5W Axial",
    "series": "RC20",
    "type": "RESISTOR",
    "name": "470kΩ Carbon Composition Resistor 0.5W (RC20)",
    "componentName": "470kΩ Carbon Comp Resistor 0.5W",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Carbon Composition",
    "libraryTier": "real",
    "manufacturer": "Stackpole Electronics / Ohmite",
    "partNumber": "RC12JT470K",
    "manufacturerPartNumber": "RC12JT470K",
    "datasheetUrl": "https://www.seielect.com/catalog/sei-rc.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "470kΩ",
    "defaultParams": {
      "resistance": 470000,
      "tolerance": 0.05,
      "powerRatingW": 0.5,
      "voltageMaxV": 350,
      "tcrPpm": 1200
    },
    "datasheetRatings": {
      "Resistance": "470 kΩ",
      "Tolerance": "±5%",
      "Power Rating": "0.5 W @ 70°C",
      "Max Working Voltage": "350 V",
      "TCR": "±1200 ppm/°C",
      "Operating Temp": "-55°C to +150°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#5c4033",
      "bandColors": [
        "#FFFF00",
        "#800080",
        "#FFA500",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -35,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 35,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0309_P10.16mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Half-watt solid carbon composition resistor engineered for high-voltage and pulse-withstand snubbers."
  },
  {
    "templateId": "res_carbon_film_cfr25_10k",
    "category25Id": "resistors",
    "familyType": "Carbon Film Resistors",
    "subType": "General Carbon Film",
    "subSubType": "CFR-25 10kΩ 5% 0.25W Axial",
    "series": "CFR-25",
    "type": "RESISTOR",
    "name": "10kΩ Carbon Film Resistor 0.25W (CFR-25)",
    "componentName": "10kΩ Carbon Film Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Carbon Film",
    "libraryTier": "generic",
    "manufacturer": "Yageo",
    "partNumber": "CFR-25JR-52-10K",
    "manufacturerPartNumber": "CFR-25JR-52-10K",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_cfr_1.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.05,
      "powerRatingW": 0.25,
      "voltageMaxV": 250,
      "tcrPpm": 350
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±5%",
      "Power Rating": "0.25 W",
      "Max Working Voltage": "250 V",
      "Max Overload Voltage": "500 V",
      "TCR": "-350 to +350 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#e8d8b5",
      "bandColors": [
        "#964B00",
        "#000000",
        "#FFA500",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Standard 1/4W carbon film through-hole resistor with tan coating and 4-band EIA color coding."
  },
  {
    "templateId": "res_carbon_film_cfr50_1k",
    "category25Id": "resistors",
    "familyType": "Carbon Film Resistors",
    "subType": "General Carbon Film",
    "subSubType": "CFR-50 1kΩ 5% 0.5W Axial",
    "series": "CFR-50",
    "type": "RESISTOR",
    "name": "1kΩ Carbon Film Resistor 0.5W (CFR-50)",
    "componentName": "1kΩ Carbon Film Resistor 0.5W",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Carbon Film",
    "libraryTier": "generic",
    "manufacturer": "Yageo",
    "partNumber": "CFR-50JR-52-1K",
    "manufacturerPartNumber": "CFR-50JR-52-1K",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_cfr_1.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "1kΩ",
    "defaultParams": {
      "resistance": 1000,
      "tolerance": 0.05,
      "powerRatingW": 0.5,
      "voltageMaxV": 350,
      "tcrPpm": 350
    },
    "datasheetRatings": {
      "Resistance": "1 kΩ",
      "Tolerance": "±5%",
      "Power Rating": "0.5 W",
      "Max Working Voltage": "350 V",
      "TCR": "-350 to +350 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#e8d8b5",
      "bandColors": [
        "#964B00",
        "#000000",
        "#FF0000",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -35,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 35,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0309_P10.16mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Half-watt carbon film resistor providing high dielectric breakdown and stable general-purpose operation."
  },
  {
    "templateId": "res_metal_film_mrs25_10k",
    "category25Id": "resistors",
    "familyType": "Metal Film Resistors",
    "subType": "Precision Metal Film",
    "subSubType": "MRS25 10kΩ 1% 0.6W Axial",
    "series": "MRS25",
    "type": "RESISTOR",
    "name": "10kΩ Precision Metal Film Resistor 0.6W (MRS25)",
    "componentName": "10kΩ Precision Metal Film Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Film",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "MRS25000C1002FCT00",
    "manufacturerPartNumber": "MRS25000C1002FCT00",
    "datasheetUrl": "https://www.vishay.com/docs/28724/mrs16m25.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.01,
      "powerRatingW": 0.6,
      "voltageMaxV": 350,
      "tcrPpm": 50
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.6 W @ 70°C",
      "Max Working Voltage": "350 V",
      "TCR": "±50 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#0284c7",
      "bandColors": [
        "#964B00",
        "#000000",
        "#000000",
        "#FF0000",
        "#964B00"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Precision leaded metal film resistor with blue lacquered coating, 5-band EIA code, and low 50ppm/°C drift."
  },
  {
    "templateId": "res_metal_film_cmf55_100k",
    "category25Id": "resistors",
    "familyType": "Metal Film Resistors",
    "subType": "Ultra-Precision Metal Film",
    "subSubType": "CMF55 100kΩ 0.1% 0.25W Axial",
    "series": "CMF55",
    "type": "RESISTOR",
    "name": "100kΩ Ultra-Precision Metal Film Resistor (CMF55)",
    "componentName": "100kΩ 0.1% Metal Film Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Film",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Dale",
    "partNumber": "CMF55100K00BEEB",
    "manufacturerPartNumber": "CMF55100K00BEEB",
    "datasheetUrl": "https://www.vishay.com/docs/31018/cmfind.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "100kΩ",
    "defaultParams": {
      "resistance": 100000,
      "tolerance": 0.001,
      "powerRatingW": 0.25,
      "voltageMaxV": 250,
      "tcrPpm": 25
    },
    "datasheetRatings": {
      "Resistance": "100 kΩ",
      "Tolerance": "±0.1%",
      "Power Rating": "0.25 W",
      "Max Working Voltage": "250 V",
      "TCR": "±25 ppm/°C",
      "Noise": "< -40 dB",
      "Operating Temp": "-55°C to +175°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 175,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#0369a1",
      "bandColors": [
        "#964B00",
        "#000000",
        "#000000",
        "#FFA500",
        "#800080"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Industrial ultra-precision metal film resistor offering ±0.1% tolerance and ultra-low thermal noise."
  },
  {
    "templateId": "res_metal_film_melf_mmb0207_10k",
    "category25Id": "resistors",
    "familyType": "Metal Film Resistors",
    "subType": "MELF Metal Film (SMD)",
    "subSubType": "MMB 0207 10kΩ 1% 0.4W MELF",
    "series": "MMB0207",
    "type": "RESISTOR",
    "name": "10kΩ MELF Precision Resistor 0.4W (MMB 0207)",
    "componentName": "10kΩ MELF Metal Film Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Film",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Beyschlag",
    "partNumber": "MMB02070C1002FB100",
    "manufacturerPartNumber": "MMB02070C1002FB100",
    "datasheetUrl": "https://www.vishay.com/docs/28713/melfprof.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.01,
      "powerRatingW": 0.4,
      "voltageMaxV": 350,
      "tcrPpm": 50
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.4 W @ 70°C",
      "Max Working Voltage": "350 V",
      "TCR": "±50 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#0284c7",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_MELF_DIN0207",
    "model3d": "resistor_smd_0805",
    "width": 50,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Cylindrical SMD MELF metal film resistor with supreme surge proof and pulse load capability."
  },
  {
    "templateId": "res_metal_oxide_pr01_1w_10k",
    "category25Id": "resistors",
    "familyType": "Metal Oxide Film Resistors",
    "subType": "Flameproof Power Metal Oxide",
    "subSubType": "PR01 10kΩ 5% 1.0W Axial",
    "series": "PR01",
    "type": "RESISTOR",
    "name": "10kΩ Metal Oxide Power Resistor 1W (PR01)",
    "componentName": "10kΩ 1W Metal Oxide Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Oxide",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "PR01000101002JR500",
    "manufacturerPartNumber": "PR01000101002JR500",
    "datasheetUrl": "https://www.vishay.com/docs/28730/pr010203.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.05,
      "powerRatingW": 1,
      "voltageMaxV": 500,
      "tcrPpm": 250
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±5%",
      "Power Rating": "1.0 W @ 70°C",
      "Max Working Voltage": "500 V",
      "TCR": "±250 ppm/°C",
      "Coating": "Non-flammable silicon lacquer",
      "Operating Temp": "-55°C to +200°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 200,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#94a3b8",
      "bandColors": [
        "#964B00",
        "#000000",
        "#FFA500",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Compact 1W metal oxide film power resistor with flameproof coating and 500V overload withstand."
  },
  {
    "templateId": "res_metal_oxide_pr02_2w_100r",
    "category25Id": "resistors",
    "familyType": "Metal Oxide Film Resistors",
    "subType": "Flameproof Power Metal Oxide",
    "subSubType": "PR02 100Ω 5% 2.0W Axial",
    "series": "PR02",
    "type": "RESISTOR",
    "name": "100Ω Metal Oxide Power Resistor 2W (PR02)",
    "componentName": "100Ω 2W Metal Oxide Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Oxide",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "PR02000201000JR500",
    "manufacturerPartNumber": "PR02000201000JR500",
    "datasheetUrl": "https://www.vishay.com/docs/28730/pr010203.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "100Ω",
    "defaultParams": {
      "resistance": 100,
      "tolerance": 0.05,
      "powerRatingW": 2,
      "voltageMaxV": 500,
      "tcrPpm": 250
    },
    "datasheetRatings": {
      "Resistance": "100 Ω",
      "Tolerance": "±5%",
      "Power Rating": "2.0 W @ 70°C",
      "Max Working Voltage": "500 V",
      "TCR": "±250 ppm/°C",
      "Operating Temp": "-55°C to +200°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 200,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#94a3b8",
      "bandColors": [
        "#964B00",
        "#000000",
        "#964B00",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -35,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 35,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0411_P12.70mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "High-surge 2W metal oxide film power resistor designed for power supply snubbers and inrush damping."
  },
  {
    "templateId": "res_metal_oxide_pr03_3w_470r",
    "category25Id": "resistors",
    "familyType": "Metal Oxide Film Resistors",
    "subType": "Flameproof Power Metal Oxide",
    "subSubType": "PR03 470Ω 5% 3.0W Axial",
    "series": "PR03",
    "type": "RESISTOR",
    "name": "470Ω Metal Oxide Power Resistor 3W (PR03)",
    "componentName": "470Ω 3W Metal Oxide Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Oxide",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "PR03000204700JR500",
    "manufacturerPartNumber": "PR03000204700JR500",
    "datasheetUrl": "https://www.vishay.com/docs/28730/pr010203.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "470Ω",
    "defaultParams": {
      "resistance": 470,
      "tolerance": 0.05,
      "powerRatingW": 3,
      "voltageMaxV": 750,
      "tcrPpm": 250
    },
    "datasheetRatings": {
      "Resistance": "470 Ω",
      "Tolerance": "±5%",
      "Power Rating": "3.0 W @ 70°C",
      "Max Working Voltage": "750 V",
      "TCR": "±250 ppm/°C",
      "Operating Temp": "-55°C to +200°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 200,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#94a3b8",
      "bandColors": [
        "#FFFF00",
        "#800080",
        "#964B00",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -40,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 40,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0614_P15.24mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Heavy duty 3W metal oxide power resistor with 750V rating and complete non-flammability."
  },
  {
    "templateId": "res_smd_0402_10k",
    "category25Id": "resistors",
    "familyType": "Thick Film Chip Resistors (SMD)",
    "subType": "Ultra-Compact Thick Film Chip",
    "subSubType": "RC0402 10kΩ 1% 0.0625W 0402",
    "series": "RC0402",
    "type": "RESISTOR",
    "name": "10kΩ SMD Chip Resistor 0402 (RC0402)",
    "componentName": "10kΩ 0402 SMD Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thick Film SMD",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "RC0402FR-0710KL",
    "manufacturerPartNumber": "RC0402FR-0710KL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_rc0402_7.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.01,
      "powerRatingW": 0.0625,
      "voltageMaxV": 50,
      "tcrPpm": 100
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.0625 W (1/16 W)",
      "Max Working Voltage": "50 V",
      "Package Code": "0402 (1005 Metric)",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0402_1005Metric",
    "model3d": "resistor_smd_0805",
    "width": 40,
    "height": 16,
    "symbolSvg": "resistor",
    "description": "Ultra-compact 0402 metric thick film chip resistor for high-density modern PCB layouts."
  },
  {
    "templateId": "res_smd_0603_10k",
    "category25Id": "resistors",
    "familyType": "Thick Film Chip Resistors (SMD)",
    "subType": "General Thick Film Chip",
    "subSubType": "RC0603 10kΩ 1% 0.1W 0603",
    "series": "RC0603",
    "type": "RESISTOR",
    "name": "10kΩ SMD Chip Resistor 0603 (RC0603)",
    "componentName": "10kΩ 0603 SMD Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thick Film SMD",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "RC0603FR-0710KL",
    "manufacturerPartNumber": "RC0603FR-0710KL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_rc0603_7.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.01,
      "powerRatingW": 0.1,
      "voltageMaxV": 75,
      "tcrPpm": 100
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.1 W (1/10 W)",
      "Max Working Voltage": "75 V",
      "Package Code": "0603 (1608 Metric)",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0603_1608Metric",
    "model3d": "resistor_smd_0805",
    "width": 45,
    "height": 18,
    "symbolSvg": "resistor",
    "description": "Industry standard 0603 SMD thick film chip resistor with reliable solderability."
  },
  {
    "templateId": "res_smd_0805_10k",
    "category25Id": "resistors",
    "familyType": "Thick Film Chip Resistors (SMD)",
    "subType": "General Thick Film Chip",
    "subSubType": "RC0805 10kΩ 1% 0.125W 0805",
    "series": "RC0805",
    "type": "RESISTOR",
    "name": "10kΩ SMD Chip Resistor 0805 (RC0805)",
    "componentName": "10kΩ 0805 SMD Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thick Film SMD",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "RC0805FR-0710KL",
    "manufacturerPartNumber": "RC0805FR-0710KL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_rc0805_7.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.01,
      "powerRatingW": 0.125,
      "voltageMaxV": 150,
      "tcrPpm": 100
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.125 W (1/8 W)",
      "Max Working Voltage": "150 V",
      "Package Code": "0805 (2012 Metric)",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "markingText": "103",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0805_2012Metric",
    "model3d": "resistor_smd_0805",
    "width": 50,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Ubiquitous 0805 surface mount chip resistor for general digital and analog electronics."
  },
  {
    "templateId": "res_smd_0805_0r_jumper",
    "category25Id": "resistors",
    "familyType": "Thick Film Chip Resistors (SMD)",
    "subType": "Zero-Ohm Jumper (SMD)",
    "subSubType": "RC0805 0Ω Jumper 2A Max 0805",
    "series": "RC0805",
    "type": "RESISTOR",
    "name": "0Ω SMD Jumper Resistor 0805 (RC0805)",
    "componentName": "0Ω 0805 SMD Jumper",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thick Film SMD",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "RC0805JR-070RL",
    "manufacturerPartNumber": "RC0805JR-070RL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_rc0805_7.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "0Ω",
    "defaultParams": {
      "resistance": 0.005,
      "tolerance": 0.05,
      "powerRatingW": 0.125,
      "maxCurrentA": 2
    },
    "datasheetRatings": {
      "Resistance": "0.005 Ω max",
      "Max Current": "2.0 A Continuous",
      "Peak Current": "5.0 A",
      "Package Code": "0805 (2012 Metric)",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "markingText": "000",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0805_2012Metric",
    "model3d": "resistor_smd_0805",
    "width": 50,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Zero-ohm SMD bridging jumper rated for 2A continuous link across PCB copper tracks."
  },
  {
    "templateId": "res_smd_1206_1k",
    "category25Id": "resistors",
    "familyType": "Thick Film Chip Resistors (SMD)",
    "subType": "Power Thick Film Chip",
    "subSubType": "RC1206 1kΩ 1% 0.25W 1206",
    "series": "RC1206",
    "type": "RESISTOR",
    "name": "1kΩ SMD Chip Resistor 1206 (RC1206)",
    "componentName": "1kΩ 1206 SMD Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thick Film SMD",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "RC1206FR-071KL",
    "manufacturerPartNumber": "RC1206FR-071KL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_rc1206_7.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "1kΩ",
    "defaultParams": {
      "resistance": 1000,
      "tolerance": 0.01,
      "powerRatingW": 0.25,
      "voltageMaxV": 200,
      "tcrPpm": 100
    },
    "datasheetRatings": {
      "Resistance": "1 kΩ",
      "Tolerance": "±1%",
      "Power Rating": "0.25 W (1/4 W)",
      "Max Working Voltage": "200 V",
      "Package Code": "1206 (3216 Metric)",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "markingText": "102",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_1206_3216Metric",
    "model3d": "resistor_smd_0805",
    "width": 55,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Quarter-watt 1206 surface mount resistor offering elevated thermal dissipation."
  },
  {
    "templateId": "res_thin_film_tnpw0805_10k",
    "category25Id": "resistors",
    "familyType": "Thin Film Precision Resistors (SMD)",
    "subType": "Ultra-Precision Thin Film",
    "subSubType": "TNPW0805 10kΩ 0.1% 0.125W 25ppm",
    "series": "TNPW0805",
    "type": "RESISTOR",
    "name": "10kΩ 0.1% Thin Film Precision Resistor (TNPW0805)",
    "componentName": "10kΩ 0.1% Thin Film Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Thin Film Precision",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Dale",
    "partNumber": "TNPW080510K0BEEA",
    "manufacturerPartNumber": "TNPW080510K0BEEA",
    "datasheetUrl": "https://www.vishay.com/docs/28758/tnpw_e3.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.001,
      "powerRatingW": 0.125,
      "voltageMaxV": 150,
      "tcrPpm": 25
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±0.1%",
      "Power Rating": "0.125 W",
      "Max Working Voltage": "150 V",
      "TCR": "±25 ppm/°C",
      "AEC-Q200": "Automotive Grade Qualified",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#0f172a",
      "markingText": "1002B",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0805_2012Metric",
    "model3d": "resistor_smd_0805",
    "width": 50,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Automotive-grade ultra-precision thin film chip resistor with 25ppm TCR and superior moisture resistance."
  },
  {
    "templateId": "res_foil_z201_10k",
    "category25Id": "resistors",
    "familyType": "Metal Foil Ultra-Precision Resistors",
    "subType": "Bulk Metal Foil",
    "subSubType": "Z201 10kΩ 0.005% 0.4W Radial",
    "series": "Z201",
    "type": "RESISTOR",
    "name": "10kΩ 0.005% Bulk Metal Foil Resistor (Z201)",
    "componentName": "10kΩ Bulk Metal Foil Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Metal Foil",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Precision Group (VPG)",
    "partNumber": "Y145310K0000V9L",
    "manufacturerPartNumber": "Y145310K0000V9L",
    "datasheetUrl": "https://vpgfoil.com/docs/63060/zseries.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ",
    "defaultParams": {
      "resistance": 10000,
      "tolerance": 0.00005,
      "powerRatingW": 0.4,
      "voltageMaxV": 300,
      "tcrPpm": 0.2
    },
    "datasheetRatings": {
      "Resistance": "10 kΩ",
      "Tolerance": "±0.005%",
      "Power Rating": "0.4 W @ 70°C",
      "Max Working Voltage": "300 V",
      "TCR": "±0.2 ppm/°C typical",
      "Load Life Stability": "0.005% (50 ppm) @ 70°C 2000h",
      "Thermal EMF": "< 0.05 µV/°C",
      "Operating Temp": "-55°C to +175°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 175,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#1e1b4b",
      "markingText": "Z201 10K 0.005%"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Radial_Power_L8.5mm_W3.8mm_P5.08mm",
    "model3d": "resistor_axial_horiz",
    "width": 50,
    "height": 24,
    "symbolSvg": "resistor",
    "description": "Gold-standard Bulk Metal Foil laboratory reference resistor with unmatched 0.2ppm/°C stability."
  },
  {
    "templateId": "res_wirewound_cement_sqp5w_10r",
    "category25Id": "resistors",
    "familyType": "Wirewound Power Resistors",
    "subType": "Power Ceramic Cement Block",
    "subSubType": "SQP5W 10Ω 5% 5W Axial Cement",
    "series": "SQP5W",
    "type": "RESISTOR",
    "name": "10Ω 5W Ceramic Cement Power Resistor (SQP5W)",
    "componentName": "10Ω 5W Cement Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Wirewound",
    "libraryTier": "real",
    "manufacturer": "RoyalOhm",
    "partNumber": "SQP500JB-10R",
    "manufacturerPartNumber": "SQP500JB-10R",
    "datasheetUrl": "http://www.royalohm.com/pdf/cement_wirewound.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10Ω",
    "defaultParams": {
      "resistance": 10,
      "tolerance": 0.05,
      "powerRatingW": 5,
      "voltageMaxV": 350,
      "tcrPpm": 300
    },
    "datasheetRatings": {
      "Resistance": "10 Ω",
      "Tolerance": "±5%",
      "Power Rating": "5.0 W @ 70°C",
      "Max Working Voltage": "350 V",
      "Dielectric Withstand": "1000 V AC",
      "TCR": "±300 ppm/°C",
      "Operating Temp": "-55°C to +275°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 275,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#f8fafc",
      "markingText": "5W 10Ω J"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -45,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 45,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_Power_L22.0mm_W9.5mm_P25.40mm",
    "model3d": "resistor_axial_horiz",
    "width": 80,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "High-power rectangular white ceramic cement wirewound resistor with inorganic silicon filler."
  },
  {
    "templateId": "res_wirewound_chassis_hs25_8r",
    "category25Id": "resistors",
    "familyType": "Wirewound Power Resistors",
    "subType": "Aluminium Finned Chassis Mount",
    "subSubType": "HS25 8Ω 5% 25W Finned Chassis",
    "series": "HS25",
    "type": "RESISTOR",
    "name": "8Ω 25W Aluminium Housed Chassis Resistor (HS25)",
    "componentName": "8Ω 25W Chassis Mount Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Wirewound",
    "libraryTier": "real",
    "manufacturer": "Arcol / Ohmite",
    "partNumber": "HS25 8R J",
    "manufacturerPartNumber": "HS25 8R J",
    "datasheetUrl": "https://www.arcolresistors.com/wp-content/uploads/2018/10/HS-Datasheet.pdf",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "defaultValue": "8Ω",
    "defaultParams": {
      "resistance": 8,
      "tolerance": 0.05,
      "powerRatingW": 25,
      "voltageMaxV": 550,
      "tcrPpm": 100
    },
    "datasheetRatings": {
      "Resistance": "8 Ω",
      "Tolerance": "±5%",
      "Power Rating (with Heatsink)": "25.0 W",
      "Power Rating (in Free Air)": "12.5 W",
      "Max Working Voltage": "550 V",
      "Dielectric Withstand": "2500 V AC",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +200°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 200,
    "cad3dDescriptor": {
      "bodyShape": "chassis_finned",
      "bodyColor": "#eab308",
      "markingText": "ARCOL HS25 8R J"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -50,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 50,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Chassis_Mount_Arcol_HS25",
    "model3d": "resistor_axial_horiz",
    "width": 90,
    "height": 35,
    "symbolSvg": "resistor",
    "description": "Gold anodized extruded aluminum housed power resistor with integrated heat sink mounting lugs."
  },
  {
    "templateId": "res_shunt_wsl2512_10mr",
    "category25Id": "resistors",
    "familyType": "Metal Strip / Current-Sense Shunts",
    "subType": "2-Terminal Metal Strip Shunt",
    "subSubType": "WSL2512 10mΩ 1% 1W SMD Shunt",
    "series": "WSL2512",
    "type": "RESISTOR",
    "name": "10mΩ Current Sense Metal Strip Shunt (WSL2512)",
    "componentName": "10mΩ Current Shunt Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Current Sense",
    "libraryTier": "real",
    "manufacturer": "Vishay Dale",
    "partNumber": "WSL2512R0100FEA",
    "manufacturerPartNumber": "WSL2512R0100FEA",
    "datasheetUrl": "https://www.vishay.com/docs/30100/wsl.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10mΩ",
    "defaultParams": {
      "resistance": 0.01,
      "tolerance": 0.01,
      "powerRatingW": 1,
      "tcrPpm": 75
    },
    "datasheetRatings": {
      "Resistance": "10 mΩ (0.010 Ω)",
      "Tolerance": "±1%",
      "Power Rating": "1.0 W @ 70°C",
      "Max Current": "10 A RMS",
      "Inductance": "< 2 nH",
      "TCR": "±75 ppm/°C",
      "Operating Temp": "-65°C to +170°C"
    },
    "operatingTempMinC": -65,
    "operatingTempMaxC": 170,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#334155",
      "markingText": "R010",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_2512_6332Metric",
    "model3d": "resistor_smd_0805",
    "width": 60,
    "height": 25,
    "symbolSvg": "resistor",
    "description": "Precision low-resistance solid metal strip current sensor with extreme 10A current rating."
  },
  {
    "templateId": "res_shunt_kelvin_wsk2512_5mr",
    "category25Id": "resistors",
    "familyType": "Metal Strip / Current-Sense Shunts",
    "subType": "4-Terminal Kelvin Current-Sense Shunt",
    "subSubType": "WSK2512 5mΩ 1% 1W 4-Pin Kelvin",
    "series": "WSK2512",
    "type": "RESISTOR",
    "name": "5mΩ 4-Terminal Kelvin Shunt (WSK2512)",
    "componentName": "5mΩ 4-Pin Kelvin Current Shunt",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Current Sense",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Dale",
    "partNumber": "WSK25125L000FEA",
    "manufacturerPartNumber": "WSK25125L000FEA",
    "datasheetUrl": "https://www.vishay.com/docs/30166/wsk2512.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "5mΩ",
    "defaultParams": {
      "resistance": 0.005,
      "tolerance": 0.01,
      "powerRatingW": 1,
      "tcrPpm": 35
    },
    "datasheetRatings": {
      "Resistance": "5 mΩ (0.005 Ω)",
      "Tolerance": "±1%",
      "Power Rating": "1.0 W",
      "Configuration": "4-Terminal Kelvin (Force+, Sense+, Sense-, Force-)",
      "TCR": "±35 ppm/°C",
      "Inductance": "< 0.5 nH",
      "Operating Temp": "-65°C to +170°C"
    },
    "operatingTempMinC": -65,
    "operatingTempMaxC": 170,
    "cad3dDescriptor": {
      "bodyShape": "kelvin_4pin",
      "bodyColor": "#1e293b",
      "markingText": "R005-4T",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "Force+",
        "x": 35,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "Sense+",
        "x": 15,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "Sense-",
        "x": -15,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "Force-",
        "x": -35,
        "y": -10,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_Kelvin_4Pin_2512",
    "model3d": "resistor_smd_0805",
    "width": 70,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "True 4-wire Kelvin current-sense shunt eliminating lead and contact resistance errors for battery management systems."
  },
  {
    "templateId": "res_ceramic_comp_cc12_47r",
    "category25Id": "resistors",
    "familyType": "Ceramic Composition Resistors",
    "subType": "High-Surge Ceramic Composition",
    "subSubType": "CC1/2 47Ω 10% 0.5W Axial Pulse",
    "series": "CC",
    "type": "RESISTOR",
    "name": "47Ω Ceramic Composition Pulse Resistor 0.5W (CC1/2)",
    "componentName": "47Ω Ceramic Composition Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "Ceramic Composition",
    "libraryTier": "industrial",
    "manufacturer": "Ohmite / Kanthal",
    "partNumber": "CC12JT47R0",
    "manufacturerPartNumber": "CC12JT47R0",
    "datasheetUrl": "https://www.ohmite.com/assets/docs/res_ox_oy.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "47Ω",
    "defaultParams": {
      "resistance": 47,
      "tolerance": 0.1,
      "powerRatingW": 0.5,
      "voltageMaxV": 400,
      "energyJ": 30
    },
    "datasheetRatings": {
      "Resistance": "47 Ω",
      "Tolerance": "±10%",
      "Power Rating": "0.5 W",
      "Max Impulse Energy": "30 Joules",
      "Peak Voltage": "14 kV",
      "Inductance": "Zero Non-Inductive Solid Body",
      "Operating Temp": "-55°C to +220°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 220,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#78350f",
      "bandColors": [
        "#FFFF00",
        "#800080",
        "#000000",
        "#C0C0C0"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0309_P10.16mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "High-energy solid ceramic composition resistor capable of absorbing severe 14kV pulse energy surges without arcing."
  },
  {
    "templateId": "res_high_voltage_vr37_10m",
    "category25Id": "resistors",
    "familyType": "High-Voltage / Fusible Resistors",
    "subType": "High-Voltage Metal Glaze",
    "subSubType": "VR37 10MΩ 5% 0.5W 3500V Axial",
    "series": "VR37",
    "type": "RESISTOR",
    "name": "10MΩ High-Voltage Metal Glaze Resistor (VR37)",
    "componentName": "10MΩ 3500V High-Voltage Resistor",
    "designatorPrefix": "R",
    "category": "passive",
    "subCategory": "High Voltage",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "VR37000001005JR500",
    "manufacturerPartNumber": "VR37000001005JR500",
    "datasheetUrl": "https://www.vishay.com/docs/28736/vr25vr37vr68.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10MΩ",
    "defaultParams": {
      "resistance": 10000000,
      "tolerance": 0.05,
      "powerRatingW": 0.5,
      "voltageMaxV": 3500,
      "tcrPpm": 200
    },
    "datasheetRatings": {
      "Resistance": "10 MΩ",
      "Tolerance": "±5%",
      "Power Rating": "0.5 W @ 70°C",
      "Max Working Voltage": "3500 V DC / 2500 V AC RMS",
      "TCR": "±200 ppm/°C",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#1e3a8a",
      "bandColors": [
        "#964B00",
        "#000000",
        "#0000FF",
        "#FFD700"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -35,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 35,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0309_P10.16mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "High-ohmic, high-voltage metal glaze resistor with guaranteed 3.5kV continuous voltage rating."
  },
  {
    "templateId": "res_fusible_nfr25_10r",
    "category25Id": "resistors",
    "familyType": "High-Voltage / Fusible Resistors",
    "subType": "Flameproof Fusible Resistor",
    "subSubType": "NFR25 10Ω 5% 0.33W Axial Fusible",
    "series": "NFR25",
    "type": "RESISTOR",
    "name": "10Ω Fusible Flameproof Resistor (NFR25)",
    "componentName": "10Ω Safety Fusible Resistor",
    "designatorPrefix": "RF",
    "category": "protection",
    "subCategory": "Fusible",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "NFR2500001009JR500",
    "manufacturerPartNumber": "NFR2500001009JR500",
    "datasheetUrl": "https://www.vishay.com/docs/28729/nfr25.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10Ω",
    "defaultParams": {
      "resistance": 10,
      "tolerance": 0.05,
      "powerRatingW": 0.33,
      "fusingPowerW": 10
    },
    "datasheetRatings": {
      "Resistance": "10 Ω",
      "Tolerance": "±5%",
      "Power Rating": "0.33 W @ 70°C",
      "Fusing Characteristic": "Opens cleanly without flame at >10W overload",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#475569",
      "bandColors": [
        "#964B00",
        "#000000",
        "#000000",
        "#FFD700",
        "#FFFFFF"
      ]
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Fusing safety resistor that opens without flame or smoke under sustained mains circuit faults."
  },
  {
    "templateId": "pot_rotary_rk09k_10k",
    "category25Id": "resistors",
    "familyType": "Potentiometers",
    "subType": "Rotary Single-Turn",
    "subSubType": "RK09K 10kΩ Linear B 3-Pin THT",
    "series": "RK09K",
    "type": "POTENTIOMETER",
    "name": "10kΩ Linear Rotary Potentiometer (RK09K)",
    "componentName": "10kΩ Rotary Potentiometer",
    "designatorPrefix": "RV",
    "category": "passive",
    "subCategory": "Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Alps Alpine",
    "partNumber": "RK09K1130AH1",
    "manufacturerPartNumber": "RK09K1130AH1",
    "datasheetUrl": "https://tech.alpsalpine.com/e/products/detail/RK09K1130AH1/",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ Pot",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "taper": "B_Linear",
      "powerRatingW": 0.05,
      "rotationalAngleDeg": 280
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Resistance Taper": "Linear (1B)",
      "Tolerance": "±20%",
      "Power Rating": "0.05 W",
      "Rotational Life": "10,000 Cycles",
      "Total Rotation Angle": "280° ± 5°",
      "Operating Temp": "-10°C to +70°C"
    },
    "operatingTempMinC": -10,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "rotary_pot",
      "bodyColor": "#1e40af"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 30,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Alps_RK09K_Single_Vertical",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "Single-turn 9mm rotary potentiometer with linear taper and metal shaft for user interface controls."
  },
  {
    "templateId": "pot_rotary_rv24_10k_log",
    "category25Id": "resistors",
    "familyType": "Potentiometers",
    "subType": "Rotary Single-Turn Audio",
    "subSubType": "RV24 10kΩ Audio Log A 3-Pin THT",
    "series": "RV24",
    "type": "POTENTIOMETER",
    "name": "10kΩ Audio Log Potentiometer (RV24)",
    "componentName": "10kΩ Audio Taper Potentiometer",
    "designatorPrefix": "RV",
    "category": "passive",
    "subCategory": "Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Alpha (Taiwan)",
    "partNumber": "RV24AF-10-15R1-A10K",
    "manufacturerPartNumber": "RV24AF-10-15R1-A10K",
    "datasheetUrl": "http://www.taiwanalpha.com/pdf/rv24af.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ Log",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "taper": "A_Logarithmic",
      "powerRatingW": 0.25,
      "rotationalAngleDeg": 300
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Resistance Taper": "Logarithmic (15A Audio)",
      "Power Rating": "0.25 W",
      "Rotational Angle": "300°",
      "Operating Temp": "-10°C to +70°C"
    },
    "operatingTempMinC": -10,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "rotary_pot",
      "bodyColor": "#334155"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 30,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Alpha_RV24_Vertical",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "Logarithmic audio taper 24mm potentiometer designed for human ear loudness compensation."
  },
  {
    "templateId": "pot_slide_pta4543_10k",
    "category25Id": "resistors",
    "familyType": "Potentiometers",
    "subType": "Linear Slide Potentiometer",
    "subSubType": "PTA4543 45mm 10kΩ Linear 3-Pin",
    "series": "PTA4543",
    "type": "POTENTIOMETER",
    "name": "10kΩ Slide Potentiometer 45mm (PTA4543)",
    "componentName": "10kΩ 45mm Slide Potentiometer",
    "designatorPrefix": "SL",
    "category": "passive",
    "subCategory": "Slide Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "PTA4543-2015DPB103",
    "manufacturerPartNumber": "PTA4543-2015DPB103",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/pta.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ Slider",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "strokeMm": 45,
      "powerRatingW": 0.25
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Travel Stroke": "45 mm",
      "Power Rating": "0.25 W",
      "Sliding Life": "15,000 Cycles",
      "Taper": "Linear (B)",
      "Operating Temp": "-10°C to +50°C"
    },
    "operatingTempMinC": -10,
    "operatingTempMaxC": 50,
    "cad3dDescriptor": {
      "bodyShape": "slide_pot",
      "bodyColor": "#334155"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -40,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 15,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 40,
        "y": -15,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Bourns_PTA4543_Slide",
    "model3d": "potentiometer",
    "width": 80,
    "height": 35,
    "symbolSvg": "potentiometer",
    "description": "45mm master fader linear slide potentiometer for audio mixing consoles and motor position controls."
  },
  {
    "templateId": "pot_precision_3590s_10k",
    "category25Id": "resistors",
    "familyType": "Potentiometers",
    "subType": "Multi-Turn Precision Wirewound",
    "subSubType": "3590S 10-Turn 10kΩ 2W Precision",
    "series": "3590S",
    "type": "POTENTIOMETER",
    "name": "10kΩ 10-Turn Precision Potentiometer (3590S)",
    "componentName": "10kΩ 10-Turn Precision Potentiometer",
    "designatorPrefix": "RV",
    "category": "passive",
    "subCategory": "Potentiometer",
    "libraryTier": "industrial",
    "manufacturer": "Bourns",
    "partNumber": "3590S-2-103L",
    "manufacturerPartNumber": "3590S-2-103L",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/3590.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ 10-Turn",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "turns": 10,
      "powerRatingW": 2,
      "linearity": 0.0025
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Tolerance": "±5%",
      "Independent Linearity": "±0.25%",
      "Electrical Travel": "3600° (10 Turns)",
      "Power Rating": "2.0 W @ 40°C",
      "Rotational Life": "1,000,000 Shaft Revolutions",
      "Operating Temp": "-40°C to +125°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "rotary_pot",
      "bodyColor": "#1e3a8a"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 30,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Bourns_3590S_Multiturn",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "High-reliability 10-turn wirewound precision potentiometer with ±0.25% independent linearity."
  },
  {
    "templateId": "pot_rotary_bourns_3386p_10k",
    "category25Id": "resistors",
    "familyType": "Trimmer Potentiometers (Trimpots)",
    "subType": "Single-Turn Cermet Trimpot",
    "subSubType": "Bourns 3386P 10kΩ 0.5W Vertical",
    "series": "3386P",
    "type": "POTENTIOMETER",
    "name": "10kΩ Trimpot Potentiometer (Bourns 3386P)",
    "componentName": "10kΩ Rotary Trimmer Potentiometer",
    "designatorPrefix": "VR",
    "category": "passive",
    "subCategory": "Trimmer Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "3386P-1-103LF",
    "manufacturerPartNumber": "3386P-1-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/3386.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ Trimpot",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "powerRatingW": 0.5,
      "rotationalAngleDeg": 280
    },
    "datasheetRatings": {
      "Standard Resistance Range": "10 Ω to 5 MΩ (Nominal 10 kΩ)",
      "Resistance Tolerance": "±10% std.",
      "Absolute Minimum Resistance": "1% or 2 Ω max.",
      "Contact Resistance Variation": "1.0% or 3 Ω max.",
      "Power Rating": "0.5 W @ 85°C (300V max)",
      "Temperature Range": "-55°C to +125°C",
      "Temperature Coefficient": "±100 ppm/°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "trimpot",
      "bodyColor": "#2563eb",
      "markingText": "3386P 103"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 25,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Bourns_3386P_Vertical",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "3/8 inch square single-turn cermet trimmer potentiometer for calibration and circuit tuning."
  },
  {
    "templateId": "pot_rotary_bourns_3362p_10k",
    "category25Id": "resistors",
    "familyType": "Trimmer Potentiometers (Trimpots)",
    "subType": "Single-Turn Cermet Trimpot",
    "subSubType": "Bourns 3362P 10kΩ 0.5W Top-Adjust",
    "series": "3362P",
    "type": "POTENTIOMETER",
    "name": "10kΩ Cermet Trimpot Top-Adjust (Bourns 3362P)",
    "componentName": "10kΩ Top-Adjust Trimpot",
    "designatorPrefix": "VR",
    "category": "passive",
    "subCategory": "Trimmer Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "3362P-1-103LF",
    "manufacturerPartNumber": "3362P-1-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/3362.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ Trimpot",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "powerRatingW": 0.5
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Tolerance": "±10%",
      "Power Rating": "0.5 W @ 70°C",
      "Rotational Life": "200 Cycles",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "trimpot",
      "bodyColor": "#2563eb",
      "markingText": "3362P 103"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 25,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Bourns_3362P_Vertical",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "Compact 1/4 inch single-turn top-adjust cermet trimmer potentiometer."
  },
  {
    "templateId": "pot_multiturn_bourns_3296w_10k",
    "category25Id": "resistors",
    "familyType": "Trimmer Potentiometers (Trimpots)",
    "subType": "Multi-Turn Precision Trimpot",
    "subSubType": "Bourns 3296W 10kΩ 25-Turn 0.5W",
    "series": "3296W",
    "type": "POTENTIOMETER",
    "name": "10kΩ 25-Turn Precision Trimpot (Bourns 3296W)",
    "componentName": "10kΩ 25-Turn Precision Trimmer",
    "designatorPrefix": "VR",
    "category": "passive",
    "subCategory": "Trimmer Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "3296W-1-103LF",
    "manufacturerPartNumber": "3296W-1-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/3296.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ 25-Turn",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "turns": 25,
      "powerRatingW": 0.5
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Tolerance": "±10%",
      "Turns": "25 Turns Nominal",
      "Power Rating": "0.5 W @ 70°C",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "trimpot",
      "bodyColor": "#1d4ed8",
      "markingText": "3296W 103"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 25,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Bourns_3296W_Vertical",
    "model3d": "potentiometer",
    "width": 60,
    "height": 40,
    "symbolSvg": "potentiometer",
    "description": "3/8 inch square 25-turn precision cermet trimmer potentiometer for high-resolution zeroing."
  },
  {
    "templateId": "pot_smd_bourns_3314j_10k",
    "category25Id": "resistors",
    "familyType": "Trimmer Potentiometers (Trimpots)",
    "subType": "SMD Cermet Trimmer",
    "subSubType": "Bourns 3314J 10kΩ 0.25W 4mm SMD",
    "series": "3314J",
    "type": "POTENTIOMETER",
    "name": "10kΩ SMD Cermet Trimmer (Bourns 3314J)",
    "componentName": "10kΩ 4mm SMD Trimmer Potentiometer",
    "designatorPrefix": "VR",
    "category": "passive",
    "subCategory": "Trimmer Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "3314J-1-103E",
    "manufacturerPartNumber": "3314J-1-103E",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/3314.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ SMD Trim",
    "defaultParams": {
      "resistance": 10000,
      "wiperPosition": 0.5,
      "powerRatingW": 0.25
    },
    "datasheetRatings": {
      "Total Resistance": "10 kΩ",
      "Tolerance": "±20%",
      "Power Rating": "0.25 W @ 70°C",
      "Package Code": "4mm Square SMD (J-Hook)",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 15,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 25,
        "y": -15,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_SMD:Potentiometer_Bourns_3314J_Horizontal",
    "model3d": "potentiometer",
    "width": 50,
    "height": 30,
    "symbolSvg": "potentiometer",
    "description": "4mm square surface mount miniature single-turn cermet trimming potentiometer with J-hook leads."
  },
  {
    "templateId": "pot_rheostat_rt25_100r",
    "category25Id": "resistors",
    "familyType": "Rheostats",
    "subType": "Rotary Wirewound Rheostat",
    "subSubType": "RT25 100Ω 25W Vitreous Enamelled",
    "series": "RT25",
    "type": "POTENTIOMETER",
    "name": "100Ω 25W Rotary Wirewound Rheostat (RT25)",
    "componentName": "100Ω 25W Wirewound Rheostat",
    "designatorPrefix": "RH",
    "category": "passive",
    "subCategory": "Rheostat",
    "libraryTier": "industrial",
    "manufacturer": "Vishay Sfernice",
    "partNumber": "RT025AS1000KB",
    "manufacturerPartNumber": "RT025AS1000KB",
    "datasheetUrl": "https://www.vishay.com/docs/51025/rt.pdf",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "defaultValue": "100Ω 25W",
    "defaultParams": {
      "resistance": 100,
      "wiperPosition": 0.5,
      "powerRatingW": 25,
      "voltageMaxV": 600
    },
    "datasheetRatings": {
      "Total Resistance": "100 Ω",
      "Power Rating": "25 W @ 25°C",
      "Max Working Voltage": "600 V",
      "Dielectric Strength": "1000 V RMS",
      "Rotation Angle": "290° ± 5°",
      "Operating Temp": "-55°C to +320°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 320,
    "cad3dDescriptor": {
      "bodyShape": "rotary_pot",
      "bodyColor": "#78350f"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -35,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "wiper",
        "x": 0,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 35,
        "y": -20,
        "pinType": "passive"
      }
    ],
    "footprint": "Potentiometer_THT:Potentiometer_Vishay_RT25_Rheostat",
    "model3d": "potentiometer",
    "width": 70,
    "height": 45,
    "symbolSvg": "potentiometer",
    "description": "Heavy duty 25W vitreous enamelled rotary wirewound rheostat for laboratory power supplies and motor speed control."
  },
  {
    "templateId": "pot_digital_mcp4551_10k",
    "category25Id": "resistors",
    "familyType": "Digital Potentiometers (Active ICs)",
    "subType": "I2C 8-Bit Digital Potentiometer",
    "subSubType": "MCP4551-103E/P 10kΩ 257-Tap DIP-8",
    "series": "MCP4551",
    "type": "POTENTIOMETER",
    "name": "MCP4551 10kΩ I2C 8-Bit Digital Potentiometer",
    "componentName": "MCP4551 I2C Digital Potentiometer",
    "designatorPrefix": "U",
    "category": "analog_ics",
    "subCategory": "Digital Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "MCP4551-103E/P",
    "manufacturerPartNumber": "MCP4551-103E/P",
    "datasheetUrl": "https://ww1.microchip.com/downloads/en/DeviceDoc/22096b.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ I2C Digipot",
    "defaultParams": {
      "resistance": 10000,
      "taps": 257,
      "wiperPosition": 0.5,
      "i2cAddress": "0x2E",
      "vcc": 5
    },
    "datasheetRatings": {
      "End-to-End Resistance": "10 kΩ (±20%)",
      "Resolution": "8-Bit (257 Taps)",
      "Supply Voltage (VDD)": "1.8 V to 5.5 V",
      "Bus Interface": "I2C Standard / Fast / High-Speed Mode",
      "Bandwidth (-3dB)": "2 MHz",
      "Operating Temp": "-40°C to +125°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "dip_ic",
      "bodyColor": "#0f172a",
      "markingText": "MCP4551-103E"
    },
    "pins": [
      {
        "id": "1",
        "name": "HVC/A0",
        "x": 40,
        "y": -30,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "SCL",
        "x": 40,
        "y": -10,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "SDA",
        "x": 40,
        "y": 10,
        "pinType": "bidirectional"
      },
      {
        "id": "4",
        "name": "VSS",
        "x": 40,
        "y": 30,
        "pinType": "power"
      },
      {
        "id": "5",
        "name": "B",
        "x": -40,
        "y": 30,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "W",
        "x": -40,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "A",
        "x": -40,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "VDD",
        "x": -40,
        "y": -30,
        "pinType": "power"
      }
    ],
    "footprint": "Package_DIP:DIP-8_W7.62mm",
    "model3d": "dip8_integrated_circuit",
    "width": 65,
    "height": 70,
    "symbolSvg": "ic",
    "description": "7/8-bit single I2C volatile digital potentiometer with wiperlock technology in DIP-8 package."
  },
  {
    "templateId": "pot_digital_mcp41010_10k",
    "category25Id": "resistors",
    "familyType": "Digital Potentiometers (Active ICs)",
    "subType": "SPI 8-Bit Digital Potentiometer",
    "subSubType": "MCP41010-I/P 10kΩ 256-Tap DIP-8",
    "series": "MCP41010",
    "type": "POTENTIOMETER",
    "name": "MCP41010 10kΩ SPI 8-Bit Digital Potentiometer",
    "componentName": "MCP41010 SPI Digital Potentiometer",
    "designatorPrefix": "U",
    "category": "analog_ics",
    "subCategory": "Digital Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "MCP41010-I/P",
    "manufacturerPartNumber": "MCP41010-I/P",
    "datasheetUrl": "https://ww1.microchip.com/downloads/en/DeviceDoc/11195c.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ SPI Digipot",
    "defaultParams": {
      "resistance": 10000,
      "taps": 256,
      "wiperPosition": 0.5,
      "spiClockMaxMhz": 10,
      "vcc": 5
    },
    "datasheetRatings": {
      "End-to-End Resistance": "10 kΩ (±30%)",
      "Resolution": "8-Bit (256 Steps)",
      "Supply Voltage (VDD)": "2.7 V to 5.5 V",
      "Interface": "SPI 3-Wire Serial (Mode 0,0 & 1,1)",
      "Low Standby Current": "1 µA max.",
      "Operating Temp": "-40°C to +85°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "dip_ic",
      "bodyColor": "#0f172a",
      "markingText": "MCP41010-I/P"
    },
    "pins": [
      {
        "id": "1",
        "name": "CS",
        "x": 40,
        "y": -30,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "SCK",
        "x": 40,
        "y": -10,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "SI",
        "x": 40,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "VSS",
        "x": 40,
        "y": 30,
        "pinType": "power"
      },
      {
        "id": "5",
        "name": "PA0",
        "x": -40,
        "y": 30,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "PW0",
        "x": -40,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "PB0",
        "x": -40,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "VDD",
        "x": -40,
        "y": -30,
        "pinType": "power"
      }
    ],
    "footprint": "Package_DIP:DIP-8_W7.62mm",
    "model3d": "dip8_integrated_circuit",
    "width": 65,
    "height": 70,
    "symbolSvg": "ic",
    "description": "Single-channel 256-position digitally controlled potentiometer with high-speed 10MHz SPI interface."
  },
  {
    "templateId": "pot_digital_x9c103p_10k",
    "category25Id": "resistors",
    "familyType": "Digital Potentiometers (Active ICs)",
    "subType": "Up/Down Non-Volatile Digipot",
    "subSubType": "X9C103P 10kΩ 100-Tap DIP-8",
    "series": "X9C103",
    "type": "POTENTIOMETER",
    "name": "X9C103P 10kΩ Non-Volatile Digital Potentiometer",
    "componentName": "X9C103P Up/Down Digital Potentiometer",
    "designatorPrefix": "U",
    "category": "analog_ics",
    "subCategory": "Digital Potentiometer",
    "libraryTier": "real",
    "manufacturer": "Renesas / Intersil",
    "partNumber": "X9C103PZ",
    "manufacturerPartNumber": "X9C103PZ",
    "datasheetUrl": "https://www.renesas.com/us/en/document/dst/x9c102-x9c103-x9c104-x9c503-datasheet",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ EEPROM Digipot",
    "defaultParams": {
      "resistance": 10000,
      "taps": 100,
      "wiperPosition": 0.5,
      "vcc": 5
    },
    "datasheetRatings": {
      "End-to-End Resistance": "10 kΩ",
      "Resolution": "100 Taps (1% increments)",
      "Memory": "Non-Volatile EEPROM Wiper Position Recall",
      "Interface": "3-Wire Up/Down (INC, U/D, CS)",
      "Operating Temp": "-40°C to +85°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "dip_ic",
      "bodyColor": "#0f172a",
      "markingText": "X9C103P"
    },
    "pins": [
      {
        "id": "1",
        "name": "INC",
        "x": 40,
        "y": -30,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "U/D",
        "x": 40,
        "y": -10,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "VH",
        "x": 40,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "VSS",
        "x": 40,
        "y": 30,
        "pinType": "power"
      },
      {
        "id": "5",
        "name": "VW",
        "x": -40,
        "y": 30,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "VL",
        "x": -40,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "CS",
        "x": -40,
        "y": -10,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "VCC",
        "x": -40,
        "y": -30,
        "pinType": "power"
      }
    ],
    "footprint": "Package_DIP:DIP-8_W7.62mm",
    "model3d": "dip8_integrated_circuit",
    "width": 65,
    "height": 70,
    "symbolSvg": "ic",
    "description": "100-tap non-volatile digital potentiometer with internal EEPROM memory for automatic power-on position restore."
  },
  {
    "templateId": "res_net_bourns_4608x_102_10k",
    "category25Id": "resistors",
    "familyType": "Resistor Networks (SIP / DIP)",
    "subType": "Isolated SIP Resistor Network",
    "subSubType": "4608X-102 10kΩ 4-Resistor 8-Pin SIP",
    "series": "4608X-102",
    "type": "RESISTOR",
    "name": "10kΩ Isolated 4-Resistor Network 8-Pin SIP (4608X-102)",
    "componentName": "10kΩ 4-Resistor Isolated Network",
    "designatorPrefix": "RN",
    "category": "passive",
    "subCategory": "Resistor Network",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "4608X-102-103LF",
    "manufacturerPartNumber": "4608X-102-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/4600X.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ x4 Iso",
    "defaultParams": {
      "resistance": 10000,
      "resistorCount": 4,
      "networkType": "Isolated",
      "powerPerResistorW": 0.3
    },
    "datasheetRatings": {
      "Per-Resistor Resistance": "10 kΩ (±2%)",
      "Configuration": "4 Isolated Independent Resistors",
      "Pin Count": "8 Pins (2.54mm pitch)",
      "Power per Resistor": "0.3 W @ 70°C",
      "Package Power": "1.0 W max.",
      "Max Working Voltage": "100 V",
      "TCR": "±100 ppm/°C",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "sip_network",
      "bodyColor": "#1e293b",
      "markingText": "4608X-102-103"
    },
    "pins": [
      {
        "id": "1",
        "name": "R1A",
        "x": -35,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "R1B",
        "x": -25,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "R2A",
        "x": -15,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "R2B",
        "x": -5,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "R3A",
        "x": 5,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "R3B",
        "x": 15,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "R4A",
        "x": 25,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "R4B",
        "x": 35,
        "y": -15,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Array_SIP8",
    "model3d": "header_2pin_2.54mm",
    "width": 80,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "Thick-film SIP-8 network containing 4 electrically isolated precision resistors."
  },
  {
    "templateId": "res_net_bourns_4608x_101_10k",
    "category25Id": "resistors",
    "familyType": "Resistor Networks (SIP / DIP)",
    "subType": "Bussed Common-Pin Network",
    "subSubType": "4608X-101 10kΩ 7-Resistor Common Pin 1",
    "series": "4608X-101",
    "type": "RESISTOR",
    "name": "10kΩ Bussed 7-Resistor Network 8-Pin SIP (4608X-101)",
    "componentName": "10kΩ 7-Resistor Bussed Network",
    "designatorPrefix": "RN",
    "category": "passive",
    "subCategory": "Resistor Network",
    "libraryTier": "real",
    "manufacturer": "Bourns",
    "partNumber": "4608X-101-103LF",
    "manufacturerPartNumber": "4608X-101-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/4600X.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ x7 Bus",
    "defaultParams": {
      "resistance": 10000,
      "resistorCount": 7,
      "networkType": "Bussed",
      "powerPerResistorW": 0.2
    },
    "datasheetRatings": {
      "Per-Resistor Resistance": "10 kΩ",
      "Configuration": "7 Resistors tied to Common Pin 1 (Pull-up / Pull-down)",
      "Pin Count": "8 Pins (2.54mm pitch)",
      "Power per Resistor": "0.2 W @ 70°C",
      "Max Working Voltage": "100 V",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "sip_network",
      "bodyColor": "#1e293b",
      "markingText": "4608X-101-103"
    },
    "pins": [
      {
        "id": "1",
        "name": "COM",
        "x": -35,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "R1",
        "x": -25,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "R2",
        "x": -15,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "R3",
        "x": -5,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "R4",
        "x": 5,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "R5",
        "x": 15,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "R6",
        "x": 25,
        "y": -15,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "R7",
        "x": 35,
        "y": -15,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Array_SIP8",
    "model3d": "header_2pin_2.54mm",
    "width": 80,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "Bussed SIP-8 network with common bus Pin 1 for high-density microcontroller pull-up arrays."
  },
  {
    "templateId": "res_net_bourns_4610x_r2r_10k",
    "category25Id": "resistors",
    "familyType": "Resistor Networks (SIP / DIP)",
    "subType": "R-2R Ladder Network",
    "subSubType": "4610X-R2R 10kΩ 8-Bit DAC Ladder 10-Pin",
    "series": "4610X-R2R",
    "type": "RESISTOR",
    "name": "10kΩ 8-Bit R-2R Ladder Network 10-Pin SIP (4610X-R2R)",
    "componentName": "10kΩ R-2R DAC Ladder Network",
    "designatorPrefix": "RN",
    "category": "passive",
    "subCategory": "Resistor Network",
    "libraryTier": "industrial",
    "manufacturer": "Bourns",
    "partNumber": "4610X-R2R-103LF",
    "manufacturerPartNumber": "4610X-R2R-103LF",
    "datasheetUrl": "https://www.bourns.com/docs/Product-Datasheets/4600X.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ R-2R DAC",
    "defaultParams": {
      "resistanceR": 10000,
      "resistance2R": 20000,
      "bits": 8
    },
    "datasheetRatings": {
      "R Resistance": "10 kΩ (±1%)",
      "2R Resistance": "20 kΩ (±1%)",
      "Ladder Accuracy": "±1/2 LSB for 8-bit DAC",
      "Pin Count": "10 Pins (2.54mm pitch)",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "sip_network",
      "bodyColor": "#0f172a",
      "markingText": "4610X-R2R-103"
    },
    "pins": [
      {
        "id": "1",
        "name": "GND",
        "x": -45,
        "y": -15,
        "pinType": "power"
      },
      {
        "id": "2",
        "name": "BIT0",
        "x": -35,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "BIT1",
        "x": -25,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "BIT2",
        "x": -15,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "BIT3",
        "x": -5,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "BIT4",
        "x": 5,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "BIT5",
        "x": 15,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "BIT6",
        "x": 25,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "BIT7",
        "x": 35,
        "y": -15,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "VOUT",
        "x": 45,
        "y": -15,
        "pinType": "output"
      }
    ],
    "footprint": "Resistor_THT:R_Array_SIP10",
    "model3d": "header_2pin_2.54mm",
    "width": 95,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "Precision laser-trimmed 8-bit R-2R ladder resistor network for instantaneous digital-to-analog voltage conversion."
  },
  {
    "templateId": "res_array_yc164_10k",
    "category25Id": "resistors",
    "familyType": "Chip Resistor Arrays (SMD)",
    "subType": "Isolated 4x Chip Array",
    "subSubType": "YC164 10kΩ 5% 8-Pin Convex 0603x4",
    "series": "YC164",
    "type": "RESISTOR",
    "name": "10kΩ 4x Chip Resistor Array 0603x4 (YC164)",
    "componentName": "10kΩ 4-Resistor SMD Array",
    "designatorPrefix": "RN",
    "category": "passive",
    "subCategory": "Resistor Array",
    "libraryTier": "real",
    "manufacturer": "Yageo",
    "partNumber": "YC164-JR-0710KL",
    "manufacturerPartNumber": "YC164-JR-0710KL",
    "datasheetUrl": "https://www.yageo.com/upload/products/datasheet/r_yc_tc_1.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "10kΩ x4 SMD",
    "defaultParams": {
      "resistance": 10000,
      "resistorCount": 4,
      "powerPerElementW": 0.0625
    },
    "datasheetRatings": {
      "Element Resistance": "10 kΩ (±5%)",
      "Number of Resistors": "4 Isolated Resistors (8 Terminals)",
      "Pitch": "0.8 mm terminal pitch",
      "Power per Element": "0.0625 W (1/16 W)",
      "Package Dimensions": "3.2 mm × 1.6 mm (1206 footprint)",
      "Operating Temp": "-55°C to +155°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 155,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": -10,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 10,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "4",
        "x": 30,
        "y": -20,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "5",
        "x": 30,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "6",
        "x": 10,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "7",
        "x": -10,
        "y": 20,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "8",
        "x": -30,
        "y": 20,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_Array_Convex_4x0603",
    "model3d": "resistor_smd_0805",
    "width": 60,
    "height": 35,
    "symbolSvg": "resistor",
    "description": "Convex 8-pin surface mount 4-resistor array cutting PCB component placement count by 75%."
  },
  {
    "templateId": "res_ntc_ntcle100_10k",
    "category25Id": "resistors",
    "familyType": "NTC Thermistors",
    "subType": "NTC Temperature Sensor",
    "subSubType": "NTCLE100E3 10kΩ B=3977K Radial Disc",
    "series": "NTCLE100",
    "type": "RESISTOR",
    "name": "10kΩ NTC Thermistor (NTCLE100)",
    "componentName": "10kΩ NTC Thermistor",
    "designatorPrefix": "RT",
    "category": "passive",
    "subCategory": "NTC Thermistor",
    "libraryTier": "real",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "NTCLE100E3103JB0",
    "manufacturerPartNumber": "NTCLE100E3103JB0",
    "datasheetUrl": "https://www.vishay.com/docs/29049/ntcle100.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ NTC",
    "defaultParams": {
      "resistance": 10000,
      "nominalResistance": 10000,
      "betaValueK": 3977,
      "temperatureC": 25,
      "powerRatingW": 0.5
    },
    "datasheetRatings": {
      "Resistance @ 25°C (R25)": "10 kΩ (±5%)",
      "B25/85 Value": "3977 K (±0.75%)",
      "Max Power Dissipation": "500 mW",
      "Thermal Time Constant": "7 seconds in air",
      "Dissipation Factor": "7.0 mW/K",
      "Operating Temp Range": "-40°C to +125°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0f172a"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Radial_Disc_D5.0mm_P5.08mm",
    "model3d": "resistor_axial_horiz",
    "width": 50,
    "height": 25,
    "symbolSvg": "resistor",
    "description": "Precision temperature-sensing NTC thermistor. Resistance decreases exponentially as temperature rises."
  },
  {
    "templateId": "res_ntc_inrush_sl15_5r",
    "category25Id": "resistors",
    "familyType": "NTC Thermistors",
    "subType": "NTC Inrush Current Limiter",
    "subSubType": "SL15 10005 5Ω 5.0A Disc Inrush",
    "series": "SL15",
    "type": "RESISTOR",
    "name": "5Ω 5A NTC Inrush Current Limiter (SL15)",
    "componentName": "5Ω 5A Inrush Limiter NTC",
    "designatorPrefix": "RT",
    "category": "protection",
    "subCategory": "NTC Thermistor",
    "libraryTier": "real",
    "manufacturer": "Ametherm",
    "partNumber": "SL15 5R005",
    "manufacturerPartNumber": "SL15 5R005",
    "datasheetUrl": "https://www.ametherm.com/datasheet/sl155r005.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "5Ω 5A Inrush",
    "defaultParams": {
      "resistance": 5,
      "nominalResistance": 5,
      "maxCurrentA": 5,
      "betaValueK": 3000
    },
    "datasheetRatings": {
      "Cold Resistance (R25)": "5.0 Ω",
      "Max Continuous Current": "5.0 A RMS",
      "Resistance @ Max Current": "0.12 Ω",
      "Max Energy Joules": "40 J",
      "Disc Diameter": "15 mm",
      "Operating Temp": "-50°C to +175°C"
    },
    "operatingTempMinC": -50,
    "operatingTempMaxC": 175,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#1e293b",
      "markingText": "SL15 5R005"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Radial_Disc_D15.0mm_P7.50mm",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "High-energy 15mm NTC disc suppressing power-on capacitor charging surges in switch-mode supplies."
  },
  {
    "templateId": "res_ptc_kty81_2k",
    "category25Id": "resistors",
    "familyType": "PTC Thermistors",
    "subType": "Linear Silicon PTC Sensor",
    "subSubType": "KTY81-210 2kΩ @25°C Silicon PTC",
    "series": "KTY81",
    "type": "RESISTOR",
    "name": "2kΩ Silicon PTC Temperature Sensor (KTY81-210)",
    "componentName": "KTY81-210 Silicon PTC Sensor",
    "designatorPrefix": "RT",
    "category": "passive",
    "subCategory": "PTC Thermistor",
    "libraryTier": "real",
    "manufacturer": "NXP Semiconductors",
    "partNumber": "KTY81/210,112",
    "manufacturerPartNumber": "KTY81/210,112",
    "datasheetUrl": "https://www.nxp.com/docs/en/data-sheet/KTY81_SER.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "2kΩ PTC",
    "defaultParams": {
      "resistance": 2000,
      "nominalResistance": 2000,
      "temperatureC": 25,
      "tcrPercentPerK": 0.79
    },
    "datasheetRatings": {
      "Resistance @ 25°C": "2000 Ω (±1%)",
      "Temperature Coefficient": "+0.79% / K (Linear positive slope)",
      "Max Operating Voltage": "25 V",
      "Operating Temp": "-55°C to +150°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#38bdf8"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Radial_Disc_D5.0mm_P5.08mm",
    "model3d": "resistor_axial_horiz",
    "width": 50,
    "height": 25,
    "symbolSvg": "resistor",
    "description": "Silicon spreading-resistance PTC sensor offering nearly linear resistance increase with temperature."
  },
  {
    "templateId": "res_pptc_poly_rxef050",
    "category25Id": "resistors",
    "familyType": "PTC Thermistors",
    "subType": "Polymeric Resettable Fuse (PPTC)",
    "subSubType": "PolySwitch RXEF050 72V 0.5A Radial",
    "series": "RXEF",
    "type": "RESISTOR",
    "name": "PolySwitch 0.5A PPTC Resettable Fuse (RXEF050)",
    "componentName": "0.5A PPTC Resettable Fuse",
    "designatorPrefix": "F",
    "category": "protection",
    "subCategory": "PPTC Fuse",
    "libraryTier": "real",
    "manufacturer": "Littelfuse",
    "partNumber": "RXEF050",
    "manufacturerPartNumber": "RXEF050",
    "datasheetUrl": "https://www.littelfuse.com/~/media/electronics/datasheets/resettable_ptcs/littelfuse_ptc_rxef_datasheet.pdf.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "0.5A PPTC",
    "defaultParams": {
      "resistance": 0.38,
      "nominalResistance": 0.38,
      "holdCurrentA": 0.5,
      "tripCurrentA": 1,
      "tripTemperatureC": 85,
      "voltageMaxV": 72
    },
    "datasheetRatings": {
      "Hold Current (I_hold)": "0.50 A @ 20°C",
      "Trip Current (I_trip)": "1.00 A @ 20°C",
      "Max Voltage (V_max)": "72 V DC",
      "Initial Resistance (R_min)": "0.38 Ω (R_1max: 0.77 Ω)",
      "Trip Time": "4.0 s @ 2.5 A",
      "Operating Temp": "-40°C to +85°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#eab308",
      "markingText": "XF050"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_THT:R_Radial_Disc_D7.5mm_P5.08mm",
    "model3d": "resistor_axial_horiz",
    "width": 50,
    "height": 25,
    "symbolSvg": "resistor",
    "description": "Polymeric positive temperature coefficient self-resetting fuse protecting USB ports and microcontrollers."
  },
  {
    "templateId": "res_ldr_gl5528_10k",
    "category25Id": "resistors",
    "familyType": "Light-Dependent Resistors (LDR)",
    "subType": "CdS Photocell / Photoresistor",
    "subSubType": "GL5528 10-20kΩ @10Lux 5mm Radial",
    "series": "GL55",
    "type": "SENSOR_LDR",
    "name": "GL5528 5mm LDR Photoresistor (CdS)",
    "componentName": "GL5528 LDR Light Sensor",
    "designatorPrefix": "LDR",
    "category": "sensors",
    "subCategory": "Photoresistor",
    "libraryTier": "real",
    "manufacturer": "Senba Sensing Tech",
    "partNumber": "GL5528",
    "manufacturerPartNumber": "GL5528",
    "datasheetUrl": "https://datasheet.lcsc.com/lcsc/1811151441_Shenzhen-Jingpu-Core-Tech-GL5528_C14434.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "10kΩ @10Lux",
    "defaultParams": {
      "resistance": 10000,
      "lightResistance": 10000,
      "darkResistance": 1000000,
      "gamma": 0.7,
      "lux": 10
    },
    "datasheetRatings": {
      "Light Resistance (10 Lux)": "10 kΩ to 20 kΩ",
      "Dark Resistance (0 Lux)": "1.0 MΩ min.",
      "Peak Spectral Response": "540 nm (Green-Yellow peak)",
      "Gamma Characteristic (100/10 Lux)": "0.70 typical",
      "Max Voltage": "150 V DC",
      "Max Power Dissipation": "100 mW @ 25°C",
      "Response Time": "Rise: 20ms, Fall: 30ms",
      "Operating Temp": "-30°C to +70°C"
    },
    "operatingTempMinC": -30,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#fbbf24"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Sensor_Optical:LDR_5mm_Radial",
    "model3d": "sensor_ldr_5mm",
    "width": 50,
    "height": 25,
    "symbolSvg": "ldr",
    "description": "Cadmium-sulfide photoresistor with human-eye matching 540nm peak spectral response."
  },
  {
    "templateId": "res_mov_s14k275_430v",
    "category25Id": "resistors",
    "familyType": "Voltage-Dependent Resistors (Varistors)",
    "subType": "Metal Oxide Varistor (MOV Surge Clamp)",
    "subSubType": "S14K275 275VAC / 430VDC 4.5kA 14mm",
    "series": "S14K",
    "type": "RESISTOR",
    "name": "S14K275 Metal Oxide Varistor (430V Clamp)",
    "componentName": "S14K275 Surge Varistor",
    "designatorPrefix": "MOV",
    "category": "protection",
    "subCategory": "Varistor",
    "libraryTier": "real",
    "manufacturer": "TDK / EPCOS",
    "partNumber": "B72214S0271K101",
    "manufacturerPartNumber": "B72214S0271K101",
    "datasheetUrl": "https://product.tdk.com/system/files/dam/doc/product/protection/voltage/lead-varistor/data_sheet/70/db/siov_standar_s14.pdf",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "defaultValue": "430V MOV",
    "defaultParams": {
      "resistance": 10000000,
      "varistorVoltageV": 430,
      "clampingVoltageV": 430,
      "maxContinuousAcV": 275,
      "maxContinuousDcV": 350,
      "surgeCurrentKa": 4.5
    },
    "datasheetRatings": {
      "Varistor Voltage (V_N @ 1mA)": "430 V ±10%",
      "Max Continuous AC Voltage": "275 V AC RMS",
      "Max Continuous DC Voltage": "350 V DC",
      "Max Clamping Voltage": "710 V @ 50 A (8/20 µs)",
      "Max Surge Current (8/20 µs)": "4500 A",
      "Max Energy Dissipation": "151 Joules",
      "Disc Diameter": "14 mm",
      "Operating Temp": "-40°C to +105°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 105,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0284c7",
      "markingText": "S14K 275"
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -30,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 30,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Varistor:RV_Disc_D14.5mm_W4.5mm_P7.5mm",
    "model3d": "resistor_axial_horiz",
    "width": 60,
    "height": 30,
    "symbolSvg": "resistor",
    "description": "Heavy duty 14mm zinc-oxide surge varistor clamping mains transients up to 4.5kA."
  },
  {
    "templateId": "res_mov_mlv0805_18v",
    "category25Id": "resistors",
    "familyType": "Voltage-Dependent Resistors (Varistors)",
    "subType": "Multilayer Chip Varistor (SMD)",
    "subSubType": "MLV0805 18V ESD / Surge Clamp SMD",
    "series": "MLV0805",
    "type": "RESISTOR",
    "name": "18V Multilayer SMD Chip Varistor (MLV0805)",
    "componentName": "18V ESD Multilayer Varistor",
    "designatorPrefix": "MOV",
    "category": "protection",
    "subCategory": "Varistor",
    "libraryTier": "real",
    "manufacturer": "Littelfuse",
    "partNumber": "V18MLA0805NA",
    "manufacturerPartNumber": "V18MLA0805NA",
    "datasheetUrl": "https://www.littelfuse.com/~/media/electronics/datasheets/varistors/littelfuse_varistor_mla_datasheet.pdf.pdf",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "defaultValue": "18V MLV",
    "defaultParams": {
      "resistance": 10000000,
      "varistorVoltageV": 25,
      "clampingVoltageV": 40,
      "workingVoltageDcV": 18
    },
    "datasheetRatings": {
      "Continuous DC Working Voltage": "18 V",
      "Nominal Breakdown Voltage": "25 V @ 1mA",
      "Max Clamping Voltage": "40 V @ 1 A",
      "Peak Current (8/20 µs)": "100 A",
      "Package Code": "0805 (2012 Metric)",
      "Operating Temp": "-55°C to +125°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "pins": [
      {
        "id": "1",
        "name": "1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "footprint": "Resistor_SMD:R_0805_2012Metric",
    "model3d": "resistor_smd_0805",
    "width": 50,
    "height": 20,
    "symbolSvg": "resistor",
    "description": "Surface mount multilayer zinc oxide varistor designed for high-speed ESD transient suppression on data lines."
  }
];
