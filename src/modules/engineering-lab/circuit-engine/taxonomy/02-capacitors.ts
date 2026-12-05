import type { ComponentTaxonomyEntry } from './types';

export const CAPACITOR_TAXONOMY_ENTRIES: ComponentTaxonomyEntry[] = [
  {
    "templateId": "cap_ceramic_disc_c0g_22p",
    "familyType": "Ceramic Capacitors",
    "subType": "Ceramic Disc (Class 1 C0G/NP0)",
    "subSubType": "C_Disc 22pF 50V C0G ±5% P2.54mm",
    "series": "K Series C0G",
    "name": "22pF 50V Ceramic Disc Capacitor (C0G/NP0)",
    "componentName": "22pF Ceramic Disc Capacitor",
    "manufacturer": "Vishay / Murata",
    "partNumber": "K220J15C0GF53L2",
    "manufacturerPartNumber": "K220J15C0GF53L2",
    "datasheetUrl": "https://www.vishay.com/docs/28535/kseries.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Disc_D5.0mm_P2.54mm",
    "defaultValue": "22pF",
    "defaultParams": {
      "capacitance": 2.2e-11,
      "voltageMaxV": 50,
      "tolerance": 0.05,
      "dielectric": "C0G",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "22 pF",
      "Tolerance": "±5%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 1 C0G (NP0 0 ±30 ppm/°C)",
      "Dissipation Factor": "0.1% max @ 1MHz",
      "Polarized": "No (Non-Polar)",
      "Lead Pitch": "2.54 mm (0.1 in)",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#f59e0b",
      "markingText": "22"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "22pF 50V Ceramic Disc Capacitor (C0G/NP0)",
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
    ]
  },
  {
    "templateId": "cap_ceramic_disc_x7r_10n",
    "familyType": "Ceramic Capacitors",
    "subType": "Ceramic Disc (Class 2 X7R)",
    "subSubType": "C_Disc 10nF 50V X7R ±10% P5.08mm",
    "series": "WKP Series",
    "name": "10nF 50V Ceramic Disc Capacitor (X7R)",
    "componentName": "10nF Ceramic Disc Capacitor",
    "manufacturer": "TDK / Murata",
    "partNumber": "CK45-B3AD102KYNN",
    "manufacturerPartNumber": "CK45-B3AD102KYNN",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/disc_commercial_general_en.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Disc_D6.0mm_P5.08mm",
    "defaultValue": "10nF",
    "defaultParams": {
      "capacitance": 1e-8,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 nF (0.01 µF)",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 2 X7R (±15% ΔC)",
      "Polarized": "No",
      "Lead Pitch": "5.08 mm (0.2 in)",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#d97706",
      "markingText": "103"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10nF 50V Ceramic Disc Capacitor (X7R)",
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
    ]
  },
  {
    "templateId": "cap_ceramic_disc_z5u_100n",
    "familyType": "Ceramic Capacitors",
    "subType": "Ceramic Disc (Class 3 Z5U/Y5V)",
    "subSubType": "C_Disc 100nF 50V Z5U ±20% P5.08mm",
    "series": "D Series Z5U",
    "name": "100nF 50V Ceramic Disc Capacitor (Z5U)",
    "componentName": "100nF Ceramic Disc Capacitor",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "D104M29Z5UH63L2R",
    "manufacturerPartNumber": "D104M29Z5UH63L2R",
    "datasheetUrl": "https://www.vishay.com/docs/28518/dseries.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Disc_D7.5mm_P5.08mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.2,
      "dielectric": "Z5U",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±20% (or +80/-20%)",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 3 Z5U (+22% / -56% ΔC)",
      "Polarized": "No",
      "Lead Pitch": "5.08 mm",
      "Operating Temp": "+10°C to +85°C"
    },
    "operatingTempMinC": 10,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#b45309",
      "markingText": "104"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 50V Ceramic Disc Capacitor (Z5U)",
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
    ]
  },
  {
    "templateId": "cap_ceramic_disc_hv_1kv_1n",
    "familyType": "Ceramic Capacitors",
    "subType": "High Voltage Ceramic Disc",
    "subSubType": "C_Disc 1nF 1000V X7R P7.5mm",
    "series": "HV Series 1kV",
    "name": "1nF 1kV High-Voltage Ceramic Disc Capacitor",
    "componentName": "1nF 1kV HV Ceramic Disc",
    "manufacturer": "Vishay / TDK",
    "partNumber": "HVR102K1000V",
    "manufacturerPartNumber": "HVR102K1000V",
    "datasheetUrl": "https://www.vishay.com/docs/23115/hvdisc.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Disc_D9.0mm_P7.5mm",
    "defaultValue": "1nF",
    "defaultParams": {
      "capacitance": 1e-9,
      "voltageMaxV": 1000,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1 nF (1000 pF)",
      "Tolerance": "±10%",
      "Rated Voltage": "1000 VDC (1 kV)",
      "Dielectric Withstand": "2000 VDC (2 kV)",
      "Dielectric": "High Voltage X7R",
      "Polarized": "No",
      "Lead Pitch": "7.5 mm",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0284c7",
      "markingText": "102 1kV"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1nF 1kV High-Voltage Ceramic Disc Capacitor",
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
    ]
  },
  {
    "templateId": "cap_ceramic_disc_safety_y1_2n2",
    "familyType": "Ceramic Capacitors",
    "subType": "Ceramic Disc Safety (Class X1/Y1 AC)",
    "subSubType": "C_Disc 2.2nF 250VAC / 400VAC Y1 P10mm",
    "series": "VY1 Safety Series",
    "name": "2.2nF 250VAC Class X1/Y1 Ceramic Safety Capacitor",
    "componentName": "2.2nF Y1 Ceramic Safety Disc",
    "manufacturer": "Vishay Cera-Mite",
    "partNumber": "VY1222M47Y5UQ63V0",
    "manufacturerPartNumber": "VY1222M47Y5UQ63V0",
    "datasheetUrl": "https://www.vishay.com/docs/28537/vy1series.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Disc_D12.0mm_P10.0mm",
    "defaultValue": "2.2nF",
    "defaultParams": {
      "capacitance": 2.2e-9,
      "voltageMaxV": 760,
      "voltageAcV": 500,
      "tolerance": 0.2,
      "dielectric": "Y5U",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "2.2 nF",
      "Tolerance": "±20%",
      "Rated Voltage AC": "X1: 760 VAC, Y1: 500 VAC",
      "Impulse Voltage": "8 kV Peak Pulse",
      "Certification": "UL, VDE, ENEC, CQC Safety Certified",
      "Dielectric": "Safety Class Y5U",
      "Polarized": "No",
      "Lead Pitch": "10.0 mm",
      "Operating Temp": "-40°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0369a1",
      "markingText": "VY1 222M"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "2.2nF 250VAC Class X1/Y1 Ceramic Safety Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0402_c0g_10p",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 1 C0G/NP0)",
    "subSubType": "0402 10pF 50V C0G ±5%",
    "series": "GRM15 C0G",
    "name": "10pF 50V 0402 C0G MLCC Chip Capacitor",
    "componentName": "10pF 0402 MLCC",
    "manufacturer": "Murata Electronics",
    "partNumber": "GRM1555C1H100JA01D",
    "manufacturerPartNumber": "GRM1555C1H100JA01D",
    "datasheetUrl": "https://search.murata.co.jp/Ceramy/image/img/A01X/G101/ENG/GRM1555C1H100JA01-01.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0402",
    "defaultValue": "10pF",
    "defaultParams": {
      "capacitance": 1e-11,
      "voltageMaxV": 50,
      "tolerance": 0.05,
      "dielectric": "C0G",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 pF",
      "Tolerance": "±5%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 1 C0G (NP0 0 ±30 ppm/°C)",
      "Package": "0402 (1005 Metric, 1.0 x 0.5 mm)",
      "Polarized": "No",
      "ESR": "0.12 Ω @ 100MHz",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#d6c5ad",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10pF 50V 0402 C0G MLCC Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0603_x7r_100n",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 2 X7R)",
    "subSubType": "0603 100nF 50V X7R ±10%",
    "series": "GRM18 X7R",
    "name": "100nF 50V 0603 X7R MLCC Chip Capacitor",
    "componentName": "100nF 0603 MLCC",
    "manufacturer": "Murata / Yageo",
    "partNumber": "GRM188R71H104KA93D",
    "manufacturerPartNumber": "GRM188R71H104KA93D",
    "datasheetUrl": "https://search.murata.co.jp/Ceramy/image/img/A01X/G101/ENG/GRM188R71H104KA93-01.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0603",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 2 X7R (±15% ΔC)",
      "Package": "0603 (1608 Metric, 1.6 x 0.8 mm)",
      "Polarized": "No",
      "ESR": "0.04 Ω @ 1MHz",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#8a6b47",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 50V 0603 X7R MLCC Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0805_x7r_1u",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 2 X7R)",
    "subSubType": "0805 1µF 50V X7R ±10%",
    "series": "C Series X7R",
    "name": "1µF 50V 0805 X7R MLCC Chip Capacitor",
    "componentName": "1µF 0805 MLCC",
    "manufacturer": "TDK Corporation",
    "partNumber": "C2012X7R1H105K125AB",
    "manufacturerPartNumber": "C2012X7R1H105K125AB",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/mlcc_commercial_general_en.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0805",
    "defaultValue": "1uF",
    "defaultParams": {
      "capacitance": 0.000001,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1.0 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 2 X7R (±15% ΔC)",
      "Package": "0805 (2012 Metric, 2.0 x 1.25 mm)",
      "Polarized": "No",
      "ESR": "0.025 Ω @ 1MHz",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#85582b",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1µF 50V 0805 X7R MLCC Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0805_x5r_10u",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 2 X5R High-Cap)",
    "subSubType": "0805 10µF 16V X5R ±20%",
    "series": "GRM21 X5R",
    "name": "10µF 16V 0805 X5R MLCC Chip Capacitor",
    "componentName": "10µF 0805 MLCC",
    "manufacturer": "Murata / Samsung",
    "partNumber": "GRM21BR61C106KE15L",
    "manufacturerPartNumber": "GRM21BR61C106KE15L",
    "datasheetUrl": "https://search.murata.co.jp/Ceramy/image/img/A01X/G101/ENG/GRM21BR61C106KE15-01.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0805",
    "defaultValue": "10uF",
    "defaultParams": {
      "capacitance": 0.00001,
      "voltageMaxV": 16,
      "tolerance": 0.2,
      "dielectric": "X5R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "16 VDC",
      "Dielectric": "Class 2 X5R (-55°C to +85°C)",
      "Package": "0805 (2012 Metric, 2.0 x 1.25 mm)",
      "Polarized": "No",
      "ESR": "0.015 Ω @ 1MHz",
      "Operating Temp": "-55°C to +85°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#784618",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10µF 16V 0805 X5R MLCC Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_1206_x7r_22u",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 2 X7R High-Cap)",
    "subSubType": "1206 22µF 25V X7R ±20%",
    "series": "C Series X7R",
    "name": "22µF 25V 1206 X7R MLCC Chip Capacitor",
    "componentName": "22µF 1206 MLCC",
    "manufacturer": "TDK Corporation",
    "partNumber": "C3216X7R1E226M160AB",
    "manufacturerPartNumber": "C3216X7R1E226M160AB",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/mlcc_commercial_general_en.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_1206",
    "defaultValue": "22uF",
    "defaultParams": {
      "capacitance": 0.000022,
      "voltageMaxV": 25,
      "tolerance": 0.2,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "22 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "25 VDC",
      "Dielectric": "Class 2 X7R",
      "Package": "1206 (3216 Metric, 3.2 x 1.6 mm)",
      "Polarized": "No",
      "ESR": "0.008 Ω @ 1MHz",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#61340b",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "22µF 25V 1206 X7R MLCC Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0805_u2j_10n",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 1 U2J Ultra-Stable)",
    "subSubType": "0805 10nF 50V U2J ±5%",
    "series": "KEMET U2J Series",
    "name": "10nF 50V 0805 U2J Ultra-Stable MLCC Capacitor",
    "componentName": "10nF 0805 U2J MLCC",
    "manufacturer": "KEMET Corporation",
    "partNumber": "C0805C103J5JACTU",
    "manufacturerPartNumber": "C0805C103J5JACTU",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_C1086_U2J.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0805",
    "defaultValue": "10nF",
    "defaultParams": {
      "capacitance": 1e-8,
      "voltageMaxV": 50,
      "tolerance": 0.05,
      "dielectric": "U2J",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 nF",
      "Tolerance": "±5%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 1 U2J (-750 ±120 ppm/°C, negligible DC bias aging)",
      "Package": "0805 (2.0 x 1.25 mm)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#ca8a04",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10nF 50V 0805 U2J Ultra-Stable MLCC Capacitor",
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
    ]
  },
  {
    "templateId": "cap_mlcc_0805_x8r_100n",
    "familyType": "Ceramic Capacitors",
    "subType": "Multilayer Ceramic SMD (Class 2 X8R High-Temp 150°C)",
    "subSubType": "0805 100nF 50V X8R ±10% Automotive",
    "series": "AEC-Q200 X8R Series",
    "name": "100nF 50V 0805 X8R 150°C Automotive MLCC",
    "componentName": "100nF X8R 150°C MLCC",
    "manufacturer": "KEMET / TDK",
    "partNumber": "C0805C104K5HACTU",
    "manufacturerPartNumber": "C0805C104K5HACTU",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_C1007_X8R.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0805",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X8R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 2 X8R (±15% ΔC up to +150°C)",
      "Grade": "Automotive AEC-Q200 Qualified",
      "Package": "0805 (2.0 x 1.25 mm)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +150°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#92400e",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 50V 0805 X8R 150°C Automotive MLCC",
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
    ]
  },
  {
    "templateId": "cap_mlcc_1206_flex_1u",
    "familyType": "Ceramic Capacitors",
    "subType": "Flexible-Termination Soft-Term MLCC",
    "subSubType": "1206 1µF 50V X7R Soft-Term Flex",
    "series": "KEMET FT-CAP",
    "name": "1µF 50V 1206 Flexible-Termination MLCC",
    "componentName": "1µF Soft-Term MLCC",
    "manufacturer": "KEMET / Murata",
    "partNumber": "C1206X105K5RACTU",
    "manufacturerPartNumber": "C1206X105K5RACTU",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_C1013_X7R_FT-CAP.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_1206",
    "defaultValue": "1uF",
    "defaultParams": {
      "capacitance": 0.000001,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1.0 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Feature": "Flexible Polymer Termination (Bending stress crack-free up to 5mm)",
      "Package": "1206 (3.2 x 1.6 mm)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#451a03",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1µF 50V 1206 Flexible-Termination MLCC",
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
    ]
  },
  {
    "templateId": "cap_leaded_mlcc_radial_100n",
    "familyType": "Ceramic Capacitors",
    "subType": "Leaded Multilayer Ceramic (Radial Conformal)",
    "subSubType": "Radial Leaded MLCC 100nF 50V X7R P2.54mm",
    "series": "GoldMax 300 Series",
    "name": "100nF 50V Radial Leaded MLCC Capacitor",
    "componentName": "100nF Radial Leaded MLCC",
    "manufacturer": "KEMET Corporation",
    "partNumber": "C315C104K5R5TA",
    "manufacturerPartNumber": "C315C104K5R5TA",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_C1049_GOLDMAX_X7R.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D4.0mm_P2.54mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Class 2 X7R",
      "Construction": "Conformal Coated Multilayer Radial",
      "Polarized": "No",
      "Lead Pitch": "2.54 mm",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#eab308",
      "markingText": "104"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 50V Radial Leaded MLCC Capacitor",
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
    ]
  },
  {
    "templateId": "cap_ceramic_tubular_100p",
    "familyType": "Ceramic Capacitors",
    "subType": "Tubular Ceramic Capacitor",
    "subSubType": "Tubular Ceramic 100pF 500V Axial/Feedthrough",
    "series": "Tubular RF Series",
    "name": "100pF 500V Tubular Ceramic Capacitor",
    "componentName": "100pF Tubular Ceramic",
    "manufacturer": "TDK / Murata Historic",
    "partNumber": "TC500-101",
    "manufacturerPartNumber": "TC500-101",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/tubular_ceramic.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L8.0mm_D3.0mm_P12.0mm",
    "defaultValue": "100pF",
    "defaultParams": {
      "capacitance": 1e-10,
      "voltageMaxV": 500,
      "tolerance": 0.1,
      "dielectric": "C0G",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 pF",
      "Tolerance": "±10%",
      "Rated Voltage": "500 VDC",
      "Dielectric": "Class 1 Low Loss Ceramic Tube",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#silver"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100pF 500V Tubular Ceramic Capacitor",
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
    ]
  },
  {
    "templateId": "cap_rf_high_q_atc100b_10p",
    "familyType": "Ceramic Capacitors",
    "subType": "RF / Microwave High-Q Ceramic Chip",
    "subSubType": "ATC 100B 10pF 500V High-Q Porcelain",
    "series": "ATC 100B Series",
    "name": "10pF 500V Ultra-High-Q RF Porcelain MLCC",
    "componentName": "10pF High-Q RF Capacitor",
    "manufacturer": "American Technical Ceramics (ATC / AVX)",
    "partNumber": "100B100JT500XT",
    "manufacturerPartNumber": "100B100JT500XT",
    "datasheetUrl": "https://www.atceramics.com/UserFiles/atc100b.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_1111_ATC",
    "defaultValue": "10pF",
    "defaultParams": {
      "capacitance": 1e-11,
      "voltageMaxV": 500,
      "tolerance": 0.05,
      "dielectric": "Porcelain High-Q",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 pF",
      "Tolerance": "±5%",
      "Rated Voltage": "500 VDC",
      "Q": "> 10,000 @ 1MHz",
      "ESR": "0.04 Ω @ 1GHz",
      "Dielectric": "Porcelain Ultra-Low Loss",
      "Polarized": "No",
      "Package": "1111 (2.8 x 2.8 mm)",
      "Operating Temp": "-55°C to +175°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 175,
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#ffffff",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10pF 500V Ultra-High-Q RF Porcelain MLCC",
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
    ]
  },
  {
    "templateId": "cap_ceramic_doorknob_40kv_1000p",
    "familyType": "Ceramic Capacitors",
    "subType": "High-Voltage Power Doorknob Ceramic",
    "subSubType": "Doorknob 1000pF 40kV RF Power Screw-Terminal",
    "series": "HV Doorknob Series",
    "name": "1000pF 40kV High-Voltage Ceramic Doorknob Capacitor",
    "componentName": "1000pF 40kV Doorknob Capacitor",
    "manufacturer": "Vishay Draloric / TDK",
    "partNumber": "HP40V102K",
    "manufacturerPartNumber": "HP40V102K",
    "datasheetUrl": "https://www.vishay.com/docs/23116/doorknob.pdf",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "C_Doorknob_D40mm_H30mm",
    "defaultValue": "1000pF",
    "defaultParams": {
      "capacitance": 1e-9,
      "voltageMaxV": 40000,
      "tolerance": 0.2,
      "dielectric": "Strontium Titanate N4700",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1000 pF (1 nF)",
      "Tolerance": "±20%",
      "Rated Voltage": "40,000 VDC (40 kV)",
      "Peak Current": "10 kA Pulse",
      "Dielectric": "N4700 Class 1 Low Loss Ceramic",
      "Terminal": "M6 Threaded Screw Terminals",
      "Polarized": "No",
      "Operating Temp": "-25°C to +85°C"
    },
    "operatingTempMinC": -25,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "chassis_finned",
      "bodyColor": "#84cc16"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Ceramic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1000pF 40kV High-Voltage Ceramic Doorknob Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pet_wima_mks2_100n",
    "familyType": "Film Capacitors (Polyester PET/MKT)",
    "subType": "Metallized Polyester Film (MKT Box)",
    "subSubType": "WIMA MKS2 100nF 63VDC P5.0mm Box",
    "series": "WIMA MKS2",
    "name": "100nF 63VDC WIMA MKS2 Polyester Film Capacitor",
    "componentName": "100nF MKS2 Film Capacitor",
    "manufacturer": "WIMA",
    "partNumber": "MKS2C031001A00KSSD",
    "manufacturerPartNumber": "MKS2C031001A00KSSD",
    "datasheetUrl": "https://www.wima.de/wp-content/uploads/media/e_WIMA_MKS_2.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L7.2mm_W2.5mm_P5.00mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 63,
      "tolerance": 0.1,
      "dielectric": "Polyester PET",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±10%",
      "Rated Voltage DC": "63 VDC",
      "Rated Voltage AC": "40 VAC",
      "Dielectric": "Polyethylene terephthalate (PET)",
      "Construction": "Metallized Film, Flame Retardant Plastic Case (UL 94 V-0)",
      "Lead Pitch": "5.0 mm",
      "Polarized": "No",
      "Operating Temp": "-55°C to +100°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 100,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#dc2626",
      "markingText": "WIMA MKS2 0.1/63"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polyester PET/MKT)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 63VDC WIMA MKS2 Polyester Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pet_wima_mks4_1u",
    "familyType": "Film Capacitors (Polyester PET/MKT)",
    "subType": "Metallized Polyester Film (MKT Box)",
    "subSubType": "WIMA MKS4 1µF 250VDC P15.0mm Box",
    "series": "WIMA MKS4",
    "name": "1µF 250VDC WIMA MKS4 Polyester Film Capacitor",
    "componentName": "1µF MKS4 Film Capacitor",
    "manufacturer": "WIMA",
    "partNumber": "MKS4F041004C00KSSD",
    "manufacturerPartNumber": "MKS4F041004C00KSSD",
    "datasheetUrl": "https://www.wima.de/wp-content/uploads/media/e_WIMA_MKS_4.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W6.0mm_P15.00mm",
    "defaultValue": "1uF",
    "defaultParams": {
      "capacitance": 0.000001,
      "voltageMaxV": 250,
      "tolerance": 0.1,
      "dielectric": "Polyester PET",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1.0 µF",
      "Tolerance": "±10%",
      "Rated Voltage DC": "250 VDC",
      "Rated Voltage AC": "160 VAC",
      "Dielectric": "Metallized Polyester PET",
      "Lead Pitch": "15.0 mm",
      "Polarized": "No",
      "Operating Temp": "-55°C to +100°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 100,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#dc2626",
      "markingText": "WIMA MKS4 1.0/250"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polyester PET/MKT)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1µF 250VDC WIMA MKS4 Polyester Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pet_greendrop_100n",
    "familyType": "Film Capacitors (Polyester PET/MKT)",
    "subType": "Epoxy Dipped Radial Polyester (CL21 / Green Drop)",
    "subSubType": "Green Drop 100nF 100V PET Dipped Radial P5mm",
    "series": "CL21 Dipped Series",
    "name": "100nF 100V Green Drop Polyester Dipped Capacitor",
    "componentName": "100nF Green Drop Capacitor",
    "manufacturer": "Panasonic / Epcos",
    "partNumber": "CL21-104K100V",
    "manufacturerPartNumber": "CL21-104K100V",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/film_ecqe.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D8.0mm_P5.08mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 100,
      "tolerance": 0.1,
      "dielectric": "PET Mylar",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF, 104)",
      "Tolerance": "±10%",
      "Rated Voltage": "100 VDC",
      "Dielectric": "Epoxy Resin Dipped Polyester (Green Drop)",
      "Lead Pitch": "5.08 mm",
      "Polarized": "No",
      "Operating Temp": "-40°C to +85°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#16a34a",
      "markingText": "2A104K"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polyester PET/MKT)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 100V Green Drop Polyester Dipped Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_foil_pet_fks2_4n7",
    "familyType": "Film Capacitors (Polyester PET/MKT)",
    "subType": "Film-Foil Polyester (KT High-Pulse)",
    "subSubType": "WIMA FKS2 4.7nF 100VDC P5.0mm Film-Foil",
    "series": "WIMA FKS2",
    "name": "4.7nF 100V WIMA FKS2 Film-Foil High-Pulse Capacitor",
    "componentName": "4.7nF FKS2 Film-Foil",
    "manufacturer": "WIMA",
    "partNumber": "FKS2D014701A00KSSD",
    "manufacturerPartNumber": "FKS2D014701A00KSSD",
    "datasheetUrl": "https://www.wima.de/wp-content/uploads/media/e_WIMA_FKS_2.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L7.2mm_W3.5mm_P5.00mm",
    "defaultValue": "4.7nF",
    "defaultParams": {
      "capacitance": 4.7e-9,
      "voltageMaxV": 100,
      "tolerance": 0.1,
      "dielectric": "Film/Foil PET",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "4.7 nF",
      "Tolerance": "±10%",
      "Rated Voltage": "100 VDC",
      "Construction": "Metal Foil Electrodes with Polyester Film (KT)",
      "Pulse Rise Time": "1000 V/µs",
      "Lead Pitch": "5.0 mm",
      "Polarized": "No",
      "Operating Temp": "-55°C to +100°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#b91c1c",
      "markingText": "FKS2 4700/100"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polyester PET/MKT)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "4.7nF 100V WIMA FKS2 Film-Foil High-Pulse Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pet_axial_cl20_2u2",
    "familyType": "Film Capacitors (Polyester PET/MKT)",
    "subType": "Axial Metallized Polyester (CL20 Tape-Wrapped)",
    "subSubType": "CL20 2.2µF 250VDC Axial Yellow Cylinder",
    "series": "CL20 Axial Series",
    "name": "2.2µF 250VCL20 Axial Polyester Film Capacitor",
    "componentName": "2.2µF Axial Film Capacitor",
    "manufacturer": "Vishay / JB Capacitors",
    "partNumber": "JFX-2U2K250V",
    "manufacturerPartNumber": "JFX-2U2K250V",
    "datasheetUrl": "https://www.jbcapacitors.com/pdf/JFX-Premium-Metallized-Polypropylene-Film-Capacitors-Axial.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L25.0mm_D12.0mm_P30.0mm",
    "defaultValue": "2.2uF",
    "defaultParams": {
      "capacitance": 0.0000022,
      "voltageMaxV": 250,
      "tolerance": 0.05,
      "dielectric": "PET MKT",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "2.2 µF",
      "Tolerance": "±5%",
      "Rated Voltage": "250 VDC",
      "Construction": "Axial Leads, Yellow Mylar Tape Wrapped, Epoxy End Fill",
      "Polarized": "No",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#facc15"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polyester PET/MKT)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "2.2µF 250VCL20 Axial Polyester Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pp_wima_mkp10_100n",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "Metallized Polypropylene (MKP Precision)",
    "subSubType": "WIMA MKP10 100nF 630VDC P15.0mm Box",
    "series": "WIMA MKP10",
    "name": "100nF 630V WIMA MKP10 Polypropylene Film Capacitor",
    "componentName": "100nF MKP10 Precision Film",
    "manufacturer": "WIMA",
    "partNumber": "MKP1J031004B00KSSD",
    "manufacturerPartNumber": "MKP1J031004B00KSSD",
    "datasheetUrl": "https://www.wima.de/wp-content/uploads/media/e_WIMA_MKP_10.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W5.0mm_P15.00mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 630,
      "voltageAcV": 400,
      "tolerance": 0.1,
      "dielectric": "Polypropylene PP",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±10%",
      "Rated Voltage DC": "630 VDC",
      "Rated Voltage AC": "400 VAC",
      "Dielectric": "Polypropylene (PP, ultra-low dielectric absorption < 0.05%)",
      "Dissipation Factor": "tan δ < 3 x 10^-4 @ 1kHz",
      "Pulse Duty (dv/dt)": "1400 V/µs",
      "Lead Pitch": "15.0 mm",
      "Polarized": "No",
      "Operating Temp": "-55°C to +105°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 105,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#dc2626",
      "markingText": "WIMA MKP10 0.1/630"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 630V WIMA MKP10 Polypropylene Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pp_audiophile_2u2",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "Audiophile Grade Polypropylene (Axial)",
    "subSubType": "ClarityCap / Mundorf 2.2µF 400VDC Axial PP",
    "series": "ESA / MCap Audio",
    "name": "2.2µF 400V Audiophile Polypropylene Capacitor",
    "componentName": "2.2µF Audiophile Film Capacitor",
    "manufacturer": "Mundorf / ClarityCap",
    "partNumber": "MCap-2U2-400V",
    "manufacturerPartNumber": "MCap-2U2-400V",
    "datasheetUrl": "https://www.mundorf.com/audio/en/shop/capacitors/audio_caps/mcap_classic/",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L32.0mm_D18.0mm_P40.0mm",
    "defaultValue": "2.2uF",
    "defaultParams": {
      "capacitance": 0.0000022,
      "voltageMaxV": 400,
      "tolerance": 0.03,
      "dielectric": "MKP Audio PP",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "2.2 µF",
      "Tolerance": "±3% Precision",
      "Rated Voltage": "400 VDC",
      "Dielectric": "Ultra-pure Aluminum Metallized Polypropylene",
      "Feature": "Zero microphony, ultra-low ESR for loudspeaker crossovers & signal paths",
      "Polarized": "No",
      "Operating Temp": "-25°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#ffffff"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "2.2µF 400V Audiophile Polypropylene Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_foil_pp_wima_fkp1_10n",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "Film-Foil Polypropylene (KP Extreme Pulse dv/dt)",
    "subSubType": "WIMA FKP1 10nF 1600VDC P15.0mm Foil-PP",
    "series": "WIMA FKP1",
    "name": "10nF 1600V WIMA FKP1 Film-Foil Pulse Capacitor",
    "componentName": "10nF FKP1 Pulse Capacitor",
    "manufacturer": "WIMA",
    "partNumber": "FKP1T021004D00KSSD",
    "manufacturerPartNumber": "FKP1T021004D00KSSD",
    "datasheetUrl": "https://www.wima.de/wp-content/uploads/media/e_WIMA_FKP_1.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W7.0mm_P15.00mm",
    "defaultValue": "10nF",
    "defaultParams": {
      "capacitance": 1e-8,
      "voltageMaxV": 1600,
      "voltageAcV": 650,
      "tolerance": 0.1,
      "dielectric": "KP Film/Foil",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 nF",
      "Tolerance": "±10%",
      "Rated Voltage DC": "1600 VDC",
      "Rated Voltage AC": "650 VAC",
      "Max Pulse Rise (dv/dt)": "9000 V/µs",
      "Construction": "Metal Foil & Double-Sided Metallized Carrier Film",
      "Polarized": "No",
      "Operating Temp": "-55°C to +100°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#b91c1c",
      "markingText": "WIMA FKP1 0.01/1600"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10nF 1600V WIMA FKP1 Film-Foil Pulse Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pp_snubber_1u_1200v",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "IGBT Snubber Direct-Mount Polypropylene",
    "subSubType": "IGBT Snubber 1µF 1200VDC Lug Terminals",
    "series": "B32686A Snubber",
    "name": "1µF 1200V IGBT Direct-Mount Snubber Film Capacitor",
    "componentName": "1µF 1200V IGBT Snubber",
    "manufacturer": "TDK / EPCOS",
    "partNumber": "B32686A0105K000",
    "manufacturerPartNumber": "B32686A0105K000",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/film_mkp_b32686a.pdf",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "C_Snubber_Lug_L42mm_W22mm",
    "defaultValue": "1uF",
    "defaultParams": {
      "capacitance": 0.000001,
      "voltageMaxV": 1200,
      "tolerance": 0.1,
      "dielectric": "MKP PP",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1.0 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "1200 VDC",
      "Peak Current": "1800 A",
      "RMS Current": "16 A @ 100kHz",
      "Terminals": "Flat Copper Mounting Lugs for direct IGBT module bolting",
      "Polarized": "No",
      "Operating Temp": "-40°C to +100°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#1e293b",
      "markingText": "SNUBBER 1.0uF 1200V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1µF 1200V IGBT Direct-Mount Snubber Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_motor_run_cbb61_2u5",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "AC Motor Run (CBB61 Box)",
    "subSubType": "CBB61 2.5µF 450VAC 50/60Hz Ceiling Fan Box",
    "series": "CBB61 Motor Run",
    "name": "2.5µF 450VAC CBB61 Ceiling Fan / Motor Run Capacitor",
    "componentName": "2.5µF CBB61 Fan Capacitor",
    "manufacturer": "BM / TDK Generic",
    "partNumber": "CBB61-2.5UF-450V",
    "manufacturerPartNumber": "CBB61-2.5UF-450V",
    "datasheetUrl": "https://www.vishay.com/docs/26033/cbb61.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_CBB61_L37mm_W14mm_H24mm_P32mm",
    "defaultValue": "2.5uF",
    "defaultParams": {
      "capacitance": 0.0000025,
      "voltageAcV": 450,
      "voltageMaxV": 630,
      "tolerance": 0.05,
      "dielectric": "Self-Healing Metallized PP",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "2.5 µF",
      "Tolerance": "±5%",
      "Rated Voltage AC": "450 VAC 50/60 Hz",
      "Construction": "Self-healing Metallized Polypropylene, Flame-retardant epoxy case",
      "Safety": "Class B (10,000h) or Class C (3,000h)",
      "Polarized": "No (AC bipolar)",
      "Lead Wire Pitch": "32.0 mm (or wire leads)",
      "Operating Temp": "-25°C to +70°C"
    },
    "operatingTempMinC": -25,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#09090b",
      "markingText": "CBB61 2.5uF 450VAC"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "2.5µF 450VAC CBB61 Ceiling Fan / Motor Run Capacitor",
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
    ]
  },
  {
    "templateId": "cap_motor_run_cbb65_45u",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "AC Motor Run Aluminum Can (CBB65 Oil-Filled)",
    "subSubType": "CBB65 45µF 450VAC Round Can with Quick-Connect Lugs",
    "series": "CBB65 HVAC Series",
    "name": "45µF 450VAC CBB65 Round Aluminum Motor Run Capacitor",
    "componentName": "45µF CBB65 Run Capacitor",
    "manufacturer": "Genteq / Titan HD",
    "partNumber": "CBB65-45U-450VAC",
    "manufacturerPartNumber": "CBB65-45U-450VAC",
    "datasheetUrl": "https://www.genteqcapacitors.com/pdf/cbb65.pdf",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "C_Can_D50mm_H100mm_QC",
    "defaultValue": "45uF",
    "defaultParams": {
      "capacitance": 0.000045,
      "voltageAcV": 450,
      "voltageMaxV": 630,
      "tolerance": 0.05,
      "dielectric": "Oil-Filled PP",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "45 µF",
      "Tolerance": "±5%",
      "Rated Voltage AC": "450 VAC",
      "Construction": "Aluminum cylindrical can with soybean oil non-PCB dielectric & internal interrupter",
      "Terminals": "Standard 1/4\" (6.3mm) Quick-Connect spade terminals",
      "Polarized": "No",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#cbd5e1"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "45µF 450VAC CBB65 Round Aluminum Motor Run Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_dclink_b25690_100u",
    "familyType": "Film Capacitors (Polypropylene PP/MKP)",
    "subType": "High-Power DC-Link Film (EV / Solar Inverter)",
    "subSubType": "EPCOS B25690 100µF 900VDC 4-Pin Box",
    "series": "B25690 DC-Link",
    "name": "100µF 900V High-Power DC-Link Film Capacitor",
    "componentName": "100µF 900V DC-Link Film",
    "manufacturer": "TDK / EPCOS",
    "partNumber": "B25690A0107K003",
    "manufacturerPartNumber": "B25690A0107K003",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/film_dclink_b25690.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L57.5mm_W35mm_H50mm_4Pin",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 900,
      "tolerance": 0.1,
      "dielectric": "Metallized PP Low ESR",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±10%",
      "Rated Voltage DC": "900 VDC",
      "Max RMS Current": "35 A @ 10kHz",
      "ESR": "3.5 mΩ @ 10kHz",
      "Construction": "4-Pin Heavy Copper THT Lead Frame Box",
      "Polarized": "No",
      "Operating Temp": "-40°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#1e293b",
      "markingText": "DC-LINK 100uF 900V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Film Capacitors (Polypropylene PP/MKP)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 900V High-Power DC-Link Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pen_smd_100n",
    "familyType": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "subType": "Polyethylene Naphthalate (PEN Film)",
    "subSubType": "SMD PEN 100nF 50V 125°C Chip",
    "series": "LDE Series",
    "name": "100nF 50V SMD PEN Film Capacitor",
    "componentName": "100nF SMD PEN Film",
    "manufacturer": "KEMET Corporation",
    "partNumber": "LDECB3100KA0N00",
    "manufacturerPartNumber": "LDECB3100KA0N00",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_F3078_LDE.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_1812",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.1,
      "dielectric": "PEN Film",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF",
      "Tolerance": "±10%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Polyethylene Naphthalate (PEN)",
      "Feature": "High temperature stability up to +125°C with no piezoelectric noise",
      "Package": "1812 (4532 Metric)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#a16207",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 50V SMD PEN Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_pps_echu_10n",
    "familyType": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "subType": "Polyphenylene Sulfide (PPS Film)",
    "subSubType": "Panasonic ECHU 10nF 50V PPS 125°C 0805",
    "series": "ECHU(X) Series",
    "name": "10nF 50V 0805 PPS Precision Film Capacitor",
    "componentName": "10nF PPS Film Capacitor",
    "manufacturer": "Panasonic Industry",
    "partNumber": "ECH-U1H103JX5",
    "manufacturerPartNumber": "ECH-U1H103JX5",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/film_echu.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0805",
    "defaultValue": "10nF",
    "defaultParams": {
      "capacitance": 1e-8,
      "voltageMaxV": 50,
      "tolerance": 0.05,
      "dielectric": "PPS Film",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 nF",
      "Tolerance": "±5% Precision",
      "Rated Voltage": "50 VDC",
      "Dielectric": "Polyphenylene Sulfide (PPS - flat temperature coefficient, reflow solder safe)",
      "Package": "0805 (2.0 x 1.25 mm)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#713f12",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10nF 50V 0805 PPS Precision Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_ptfe_teflon_10n",
    "familyType": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "subType": "Polytetrafluoroethylene (PTFE / Teflon)",
    "subSubType": "Hermetic PTFE 10nF 200V Axial Metal Case",
    "series": "FT-3 Russian Teflon / Component Research",
    "name": "10nF 200V Ultra-Low Leakage PTFE (Teflon) Capacitor",
    "componentName": "10nF PTFE Teflon Capacitor",
    "manufacturer": "Component Research / Ex-USSR FT Series",
    "partNumber": "FT-3-10N-200V",
    "manufacturerPartNumber": "FT-3-10N-200V",
    "datasheetUrl": "https://www.crdc.com/teflon-capacitors.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L28.0mm_D14.0mm_P35.0mm",
    "defaultValue": "10nF",
    "defaultParams": {
      "capacitance": 1e-8,
      "voltageMaxV": 200,
      "tolerance": 0.05,
      "dielectric": "PTFE Teflon",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "10 nF",
      "Tolerance": "±5%",
      "Rated Voltage": "200 VDC",
      "Dielectric": "Polytetrafluoroethylene (PTFE / Teflon)",
      "Insulation Resistance": "> 10^12 Ω (sub-picoampere leakage)",
      "Construction": "Hermetically sealed metal tube with glass-to-metal seals",
      "Polarized": "No",
      "Operating Temp": "-60°C to +150°C"
    },
    "operatingTempMinC": -60,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#e2e8f0"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10nF 200V Ultra-Low Leakage PTFE (Teflon) Capacitor",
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
    ]
  },
  {
    "templateId": "cap_film_polystyrene_styroflex_1n",
    "familyType": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "subType": "Historic Polystyrene (Styroflex Film-Foil)",
    "subSubType": "Styroflex 1nF 63VDC ±1% Precision Axial",
    "series": "Styroflex KS Series",
    "name": "1nF 63V Styroflex Polystyrene Precision Capacitor",
    "componentName": "1nF Styroflex Precision Cap",
    "manufacturer": "Siemens / LCC / Roederstein",
    "partNumber": "KS-1000P-63V-1PCT",
    "manufacturerPartNumber": "KS-1000P-63V-1PCT",
    "datasheetUrl": "https://www.vishay.com/docs/26027/styroflex.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L10.0mm_D4.5mm_P15.0mm",
    "defaultValue": "1nF",
    "defaultParams": {
      "capacitance": 1e-9,
      "voltageMaxV": 63,
      "tolerance": 0.01,
      "dielectric": "Polystyrene",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1.0 nF (1000 pF)",
      "Tolerance": "±1% Ultra-Precision",
      "Rated Voltage": "63 VDC",
      "Dielectric": "Polystyrene (Styroflex, zero dielectric absorption, negative linear tempco)",
      "Polarized": "No",
      "Operating Temp": "-40°C to +70°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#f1f5f9"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Specialty Film Capacitors (PEN/PPS/PTFE/Historic)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1nF 63V Styroflex Polystyrene Precision Capacitor",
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
    ]
  },
  {
    "templateId": "cap_elec_radial_100u_25v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Radial Aluminum Electrolytic (Standard 85°C/105°C)",
    "subSubType": "Radial Electrolytic 100µF 25V 6.3x11mm P2.5mm",
    "series": "Nichicon UVR / Rubycon YK",
    "name": "100µF 25V Radial Aluminum Electrolytic Capacitor",
    "componentName": "100µF 25V Electrolytic Capacitor",
    "manufacturer": "Nichicon Corporation",
    "partNumber": "UVR1E101MDD",
    "manufacturerPartNumber": "UVR1E101MDD",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-uvr.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D6.3mm_P2.50mm",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 25,
      "tolerance": 0.2,
      "esr": 0.35,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "25 VDC",
      "Polarized": "Yes (+/- strictly polarized, pin 1 = +, pin 2 = -)",
      "ESR": "0.35 Ω @ 100kHz",
      "Ripple Current": "160 mA rms @ 120Hz",
      "Dimensions (D x L)": "6.3 mm x 11 mm",
      "Lead Pitch": "2.5 mm",
      "Operating Temp": "-40°C to +85°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 85,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#1e3a8a",
      "markingText": "100uF 25V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 25V Radial Aluminum Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_radial_low_esr_1000u_35v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Ultra-Low ESR Radial Electrolytic (105°C 10,000h)",
    "subSubType": "Panasonic FR 1000µF 35V 12.5x20mm P5.0mm",
    "series": "Panasonic FR Series",
    "name": "1000µF 35V Ultra-Low ESR Aluminum Capacitor (Panasonic FR)",
    "componentName": "1000µF Low ESR Electrolytic",
    "manufacturer": "Panasonic Industry",
    "partNumber": "EEU-FR1V102",
    "manufacturerPartNumber": "EEU-FR1V102",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/aluminum_fr.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D12.5mm_P5.00mm",
    "defaultValue": "1000uF",
    "defaultParams": {
      "capacitance": 0.001,
      "voltageMaxV": 35,
      "tolerance": 0.2,
      "esr": 0.015,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "1000 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "35 VDC",
      "Polarized": "Yes (+/-)",
      "ESR": "0.015 Ω (15 mΩ) @ 100kHz 20°C",
      "Ripple Current": "2940 mA rms @ 100kHz 105°C",
      "Endurance": "10,000 hours @ 105°C",
      "Dimensions (D x L)": "12.5 mm x 20 mm",
      "Lead Pitch": "5.0 mm",
      "Operating Temp": "-40°C to +105°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 105,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0f172a",
      "markingText": "1000uF 35V FR"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1000µF 35V Ultra-Low ESR Aluminum Capacitor (Panasonic FR)",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_radial_hv_100u_450v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "High-Voltage Radial Electrolytic (SMPS Primary)",
    "subSubType": "Nichicon CS 100µF 450V 18x31.5mm P7.5mm",
    "series": "Nichicon CS Series",
    "name": "100µF 450V High-Voltage Radial Electrolytic Capacitor",
    "componentName": "100µF 450V SMPS Electrolytic",
    "manufacturer": "Nichicon Corporation",
    "partNumber": "UCS2W101MHD",
    "manufacturerPartNumber": "UCS2W101MHD",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-ucs.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D18.0mm_P7.50mm",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 450,
      "tolerance": 0.2,
      "esr": 0.85,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "450 VDC",
      "Polarized": "Yes (+/-)",
      "Ripple Current": "800 mA rms @ 100kHz",
      "Endurance": "10,000 hours @ 105°C",
      "Dimensions (D x L)": "18 mm x 31.5 mm",
      "Lead Pitch": "7.5 mm",
      "Operating Temp": "-25°C to +105°C"
    },
    "operatingTempMinC": -25,
    "operatingTempMaxC": 105,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#172554",
      "markingText": "100uF 450V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 450V High-Voltage Radial Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_smd_vchip_100u_16v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Surface Mount Aluminum Electrolytic (V-Chip SMD)",
    "subSubType": "SMD V-Chip 100µF 16V 6.3x5.4mm",
    "series": "Panasonic FK Series SMD",
    "name": "100µF 16V SMD V-Chip Aluminum Electrolytic Capacitor",
    "componentName": "100µF 16V V-Chip SMD",
    "manufacturer": "Panasonic Industry",
    "partNumber": "EEE-FK1C101P",
    "manufacturerPartNumber": "EEE-FK1C101P",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/aluminum_fk_smd.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Elec_6.3x5.4",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 16,
      "tolerance": 0.2,
      "esr": 0.26,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes (Cathode black marked stripe)",
      "ESR": "0.26 Ω @ 100kHz",
      "Package": "V-Chip SMD 6.3 x 5.4 mm Can",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#94a3b8",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 16V SMD V-Chip Aluminum Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_smd_vchip_470u_25v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Surface Mount Aluminum Electrolytic (V-Chip SMD)",
    "subSubType": "SMD V-Chip 470µF 25V 8x10.2mm",
    "series": "Nichicon UUD Series",
    "name": "470µF 25V SMD V-Chip Aluminum Electrolytic Capacitor",
    "componentName": "470µF 25V V-Chip SMD",
    "manufacturer": "Nichicon Corporation",
    "partNumber": "UUD1E471MNL1GS",
    "manufacturerPartNumber": "UUD1E471MNL1GS",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-uud.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Elec_8x10.2",
    "defaultValue": "470uF",
    "defaultParams": {
      "capacitance": 0.00047,
      "voltageMaxV": 25,
      "tolerance": 0.2,
      "esr": 0.08,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "470 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "25 VDC",
      "Polarized": "Yes",
      "ESR": "0.08 Ω @ 100kHz",
      "Package": "V-Chip SMD 8 x 10.2 mm Can",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#cbd5e1",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "470µF 25V SMD V-Chip Aluminum Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_snapin_470u_450v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Snap-In Power Electrolytic Can",
    "subSubType": "Nichicon LGU 470µF 450VDC 30x40mm P10mm",
    "series": "Nichicon LGU",
    "name": "470µF 450V Snap-In Aluminum Power Capacitor",
    "componentName": "470µF 450V Snap-In Cap",
    "manufacturer": "Nichicon Corporation",
    "partNumber": "LGU2W471MELB",
    "manufacturerPartNumber": "LGU2W471MELB",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-lgu.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_SnapIn_D30mm_P10.0mm",
    "defaultValue": "470uF",
    "defaultParams": {
      "capacitance": 0.00047,
      "voltageMaxV": 450,
      "tolerance": 0.2,
      "esr": 0.22,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "470 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "450 VDC",
      "Polarized": "Yes",
      "Ripple Current": "2.4 A rms @ 120Hz 105°C",
      "Terminals": "Snap-In PCB Pins (10mm pitch)",
      "Dimensions (D x L)": "30 mm x 40 mm",
      "Operating Temp": "-40°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0f172a",
      "markingText": "470uF 450V SNAP"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "470µF 450V Snap-In Aluminum Power Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_screw_terminal_4700u_400v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Screw-Terminal Industrial Electrolytic Can",
    "subSubType": "EPCOS B43456 4700µF 400VDC 75x145mm M6 Screw",
    "series": "EPCOS B43456",
    "name": "4700µF 400V Screw-Terminal Industrial Capacitor",
    "componentName": "4700µF 400V Inverter Can",
    "manufacturer": "TDK / EPCOS",
    "partNumber": "B43456A9478M000",
    "manufacturerPartNumber": "B43456A9478M000",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/aluminum_screw_b43456.pdf",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "C_Screw_D75mm_M6",
    "defaultValue": "4700uF",
    "defaultParams": {
      "capacitance": 0.0047,
      "voltageMaxV": 400,
      "tolerance": 0.2,
      "esr": 0.02,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "4700 µF (4.7 mF)",
      "Tolerance": "±20%",
      "Rated Voltage": "400 VDC",
      "Polarized": "Yes",
      "Max Ripple Current": "16.5 A @ 100Hz 85°C",
      "Terminals": "M6 Heavy Threaded Screw Terminals with Ring Terminals",
      "Dimensions (D x L)": "75 mm x 145 mm",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "chassis_finned",
      "bodyColor": "#1e3a8a",
      "markingText": "4700uF 400V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "4700µF 400V Screw-Terminal Industrial Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_elec_bipolar_muse_es_47u_25v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Bipolar / Non-Polarized Audio Electrolytic (BP)",
    "subSubType": "Nichicon MUSE ES 47µF 25V Non-Polar Radial 8x11.5mm",
    "series": "Nichicon MUSE ES (BP)",
    "name": "47µF 25V Bipolar (Non-Polar) Audio Electrolytic Capacitor",
    "componentName": "47µF Bipolar Audio Capacitor",
    "manufacturer": "Nichicon Corporation",
    "partNumber": "UES1E470MPM",
    "manufacturerPartNumber": "UES1E470MPM",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-ues.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D8.0mm_P3.50mm",
    "defaultValue": "47uF",
    "defaultParams": {
      "capacitance": 0.000047,
      "voltageMaxV": 25,
      "tolerance": 0.2,
      "esr": 0.3,
      "polarized": false
    },
    "datasheetRatings": {
      "Capacitance": "47 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "25 VDC (Bipolar AC/DC)",
      "Polarized": "No (Non-Polarized Bipolar BP)",
      "Application": "Hi-Fi Audio Signal Coupling, Speaker Crossovers",
      "Dimensions (D x L)": "8 mm x 11.5 mm",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#15803d",
      "markingText": "MUSE BP 47uF"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "47µF 25V Bipolar (Non-Polar) Audio Electrolytic Capacitor",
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
    ]
  },
  {
    "templateId": "cap_elec_axial_100u_40v",
    "familyType": "Aluminum Electrolytic Capacitors",
    "subType": "Axial Lead Aluminum Electrolytic",
    "subSubType": "Vishay 021 ASM 100µF 40V Axial 8x18mm",
    "series": "Vishay 021 ASM",
    "name": "100µF 40V Axial Lead Aluminum Electrolytic Capacitor",
    "componentName": "100µF Axial Electrolytic",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "MAL202137101E3",
    "manufacturerPartNumber": "MAL202137101E3",
    "datasheetUrl": "https://www.vishay.com/docs/28325/021asm.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L18.0mm_D8.0mm_P25.0mm",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 40,
      "tolerance": 0.2,
      "esr": 0.45,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "40 VDC",
      "Polarized": "Yes (+/- Axial Leads)",
      "Dimensions (D x L)": "8 mm x 18 mm",
      "Lead Span": "25.0 mm",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#0284c7"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Aluminum Electrolytic Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 40V Axial Lead Aluminum Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_polymer_solid_radial_470u_16v",
    "familyType": "Solid Polymer & Hybrid Capacitors",
    "subType": "Conductive Polymer Solid Aluminum (Radial)",
    "subSubType": "Nichicon FPCAP 470µF 16V 7mΩ Radial 8x11.5mm",
    "series": "Nichicon FPCAP / RS8",
    "name": "470µF 16V Ultra-Low ESR Solid Polymer Capacitor",
    "componentName": "470µF 16V Solid Polymer",
    "manufacturer": "Nichicon / Panasonic OS-CON",
    "partNumber": "RS81C471MDN1",
    "manufacturerPartNumber": "RS81C471MDN1",
    "datasheetUrl": "https://www.nichicon.co.jp/english/products/pdf/e-rs8.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D8.0mm_P3.50mm",
    "defaultValue": "470uF",
    "defaultParams": {
      "capacitance": 0.00047,
      "voltageMaxV": 16,
      "tolerance": 0.2,
      "esr": 0.007,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "470 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes",
      "ESR": "0.007 Ω (7 mΩ) @ 100kHz Ultra-Low ESR",
      "Max Ripple Current": "6.1 A rms @ 100kHz 105°C",
      "Dielectric": "Conductive Solid Polymer (No liquid electrolyte, zero dry-out)",
      "Lead Pitch": "3.5 mm",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#dc2626",
      "markingText": "FPCAP 470 16V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Solid Polymer & Hybrid Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "470µF 16V Ultra-Low ESR Solid Polymer Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_polymer_solid_smd_oscon_220u_16v",
    "familyType": "Solid Polymer & Hybrid Capacitors",
    "subType": "Conductive Polymer Solid Aluminum (SMD V-Chip)",
    "subSubType": "Panasonic OS-CON SVPC 220µF 16V 12mΩ SMD",
    "series": "Panasonic OS-CON SVPC",
    "name": "220µF 16V SMD OS-CON Solid Polymer Capacitor",
    "componentName": "220µF OS-CON Solid Polymer",
    "manufacturer": "Panasonic Industry",
    "partNumber": "16SVPC220M",
    "manufacturerPartNumber": "16SVPC220M",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/oscon_svpc.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Elec_8x7",
    "defaultValue": "220uF",
    "defaultParams": {
      "capacitance": 0.00022,
      "voltageMaxV": 16,
      "tolerance": 0.2,
      "esr": 0.012,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "220 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes",
      "ESR": "0.012 Ω (12 mΩ) @ 100kHz",
      "Package": "V-Chip SMD 8.0 x 7.0 mm",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#94a3b8",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Solid Polymer & Hybrid Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "220µF 16V SMD OS-CON Solid Polymer Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_polymer_hybrid_smd_330u_25v",
    "familyType": "Solid Polymer & Hybrid Capacitors",
    "subType": "Conductive Polymer Hybrid Aluminum (SMD)",
    "subSubType": "Panasonic EEH-ZK 330µF 25V Hybrid SMD 10x10.2mm",
    "series": "Panasonic EEH-ZK",
    "name": "330µF 25V Polymer Hybrid Aluminum Electrolytic Capacitor",
    "componentName": "330µF Polymer Hybrid SMD",
    "manufacturer": "Panasonic Industry",
    "partNumber": "EEH-ZK1E331P",
    "manufacturerPartNumber": "EEH-ZK1E331P",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/hybrid_zk.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Elec_10x10.2",
    "defaultValue": "330uF",
    "defaultParams": {
      "capacitance": 0.00033,
      "voltageMaxV": 25,
      "tolerance": 0.2,
      "esr": 0.02,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "330 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "25 VDC",
      "Polarized": "Yes",
      "ESR": "0.020 Ω @ 100kHz",
      "Feature": "Solid Polymer + Liquid Electrolyte (Low ESR with self-healing ultra-low leakage)",
      "Package": "V-Chip SMD 10.0 x 10.2 mm",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#64748b",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Solid Polymer & Hybrid Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "330µF 25V Polymer Hybrid Aluminum Electrolytic Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_case_a_10u_10v",
    "familyType": "Tantalum Capacitors",
    "subType": "Molded SMD Solid Tantalum (MnO2)",
    "subSubType": "Case-A (3216) 10µF 10VDC Polarized",
    "series": "KEMET T491 / AVX TAJ",
    "name": "10µF 10V Case-A SMD Solid Tantalum Capacitor",
    "componentName": "10µF Case-A Tantalum",
    "manufacturer": "KEMET Corporation",
    "partNumber": "T491A106K010AT",
    "manufacturerPartNumber": "T491A106K010AT",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_T2005_T491.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Tantalum_Case-A_3216",
    "defaultValue": "10uF",
    "defaultParams": {
      "capacitance": 0.00001,
      "voltageMaxV": 10,
      "tolerance": 0.1,
      "esr": 1.8,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "10 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "10 VDC",
      "Polarized": "Yes (Anode + bar on molded body)",
      "ESR": "1.8 Ω @ 100kHz",
      "Package": "Case-A (3216-18 Metric, 3.2 x 1.6 x 1.6 mm)",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#ea580c",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10µF 10V Case-A SMD Solid Tantalum Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_case_b_22u_16v",
    "familyType": "Tantalum Capacitors",
    "subType": "Molded SMD Solid Tantalum (MnO2)",
    "subSubType": "Case-B (3528) 22µF 16VDC Polarized",
    "series": "AVX TAJ Series",
    "name": "22µF 16V Case-B SMD Solid Tantalum Capacitor",
    "componentName": "22µF Case-B Tantalum",
    "manufacturer": "KYOCERA AVX",
    "partNumber": "TAJB226K016RNJ",
    "manufacturerPartNumber": "TAJB226K016RNJ",
    "datasheetUrl": "https://datasheets.kyocera-avx.com/TAJ.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Tantalum_Case-B_3528",
    "defaultValue": "22uF",
    "defaultParams": {
      "capacitance": 0.000022,
      "voltageMaxV": 16,
      "tolerance": 0.1,
      "esr": 1.1,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "22 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes",
      "ESR": "1.1 Ω @ 100kHz",
      "Package": "Case-B (3528-21 Metric, 3.5 x 2.8 x 1.9 mm)",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#d97706",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "22µF 16V Case-B SMD Solid Tantalum Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_case_d_100u_16v",
    "familyType": "Tantalum Capacitors",
    "subType": "Molded SMD Solid Tantalum (MnO2)",
    "subSubType": "Case-D (7343) 100µF 16VDC Polarized",
    "series": "KEMET T491 Series",
    "name": "100µF 16V Case-D SMD Solid Tantalum Capacitor",
    "componentName": "100µF Case-D Tantalum",
    "manufacturer": "KEMET Corporation",
    "partNumber": "T491D107K016AT",
    "manufacturerPartNumber": "T491D107K016AT",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_T2005_T491.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Tantalum_Case-D_7343",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 16,
      "tolerance": 0.1,
      "esr": 0.6,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes",
      "ESR": "0.6 Ω @ 100kHz",
      "Package": "Case-D (7343-31 Metric, 7.3 x 4.3 x 2.8 mm)",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#b45309",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 16V Case-D SMD Solid Tantalum Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_polymer_kocap_100u_16v",
    "familyType": "Tantalum Capacitors",
    "subType": "Conductive Polymer Tantalum (KO-CAP Ultra-Low ESR)",
    "subSubType": "KO-CAP T520 100µF 16V 25mΩ Case-D",
    "series": "KEMET T520 KO-CAP",
    "name": "100µF 16V Polymer Tantalum KO-CAP Capacitor (25mΩ)",
    "componentName": "100µF Polymer Tantalum",
    "manufacturer": "KEMET Corporation",
    "partNumber": "T520D107M016ATE025",
    "manufacturerPartNumber": "T520D107M016ATE025",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_T2015_T520.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Tantalum_Case-D_7343",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 16,
      "tolerance": 0.2,
      "esr": 0.025,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "16 VDC",
      "Polarized": "Yes",
      "ESR": "0.025 Ω (25 mΩ) @ 100kHz Ultra-Low ESR",
      "Ripple Current": "3.1 A rms @ 100kHz",
      "Dielectric": "Conductive Polymer Cathode (Non-ignition benign failure mode)",
      "Package": "Case-D (7343)",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#09090b",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 16V Polymer Tantalum KO-CAP Capacitor (25mΩ)",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_dipped_bead_10u_25v",
    "familyType": "Tantalum Capacitors",
    "subType": "Dipped Radial Tantalum Bead",
    "subSubType": "KEMET T350 10µF 25V Yellow Epoxy Bead P2.54mm",
    "series": "KEMET T350 Series",
    "name": "10µF 25V Radial Dipped Tantalum Bead Capacitor",
    "componentName": "10µF Radial Tantalum Bead",
    "manufacturer": "KEMET Corporation",
    "partNumber": "T350E106K025AT",
    "manufacturerPartNumber": "T350E106K025AT",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_T2039_T35X.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D5.0mm_P2.54mm",
    "defaultValue": "10uF",
    "defaultParams": {
      "capacitance": 0.00001,
      "voltageMaxV": 25,
      "tolerance": 0.1,
      "esr": 1.5,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "10 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "25 VDC",
      "Polarized": "Yes (+ mark stamped on yellow teardrop body)",
      "Lead Pitch": "2.54 mm",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#eab308",
      "markingText": "+ 10u 25V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10µF 25V Radial Dipped Tantalum Bead Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_tantalum_wet_mil_100u_100v",
    "familyType": "Tantalum Capacitors",
    "subType": "Hermetic Wet Slug Tantalum (Military / Aerospace)",
    "subSubType": "Vishay 135D / Mil-PRF-39006 100µF 100V Hermetic Axial",
    "series": "Vishay 135D / CLR79",
    "name": "100µF 100V Hermetic Wet Slug Tantalum Capacitor",
    "componentName": "100µF Wet Tantalum Slug",
    "manufacturer": "Vishay Sprague",
    "partNumber": "135D107X9100T6",
    "manufacturerPartNumber": "135D107X9100T6",
    "datasheetUrl": "https://www.vishay.com/docs/40024/135d.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L22.0mm_D9.5mm_P30.0mm",
    "defaultValue": "100uF",
    "defaultParams": {
      "capacitance": 0.0001,
      "voltageMaxV": 100,
      "tolerance": 0.1,
      "esr": 0.8,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "100 µF",
      "Tolerance": "±10%",
      "Rated Voltage": "100 VDC",
      "Polarized": "Yes (+/- Axial)",
      "Construction": "Hermetically Sealed Tantalum Case with Wet Electrolyte (Zero AC ripple dry-out)",
      "Standard": "MIL-PRF-39006 / CLR79 Qualified",
      "Operating Temp": "-55°C to +125°C (to +200°C derated)"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#94a3b8"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Tantalum Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100µF 100V Hermetic Wet Slug Tantalum Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_niobium_oxicap_47u_6v3",
    "familyType": "Niobium & Niobium Oxide Capacitors",
    "subType": "Niobium Oxide SMD (OxiCap® Non-Burning)",
    "subSubType": "AVX NOJ 47µF 6.3V Case-B (3528)",
    "series": "AVX OxiCap® NOJ",
    "name": "47µF 6.3V Niobium Oxide OxiCap® SMD Capacitor",
    "componentName": "47µF OxiCap Niobium",
    "manufacturer": "KYOCERA AVX",
    "partNumber": "NOJB476M006RWJ",
    "manufacturerPartNumber": "NOJB476M006RWJ",
    "datasheetUrl": "https://datasheets.kyocera-avx.com/NOJ.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Tantalum_Case-B_3528",
    "defaultValue": "47uF",
    "defaultParams": {
      "capacitance": 0.000047,
      "voltageMaxV": 6.3,
      "tolerance": 0.2,
      "esr": 0.8,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "47 µF",
      "Tolerance": "±20%",
      "Rated Voltage": "6.3 VDC",
      "Polarized": "Yes",
      "Dielectric": "NbO (Niobium Monoxide - High safety resistance against short-circuit ignition)",
      "Package": "Case-B (3528)",
      "Operating Temp": "-55°C to +105°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#ea580c",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Niobium & Niobium Oxide Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "47µF 6.3V Niobium Oxide OxiCap® SMD Capacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_mica_silver_cd15_100p_500v",
    "familyType": "Mica & Glass Capacitors",
    "subType": "Silver Mica (Radial Dipped Precision)",
    "subSubType": "CDE CD15 100pF 500V ±1% P5.08mm",
    "series": "Cornell Dubilier CD15",
    "name": "100pF 500V Silver Mica Precision Capacitor",
    "componentName": "100pF Silver Mica",
    "manufacturer": "Cornell Dubilier (CDE)",
    "partNumber": "CD15FD101FO3F",
    "manufacturerPartNumber": "CD15FD101FO3F",
    "datasheetUrl": "https://www.cde.com/resources/catalogs/standard-dipped-mica.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D10.0mm_P5.08mm",
    "defaultValue": "100pF",
    "defaultParams": {
      "capacitance": 1e-10,
      "voltageMaxV": 500,
      "tolerance": 0.01,
      "dielectric": "Natural Muscovite Mica",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 pF",
      "Tolerance": "±1% Ultra-High Precision",
      "Rated Voltage": "500 VDC",
      "Q": "> 1400 @ 1MHz",
      "Dielectric": "India Ruby Muscovite Mica (Negligible aging, zero microphonics)",
      "Polarized": "No",
      "Lead Pitch": "5.08 mm",
      "Operating Temp": "-55°C to +150°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 150,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#78350f",
      "markingText": "100J 500V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Mica & Glass Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100pF 500V Silver Mica Precision Capacitor",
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
    ]
  },
  {
    "templateId": "cap_glass_axial_cy06_100p",
    "familyType": "Mica & Glass Capacitors",
    "subType": "Glass Dielectric (Radiation-Hard Hermetic)",
    "subSubType": "AVX CY06 100pF 300V Glass Axial",
    "series": "AVX CY Series Glass",
    "name": "100pF 300V Radiation-Hard Glass Capacitor",
    "componentName": "100pF Glass Capacitor",
    "manufacturer": "AVX Corporation",
    "partNumber": "CY06C101J",
    "manufacturerPartNumber": "CY06C101J",
    "datasheetUrl": "https://datasheets.kyocera-avx.com/Glass.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L8.0mm_D3.5mm_P12.0mm",
    "defaultValue": "100pF",
    "defaultParams": {
      "capacitance": 1e-10,
      "voltageMaxV": 300,
      "tolerance": 0.05,
      "dielectric": "Pure Glass",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 pF",
      "Tolerance": "±5%",
      "Rated Voltage": "300 VDC",
      "Dielectric": "Continuous monolithic fused glass (Immune to neutron radiation & space environments)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#0ea5e9"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Mica & Glass Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100pF 300V Radiation-Hard Glass Capacitor",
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
    ]
  },
  {
    "templateId": "cap_paper_safety_pme271m_100n",
    "familyType": "Paper Dielectric Capacitors",
    "subType": "Metallized Paper Safety (Class X2 AC Line)",
    "subSubType": "KEMET PME271M 100nF 275VAC X2 P15mm Box",
    "series": "KEMET PME271M",
    "name": "100nF 275VAC Metallized Paper Safety Capacitor (X2)",
    "componentName": "100nF Paper Safety Capacitor",
    "manufacturer": "KEMET / Evox Rifa",
    "partNumber": "PME271M610MR30",
    "manufacturerPartNumber": "PME271M610MR30",
    "datasheetUrl": "https://content.kemet.com/datasheets/KEM_F3015_PME271M_X2_275.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W5.5mm_P15.00mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageAcV": 275,
      "voltageMaxV": 630,
      "tolerance": 0.2,
      "dielectric": "Epoxy Impregnated Metallized Paper",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±20%",
      "Rated Voltage AC": "275 VAC 50/60Hz Class X2",
      "Dielectric": "Multilayer Metallized Paper (High stability & ionization resistance under mains spikes)",
      "Safety": "ENEC, UL, CSA Approved",
      "Lead Pitch": "15.0 mm",
      "Polarized": "No",
      "Operating Temp": "-40°C to +110°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 110,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#e0a96d",
      "markingText": "RIFA PME271M 0.1uF"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Paper Dielectric Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 275VAC Metallized Paper Safety Capacitor (X2)",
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
    ]
  },
  {
    "templateId": "cap_paper_oil_pio_47n",
    "familyType": "Paper Dielectric Capacitors",
    "subType": "Paper-in-Oil (PIO) Axial Historic/Audio",
    "subSubType": "Russian K40Y-9 47nF 400VDC PIO Silver Metal Can",
    "series": "K40Y-9 PIO",
    "name": "47nF 400V Paper-in-Oil (PIO) Hermetic Capacitor",
    "componentName": "47nF PIO Capacitor",
    "manufacturer": "Ex-USSR Military / Sprague Vitamin Q",
    "partNumber": "K40Y-9-47N-400V",
    "manufacturerPartNumber": "K40Y-9-47N-400V",
    "datasheetUrl": "https://www.tubes-store.com/k40y-9.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Axial_L25.0mm_D10.0mm_P30.0mm",
    "defaultValue": "47nF",
    "defaultParams": {
      "capacitance": 4.7e-8,
      "voltageMaxV": 400,
      "tolerance": 0.1,
      "dielectric": "Paper in Mineral Oil",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "47 nF",
      "Tolerance": "±10%",
      "Rated Voltage": "400 VDC",
      "Dielectric": "Aluminum foil with oil-impregnated kraft paper in hermetic steel case",
      "Polarized": "No",
      "Operating Temp": "-60°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#94a3b8"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Paper Dielectric Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "47nF 400V Paper-in-Oil (PIO) Hermetic Capacitor",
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
    ]
  },
  {
    "templateId": "cap_silicon_deep_trench_100n",
    "familyType": "Silicon & Thin-Film Capacitors",
    "subType": "Silicon Deep-Trench / MIM Capacitor",
    "subSubType": "Murata 100nF 16V 0402 100GHz Ultra-Broadband",
    "series": "Murata High-Stability Silicon (HSSC)",
    "name": "100nF 16V Silicon Deep-Trench Chip Capacitor",
    "componentName": "100nF Silicon MIM Capacitor",
    "manufacturer": "Murata (IPDiA)",
    "partNumber": "935121424610-T3A",
    "manufacturerPartNumber": "935121424610-T3A",
    "datasheetUrl": "https://www.murata.com/products/silicon-capacitors.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_0402",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 16,
      "tolerance": 0.15,
      "dielectric": "Silicon Dioxide / Nitride MIM",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF",
      "Tolerance": "±15%",
      "Rated Voltage": "16 VDC",
      "Bandwidth": "Ultra-Broadband Flat to 60+ GHz",
      "ESR": "0.005 Ω (5 mΩ)",
      "Package": "0402 (1.0 x 0.5 x 0.25 mm ultra-thin profile)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +150°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#1e293b",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Silicon & Thin-Film Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 16V Silicon Deep-Trench Chip Capacitor",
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
    ]
  },
  {
    "templateId": "cap_supercap_edlc_radial_10f_2v7",
    "familyType": "Supercapacitors & EDLC",
    "subType": "Electric Double-Layer Capacitor (EDLC Radial)",
    "subSubType": "Eaton / Maxwell 10F 2.7V Radial 10x20mm P5.0mm",
    "series": "Eaton HV Series Supercap",
    "name": "10F 2.7V Radial Electric Double-Layer Supercapacitor",
    "componentName": "10F 2.7V EDLC Supercapacitor",
    "manufacturer": "Eaton / Maxwell Technologies",
    "partNumber": "HV1020-2R7106-R",
    "manufacturerPartNumber": "HV1020-2R7106-R",
    "datasheetUrl": "https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheets/eaton-hv-supercapacitors-data-sheet.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D10.0mm_P5.00mm",
    "defaultValue": "10F",
    "defaultParams": {
      "capacitance": 10,
      "voltageMaxV": 2.7,
      "tolerance": 0.2,
      "esr": 0.035,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "10 F (10,000,000 µF)",
      "Tolerance": "-10% to +20%",
      "Rated Voltage": "2.7 VDC (Surge 2.85V)",
      "Polarized": "Yes (+/-)",
      "ESR": "0.035 Ω (35 mΩ) @ 1kHz",
      "Max Stored Energy": "10.1 mWh",
      "Dimensions (D x L)": "10 mm x 20 mm",
      "Operating Temp": "-40°C to +65°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 65,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#047857",
      "markingText": "10F 2.7V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Supercapacitors & EDLC",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "10F 2.7V Radial Electric Double-Layer Supercapacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_supercap_edlc_snapin_350f_2v7",
    "familyType": "Supercapacitors & EDLC",
    "subType": "High-Capacity EDLC Can (Snap-In / Weld)",
    "subSubType": "Maxwell DuraBlue 350F 2.7V Snap-In 35x60mm",
    "series": "Maxwell BCAP Series",
    "name": "350F 2.7V High-Power Supercapacitor Cell",
    "componentName": "350F 2.7V Supercapacitor",
    "manufacturer": "Maxwell Technologies",
    "partNumber": "BCAP0350-E270-T11",
    "manufacturerPartNumber": "BCAP0350-E270-T11",
    "datasheetUrl": "https://maxwell.com/wp-content/uploads/2021/08/DS_BCAP0350_E270_T11_3001886.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_SnapIn_D35mm_P10.0mm",
    "defaultValue": "350F",
    "defaultParams": {
      "capacitance": 350,
      "voltageMaxV": 2.7,
      "tolerance": 0.2,
      "esr": 0.0032,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "350 F",
      "Tolerance": "±20%",
      "Rated Voltage": "2.7 VDC",
      "Polarized": "Yes",
      "ESR": "0.0032 Ω (3.2 mΩ) DC",
      "Max Peak Current (1s)": "220 A",
      "Dimensions (D x L)": "35 mm x 60 mm",
      "Operating Temp": "-40°C to +65°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 65,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#065f46",
      "markingText": "350F 2.7V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Supercapacitors & EDLC",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "350F 2.7V High-Power Supercapacitor Cell",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_supercap_coin_0f22_5v5",
    "familyType": "Supercapacitors & EDLC",
    "subType": "Coin Cell Memory Backup Supercapacitor",
    "subSubType": "Panasonic Gold Cap 0.22F 5.5V Horizontal Coin",
    "series": "Panasonic Gold Cap (SG Series)",
    "name": "0.22F 5.5V Coin Cell Memory Backup Supercapacitor",
    "componentName": "0.22F 5.5V Coin Supercap",
    "manufacturer": "Panasonic Industry",
    "partNumber": "EECS0HD224V",
    "manufacturerPartNumber": "EECS0HD224V",
    "datasheetUrl": "https://industrial.panasonic.com/cdbs/spec-sheet/goldcap_sg.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Coin_D11.5mm_P5.08mm",
    "defaultValue": "0.22F",
    "defaultParams": {
      "capacitance": 0.22,
      "voltageMaxV": 5.5,
      "tolerance": 0.2,
      "esr": 75,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "0.22 F (220,000 µF)",
      "Tolerance": "-20% to +80%",
      "Rated Voltage": "5.5 VDC",
      "Polarized": "Yes (+/- PCB Pins)",
      "ESR": "75 Ω @ 1kHz",
      "Application": "RTC & SRAM Non-volatile Power Backup (Days to Months)",
      "Dimensions": "Diameter 11.5 mm, Height 5.5 mm",
      "Operating Temp": "-25°C to +70°C"
    },
    "operatingTempMinC": -25,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#047857",
      "markingText": "0.22F 5.5V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Supercapacitors & EDLC",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "0.22F 5.5V Coin Cell Memory Backup Supercapacitor",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_supercap_lic_hybrid_200f_3v8",
    "familyType": "Supercapacitors & EDLC",
    "subType": "Lithium-Ion Capacitor (LIC Hybrid High-Energy)",
    "subSubType": "Taiyo Yuden LIC 200F 3.8V High Energy Can",
    "series": "Taiyo Yuden Cylindrical LIC",
    "name": "200F 3.8V Lithium-Ion Hybrid Supercapacitor (LIC)",
    "componentName": "200F 3.8V LIC Supercap",
    "manufacturer": "Taiyo Yuden",
    "partNumber": "LIC1235R3R8207",
    "manufacturerPartNumber": "LIC1235R3R8207",
    "datasheetUrl": "https://www.yuden.co.jp/productdata/catalog/en/lic_e.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Radial_D12.5mm_P5.00mm",
    "defaultValue": "200F",
    "defaultParams": {
      "capacitance": 200,
      "voltageMaxV": 3.8,
      "tolerance": 0.2,
      "esr": 0.05,
      "polarized": true
    },
    "datasheetRatings": {
      "Capacitance": "200 F",
      "Tolerance": "±20%",
      "Rated Voltage Range": "2.2 VDC to 3.8 VDC",
      "Polarized": "Yes",
      "Technology": "Lithium Doped Carbon (3x energy density of standard EDLC)",
      "CycleLife": "> 500,000 cycles",
      "Operating Temp": "-30°C to +70°C"
    },
    "operatingTempMinC": -30,
    "operatingTempMaxC": 70,
    "cad3dDescriptor": {
      "bodyShape": "radial_disc",
      "bodyColor": "#0f766e",
      "markingText": "LIC 200F 3.8V"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Supercapacitors & EDLC",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "200F 3.8V Lithium-Ion Hybrid Supercapacitor (LIC)",
    "pins": [
      {
        "id": "1",
        "name": "+",
        "x": -20,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "-",
        "x": 20,
        "y": 0,
        "pinType": "passive"
      }
    ]
  },
  {
    "templateId": "cap_trimmer_smd_tzc3_10p",
    "familyType": "Variable & Trimmer Capacitors",
    "subType": "Ceramic Trimmer Capacitor (SMD)",
    "subSubType": "Murata TZC3 3.0pF - 10.0pF 100V SMD Trimmer",
    "series": "Murata TZC3 Series",
    "name": "3-10pF 100V SMD Ceramic Trimmer Capacitor",
    "componentName": "3-10pF SMD Trimmer",
    "manufacturer": "Murata Electronics",
    "partNumber": "TZC3Z100A110R00",
    "manufacturerPartNumber": "TZC3Z100A110R00",
    "datasheetUrl": "https://search.murata.co.jp/Ceramy/image/img/A01X/G101/ENG/TZC3Z100A110-01.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Trimmer_Murata_TZC3",
    "defaultValue": "10pF",
    "defaultParams": {
      "capacitance": 1e-11,
      "voltageMaxV": 100,
      "tolerance": 0.2,
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance Range": "3.0 pF min to 10.0 pF max (Adjustable)",
      "Rated Voltage": "100 VDC",
      "Q": "> 500 @ 1MHz",
      "Dielectric": "Monolithic Ceramic Rotor/Stator",
      "Package": "3.2 x 4.5 x 3.0 mm SMD",
      "Polarized": "No",
      "Operating Temp": "-25°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "trimpot",
      "bodyColor": "#38bdf8",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Variable & Trimmer Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "3-10pF 100V SMD Ceramic Trimmer Capacitor",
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
    ]
  },
  {
    "templateId": "cap_trimmer_tht_ceramic_30p",
    "familyType": "Variable & Trimmer Capacitors",
    "subType": "Ceramic Trimmer Capacitor (Radial THT)",
    "subSubType": "Sprague-Goodman 5.5pF - 30.0pF 100V 6mm Round",
    "series": "Sprague-Goodman GKG",
    "name": "5.5-30pF 100V Radial Ceramic Trimmer Capacitor",
    "componentName": "5.5-30pF Trimmer Cap",
    "manufacturer": "Sprague-Goodman",
    "partNumber": "GKG30015",
    "manufacturerPartNumber": "GKG30015",
    "datasheetUrl": "https://www.spraguegoodman.com/pdf/gkg.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Trimmer_Round_D6.0mm_P5.08mm",
    "defaultValue": "30pF",
    "defaultParams": {
      "capacitance": 3e-11,
      "voltageMaxV": 100,
      "tolerance": 0.2,
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance Range": "5.5 pF min to 30.0 pF max",
      "Rated Voltage": "100 VDC",
      "Adjustment": "Top screwdriver slot brass rotor",
      "Lead Pitch": "5.08 mm",
      "Polarized": "No",
      "Operating Temp": "-25°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "trimpot",
      "bodyColor": "#22c55e"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Variable & Trimmer Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "5.5-30pF 100V Radial Ceramic Trimmer Capacitor",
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
    ]
  },
  {
    "templateId": "cap_variable_air_tuning_dual_250p",
    "familyType": "Variable & Trimmer Capacitors",
    "subType": "Air-Dielectric Dual-Gang Variable Tuning",
    "subSubType": "Dual-Gang Air Variable 2x 12-250pF AM Radio Tuning",
    "series": "Classic Dual-Gang Air Variable",
    "name": "Dual-Gang 12-250pF Air-Dielectric Tuning Capacitor",
    "componentName": "Dual-Gang Air Tuning Cap",
    "manufacturer": "Hammarlund / Mitsumi Historic",
    "partNumber": "AIR-DUAL-250P",
    "manufacturerPartNumber": "AIR-DUAL-250P",
    "datasheetUrl": "https://www.rfparts.com/capacitors/variable-air.html",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "C_Air_Variable_Dual_Gang_40x35mm",
    "defaultValue": "250pF",
    "defaultParams": {
      "capacitance": 2.5e-10,
      "voltageMaxV": 300,
      "tolerance": 0.1,
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance Range": "Section A: 12-250 pF, Section B: 12-250 pF",
      "Rated Voltage": "300 VDC",
      "Dielectric": "Pure Air (tan δ ≈ 0, zero dielectric absorption)",
      "Rotor": "1/4\" Brass Shaft for Tuning Dial",
      "Polarized": "No",
      "Operating Temp": "-40°C to +85°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "rotary_pot",
      "bodyColor": "#cbd5e1"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Variable & Trimmer Capacitors",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "Dual-Gang 12-250pF Air-Dielectric Tuning Capacitor",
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
    ]
  },
  {
    "templateId": "cap_safety_x2_film_100n_310vac",
    "familyType": "Safety Capacitors (Class X/Y)",
    "subType": "Class X2 Across-The-Line Safety Film",
    "subSubType": "Vishay MKP338 100nF 310VAC X2 Box P15mm",
    "series": "Vishay MKP338 4 X2",
    "name": "100nF 310VAC Class X2 Across-The-Line Safety Capacitor",
    "componentName": "100nF X2 Safety Film",
    "manufacturer": "Vishay BCcomponents",
    "partNumber": "BFC233840104",
    "manufacturerPartNumber": "BFC233840104",
    "datasheetUrl": "https://www.vishay.com/docs/28118/mkp3384x.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W5.0mm_P15.00mm",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageAcV": 310,
      "voltageMaxV": 630,
      "tolerance": 0.1,
      "dielectric": "Metallized PP Film",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "100 nF (0.1 µF)",
      "Tolerance": "±10%",
      "Rated Voltage AC": "310 VAC 50/60 Hz",
      "Classification": "Class X2 (Safety across AC mains Line-to-Neutral)",
      "SafetyApproval": "UL 60384-14, ENEC, CQC Certified",
      "Lead Pitch": "15.0 mm",
      "Polarized": "No",
      "Operating Temp": "-55°C to +110°C"
    },
    "operatingTempMinC": -55,
    "operatingTempMaxC": 110,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#ea580c",
      "markingText": "X2 0.1uF 310VAC"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Safety Capacitors (Class X/Y)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "100nF 310VAC Class X2 Across-The-Line Safety Capacitor",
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
    ]
  },
  {
    "templateId": "cap_safety_x2_film_220n_305vac",
    "familyType": "Safety Capacitors (Class X/Y)",
    "subType": "Class X2 Across-The-Line Safety Film",
    "subSubType": "EPCOS B32922 220nF 305VAC X2 Box P15mm",
    "series": "EPCOS B32922 X2",
    "name": "220nF 305VAC Class X2 Safety Film Capacitor",
    "componentName": "220nF X2 Safety Film",
    "manufacturer": "TDK / EPCOS",
    "partNumber": "B32922C3224K000",
    "manufacturerPartNumber": "B32922C3224K000",
    "datasheetUrl": "https://product.tdk.com/info/en/catalog/datasheets/film_x2_b32922.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "C_Box_L18.0mm_W6.0mm_P15.00mm",
    "defaultValue": "220nF",
    "defaultParams": {
      "capacitance": 2.2e-7,
      "voltageAcV": 305,
      "voltageMaxV": 630,
      "tolerance": 0.1,
      "dielectric": "Metallized PP Film",
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "220 nF (0.22 µF)",
      "Tolerance": "±10%",
      "Rated Voltage AC": "305 VAC",
      "Classification": "Class X2",
      "Lead Pitch": "15.0 mm",
      "Polarized": "No",
      "Operating Temp": "-40°C to +110°C"
    },
    "operatingTempMinC": -40,
    "operatingTempMaxC": 110,
    "cad3dDescriptor": {
      "bodyShape": "cement_block",
      "bodyColor": "#ea580c",
      "markingText": "X2 0.22uF 305VAC"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Safety Capacitors (Class X/Y)",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "220nF 305VAC Class X2 Safety Film Capacitor",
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
    ]
  },
  {
    "templateId": "cap_feedthrough_emi_solder_1n",
    "familyType": "Capacitor Arrays & Filter Networks",
    "subType": "Feedthrough Capacitor (EMI Filter)",
    "subSubType": "Murata 1nF 100V Solder-In / Threaded EMI Filter",
    "series": "Murata Solder-In Filter",
    "name": "1nF 100V Panel-Mount Feedthrough EMI Filter Capacitor",
    "componentName": "1nF Feedthrough Filter",
    "manufacturer": "Murata Manufacturing",
    "partNumber": "NFM41PC204F1H3L",
    "manufacturerPartNumber": "NFM41PC204F1H3L",
    "datasheetUrl": "https://www.murata.com/en-global/products/emc/emifil/three-terminal-capacitor",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "C_Feedthrough_Threaded_M4",
    "defaultValue": "1nF",
    "defaultParams": {
      "capacitance": 1e-9,
      "voltageMaxV": 100,
      "tolerance": 0.2,
      "polarized": false,
      "esr": 0.05
    },
    "datasheetRatings": {
      "Capacitance": "1 nF (1000 pF)",
      "Tolerance": "±20%",
      "Rated Voltage": "100 VDC",
      "Rated Current (Through Lead)": "10 A",
      "Attenuation": "> 45 dB @ 100MHz to 10GHz",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "axial",
      "bodyColor": "#cbd5e1"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Capacitor Arrays & Filter Networks",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "1nF 100V Panel-Mount Feedthrough EMI Filter Capacitor",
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
    ]
  },
  {
    "templateId": "cap_array_smd_4x100n_25v",
    "familyType": "Capacitor Arrays & Filter Networks",
    "subType": "4-Channel Isolated MLCC Chip Array",
    "subSubType": "AVX W2A4 4x100nF 25V X7R 0612 SMD Array",
    "series": "KYOCERA AVX W2A4 Series",
    "name": "4x100nF 25V 0612 SMD Isolated MLCC Capacitor Array",
    "componentName": "4x100nF MLCC Array",
    "manufacturer": "KYOCERA AVX",
    "partNumber": "W2A43C104KAT2A",
    "manufacturerPartNumber": "W2A43C104KAT2A",
    "datasheetUrl": "https://datasheets.kyocera-avx.com/Cap-Arrays.pdf",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "C_Array_4x0603_0612",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 25,
      "tolerance": 0.1,
      "dielectric": "X7R",
      "channels": 4,
      "polarized": false,
      "esr": 0.05
    },
    "pins": [
      {
        "id": "1",
        "name": "1A",
        "x": -30,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "2A",
        "x": -10,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3A",
        "x": 10,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "4A",
        "x": 30,
        "y": -10,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "4B",
        "x": 30,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "3B",
        "x": 10,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "2B",
        "x": -10,
        "y": 10,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "1B",
        "x": -30,
        "y": 10,
        "pinType": "passive"
      }
    ],
    "datasheetRatings": {
      "Capacitance": "4 x 100 nF (Isolated 4 Channels)",
      "Tolerance": "±10%",
      "Rated Voltage": "25 VDC",
      "Dielectric": "Class 2 X7R",
      "Package": "0612 (1632 Metric, 8 Terminals, 0.8mm Pitch)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "smd_chip",
      "bodyColor": "#854d0e",
      "smdBreakoutAdapter": true
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Capacitor Arrays & Filter Networks",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "4x100nF 25V 0612 SMD Isolated MLCC Capacitor Array"
  },
  {
    "templateId": "cap_network_sip8_bussed_100n",
    "familyType": "Capacitor Arrays & Filter Networks",
    "subType": "Bussed Capacitor Network (SIP-8)",
    "subSubType": "Bourns 4608X-AP1 7-Capacitor Common Pin-1 SIP-8",
    "series": "Bourns 4600X Series",
    "name": "7x100nF 50V Bussed SIP-8 Capacitor Network",
    "componentName": "7x100nF SIP-8 Network",
    "manufacturer": "Bourns Inc.",
    "partNumber": "4608X-AP1-104LF",
    "manufacturerPartNumber": "4608X-AP1-104LF",
    "datasheetUrl": "https://www.bourns.com/docs/product-datasheets/4600x.pdf",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "SIP-8",
    "defaultValue": "100nF",
    "defaultParams": {
      "capacitance": 1e-7,
      "voltageMaxV": 50,
      "tolerance": 0.2,
      "polarized": false,
      "esr": 0.05
    },
    "pins": [
      {
        "id": "1",
        "name": "COM",
        "x": -35,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "C1",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "C2",
        "x": -15,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "C3",
        "x": -5,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "C4",
        "x": 5,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "C5",
        "x": 15,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "C6",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C7",
        "x": 35,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "datasheetRatings": {
      "Capacitance": "7 x 100 nF (Common Pin 1 Bussed)",
      "Tolerance": "±20%",
      "Rated Voltage": "50 VDC",
      "Dielectric": "X7R Conformal SIP",
      "Package": "SIP-8 (2.54mm Pitch)",
      "Polarized": "No",
      "Operating Temp": "-55°C to +125°C"
    },
    "cad3dDescriptor": {
      "bodyShape": "sip_network",
      "bodyColor": "#eab308"
    },
    "category25Id": "capacitors",
    "type": "CAPACITOR",
    "designatorPrefix": "C",
    "category": "passive",
    "subCategory": "Capacitor Arrays & Filter Networks",
    "libraryTier": "real",
    "simulationStatus": "full_mna",
    "operatingTempMinC": -55,
    "operatingTempMaxC": 125,
    "width": 60,
    "height": 30,
    "symbolSvg": "capacitor",
    "description": "7x100nF 50V Bussed SIP-8 Capacitor Network"
  }
];
