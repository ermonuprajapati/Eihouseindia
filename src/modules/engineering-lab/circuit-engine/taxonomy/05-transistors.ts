import type { ComponentTaxonomyEntry } from './types';

export const TRANSISTOR_TAXONOMY_ENTRIES: ComponentTaxonomyEntry[] = [
  {
    "templateId": "trans_01_2n3904",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "General Purpose & Small-Signal",
    "subCategory": "General Purpose & Small-Signal",
    "subSubType": "40V 200mA 300MHz General Purpose NPN",
    "name": "2N3904 (General Purpose & Small-Signal)",
    "componentName": "2N3904 (General Purpose & Small-Signal)",
    "series": "2N39",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N3904",
    "manufacturerPartNumber": "2N3904",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N3904",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N3904",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.625,
      "beta": 200,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.625,
      "beta": 200,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "2N3904",
      "manufacturer": "Onsemi",
      "series": "2N39",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N3904: 40V 200mA 300MHz General Purpose NPN. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_01_2n2222a",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "High-Speed Switching NPN",
    "subCategory": "High-Speed Switching NPN",
    "subSubType": "40V 800mA 300MHz High-Speed NPN",
    "name": "2N2222A (High-Speed Switching NPN)",
    "componentName": "2N2222A (High-Speed Switching NPN)",
    "series": "2N22",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "2N2222A",
    "manufacturerPartNumber": "2N2222A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N2222A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N2222A",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.8,
      "powerDissipationW": 0.8,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.8,
      "powerDissipationW": 0.8,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "2N2222A",
      "manufacturer": "Microchip",
      "series": "2N22",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.8,
      "powerDissipationW": 0.8,
      "thermalResistanceCPerW": 187.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 300,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N2222A: 40V 800mA 300MHz High-Speed NPN. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_01_bc547b",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Audio & General Purpose",
    "subCategory": "Audio & General Purpose",
    "subSubType": "45V 100mA European Standard Audio NPN",
    "name": "BC547B (Audio & General Purpose)",
    "componentName": "BC547B (Audio & General Purpose)",
    "series": "BC54",
    "libraryTier": "real",
    "manufacturer": "Diotec",
    "partNumber": "BC547B",
    "manufacturerPartNumber": "BC547B",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC547B",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC547B",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC547B",
      "manufacturer": "Diotec",
      "series": "BC54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC547B: 45V 100mA European Standard Audio NPN. Manufacturer: Diotec."
  },
  {
    "templateId": "trans_01_bc548b",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "General Purpose NPN",
    "subCategory": "General Purpose NPN",
    "subSubType": "30V 100mA General Switching NPN",
    "name": "BC548B (General Purpose NPN)",
    "componentName": "BC548B (General Purpose NPN)",
    "series": "BC54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "BC548B",
    "manufacturerPartNumber": "BC548B",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC548B",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC548B",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC548B",
      "manufacturer": "Onsemi",
      "series": "BC54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC548B: 30V 100mA General Switching NPN. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_01_bc549c",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Ultra-Low Noise Audio NPN",
    "subCategory": "Ultra-Low Noise Audio NPN",
    "subSubType": "30V 100mA High-Gain Low-Noise Audio NPN",
    "name": "BC549C (Ultra-Low Noise Audio NPN)",
    "componentName": "BC549C (Ultra-Low Noise Audio NPN)",
    "series": "BC54",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "BC549C",
    "manufacturerPartNumber": "BC549C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC549C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC549C",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC549C",
      "manufacturer": "Fairchild",
      "series": "BC54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 500,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC549C: 30V 100mA High-Gain Low-Noise Audio NPN. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_01_bc337_25",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Medium Current Audio Driver",
    "subCategory": "Medium Current Audio Driver",
    "subSubType": "45V 800mA Medium Power Audio Driver NPN",
    "name": "BC337-25 (Medium Current Audio Driver)",
    "componentName": "BC337-25 (Medium Current Audio Driver)",
    "series": "BC33",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BC337-25",
    "manufacturerPartNumber": "BC337-25",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC337-25",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC337-25",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.8,
      "powerDissipationW": 0.625,
      "beta": 250,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.8,
      "powerDissipationW": 0.625,
      "beta": 250,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BC337-25",
      "manufacturer": "Nexperia",
      "series": "BC33",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.8,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 250,
      "transitionFreqMhz": 100,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC337-25: 45V 800mA Medium Power Audio Driver NPN. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_01_2n5551",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "High Voltage NPN",
    "subCategory": "High Voltage NPN",
    "subSubType": "160V 600mA High Voltage Switching NPN",
    "name": "2N5551 (High Voltage NPN)",
    "componentName": "2N5551 (High Voltage NPN)",
    "series": "2N55",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5551",
    "manufacturerPartNumber": "2N5551",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5551",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5551",
    "defaultParams": {
      "vMax": 160,
      "iMax": 0.6,
      "powerDissipationW": 0.625,
      "beta": 120,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 160,
      "iMax": 0.6,
      "powerDissipationW": 0.625,
      "beta": 120,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "2N5551",
      "manufacturer": "Onsemi",
      "series": "2N55",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 160,
      "maxCurrentA": 0.6,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 120,
      "transitionFreqMhz": 100,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N5551: 160V 600mA High Voltage Switching NPN. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_01_mmbt3904",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "SMD General Purpose NPN",
    "subCategory": "SMD General Purpose NPN",
    "subSubType": "40V 200mA SOT-23 General Purpose NPN",
    "name": "MMBT3904 (SMD General Purpose NPN)",
    "componentName": "MMBT3904 (SMD General Purpose NPN)",
    "series": "MMBT39",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "MMBT3904-7-F",
    "manufacturerPartNumber": "MMBT3904-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MMBT3904-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "MMBT3904",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.35,
      "beta": 200,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.35,
      "beta": 200,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "MMBT3904-7-F",
      "manufacturer": "Diodes Inc",
      "series": "MMBT39",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MMBT3904: 40V 200mA SOT-23 General Purpose NPN. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_01_mmbt2222a",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "SMD High-Speed Switching NPN",
    "subCategory": "SMD High-Speed Switching NPN",
    "subSubType": "40V 800mA SOT-23 Switching NPN",
    "name": "MMBT2222A (SMD High-Speed Switching NPN)",
    "componentName": "MMBT2222A (SMD High-Speed Switching NPN)",
    "series": "MMBT22",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "MMBT2222A-7-F",
    "manufacturerPartNumber": "MMBT2222A-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MMBT2222A-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "MMBT2222A",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.8,
      "powerDissipationW": 0.35,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.8,
      "powerDissipationW": 0.35,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "MMBT2222A-7-F",
      "manufacturer": "Diodes Inc",
      "series": "MMBT22",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.8,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 300,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MMBT2222A: 40V 800mA SOT-23 Switching NPN. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_01_bc847b",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "SMD Audio & Switching NPN",
    "subCategory": "SMD Audio & Switching NPN",
    "subSubType": "45V 100mA SOT-23 Audio NPN",
    "name": "BC847B (SMD Audio & Switching NPN)",
    "componentName": "BC847B (SMD Audio & Switching NPN)",
    "series": "BC84",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BC847B,215",
    "manufacturerPartNumber": "BC847B,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC847B,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BC847B",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.25,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.25,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC847B,215",
      "manufacturer": "Nexperia",
      "series": "BC84",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 100,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC847B: 45V 100mA SOT-23 Audio NPN. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_01_bd139",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Medium Power Audio NPN",
    "subCategory": "Medium Power Audio NPN",
    "subSubType": "80V 1.5A 12.5W Audio Power Driver NPN",
    "name": "BD139 (Medium Power Audio NPN)",
    "componentName": "BD139 (Medium Power Audio NPN)",
    "series": "BD13",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "BD139",
    "manufacturerPartNumber": "BD139",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BD139",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-126",
    "defaultValue": "BD139",
    "defaultParams": {
      "vMax": 80,
      "iMax": 1.5,
      "powerDissipationW": 12.5,
      "beta": 100,
      "vceSat": 0.5
    },
    "electricalParameters": {
      "vMax": 80,
      "iMax": 1.5,
      "powerDissipationW": 12.5,
      "beta": 100,
      "vceSat": 0.5
    },
    "datasheetRatings": {
      "partNumber": "BD139",
      "manufacturer": "STMicroelectronics",
      "series": "BD13",
      "package": "TO-126",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 80,
      "maxCurrentA": 1.5,
      "powerDissipationW": 12.5,
      "thermalResistanceCPerW": 12,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 190,
      "vceSatV": 0.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BD139: 80V 1.5A 12.5W Audio Power Driver NPN. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_01_tip31c",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Power NPN Transistor",
    "subCategory": "Power NPN Transistor",
    "subSubType": "100V 3A 40W Power Linear NPN",
    "name": "TIP31C (Power NPN Transistor)",
    "componentName": "TIP31C (Power NPN Transistor)",
    "series": "TIP31",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP31C",
    "manufacturerPartNumber": "TIP31C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP31C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP31C",
    "defaultParams": {
      "vMax": 100,
      "iMax": 3,
      "powerDissipationW": 40,
      "beta": 50,
      "vceSat": 1.2
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 3,
      "powerDissipationW": 40,
      "beta": 50,
      "vceSat": 1.2
    },
    "datasheetRatings": {
      "partNumber": "TIP31C",
      "manufacturer": "STMicroelectronics",
      "series": "TIP31",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 3,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 3,
      "vceSatV": 1.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "TIP31C: 100V 3A 40W Power Linear NPN. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_01_tip41c",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "High Current Power NPN",
    "subCategory": "High Current Power NPN",
    "subSubType": "100V 6A 65W High-Current Linear NPN",
    "name": "TIP41C (High Current Power NPN)",
    "componentName": "TIP41C (High Current Power NPN)",
    "series": "TIP41",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP41C",
    "manufacturerPartNumber": "TIP41C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP41C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP41C",
    "defaultParams": {
      "vMax": 100,
      "iMax": 6,
      "powerDissipationW": 65,
      "beta": 30,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 6,
      "powerDissipationW": 65,
      "beta": 30,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "TIP41C",
      "manufacturer": "STMicroelectronics",
      "series": "TIP41",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 6,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 30,
      "transitionFreqMhz": 3,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "TIP41C: 100V 6A 65W High-Current Linear NPN. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_01_2n3055",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Classic High Power NPN",
    "subCategory": "Classic High Power NPN",
    "subSubType": "60V 15A 115W Classic Metal Can Power NPN",
    "name": "2N3055 (Classic High Power NPN)",
    "componentName": "2N3055 (Classic High Power NPN)",
    "series": "2N30",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N3055G",
    "manufacturerPartNumber": "2N3055G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N3055G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-3 Metal Diamond",
    "defaultValue": "2N3055",
    "defaultParams": {
      "vMax": 60,
      "iMax": 15,
      "powerDissipationW": 115,
      "beta": 50,
      "vceSat": 1
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 15,
      "powerDissipationW": 115,
      "beta": 50,
      "vceSat": 1
    },
    "datasheetRatings": {
      "partNumber": "2N3055G",
      "manufacturer": "Onsemi",
      "series": "2N30",
      "package": "TO-3 Metal Diamond",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 15,
      "powerDissipationW": 115,
      "thermalResistanceCPerW": 1.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 2.5,
      "vceSatV": 1
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N3055: 60V 15A 115W Classic Metal Can Power NPN. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_01_2sc1815",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Low-Frequency Audio NPN",
    "subCategory": "Low-Frequency Audio NPN",
    "subSubType": "50V 150mA Low-Frequency Preamplifier NPN",
    "name": "2SC1815 (Low-Frequency Audio NPN)",
    "componentName": "2SC1815 (Low-Frequency Audio NPN)",
    "series": "2SC18",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "2SC1815-Y",
    "manufacturerPartNumber": "2SC1815-Y",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SC1815-Y",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2SC1815",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "2SC1815-Y",
      "manufacturer": "Toshiba",
      "series": "2SC18",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.4,
      "thermalResistanceCPerW": 375,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 80,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2SC1815: 50V 150mA Low-Frequency Preamplifier NPN. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_01_2sc5200",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "High-Power Audio Output NPN",
    "subCategory": "High-Power Audio Output NPN",
    "subSubType": "230V 15A 150W Hi-Fi Audio Output NPN",
    "name": "2SC5200 (High-Power Audio Output NPN)",
    "componentName": "2SC5200 (High-Power Audio Output NPN)",
    "series": "2SC52",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "2SC5200-O",
    "manufacturerPartNumber": "2SC5200-O",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SC5200-O",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-264",
    "defaultValue": "2SC5200",
    "defaultParams": {
      "vMax": 230,
      "iMax": 15,
      "powerDissipationW": 150,
      "beta": 100,
      "vceSat": 0.8
    },
    "electricalParameters": {
      "vMax": 230,
      "iMax": 15,
      "powerDissipationW": 150,
      "beta": 100,
      "vceSat": 0.8
    },
    "datasheetRatings": {
      "partNumber": "2SC5200-O",
      "manufacturer": "Toshiba",
      "series": "2SC52",
      "package": "TO-264",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 230,
      "maxCurrentA": 15,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 30,
      "vceSatV": 0.8
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2SC5200: 230V 15A 150W Hi-Fi Audio Output NPN. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_01_ksc945",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "NPN Bipolar Junction Transistors",
    "subType": "Low-Noise Switching NPN",
    "subCategory": "Low-Noise Switching NPN",
    "subSubType": "50V 150mA Low-Noise Switching NPN",
    "name": "KSC945 (Low-Noise Switching NPN)",
    "componentName": "KSC945 (Low-Noise Switching NPN)",
    "series": "KSC9",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "KSC945CGBU",
    "manufacturerPartNumber": "KSC945CGBU",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=KSC945CGBU",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "KSC945",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "KSC945CGBU",
      "manufacturer": "Fairchild",
      "series": "KSC9",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.4,
      "thermalResistanceCPerW": 375,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "KSC945: 50V 150mA Low-Noise Switching NPN. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_02_2n3906",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "General Purpose & Small-Signal PNP",
    "subCategory": "General Purpose & Small-Signal PNP",
    "subSubType": "40V 200mA 250MHz General Purpose PNP",
    "name": "2N3906 (General Purpose & Small-Signal PNP)",
    "componentName": "2N3906 (General Purpose & Small-Signal PNP)",
    "series": "2N39",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N3906",
    "manufacturerPartNumber": "2N3906",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N3906",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N3906",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.625,
      "beta": 200,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.625,
      "beta": 200,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "2N3906",
      "manufacturer": "Onsemi",
      "series": "2N39",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 250,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "2N3906: 40V 200mA 250MHz General Purpose PNP. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_02_2n2907a",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "High-Speed Switching PNP",
    "subCategory": "High-Speed Switching PNP",
    "subSubType": "60V 600mA 200MHz Switching PNP",
    "name": "2N2907A (High-Speed Switching PNP)",
    "componentName": "2N2907A (High-Speed Switching PNP)",
    "series": "2N29",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "2N2907A",
    "manufacturerPartNumber": "2N2907A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N2907A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N2907A",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.6,
      "powerDissipationW": 0.8,
      "beta": 100,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.6,
      "powerDissipationW": 0.8,
      "beta": 100,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "2N2907A",
      "manufacturer": "Microchip",
      "series": "2N29",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.6,
      "powerDissipationW": 0.8,
      "thermalResistanceCPerW": 187.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 200,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "2N2907A: 60V 600mA 200MHz Switching PNP. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_02_bc557b",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Audio & General Purpose PNP",
    "subCategory": "Audio & General Purpose PNP",
    "subSubType": "45V 100mA European Standard Audio PNP",
    "name": "BC557B (Audio & General Purpose PNP)",
    "componentName": "BC557B (Audio & General Purpose PNP)",
    "series": "BC55",
    "libraryTier": "real",
    "manufacturer": "Diotec",
    "partNumber": "BC557B",
    "manufacturerPartNumber": "BC557B",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC557B",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC557B",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC557B",
      "manufacturer": "Diotec",
      "series": "BC55",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 320,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BC557B: 45V 100mA European Standard Audio PNP. Manufacturer: Diotec."
  },
  {
    "templateId": "trans_02_bc558b",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "General Purpose PNP",
    "subCategory": "General Purpose PNP",
    "subSubType": "30V 100mA General Switching PNP",
    "name": "BC558B (General Purpose PNP)",
    "componentName": "BC558B (General Purpose PNP)",
    "series": "BC55",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "BC558B",
    "manufacturerPartNumber": "BC558B",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC558B",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC558B",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC558B",
      "manufacturer": "Onsemi",
      "series": "BC55",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BC558B: 30V 100mA General Switching PNP. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_02_bc559c",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Ultra-Low Noise Audio PNP",
    "subCategory": "Ultra-Low Noise Audio PNP",
    "subSubType": "30V 100mA High-Gain Low-Noise Audio PNP",
    "name": "BC559C (Ultra-Low Noise Audio PNP)",
    "componentName": "BC559C (Ultra-Low Noise Audio PNP)",
    "series": "BC55",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "BC559C",
    "manufacturerPartNumber": "BC559C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC559C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC559C",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC559C",
      "manufacturer": "Fairchild",
      "series": "BC55",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 500,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BC559C: 30V 100mA High-Gain Low-Noise Audio PNP. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_02_bc327_25",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Medium Current Audio Driver PNP",
    "subCategory": "Medium Current Audio Driver PNP",
    "subSubType": "45V 800mA Medium Power Audio Driver PNP",
    "name": "BC327-25 (Medium Current Audio Driver PNP)",
    "componentName": "BC327-25 (Medium Current Audio Driver PNP)",
    "series": "BC32",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BC327-25",
    "manufacturerPartNumber": "BC327-25",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC327-25",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC327-25",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.8,
      "powerDissipationW": 0.625,
      "beta": 250,
      "vceSat": 0.35
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.8,
      "powerDissipationW": 0.625,
      "beta": 250,
      "vceSat": 0.35
    },
    "datasheetRatings": {
      "partNumber": "BC327-25",
      "manufacturer": "Nexperia",
      "series": "BC32",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.8,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 250,
      "transitionFreqMhz": 100,
      "vceSatV": 0.35
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BC327-25: 45V 800mA Medium Power Audio Driver PNP. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_02_2n5401",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "High Voltage PNP",
    "subCategory": "High Voltage PNP",
    "subSubType": "150V 600mA High Voltage Switching PNP",
    "name": "2N5401 (High Voltage PNP)",
    "componentName": "2N5401 (High Voltage PNP)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5401",
    "manufacturerPartNumber": "2N5401",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5401",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5401",
    "defaultParams": {
      "vMax": 150,
      "iMax": 0.6,
      "powerDissipationW": 0.625,
      "beta": 100,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 150,
      "iMax": 0.6,
      "powerDissipationW": 0.625,
      "beta": 100,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "2N5401",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 150,
      "maxCurrentA": 0.6,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 100,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "2N5401: 150V 600mA High Voltage Switching PNP. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_02_mmbt3906",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "SMD General Purpose PNP",
    "subCategory": "SMD General Purpose PNP",
    "subSubType": "40V 200mA SOT-23 General Purpose PNP",
    "name": "MMBT3906 (SMD General Purpose PNP)",
    "componentName": "MMBT3906 (SMD General Purpose PNP)",
    "series": "MMBT39",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "MMBT3906-7-F",
    "manufacturerPartNumber": "MMBT3906-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MMBT3906-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "MMBT3906",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.35,
      "beta": 200,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.35,
      "beta": 200,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "MMBT3906-7-F",
      "manufacturer": "Diodes Inc",
      "series": "MMBT39",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 250,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "MMBT3906: 40V 200mA SOT-23 General Purpose PNP. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_02_mmbt2907a",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "SMD High-Speed Switching PNP",
    "subCategory": "SMD High-Speed Switching PNP",
    "subSubType": "60V 600mA SOT-23 Switching PNP",
    "name": "MMBT2907A (SMD High-Speed Switching PNP)",
    "componentName": "MMBT2907A (SMD High-Speed Switching PNP)",
    "series": "MMBT29",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "MMBT2907A-7-F",
    "manufacturerPartNumber": "MMBT2907A-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MMBT2907A-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "MMBT2907A",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.6,
      "powerDissipationW": 0.35,
      "beta": 100,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.6,
      "powerDissipationW": 0.35,
      "beta": 100,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "MMBT2907A-7-F",
      "manufacturer": "Diodes Inc",
      "series": "MMBT29",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.6,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 200,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "MMBT2907A: 60V 600mA SOT-23 Switching PNP. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_02_bc857b",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "SMD Audio & Switching PNP",
    "subCategory": "SMD Audio & Switching PNP",
    "subSubType": "45V 100mA SOT-23 Audio PNP",
    "name": "BC857B (SMD Audio & Switching PNP)",
    "componentName": "BC857B (SMD Audio & Switching PNP)",
    "series": "BC85",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BC857B,215",
    "manufacturerPartNumber": "BC857B,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC857B,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BC857B",
    "defaultParams": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.25,
      "beta": 290,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 45,
      "iMax": 0.1,
      "powerDissipationW": 0.25,
      "beta": 290,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BC857B,215",
      "manufacturer": "Nexperia",
      "series": "BC85",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 45,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 290,
      "transitionFreqMhz": 100,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BC857B: 45V 100mA SOT-23 Audio PNP. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_02_bd140",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Medium Power Audio PNP",
    "subCategory": "Medium Power Audio PNP",
    "subSubType": "80V 1.5A 12.5W Audio Power Driver PNP",
    "name": "BD140 (Medium Power Audio PNP)",
    "componentName": "BD140 (Medium Power Audio PNP)",
    "series": "BD14",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "BD140",
    "manufacturerPartNumber": "BD140",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BD140",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-126",
    "defaultValue": "BD140",
    "defaultParams": {
      "vMax": 80,
      "iMax": 1.5,
      "powerDissipationW": 12.5,
      "beta": 100,
      "vceSat": 0.5
    },
    "electricalParameters": {
      "vMax": 80,
      "iMax": 1.5,
      "powerDissipationW": 12.5,
      "beta": 100,
      "vceSat": 0.5
    },
    "datasheetRatings": {
      "partNumber": "BD140",
      "manufacturer": "STMicroelectronics",
      "series": "BD14",
      "package": "TO-126",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 80,
      "maxCurrentA": 1.5,
      "powerDissipationW": 12.5,
      "thermalResistanceCPerW": 12,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 190,
      "vceSatV": 0.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BD140: 80V 1.5A 12.5W Audio Power Driver PNP. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_02_tip32c",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Power PNP Transistor",
    "subCategory": "Power PNP Transistor",
    "subSubType": "100V 3A 40W Power Linear PNP",
    "name": "TIP32C (Power PNP Transistor)",
    "componentName": "TIP32C (Power PNP Transistor)",
    "series": "TIP32",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP32C",
    "manufacturerPartNumber": "TIP32C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP32C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP32C",
    "defaultParams": {
      "vMax": 100,
      "iMax": 3,
      "powerDissipationW": 40,
      "beta": 50,
      "vceSat": 1.2
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 3,
      "powerDissipationW": 40,
      "beta": 50,
      "vceSat": 1.2
    },
    "datasheetRatings": {
      "partNumber": "TIP32C",
      "manufacturer": "STMicroelectronics",
      "series": "TIP32",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 3,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 3,
      "vceSatV": 1.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "TIP32C: 100V 3A 40W Power Linear PNP. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_02_tip42c",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "High Current Power PNP",
    "subCategory": "High Current Power PNP",
    "subSubType": "100V 6A 65W High-Current Linear PNP",
    "name": "TIP42C (High Current Power PNP)",
    "componentName": "TIP42C (High Current Power PNP)",
    "series": "TIP42",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP42C",
    "manufacturerPartNumber": "TIP42C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP42C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP42C",
    "defaultParams": {
      "vMax": 100,
      "iMax": 6,
      "powerDissipationW": 65,
      "beta": 30,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 6,
      "powerDissipationW": 65,
      "beta": 30,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "TIP42C",
      "manufacturer": "STMicroelectronics",
      "series": "TIP42",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 6,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 30,
      "transitionFreqMhz": 3,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "TIP42C: 100V 6A 65W High-Current Linear PNP. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_02_mj2955",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Classic High Power PNP",
    "subCategory": "Classic High Power PNP",
    "subSubType": "60V 15A 115W Classic Metal Can Power PNP",
    "name": "MJ2955 (Classic High Power PNP)",
    "componentName": "MJ2955 (Classic High Power PNP)",
    "series": "MJ29",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "MJ2955G",
    "manufacturerPartNumber": "MJ2955G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MJ2955G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-3 Metal Diamond",
    "defaultValue": "MJ2955",
    "defaultParams": {
      "vMax": 60,
      "iMax": 15,
      "powerDissipationW": 115,
      "beta": 50,
      "vceSat": 1
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 15,
      "powerDissipationW": 115,
      "beta": 50,
      "vceSat": 1
    },
    "datasheetRatings": {
      "partNumber": "MJ2955G",
      "manufacturer": "Onsemi",
      "series": "MJ29",
      "package": "TO-3 Metal Diamond",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 15,
      "powerDissipationW": 115,
      "thermalResistanceCPerW": 1.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 2.5,
      "vceSatV": 1
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "MJ2955: 60V 15A 115W Classic Metal Can Power PNP. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_02_2sa1015",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "Low-Frequency Audio PNP",
    "subCategory": "Low-Frequency Audio PNP",
    "subSubType": "50V 150mA Low-Frequency Preamplifier PNP",
    "name": "2SA1015 (Low-Frequency Audio PNP)",
    "componentName": "2SA1015 (Low-Frequency Audio PNP)",
    "series": "2SA10",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "2SA1015-Y",
    "manufacturerPartNumber": "2SA1015-Y",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SA1015-Y",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2SA1015",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.15,
      "powerDissipationW": 0.4,
      "beta": 200,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "2SA1015-Y",
      "manufacturer": "Toshiba",
      "series": "2SA10",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.4,
      "thermalResistanceCPerW": 375,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 80,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "2SA1015: 50V 150mA Low-Frequency Preamplifier PNP. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_02_2sa1943",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "PNP Bipolar Junction Transistors",
    "subType": "High-Power Audio Output PNP",
    "subCategory": "High-Power Audio Output PNP",
    "subSubType": "230V 15A 150W Hi-Fi Audio Output PNP",
    "name": "2SA1943 (High-Power Audio Output PNP)",
    "componentName": "2SA1943 (High-Power Audio Output PNP)",
    "series": "2SA19",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "2SA1943-O",
    "manufacturerPartNumber": "2SA1943-O",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SA1943-O",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-264",
    "defaultValue": "2SA1943",
    "defaultParams": {
      "vMax": 230,
      "iMax": 15,
      "powerDissipationW": 150,
      "beta": 100,
      "vceSat": 0.8
    },
    "electricalParameters": {
      "vMax": 230,
      "iMax": 15,
      "powerDissipationW": 150,
      "beta": 100,
      "vceSat": 0.8
    },
    "datasheetRatings": {
      "partNumber": "2SA1943-O",
      "manufacturer": "Toshiba",
      "series": "2SA19",
      "package": "TO-264",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 230,
      "maxCurrentA": 15,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 30,
      "vceSatV": 0.8
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "2SA1943: 230V 15A 150W Hi-Fi Audio Output PNP. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_03_tip120",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Power NPN Darlington 60V",
    "subCategory": "Power NPN Darlington 60V",
    "subSubType": "60V 5A 65W NPN Complementary Darlington",
    "name": "TIP120 (Power NPN Darlington 60V)",
    "componentName": "TIP120 (Power NPN Darlington 60V)",
    "series": "TIP12",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP120",
    "manufacturerPartNumber": "TIP120",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP120",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP120",
    "defaultParams": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "TIP120",
      "manufacturer": "STMicroelectronics",
      "series": "TIP12",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 5,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 4,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "TIP120: 60V 5A 65W NPN Complementary Darlington. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_03_tip121",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Power NPN Darlington 80V",
    "subCategory": "Power NPN Darlington 80V",
    "subSubType": "80V 5A 65W NPN Darlington Transistor",
    "name": "TIP121 (Power NPN Darlington 80V)",
    "componentName": "TIP121 (Power NPN Darlington 80V)",
    "series": "TIP12",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP121",
    "manufacturerPartNumber": "TIP121",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP121",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP121",
    "defaultParams": {
      "vMax": 80,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 80,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "TIP121",
      "manufacturer": "STMicroelectronics",
      "series": "TIP12",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 80,
      "maxCurrentA": 5,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 4,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "TIP121: 80V 5A 65W NPN Darlington Transistor. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_03_tip122",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Power NPN Darlington 100V",
    "subCategory": "Power NPN Darlington 100V",
    "subSubType": "100V 5A 65W High Voltage NPN Darlington",
    "name": "TIP122 (Power NPN Darlington 100V)",
    "componentName": "TIP122 (Power NPN Darlington 100V)",
    "series": "TIP12",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP122",
    "manufacturerPartNumber": "TIP122",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP122",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP122",
    "defaultParams": {
      "vMax": 100,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "TIP122",
      "manufacturer": "STMicroelectronics",
      "series": "TIP12",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 5,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 4,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "TIP122: 100V 5A 65W High Voltage NPN Darlington. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_03_tip125",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Power PNP Darlington 60V",
    "subCategory": "Power PNP Darlington 60V",
    "subSubType": "60V 5A 65W PNP Complementary Darlington",
    "name": "TIP125 (Power PNP Darlington 60V)",
    "componentName": "TIP125 (Power PNP Darlington 60V)",
    "series": "TIP12",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP125",
    "manufacturerPartNumber": "TIP125",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP125",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP125",
    "defaultParams": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "TIP125",
      "manufacturer": "STMicroelectronics",
      "series": "TIP12",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 5,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 4,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "TIP125: 60V 5A 65W PNP Complementary Darlington. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_03_tip127",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Power PNP Darlington 100V",
    "subCategory": "Power PNP Darlington 100V",
    "subSubType": "100V 5A 65W High Voltage PNP Darlington",
    "name": "TIP127 (Power PNP Darlington 100V)",
    "componentName": "TIP127 (Power PNP Darlington 100V)",
    "series": "TIP12",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "TIP127",
    "manufacturerPartNumber": "TIP127",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TIP127",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "TIP127",
    "defaultParams": {
      "vMax": 100,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 5,
      "powerDissipationW": 65,
      "beta": 1000,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "TIP127",
      "manufacturer": "STMicroelectronics",
      "series": "TIP12",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 5,
      "powerDissipationW": 65,
      "thermalResistanceCPerW": 2.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 4,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "TIP127: 100V 5A 65W High Voltage PNP Darlington. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_03_mpsa13",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Small-Signal NPN Darlington",
    "subCategory": "Small-Signal NPN Darlington",
    "subSubType": "30V 500mA High Gain Small-Signal NPN Darlington",
    "name": "MPSA13 (Small-Signal NPN Darlington)",
    "componentName": "MPSA13 (Small-Signal NPN Darlington)",
    "series": "MPSA1",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "MPSA13",
    "manufacturerPartNumber": "MPSA13",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPSA13",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "MPSA13",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 10000,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 10000,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "MPSA13",
      "manufacturer": "Onsemi",
      "series": "MPSA1",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.5,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10000,
      "transitionFreqMhz": 125,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MPSA13: 30V 500mA High Gain Small-Signal NPN Darlington. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_03_mpsa14",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "High-Gain Small-Signal NPN Darlington",
    "subCategory": "High-Gain Small-Signal NPN Darlington",
    "subSubType": "30V 500mA Ultra-High Gain NPN Darlington",
    "name": "MPSA14 (High-Gain Small-Signal NPN Darlington)",
    "componentName": "MPSA14 (High-Gain Small-Signal NPN Darlington)",
    "series": "MPSA1",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "MPSA14",
    "manufacturerPartNumber": "MPSA14",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPSA14",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "MPSA14",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 20000,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 20000,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "MPSA14",
      "manufacturer": "Onsemi",
      "series": "MPSA1",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.5,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 20000,
      "transitionFreqMhz": 125,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MPSA14: 30V 500mA Ultra-High Gain NPN Darlington. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_03_mpsa64",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "Small-Signal PNP Darlington",
    "subCategory": "Small-Signal PNP Darlington",
    "subSubType": "30V 500mA High Gain Small-Signal PNP Darlington",
    "name": "MPSA64 (Small-Signal PNP Darlington)",
    "componentName": "MPSA64 (Small-Signal PNP Darlington)",
    "series": "MPSA6",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "MPSA64",
    "manufacturerPartNumber": "MPSA64",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPSA64",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "MPSA64",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 10000,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.5,
      "powerDissipationW": 0.625,
      "beta": 10000,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "MPSA64",
      "manufacturer": "Onsemi",
      "series": "MPSA6",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.5,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10000,
      "transitionFreqMhz": 125,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "MPSA64: 30V 500mA High Gain Small-Signal PNP Darlington. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_03_bc517",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "High-Gain Medium-Current NPN Darlington",
    "subCategory": "High-Gain Medium-Current NPN Darlington",
    "subSubType": "30V 1A High Current Super-Beta NPN Darlington",
    "name": "BC517 (High-Gain Medium-Current NPN Darlington)",
    "componentName": "BC517 (High-Gain Medium-Current NPN Darlington)",
    "series": "BC51",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "BC517",
    "manufacturerPartNumber": "BC517",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BC517",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BC517",
    "defaultParams": {
      "vMax": 30,
      "iMax": 1,
      "powerDissipationW": 0.625,
      "beta": 30000,
      "vceSat": 1
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 1,
      "powerDissipationW": 0.625,
      "beta": 30000,
      "vceSat": 1
    },
    "datasheetRatings": {
      "partNumber": "BC517",
      "manufacturer": "Fairchild",
      "series": "BC51",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 1,
      "powerDissipationW": 0.625,
      "thermalResistanceCPerW": 240,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 30000,
      "transitionFreqMhz": 200,
      "vceSatV": 1
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BC517: 30V 1A High Current Super-Beta NPN Darlington. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_03_uln2003a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Darlington Transistors",
    "subType": "7-Channel Darlington Sink Driver",
    "subCategory": "7-Channel Darlington Sink Driver",
    "subSubType": "50V 500mA 7-Channel Peripheral Driver DIP-16",
    "name": "ULN2003A (7-Channel Darlington Sink Driver)",
    "componentName": "ULN2003A (7-Channel Darlington Sink Driver)",
    "series": "ULN20",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "ULN2003AN",
    "manufacturerPartNumber": "ULN2003AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ULN2003AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "ULN2003A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "datasheetRatings": {
      "partNumber": "ULN2003AN",
      "manufacturer": "Texas Instruments",
      "series": "ULN20",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.1
    },
    "pins": [
      {
        "id": "1",
        "name": "I1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "I2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "I3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "I4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "I5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "I6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "I7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "GND",
        "x": -30,
        "y": 59,
        "pinType": "power"
      },
      {
        "id": "9",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "O7",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "11",
        "name": "O6",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "O5",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "O4",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "O3",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "O2",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "O1",
        "x": 30,
        "y": 59,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ULN2003A: 50V 500mA 7-Channel Peripheral Driver DIP-16. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_04_mat02",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched Dual Ultra-Low Noise NPN",
    "subCategory": "Matched Dual Ultra-Low Noise NPN",
    "subSubType": "Dual Matched Low-Noise Audio NPN Pair",
    "name": "MAT02 (Matched Dual Ultra-Low Noise NPN)",
    "componentName": "MAT02 (Matched Dual Ultra-Low Noise NPN)",
    "series": "MAT0",
    "libraryTier": "real",
    "manufacturer": "Analog Devices",
    "partNumber": "MAT02EH",
    "manufacturerPartNumber": "MAT02EH",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MAT02EH",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-78 6-Lead",
    "defaultValue": "MAT02",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.02,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.02,
      "powerDissipationW": 0.5,
      "beta": 500,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "MAT02EH",
      "manufacturer": "Analog Devices",
      "series": "MAT0",
      "package": "TO-78 6-Lead",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 500,
      "transitionFreqMhz": 200,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C2",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MAT02: Dual Matched Low-Noise Audio NPN Pair. Manufacturer: Analog Devices."
  },
  {
    "templateId": "trans_04_mat03",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched Dual Low-Noise PNP",
    "subCategory": "Matched Dual Low-Noise PNP",
    "subSubType": "Dual Matched Low-Noise Audio PNP Pair",
    "name": "MAT03 (Matched Dual Low-Noise PNP)",
    "componentName": "MAT03 (Matched Dual Low-Noise PNP)",
    "series": "MAT0",
    "libraryTier": "real",
    "manufacturer": "Analog Devices",
    "partNumber": "MAT03EH",
    "manufacturerPartNumber": "MAT03EH",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MAT03EH",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-78 6-Lead",
    "defaultValue": "MAT03",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.02,
      "powerDissipationW": 0.5,
      "beta": 300,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.02,
      "powerDissipationW": 0.5,
      "beta": 300,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "MAT03EH",
      "manufacturer": "Analog Devices",
      "series": "MAT0",
      "package": "TO-78 6-Lead",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 300,
      "transitionFreqMhz": 180,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C2",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "MAT03: Dual Matched Low-Noise Audio PNP Pair. Manufacturer: Analog Devices."
  },
  {
    "templateId": "trans_04_mat12",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Dual Matched Low-Drift NPN Pair",
    "subCategory": "Dual Matched Low-Drift NPN Pair",
    "subSubType": "Precision Monolithic Matched NPN Pair",
    "name": "MAT12 (Dual Matched Low-Drift NPN Pair)",
    "componentName": "MAT12 (Dual Matched Low-Drift NPN Pair)",
    "series": "MAT1",
    "libraryTier": "real",
    "manufacturer": "Analog Devices",
    "partNumber": "MAT12AH",
    "manufacturerPartNumber": "MAT12AH",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MAT12AH",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-71 6-Lead",
    "defaultValue": "MAT12",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.5,
      "beta": 600,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.5,
      "beta": 600,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "MAT12AH",
      "manufacturer": "Analog Devices",
      "series": "MAT1",
      "package": "TO-71 6-Lead",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 600,
      "transitionFreqMhz": 200,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C2",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MAT12: Precision Monolithic Matched NPN Pair. Manufacturer: Analog Devices."
  },
  {
    "templateId": "trans_04_mat14",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Quad Monolithic Matched NPN Array",
    "subCategory": "Quad Monolithic Matched NPN Array",
    "subSubType": "Quad Matched Precision BJT Array DIP-14",
    "name": "MAT14 (Quad Monolithic Matched NPN Array)",
    "componentName": "MAT14 (Quad Monolithic Matched NPN Array)",
    "series": "MAT1",
    "libraryTier": "real",
    "manufacturer": "Analog Devices",
    "partNumber": "MAT14ARZ",
    "manufacturerPartNumber": "MAT14ARZ",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MAT14ARZ",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "MAT14",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.8,
      "beta": 500,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.8,
      "beta": 500,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "MAT14ARZ",
      "manufacturer": "Analog Devices",
      "series": "MAT1",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.8,
      "thermalResistanceCPerW": 187.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 500,
      "transitionFreqMhz": 200,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "MAT14: Quad Matched Precision BJT Array DIP-14. Manufacturer: Analog Devices."
  },
  {
    "templateId": "trans_04_dmmt3904",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched NPN Transistor Pair SMD",
    "subCategory": "Matched NPN Transistor Pair SMD",
    "subSubType": "SOT-363 Matched 40V NPN Pair",
    "name": "DMMT3904 (Matched NPN Transistor Pair SMD)",
    "componentName": "DMMT3904 (Matched NPN Transistor Pair SMD)",
    "series": "DMMT",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "DMMT3904-7-F",
    "manufacturerPartNumber": "DMMT3904-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DMMT3904-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-363",
    "defaultValue": "DMMT3904",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "DMMT3904-7-F",
      "manufacturer": "Diodes Inc",
      "series": "DMMT",
      "package": "SOT-363",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "E1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "C2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C1",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "DMMT3904: SOT-363 Matched 40V NPN Pair. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_04_dmmt3906",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched PNP Transistor Pair SMD",
    "subCategory": "Matched PNP Transistor Pair SMD",
    "subSubType": "SOT-363 Matched 40V PNP Pair",
    "name": "DMMT3906 (Matched PNP Transistor Pair SMD)",
    "componentName": "DMMT3906 (Matched PNP Transistor Pair SMD)",
    "series": "DMMT",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "DMMT3906-7-F",
    "manufacturerPartNumber": "DMMT3906-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DMMT3906-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-363",
    "defaultValue": "DMMT3906",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "DMMT3906-7-F",
      "manufacturer": "Diodes Inc",
      "series": "DMMT",
      "package": "SOT-363",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 250,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "1",
        "name": "E1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "C2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C1",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "DMMT3906: SOT-363 Matched 40V PNP Pair. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_04_dmat04",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched Complementary NPN/PNP Pair",
    "subCategory": "Matched Complementary NPN/PNP Pair",
    "subSubType": "SOT-26 Monolithic Matched Complementary Pair",
    "name": "DMAT04 (Matched Complementary NPN/PNP Pair)",
    "componentName": "DMAT04 (Matched Complementary NPN/PNP Pair)",
    "series": "DMAT",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "DMAT04-7-F",
    "manufacturerPartNumber": "DMAT04-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DMAT04-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-26",
    "defaultValue": "DMAT04",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "DMAT04-7-F",
      "manufacturer": "Diodes Inc",
      "series": "DMAT",
      "package": "SOT-26",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 280,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "E1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "C2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C1",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "DMAT04: SOT-26 Monolithic Matched Complementary Pair. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_04_that3004",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Matched BJT Transistors",
    "subType": "Matched Audio Quad BJT Array",
    "subCategory": "Matched Audio Quad BJT Array",
    "subSubType": "Precision Audio Matched Quad BJT Array",
    "name": "THAT3004 (Matched Audio Quad BJT Array)",
    "componentName": "THAT3004 (Matched Audio Quad BJT Array)",
    "series": "THAT3",
    "libraryTier": "real",
    "manufacturer": "THAT Corp",
    "partNumber": "THAT3004P",
    "manufacturerPartNumber": "THAT3004P",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=THAT3004P",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "THAT3004",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.7,
      "beta": 450,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.7,
      "beta": 450,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "THAT3004P",
      "manufacturer": "THAT Corp",
      "series": "THAT3",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.7,
      "thermalResistanceCPerW": 214.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 450,
      "transitionFreqMhz": 350,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "THAT3004: Precision Audio Matched Quad BJT Array. Manufacturer: THAT Corp."
  },
  {
    "templateId": "trans_05_pbss4350x",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "Low-VCEsat Breakthrough NPN (BISS)",
    "subCategory": "Low-VCEsat Breakthrough NPN (BISS)",
    "subSubType": "50V 3A Low-VCEsat Breakthrough NPN",
    "name": "PBSS4350X (Low-VCEsat Breakthrough NPN (BISS))",
    "componentName": "PBSS4350X (Low-VCEsat Breakthrough NPN (BISS))",
    "series": "PBSS",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "PBSS4350X,115",
    "manufacturerPartNumber": "PBSS4350X,115",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=PBSS4350X,115",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-89",
    "defaultValue": "PBSS4350X",
    "defaultParams": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 1.6,
      "beta": 300,
      "vceSat": 0.09
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 1.6,
      "beta": 300,
      "vceSat": 0.09
    },
    "datasheetRatings": {
      "partNumber": "PBSS4350X,115",
      "manufacturer": "Nexperia",
      "series": "PBSS",
      "package": "SOT-89",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 3,
      "powerDissipationW": 1.6,
      "thermalResistanceCPerW": 93.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 300,
      "transitionFreqMhz": 150,
      "vceSatV": 0.09
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "PBSS4350X: 50V 3A Low-VCEsat Breakthrough NPN. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_05_pbss5350x",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "Low-VCEsat Breakthrough PNP (BISS)",
    "subCategory": "Low-VCEsat Breakthrough PNP (BISS)",
    "subSubType": "50V 3A Low-VCEsat Breakthrough PNP",
    "name": "PBSS5350X (Low-VCEsat Breakthrough PNP (BISS))",
    "componentName": "PBSS5350X (Low-VCEsat Breakthrough PNP (BISS))",
    "series": "PBSS",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "PBSS5350X,115",
    "manufacturerPartNumber": "PBSS5350X,115",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=PBSS5350X,115",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-89",
    "defaultValue": "PBSS5350X",
    "defaultParams": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 1.6,
      "beta": 300,
      "vceSat": 0.12
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 1.6,
      "beta": 300,
      "vceSat": 0.12
    },
    "datasheetRatings": {
      "partNumber": "PBSS5350X,115",
      "manufacturer": "Nexperia",
      "series": "PBSS",
      "package": "SOT-89",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 3,
      "powerDissipationW": 1.6,
      "thermalResistanceCPerW": 93.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 300,
      "transitionFreqMhz": 150,
      "vceSatV": 0.12
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "PBSS5350X: 50V 3A Low-VCEsat Breakthrough PNP. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_05_bcr135",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "NPN Digital Transistor (RET)",
    "subCategory": "NPN Digital Transistor (RET)",
    "subSubType": "50V 100mA Digital NPN with Internal Resistors",
    "name": "BCR135 (NPN Digital Transistor (RET))",
    "componentName": "BCR135 (NPN Digital Transistor (RET))",
    "series": "BCR",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BCR135E6327",
    "manufacturerPartNumber": "BCR135E6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BCR135E6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BCR135",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 70,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 70,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BCR135E6327",
      "manufacturer": "Infineon",
      "series": "BCR",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 70,
      "transitionFreqMhz": 150,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BCR135: 50V 100mA Digital NPN with Internal Resistors. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_05_bcr185",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "PNP Digital Transistor (RET)",
    "subCategory": "PNP Digital Transistor (RET)",
    "subSubType": "50V 100mA Digital PNP with Internal Resistors",
    "name": "BCR185 (PNP Digital Transistor (RET))",
    "componentName": "BCR185 (PNP Digital Transistor (RET))",
    "series": "BCR",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BCR185E6327",
    "manufacturerPartNumber": "BCR185E6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BCR185E6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BCR185",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 70,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 70,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BCR185E6327",
      "manufacturer": "Infineon",
      "series": "BCR",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 70,
      "transitionFreqMhz": 150,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BCR185: 50V 100mA Digital PNP with Internal Resistors. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_05_dtc114e",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "NPN Bias Resistor Transistor 10k/10k",
    "subCategory": "NPN Bias Resistor Transistor 10k/10k",
    "subSubType": "50V 100mA R1=10k R2=10k Bias NPN",
    "name": "DTC114E (NPN Bias Resistor Transistor 10k/10k)",
    "componentName": "DTC114E (NPN Bias Resistor Transistor 10k/10k)",
    "series": "DTC",
    "libraryTier": "real",
    "manufacturer": "Rohm",
    "partNumber": "DTC114EETL",
    "manufacturerPartNumber": "DTC114EETL",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DTC114EETL",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "DTC114E",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.15,
      "beta": 50,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.15,
      "beta": 50,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "DTC114EETL",
      "manufacturer": "Rohm",
      "series": "DTC",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.15,
      "thermalResistanceCPerW": 1000,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 250,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "DTC114E: 50V 100mA R1=10k R2=10k Bias NPN. Manufacturer: Rohm."
  },
  {
    "templateId": "trans_05_dta114e",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "PNP Bias Resistor Transistor 10k/10k",
    "subCategory": "PNP Bias Resistor Transistor 10k/10k",
    "subSubType": "50V 100mA R1=10k R2=10k Bias PNP",
    "name": "DTA114E (PNP Bias Resistor Transistor 10k/10k)",
    "componentName": "DTA114E (PNP Bias Resistor Transistor 10k/10k)",
    "series": "DTA",
    "libraryTier": "real",
    "manufacturer": "Rohm",
    "partNumber": "DTA114EETL",
    "manufacturerPartNumber": "DTA114EETL",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DTA114EETL",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "DTA114E",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.15,
      "beta": 50,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.1,
      "powerDissipationW": 0.15,
      "beta": 50,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "DTA114EETL",
      "manufacturer": "Rohm",
      "series": "DTA",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.15,
      "thermalResistanceCPerW": 1000,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 250,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "DTA114E: 50V 100mA R1=10k R2=10k Bias PNP. Manufacturer: Rohm."
  },
  {
    "templateId": "trans_05_zxtp2012z",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "High-Current Low-VCEsat Audio PNP",
    "subCategory": "High-Current Low-VCEsat Audio PNP",
    "subSubType": "60V 5A High-Gain Low-Saturation Audio PNP",
    "name": "ZXTP2012Z (High-Current Low-VCEsat Audio PNP)",
    "componentName": "ZXTP2012Z (High-Current Low-VCEsat Audio PNP)",
    "series": "ZXTP",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "ZXTP2012ZTA",
    "manufacturerPartNumber": "ZXTP2012ZTA",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ZXTP2012ZTA",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-89",
    "defaultValue": "ZXTP2012Z",
    "defaultParams": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 1.5,
      "beta": 200,
      "vceSat": 0.15
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 5,
      "powerDissipationW": 1.5,
      "beta": 200,
      "vceSat": 0.15
    },
    "datasheetRatings": {
      "partNumber": "ZXTP2012ZTA",
      "manufacturer": "Diodes Inc",
      "series": "ZXTP",
      "package": "SOT-89",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 5,
      "powerDissipationW": 1.5,
      "thermalResistanceCPerW": 100,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 150,
      "vceSatV": 0.15
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "ZXTP2012Z: 60V 5A High-Gain Low-Saturation Audio PNP. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_05_fmmt417",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "Avalanche-Rated Fast Pulse NPN",
    "subCategory": "Avalanche-Rated Fast Pulse NPN",
    "subSubType": "100V 1A High-Speed Avalanche Pulse NPN",
    "name": "FMMT417 (Avalanche-Rated Fast Pulse NPN)",
    "componentName": "FMMT417 (Avalanche-Rated Fast Pulse NPN)",
    "series": "FMMT",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "FMMT417TA",
    "manufacturerPartNumber": "FMMT417TA",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FMMT417TA",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "FMMT417",
    "defaultParams": {
      "vMax": 100,
      "iMax": 1,
      "powerDissipationW": 0.5,
      "beta": 80,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 1,
      "powerDissipationW": 0.5,
      "beta": 80,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "FMMT417TA",
      "manufacturer": "Diodes Inc",
      "series": "FMMT",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 80,
      "transitionFreqMhz": 150,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "FMMT417: 100V 1A High-Speed Avalanche Pulse NPN. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_05_cr400",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "Constant Current Regulating Diode/BJT 4mA",
    "subCategory": "Constant Current Regulating Diode/BJT 4mA",
    "subSubType": "100V 4mA Current-Regulating Field Transistor",
    "name": "CR400 (Constant Current Regulating Diode/BJT 4mA)",
    "componentName": "CR400 (Constant Current Regulating Diode/BJT 4mA)",
    "series": "CR",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "CR400",
    "manufacturerPartNumber": "CR400",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CR400",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "CR400",
    "defaultParams": {
      "vMax": 100,
      "iMax": 0.004,
      "powerDissipationW": 0.4,
      "beta": 100,
      "vceSat": 0.6
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 0.004,
      "powerDissipationW": 0.4,
      "beta": 100,
      "vceSat": 0.6
    },
    "datasheetRatings": {
      "partNumber": "CR400",
      "manufacturer": "Central Semi",
      "series": "CR",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 0.004,
      "powerDissipationW": 0.4,
      "thermalResistanceCPerW": 375,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 10,
      "vceSatV": 0.6
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "CR400: 100V 4mA Current-Regulating Field Transistor. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_05_ald1101",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special-Feature BJT Transistors",
    "subType": "Precision Monolithic Matched Current Mirror",
    "subCategory": "Precision Monolithic Matched Current Mirror",
    "subSubType": "Precision Dual Matched BJT Current Source",
    "name": "ALD1101 (Precision Monolithic Matched Current Mirror)",
    "componentName": "ALD1101 (Precision Monolithic Matched Current Mirror)",
    "series": "ALD",
    "libraryTier": "real",
    "manufacturer": "Advanced Linear",
    "partNumber": "ALD1101PA",
    "manufacturerPartNumber": "ALD1101PA",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ALD1101PA",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-8",
    "defaultValue": "ALD1101",
    "defaultParams": {
      "vMax": 12,
      "iMax": 0.01,
      "powerDissipationW": 0.3,
      "beta": 100,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 12,
      "iMax": 0.01,
      "powerDissipationW": 0.3,
      "beta": 100,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "ALD1101PA",
      "manufacturer": "Advanced Linear",
      "series": "ALD",
      "package": "DIP-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 12,
      "maxCurrentA": 0.01,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 50,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "D1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "G1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "S1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "V-",
        "x": -30,
        "y": 11,
        "pinType": "power"
      },
      {
        "id": "5",
        "name": "S2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "G2",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "D2",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "V+",
        "x": 30,
        "y": 11,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ALD1101: Precision Dual Matched BJT Current Source. Manufacturer: Advanced Linear."
  },
  {
    "templateId": "trans_06_2n5457",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel Audio & General Purpose JFET",
    "subCategory": "N-Channel Audio & General Purpose JFET",
    "subSubType": "25V 5mA General Purpose N-JFET",
    "name": "2N5457 (N-Channel Audio & General Purpose JFET)",
    "componentName": "2N5457 (N-Channel Audio & General Purpose JFET)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5457",
    "manufacturerPartNumber": "2N5457",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5457",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5457",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.005,
      "powerDissipationW": 0.31,
      "idss": 0.003,
      "vgsOff": -2.5
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.005,
      "powerDissipationW": 0.31,
      "idss": 0.003,
      "vgsOff": -2.5
    },
    "datasheetRatings": {
      "partNumber": "2N5457",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.005,
      "powerDissipationW": 0.31,
      "thermalResistanceCPerW": 483.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.003,
      "vgsOffV": -2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "2N5457: 25V 5mA General Purpose N-JFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_06_2n5458",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel Switching & Audio JFET",
    "subCategory": "N-Channel Switching & Audio JFET",
    "subSubType": "25V 9mA Audio Amplifier N-JFET",
    "name": "2N5458 (N-Channel Switching & Audio JFET)",
    "componentName": "2N5458 (N-Channel Switching & Audio JFET)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5458",
    "manufacturerPartNumber": "2N5458",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5458",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5458",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.009,
      "powerDissipationW": 0.31,
      "idss": 0.006,
      "vgsOff": -4
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.009,
      "powerDissipationW": 0.31,
      "idss": 0.006,
      "vgsOff": -4
    },
    "datasheetRatings": {
      "partNumber": "2N5458",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.009,
      "powerDissipationW": 0.31,
      "thermalResistanceCPerW": 483.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.006,
      "vgsOffV": -4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "2N5458: 25V 9mA Audio Amplifier N-JFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_06_2n5485",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel VHF/UHF RF Amplifier JFET",
    "subCategory": "N-Channel VHF/UHF RF Amplifier JFET",
    "subSubType": "25V 10mA Low-Noise VHF/UHF N-JFET",
    "name": "2N5485 (N-Channel VHF/UHF RF Amplifier JFET)",
    "componentName": "2N5485 (N-Channel VHF/UHF RF Amplifier JFET)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5485",
    "manufacturerPartNumber": "2N5485",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5485",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5485",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.01,
      "powerDissipationW": 0.31,
      "idss": 0.008,
      "vgsOff": -3
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.01,
      "powerDissipationW": 0.31,
      "idss": 0.008,
      "vgsOff": -3
    },
    "datasheetRatings": {
      "partNumber": "2N5485",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.01,
      "powerDissipationW": 0.31,
      "thermalResistanceCPerW": 483.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.008,
      "vgsOffV": -3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "2N5485: 25V 10mA Low-Noise VHF/UHF N-JFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_06_2n3819",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel VHF/UHF General RF JFET",
    "subCategory": "N-Channel VHF/UHF General RF JFET",
    "subSubType": "25V 20mA High-Frequency RF N-JFET",
    "name": "2N3819 (N-Channel VHF/UHF General RF JFET)",
    "componentName": "2N3819 (N-Channel VHF/UHF General RF JFET)",
    "series": "2N38",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "2N3819",
    "manufacturerPartNumber": "2N3819",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N3819",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N3819",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.02,
      "powerDissipationW": 0.35,
      "idss": 0.012,
      "vgsOff": -3.5
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.02,
      "powerDissipationW": 0.35,
      "idss": 0.012,
      "vgsOff": -3.5
    },
    "datasheetRatings": {
      "partNumber": "2N3819",
      "manufacturer": "Fairchild",
      "series": "2N38",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.012,
      "vgsOffV": -3.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "2N3819: 25V 20mA High-Frequency RF N-JFET. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_06_bf245a",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel Low-Noise VHF JFET",
    "subCategory": "N-Channel Low-Noise VHF JFET",
    "subSubType": "30V 5mA European Standard VHF N-JFET",
    "name": "BF245A (N-Channel Low-Noise VHF JFET)",
    "componentName": "BF245A (N-Channel Low-Noise VHF JFET)",
    "series": "BF24",
    "libraryTier": "real",
    "manufacturer": "Philips",
    "partNumber": "BF245A",
    "manufacturerPartNumber": "BF245A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BF245A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BF245A",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.005,
      "powerDissipationW": 0.3,
      "idss": 0.004,
      "vgsOff": -1.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.005,
      "powerDissipationW": 0.3,
      "idss": 0.004,
      "vgsOff": -1.5
    },
    "datasheetRatings": {
      "partNumber": "BF245A",
      "manufacturer": "Philips",
      "series": "BF24",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.005,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.004,
      "vgsOffV": -1.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "BF245A: 30V 5mA European Standard VHF N-JFET. Manufacturer: Philips."
  },
  {
    "templateId": "trans_06_j112",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel Fast Analog Switch JFET",
    "subCategory": "N-Channel Fast Analog Switch JFET",
    "subSubType": "35V 50mA Fast Analog Chopper N-JFET",
    "name": "J112 (N-Channel Fast Analog Switch JFET)",
    "componentName": "J112 (N-Channel Fast Analog Switch JFET)",
    "series": "J11",
    "libraryTier": "real",
    "manufacturer": "InterFET",
    "partNumber": "J112",
    "manufacturerPartNumber": "J112",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=J112",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "J112",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.35,
      "idss": 0.025,
      "vgsOff": -3
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.35,
      "idss": 0.025,
      "vgsOff": -3
    },
    "datasheetRatings": {
      "partNumber": "J112",
      "manufacturer": "InterFET",
      "series": "J11",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.025,
      "vgsOffV": -3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "J112: 35V 50mA Fast Analog Chopper N-JFET. Manufacturer: InterFET."
  },
  {
    "templateId": "trans_06_j113",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "N-Channel Analog Switching JFET",
    "subCategory": "N-Channel Analog Switching JFET",
    "subSubType": "35V 30mA Low-Resistance Switch N-JFET",
    "name": "J113 (N-Channel Analog Switching JFET)",
    "componentName": "J113 (N-Channel Analog Switching JFET)",
    "series": "J11",
    "libraryTier": "real",
    "manufacturer": "InterFET",
    "partNumber": "J113",
    "manufacturerPartNumber": "J113",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=J113",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "J113",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.03,
      "powerDissipationW": 0.35,
      "idss": 0.015,
      "vgsOff": -2
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.03,
      "powerDissipationW": 0.35,
      "idss": 0.015,
      "vgsOff": -2
    },
    "datasheetRatings": {
      "partNumber": "J113",
      "manufacturer": "InterFET",
      "series": "J11",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.015,
      "vgsOffV": -2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "J113: 35V 30mA Low-Resistance Switch N-JFET. Manufacturer: InterFET."
  },
  {
    "templateId": "trans_06_2n5460",
    "category25Id": "transistors",
    "type": "JFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "P-Channel General Purpose JFET",
    "subCategory": "P-Channel General Purpose JFET",
    "subSubType": "40V 5mA Audio Preamp P-JFET",
    "name": "2N5460 (P-Channel General Purpose JFET)",
    "componentName": "2N5460 (P-Channel General Purpose JFET)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5460",
    "manufacturerPartNumber": "2N5460",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5460",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5460",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.005,
      "powerDissipationW": 0.31,
      "idss": 0.003,
      "vgsOff": 3
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.005,
      "powerDissipationW": 0.31,
      "idss": 0.003,
      "vgsOff": 3
    },
    "datasheetRatings": {
      "partNumber": "2N5460",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.005,
      "powerDissipationW": 0.31,
      "thermalResistanceCPerW": 483.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.003,
      "vgsOffV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_p",
    "description": "2N5460: 40V 5mA Audio Preamp P-JFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_06_2n5461",
    "category25Id": "transistors",
    "type": "JFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "P-Channel Audio Preamp JFET",
    "subCategory": "P-Channel Audio Preamp JFET",
    "subSubType": "40V 9mA Low-Noise Audio P-JFET",
    "name": "2N5461 (P-Channel Audio Preamp JFET)",
    "componentName": "2N5461 (P-Channel Audio Preamp JFET)",
    "series": "2N54",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N5461",
    "manufacturerPartNumber": "2N5461",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5461",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5461",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.009,
      "powerDissipationW": 0.31,
      "idss": 0.006,
      "vgsOff": 4.5
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.009,
      "powerDissipationW": 0.31,
      "idss": 0.006,
      "vgsOff": 4.5
    },
    "datasheetRatings": {
      "partNumber": "2N5461",
      "manufacturer": "Onsemi",
      "series": "2N54",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.009,
      "powerDissipationW": 0.31,
      "thermalResistanceCPerW": 483.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.006,
      "vgsOffV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_p",
    "description": "2N5461: 40V 9mA Low-Noise Audio P-JFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_06_j175",
    "category25Id": "transistors",
    "type": "JFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "P-Channel Fast Analog Switch JFET",
    "subCategory": "P-Channel Fast Analog Switch JFET",
    "subSubType": "30V 30mA Fast Analog Switch P-JFET",
    "name": "J175 (P-Channel Fast Analog Switch JFET)",
    "componentName": "J175 (P-Channel Fast Analog Switch JFET)",
    "series": "J17",
    "libraryTier": "real",
    "manufacturer": "InterFET",
    "partNumber": "J175",
    "manufacturerPartNumber": "J175",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=J175",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "J175",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.03,
      "powerDissipationW": 0.35,
      "idss": 0.02,
      "vgsOff": 4
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.03,
      "powerDissipationW": 0.35,
      "idss": 0.02,
      "vgsOff": 4
    },
    "datasheetRatings": {
      "partNumber": "J175",
      "manufacturer": "InterFET",
      "series": "J17",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.02,
      "vgsOffV": 4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_p",
    "description": "J175: 30V 30mA Fast Analog Switch P-JFET. Manufacturer: InterFET."
  },
  {
    "templateId": "trans_06_mmbf5457",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "SMD N-Channel Audio & Switching JFET",
    "subCategory": "SMD N-Channel Audio & Switching JFET",
    "subSubType": "25V 5mA SOT-23 General Purpose N-JFET",
    "name": "MMBF5457 (SMD N-Channel Audio & Switching JFET)",
    "componentName": "MMBF5457 (SMD N-Channel Audio & Switching JFET)",
    "series": "MMBF54",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "MMBF5457",
    "manufacturerPartNumber": "MMBF5457",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MMBF5457",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "MMBF5457",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.005,
      "powerDissipationW": 0.225,
      "idss": 0.003,
      "vgsOff": -2.5
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.005,
      "powerDissipationW": 0.225,
      "idss": 0.003,
      "vgsOff": -2.5
    },
    "datasheetRatings": {
      "partNumber": "MMBF5457",
      "manufacturer": "Diodes Inc",
      "series": "MMBF54",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.005,
      "powerDissipationW": 0.225,
      "thermalResistanceCPerW": 666.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.003,
      "vgsOffV": -2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "MMBF5457: 25V 5mA SOT-23 General Purpose N-JFET. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_06_u440",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Junction Field Effect Transistors (JFET)",
    "subType": "Matched Dual N-Channel JFET Pair",
    "subCategory": "Matched Dual N-Channel JFET Pair",
    "subSubType": "Ultra-Low Drift Dual Matched N-JFET",
    "name": "U440 (Matched Dual N-Channel JFET Pair)",
    "componentName": "U440 (Matched Dual N-Channel JFET Pair)",
    "series": "U44",
    "libraryTier": "real",
    "manufacturer": "Linear Systems",
    "partNumber": "U440",
    "manufacturerPartNumber": "U440",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=U440",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-71 6-Lead",
    "defaultValue": "U440",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.015,
      "powerDissipationW": 0.5,
      "idss": 0.01,
      "vgsOff": -2
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.015,
      "powerDissipationW": 0.5,
      "idss": 0.01,
      "vgsOff": -2
    },
    "datasheetRatings": {
      "partNumber": "U440",
      "manufacturer": "Linear Systems",
      "series": "U44",
      "package": "TO-71 6-Lead",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.015,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.01,
      "vgsOffV": -2
    },
    "pins": [
      {
        "id": "1",
        "name": "D1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "S1",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "G1",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "G2",
        "x": 30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "S2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D2",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "U440: Ultra-Low Drift Dual Matched N-JFET. Manufacturer: Linear Systems."
  },
  {
    "templateId": "trans_07_2n7000",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Small-Signal MOSFET",
    "subCategory": "N-Channel Small-Signal MOSFET",
    "subSubType": "60V 200mA Logic Level N-MOSFET",
    "name": "2N7000 (N-Channel Small-Signal MOSFET)",
    "componentName": "2N7000 (N-Channel Small-Signal MOSFET)",
    "series": "2N70",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N7000",
    "manufacturerPartNumber": "2N7000",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N7000",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N7000",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.2,
      "powerDissipationW": 0.4,
      "rdsOn": 5,
      "vgsTh": 2.1
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.2,
      "powerDissipationW": 0.4,
      "rdsOn": 5,
      "vgsTh": 2.1
    },
    "datasheetRatings": {
      "partNumber": "2N7000",
      "manufacturer": "Onsemi",
      "series": "2N70",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.4,
      "thermalResistanceCPerW": 375,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 5,
      "vgsThV": 2.1
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "2N7000: 60V 200mA Logic Level N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_2n7002",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD N-Channel Small-Signal MOSFET",
    "subCategory": "SMD N-Channel Small-Signal MOSFET",
    "subSubType": "60V 115mA SOT-23 Switching N-MOSFET",
    "name": "2N7002 (SMD N-Channel Small-Signal MOSFET)",
    "componentName": "2N7002 (SMD N-Channel Small-Signal MOSFET)",
    "series": "2N70",
    "libraryTier": "real",
    "manufacturer": "Diodes Inc",
    "partNumber": "2N7002-7-F",
    "manufacturerPartNumber": "2N7002-7-F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N7002-7-F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "2N7002",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.115,
      "powerDissipationW": 0.35,
      "rdsOn": 7.5,
      "vgsTh": 2.1
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.115,
      "powerDissipationW": 0.35,
      "rdsOn": 7.5,
      "vgsTh": 2.1
    },
    "datasheetRatings": {
      "partNumber": "2N7002-7-F",
      "manufacturer": "Diodes Inc",
      "series": "2N70",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.115,
      "powerDissipationW": 0.35,
      "thermalResistanceCPerW": 428.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 7.5,
      "vgsThV": 2.1
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "2N7002: 60V 115mA SOT-23 Switching N-MOSFET. Manufacturer: Diodes Inc."
  },
  {
    "templateId": "trans_07_bs170",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Small-Signal Power MOSFET",
    "subCategory": "N-Channel Small-Signal Power MOSFET",
    "subSubType": "60V 500mA Fast Switching N-MOSFET",
    "name": "BS170 (N-Channel Small-Signal Power MOSFET)",
    "componentName": "BS170 (N-Channel Small-Signal Power MOSFET)",
    "series": "BS17",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "BS170",
    "manufacturerPartNumber": "BS170",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BS170",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "BS170",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.5,
      "powerDissipationW": 0.83,
      "rdsOn": 2.5,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.5,
      "powerDissipationW": 0.83,
      "rdsOn": 2.5,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "BS170",
      "manufacturer": "Onsemi",
      "series": "BS17",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.5,
      "powerDissipationW": 0.83,
      "thermalResistanceCPerW": 180.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 2.5,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BS170: 60V 500mA Fast Switching N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_bss138",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD N-Channel Logic-Level MOSFET",
    "subCategory": "SMD N-Channel Logic-Level MOSFET",
    "subSubType": "50V 220mA SOT-23 Level Shifter N-MOSFET",
    "name": "BSS138 (SMD N-Channel Logic-Level MOSFET)",
    "componentName": "BSS138 (SMD N-Channel Logic-Level MOSFET)",
    "series": "BSS1",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "BSS138",
    "manufacturerPartNumber": "BSS138",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BSS138",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BSS138",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.22,
      "powerDissipationW": 0.36,
      "rdsOn": 3.5,
      "vgsTh": 1.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.22,
      "powerDissipationW": 0.36,
      "rdsOn": 3.5,
      "vgsTh": 1.3
    },
    "datasheetRatings": {
      "partNumber": "BSS138",
      "manufacturer": "Onsemi",
      "series": "BSS1",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.22,
      "powerDissipationW": 0.36,
      "thermalResistanceCPerW": 416.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 3.5,
      "vgsThV": 1.3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BSS138: 50V 220mA SOT-23 Level Shifter N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_bss84",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD P-Channel Small-Signal MOSFET",
    "subCategory": "SMD P-Channel Small-Signal MOSFET",
    "subSubType": "50V 130mA SOT-23 Switching P-MOSFET",
    "name": "BSS84 (SMD P-Channel Small-Signal MOSFET)",
    "componentName": "BSS84 (SMD P-Channel Small-Signal MOSFET)",
    "series": "BSS8",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "BSS84",
    "manufacturerPartNumber": "BSS84",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BSS84",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BSS84",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.13,
      "powerDissipationW": 0.36,
      "rdsOn": 8,
      "vgsTh": -1.7
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.13,
      "powerDissipationW": 0.36,
      "rdsOn": 8,
      "vgsTh": -1.7
    },
    "datasheetRatings": {
      "partNumber": "BSS84",
      "manufacturer": "Onsemi",
      "series": "BSS8",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.13,
      "powerDissipationW": 0.36,
      "thermalResistanceCPerW": 416.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 8,
      "vgsThV": -1.7
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "BSS84: 50V 130mA SOT-23 Switching P-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_tp2104",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "P-Channel Small-Signal MOSFET",
    "subCategory": "P-Channel Small-Signal MOSFET",
    "subSubType": "40V 175mA Low-Threshold P-MOSFET",
    "name": "TP2104 (P-Channel Small-Signal MOSFET)",
    "componentName": "TP2104 (P-Channel Small-Signal MOSFET)",
    "series": "TP21",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "TP2104N3-G",
    "manufacturerPartNumber": "TP2104N3-G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TP2104N3-G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "TP2104",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.175,
      "powerDissipationW": 0.74,
      "rdsOn": 2,
      "vgsTh": -1.5
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.175,
      "powerDissipationW": 0.74,
      "rdsOn": 2,
      "vgsTh": -1.5
    },
    "datasheetRatings": {
      "partNumber": "TP2104N3-G",
      "manufacturer": "Microchip",
      "series": "TP21",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.175,
      "powerDissipationW": 0.74,
      "thermalResistanceCPerW": 202.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 2,
      "vgsThV": -1.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "TP2104: 40V 175mA Low-Threshold P-MOSFET. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_07_lnd150",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel High-Voltage Depletion-Mode MOSFET",
    "subCategory": "N-Channel High-Voltage Depletion-Mode MOSFET",
    "subSubType": "500V 30mA Normally-ON High-Voltage N-MOSFET",
    "name": "LND150 (N-Channel High-Voltage Depletion-Mode MOSFET)",
    "componentName": "LND150 (N-Channel High-Voltage Depletion-Mode MOSFET)",
    "series": "LND1",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "LND150N3-G",
    "manufacturerPartNumber": "LND150N3-G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=LND150N3-G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "LND150",
    "defaultParams": {
      "vMax": 500,
      "iMax": 0.03,
      "powerDissipationW": 0.74,
      "rdsOn": 1000,
      "vgsTh": -2
    },
    "electricalParameters": {
      "vMax": 500,
      "iMax": 0.03,
      "powerDissipationW": 0.74,
      "rdsOn": 1000,
      "vgsTh": -2
    },
    "datasheetRatings": {
      "partNumber": "LND150N3-G",
      "manufacturer": "Microchip",
      "series": "LND1",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 500,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.74,
      "thermalResistanceCPerW": 202.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 1000,
      "vgsThV": -2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "LND150: 500V 30mA Normally-ON High-Voltage N-MOSFET. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_07_dn2540",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel High-Voltage Depletion-Mode MOSFET",
    "subCategory": "N-Channel High-Voltage Depletion-Mode MOSFET",
    "subSubType": "400V 500mA Normally-ON Constant Current FET",
    "name": "DN2540 (N-Channel High-Voltage Depletion-Mode MOSFET)",
    "componentName": "DN2540 (N-Channel High-Voltage Depletion-Mode MOSFET)",
    "series": "DN25",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "DN2540N5-G",
    "manufacturerPartNumber": "DN2540N5-G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=DN2540N5-G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "DN2540",
    "defaultParams": {
      "vMax": 400,
      "iMax": 0.5,
      "powerDissipationW": 15,
      "rdsOn": 25,
      "vgsTh": -2.5
    },
    "electricalParameters": {
      "vMax": 400,
      "iMax": 0.5,
      "powerDissipationW": 15,
      "rdsOn": 25,
      "vgsTh": -2.5
    },
    "datasheetRatings": {
      "partNumber": "DN2540N5-G",
      "manufacturer": "Microchip",
      "series": "DN25",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 400,
      "maxCurrentA": 0.5,
      "powerDissipationW": 15,
      "thermalResistanceCPerW": 10,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 25,
      "vgsThV": -2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "DN2540: 400V 500mA Normally-ON Constant Current FET. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_07_bss169",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD N-Channel Depletion-Mode MOSFET",
    "subCategory": "SMD N-Channel Depletion-Mode MOSFET",
    "subSubType": "100V 170mA Normally-ON SOT-23 N-MOSFET",
    "name": "BSS169 (SMD N-Channel Depletion-Mode MOSFET)",
    "componentName": "BSS169 (SMD N-Channel Depletion-Mode MOSFET)",
    "series": "BSS1",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BSS169H6327",
    "manufacturerPartNumber": "BSS169H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BSS169H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BSS169",
    "defaultParams": {
      "vMax": 100,
      "iMax": 0.17,
      "powerDissipationW": 0.36,
      "rdsOn": 12,
      "vgsTh": -2
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 0.17,
      "powerDissipationW": 0.36,
      "rdsOn": 12,
      "vgsTh": -2
    },
    "datasheetRatings": {
      "partNumber": "BSS169H6327",
      "manufacturer": "Infineon",
      "series": "BSS1",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 0.17,
      "powerDissipationW": 0.36,
      "thermalResistanceCPerW": 416.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 12,
      "vgsThV": -2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BSS169: 100V 170mA Normally-ON SOT-23 N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_bsp149",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD N-Channel Depletion-Mode Power MOSFET",
    "subCategory": "SMD N-Channel Depletion-Mode Power MOSFET",
    "subSubType": "200V 660mA Normally-ON SOT-223 N-MOSFET",
    "name": "BSP149 (SMD N-Channel Depletion-Mode Power MOSFET)",
    "componentName": "BSP149 (SMD N-Channel Depletion-Mode Power MOSFET)",
    "series": "BSP1",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BSP149H6327",
    "manufacturerPartNumber": "BSP149H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BSP149H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-223",
    "defaultValue": "BSP149",
    "defaultParams": {
      "vMax": 200,
      "iMax": 0.66,
      "powerDissipationW": 1.8,
      "rdsOn": 3.5,
      "vgsTh": -1.8
    },
    "electricalParameters": {
      "vMax": 200,
      "iMax": 0.66,
      "powerDissipationW": 1.8,
      "rdsOn": 3.5,
      "vgsTh": -1.8
    },
    "datasheetRatings": {
      "partNumber": "BSP149H6327",
      "manufacturer": "Infineon",
      "series": "BSP1",
      "package": "SOT-223",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 200,
      "maxCurrentA": 0.66,
      "powerDissipationW": 1.8,
      "thermalResistanceCPerW": 83.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 3.5,
      "vgsThV": -1.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BSP149: 200V 660mA Normally-ON SOT-223 N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irf540n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Advanced HEXFET Power MOSFET",
    "subCategory": "N-Channel Advanced HEXFET Power MOSFET",
    "subSubType": "100V 33A 44mOhm Power HEXFET N-MOSFET",
    "name": "IRF540N (N-Channel Advanced HEXFET Power MOSFET)",
    "componentName": "IRF540N (N-Channel Advanced HEXFET Power MOSFET)",
    "series": "IRF5",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF540NPBF",
    "manufacturerPartNumber": "IRF540NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF540NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRF540N",
    "defaultParams": {
      "vMax": 100,
      "iMax": 33,
      "powerDissipationW": 130,
      "rdsOn": 0.044,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 33,
      "powerDissipationW": 130,
      "rdsOn": 0.044,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IRF540NPBF",
      "manufacturer": "Infineon",
      "series": "IRF5",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 33,
      "powerDissipationW": 130,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.044,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRF540N: 100V 33A 44mOhm Power HEXFET N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irf9540n",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "P-Channel Advanced HEXFET Power MOSFET",
    "subCategory": "P-Channel Advanced HEXFET Power MOSFET",
    "subSubType": "100V 23A 117mOhm Power HEXFET P-MOSFET",
    "name": "IRF9540N (P-Channel Advanced HEXFET Power MOSFET)",
    "componentName": "IRF9540N (P-Channel Advanced HEXFET Power MOSFET)",
    "series": "IRF9",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF9540NPBF",
    "manufacturerPartNumber": "IRF9540NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF9540NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRF9540N",
    "defaultParams": {
      "vMax": 100,
      "iMax": 23,
      "powerDissipationW": 140,
      "rdsOn": 0.117,
      "vgsTh": -3
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 23,
      "powerDissipationW": 140,
      "rdsOn": 0.117,
      "vgsTh": -3
    },
    "datasheetRatings": {
      "partNumber": "IRF9540NPBF",
      "manufacturer": "Infineon",
      "series": "IRF9",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 23,
      "powerDissipationW": 140,
      "thermalResistanceCPerW": 1.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.117,
      "vgsThV": -3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "IRF9540N: 100V 23A 117mOhm Power HEXFET P-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irlz44n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Logic-Level HEXFET Power MOSFET",
    "subCategory": "N-Channel Logic-Level HEXFET Power MOSFET",
    "subSubType": "55V 47A 22mOhm Logic-Level N-MOSFET",
    "name": "IRLZ44N (N-Channel Logic-Level HEXFET Power MOSFET)",
    "componentName": "IRLZ44N (N-Channel Logic-Level HEXFET Power MOSFET)",
    "series": "IRLZ",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRLZ44NPBF",
    "manufacturerPartNumber": "IRLZ44NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRLZ44NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRLZ44N",
    "defaultParams": {
      "vMax": 55,
      "iMax": 47,
      "powerDissipationW": 110,
      "rdsOn": 0.022,
      "vgsTh": 1.5
    },
    "electricalParameters": {
      "vMax": 55,
      "iMax": 47,
      "powerDissipationW": 110,
      "rdsOn": 0.022,
      "vgsTh": 1.5
    },
    "datasheetRatings": {
      "partNumber": "IRLZ44NPBF",
      "manufacturer": "Infineon",
      "series": "IRLZ",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 55,
      "maxCurrentA": 47,
      "powerDissipationW": 110,
      "thermalResistanceCPerW": 1.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.022,
      "vgsThV": 1.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRLZ44N: 55V 47A 22mOhm Logic-Level N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irfz44n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Standard HEXFET Power MOSFET",
    "subCategory": "N-Channel Standard HEXFET Power MOSFET",
    "subSubType": "55V 49A 17.5mOhm High-Current N-MOSFET",
    "name": "IRFZ44N (N-Channel Standard HEXFET Power MOSFET)",
    "componentName": "IRFZ44N (N-Channel Standard HEXFET Power MOSFET)",
    "series": "IRFZ",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRFZ44NPBF",
    "manufacturerPartNumber": "IRFZ44NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRFZ44NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRFZ44N",
    "defaultParams": {
      "vMax": 55,
      "iMax": 49,
      "powerDissipationW": 94,
      "rdsOn": 0.0175,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 55,
      "iMax": 49,
      "powerDissipationW": 94,
      "rdsOn": 0.0175,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IRFZ44NPBF",
      "manufacturer": "Infineon",
      "series": "IRFZ",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 55,
      "maxCurrentA": 49,
      "powerDissipationW": 94,
      "thermalResistanceCPerW": 1.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0175,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRFZ44N: 55V 49A 17.5mOhm High-Current N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irf3205",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Ultra-Low RDS(on) Power MOSFET",
    "subCategory": "N-Channel Ultra-Low RDS(on) Power MOSFET",
    "subSubType": "55V 110A 8.0mOhm High-Current N-MOSFET",
    "name": "IRF3205 (N-Channel Ultra-Low RDS(on) Power MOSFET)",
    "componentName": "IRF3205 (N-Channel Ultra-Low RDS(on) Power MOSFET)",
    "series": "IRF3",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF3205PBF",
    "manufacturerPartNumber": "IRF3205PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF3205PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRF3205",
    "defaultParams": {
      "vMax": 55,
      "iMax": 110,
      "powerDissipationW": 200,
      "rdsOn": 0.008,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 55,
      "iMax": 110,
      "powerDissipationW": 200,
      "rdsOn": 0.008,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IRF3205PBF",
      "manufacturer": "Infineon",
      "series": "IRF3",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 55,
      "maxCurrentA": 110,
      "powerDissipationW": 200,
      "thermalResistanceCPerW": 0.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.008,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRF3205: 55V 110A 8.0mOhm High-Current N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_irfp250n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel High-Power TO-247 MOSFET",
    "subCategory": "N-Channel High-Power TO-247 MOSFET",
    "subSubType": "200V 30A 75mOhm High-Power TO-247 N-MOSFET",
    "name": "IRFP250N (N-Channel High-Power TO-247 MOSFET)",
    "componentName": "IRFP250N (N-Channel High-Power TO-247 MOSFET)",
    "series": "IRFP",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "IRFP250NPBF",
    "manufacturerPartNumber": "IRFP250NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRFP250NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IRFP250N",
    "defaultParams": {
      "vMax": 200,
      "iMax": 30,
      "powerDissipationW": 214,
      "rdsOn": 0.075,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 200,
      "iMax": 30,
      "powerDissipationW": 214,
      "rdsOn": 0.075,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IRFP250NPBF",
      "manufacturer": "Vishay",
      "series": "IRFP",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 200,
      "maxCurrentA": 30,
      "powerDissipationW": 214,
      "thermalResistanceCPerW": 0.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.075,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRFP250N: 200V 30A 75mOhm High-Power TO-247 N-MOSFET. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_07_irfp460",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel High-Voltage Power MOSFET",
    "subCategory": "N-Channel High-Voltage Power MOSFET",
    "subSubType": "500V 20A 270mOhm High-Voltage TO-247 N-MOSFET",
    "name": "IRFP460 (N-Channel High-Voltage Power MOSFET)",
    "componentName": "IRFP460 (N-Channel High-Voltage Power MOSFET)",
    "series": "IRFP",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "IRFP460PBF",
    "manufacturerPartNumber": "IRFP460PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRFP460PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IRFP460",
    "defaultParams": {
      "vMax": 500,
      "iMax": 20,
      "powerDissipationW": 280,
      "rdsOn": 0.27,
      "vgsTh": 3.5
    },
    "electricalParameters": {
      "vMax": 500,
      "iMax": 20,
      "powerDissipationW": 280,
      "rdsOn": 0.27,
      "vgsTh": 3.5
    },
    "datasheetRatings": {
      "partNumber": "IRFP460PBF",
      "manufacturer": "Vishay",
      "series": "IRFP",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 500,
      "maxCurrentA": 20,
      "powerDissipationW": 280,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.27,
      "vgsThV": 3.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRFP460: 500V 20A 270mOhm High-Voltage TO-247 N-MOSFET. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_07_fdp047n10",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel PowerTrench Power MOSFET",
    "subCategory": "N-Channel PowerTrench Power MOSFET",
    "subSubType": "100V 164A 4.7mOhm PowerTrench N-MOSFET",
    "name": "FDP047N10 (N-Channel PowerTrench Power MOSFET)",
    "componentName": "FDP047N10 (N-Channel PowerTrench Power MOSFET)",
    "series": "FDP0",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "FDP047N10",
    "manufacturerPartNumber": "FDP047N10",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FDP047N10",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "FDP047N10",
    "defaultParams": {
      "vMax": 100,
      "iMax": 164,
      "powerDissipationW": 268,
      "rdsOn": 0.0047,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 164,
      "powerDissipationW": 268,
      "rdsOn": 0.0047,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "FDP047N10",
      "manufacturer": "Onsemi",
      "series": "FDP0",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 164,
      "powerDissipationW": 268,
      "thermalResistanceCPerW": 0.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0047,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "FDP047N10: 100V 164A 4.7mOhm PowerTrench N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_ipp60r099cp",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel CoolMOS Superjunction MOSFET",
    "subCategory": "N-Channel CoolMOS Superjunction MOSFET",
    "subSubType": "650V 31A 99mOhm Superjunction CoolMOS N-FET",
    "name": "IPP60R099CP (N-Channel CoolMOS Superjunction MOSFET)",
    "componentName": "IPP60R099CP (N-Channel CoolMOS Superjunction MOSFET)",
    "series": "IPP6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IPP60R099CP",
    "manufacturerPartNumber": "IPP60R099CP",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IPP60R099CP",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IPP60R099CP",
    "defaultParams": {
      "vMax": 650,
      "iMax": 31,
      "powerDissipationW": 255,
      "rdsOn": 0.099,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 31,
      "powerDissipationW": 255,
      "rdsOn": 0.099,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IPP60R099CP",
      "manufacturer": "Infineon",
      "series": "IPP6",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 650,
      "maxCurrentA": 31,
      "powerDissipationW": 255,
      "thermalResistanceCPerW": 0.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.099,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IPP60R099CP: 650V 31A 99mOhm Superjunction CoolMOS N-FET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_stw70n60m2",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel MDmesh Superjunction MOSFET",
    "subCategory": "N-Channel MDmesh Superjunction MOSFET",
    "subSubType": "650V 68A 45mOhm High-Power MDmesh M2 TO-247",
    "name": "STW70N60M2 (N-Channel MDmesh Superjunction MOSFET)",
    "componentName": "STW70N60M2 (N-Channel MDmesh Superjunction MOSFET)",
    "series": "STW7",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "STW70N60M2",
    "manufacturerPartNumber": "STW70N60M2",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=STW70N60M2",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "STW70N60M2",
    "defaultParams": {
      "vMax": 650,
      "iMax": 68,
      "powerDissipationW": 350,
      "rdsOn": 0.045,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 68,
      "powerDissipationW": 350,
      "rdsOn": 0.045,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "STW70N60M2",
      "manufacturer": "STMicroelectronics",
      "series": "STW7",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 650,
      "maxCurrentA": 68,
      "powerDissipationW": 350,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.045,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "STW70N60M2: 650V 68A 45mOhm High-Power MDmesh M2 TO-247. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_07_fdd8444",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel DPAK PowerTrench MOSFET",
    "subCategory": "N-Channel DPAK PowerTrench MOSFET",
    "subSubType": "40V 50A 5.2mOhm Surface Mount Power N-MOSFET",
    "name": "FDD8444 (N-Channel DPAK PowerTrench MOSFET)",
    "componentName": "FDD8444 (N-Channel DPAK PowerTrench MOSFET)",
    "series": "FDD8",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "FDD8444",
    "manufacturerPartNumber": "FDD8444",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FDD8444",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "FDD8444",
    "defaultParams": {
      "vMax": 40,
      "iMax": 50,
      "powerDissipationW": 153,
      "rdsOn": 0.0052,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 50,
      "powerDissipationW": 153,
      "rdsOn": 0.0052,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "FDD8444",
      "manufacturer": "Onsemi",
      "series": "FDD8",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 50,
      "powerDissipationW": 153,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0052,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "FDD8444: 40V 50A 5.2mOhm Surface Mount Power N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_si4435ddy",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "P-Channel SOIC-8 Power MOSFET",
    "subCategory": "P-Channel SOIC-8 Power MOSFET",
    "subSubType": "30V 8.8A 20mOhm TrenchFET SOIC-8 P-MOSFET",
    "name": "SI4435DDY (P-Channel SOIC-8 Power MOSFET)",
    "componentName": "SI4435DDY (P-Channel SOIC-8 Power MOSFET)",
    "series": "SI44",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "SI4435DDY-T1-E3",
    "manufacturerPartNumber": "SI4435DDY-T1-E3",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SI4435DDY-T1-E3",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "SI4435DDY",
    "defaultParams": {
      "vMax": 30,
      "iMax": 8.8,
      "powerDissipationW": 3.1,
      "rdsOn": 0.02,
      "vgsTh": -2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 8.8,
      "powerDissipationW": 3.1,
      "rdsOn": 0.02,
      "vgsTh": -2
    },
    "datasheetRatings": {
      "partNumber": "SI4435DDY-T1-E3",
      "manufacturer": "Vishay",
      "series": "SI44",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 8.8,
      "powerDissipationW": 3.1,
      "thermalResistanceCPerW": 48.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.02,
      "vgsThV": -2
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "SI4435DDY: 30V 8.8A 20mOhm TrenchFET SOIC-8 P-MOSFET. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_07_ao3400a",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD N-Channel High Current MOSFET",
    "subCategory": "SMD N-Channel High Current MOSFET",
    "subSubType": "30V 5.7A 28mOhm Miniature SOT-23 N-MOSFET",
    "name": "AO3400A (SMD N-Channel High Current MOSFET)",
    "componentName": "AO3400A (SMD N-Channel High Current MOSFET)",
    "series": "AO34",
    "libraryTier": "real",
    "manufacturer": "Alpha & Omega",
    "partNumber": "AO3400A",
    "manufacturerPartNumber": "AO3400A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=AO3400A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "AO3400A",
    "defaultParams": {
      "vMax": 30,
      "iMax": 5.7,
      "powerDissipationW": 1.4,
      "rdsOn": 0.028,
      "vgsTh": 1.1
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 5.7,
      "powerDissipationW": 1.4,
      "rdsOn": 0.028,
      "vgsTh": 1.1
    },
    "datasheetRatings": {
      "partNumber": "AO3400A",
      "manufacturer": "Alpha & Omega",
      "series": "AO34",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 5.7,
      "powerDissipationW": 1.4,
      "thermalResistanceCPerW": 107.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.028,
      "vgsThV": 1.1
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "AO3400A: 30V 5.7A 28mOhm Miniature SOT-23 N-MOSFET. Manufacturer: Alpha & Omega."
  },
  {
    "templateId": "trans_07_ao3401a",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "SMD P-Channel High Current MOSFET",
    "subCategory": "SMD P-Channel High Current MOSFET",
    "subSubType": "30V 4.0A 44mOhm Miniature SOT-23 P-MOSFET",
    "name": "AO3401A (SMD P-Channel High Current MOSFET)",
    "componentName": "AO3401A (SMD P-Channel High Current MOSFET)",
    "series": "AO34",
    "libraryTier": "real",
    "manufacturer": "Alpha & Omega",
    "partNumber": "AO3401A",
    "manufacturerPartNumber": "AO3401A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=AO3401A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "AO3401A",
    "defaultParams": {
      "vMax": 30,
      "iMax": 4,
      "powerDissipationW": 1.4,
      "rdsOn": 0.044,
      "vgsTh": -1
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 4,
      "powerDissipationW": 1.4,
      "rdsOn": 0.044,
      "vgsTh": -1
    },
    "datasheetRatings": {
      "partNumber": "AO3401A",
      "manufacturer": "Alpha & Omega",
      "series": "AO34",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 4,
      "powerDissipationW": 1.4,
      "thermalResistanceCPerW": 107.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.044,
      "vgsThV": -1
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "AO3401A: 30V 4.0A 44mOhm Miniature SOT-23 P-MOSFET. Manufacturer: Alpha & Omega."
  },
  {
    "templateId": "trans_07_csd18534q5a",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel NexFET Power MOSFET",
    "subCategory": "N-Channel NexFET Power MOSFET",
    "subSubType": "60V 100A 7.8mOhm NexFET Power MOSFET SON-8",
    "name": "CSD18534Q5A (N-Channel NexFET Power MOSFET)",
    "componentName": "CSD18534Q5A (N-Channel NexFET Power MOSFET)",
    "series": "CSD1",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "CSD18534Q5A",
    "manufacturerPartNumber": "CSD18534Q5A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CSD18534Q5A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "CSD18534Q5A",
    "defaultParams": {
      "vMax": 60,
      "iMax": 100,
      "powerDissipationW": 125,
      "rdsOn": 0.0078,
      "vgsTh": 1.8
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 100,
      "powerDissipationW": 125,
      "rdsOn": 0.0078,
      "vgsTh": 1.8
    },
    "datasheetRatings": {
      "partNumber": "CSD18534Q5A",
      "manufacturer": "Texas Instruments",
      "series": "CSD1",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 100,
      "powerDissipationW": 125,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0078,
      "vgsThV": 1.8
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "CSD18534Q5A: 60V 100A 7.8mOhm NexFET Power MOSFET SON-8. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_07_ntd5867nl",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Logic-Level DPAK Power MOSFET",
    "subCategory": "N-Channel Logic-Level DPAK Power MOSFET",
    "subSubType": "60V 20A 39mOhm Logic-Level DPAK N-MOSFET",
    "name": "NTD5867NL (N-Channel Logic-Level DPAK Power MOSFET)",
    "componentName": "NTD5867NL (N-Channel Logic-Level DPAK Power MOSFET)",
    "series": "NTD5",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "NTD5867NLT4G",
    "manufacturerPartNumber": "NTD5867NLT4G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=NTD5867NLT4G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "NTD5867NL",
    "defaultParams": {
      "vMax": 60,
      "iMax": 20,
      "powerDissipationW": 36,
      "rdsOn": 0.039,
      "vgsTh": 1.6
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 20,
      "powerDissipationW": 36,
      "rdsOn": 0.039,
      "vgsTh": 1.6
    },
    "datasheetRatings": {
      "partNumber": "NTD5867NLT4G",
      "manufacturer": "Onsemi",
      "series": "NTD5",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 20,
      "powerDissipationW": 36,
      "thermalResistanceCPerW": 4.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.039,
      "vgsThV": 1.6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "NTD5867NL: 60V 20A 39mOhm Logic-Level DPAK N-MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_irf7404",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "P-Channel SOIC-8 HEXFET Power MOSFET",
    "subCategory": "P-Channel SOIC-8 HEXFET Power MOSFET",
    "subSubType": "20V 6.7A 40mOhm HEXFET SOIC-8 P-MOSFET",
    "name": "IRF7404 (P-Channel SOIC-8 HEXFET Power MOSFET)",
    "componentName": "IRF7404 (P-Channel SOIC-8 HEXFET Power MOSFET)",
    "series": "IRF7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF7404PBF",
    "manufacturerPartNumber": "IRF7404PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF7404PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "IRF7404",
    "defaultParams": {
      "vMax": 20,
      "iMax": 6.7,
      "powerDissipationW": 2.5,
      "rdsOn": 0.04,
      "vgsTh": -1.2
    },
    "electricalParameters": {
      "vMax": 20,
      "iMax": 6.7,
      "powerDissipationW": 2.5,
      "rdsOn": 0.04,
      "vgsTh": -1.2
    },
    "datasheetRatings": {
      "partNumber": "IRF7404PBF",
      "manufacturer": "Infineon",
      "series": "IRF7",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 20,
      "maxCurrentA": 6.7,
      "powerDissipationW": 2.5,
      "thermalResistanceCPerW": 60,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.04,
      "vgsThV": -1.2
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "IRF7404: 20V 6.7A 40mOhm HEXFET SOIC-8 P-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_fdms86180",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel Shielded Gate PowerTrench MOSFET",
    "subCategory": "N-Channel Shielded Gate PowerTrench MOSFET",
    "subSubType": "100V 59A 2.4mOhm Shielded Gate MOSFET",
    "name": "FDMS86180 (N-Channel Shielded Gate PowerTrench MOSFET)",
    "componentName": "FDMS86180 (N-Channel Shielded Gate PowerTrench MOSFET)",
    "series": "FDMS",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "FDMS86180",
    "manufacturerPartNumber": "FDMS86180",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FDMS86180",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "FDMS86180",
    "defaultParams": {
      "vMax": 100,
      "iMax": 59,
      "powerDissipationW": 104,
      "rdsOn": 0.0024,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 59,
      "powerDissipationW": 104,
      "rdsOn": 0.0024,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "FDMS86180",
      "manufacturer": "Onsemi",
      "series": "FDMS",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 59,
      "powerDissipationW": 104,
      "thermalResistanceCPerW": 1.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0024,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "FDMS86180: 100V 59A 2.4mOhm Shielded Gate MOSFET. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_07_bsc035n10ns5",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel OptiMOS 5 Power MOSFET",
    "subCategory": "N-Channel OptiMOS 5 Power MOSFET",
    "subSubType": "100V 100A 3.5mOhm OptiMOS SuperSO8 Power FET",
    "name": "BSC035N10NS5 (N-Channel OptiMOS 5 Power MOSFET)",
    "componentName": "BSC035N10NS5 (N-Channel OptiMOS 5 Power MOSFET)",
    "series": "BSC0",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BSC035N10NS5ATMA1",
    "manufacturerPartNumber": "BSC035N10NS5ATMA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BSC035N10NS5ATMA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "BSC035N10NS5",
    "defaultParams": {
      "vMax": 100,
      "iMax": 100,
      "powerDissipationW": 104,
      "rdsOn": 0.0035,
      "vgsTh": 2.8
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 100,
      "powerDissipationW": 104,
      "rdsOn": 0.0035,
      "vgsTh": 2.8
    },
    "datasheetRatings": {
      "partNumber": "BSC035N10NS5ATMA1",
      "manufacturer": "Infineon",
      "series": "BSC0",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 100,
      "maxCurrentA": 100,
      "powerDissipationW": 104,
      "thermalResistanceCPerW": 1.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0035,
      "vgsThV": 2.8
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BSC035N10NS5: 100V 100A 3.5mOhm OptiMOS SuperSO8 Power FET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_07_sqj412ep",
    "category25Id": "transistors",
    "type": "MOSFET_P",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "Automotive AEC-Q101 P-Channel MOSFET",
    "subCategory": "Automotive AEC-Q101 P-Channel MOSFET",
    "subSubType": "40V 32A 14mOhm AEC-Q101 Qualified PowerPak",
    "name": "SQJ412EP (Automotive AEC-Q101 P-Channel MOSFET)",
    "componentName": "SQJ412EP (Automotive AEC-Q101 P-Channel MOSFET)",
    "series": "SQJ4",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "SQJ412EP-T1_GE3",
    "manufacturerPartNumber": "SQJ412EP-T1_GE3",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SQJ412EP-T1_GE3",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_P Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "SQJ412EP",
    "defaultParams": {
      "vMax": 40,
      "iMax": 32,
      "powerDissipationW": 45,
      "rdsOn": 0.014,
      "vgsTh": -1.8
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 32,
      "powerDissipationW": 45,
      "rdsOn": 0.014,
      "vgsTh": -1.8
    },
    "datasheetRatings": {
      "partNumber": "SQJ412EP-T1_GE3",
      "manufacturer": "Vishay",
      "series": "SQJ4",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 32,
      "powerDissipationW": 45,
      "thermalResistanceCPerW": 3.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.014,
      "vgsThV": -1.8
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_p",
    "description": "SQJ412EP: 40V 32A 14mOhm AEC-Q101 Qualified PowerPak. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_07_vnp20n07",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "Omnifet Fully Protected Power MOSFET",
    "subCategory": "Omnifet Fully Protected Power MOSFET",
    "subSubType": "70V 20A Fully Protected Intelligent Power Switch",
    "name": "VNP20N07 (Omnifet Fully Protected Power MOSFET)",
    "componentName": "VNP20N07 (Omnifet Fully Protected Power MOSFET)",
    "series": "VNP2",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "VNP20N07",
    "manufacturerPartNumber": "VNP20N07",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=VNP20N07",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "VNP20N07",
    "defaultParams": {
      "vMax": 70,
      "iMax": 20,
      "powerDissipationW": 60,
      "rdsOn": 0.05,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 70,
      "iMax": 20,
      "powerDissipationW": 60,
      "rdsOn": 0.05,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "VNP20N07",
      "manufacturer": "STMicroelectronics",
      "series": "VNP2",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 70,
      "maxCurrentA": 20,
      "powerDissipationW": 60,
      "thermalResistanceCPerW": 2.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "VNP20N07: 70V 20A Fully Protected Intelligent Power Switch. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_07_bf998",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "Dual-Gate N-Channel RF MOSFET",
    "subCategory": "Dual-Gate N-Channel RF MOSFET",
    "subSubType": "12V 30mA Dual-Gate Low-Noise VHF/UHF MOSFET",
    "name": "BF998 (Dual-Gate N-Channel RF MOSFET)",
    "componentName": "BF998 (Dual-Gate N-Channel RF MOSFET)",
    "series": "BF99",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "BF998,215",
    "manufacturerPartNumber": "BF998,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BF998,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-143",
    "defaultValue": "BF998",
    "defaultParams": {
      "vMax": 12,
      "iMax": 0.03,
      "powerDissipationW": 0.2,
      "rdsOn": 50,
      "vgsTh": 1
    },
    "electricalParameters": {
      "vMax": 12,
      "iMax": 0.03,
      "powerDissipationW": 0.2,
      "rdsOn": 50,
      "vgsTh": 1
    },
    "datasheetRatings": {
      "partNumber": "BF998,215",
      "manufacturer": "NXP",
      "series": "BF99",
      "package": "SOT-143",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 12,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 50,
      "vgsThV": 1
    },
    "pins": [
      {
        "id": "1",
        "name": "S (Source)",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "D (Drain)",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "G2",
        "x": 30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "G1",
        "x": 30,
        "y": -13,
        "pinType": "input"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BF998: 12V 30mA Dual-Gate Low-Noise VHF/UHF MOSFET. Manufacturer: NXP."
  },
  {
    "templateId": "trans_07_irf640n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Metal Oxide Semiconductor FET (MOSFET)",
    "subType": "N-Channel HEXFET Power MOSFET",
    "subCategory": "N-Channel HEXFET Power MOSFET",
    "subSubType": "200V 18A 150mOhm Fast Switching Power N-MOSFET",
    "name": "IRF640N (N-Channel HEXFET Power MOSFET)",
    "componentName": "IRF640N (N-Channel HEXFET Power MOSFET)",
    "series": "IRF6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF640NPBF",
    "manufacturerPartNumber": "IRF640NPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF640NPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRF640N",
    "defaultParams": {
      "vMax": 200,
      "iMax": 18,
      "powerDissipationW": 150,
      "rdsOn": 0.15,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 200,
      "iMax": 18,
      "powerDissipationW": 150,
      "rdsOn": 0.15,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "IRF640NPBF",
      "manufacturer": "Infineon",
      "series": "IRF6",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 200,
      "maxCurrentA": 18,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.15,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IRF640N: 200V 18A 150mOhm Fast Switching Power N-MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_irg4bc30ud",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Ultrafast Copack IGBT 600V",
    "subCategory": "Ultrafast Copack IGBT 600V",
    "subSubType": "600V 23A Ultrafast IGBT with Diode TO-220",
    "name": "IRG4BC30UD (Ultrafast Copack IGBT 600V)",
    "componentName": "IRG4BC30UD (Ultrafast Copack IGBT 600V)",
    "series": "IRG4",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRG4BC30UDPBF",
    "manufacturerPartNumber": "IRG4BC30UDPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRG4BC30UDPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRG4BC30UD",
    "defaultParams": {
      "vMax": 600,
      "iMax": 23,
      "powerDissipationW": 100,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 23,
      "powerDissipationW": 100,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "IRG4BC30UDPBF",
      "manufacturer": "Infineon",
      "series": "IRG4",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 23,
      "powerDissipationW": 100,
      "thermalResistanceCPerW": 1.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.8,
      "vgeThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IRG4BC30UD: 600V 23A Ultrafast IGBT with Diode TO-220. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_irg4pc50ud",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Ultrafast Copack IGBT 600V TO-247",
    "subCategory": "Ultrafast Copack IGBT 600V TO-247",
    "subSubType": "600V 55A Ultrafast IGBT with Diode TO-247",
    "name": "IRG4PC50UD (Ultrafast Copack IGBT 600V TO-247)",
    "componentName": "IRG4PC50UD (Ultrafast Copack IGBT 600V TO-247)",
    "series": "IRG4",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRG4PC50UDPBF",
    "manufacturerPartNumber": "IRG4PC50UDPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRG4PC50UDPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IRG4PC50UD",
    "defaultParams": {
      "vMax": 600,
      "iMax": 55,
      "powerDissipationW": 200,
      "vceSat": 1.95
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 55,
      "powerDissipationW": 200,
      "vceSat": 1.95
    },
    "datasheetRatings": {
      "partNumber": "IRG4PC50UDPBF",
      "manufacturer": "Infineon",
      "series": "IRG4",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 55,
      "powerDissipationW": 200,
      "thermalResistanceCPerW": 0.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.95,
      "vgeThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IRG4PC50UD: 600V 55A Ultrafast IGBT with Diode TO-247. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_fga25n120antd",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "NPT Trench IGBT 1200V",
    "subCategory": "NPT Trench IGBT 1200V",
    "subSubType": "1200V 50A Induction Cooker NPT Trench IGBT",
    "name": "FGA25N120ANTD (NPT Trench IGBT 1200V)",
    "componentName": "FGA25N120ANTD (NPT Trench IGBT 1200V)",
    "series": "FGA2",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "FGA25N120ANTD",
    "manufacturerPartNumber": "FGA25N120ANTD",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FGA25N120ANTD",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-3P",
    "defaultValue": "FGA25N120ANTD",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 50,
      "powerDissipationW": 312,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 50,
      "powerDissipationW": 312,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "FGA25N120ANTD",
      "manufacturer": "Fairchild",
      "series": "FGA2",
      "package": "TO-3P",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 50,
      "powerDissipationW": 312,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FGA25N120ANTD: 1200V 50A Induction Cooker NPT Trench IGBT. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_08_stgw40h65dfb",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Trench Field-Stop High-Speed IGBT 650V",
    "subCategory": "Trench Field-Stop High-Speed IGBT 650V",
    "subSubType": "650V 80A Trench Field-Stop HB Series IGBT",
    "name": "STGW40H65DFB (Trench Field-Stop High-Speed IGBT 650V)",
    "componentName": "STGW40H65DFB (Trench Field-Stop High-Speed IGBT 650V)",
    "series": "STGW",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "STGW40H65DFB",
    "manufacturerPartNumber": "STGW40H65DFB",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=STGW40H65DFB",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "STGW40H65DFB",
    "defaultParams": {
      "vMax": 650,
      "iMax": 80,
      "powerDissipationW": 283,
      "vceSat": 1.6
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 80,
      "powerDissipationW": 283,
      "vceSat": 1.6
    },
    "datasheetRatings": {
      "partNumber": "STGW40H65DFB",
      "manufacturer": "STMicroelectronics",
      "series": "STGW",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 650,
      "maxCurrentA": 80,
      "powerDissipationW": 283,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.6,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "STGW40H65DFB: 650V 80A Trench Field-Stop HB Series IGBT. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_08_ikw40n120h3",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "HighSpeed 3 TrenchStop IGBT 1200V",
    "subCategory": "HighSpeed 3 TrenchStop IGBT 1200V",
    "subSubType": "1200V 80A HighSpeed 3 TrenchStop IGBT",
    "name": "IKW40N120H3 (HighSpeed 3 TrenchStop IGBT 1200V)",
    "componentName": "IKW40N120H3 (HighSpeed 3 TrenchStop IGBT 1200V)",
    "series": "IKW4",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IKW40N120H3FKSA1",
    "manufacturerPartNumber": "IKW40N120H3FKSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IKW40N120H3FKSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IKW40N120H3",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 80,
      "powerDissipationW": 480,
      "vceSat": 2.05
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 80,
      "powerDissipationW": 480,
      "vceSat": 2.05
    },
    "datasheetRatings": {
      "partNumber": "IKW40N120H3FKSA1",
      "manufacturer": "Infineon",
      "series": "IKW4",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 80,
      "powerDissipationW": 480,
      "thermalResistanceCPerW": 0.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2.05,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IKW40N120H3: 1200V 80A HighSpeed 3 TrenchStop IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_ikw50n60t",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "TrenchStop IGBT with Soft Diode 600V",
    "subCategory": "TrenchStop IGBT with Soft Diode 600V",
    "subSubType": "600V 50A TrenchStop Fast Recovery Copack IGBT",
    "name": "IKW50N60T (TrenchStop IGBT with Soft Diode 600V)",
    "componentName": "IKW50N60T (TrenchStop IGBT with Soft Diode 600V)",
    "series": "IKW5",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IKW50N60TFKSA1",
    "manufacturerPartNumber": "IKW50N60TFKSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IKW50N60TFKSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IKW50N60T",
    "defaultParams": {
      "vMax": 600,
      "iMax": 50,
      "powerDissipationW": 333,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 50,
      "powerDissipationW": 333,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "IKW50N60TFKSA1",
      "manufacturer": "Infineon",
      "series": "IKW5",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 50,
      "powerDissipationW": 333,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.5,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IKW50N60T: 600V 50A TrenchStop Fast Recovery Copack IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_fgh40n60sfd",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Field Stop Trench IGBT 600V",
    "subCategory": "Field Stop Trench IGBT 600V",
    "subSubType": "600V 80A Field Stop Fast Switching IGBT",
    "name": "FGH40N60SFD (Field Stop Trench IGBT 600V)",
    "componentName": "FGH40N60SFD (Field Stop Trench IGBT 600V)",
    "series": "FGH4",
    "libraryTier": "real",
    "manufacturer": "Fairchild",
    "partNumber": "FGH40N60SFD",
    "manufacturerPartNumber": "FGH40N60SFD",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FGH40N60SFD",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "FGH40N60SFD",
    "defaultParams": {
      "vMax": 600,
      "iMax": 80,
      "powerDissipationW": 290,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 80,
      "powerDissipationW": 290,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "FGH40N60SFD",
      "manufacturer": "Fairchild",
      "series": "FGH4",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 80,
      "powerDissipationW": 290,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.8,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FGH40N60SFD: 600V 80A Field Stop Fast Switching IGBT. Manufacturer: Fairchild."
  },
  {
    "templateId": "trans_08_hgtg30n60a4d",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "SMPS Series Fast IGBT 600V",
    "subCategory": "SMPS Series Fast IGBT 600V",
    "subSubType": "600V 75A SMPS Ultra-High Speed IGBT",
    "name": "HGTG30N60A4D (SMPS Series Fast IGBT 600V)",
    "componentName": "HGTG30N60A4D (SMPS Series Fast IGBT 600V)",
    "series": "HGTG",
    "libraryTier": "real",
    "manufacturer": "Intersil",
    "partNumber": "HGTG30N60A4D",
    "manufacturerPartNumber": "HGTG30N60A4D",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=HGTG30N60A4D",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "HGTG30N60A4D",
    "defaultParams": {
      "vMax": 600,
      "iMax": 75,
      "powerDissipationW": 290,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 75,
      "powerDissipationW": 290,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "HGTG30N60A4D",
      "manufacturer": "Intersil",
      "series": "HGTG",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 75,
      "powerDissipationW": 290,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.8,
      "vgeThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "HGTG30N60A4D: 600V 75A SMPS Ultra-High Speed IGBT. Manufacturer: Intersil."
  },
  {
    "templateId": "trans_08_auirgps4067d1",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Automotive Super-247 Copack IGBT 600V",
    "subCategory": "Automotive Super-247 Copack IGBT 600V",
    "subSubType": "600V 160A Automotive AEC-Q101 Qualified IGBT",
    "name": "AUIRGPS4067D1 (Automotive Super-247 Copack IGBT 600V)",
    "componentName": "AUIRGPS4067D1 (Automotive Super-247 Copack IGBT 600V)",
    "series": "AUIR",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "AUIRGPS4067D1",
    "manufacturerPartNumber": "AUIRGPS4067D1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=AUIRGPS4067D1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "AUIRGPS4067D1",
    "defaultParams": {
      "vMax": 600,
      "iMax": 160,
      "powerDissipationW": 375,
      "vceSat": 1.7
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 160,
      "powerDissipationW": 375,
      "vceSat": 1.7
    },
    "datasheetRatings": {
      "partNumber": "AUIRGPS4067D1",
      "manufacturer": "Infineon",
      "series": "AUIR",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 160,
      "powerDissipationW": 375,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.7,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "AUIRGPS4067D1: 600V 160A Automotive AEC-Q101 Qualified IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_stgf19nc60hd",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Planar Fast IGBT TO-220FP 600V",
    "subCategory": "Planar Fast IGBT TO-220FP 600V",
    "subSubType": "600V 19A Fully Isolated Planar IGBT",
    "name": "STGF19NC60HD (Planar Fast IGBT TO-220FP 600V)",
    "componentName": "STGF19NC60HD (Planar Fast IGBT TO-220FP 600V)",
    "series": "STGF",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "STGF19NC60HD",
    "manufacturerPartNumber": "STGF19NC60HD",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=STGF19NC60HD",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "STGF19NC60HD",
    "defaultParams": {
      "vMax": 600,
      "iMax": 19,
      "powerDissipationW": 32,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 19,
      "powerDissipationW": 32,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "STGF19NC60HD",
      "manufacturer": "STMicroelectronics",
      "series": "STGF",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 19,
      "powerDissipationW": 32,
      "thermalResistanceCPerW": 4.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.8,
      "vgeThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "STGF19NC60HD: 600V 19A Fully Isolated Planar IGBT. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_08_irgb4062dpbf",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Trench Low-VCE(sat) IGBT 600V",
    "subCategory": "Trench Low-VCE(sat) IGBT 600V",
    "subSubType": "600V 48A Low-VCEsat Trench Motor Control IGBT",
    "name": "IRGB4062DPBF (Trench Low-VCE(sat) IGBT 600V)",
    "componentName": "IRGB4062DPBF (Trench Low-VCE(sat) IGBT 600V)",
    "series": "IRGB",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRGB4062DPBF",
    "manufacturerPartNumber": "IRGB4062DPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRGB4062DPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "IRGB4062DPBF",
    "defaultParams": {
      "vMax": 600,
      "iMax": 48,
      "powerDissipationW": 250,
      "vceSat": 1.65
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 48,
      "powerDissipationW": 250,
      "vceSat": 1.65
    },
    "datasheetRatings": {
      "partNumber": "IRGB4062DPBF",
      "manufacturer": "Infineon",
      "series": "IRGB",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 48,
      "powerDissipationW": 250,
      "thermalResistanceCPerW": 0.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.65,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IRGB4062DPBF: 600V 48A Low-VCEsat Trench Motor Control IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_08_ixgh48n60c3",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "GenX3 High-Speed IGBT 600V",
    "subCategory": "GenX3 High-Speed IGBT 600V",
    "subSubType": "600V 75A GenX3 Ultra-Fast Switching IGBT",
    "name": "IXGH48N60C3 (GenX3 High-Speed IGBT 600V)",
    "componentName": "IXGH48N60C3 (GenX3 High-Speed IGBT 600V)",
    "series": "IXGH",
    "libraryTier": "real",
    "manufacturer": "IXYS",
    "partNumber": "IXGH48N60C3",
    "manufacturerPartNumber": "IXGH48N60C3",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IXGH48N60C3",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IXGH48N60C3",
    "defaultParams": {
      "vMax": 600,
      "iMax": 75,
      "powerDissipationW": 300,
      "vceSat": 2.1
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 75,
      "powerDissipationW": 300,
      "vceSat": 2.1
    },
    "datasheetRatings": {
      "partNumber": "IXGH48N60C3",
      "manufacturer": "IXYS",
      "series": "IXGH",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 75,
      "powerDissipationW": 300,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2.1,
      "vgeThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IXGH48N60C3: 600V 75A GenX3 Ultra-Fast Switching IGBT. Manufacturer: IXYS."
  },
  {
    "templateId": "trans_08_stgwt60h65dfb",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "HB Series High-Speed IGBT 650V",
    "subCategory": "HB Series High-Speed IGBT 650V",
    "subSubType": "650V 120A High-Frequency Converter IGBT",
    "name": "STGWT60H65DFB (HB Series High-Speed IGBT 650V)",
    "componentName": "STGWT60H65DFB (HB Series High-Speed IGBT 650V)",
    "series": "STGW",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "STGWT60H65DFB",
    "manufacturerPartNumber": "STGWT60H65DFB",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=STGWT60H65DFB",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "STGWT60H65DFB",
    "defaultParams": {
      "vMax": 650,
      "iMax": 120,
      "powerDissipationW": 375,
      "vceSat": 1.6
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 120,
      "powerDissipationW": 375,
      "vceSat": 1.6
    },
    "datasheetRatings": {
      "partNumber": "STGWT60H65DFB",
      "manufacturer": "STMicroelectronics",
      "series": "STGW",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 650,
      "maxCurrentA": 120,
      "powerDissipationW": 375,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.6,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "STGWT60H65DFB: 650V 120A High-Frequency Converter IGBT. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_08_apt40gf120j",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Fast IGBT SOT-227 ISOTOP 1200V",
    "subCategory": "Fast IGBT SOT-227 ISOTOP 1200V",
    "subSubType": "1200V 70A Isolated ISOTOP High-Power IGBT",
    "name": "APT40GF120J (Fast IGBT SOT-227 ISOTOP 1200V)",
    "componentName": "APT40GF120J (Fast IGBT SOT-227 ISOTOP 1200V)",
    "series": "APT4",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "APT40GF120J",
    "manufacturerPartNumber": "APT40GF120J",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=APT40GF120J",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "APT40GF120J",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 70,
      "powerDissipationW": 350,
      "vceSat": 2.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 70,
      "powerDissipationW": 350,
      "vceSat": 2.5
    },
    "datasheetRatings": {
      "partNumber": "APT40GF120J",
      "manufacturer": "Microchip",
      "series": "APT4",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 70,
      "powerDissipationW": 350,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2.5,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      },
      {
        "id": "ke",
        "name": "KE (Kelvin Emitter)",
        "x": -25,
        "y": 15,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "APT40GF120J: 1200V 70A Isolated ISOTOP SOT-227 4-Terminal High-Power IGBT. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_08_rjh60f7dpq",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Trench Field-Stop Fast IGBT 600V",
    "subCategory": "Trench Field-Stop Fast IGBT 600V",
    "subSubType": "600V 90A High-Speed Field-Stop IGBT",
    "name": "RJH60F7DPQ (Trench Field-Stop Fast IGBT 600V)",
    "componentName": "RJH60F7DPQ (Trench Field-Stop Fast IGBT 600V)",
    "series": "RJH6",
    "libraryTier": "real",
    "manufacturer": "Renesas",
    "partNumber": "RJH60F7DPQ-A0#T0",
    "manufacturerPartNumber": "RJH60F7DPQ-A0#T0",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=RJH60F7DPQ-A0#T0",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "RJH60F7DPQ",
    "defaultParams": {
      "vMax": 600,
      "iMax": 90,
      "powerDissipationW": 328,
      "vceSat": 1.35
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 90,
      "powerDissipationW": 328,
      "vceSat": 1.35
    },
    "datasheetRatings": {
      "partNumber": "RJH60F7DPQ-A0#T0",
      "manufacturer": "Renesas",
      "series": "RJH6",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 90,
      "powerDissipationW": 328,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.35,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "RJH60F7DPQ: 600V 90A High-Speed Field-Stop IGBT. Manufacturer: Renesas."
  },
  {
    "templateId": "trans_08_ngtb40n120ihrwg",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Resonant Induction Heating IGBT 1200V",
    "subCategory": "Resonant Induction Heating IGBT 1200V",
    "subSubType": "1200V 40A Soft-Switching Induction Heating IGBT",
    "name": "NGTB40N120IHRWG (Resonant Induction Heating IGBT 1200V)",
    "componentName": "NGTB40N120IHRWG (Resonant Induction Heating IGBT 1200V)",
    "series": "NGTB",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "NGTB40N120IHRWG",
    "manufacturerPartNumber": "NGTB40N120IHRWG",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=NGTB40N120IHRWG",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "NGTB40N120IHRWG",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 40,
      "powerDissipationW": 333,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 40,
      "powerDissipationW": 333,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "NGTB40N120IHRWG",
      "manufacturer": "Onsemi",
      "series": "NGTB",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 40,
      "powerDissipationW": 333,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "NGTB40N120IHRWG: 1200V 40A Soft-Switching Induction Heating IGBT. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_08_fgd4536",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "SMD DPAK Fast Strobe IGBT 360V",
    "subCategory": "SMD DPAK Fast Strobe IGBT 360V",
    "subSubType": "360V 50A High-Peak Current DPAK IGBT",
    "name": "FGD4536 (SMD DPAK Fast Strobe IGBT 360V)",
    "componentName": "FGD4536 (SMD DPAK Fast Strobe IGBT 360V)",
    "series": "FGD4",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "FGD4536TM",
    "manufacturerPartNumber": "FGD4536TM",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FGD4536TM",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "FGD4536",
    "defaultParams": {
      "vMax": 360,
      "iMax": 50,
      "powerDissipationW": 125,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 360,
      "iMax": 50,
      "powerDissipationW": 125,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "FGD4536TM",
      "manufacturer": "Onsemi",
      "series": "FGD4",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 360,
      "maxCurrentA": 50,
      "powerDissipationW": 125,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.5,
      "vgeThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FGD4536: 360V 50A High-Peak Current DPAK IGBT. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_08_irg7ph42ud",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "IGBT Transistors",
    "subType": "Gen7 Ultra-Fast Trench IGBT 1200V",
    "subCategory": "Gen7 Ultra-Fast Trench IGBT 1200V",
    "subSubType": "1200V 85A Gen7 Industrial Copack IGBT",
    "name": "IRG7PH42UD (Gen7 Ultra-Fast Trench IGBT 1200V)",
    "componentName": "IRG7PH42UD (Gen7 Ultra-Fast Trench IGBT 1200V)",
    "series": "IRG7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRG7PH42UDPBF",
    "manufacturerPartNumber": "IRG7PH42UDPBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRG7PH42UDPBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "IRG7PH42UD",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 85,
      "powerDissipationW": 380,
      "vceSat": 1.7
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 85,
      "powerDissipationW": 380,
      "vceSat": 1.7
    },
    "datasheetRatings": {
      "partNumber": "IRG7PH42UDPBF",
      "manufacturer": "Infineon",
      "series": "IRG7",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 85,
      "powerDissipationW": 380,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.7,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "IRG7PH42UD: 1200V 85A Gen7 Industrial Copack IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_09_cm100dy_24nf",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Dual IGBT Half-Bridge Power Module",
    "subCategory": "Dual IGBT Half-Bridge Power Module",
    "subSubType": "1200V 100A Dual IGBT Half-Bridge Module",
    "name": "CM100DY-24NF (Dual IGBT Half-Bridge Power Module)",
    "componentName": "CM100DY-24NF (Dual IGBT Half-Bridge Power Module)",
    "series": "CM10",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "CM100DY-24NF",
    "manufacturerPartNumber": "CM100DY-24NF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CM100DY-24NF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "CM100DY-24NF",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 100,
      "powerDissipationW": 650,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 100,
      "powerDissipationW": 650,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "CM100DY-24NF",
      "manufacturer": "Mitsubishi",
      "series": "CM10",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 100,
      "powerDissipationW": 650,
      "thermalResistanceCPerW": 0.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.8,
      "vgeThV": 6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "CM100DY-24NF: 1200V 100A Dual IGBT Half-Bridge Module. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_09_ff450r12me4",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "EconoDUAL 3 Half-Bridge Module",
    "subCategory": "EconoDUAL 3 Half-Bridge Module",
    "subSubType": "1200V 450A EconoDUAL 3 Trench/Fieldstop Module",
    "name": "FF450R12ME4 (EconoDUAL 3 Half-Bridge Module)",
    "componentName": "FF450R12ME4 (EconoDUAL 3 Half-Bridge Module)",
    "series": "FF45",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "FF450R12ME4BOSA1",
    "manufacturerPartNumber": "FF450R12ME4BOSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FF450R12ME4BOSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "FF450R12ME4",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 450,
      "powerDissipationW": 2400,
      "vceSat": 1.75
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 450,
      "powerDissipationW": 2400,
      "vceSat": 1.75
    },
    "datasheetRatings": {
      "partNumber": "FF450R12ME4BOSA1",
      "manufacturer": "Infineon",
      "series": "FF45",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 450,
      "powerDissipationW": 2400,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.75,
      "vgeThV": 5.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FF450R12ME4: 1200V 450A EconoDUAL 3 Trench/Fieldstop Module. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_09_fs50r12ke3",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Six-Pack Three-Phase Inverter Module",
    "subCategory": "Six-Pack Three-Phase Inverter Module",
    "subSubType": "1200V 50A Six-Pack Three-Phase Bridge Module",
    "name": "FS50R12KE3 (Six-Pack Three-Phase Inverter Module)",
    "componentName": "FS50R12KE3 (Six-Pack Three-Phase Inverter Module)",
    "series": "FS50",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "FS50R12KE3BOSA1",
    "manufacturerPartNumber": "FS50R12KE3BOSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FS50R12KE3BOSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "EconoPACK2-Module",
    "defaultValue": "FS50R12KE3",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 50,
      "powerDissipationW": 280,
      "vceSat": 1.7
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 50,
      "powerDissipationW": 280,
      "vceSat": 1.7
    },
    "datasheetRatings": {
      "partNumber": "FS50R12KE3BOSA1",
      "manufacturer": "Infineon",
      "series": "FS50",
      "package": "EconoPACK2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 50,
      "powerDissipationW": 280,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.7,
      "vgeThV": 5.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FS50R12KE3: 1200V 50A Six-Pack Three-Phase Bridge Module. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_09_skm200gb128d",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "SEMITRANS 2 Half-Bridge Module",
    "subCategory": "SEMITRANS 2 Half-Bridge Module",
    "subSubType": "1200V 200A SEMITRANS 2 Dual Power Module",
    "name": "SKM200GB128D (SEMITRANS 2 Half-Bridge Module)",
    "componentName": "SKM200GB128D (SEMITRANS 2 Half-Bridge Module)",
    "series": "SKM2",
    "libraryTier": "real",
    "manufacturer": "Semikron",
    "partNumber": "SKM200GB128D",
    "manufacturerPartNumber": "SKM200GB128D",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SKM200GB128D",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "SEMITRANS2-Module",
    "defaultValue": "SKM200GB128D",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 200,
      "powerDissipationW": 1250,
      "vceSat": 1.9
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 200,
      "powerDissipationW": 1250,
      "vceSat": 1.9
    },
    "datasheetRatings": {
      "partNumber": "SKM200GB128D",
      "manufacturer": "Semikron",
      "series": "SKM2",
      "package": "SEMITRANS2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 200,
      "powerDissipationW": 1250,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.9,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "SKM200GB128D: 1200V 200A SEMITRANS 2 Dual Power Module. Manufacturer: Semikron."
  },
  {
    "templateId": "trans_09_pm150cla120",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Intellimod Intelligent Power Module (IPM)",
    "subCategory": "Intellimod Intelligent Power Module (IPM)",
    "subSubType": "1200V 150A 3-Phase Gate Drive Protected IPM",
    "name": "PM150CLA120 (Intellimod Intelligent Power Module (IPM))",
    "componentName": "PM150CLA120 (Intellimod Intelligent Power Module (IPM))",
    "series": "PM15",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "PM150CLA120",
    "manufacturerPartNumber": "PM150CLA120",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=PM150CLA120",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "EconoPACK2-Module",
    "defaultValue": "PM150CLA120",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 150,
      "powerDissipationW": 830,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 150,
      "powerDissipationW": 830,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "PM150CLA120",
      "manufacturer": "Mitsubishi",
      "series": "PM15",
      "package": "EconoPACK2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 150,
      "powerDissipationW": 830,
      "thermalResistanceCPerW": 0.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2,
      "vgeThV": 6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "PM150CLA120: 1200V 150A 3-Phase Gate Drive Protected IPM. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_09_fp75r12kt4",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "EconoPIM 3 Converter-Inverter-Brake Module",
    "subCategory": "EconoPIM 3 Converter-Inverter-Brake Module",
    "subSubType": "1200V 75A Converter Inverter Brake Power Module",
    "name": "FP75R12KT4 (EconoPIM 3 Converter-Inverter-Brake Module)",
    "componentName": "FP75R12KT4 (EconoPIM 3 Converter-Inverter-Brake Module)",
    "series": "FP75",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "FP75R12KT4BOSA1",
    "manufacturerPartNumber": "FP75R12KT4BOSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FP75R12KT4BOSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "EconoPACK2-Module",
    "defaultValue": "FP75R12KT4",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 75,
      "powerDissipationW": 385,
      "vceSat": 1.85
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 75,
      "powerDissipationW": 385,
      "vceSat": 1.85
    },
    "datasheetRatings": {
      "partNumber": "FP75R12KT4BOSA1",
      "manufacturer": "Infineon",
      "series": "FP75",
      "package": "EconoPACK2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 75,
      "powerDissipationW": 385,
      "thermalResistanceCPerW": 0.4,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.85,
      "vgeThV": 5.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "FP75R12KT4: 1200V 75A Converter Inverter Brake Power Module. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_09_cm300dx_24t",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Dual 7th-Gen NX Series IGBT Module",
    "subCategory": "Dual 7th-Gen NX Series IGBT Module",
    "subSubType": "1200V 300A Dual 7th Gen CSTBT Power Module",
    "name": "CM300DX-24T (Dual 7th-Gen NX Series IGBT Module)",
    "componentName": "CM300DX-24T (Dual 7th-Gen NX Series IGBT Module)",
    "series": "CM30",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "CM300DX-24T",
    "manufacturerPartNumber": "CM300DX-24T",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CM300DX-24T",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "CM300DX-24T",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 300,
      "powerDissipationW": 1660,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 300,
      "powerDissipationW": 1660,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "CM300DX-24T",
      "manufacturer": "Mitsubishi",
      "series": "CM30",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 300,
      "powerDissipationW": 1660,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.5,
      "vgeThV": 6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "CM300DX-24T: 1200V 300A Dual 7th Gen CSTBT Power Module. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_09_tdb6hk180n16rr",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Three-Phase Half-Controlled Bridge + Brake",
    "subCategory": "Three-Phase Half-Controlled Bridge + Brake",
    "subSubType": "1600V 180A Industrial Three-Phase Rectifier/IGBT",
    "name": "TDB6HK180N16RR (Three-Phase Half-Controlled Bridge + Brake)",
    "componentName": "TDB6HK180N16RR (Three-Phase Half-Controlled Bridge + Brake)",
    "series": "TDB6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "TDB6HK180N16RRBOSA1",
    "manufacturerPartNumber": "TDB6HK180N16RRBOSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TDB6HK180N16RRBOSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "EconoPACK2-Module",
    "defaultValue": "TDB6HK180N16RR",
    "defaultParams": {
      "vMax": 1600,
      "iMax": 180,
      "powerDissipationW": 1100,
      "vceSat": 1.9
    },
    "electricalParameters": {
      "vMax": 1600,
      "iMax": 180,
      "powerDissipationW": 1100,
      "vceSat": 1.9
    },
    "datasheetRatings": {
      "partNumber": "TDB6HK180N16RRBOSA1",
      "manufacturer": "Infineon",
      "series": "TDB6",
      "package": "EconoPACK2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1600,
      "maxCurrentA": 180,
      "powerDissipationW": 1100,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 1.9,
      "vgeThV": 5.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "TDB6HK180N16RR: 1600V 180A Industrial Three-Phase Rectifier/IGBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_09_5sna1200g450300",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "HiPak High-Voltage Press-Pack IGBT",
    "subCategory": "HiPak High-Voltage Press-Pack IGBT",
    "subSubType": "4500V 1200A Traction High-Voltage HiPak Module",
    "name": "5SNA1200G450300 (HiPak High-Voltage Press-Pack IGBT)",
    "componentName": "5SNA1200G450300 (HiPak High-Voltage Press-Pack IGBT)",
    "series": "5SNA",
    "libraryTier": "real",
    "manufacturer": "Hitachi Energy",
    "partNumber": "5SNA1200G450300",
    "manufacturerPartNumber": "5SNA1200G450300",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=5SNA1200G450300",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "EconoPACK2-Module",
    "defaultValue": "5SNA1200G450300",
    "defaultParams": {
      "vMax": 4500,
      "iMax": 1200,
      "powerDissipationW": 10000,
      "vceSat": 2.8
    },
    "electricalParameters": {
      "vMax": 4500,
      "iMax": 1200,
      "powerDissipationW": 10000,
      "vceSat": 2.8
    },
    "datasheetRatings": {
      "partNumber": "5SNA1200G450300",
      "manufacturer": "Hitachi Energy",
      "series": "5SNA",
      "package": "EconoPACK2-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 4500,
      "maxCurrentA": 1200,
      "powerDissipationW": 10000,
      "thermalResistanceCPerW": 0,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2.8,
      "vgeThV": 6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "5SNA1200G450300: 4500V 1200A Traction High-Voltage HiPak Module. Manufacturer: Hitachi Energy."
  },
  {
    "templateId": "trans_09_aptm120am20ct1g",
    "category25Id": "transistors",
    "type": "IGBT",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "IGBT Power Assemblies",
    "subType": "Full-Bridge SP1 Power Module",
    "subCategory": "Full-Bridge SP1 Power Module",
    "subSubType": "1200V 43A Full-Bridge Fast Trench IGBT Module",
    "name": "APTM120AM20CT1G (Full-Bridge SP1 Power Module)",
    "componentName": "APTM120AM20CT1G (Full-Bridge SP1 Power Module)",
    "series": "APTM",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "APTM120AM20CT1G",
    "manufacturerPartNumber": "APTM120AM20CT1G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=APTM120AM20CT1G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "IGBT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "APTM120AM20CT1G",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 43,
      "powerDissipationW": 312,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 43,
      "powerDissipationW": 312,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "APTM120AM20CT1G",
      "manufacturer": "Microchip",
      "series": "APTM",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 43,
      "powerDissipationW": 312,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "vceSatV": 2,
      "vgeThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "igbt",
    "description": "APTM120AM20CT1G: 1200V 43A Full-Bridge Fast Trench IGBT Module. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_10_c3m0065090d",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Power MOSFET 900V",
    "subCategory": "SiC Power MOSFET 900V",
    "subSubType": "900V 35A 65mOhm Gen3 C3M Planar SiC MOSFET",
    "name": "C3M0065090D (SiC Power MOSFET 900V)",
    "componentName": "C3M0065090D (SiC Power MOSFET 900V)",
    "series": "C3M",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "C3M0065090D",
    "manufacturerPartNumber": "C3M0065090D",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=C3M0065090D",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "C3M0065090D",
    "defaultParams": {
      "vMax": 900,
      "iMax": 35,
      "powerDissipationW": 136,
      "rdsOn": 0.065,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 900,
      "iMax": 35,
      "powerDissipationW": 136,
      "rdsOn": 0.065,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "C3M0065090D",
      "manufacturer": "Wolfspeed",
      "series": "C3M",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 900,
      "maxCurrentA": 35,
      "powerDissipationW": 136,
      "thermalResistanceCPerW": 1.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.065,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "C3M0065090D: 900V 35A 65mOhm Gen3 C3M Planar SiC MOSFET. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_10_c2m0080120d",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Power MOSFET 1200V",
    "subCategory": "SiC Power MOSFET 1200V",
    "subSubType": "1200V 36A 80mOhm Gen2 SiC Power MOSFET",
    "name": "C2M0080120D (SiC Power MOSFET 1200V)",
    "componentName": "C2M0080120D (SiC Power MOSFET 1200V)",
    "series": "C2M",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "C2M0080120D",
    "manufacturerPartNumber": "C2M0080120D",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=C2M0080120D",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "C2M0080120D",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 36,
      "powerDissipationW": 192,
      "rdsOn": 0.08,
      "vgsTh": 2.6
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 36,
      "powerDissipationW": 192,
      "rdsOn": 0.08,
      "vgsTh": 2.6
    },
    "datasheetRatings": {
      "partNumber": "C2M0080120D",
      "manufacturer": "Wolfspeed",
      "series": "C2M",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 36,
      "powerDissipationW": 192,
      "thermalResistanceCPerW": 0.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 2.6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "C2M0080120D: 1200V 36A 80mOhm Gen2 SiC Power MOSFET. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_10_c3m0075120k",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Power MOSFET 4-Lead Kelvin Source",
    "subCategory": "SiC Power MOSFET 4-Lead Kelvin Source",
    "subSubType": "1200V 30A 75mOhm 4-Lead Kelvin Source SiC FET",
    "name": "C3M0075120K (SiC Power MOSFET 4-Lead Kelvin Source)",
    "componentName": "C3M0075120K (SiC Power MOSFET 4-Lead Kelvin Source)",
    "series": "C3M",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "C3M0075120K",
    "manufacturerPartNumber": "C3M0075120K",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=C3M0075120K",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-4 (Kelvin Source)",
    "defaultValue": "C3M0075120K",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 153,
      "rdsOn": 0.075,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 153,
      "rdsOn": 0.075,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "C3M0075120K",
      "manufacturer": "Wolfspeed",
      "series": "C3M",
      "package": "TO-247-4 (Kelvin Source)",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 30,
      "powerDissipationW": 153,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.075,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "1",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "KS (Kelvin Source)",
        "x": -25,
        "y": 15,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "C3M0075120K: 1200V 30A 75mOhm 4-Lead Kelvin Source SiC FET. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_10_sct3080al",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "Trench SiC Power MOSFET 650V",
    "subCategory": "Trench SiC Power MOSFET 650V",
    "subSubType": "650V 30A 80mOhm Gen3 Trench Gate SiC MOSFET",
    "name": "SCT3080AL (Trench SiC Power MOSFET 650V)",
    "componentName": "SCT3080AL (Trench SiC Power MOSFET 650V)",
    "series": "SCT3",
    "libraryTier": "real",
    "manufacturer": "Rohm",
    "partNumber": "SCT3080ALGC11",
    "manufacturerPartNumber": "SCT3080ALGC11",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SCT3080ALGC11",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "SCT3080AL",
    "defaultParams": {
      "vMax": 650,
      "iMax": 30,
      "powerDissipationW": 134,
      "rdsOn": 0.08,
      "vgsTh": 3.2
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 30,
      "powerDissipationW": 134,
      "rdsOn": 0.08,
      "vgsTh": 3.2
    },
    "datasheetRatings": {
      "partNumber": "SCT3080ALGC11",
      "manufacturer": "Rohm",
      "series": "SCT3",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 650,
      "maxCurrentA": 30,
      "powerDissipationW": 134,
      "thermalResistanceCPerW": 1.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 3.2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "SCT3080AL: 650V 30A 80mOhm Gen3 Trench Gate SiC MOSFET. Manufacturer: Rohm."
  },
  {
    "templateId": "trans_10_sct2080ke",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "Planar SiC Power MOSFET 1200V",
    "subCategory": "Planar SiC Power MOSFET 1200V",
    "subSubType": "1200V 40A 80mOhm Planar High-Speed SiC MOSFET",
    "name": "SCT2080KE (Planar SiC Power MOSFET 1200V)",
    "componentName": "SCT2080KE (Planar SiC Power MOSFET 1200V)",
    "series": "SCT2",
    "libraryTier": "real",
    "manufacturer": "Rohm",
    "partNumber": "SCT2080KE",
    "manufacturerPartNumber": "SCT2080KE",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SCT2080KE",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "SCT2080KE",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 40,
      "powerDissipationW": 165,
      "rdsOn": 0.08,
      "vgsTh": 2.8
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 40,
      "powerDissipationW": 165,
      "rdsOn": 0.08,
      "vgsTh": 2.8
    },
    "datasheetRatings": {
      "partNumber": "SCT2080KE",
      "manufacturer": "Rohm",
      "series": "SCT2",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 40,
      "powerDissipationW": 165,
      "thermalResistanceCPerW": 0.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 2.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "SCT2080KE: 1200V 40A 80mOhm Planar High-Speed SiC MOSFET. Manufacturer: Rohm."
  },
  {
    "templateId": "trans_10_aimw120r080m1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "CoolSiC Automotive Trench MOSFET",
    "subCategory": "CoolSiC Automotive Trench MOSFET",
    "subSubType": "1200V 30A 80mOhm CoolSiC Automotive MOSFET",
    "name": "AIMW120R080M1 (CoolSiC Automotive Trench MOSFET)",
    "componentName": "AIMW120R080M1 (CoolSiC Automotive Trench MOSFET)",
    "series": "AIMW",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "AIMW120R080M1XKSA1",
    "manufacturerPartNumber": "AIMW120R080M1XKSA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=AIMW120R080M1XKSA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "AIMW120R080M1",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 150,
      "rdsOn": 0.08,
      "vgsTh": 4.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 150,
      "rdsOn": 0.08,
      "vgsTh": 4.5
    },
    "datasheetRatings": {
      "partNumber": "AIMW120R080M1XKSA1",
      "manufacturer": "Infineon",
      "series": "AIMW",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 30,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 4.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "AIMW120R080M1: 1200V 30A 80mOhm CoolSiC Automotive MOSFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_10_uf3c120080k4s",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Cascode FET 1200V Kelvin 4-Lead",
    "subCategory": "SiC Cascode FET 1200V Kelvin 4-Lead",
    "subSubType": "1200V 30A 80mOhm FAST Cascode SiC JFET/MOSFET",
    "name": "UF3C120080K4S (SiC Cascode FET 1200V Kelvin 4-Lead)",
    "componentName": "UF3C120080K4S (SiC Cascode FET 1200V Kelvin 4-Lead)",
    "series": "UF3C",
    "libraryTier": "real",
    "manufacturer": "Qorvo",
    "partNumber": "UF3C120080K4S",
    "manufacturerPartNumber": "UF3C120080K4S",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=UF3C120080K4S",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-4 (Kelvin Source)",
    "defaultValue": "UF3C120080K4S",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 210,
      "rdsOn": 0.08,
      "vgsTh": 5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 210,
      "rdsOn": 0.08,
      "vgsTh": 5
    },
    "datasheetRatings": {
      "partNumber": "UF3C120080K4S",
      "manufacturer": "Qorvo",
      "series": "UF3C",
      "package": "TO-247-4 (Kelvin Source)",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 30,
      "powerDissipationW": 210,
      "thermalResistanceCPerW": 0.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 5
    },
    "pins": [
      {
        "id": "1",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "KS (Kelvin Source)",
        "x": -25,
        "y": 15,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "UF3C120080K4S: 1200V 30A 80mOhm FAST Cascode SiC JFET/MOSFET. Manufacturer: Qorvo."
  },
  {
    "templateId": "trans_10_uj3c120080k3s",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Cascode FET 1200V TO-247",
    "subCategory": "SiC Cascode FET 1200V TO-247",
    "subSubType": "1200V 30A 80mOhm Standard Gate Drive Cascode SiC",
    "name": "UJ3C120080K3S (SiC Cascode FET 1200V TO-247)",
    "componentName": "UJ3C120080K3S (SiC Cascode FET 1200V TO-247)",
    "series": "UJ3C",
    "libraryTier": "real",
    "manufacturer": "Qorvo",
    "partNumber": "UJ3C120080K3S",
    "manufacturerPartNumber": "UJ3C120080K3S",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=UJ3C120080K3S",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "UJ3C120080K3S",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 210,
      "rdsOn": 0.08,
      "vgsTh": 5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 30,
      "powerDissipationW": 210,
      "rdsOn": 0.08,
      "vgsTh": 5
    },
    "datasheetRatings": {
      "partNumber": "UJ3C120080K3S",
      "manufacturer": "Qorvo",
      "series": "UJ3C",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 30,
      "powerDissipationW": 210,
      "thermalResistanceCPerW": 0.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "UJ3C120080K3S: 1200V 30A 80mOhm Standard Gate Drive Cascode SiC. Manufacturer: Qorvo."
  },
  {
    "templateId": "trans_10_sct3030kl",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "Trench SiC Power MOSFET 1200V 72A",
    "subCategory": "Trench SiC Power MOSFET 1200V 72A",
    "subSubType": "1200V 72A 30mOhm High-Power Trench SiC MOSFET",
    "name": "SCT3030KL (Trench SiC Power MOSFET 1200V 72A)",
    "componentName": "SCT3030KL (Trench SiC Power MOSFET 1200V 72A)",
    "series": "SCT3",
    "libraryTier": "real",
    "manufacturer": "Rohm",
    "partNumber": "SCT3030KLGC11",
    "manufacturerPartNumber": "SCT3030KLGC11",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SCT3030KLGC11",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "SCT3030KL",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 72,
      "powerDissipationW": 333,
      "rdsOn": 0.03,
      "vgsTh": 3.2
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 72,
      "powerDissipationW": 333,
      "rdsOn": 0.03,
      "vgsTh": 3.2
    },
    "datasheetRatings": {
      "partNumber": "SCT3030KLGC11",
      "manufacturer": "Rohm",
      "series": "SCT3",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 72,
      "powerDissipationW": 333,
      "thermalResistanceCPerW": 0.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.03,
      "vgsThV": 3.2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "SCT3030KL: 1200V 72A 30mOhm High-Power Trench SiC MOSFET. Manufacturer: Rohm."
  },
  {
    "templateId": "trans_10_c3m0040120d",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "SiC Power MOSFET 1200V 60A",
    "subCategory": "SiC Power MOSFET 1200V 60A",
    "subSubType": "1200V 60A 40mOhm Gen3 C3M Silicon Carbide FET",
    "name": "C3M0040120D (SiC Power MOSFET 1200V 60A)",
    "componentName": "C3M0040120D (SiC Power MOSFET 1200V 60A)",
    "series": "C3M",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "C3M0040120D",
    "manufacturerPartNumber": "C3M0040120D",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=C3M0040120D",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "C3M0040120D",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 60,
      "powerDissipationW": 250,
      "rdsOn": 0.04,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 60,
      "powerDissipationW": 250,
      "rdsOn": 0.04,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "C3M0040120D",
      "manufacturer": "Wolfspeed",
      "series": "C3M",
      "package": "TO-247-3",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 60,
      "powerDissipationW": 250,
      "thermalResistanceCPerW": 0.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.04,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "C3M0040120D: 1200V 60A 40mOhm Gen3 C3M Silicon Carbide FET. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_10_cas300m12bm2",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Silicon Carbide Transistors",
    "subType": "All-SiC Half-Bridge Power Module",
    "subCategory": "All-SiC Half-Bridge Power Module",
    "subSubType": "1200V 300A 4.2mOhm All-SiC Dual Power Module",
    "name": "CAS300M12BM2 (All-SiC Half-Bridge Power Module)",
    "componentName": "CAS300M12BM2 (All-SiC Half-Bridge Power Module)",
    "series": "CAS3",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "CAS300M12BM2",
    "manufacturerPartNumber": "CAS300M12BM2",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CAS300M12BM2",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Module",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "CAS300M12BM2",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 300,
      "powerDissipationW": 1500,
      "rdsOn": 0.0042,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 300,
      "powerDissipationW": 1500,
      "rdsOn": 0.0042,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "CAS300M12BM2",
      "manufacturer": "Wolfspeed",
      "series": "CAS3",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "SiC",
      "maxVoltageV": 1200,
      "maxCurrentA": 300,
      "powerDissipationW": 1500,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.0042,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "CAS300M12BM2: 1200V 300A 4.2mOhm All-SiC Dual Power Module. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_11_gs66508t",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "GaN E-HEMT Top-Cool 650V 30A",
    "subCategory": "GaN E-HEMT Top-Cool 650V 30A",
    "subSubType": "650V 30A 50mOhm Top-Cooled Enhancement GaN HEMT",
    "name": "GS66508T (GaN E-HEMT Top-Cool 650V 30A)",
    "componentName": "GS66508T (GaN E-HEMT Top-Cool 650V 30A)",
    "series": "GS66",
    "libraryTier": "real",
    "manufacturer": "GaN Systems",
    "partNumber": "GS66508T",
    "manufacturerPartNumber": "GS66508T",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=GS66508T",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "GaNPX Top-Cool",
    "defaultValue": "GS66508T",
    "defaultParams": {
      "vMax": 650,
      "iMax": 30,
      "powerDissipationW": 136,
      "rdsOn": 0.05,
      "vgsTh": 1.4
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 30,
      "powerDissipationW": 136,
      "rdsOn": 0.05,
      "vgsTh": 1.4
    },
    "datasheetRatings": {
      "partNumber": "GS66508T",
      "manufacturer": "GaN Systems",
      "series": "GS66",
      "package": "GaNPX Top-Cool",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 650,
      "maxCurrentA": 30,
      "powerDissipationW": 136,
      "thermalResistanceCPerW": 1.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 1.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "GS66508T: 650V 30A 50mOhm Top-Cooled Enhancement GaN HEMT. Manufacturer: GaN Systems."
  },
  {
    "templateId": "trans_11_gs66516t",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "GaN E-HEMT Top-Cool 650V 60A",
    "subCategory": "GaN E-HEMT Top-Cool 650V 60A",
    "subSubType": "650V 60A 25mOhm Top-Cooled High-Current GaN HEMT",
    "name": "GS66516T (GaN E-HEMT Top-Cool 650V 60A)",
    "componentName": "GS66516T (GaN E-HEMT Top-Cool 650V 60A)",
    "series": "GS66",
    "libraryTier": "real",
    "manufacturer": "GaN Systems",
    "partNumber": "GS66516T",
    "manufacturerPartNumber": "GS66516T",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=GS66516T",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "GaNPX Top-Cool",
    "defaultValue": "GS66516T",
    "defaultParams": {
      "vMax": 650,
      "iMax": 60,
      "powerDissipationW": 270,
      "rdsOn": 0.025,
      "vgsTh": 1.4
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 60,
      "powerDissipationW": 270,
      "rdsOn": 0.025,
      "vgsTh": 1.4
    },
    "datasheetRatings": {
      "partNumber": "GS66516T",
      "manufacturer": "GaN Systems",
      "series": "GS66",
      "package": "GaNPX Top-Cool",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 650,
      "maxCurrentA": 60,
      "powerDissipationW": 270,
      "thermalResistanceCPerW": 0.6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.025,
      "vgsThV": 1.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "GS66516T: 650V 60A 25mOhm Top-Cooled High-Current GaN HEMT. Manufacturer: GaN Systems."
  },
  {
    "templateId": "trans_11_epc2001c",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "eGaN FET Normally-Off 100V 36A",
    "subCategory": "eGaN FET Normally-Off 100V 36A",
    "subSubType": "100V 36A 7mOhm Ultra-Fast Passivated Die eGaN FET",
    "name": "EPC2001C (eGaN FET Normally-Off 100V 36A)",
    "componentName": "EPC2001C (eGaN FET Normally-Off 100V 36A)",
    "series": "EPC2",
    "libraryTier": "real",
    "manufacturer": "EPC",
    "partNumber": "EPC2001C",
    "manufacturerPartNumber": "EPC2001C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=EPC2001C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "Passivated Die / BGA",
    "defaultValue": "EPC2001C",
    "defaultParams": {
      "vMax": 100,
      "iMax": 36,
      "powerDissipationW": 125,
      "rdsOn": 0.007,
      "vgsTh": 1.4
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 36,
      "powerDissipationW": 125,
      "rdsOn": 0.007,
      "vgsTh": 1.4
    },
    "datasheetRatings": {
      "partNumber": "EPC2001C",
      "manufacturer": "EPC",
      "series": "EPC2",
      "package": "Passivated Die / BGA",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 100,
      "maxCurrentA": 36,
      "powerDissipationW": 125,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.007,
      "vgsThV": 1.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "EPC2001C: 100V 36A 7mOhm Ultra-Fast Passivated Die eGaN FET. Manufacturer: EPC."
  },
  {
    "templateId": "trans_11_epc2045",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "eGaN FET Normally-Off 100V 16A",
    "subCategory": "eGaN FET Normally-Off 100V 16A",
    "subSubType": "100V 16A 7mOhm Generation 5 Chip-Scale eGaN FET",
    "name": "EPC2045 (eGaN FET Normally-Off 100V 16A)",
    "componentName": "EPC2045 (eGaN FET Normally-Off 100V 16A)",
    "series": "EPC2",
    "libraryTier": "real",
    "manufacturer": "EPC",
    "partNumber": "EPC2045",
    "manufacturerPartNumber": "EPC2045",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=EPC2045",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "Passivated Die / BGA",
    "defaultValue": "EPC2045",
    "defaultParams": {
      "vMax": 100,
      "iMax": 16,
      "powerDissipationW": 40,
      "rdsOn": 0.007,
      "vgsTh": 1.4
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 16,
      "powerDissipationW": 40,
      "rdsOn": 0.007,
      "vgsTh": 1.4
    },
    "datasheetRatings": {
      "partNumber": "EPC2045",
      "manufacturer": "EPC",
      "series": "EPC2",
      "package": "Passivated Die / BGA",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 100,
      "maxCurrentA": 16,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.007,
      "vgsThV": 1.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "EPC2045: 100V 16A 7mOhm Generation 5 Chip-Scale eGaN FET. Manufacturer: EPC."
  },
  {
    "templateId": "trans_11_tp65h035ws",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "GaN Cascode Power Switch 650V",
    "subCategory": "GaN Cascode Power Switch 650V",
    "subSubType": "650V 46.5A 35mOhm SuperGaN Power Cascode FET",
    "name": "TP65H035WS (GaN Cascode Power Switch 650V)",
    "componentName": "TP65H035WS (GaN Cascode Power Switch 650V)",
    "series": "TP65",
    "libraryTier": "real",
    "manufacturer": "Transphorm",
    "partNumber": "TP65H035WS",
    "manufacturerPartNumber": "TP65H035WS",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TP65H035WS",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "TP65H035WS",
    "defaultParams": {
      "vMax": 650,
      "iMax": 46.5,
      "powerDissipationW": 156,
      "rdsOn": 0.035,
      "vgsTh": 4
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 46.5,
      "powerDissipationW": 156,
      "rdsOn": 0.035,
      "vgsTh": 4
    },
    "datasheetRatings": {
      "partNumber": "TP65H035WS",
      "manufacturer": "Transphorm",
      "series": "TP65",
      "package": "TO-247-3",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 650,
      "maxCurrentA": 46.5,
      "powerDissipationW": 156,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.035,
      "vgsThV": 4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "TP65H035WS: 650V 46.5A 35mOhm SuperGaN Power Cascode FET. Manufacturer: Transphorm."
  },
  {
    "templateId": "trans_11_tp65h050ws",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "GaN Cascode Power Switch 650V 36A",
    "subCategory": "GaN Cascode Power Switch 650V 36A",
    "subSubType": "650V 36A 50mOhm Standard Gate SuperGaN Switch",
    "name": "TP65H050WS (GaN Cascode Power Switch 650V 36A)",
    "componentName": "TP65H050WS (GaN Cascode Power Switch 650V 36A)",
    "series": "TP65",
    "libraryTier": "real",
    "manufacturer": "Transphorm",
    "partNumber": "TP65H050WS",
    "manufacturerPartNumber": "TP65H050WS",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TP65H050WS",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "TP65H050WS",
    "defaultParams": {
      "vMax": 650,
      "iMax": 36,
      "powerDissipationW": 119,
      "rdsOn": 0.05,
      "vgsTh": 4
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 36,
      "powerDissipationW": 119,
      "rdsOn": 0.05,
      "vgsTh": 4
    },
    "datasheetRatings": {
      "partNumber": "TP65H050WS",
      "manufacturer": "Transphorm",
      "series": "TP65",
      "package": "TO-247-3",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 650,
      "maxCurrentA": 36,
      "powerDissipationW": 119,
      "thermalResistanceCPerW": 1.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "TP65H050WS: 650V 36A 50mOhm Standard Gate SuperGaN Switch. Manufacturer: Transphorm."
  },
  {
    "templateId": "trans_11_igt60r070d1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "CoolGaN 600V E-Mode Power Transistor",
    "subCategory": "CoolGaN 600V E-Mode Power Transistor",
    "subSubType": "600V 34A 70mOhm CoolGaN Enhancement HEMT",
    "name": "IGT60R070D1 (CoolGaN 600V E-Mode Power Transistor)",
    "componentName": "IGT60R070D1 (CoolGaN 600V E-Mode Power Transistor)",
    "series": "IGT6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IGT60R070D1E8227",
    "manufacturerPartNumber": "IGT60R070D1E8227",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IGT60R070D1E8227",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "IGT60R070D1",
    "defaultParams": {
      "vMax": 600,
      "iMax": 34,
      "powerDissipationW": 150,
      "rdsOn": 0.07,
      "vgsTh": 1.2
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 34,
      "powerDissipationW": 150,
      "rdsOn": 0.07,
      "vgsTh": 1.2
    },
    "datasheetRatings": {
      "partNumber": "IGT60R070D1E8227",
      "manufacturer": "Infineon",
      "series": "IGT6",
      "package": "SOIC-8",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 600,
      "maxCurrentA": 34,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.07,
      "vgsThV": 1.2
    },
    "pins": [
      {
        "id": "s",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "s3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "d2",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "d3",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "d4",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IGT60R070D1: 600V 34A 70mOhm CoolGaN Enhancement HEMT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_11_igo60r070d1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "CoolGaN 600V Integrated Gate Drive",
    "subCategory": "CoolGaN 600V Integrated Gate Drive",
    "subSubType": "600V 34A CoolGaN Power Stage in PG-DSO-20",
    "name": "IGO60R070D1 (CoolGaN 600V Integrated Gate Drive)",
    "componentName": "IGO60R070D1 (CoolGaN 600V Integrated Gate Drive)",
    "series": "IGO6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IGO60R070D1AUMA1",
    "manufacturerPartNumber": "IGO60R070D1AUMA1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IGO60R070D1AUMA1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-14",
    "defaultValue": "IGO60R070D1",
    "defaultParams": {
      "vMax": 600,
      "iMax": 34,
      "powerDissipationW": 150,
      "rdsOn": 0.07,
      "vgsTh": 1.2
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 34,
      "powerDissipationW": 150,
      "rdsOn": 0.07,
      "vgsTh": 1.2
    },
    "datasheetRatings": {
      "partNumber": "IGO60R070D1AUMA1",
      "manufacturer": "Infineon",
      "series": "IGO6",
      "package": "SOIC-14",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 600,
      "maxCurrentA": 34,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.07,
      "vgsThV": 1.2
    },
    "pins": [
      {
        "id": "1",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "S3",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "S_K",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "G (Gate)",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "NC1",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "NC2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "D1",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "D2",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "10",
        "name": "D3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "D4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "D5",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "D6",
        "x": 30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "D7",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "IGO60R070D1: 600V 34A CoolGaN Power Stage in PG-DSO-20. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_11_lmg5200",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "GaN Half-Bridge Power Stage 80V",
    "subCategory": "GaN Half-Bridge Power Stage 80V",
    "subSubType": "80V 10A Integrated Half-Bridge GaN Driver Stage",
    "name": "LMG5200 (GaN Half-Bridge Power Stage 80V)",
    "componentName": "LMG5200 (GaN Half-Bridge Power Stage 80V)",
    "series": "LMG5",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "LMG5200MOFT",
    "manufacturerPartNumber": "LMG5200MOFT",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=LMG5200MOFT",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "LMG5200",
    "defaultParams": {
      "vMax": 80,
      "iMax": 10,
      "powerDissipationW": 20,
      "rdsOn": 0.015,
      "vgsTh": 1.5
    },
    "electricalParameters": {
      "vMax": 80,
      "iMax": 10,
      "powerDissipationW": 20,
      "rdsOn": 0.015,
      "vgsTh": 1.5
    },
    "datasheetRatings": {
      "partNumber": "LMG5200MOFT",
      "manufacturer": "Texas Instruments",
      "series": "LMG5",
      "package": "SOIC-8",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 80,
      "maxCurrentA": 10,
      "powerDissipationW": 20,
      "thermalResistanceCPerW": 7.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.015,
      "vgsThV": 1.5
    },
    "pins": [
      {
        "id": "1",
        "name": "VIN",
        "x": -30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "2",
        "name": "GND",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "SW",
        "x": -30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "HB",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "HS",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "LI",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "HI",
        "x": 30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "VCC",
        "x": 30,
        "y": 11,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "LMG5200: 80V 10A Integrated Half-Bridge GaN Driver Stage. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_11_cgh40010f",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "RF Power GaN HEMT 28V 10W 6GHz",
    "subCategory": "RF Power GaN HEMT 28V 10W 6GHz",
    "subSubType": "28V 10W DC-6GHz Flanged RF Power GaN HEMT",
    "name": "CGH40010F (RF Power GaN HEMT 28V 10W 6GHz)",
    "componentName": "CGH40010F (RF Power GaN HEMT 28V 10W 6GHz)",
    "series": "CGH4",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "CGH40010F",
    "manufacturerPartNumber": "CGH40010F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CGH40010F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "SOT539A Flanged",
    "defaultValue": "CGH40010F",
    "defaultParams": {
      "vMax": 28,
      "iMax": 1.5,
      "powerDissipationW": 14,
      "rdsOn": 0.5,
      "vgsTh": -3
    },
    "electricalParameters": {
      "vMax": 28,
      "iMax": 1.5,
      "powerDissipationW": 14,
      "rdsOn": 0.5,
      "vgsTh": -3
    },
    "datasheetRatings": {
      "partNumber": "CGH40010F",
      "manufacturer": "Wolfspeed",
      "series": "CGH4",
      "package": "SOT539A Flanged",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 28,
      "maxCurrentA": 1.5,
      "powerDissipationW": 14,
      "thermalResistanceCPerW": 10.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.5,
      "vgsThV": -3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "CGH40010F: 28V 10W DC-6GHz Flanged RF Power GaN HEMT. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_11_cgh40025f",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "RF Power GaN HEMT 28V 25W 6GHz",
    "subCategory": "RF Power GaN HEMT 28V 25W 6GHz",
    "subSubType": "28V 25W DC-6GHz High-Efficiency RF GaN HEMT",
    "name": "CGH40025F (RF Power GaN HEMT 28V 25W 6GHz)",
    "componentName": "CGH40025F (RF Power GaN HEMT 28V 25W 6GHz)",
    "series": "CGH4",
    "libraryTier": "real",
    "manufacturer": "Wolfspeed",
    "partNumber": "CGH40025F",
    "manufacturerPartNumber": "CGH40025F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CGH40025F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "SOT539A Flanged",
    "defaultValue": "CGH40025F",
    "defaultParams": {
      "vMax": 28,
      "iMax": 3,
      "powerDissipationW": 35,
      "rdsOn": 0.25,
      "vgsTh": -3
    },
    "electricalParameters": {
      "vMax": 28,
      "iMax": 3,
      "powerDissipationW": 35,
      "rdsOn": 0.25,
      "vgsTh": -3
    },
    "datasheetRatings": {
      "partNumber": "CGH40025F",
      "manufacturer": "Wolfspeed",
      "series": "CGH4",
      "package": "SOT539A Flanged",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 28,
      "maxCurrentA": 3,
      "powerDissipationW": 35,
      "thermalResistanceCPerW": 4.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.25,
      "vgsThV": -3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "CGH40025F: 28V 25W DC-6GHz High-Efficiency RF GaN HEMT. Manufacturer: Wolfspeed."
  },
  {
    "templateId": "trans_11_ngt050n65fl2",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "Normally-Off GaN Fast Power Switch",
    "subCategory": "Normally-Off GaN Fast Power Switch",
    "subSubType": "650V 40A 50mOhm Ultra-Fast Industrial GaN Switch",
    "name": "NGT050N65FL2 (Normally-Off GaN Fast Power Switch)",
    "componentName": "NGT050N65FL2 (Normally-Off GaN Fast Power Switch)",
    "series": "NGT0",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "NGT050N65FL2",
    "manufacturerPartNumber": "NGT050N65FL2",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=NGT050N65FL2",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "NGT050N65FL2",
    "defaultParams": {
      "vMax": 650,
      "iMax": 40,
      "powerDissipationW": 125,
      "rdsOn": 0.05,
      "vgsTh": 1.5
    },
    "electricalParameters": {
      "vMax": 650,
      "iMax": 40,
      "powerDissipationW": 125,
      "rdsOn": 0.05,
      "vgsTh": 1.5
    },
    "datasheetRatings": {
      "partNumber": "NGT050N65FL2",
      "manufacturer": "Onsemi",
      "series": "NGT0",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 650,
      "maxCurrentA": 40,
      "powerDissipationW": 125,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 1.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "NGT050N65FL2: 650V 40A 50mOhm Ultra-Fast Industrial GaN Switch. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_11_epc9001",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Gallium Nitride Transistors",
    "subType": "Bidirectional Monolithic GaN HEMT",
    "subCategory": "Bidirectional Monolithic GaN HEMT",
    "subSubType": "100V 25A Dual-Gate Four-Quadrant GaN HEMT",
    "name": "EPC9001 (Bidirectional Monolithic GaN HEMT)",
    "componentName": "EPC9001 (Bidirectional Monolithic GaN HEMT)",
    "series": "EPC9",
    "libraryTier": "real",
    "manufacturer": "EPC",
    "partNumber": "EPC9001",
    "manufacturerPartNumber": "EPC9001",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=EPC9001",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "Passivated Die / BGA",
    "defaultValue": "EPC9001",
    "defaultParams": {
      "vMax": 100,
      "iMax": 25,
      "powerDissipationW": 50,
      "rdsOn": 0.01,
      "vgsTh": 1.4
    },
    "electricalParameters": {
      "vMax": 100,
      "iMax": 25,
      "powerDissipationW": 50,
      "rdsOn": 0.01,
      "vgsTh": 1.4
    },
    "datasheetRatings": {
      "partNumber": "EPC9001",
      "manufacturer": "EPC",
      "series": "EPC9",
      "package": "Passivated Die / BGA",
      "semiconductorMaterial": "GaN",
      "maxVoltageV": 100,
      "maxCurrentA": 25,
      "powerDissipationW": 50,
      "thermalResistanceCPerW": 3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.01,
      "vgsThV": 1.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "EPC9001: 100V 25A Dual-Gate Four-Quadrant GaN HEMT. Manufacturer: EPC."
  },
  {
    "templateId": "trans_12_atf_54143",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "Low-Noise Enhancement GaAs pHEMT",
    "subCategory": "Low-Noise Enhancement GaAs pHEMT",
    "subSubType": "3V 60mA 0.5-6GHz Ultra Low Noise GaAs pHEMT",
    "name": "ATF-54143 (Low-Noise Enhancement GaAs pHEMT)",
    "componentName": "ATF-54143 (Low-Noise Enhancement GaAs pHEMT)",
    "series": "ATF5",
    "libraryTier": "real",
    "manufacturer": "Broadcom",
    "partNumber": "ATF-54143-TR1G",
    "manufacturerPartNumber": "ATF-54143-TR1G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ATF-54143-TR1G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "ATF-54143",
    "defaultParams": {
      "vMax": 5,
      "iMax": 0.12,
      "powerDissipationW": 0.725,
      "idss": 0.06,
      "vgsOff": 0.5
    },
    "electricalParameters": {
      "vMax": 5,
      "iMax": 0.12,
      "powerDissipationW": 0.725,
      "idss": 0.06,
      "vgsOff": 0.5
    },
    "datasheetRatings": {
      "partNumber": "ATF-54143-TR1G",
      "manufacturer": "Broadcom",
      "series": "ATF5",
      "package": "SOT-343",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 5,
      "maxCurrentA": 0.12,
      "powerDissipationW": 0.725,
      "thermalResistanceCPerW": 206.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.06,
      "vgsOffV": 0.5
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "ATF-54143: 3V 60mA 0.5-6GHz Ultra Low Noise GaAs pHEMT. Manufacturer: Broadcom."
  },
  {
    "templateId": "trans_12_atf_34143",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "High-Linearity Low-Noise GaAs pHEMT",
    "subCategory": "High-Linearity Low-Noise GaAs pHEMT",
    "subSubType": "4V 90mA 0.45-6GHz High Dynamic Range pHEMT",
    "name": "ATF-34143 (High-Linearity Low-Noise GaAs pHEMT)",
    "componentName": "ATF-34143 (High-Linearity Low-Noise GaAs pHEMT)",
    "series": "ATF3",
    "libraryTier": "real",
    "manufacturer": "Broadcom",
    "partNumber": "ATF-34143-TR1G",
    "manufacturerPartNumber": "ATF-34143-TR1G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ATF-34143-TR1G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "ATF-34143",
    "defaultParams": {
      "vMax": 5.5,
      "iMax": 0.2,
      "powerDissipationW": 0.9,
      "idss": 0.09,
      "vgsOff": -0.6
    },
    "electricalParameters": {
      "vMax": 5.5,
      "iMax": 0.2,
      "powerDissipationW": 0.9,
      "idss": 0.09,
      "vgsOff": -0.6
    },
    "datasheetRatings": {
      "partNumber": "ATF-34143-TR1G",
      "manufacturer": "Broadcom",
      "series": "ATF3",
      "package": "SOT-343",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 5.5,
      "maxCurrentA": 0.2,
      "powerDissipationW": 0.9,
      "thermalResistanceCPerW": 166.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.09,
      "vgsOffV": -0.6
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "ATF-34143: 4V 90mA 0.45-6GHz High Dynamic Range pHEMT. Manufacturer: Broadcom."
  },
  {
    "templateId": "trans_12_ne3503m04",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "C to Ku Band Heterojunction GaAs HEMT",
    "subCategory": "C to Ku Band Heterojunction GaAs HEMT",
    "subSubType": "2V 10mA 12GHz Low-Noise Microwave GaAs HEMT",
    "name": "NE3503M04 (C to Ku Band Heterojunction GaAs HEMT)",
    "componentName": "NE3503M04 (C to Ku Band Heterojunction GaAs HEMT)",
    "series": "NE35",
    "libraryTier": "real",
    "manufacturer": "CEL",
    "partNumber": "NE3503M04-T2-A",
    "manufacturerPartNumber": "NE3503M04-T2-A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=NE3503M04-T2-A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "CMPAK-4",
    "defaultValue": "NE3503M04",
    "defaultParams": {
      "vMax": 4,
      "iMax": 0.04,
      "powerDissipationW": 0.165,
      "idss": 0.015,
      "vgsOff": -0.7
    },
    "electricalParameters": {
      "vMax": 4,
      "iMax": 0.04,
      "powerDissipationW": 0.165,
      "idss": 0.015,
      "vgsOff": -0.7
    },
    "datasheetRatings": {
      "partNumber": "NE3503M04-T2-A",
      "manufacturer": "CEL",
      "series": "NE35",
      "package": "CMPAK-4",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 4,
      "maxCurrentA": 0.04,
      "powerDissipationW": 0.165,
      "thermalResistanceCPerW": 909.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.015,
      "vgsOffV": -0.7
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "NE3503M04: 2V 10mA 12GHz Low-Noise Microwave GaAs HEMT. Manufacturer: CEL."
  },
  {
    "templateId": "trans_12_fhx35lg",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "Super-Low Noise InP HEMT Flanged",
    "subCategory": "Super-Low Noise InP HEMT Flanged",
    "subSubType": "2V 10mA 0.45dB NF Super HEMT Microwave InP",
    "name": "FHX35LG (Super-Low Noise InP HEMT Flanged)",
    "componentName": "FHX35LG (Super-Low Noise InP HEMT Flanged)",
    "series": "FHX3",
    "libraryTier": "real",
    "manufacturer": "Sumitomo",
    "partNumber": "FHX35LG",
    "manufacturerPartNumber": "FHX35LG",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FHX35LG",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "NI-1230 Flanged",
    "defaultValue": "FHX35LG",
    "defaultParams": {
      "vMax": 3.5,
      "iMax": 0.03,
      "powerDissipationW": 0.1,
      "idss": 0.01,
      "vgsOff": -0.6
    },
    "electricalParameters": {
      "vMax": 3.5,
      "iMax": 0.03,
      "powerDissipationW": 0.1,
      "idss": 0.01,
      "vgsOff": -0.6
    },
    "datasheetRatings": {
      "partNumber": "FHX35LG",
      "manufacturer": "Sumitomo",
      "series": "FHX3",
      "package": "NI-1230 Flanged",
      "semiconductorMaterial": "InP",
      "maxVoltageV": 3.5,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.01,
      "vgsOffV": -0.6
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "FHX35LG: 2V 10mA 0.45dB NF Super HEMT Microwave InP. Manufacturer: Sumitomo."
  },
  {
    "templateId": "trans_12_cfy67_08",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "Dual-Gate GaAs Microwave MESFET",
    "subCategory": "Dual-Gate GaAs Microwave MESFET",
    "subSubType": "3V 30mA Dual-Gate Mixer/AGC GaAs MESFET",
    "name": "CFY67-08 (Dual-Gate GaAs Microwave MESFET)",
    "componentName": "CFY67-08 (Dual-Gate GaAs Microwave MESFET)",
    "series": "CFY6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "CFY67-08",
    "manufacturerPartNumber": "CFY67-08",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CFY67-08",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-143",
    "defaultValue": "CFY67-08",
    "defaultParams": {
      "vMax": 6,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "idss": 0.03,
      "vgsOff": -1.2
    },
    "electricalParameters": {
      "vMax": 6,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "idss": 0.03,
      "vgsOff": -1.2
    },
    "datasheetRatings": {
      "partNumber": "CFY67-08",
      "manufacturer": "Infineon",
      "series": "CFY6",
      "package": "SOT-143",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 6,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.03,
      "vgsOffV": -1.2
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "CFY67-08: 3V 30mA Dual-Gate Mixer/AGC GaAs MESFET. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_12_tgf2021_ks",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "DC to 18GHz Discrete GaAs pHEMT",
    "subCategory": "DC to 18GHz Discrete GaAs pHEMT",
    "subSubType": "8V 200mA 1W 18GHz High-Power Discrete GaAs pHEMT",
    "name": "TGF2021-KS (DC to 18GHz Discrete GaAs pHEMT)",
    "componentName": "TGF2021-KS (DC to 18GHz Discrete GaAs pHEMT)",
    "series": "TGF2",
    "libraryTier": "real",
    "manufacturer": "Qorvo",
    "partNumber": "TGF2021-KS",
    "manufacturerPartNumber": "TGF2021-KS",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TGF2021-KS",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "TGF2021-KS",
    "defaultParams": {
      "vMax": 12,
      "iMax": 0.4,
      "powerDissipationW": 2,
      "idss": 0.2,
      "vgsOff": -1
    },
    "electricalParameters": {
      "vMax": 12,
      "iMax": 0.4,
      "powerDissipationW": 2,
      "idss": 0.2,
      "vgsOff": -1
    },
    "datasheetRatings": {
      "partNumber": "TGF2021-KS",
      "manufacturer": "Qorvo",
      "series": "TGF2",
      "package": "SOT-343",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 12,
      "maxCurrentA": 0.4,
      "powerDissipationW": 2,
      "thermalResistanceCPerW": 75,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.2,
      "vgsOffV": -1
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "TGF2021-KS: 8V 200mA 1W 18GHz High-Power Discrete GaAs pHEMT. Manufacturer: Qorvo."
  },
  {
    "templateId": "trans_12_qpd1000",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "RF GaN on SiC HEMT Transistor",
    "subCategory": "RF GaN on SiC HEMT Transistor",
    "subSubType": "50V 15W DC-4GHz High-Power GaN-on-SiC Transistor",
    "name": "QPD1000 (RF GaN on SiC HEMT Transistor)",
    "componentName": "QPD1000 (RF GaN on SiC HEMT Transistor)",
    "series": "QPD1",
    "libraryTier": "real",
    "manufacturer": "Qorvo",
    "partNumber": "QPD1000",
    "manufacturerPartNumber": "QPD1000",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=QPD1000",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "NI-1230 Flanged",
    "defaultValue": "QPD1000",
    "defaultParams": {
      "vMax": 50,
      "iMax": 1,
      "powerDissipationW": 25,
      "idss": 0.8,
      "vgsOff": -3.5
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 1,
      "powerDissipationW": 25,
      "idss": 0.8,
      "vgsOff": -3.5
    },
    "datasheetRatings": {
      "partNumber": "QPD1000",
      "manufacturer": "Qorvo",
      "series": "QPD1",
      "package": "NI-1230 Flanged",
      "semiconductorMaterial": "GaN-on-SiC",
      "maxVoltageV": 50,
      "maxCurrentA": 1,
      "powerDissipationW": 25,
      "thermalResistanceCPerW": 6,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.8,
      "vgsOffV": -3.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "QPD1000: 50V 15W DC-4GHz High-Power GaN-on-SiC Transistor. Manufacturer: Qorvo."
  },
  {
    "templateId": "trans_12_bfp740f",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "Ultra-High Speed SiGe:C Heterojunction FET",
    "subCategory": "Ultra-High Speed SiGe:C Heterojunction FET",
    "subSubType": "4V 30mA 45GHz Ultra-Low Noise SiGe:C Transistor",
    "name": "BFP740F (Ultra-High Speed SiGe:C Heterojunction FET)",
    "componentName": "BFP740F (Ultra-High Speed SiGe:C Heterojunction FET)",
    "series": "BFP7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP740FH6327",
    "manufacturerPartNumber": "BFP740FH6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP740FH6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP740F",
    "defaultParams": {
      "vMax": 4.5,
      "iMax": 0.045,
      "powerDissipationW": 0.16,
      "idss": 0.03,
      "vgsOff": 0.7
    },
    "electricalParameters": {
      "vMax": 4.5,
      "iMax": 0.045,
      "powerDissipationW": 0.16,
      "idss": 0.03,
      "vgsOff": 0.7
    },
    "datasheetRatings": {
      "partNumber": "BFP740FH6327",
      "manufacturer": "Infineon",
      "series": "BFP7",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe:C",
      "maxVoltageV": 4.5,
      "maxCurrentA": 0.045,
      "powerDissipationW": 0.16,
      "thermalResistanceCPerW": 937.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.03,
      "vgsOffV": 0.7
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "BFP740F: 4V 30mA 45GHz Ultra-Low Noise SiGe:C Transistor. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_12_bfp840esd",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Advanced Compound Semiconductor FETs",
    "subType": "SiGe:C ESD Protected RF Transistor",
    "subCategory": "SiGe:C ESD Protected RF Transistor",
    "subSubType": "2.25V 35mA 85GHz Robust ESD Protected SiGe:C",
    "name": "BFP840ESD (SiGe:C ESD Protected RF Transistor)",
    "componentName": "BFP840ESD (SiGe:C ESD Protected RF Transistor)",
    "series": "BFP8",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP840ESDH6327",
    "manufacturerPartNumber": "BFP840ESDH6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP840ESDH6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP840ESD",
    "defaultParams": {
      "vMax": 3.5,
      "iMax": 0.04,
      "powerDissipationW": 0.12,
      "idss": 0.035,
      "vgsOff": 0.7
    },
    "electricalParameters": {
      "vMax": 3.5,
      "iMax": 0.04,
      "powerDissipationW": 0.12,
      "idss": 0.035,
      "vgsOff": 0.7
    },
    "datasheetRatings": {
      "partNumber": "BFP840ESDH6327",
      "manufacturer": "Infineon",
      "series": "BFP8",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe:C",
      "maxVoltageV": 3.5,
      "maxCurrentA": 0.04,
      "powerDissipationW": 0.12,
      "thermalResistanceCPerW": 1250,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "idssA": 0.035,
      "vgsOffV": 0.7
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "BFP840ESD: 2.25V 35mA 85GHz Robust ESD Protected SiGe:C. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_13_2n3866",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "VHF/UHF Power BJT 30V 400mA",
    "subCategory": "VHF/UHF Power BJT 30V 400mA",
    "subSubType": "30V 400mA 1W 800MHz Metal Can RF BJT",
    "name": "2N3866 (VHF/UHF Power BJT 30V 400mA)",
    "componentName": "2N3866 (VHF/UHF Power BJT 30V 400mA)",
    "series": "2N38",
    "libraryTier": "real",
    "manufacturer": "Microchip",
    "partNumber": "2N3866",
    "manufacturerPartNumber": "2N3866",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N3866",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N3866",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.4,
      "powerDissipationW": 5,
      "beta": 60,
      "vceSat": 0.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.4,
      "powerDissipationW": 5,
      "beta": 60,
      "vceSat": 0.5
    },
    "datasheetRatings": {
      "partNumber": "2N3866",
      "manufacturer": "Microchip",
      "series": "2N38",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.4,
      "powerDissipationW": 5,
      "thermalResistanceCPerW": 30,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 60,
      "transitionFreqMhz": 800,
      "vceSatV": 0.5
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N3866: 30V 400mA 1W 800MHz Metal Can RF BJT. Manufacturer: Microchip."
  },
  {
    "templateId": "trans_13_2n5109",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "Low Distortion CATV / RF BJT",
    "subCategory": "Low Distortion CATV / RF BJT",
    "subSubType": "20V 400mA 1.2GHz Low-Distortion Linear RF BJT",
    "name": "2N5109 (Low Distortion CATV / RF BJT)",
    "componentName": "2N5109 (Low Distortion CATV / RF BJT)",
    "series": "2N51",
    "libraryTier": "real",
    "manufacturer": "Microsemi",
    "partNumber": "2N5109",
    "manufacturerPartNumber": "2N5109",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5109",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N5109",
    "defaultParams": {
      "vMax": 20,
      "iMax": 0.4,
      "powerDissipationW": 3.5,
      "beta": 80,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 20,
      "iMax": 0.4,
      "powerDissipationW": 3.5,
      "beta": 80,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "2N5109",
      "manufacturer": "Microsemi",
      "series": "2N51",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 20,
      "maxCurrentA": 0.4,
      "powerDissipationW": 3.5,
      "thermalResistanceCPerW": 42.9,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 80,
      "transitionFreqMhz": 1200,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2N5109: 20V 400mA 1.2GHz Low-Distortion Linear RF BJT. Manufacturer: Microsemi."
  },
  {
    "templateId": "trans_13_mrf255",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "VHF Power BJT 12.5V 30W",
    "subCategory": "VHF Power BJT 12.5V 30W",
    "subSubType": "12.5V 30W 175MHz VHF Linear Power RF BJT",
    "name": "MRF255 (VHF Power BJT 12.5V 30W)",
    "componentName": "MRF255 (VHF Power BJT 12.5V 30W)",
    "series": "MRF2",
    "libraryTier": "real",
    "manufacturer": "Motorola",
    "partNumber": "MRF255",
    "manufacturerPartNumber": "MRF255",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF255",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "MRF255",
    "defaultParams": {
      "vMax": 36,
      "iMax": 6,
      "powerDissipationW": 70,
      "beta": 30,
      "vceSat": 1.2
    },
    "electricalParameters": {
      "vMax": 36,
      "iMax": 6,
      "powerDissipationW": 70,
      "beta": 30,
      "vceSat": 1.2
    },
    "datasheetRatings": {
      "partNumber": "MRF255",
      "manufacturer": "Motorola",
      "series": "MRF2",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 36,
      "maxCurrentA": 6,
      "powerDissipationW": 70,
      "thermalResistanceCPerW": 2.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 30,
      "transitionFreqMhz": 400,
      "vceSatV": 1.2
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MRF255: 12.5V 30W 175MHz VHF Linear Power RF BJT. Manufacturer: Motorola."
  },
  {
    "templateId": "trans_13_bfr92a",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "Wideband NPN RF Transistor 5GHz",
    "subCategory": "Wideband NPN RF Transistor 5GHz",
    "subSubType": "15V 30mA 5GHz Wideband Low-Noise RF NPN",
    "name": "BFR92A (Wideband NPN RF Transistor 5GHz)",
    "componentName": "BFR92A (Wideband NPN RF Transistor 5GHz)",
    "series": "BFR9",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BFR92A,215",
    "manufacturerPartNumber": "BFR92A,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFR92A,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BFR92A",
    "defaultParams": {
      "vMax": 15,
      "iMax": 0.03,
      "powerDissipationW": 0.3,
      "beta": 90,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 15,
      "iMax": 0.03,
      "powerDissipationW": 0.3,
      "beta": 90,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BFR92A,215",
      "manufacturer": "Nexperia",
      "series": "BFR9",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 15,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 90,
      "transitionFreqMhz": 5000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFR92A: 15V 30mA 5GHz Wideband Low-Noise RF NPN. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_13_bfr93a",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "Wideband NPN RF Transistor 6GHz",
    "subCategory": "Wideband NPN RF Transistor 6GHz",
    "subSubType": "12V 50mA 6GHz Wideband High-Gain RF NPN",
    "name": "BFR93A (Wideband NPN RF Transistor 6GHz)",
    "componentName": "BFR93A (Wideband NPN RF Transistor 6GHz)",
    "series": "BFR9",
    "libraryTier": "real",
    "manufacturer": "Nexperia",
    "partNumber": "BFR93A,215",
    "manufacturerPartNumber": "BFR93A,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFR93A,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BFR93A",
    "defaultParams": {
      "vMax": 12,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 90,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 12,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 90,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BFR93A,215",
      "manufacturer": "Nexperia",
      "series": "BFR9",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 12,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 90,
      "transitionFreqMhz": 6000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFR93A: 12V 50mA 6GHz Wideband High-Gain RF NPN. Manufacturer: Nexperia."
  },
  {
    "templateId": "trans_13_bft92",
    "category25Id": "transistors",
    "type": "BJT_PNP",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "Wideband PNP RF Transistor 5GHz",
    "subCategory": "Wideband PNP RF Transistor 5GHz",
    "subSubType": "15V 30mA 5GHz Wideband Low-Noise RF PNP",
    "name": "BFT92 (Wideband PNP RF Transistor 5GHz)",
    "componentName": "BFT92 (Wideband PNP RF Transistor 5GHz)",
    "series": "BFT9",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "BFT92,215",
    "manufacturerPartNumber": "BFT92,215",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFT92,215",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_PNP Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "BFT92",
    "defaultParams": {
      "vMax": 15,
      "iMax": 0.03,
      "powerDissipationW": 0.3,
      "beta": 60,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 15,
      "iMax": 0.03,
      "powerDissipationW": 0.3,
      "beta": 60,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BFT92,215",
      "manufacturer": "NXP",
      "series": "BFT9",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 15,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 60,
      "transitionFreqMhz": 5000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_pnp",
    "description": "BFT92: 15V 30mA 5GHz Wideband Low-Noise RF PNP. Manufacturer: NXP."
  },
  {
    "templateId": "trans_13_bfp420",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "High-Speed Si BJT 25GHz",
    "subCategory": "High-Speed Si BJT 25GHz",
    "subSubType": "4.5V 60mA 25GHz Silicon BJT in SOT-343",
    "name": "BFP420 (High-Speed Si BJT 25GHz)",
    "componentName": "BFP420 (High-Speed Si BJT 25GHz)",
    "series": "BFP4",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP420H6327",
    "manufacturerPartNumber": "BFP420H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP420H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP420",
    "defaultParams": {
      "vMax": 4.5,
      "iMax": 0.06,
      "powerDissipationW": 0.21,
      "beta": 100,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 4.5,
      "iMax": 0.06,
      "powerDissipationW": 0.21,
      "beta": 100,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "BFP420H6327",
      "manufacturer": "Infineon",
      "series": "BFP4",
      "package": "SOT-343",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 4.5,
      "maxCurrentA": 0.06,
      "powerDissipationW": 0.21,
      "thermalResistanceCPerW": 714.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 25000,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFP420: 4.5V 60mA 25GHz Silicon BJT in SOT-343. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_13_2sc3356",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "UHF Low-Noise NPN Transistor 7GHz",
    "subCategory": "UHF Low-Noise NPN Transistor 7GHz",
    "subSubType": "12V 100mA 7GHz High-Frequency UHF NPN",
    "name": "2SC3356 (UHF Low-Noise NPN Transistor 7GHz)",
    "componentName": "2SC3356 (UHF Low-Noise NPN Transistor 7GHz)",
    "series": "2SC3",
    "libraryTier": "real",
    "manufacturer": "NEC",
    "partNumber": "2SC3356-T1B-A",
    "manufacturerPartNumber": "2SC3356-T1B-A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SC3356-T1B-A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "2SC3356",
    "defaultParams": {
      "vMax": 12,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 120,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 12,
      "iMax": 0.1,
      "powerDissipationW": 0.2,
      "beta": 120,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "2SC3356-T1B-A",
      "manufacturer": "NEC",
      "series": "2SC3",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 12,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 120,
      "transitionFreqMhz": 7000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "2SC3356: 12V 100mA 7GHz High-Frequency UHF NPN. Manufacturer: NEC."
  },
  {
    "templateId": "trans_13_mrf581",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Bipolar Transistors",
    "subType": "High Dynamic Range UHF BJT",
    "subCategory": "High Dynamic Range UHF BJT",
    "subSubType": "18V 200mA 5GHz High Dynamic Range BJT",
    "name": "MRF581 (High Dynamic Range UHF BJT)",
    "componentName": "MRF581 (High Dynamic Range UHF BJT)",
    "series": "MRF5",
    "libraryTier": "real",
    "manufacturer": "Motorola",
    "partNumber": "MRF581",
    "manufacturerPartNumber": "MRF581",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF581",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "MRF581",
    "defaultParams": {
      "vMax": 18,
      "iMax": 0.2,
      "powerDissipationW": 2.5,
      "beta": 75,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 18,
      "iMax": 0.2,
      "powerDissipationW": 2.5,
      "beta": 75,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "MRF581",
      "manufacturer": "Motorola",
      "series": "MRF5",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 18,
      "maxCurrentA": 0.2,
      "powerDissipationW": 2.5,
      "thermalResistanceCPerW": 60,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 75,
      "transitionFreqMhz": 5000,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MRF581: 18V 200mA 5GHz High Dynamic Range BJT. Manufacturer: Motorola."
  },
  {
    "templateId": "trans_14_bfp640",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "SiGe:C HBT 40GHz Low Noise",
    "subCategory": "SiGe:C HBT 40GHz Low Noise",
    "subSubType": "4V 50mA 40GHz SiGe:C Low-Noise RF HBT",
    "name": "BFP640 (SiGe:C HBT 40GHz Low Noise)",
    "componentName": "BFP640 (SiGe:C HBT 40GHz Low Noise)",
    "series": "BFP6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP640H6327",
    "manufacturerPartNumber": "BFP640H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP640H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP640",
    "defaultParams": {
      "vMax": 4,
      "iMax": 0.05,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.15
    },
    "electricalParameters": {
      "vMax": 4,
      "iMax": 0.05,
      "powerDissipationW": 0.2,
      "beta": 200,
      "vceSat": 0.15
    },
    "datasheetRatings": {
      "partNumber": "BFP640H6327",
      "manufacturer": "Infineon",
      "series": "BFP6",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe:C",
      "maxVoltageV": 4,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 40000,
      "vceSatV": 0.15
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFP640: 4V 50mA 40GHz SiGe:C Low-Noise RF HBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_14_bfp740",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "SiGe:C HBT 45GHz Ultra-Low Noise",
    "subCategory": "SiGe:C HBT 45GHz Ultra-Low Noise",
    "subSubType": "4V 45mA 45GHz Ultra-Low Noise Sub-0.5dB HBT",
    "name": "BFP740 (SiGe:C HBT 45GHz Ultra-Low Noise)",
    "componentName": "BFP740 (SiGe:C HBT 45GHz Ultra-Low Noise)",
    "series": "BFP7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP740H6327",
    "manufacturerPartNumber": "BFP740H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP740H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP740",
    "defaultParams": {
      "vMax": 4,
      "iMax": 0.045,
      "powerDissipationW": 0.16,
      "beta": 250,
      "vceSat": 0.15
    },
    "electricalParameters": {
      "vMax": 4,
      "iMax": 0.045,
      "powerDissipationW": 0.16,
      "beta": 250,
      "vceSat": 0.15
    },
    "datasheetRatings": {
      "partNumber": "BFP740H6327",
      "manufacturer": "Infineon",
      "series": "BFP7",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe:C",
      "maxVoltageV": 4,
      "maxCurrentA": 0.045,
      "powerDissipationW": 0.16,
      "thermalResistanceCPerW": 937.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 250,
      "transitionFreqMhz": 45000,
      "vceSatV": 0.15
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFP740: 4V 45mA 45GHz Ultra-Low Noise Sub-0.5dB HBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_14_bfp842",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "SiGe:C High-Linearity RF HBT",
    "subCategory": "SiGe:C High-Linearity RF HBT",
    "subSubType": "3.5V 40mA 60GHz High-Linearity LNA HBT",
    "name": "BFP842 (SiGe:C High-Linearity RF HBT)",
    "componentName": "BFP842 (SiGe:C High-Linearity RF HBT)",
    "series": "BFP8",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP842ESDH6327",
    "manufacturerPartNumber": "BFP842ESDH6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP842ESDH6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP842",
    "defaultParams": {
      "vMax": 3.5,
      "iMax": 0.04,
      "powerDissipationW": 0.15,
      "beta": 250,
      "vceSat": 0.15
    },
    "electricalParameters": {
      "vMax": 3.5,
      "iMax": 0.04,
      "powerDissipationW": 0.15,
      "beta": 250,
      "vceSat": 0.15
    },
    "datasheetRatings": {
      "partNumber": "BFP842ESDH6327",
      "manufacturer": "Infineon",
      "series": "BFP8",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe:C",
      "maxVoltageV": 3.5,
      "maxCurrentA": 0.04,
      "powerDissipationW": 0.15,
      "thermalResistanceCPerW": 1000,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 250,
      "transitionFreqMhz": 60000,
      "vceSatV": 0.15
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFP842: 3.5V 40mA 60GHz High-Linearity LNA HBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_14_nesg2030m04",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "SiGe HBT Medium Power 2GHz",
    "subCategory": "SiGe HBT Medium Power 2GHz",
    "subSubType": "5V 100mA 2GHz Medium-Power Driver SiGe HBT",
    "name": "NESG2030M04 (SiGe HBT Medium Power 2GHz)",
    "componentName": "NESG2030M04 (SiGe HBT Medium Power 2GHz)",
    "series": "NESG",
    "libraryTier": "real",
    "manufacturer": "CEL",
    "partNumber": "NESG2030M04-T2-A",
    "manufacturerPartNumber": "NESG2030M04-T2-A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=NESG2030M04-T2-A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "NESG2030M04",
    "defaultParams": {
      "vMax": 5,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 150,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 5,
      "iMax": 0.1,
      "powerDissipationW": 0.5,
      "beta": 150,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "NESG2030M04-T2-A",
      "manufacturer": "CEL",
      "series": "NESG",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe",
      "maxVoltageV": 5,
      "maxCurrentA": 0.1,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 150,
      "transitionFreqMhz": 14000,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "NESG2030M04: 5V 100mA 2GHz Medium-Power Driver SiGe HBT. Manufacturer: CEL."
  },
  {
    "templateId": "trans_14_hbt050",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "InGaP/GaAs High-Linearity Microwave HBT",
    "subCategory": "InGaP/GaAs High-Linearity Microwave HBT",
    "subSubType": "5V 80mA 12GHz High-Linearity InGaP Power HBT",
    "name": "HBT050 (InGaP/GaAs High-Linearity Microwave HBT)",
    "componentName": "HBT050 (InGaP/GaAs High-Linearity Microwave HBT)",
    "series": "HBT0",
    "libraryTier": "real",
    "manufacturer": "Skyworks",
    "partNumber": "HBT050-7",
    "manufacturerPartNumber": "HBT050-7",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=HBT050-7",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "HBT050",
    "defaultParams": {
      "vMax": 7,
      "iMax": 0.12,
      "powerDissipationW": 0.6,
      "beta": 100,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 7,
      "iMax": 0.12,
      "powerDissipationW": 0.6,
      "beta": 100,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "HBT050-7",
      "manufacturer": "Skyworks",
      "series": "HBT0",
      "package": "SOT-343",
      "semiconductorMaterial": "InGaP/GaAs",
      "maxVoltageV": 7,
      "maxCurrentA": 0.12,
      "powerDissipationW": 0.6,
      "thermalResistanceCPerW": 250,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 35000,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "HBT050: 5V 80mA 12GHz High-Linearity InGaP Power HBT. Manufacturer: Skyworks."
  },
  {
    "templateId": "trans_14_adl5320",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "GaAs HBT Linearity Driver",
    "subCategory": "GaAs HBT Linearity Driver",
    "subSubType": "5V 104mA 400MHz-2.7GHz 1/2W Linear Driver HBT",
    "name": "ADL5320 (GaAs HBT Linearity Driver)",
    "componentName": "ADL5320 (GaAs HBT Linearity Driver)",
    "series": "ADL5",
    "libraryTier": "real",
    "manufacturer": "Analog Devices",
    "partNumber": "ADL5320ARKZ-R7",
    "manufacturerPartNumber": "ADL5320ARKZ-R7",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ADL5320ARKZ-R7",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-89",
    "defaultValue": "ADL5320",
    "defaultParams": {
      "vMax": 5.5,
      "iMax": 0.15,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 5.5,
      "iMax": 0.15,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "ADL5320ARKZ-R7",
      "manufacturer": "Analog Devices",
      "series": "ADL5",
      "package": "SOT-89",
      "semiconductorMaterial": "GaAs",
      "maxVoltageV": 5.5,
      "maxCurrentA": 0.15,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 25000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "ADL5320: 5V 104mA 400MHz-2.7GHz 1/2W Linear Driver HBT. Manufacturer: Analog Devices."
  },
  {
    "templateId": "trans_14_mrf8p20100n",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "InP/GaAs Microwave Power HBT Flanged",
    "subCategory": "InP/GaAs Microwave Power HBT Flanged",
    "subSubType": "28V 5A 100W 2GHz High-Power Microwave HBT",
    "name": "MRF8P20100N (InP/GaAs Microwave Power HBT Flanged)",
    "componentName": "MRF8P20100N (InP/GaAs Microwave Power HBT Flanged)",
    "series": "MRF8",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "MRF8P20100N",
    "manufacturerPartNumber": "MRF8P20100N",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF8P20100N",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "NI-1230 Flanged",
    "defaultValue": "MRF8P20100N",
    "defaultParams": {
      "vMax": 32,
      "iMax": 6,
      "powerDissipationW": 150,
      "beta": 50,
      "vceSat": 0.8
    },
    "electricalParameters": {
      "vMax": 32,
      "iMax": 6,
      "powerDissipationW": 150,
      "beta": 50,
      "vceSat": 0.8
    },
    "datasheetRatings": {
      "partNumber": "MRF8P20100N",
      "manufacturer": "NXP",
      "series": "MRF8",
      "package": "NI-1230 Flanged",
      "semiconductorMaterial": "InP/GaAs",
      "maxVoltageV": 32,
      "maxCurrentA": 6,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 15000,
      "vceSatV": 0.8
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "MRF8P20100N: 28V 5A 100W 2GHz High-Power Microwave HBT. Manufacturer: NXP."
  },
  {
    "templateId": "trans_14_rfh010",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "InGaP Microwave Power Transistor",
    "subCategory": "InGaP Microwave Power Transistor",
    "subSubType": "8V 500mA 2W 6GHz InGaP Microwave Power BJT",
    "name": "RFH010 (InGaP Microwave Power Transistor)",
    "componentName": "RFH010 (InGaP Microwave Power Transistor)",
    "series": "RFH0",
    "libraryTier": "real",
    "manufacturer": "Qorvo",
    "partNumber": "RFH010-TR",
    "manufacturerPartNumber": "RFH010-TR",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=RFH010-TR",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-89",
    "defaultValue": "RFH010",
    "defaultParams": {
      "vMax": 10,
      "iMax": 0.8,
      "powerDissipationW": 4,
      "beta": 80,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 10,
      "iMax": 0.8,
      "powerDissipationW": 4,
      "beta": 80,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "RFH010-TR",
      "manufacturer": "Qorvo",
      "series": "RFH0",
      "package": "SOT-89",
      "semiconductorMaterial": "InGaP",
      "maxVoltageV": 10,
      "maxCurrentA": 0.8,
      "powerDissipationW": 4,
      "thermalResistanceCPerW": 37.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 80,
      "transitionFreqMhz": 30000,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "b",
        "name": "B (Base)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "RFH010: 8V 500mA 2W 6GHz InGaP Microwave Power BJT. Manufacturer: Qorvo."
  },
  {
    "templateId": "trans_14_bfp620",
    "category25Id": "transistors",
    "type": "BJT_NPN",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Heterojunction Bipolar Transistors (HBT)",
    "subType": "Low-Noise 65GHz SiGe HBT",
    "subCategory": "Low-Noise 65GHz SiGe HBT",
    "subSubType": "3.5V 30mA 65GHz High-Frequency LNA HBT",
    "name": "BFP620 (Low-Noise 65GHz SiGe HBT)",
    "componentName": "BFP620 (Low-Noise 65GHz SiGe HBT)",
    "series": "BFP6",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "BFP620H6327",
    "manufacturerPartNumber": "BFP620H6327",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BFP620H6327",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "BJT_NPN Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-343",
    "defaultValue": "BFP620",
    "defaultParams": {
      "vMax": 3.5,
      "iMax": 0.03,
      "powerDissipationW": 0.1,
      "beta": 180,
      "vceSat": 0.15
    },
    "electricalParameters": {
      "vMax": 3.5,
      "iMax": 0.03,
      "powerDissipationW": 0.1,
      "beta": 180,
      "vceSat": 0.15
    },
    "datasheetRatings": {
      "partNumber": "BFP620H6327",
      "manufacturer": "Infineon",
      "series": "BFP6",
      "package": "SOT-343",
      "semiconductorMaterial": "SiGe",
      "maxVoltageV": 3.5,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 180,
      "transitionFreqMhz": 65000,
      "vceSatV": 0.15
    },
    "pins": [
      {
        "id": "1",
        "name": "B/IN",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "E/GND1",
        "x": -30,
        "y": -13,
        "pinType": "power"
      },
      {
        "id": "3",
        "name": "C/OUT",
        "x": 30,
        "y": -25,
        "pinType": "output"
      },
      {
        "id": "4",
        "name": "E/GND2",
        "x": 30,
        "y": -13,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "bjt_npn",
    "description": "BFP620: 3.5V 30mA 65GHz High-Frequency LNA HBT. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_15_mrfe6vp61k25h",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "50V 1250W CW LDMOS Transistor",
    "subCategory": "50V 1250W CW LDMOS Transistor",
    "subSubType": "50V 1250W 1.8-600MHz High-Power RF LDMOS",
    "name": "MRFE6VP61K25H (50V 1250W CW LDMOS Transistor)",
    "componentName": "MRFE6VP61K25H (50V 1250W CW LDMOS Transistor)",
    "series": "MRFE",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "MRFE6VP61K25HR6",
    "manufacturerPartNumber": "MRFE6VP61K25HR6",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRFE6VP61K25HR6",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "NI-1230 Flanged",
    "defaultValue": "MRFE6VP61K25H",
    "defaultParams": {
      "vMax": 50,
      "iMax": 40,
      "powerDissipationW": 1900,
      "rdsOn": 0.05,
      "vgsTh": 2.2
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 40,
      "powerDissipationW": 1900,
      "rdsOn": 0.05,
      "vgsTh": 2.2
    },
    "datasheetRatings": {
      "partNumber": "MRFE6VP61K25HR6",
      "manufacturer": "NXP",
      "series": "MRFE",
      "package": "NI-1230 Flanged",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 40,
      "powerDissipationW": 1900,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 2.2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MRFE6VP61K25H: 50V 1250W 1.8-600MHz High-Power RF LDMOS. Manufacturer: NXP."
  },
  {
    "templateId": "trans_15_blf188xr",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "50V 1400W eXtremely Rugged LDMOS",
    "subCategory": "50V 1400W eXtremely Rugged LDMOS",
    "subSubType": "50V 1400W HF-600MHz High-Ruggedness RF LDMOS",
    "name": "BLF188XR (50V 1400W eXtremely Rugged LDMOS)",
    "componentName": "BLF188XR (50V 1400W eXtremely Rugged LDMOS)",
    "series": "BLF1",
    "libraryTier": "real",
    "manufacturer": "Ampleon",
    "partNumber": "BLF188XRU",
    "manufacturerPartNumber": "BLF188XRU",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BLF188XRU",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "SOT539A Flanged",
    "defaultValue": "BLF188XR",
    "defaultParams": {
      "vMax": 50,
      "iMax": 45,
      "powerDissipationW": 2000,
      "rdsOn": 0.045,
      "vgsTh": 2.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 45,
      "powerDissipationW": 2000,
      "rdsOn": 0.045,
      "vgsTh": 2.1
    },
    "datasheetRatings": {
      "partNumber": "BLF188XRU",
      "manufacturer": "Ampleon",
      "series": "BLF1",
      "package": "SOT539A Flanged",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 45,
      "powerDissipationW": 2000,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.045,
      "vgsThV": 2.1
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BLF188XR: 50V 1400W HF-600MHz High-Ruggedness RF LDMOS. Manufacturer: Ampleon."
  },
  {
    "templateId": "trans_15_mrf101an",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "50V 100W RF LDMOS TO-220-3",
    "subCategory": "50V 100W RF LDMOS TO-220-3",
    "subSubType": "50V 100W 1-250MHz Linear RF Power LDMOS",
    "name": "MRF101AN (50V 100W RF LDMOS TO-220-3)",
    "componentName": "MRF101AN (50V 100W RF LDMOS TO-220-3)",
    "series": "MRF1",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "MRF101AN",
    "manufacturerPartNumber": "MRF101AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF101AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "MRF101AN",
    "defaultParams": {
      "vMax": 50,
      "iMax": 4,
      "powerDissipationW": 180,
      "rdsOn": 0.25,
      "vgsTh": 2.4
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 4,
      "powerDissipationW": 180,
      "rdsOn": 0.25,
      "vgsTh": 2.4
    },
    "datasheetRatings": {
      "partNumber": "MRF101AN",
      "manufacturer": "NXP",
      "series": "MRF1",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 4,
      "powerDissipationW": 180,
      "thermalResistanceCPerW": 0.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.25,
      "vgsThV": 2.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MRF101AN: 50V 100W 1-250MHz Linear RF Power LDMOS. Manufacturer: NXP."
  },
  {
    "templateId": "trans_15_mrf300an",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "50V 300W RF LDMOS TO-247-3",
    "subCategory": "50V 300W RF LDMOS TO-247-3",
    "subSubType": "50V 300W 1.8-250MHz High-Power TO-247 LDMOS",
    "name": "MRF300AN (50V 300W RF LDMOS TO-247-3)",
    "componentName": "MRF300AN (50V 300W RF LDMOS TO-247-3)",
    "series": "MRF3",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "MRF300AN",
    "manufacturerPartNumber": "MRF300AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF300AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-247-3",
    "defaultValue": "MRF300AN",
    "defaultParams": {
      "vMax": 50,
      "iMax": 10,
      "powerDissipationW": 450,
      "rdsOn": 0.12,
      "vgsTh": 2.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 10,
      "powerDissipationW": 450,
      "rdsOn": 0.12,
      "vgsTh": 2.3
    },
    "datasheetRatings": {
      "partNumber": "MRF300AN",
      "manufacturer": "NXP",
      "series": "MRF3",
      "package": "TO-247-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 10,
      "powerDissipationW": 450,
      "thermalResistanceCPerW": 0.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.12,
      "vgsThV": 2.3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MRF300AN: 50V 300W 1.8-250MHz High-Power TO-247 LDMOS. Manufacturer: NXP."
  },
  {
    "templateId": "trans_15_blf578",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "50V 1200W Broadcast LDMOS Transistor",
    "subCategory": "50V 1200W Broadcast LDMOS Transistor",
    "subSubType": "50V 1200W 10-500MHz FM/VHF Broadcast LDMOS",
    "name": "BLF578 (50V 1200W Broadcast LDMOS Transistor)",
    "componentName": "BLF578 (50V 1200W Broadcast LDMOS Transistor)",
    "series": "BLF5",
    "libraryTier": "real",
    "manufacturer": "Ampleon",
    "partNumber": "BLF578",
    "manufacturerPartNumber": "BLF578",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BLF578",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "SOT539A Flanged",
    "defaultValue": "BLF578",
    "defaultParams": {
      "vMax": 50,
      "iMax": 40,
      "powerDissipationW": 1800,
      "rdsOn": 0.05,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 40,
      "powerDissipationW": 1800,
      "rdsOn": 0.05,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "BLF578",
      "manufacturer": "Ampleon",
      "series": "BLF5",
      "package": "SOT539A Flanged",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 40,
      "powerDissipationW": 1800,
      "thermalResistanceCPerW": 0.1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BLF578: 50V 1200W 10-500MHz FM/VHF Broadcast LDMOS. Manufacturer: Ampleon."
  },
  {
    "templateId": "trans_15_rd16hhf1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "12.5V 16W HF PA MOSFET TO-220",
    "subCategory": "12.5V 16W HF PA MOSFET TO-220",
    "subSubType": "12.5V 16W 30MHz HF Mobile Radio Power MOSFET",
    "name": "RD16HHF1 (12.5V 16W HF PA MOSFET TO-220)",
    "componentName": "RD16HHF1 (12.5V 16W HF PA MOSFET TO-220)",
    "series": "RD16",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "RD16HHF1-501",
    "manufacturerPartNumber": "RD16HHF1-501",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=RD16HHF1-501",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "RD16HHF1",
    "defaultParams": {
      "vMax": 30,
      "iMax": 4,
      "powerDissipationW": 40,
      "rdsOn": 0.2,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 4,
      "powerDissipationW": 40,
      "rdsOn": 0.2,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "RD16HHF1-501",
      "manufacturer": "Mitsubishi",
      "series": "RD16",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 4,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.2,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "RD16HHF1: 12.5V 16W 30MHz HF Mobile Radio Power MOSFET. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_15_rd06hhf1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "12.5V 6W HF Driver MOSFET TO-220",
    "subCategory": "12.5V 6W HF Driver MOSFET TO-220",
    "subSubType": "12.5V 6W 30MHz HF Radio Driver MOSFET",
    "name": "RD06HHF1 (12.5V 6W HF Driver MOSFET TO-220)",
    "componentName": "RD06HHF1 (12.5V 6W HF Driver MOSFET TO-220)",
    "series": "RD06",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "RD06HHF1-501",
    "manufacturerPartNumber": "RD06HHF1-501",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=RD06HHF1-501",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "RD06HHF1",
    "defaultParams": {
      "vMax": 30,
      "iMax": 2,
      "powerDissipationW": 20,
      "rdsOn": 0.4,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 2,
      "powerDissipationW": 20,
      "rdsOn": 0.4,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "RD06HHF1-501",
      "manufacturer": "Mitsubishi",
      "series": "RD06",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 2,
      "powerDissipationW": 20,
      "thermalResistanceCPerW": 7.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.4,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "RD06HHF1: 12.5V 6W 30MHz HF Radio Driver MOSFET. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_15_rd70hvf1",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "12.5V 70W VHF Power MOSFET TO-220",
    "subCategory": "12.5V 70W VHF Power MOSFET TO-220",
    "subSubType": "12.5V 70W 175MHz VHF High-Power Radio MOSFET",
    "name": "RD70HVF1 (12.5V 70W VHF Power MOSFET TO-220)",
    "componentName": "RD70HVF1 (12.5V 70W VHF Power MOSFET TO-220)",
    "series": "RD70",
    "libraryTier": "real",
    "manufacturer": "Mitsubishi",
    "partNumber": "RD70HVF1-501",
    "manufacturerPartNumber": "RD70HVF1-501",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=RD70HVF1-501",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "RD70HVF1",
    "defaultParams": {
      "vMax": 30,
      "iMax": 10,
      "powerDissipationW": 100,
      "rdsOn": 0.08,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 10,
      "powerDissipationW": 100,
      "rdsOn": 0.08,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "RD70HVF1-501",
      "manufacturer": "Mitsubishi",
      "series": "RD70",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 10,
      "powerDissipationW": 100,
      "thermalResistanceCPerW": 1.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.08,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "RD70HVF1: 12.5V 70W 175MHz VHF High-Power Radio MOSFET. Manufacturer: Mitsubishi."
  },
  {
    "templateId": "trans_15_mrf1550n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "12.5V 50W VHF/UHF LDMOS Transistor",
    "subCategory": "12.5V 50W VHF/UHF LDMOS Transistor",
    "subSubType": "12.5V 50W 136-174MHz Mobile LDMOS Transistor",
    "name": "MRF1550N (12.5V 50W VHF/UHF LDMOS Transistor)",
    "componentName": "MRF1550N (12.5V 50W VHF/UHF LDMOS Transistor)",
    "series": "MRF1",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "MRF1550NT1",
    "manufacturerPartNumber": "MRF1550NT1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF1550NT1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "MRF1550N",
    "defaultParams": {
      "vMax": 30,
      "iMax": 8,
      "powerDissipationW": 125,
      "rdsOn": 0.1,
      "vgsTh": 2.4
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 8,
      "powerDissipationW": 125,
      "rdsOn": 0.1,
      "vgsTh": 2.4
    },
    "datasheetRatings": {
      "partNumber": "MRF1550NT1",
      "manufacturer": "NXP",
      "series": "MRF1",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 8,
      "powerDissipationW": 125,
      "thermalResistanceCPerW": 1.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.1,
      "vgsThV": 2.4
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MRF1550N: 12.5V 50W 136-174MHz Mobile LDMOS Transistor. Manufacturer: NXP."
  },
  {
    "templateId": "trans_15_aft09ms015n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "7.5V 15W 700-1000MHz LDMOS",
    "subCategory": "7.5V 15W 700-1000MHz LDMOS",
    "subSubType": "7.5V 15W Two-Way Radio Power LDMOS",
    "name": "AFT09MS015N (7.5V 15W 700-1000MHz LDMOS)",
    "componentName": "AFT09MS015N (7.5V 15W 700-1000MHz LDMOS)",
    "series": "AFT0",
    "libraryTier": "real",
    "manufacturer": "NXP",
    "partNumber": "AFT09MS015NT1",
    "manufacturerPartNumber": "AFT09MS015NT1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=AFT09MS015NT1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "AFT09MS015N",
    "defaultParams": {
      "vMax": 25,
      "iMax": 3.5,
      "powerDissipationW": 45,
      "rdsOn": 0.3,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 3.5,
      "powerDissipationW": 45,
      "rdsOn": 0.3,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "AFT09MS015NT1",
      "manufacturer": "NXP",
      "series": "AFT0",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 3.5,
      "powerDissipationW": 45,
      "thermalResistanceCPerW": 3.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.3,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "AFT09MS015N: 7.5V 15W Two-Way Radio Power LDMOS. Manufacturer: NXP."
  },
  {
    "templateId": "trans_15_mw6s010n",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "28V 10W 1.9GHz Cellular LDMOS",
    "subCategory": "28V 10W 1.9GHz Cellular LDMOS",
    "subSubType": "28V 10W 1930-1990MHz Base Station LDMOS",
    "name": "MW6S010N (28V 10W 1.9GHz Cellular LDMOS)",
    "componentName": "MW6S010N (28V 10W 1.9GHz Cellular LDMOS)",
    "series": "MW6S",
    "libraryTier": "real",
    "manufacturer": "Freescale",
    "partNumber": "MW6S010NT1",
    "manufacturerPartNumber": "MW6S010NT1",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MW6S010NT1",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "MW6S010N",
    "defaultParams": {
      "vMax": 65,
      "iMax": 2,
      "powerDissipationW": 40,
      "rdsOn": 0.5,
      "vgsTh": 2.5
    },
    "electricalParameters": {
      "vMax": 65,
      "iMax": 2,
      "powerDissipationW": 40,
      "rdsOn": 0.5,
      "vgsTh": 2.5
    },
    "datasheetRatings": {
      "partNumber": "MW6S010NT1",
      "manufacturer": "Freescale",
      "series": "MW6S",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 65,
      "maxCurrentA": 2,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.5,
      "vgsThV": 2.5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MW6S010N: 28V 10W 1930-1990MHz Base Station LDMOS. Manufacturer: Freescale."
  },
  {
    "templateId": "trans_15_blf245",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "28V 30W HF/VHF DMOS Transistor",
    "subCategory": "28V 30W HF/VHF DMOS Transistor",
    "subSubType": "28V 30W HF/VHF Push-Pull DMOS Transistor",
    "name": "BLF245 (28V 30W HF/VHF DMOS Transistor)",
    "componentName": "BLF245 (28V 30W HF/VHF DMOS Transistor)",
    "series": "BLF2",
    "libraryTier": "real",
    "manufacturer": "Philips",
    "partNumber": "BLF245",
    "manufacturerPartNumber": "BLF245",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BLF245",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "DPAK (TO-252)",
    "defaultValue": "BLF245",
    "defaultParams": {
      "vMax": 65,
      "iMax": 5,
      "powerDissipationW": 68,
      "rdsOn": 0.3,
      "vgsTh": 3
    },
    "electricalParameters": {
      "vMax": 65,
      "iMax": 5,
      "powerDissipationW": 68,
      "rdsOn": 0.3,
      "vgsTh": 3
    },
    "datasheetRatings": {
      "partNumber": "BLF245",
      "manufacturer": "Philips",
      "series": "BLF2",
      "package": "DPAK (TO-252)",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 65,
      "maxCurrentA": 5,
      "powerDissipationW": 68,
      "thermalResistanceCPerW": 2.2,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.3,
      "vgsThV": 3
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "BLF245: 28V 30W HF/VHF Push-Pull DMOS Transistor. Manufacturer: Philips."
  },
  {
    "templateId": "trans_15_mrf136",
    "category25Id": "transistors",
    "type": "MOSFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "RF Field Effect Transistors",
    "subType": "28V 15W VHF Power MOSFET TO-220",
    "subCategory": "28V 15W VHF Power MOSFET TO-220",
    "subSubType": "28V 15W 150MHz VHF Class-A/C Power MOSFET",
    "name": "MRF136 (28V 15W VHF Power MOSFET TO-220)",
    "componentName": "MRF136 (28V 15W VHF Power MOSFET TO-220)",
    "series": "MRF1",
    "libraryTier": "real",
    "manufacturer": "Motorola",
    "partNumber": "MRF136",
    "manufacturerPartNumber": "MRF136",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MRF136",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "MOSFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-220-3",
    "defaultValue": "MRF136",
    "defaultParams": {
      "vMax": 65,
      "iMax": 3,
      "powerDissipationW": 40,
      "rdsOn": 0.6,
      "vgsTh": 2.8
    },
    "electricalParameters": {
      "vMax": 65,
      "iMax": 3,
      "powerDissipationW": 40,
      "rdsOn": 0.6,
      "vgsTh": 2.8
    },
    "datasheetRatings": {
      "partNumber": "MRF136",
      "manufacturer": "Motorola",
      "series": "MRF1",
      "package": "TO-220-3",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 65,
      "maxCurrentA": 3,
      "powerDissipationW": 40,
      "thermalResistanceCPerW": 3.8,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.6,
      "vgsThV": 2.8
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "mosfet_n",
    "description": "MRF136: 28V 15W 150MHz VHF Class-A/C Power MOSFET. Manufacturer: Motorola."
  },
  {
    "templateId": "trans_16_2n2646",
    "category25Id": "transistors",
    "type": "UJT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Unijunction Transistors",
    "subType": "Silicon Unijunction Transistor (UJT)",
    "subCategory": "Silicon Unijunction Transistor (UJT)",
    "subSubType": "30V 50mA Classic Relaxation Oscillator UJT",
    "name": "2N2646 (Silicon Unijunction Transistor (UJT))",
    "componentName": "2N2646 (Silicon Unijunction Transistor (UJT))",
    "series": "2N26",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "2N2646",
    "manufacturerPartNumber": "2N2646",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N2646",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "UJT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N2646",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "2N2646",
      "manufacturer": "Central Semi",
      "series": "2N26",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 1,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "b2",
        "name": "B2 (Base 2)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "b1",
        "name": "B1 (Base 1)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "ujt",
    "description": "2N2646: 30V 50mA Classic Relaxation Oscillator UJT. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_16_2n2647",
    "category25Id": "transistors",
    "type": "UJT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Unijunction Transistors",
    "subType": "Low-Leakage Silicon UJT",
    "subCategory": "Low-Leakage Silicon UJT",
    "subSubType": "30V 50mA Low-Leakage Precision Timing UJT",
    "name": "2N2647 (Low-Leakage Silicon UJT)",
    "componentName": "2N2647 (Low-Leakage Silicon UJT)",
    "series": "2N26",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "2N2647",
    "manufacturerPartNumber": "2N2647",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N2647",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "UJT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "2N2647",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "2N2647",
      "manufacturer": "Central Semi",
      "series": "2N26",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 1,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "b2",
        "name": "B2 (Base 2)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "b1",
        "name": "B1 (Base 1)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "ujt",
    "description": "2N2647: 30V 50mA Low-Leakage Precision Timing UJT. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_16_2n4870",
    "category25Id": "transistors",
    "type": "UJT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Unijunction Transistors",
    "subType": "Industrial Plastic Unijunction Transistor",
    "subCategory": "Industrial Plastic Unijunction Transistor",
    "subSubType": "30V 50mA Industrial Pulse Trigger UJT",
    "name": "2N4870 (Industrial Plastic Unijunction Transistor)",
    "componentName": "2N4870 (Industrial Plastic Unijunction Transistor)",
    "series": "2N48",
    "libraryTier": "real",
    "manufacturer": "Motorola",
    "partNumber": "2N4870",
    "manufacturerPartNumber": "2N4870",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N4870",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "UJT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N4870",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 2
    },
    "datasheetRatings": {
      "partNumber": "2N4870",
      "manufacturer": "Motorola",
      "series": "2N48",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 1,
      "vceSatV": 2
    },
    "pins": [
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": -25,
        "y": 0,
        "pinType": "input"
      },
      {
        "id": "b2",
        "name": "B2 (Base 2)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "b1",
        "name": "B1 (Base 1)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "ujt",
    "description": "2N4870: 30V 50mA Industrial Pulse Trigger UJT. Manufacturer: Motorola."
  },
  {
    "templateId": "trans_16_2n6027",
    "category25Id": "transistors",
    "type": "PUT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Unijunction Transistors",
    "subType": "Programmable Unijunction Transistor (PUT)",
    "subCategory": "Programmable Unijunction Transistor (PUT)",
    "subSubType": "40V 150mA Programmable Threshold Trigger PUT",
    "name": "2N6027 (Programmable Unijunction Transistor (PUT))",
    "componentName": "2N6027 (Programmable Unijunction Transistor (PUT))",
    "series": "2N60",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N6027G",
    "manufacturerPartNumber": "2N6027G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N6027G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PUT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N6027",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.15,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.15,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "2N6027G",
      "manufacturer": "Onsemi",
      "series": "2N60",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 1,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "a",
        "name": "A (Anode)",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": 0,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "k",
        "name": "K (Cathode)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "put",
    "description": "2N6027: 40V 150mA Programmable Threshold Trigger PUT. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_17_2n6028",
    "category25Id": "transistors",
    "type": "PUT",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special Negative-Resistance Devices",
    "subType": "High-Sensitivity Programmable UJT (PUT)",
    "subCategory": "High-Sensitivity Programmable UJT (PUT)",
    "subSubType": "40V 150mA High-Sensitivity Precision PUT",
    "name": "2N6028 (High-Sensitivity Programmable UJT (PUT))",
    "componentName": "2N6028 (High-Sensitivity Programmable UJT (PUT))",
    "series": "2N60",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "2N6028G",
    "manufacturerPartNumber": "2N6028G",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N6028G",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PUT Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N6028",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.15,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 1.5
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.15,
      "powerDissipationW": 0.3,
      "beta": 10,
      "vceSat": 1.5
    },
    "datasheetRatings": {
      "partNumber": "2N6028G",
      "manufacturer": "Onsemi",
      "series": "2N60",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.3,
      "thermalResistanceCPerW": 500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 1,
      "vceSatV": 1.5
    },
    "pins": [
      {
        "id": "a",
        "name": "A (Anode)",
        "x": -25,
        "y": 0,
        "pinType": "passive"
      },
      {
        "id": "g",
        "name": "G (Gate)",
        "x": 0,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "k",
        "name": "K (Cathode)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "put",
    "description": "2N6028: 40V 150mA High-Sensitivity Precision PUT. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_17_2sk180",
    "category25Id": "transistors",
    "type": "JFET_N",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special Negative-Resistance Devices",
    "subType": "Static Induction Transistor (SIT)",
    "subCategory": "Static Induction Transistor (SIT)",
    "subSubType": "600V 8A High-Power Audio Triode SIT TO-3",
    "name": "2SK180 (Static Induction Transistor (SIT))",
    "componentName": "2SK180 (Static Induction Transistor (SIT))",
    "series": "2SK1",
    "libraryTier": "real",
    "manufacturer": "Yamaha / Tokin",
    "partNumber": "2SK180",
    "manufacturerPartNumber": "2SK180",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2SK180",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "JFET_N Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-3 Metal Diamond",
    "defaultValue": "2SK180",
    "defaultParams": {
      "vMax": 600,
      "iMax": 8,
      "powerDissipationW": 100,
      "beta": 5,
      "vceSat": 5
    },
    "electricalParameters": {
      "vMax": 600,
      "iMax": 8,
      "powerDissipationW": 100,
      "beta": 5,
      "vceSat": 5
    },
    "datasheetRatings": {
      "partNumber": "2SK180",
      "manufacturer": "Yamaha / Tokin",
      "series": "2SK1",
      "package": "TO-3 Metal Diamond",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 600,
      "maxCurrentA": 8,
      "powerDissipationW": 100,
      "thermalResistanceCPerW": 1.5,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 5,
      "transitionFreqMhz": 50,
      "vceSatV": 5
    },
    "pins": [
      {
        "id": "g",
        "name": "G (Gate)",
        "x": -25,
        "y": 10,
        "pinType": "input"
      },
      {
        "id": "d",
        "name": "D (Drain)",
        "x": 15,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "s",
        "name": "S (Source)",
        "x": 15,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "jfet_n",
    "description": "2SK180: 600V 8A High-Power Audio Triode SIT TO-3. Manufacturer: Yamaha / Tokin."
  },
  {
    "templateId": "trans_17_k180s",
    "category25Id": "transistors",
    "type": "TRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Special Negative-Resistance Devices",
    "subType": "Static Induction Thyristor (SITh)",
    "subCategory": "Static Induction Thyristor (SITh)",
    "subSubType": "1200V 20A Field-Controlled Negative Resistance SITh",
    "name": "K180S (Static Induction Thyristor (SITh))",
    "componentName": "K180S (Static Induction Thyristor (SITh))",
    "series": "K18",
    "libraryTier": "real",
    "manufacturer": "Tokin",
    "partNumber": "K180S",
    "manufacturerPartNumber": "K180S",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=K180S",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "Chassis",
    "mountingType": "Chassis",
    "footprint": "Dual-IGBT-Module",
    "defaultValue": "K180S",
    "defaultParams": {
      "vMax": 1200,
      "iMax": 20,
      "powerDissipationW": 150,
      "beta": 10,
      "vceSat": 3
    },
    "electricalParameters": {
      "vMax": 1200,
      "iMax": 20,
      "powerDissipationW": 150,
      "beta": 10,
      "vceSat": 3
    },
    "datasheetRatings": {
      "partNumber": "K180S",
      "manufacturer": "Tokin",
      "series": "K18",
      "package": "Dual-IGBT-Module",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 1200,
      "maxCurrentA": 20,
      "powerDissipationW": 150,
      "thermalResistanceCPerW": 1,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 10,
      "transitionFreqMhz": 10,
      "vceSatV": 3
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
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "3",
        "x": 25,
        "y": 0,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor",
    "description": "K180S: 1200V 20A Field-Controlled Negative Resistance SITh. Manufacturer: Tokin."
  },
  {
    "templateId": "trans_18_l_932p3c",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "THT 3mm NPN Phototransistor",
    "subCategory": "THT 3mm NPN Phototransistor",
    "subSubType": "30V 20mA 3mm Clear Dome Silicon Phototransistor",
    "name": "L-932P3C (THT 3mm NPN Phototransistor)",
    "componentName": "L-932P3C (THT 3mm NPN Phototransistor)",
    "series": "L93",
    "libraryTier": "real",
    "manufacturer": "Kingbright",
    "partNumber": "L-932P3C",
    "manufacturerPartNumber": "L-932P3C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=L-932P3C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "THT-3MM-DOME",
    "defaultValue": "L-932P3C",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "L-932P3C",
      "manufacturer": "Kingbright",
      "series": "L93",
      "package": "THT-3MM-DOME",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 1,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "L-932P3C: 30V 20mA 3mm Clear Dome Silicon Phototransistor. Manufacturer: Kingbright."
  },
  {
    "templateId": "trans_18_l_53p3c",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "THT 5mm NPN Phototransistor",
    "subCategory": "THT 5mm NPN Phototransistor",
    "subSubType": "30V 20mA 5mm Water Clear Dome Phototransistor",
    "name": "L-53P3C (THT 5mm NPN Phototransistor)",
    "componentName": "L-53P3C (THT 5mm NPN Phototransistor)",
    "series": "L53",
    "libraryTier": "real",
    "manufacturer": "Kingbright",
    "partNumber": "L-53P3C",
    "manufacturerPartNumber": "L-53P3C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=L-53P3C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "THT-5MM-DOME",
    "defaultValue": "L-53P3C",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 250,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 250,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "L-53P3C",
      "manufacturer": "Kingbright",
      "series": "L53",
      "package": "THT-5MM-DOME",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 250,
      "transitionFreqMhz": 1,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "L-53P3C: 30V 20mA 5mm Water Clear Dome Phototransistor. Manufacturer: Kingbright."
  },
  {
    "templateId": "trans_18_bpw85",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "NPN Silicon Phototransistor 3mm",
    "subCategory": "NPN Silicon Phototransistor 3mm",
    "subSubType": "70V 50mA High-Speed Plastic Package Phototransistor",
    "name": "BPW85 (NPN Silicon Phototransistor 3mm)",
    "componentName": "BPW85 (NPN Silicon Phototransistor 3mm)",
    "series": "BPW8",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "BPW85",
    "manufacturerPartNumber": "BPW85",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BPW85",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "THT-3MM-DOME",
    "defaultValue": "BPW85",
    "defaultParams": {
      "vMax": 70,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 70,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BPW85",
      "manufacturer": "Vishay",
      "series": "BPW8",
      "package": "THT-3MM-DOME",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 70,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 2,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "BPW85: 70V 50mA High-Speed Plastic Package Phototransistor. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_18_bpw77na",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "Hermetic Metal Can NPN Phototransistor",
    "subCategory": "Hermetic Metal Can NPN Phototransistor",
    "subSubType": "70V 50mA TO-18 Glass Lens Hermetic Phototransistor",
    "name": "BPW77NA (Hermetic Metal Can NPN Phototransistor)",
    "componentName": "BPW77NA (Hermetic Metal Can NPN Phototransistor)",
    "series": "BPW7",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "BPW77NA",
    "manufacturerPartNumber": "BPW77NA",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=BPW77NA",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-18 Metal Can",
    "defaultValue": "BPW77NA",
    "defaultParams": {
      "vMax": 70,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 300,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 70,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 300,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "BPW77NA",
      "manufacturer": "Vishay",
      "series": "BPW7",
      "package": "TO-18 Metal Can",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 70,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 300,
      "transitionFreqMhz": 2,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "BPW77NA: 70V 50mA TO-18 Glass Lens Hermetic Phototransistor. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_18_sfh300",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "Silicon NPN Phototransistor 5mm",
    "subCategory": "Silicon NPN Phototransistor 5mm",
    "subSubType": "35V 50mA High-Sensitivity IR Phototransistor",
    "name": "SFH300 (Silicon NPN Phototransistor 5mm)",
    "componentName": "SFH300 (Silicon NPN Phototransistor 5mm)",
    "series": "SFH3",
    "libraryTier": "real",
    "manufacturer": "ams OSRAM",
    "partNumber": "SFH 300",
    "manufacturerPartNumber": "SFH 300",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SFH 300",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "THT-5MM-DOME",
    "defaultValue": "SFH300",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "SFH 300",
      "manufacturer": "ams OSRAM",
      "series": "SFH3",
      "package": "THT-5MM-DOME",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 1,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "SFH300: 35V 50mA High-Sensitivity IR Phototransistor. Manufacturer: ams OSRAM."
  },
  {
    "templateId": "trans_18_sfh309",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "Small Package Silicon Phototransistor 3mm",
    "subCategory": "Small Package Silicon Phototransistor 3mm",
    "subSubType": "35V 15mA 3mm Narrow Acceptance Angle Phototransistor",
    "name": "SFH309 (Small Package Silicon Phototransistor 3mm)",
    "componentName": "SFH309 (Small Package Silicon Phototransistor 3mm)",
    "series": "SFH3",
    "libraryTier": "real",
    "manufacturer": "ams OSRAM",
    "partNumber": "SFH 309",
    "manufacturerPartNumber": "SFH 309",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SFH 309",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "THT-3MM-DOME",
    "defaultValue": "SFH309",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.015,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.015,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "SFH 309",
      "manufacturer": "ams OSRAM",
      "series": "SFH3",
      "package": "THT-3MM-DOME",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.015,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 1,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "SFH309: 35V 15mA 3mm Narrow Acceptance Angle Phototransistor. Manufacturer: ams OSRAM."
  },
  {
    "templateId": "trans_18_temt6200fx01",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "Ambient Light Sensor SMD 0805",
    "subCategory": "Ambient Light Sensor SMD 0805",
    "subSubType": "60V 20mA SMD Ambient Light Sensitive Transistor",
    "name": "TEMT6200FX01 (Ambient Light Sensor SMD 0805)",
    "componentName": "TEMT6200FX01 (Ambient Light Sensor SMD 0805)",
    "series": "TEMT",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "TEMT6200FX01",
    "manufacturerPartNumber": "TEMT6200FX01",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TEMT6200FX01",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "TEMT6200FX01",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 150,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.02,
      "powerDissipationW": 0.1,
      "beta": 150,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "TEMT6200FX01",
      "manufacturer": "Vishay",
      "series": "TEMT",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 150,
      "transitionFreqMhz": 1,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "TEMT6200FX01: 60V 20mA SMD Ambient Light Sensitive Transistor. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_18_pt19_21b",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "Surface Mount Miniature Phototransistor",
    "subCategory": "Surface Mount Miniature Phototransistor",
    "subSubType": "30V 20mA 0603 IR Phototransistor Black Lens",
    "name": "PT19-21B (Surface Mount Miniature Phototransistor)",
    "componentName": "PT19-21B (Surface Mount Miniature Phototransistor)",
    "series": "PT19",
    "libraryTier": "real",
    "manufacturer": "Everlight",
    "partNumber": "PT19-21B/L41/TR8",
    "manufacturerPartNumber": "PT19-21B/L41/TR8",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=PT19-21B/L41/TR8",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "PT19-21B",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.075,
      "beta": 100,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.02,
      "powerDissipationW": 0.075,
      "beta": 100,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "PT19-21B/L41/TR8",
      "manufacturer": "Everlight",
      "series": "PT19",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.075,
      "thermalResistanceCPerW": 2000,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 1,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "PT19-21B: 30V 20mA 0603 IR Phototransistor Black Lens. Manufacturer: Everlight."
  },
  {
    "templateId": "trans_18_vemt2000x01",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "High-Speed SMD Phototransistor",
    "subCategory": "High-Speed SMD Phototransistor",
    "subSubType": "20V 50mA Automotive AEC-Q101 Phototransistor",
    "name": "VEMT2000X01 (High-Speed SMD Phototransistor)",
    "componentName": "VEMT2000X01 (High-Speed SMD Phototransistor)",
    "series": "VEMT",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "VEMT2000X01",
    "manufacturerPartNumber": "VEMT2000X01",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=VEMT2000X01",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOT-23",
    "defaultValue": "VEMT2000X01",
    "defaultParams": {
      "vMax": 20,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 20,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 200,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "VEMT2000X01",
      "manufacturer": "Vishay",
      "series": "VEMT",
      "package": "SOT-23",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 20,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 200,
      "transitionFreqMhz": 3,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "VEMT2000X01: 20V 50mA Automotive AEC-Q101 Phototransistor. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_18_2n5777",
    "category25Id": "transistors",
    "type": "PHOTOTRANSISTOR",
    "designatorPrefix": "Q",
    "category": "semiconductors",
    "familyType": "Phototransistors",
    "subType": "High-Sensitivity NPN Photodarlington",
    "subCategory": "High-Sensitivity NPN Photodarlington",
    "subSubType": "25V 250mA High-Gain Optical Switch Darlington",
    "name": "2N5777 (High-Sensitivity NPN Photodarlington)",
    "componentName": "2N5777 (High-Sensitivity NPN Photodarlington)",
    "series": "2N57",
    "libraryTier": "real",
    "manufacturer": "Solid State Inc",
    "partNumber": "2N5777",
    "manufacturerPartNumber": "2N5777",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=2N5777",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "PHOTOTRANSISTOR Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "TO-92",
    "defaultValue": "2N5777",
    "defaultParams": {
      "vMax": 25,
      "iMax": 0.25,
      "powerDissipationW": 0.2,
      "beta": 2500,
      "vceSat": 1.2
    },
    "electricalParameters": {
      "vMax": 25,
      "iMax": 0.25,
      "powerDissipationW": 0.2,
      "beta": 2500,
      "vceSat": 1.2
    },
    "datasheetRatings": {
      "partNumber": "2N5777",
      "manufacturer": "Solid State Inc",
      "series": "2N57",
      "package": "TO-92",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 25,
      "maxCurrentA": 0.25,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 2500,
      "transitionFreqMhz": 1,
      "vceSatV": 1.2
    },
    "pins": [
      {
        "id": "c",
        "name": "C (Collector)",
        "x": 0,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "e",
        "name": "E (Emitter)",
        "x": 0,
        "y": 25,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "phototransistor",
    "description": "2N5777: 25V 250mA High-Gain Optical Switch Darlington. Manufacturer: Solid State Inc."
  },
  {
    "templateId": "trans_19_pc817",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "1-Channel Phototransistor Optocoupler",
    "subCategory": "1-Channel Phototransistor Optocoupler",
    "subSubType": "5kV Isolation 1-Ch Phototransistor DIP-4",
    "name": "PC817 (1-Channel Phototransistor Optocoupler)",
    "componentName": "PC817 (1-Channel Phototransistor Optocoupler)",
    "series": "PC81",
    "libraryTier": "real",
    "manufacturer": "Sharp",
    "partNumber": "PC817XNNSZ0F",
    "manufacturerPartNumber": "PC817XNNSZ0F",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=PC817XNNSZ0F",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-4",
    "defaultValue": "PC817",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.2,
      "beta": 300,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.2,
      "beta": 300,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "PC817XNNSZ0F",
      "manufacturer": "Sharp",
      "series": "PC81",
      "package": "DIP-4",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.2,
      "thermalResistanceCPerW": 750,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 300,
      "transitionFreqMhz": 0.08,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "A (Anode)",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K (Cathode)",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "E (Emitter)",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "C (Collector)",
        "x": 30,
        "y": -13,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "PC817: 5kV Isolation 1-Ch Phototransistor DIP-4. Manufacturer: Sharp."
  },
  {
    "templateId": "trans_19_4n35",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "Base-Connected Phototransistor Optocoupler",
    "subCategory": "Base-Connected Phototransistor Optocoupler",
    "subSubType": "3.5kV Isolation 6-Pin DIP Base-Lead Optocoupler",
    "name": "4N35 (Base-Connected Phototransistor Optocoupler)",
    "componentName": "4N35 (Base-Connected Phototransistor Optocoupler)",
    "series": "4N35",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "4N35",
    "manufacturerPartNumber": "4N35",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=4N35",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-6",
    "defaultValue": "4N35",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "4N35",
      "manufacturer": "Vishay",
      "series": "4N35",
      "package": "DIP-6",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 0.1,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "1",
        "name": "A (Anode)",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K (Cathode)",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "NC",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E (Emitter)",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "C (Collector)",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "6",
        "name": "B (Base)",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "4N35: 3.5kV Isolation 6-Pin DIP Base-Lead Optocoupler. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_19_4n25",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "Standard Phototransistor Optocoupler",
    "subCategory": "Standard Phototransistor Optocoupler",
    "subSubType": "2.5kV Isolation 6-Pin Standard Optocoupler",
    "name": "4N25 (Standard Phototransistor Optocoupler)",
    "componentName": "4N25 (Standard Phototransistor Optocoupler)",
    "series": "4N25",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "4N25",
    "manufacturerPartNumber": "4N25",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=4N25",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-6",
    "defaultValue": "4N25",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 50,
      "vceSat": 0.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 50,
      "vceSat": 0.5
    },
    "datasheetRatings": {
      "partNumber": "4N25",
      "manufacturer": "Vishay",
      "series": "4N25",
      "package": "DIP-6",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 50,
      "transitionFreqMhz": 0.1,
      "vceSatV": 0.5
    },
    "pins": [
      {
        "id": "1",
        "name": "A (Anode)",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K (Cathode)",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "NC",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E (Emitter)",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "C (Collector)",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "6",
        "name": "B (Base)",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "4N25: 2.5kV Isolation 6-Pin Standard Optocoupler. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_19_ild74",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "Dual Phototransistor Optocoupler DIP-8",
    "subCategory": "Dual Phototransistor Optocoupler DIP-8",
    "subSubType": "5.3kV Isolation Dual Channel Optocoupler DIP-8",
    "name": "ILD74 (Dual Phototransistor Optocoupler DIP-8)",
    "componentName": "ILD74 (Dual Phototransistor Optocoupler DIP-8)",
    "series": "ILD7",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "ILD74",
    "manufacturerPartNumber": "ILD74",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ILD74",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-8",
    "defaultValue": "ILD74",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.05,
      "powerDissipationW": 0.25,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "ILD74",
      "manufacturer": "Vishay",
      "series": "ILD7",
      "package": "DIP-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 0.1,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "1",
        "name": "A1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K1",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "A2",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "K2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "C2",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "7",
        "name": "E1",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C1",
        "x": 30,
        "y": 11,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ILD74: 5.3kV Isolation Dual Channel Optocoupler DIP-8. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_19_ilq74",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "Quad Phototransistor Optocoupler DIP-16",
    "subCategory": "Quad Phototransistor Optocoupler DIP-16",
    "subSubType": "5.3kV Isolation Quad Channel Optocoupler DIP-16",
    "name": "ILQ74 (Quad Phototransistor Optocoupler DIP-16)",
    "componentName": "ILQ74 (Quad Phototransistor Optocoupler DIP-16)",
    "series": "ILQ7",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "ILQ74",
    "manufacturerPartNumber": "ILQ74",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ILQ74",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "ILQ74",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.05,
      "powerDissipationW": 0.5,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.05,
      "powerDissipationW": 0.5,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "ILQ74",
      "manufacturer": "Vishay",
      "series": "ILQ7",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.5,
      "thermalResistanceCPerW": 300,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 0.1,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "1",
        "name": "A1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K1",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "A2",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "K2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "A3",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "K3",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "A4",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "K4",
        "x": -30,
        "y": 59,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "E4",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "10",
        "name": "C4",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "11",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "C3",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "E2",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "C2",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "E1",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "16",
        "name": "C1",
        "x": 30,
        "y": 59,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ILQ74: 5.3kV Isolation Quad Channel Optocoupler DIP-16. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_19_6n137",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "High-Speed 10MBd Logic Optocoupler",
    "subCategory": "High-Speed 10MBd Logic Optocoupler",
    "subSubType": "2.5kV 10MBd Open-Collector Logic Optocoupler",
    "name": "6N137 (High-Speed 10MBd Logic Optocoupler)",
    "componentName": "6N137 (High-Speed 10MBd Logic Optocoupler)",
    "series": "6N13",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "6N137",
    "manufacturerPartNumber": "6N137",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=6N137",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-8",
    "defaultValue": "6N137",
    "defaultParams": {
      "vMax": 7,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 100,
      "vceSat": 0.4
    },
    "electricalParameters": {
      "vMax": 7,
      "iMax": 0.05,
      "powerDissipationW": 0.1,
      "beta": 100,
      "vceSat": 0.4
    },
    "datasheetRatings": {
      "partNumber": "6N137",
      "manufacturer": "Vishay",
      "series": "6N13",
      "package": "DIP-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 7,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.1,
      "thermalResistanceCPerW": 1500,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 10,
      "vceSatV": 0.4
    },
    "pins": [
      {
        "id": "1",
        "name": "NC",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "A",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "K",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "GND",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "6",
        "name": "VO",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "7",
        "name": "VE",
        "x": 30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "VCC",
        "x": 30,
        "y": 11,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "6N137: 2.5kV 10MBd Open-Collector Logic Optocoupler. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_19_4n33",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Phototransistor Arrays and Couplers",
    "subType": "Photodarlington High-Gain Optocoupler",
    "subCategory": "Photodarlington High-Gain Optocoupler",
    "subSubType": "5.3kV Isolation 500% CTR Darlington Output DIP-6",
    "name": "4N33 (Photodarlington High-Gain Optocoupler)",
    "componentName": "4N33 (Photodarlington High-Gain Optocoupler)",
    "series": "4N33",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "4N33",
    "manufacturerPartNumber": "4N33",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=4N33",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-6",
    "defaultValue": "4N33",
    "defaultParams": {
      "vMax": 30,
      "iMax": 0.15,
      "powerDissipationW": 0.25,
      "beta": 500,
      "vceSat": 1
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 0.15,
      "powerDissipationW": 0.25,
      "beta": 500,
      "vceSat": 1
    },
    "datasheetRatings": {
      "partNumber": "4N33",
      "manufacturer": "Vishay",
      "series": "4N33",
      "package": "DIP-6",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 0.15,
      "powerDissipationW": 0.25,
      "thermalResistanceCPerW": 600,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 500,
      "transitionFreqMhz": 0.03,
      "vceSatV": 1
    },
    "pins": [
      {
        "id": "1",
        "name": "A (Anode)",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "K (Cathode)",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "NC",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E (Emitter)",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "C (Collector)",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "6",
        "name": "B (Base)",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "4N33: 5.3kV Isolation 500% CTR Darlington Output DIP-6. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_20_ca3046",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "5-Transistor General Purpose NPN Array",
    "subCategory": "5-Transistor General Purpose NPN Array",
    "subSubType": "15V 50mA 5-Transistor Monolithic Array DIP-14",
    "name": "CA3046 (5-Transistor General Purpose NPN Array)",
    "componentName": "CA3046 (5-Transistor General Purpose NPN Array)",
    "series": "CA30",
    "libraryTier": "real",
    "manufacturer": "Intersil",
    "partNumber": "CA3046",
    "manufacturerPartNumber": "CA3046",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CA3046",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "CA3046",
    "defaultParams": {
      "vMax": 15,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 110,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 15,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 110,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "CA3046",
      "manufacturer": "Intersil",
      "series": "CA30",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 15,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.75,
      "thermalResistanceCPerW": 200,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 110,
      "transitionFreqMhz": 550,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C3",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "B3",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "E3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B4",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "C4",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "E4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "B5",
        "x": 30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "13",
        "name": "E5/SUB",
        "x": 30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "C5",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "CA3046: 15V 50mA 5-Transistor Monolithic Array DIP-14. Manufacturer: Intersil."
  },
  {
    "templateId": "trans_20_ca3086",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "5-Transistor High-Frequency NPN Array",
    "subCategory": "5-Transistor High-Frequency NPN Array",
    "subSubType": "15V 50mA 5-Transistor High-Freq Array DIP-14",
    "name": "CA3086 (5-Transistor High-Frequency NPN Array)",
    "componentName": "CA3086 (5-Transistor High-Frequency NPN Array)",
    "series": "CA30",
    "libraryTier": "real",
    "manufacturer": "Intersil",
    "partNumber": "CA3086",
    "manufacturerPartNumber": "CA3086",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CA3086",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "CA3086",
    "defaultParams": {
      "vMax": 15,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 15,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "CA3086",
      "manufacturer": "Intersil",
      "series": "CA30",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 15,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.75,
      "thermalResistanceCPerW": 200,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 550,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "E2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "C3",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "B3",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "E3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B4",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "C4",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "E4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "B5",
        "x": 30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "13",
        "name": "E5/SUB",
        "x": 30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "C5",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "CA3086: 15V 50mA 5-Transistor High-Freq Array DIP-14. Manufacturer: Intersil."
  },
  {
    "templateId": "trans_20_ca3096",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "NPN/PNP 5-Transistor Array DIP-16",
    "subCategory": "NPN/PNP 5-Transistor Array DIP-16",
    "subSubType": "3 NPN + 2 PNP Monolithic Transistor Array DIP-16",
    "name": "CA3096 (NPN/PNP 5-Transistor Array DIP-16)",
    "componentName": "CA3096 (NPN/PNP 5-Transistor Array DIP-16)",
    "series": "CA30",
    "libraryTier": "real",
    "manufacturer": "Intersil",
    "partNumber": "CA3096AE",
    "manufacturerPartNumber": "CA3096AE",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CA3096AE",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "CA3096",
    "defaultParams": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.2
    },
    "electricalParameters": {
      "vMax": 35,
      "iMax": 0.05,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.2
    },
    "datasheetRatings": {
      "partNumber": "CA3096AE",
      "manufacturer": "Intersil",
      "series": "CA30",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 35,
      "maxCurrentA": 0.05,
      "powerDissipationW": 0.75,
      "thermalResistanceCPerW": 200,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 300,
      "vceSatV": 0.2
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "C2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "E2",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "C3",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "B3",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "E3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "10",
        "name": "E4",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "B4",
        "x": 30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "12",
        "name": "C4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "E5",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "B5",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "15",
        "name": "C5",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "16",
        "name": "SUB",
        "x": 30,
        "y": 59,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "CA3096: 3 NPN + 2 PNP Monolithic Transistor Array DIP-16. Manufacturer: Intersil."
  },
  {
    "templateId": "trans_20_that3002",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "Matched Quad Audio BJT Array DIP-14",
    "subCategory": "Matched Quad Audio BJT Array DIP-14",
    "subSubType": "Matched Quad Low-Noise Audio Transistor Array",
    "name": "THAT3002 (Matched Quad Audio BJT Array DIP-14)",
    "componentName": "THAT3002 (Matched Quad Audio BJT Array DIP-14)",
    "series": "THAT3",
    "libraryTier": "real",
    "manufacturer": "THAT Corp",
    "partNumber": "THAT3002P",
    "manufacturerPartNumber": "THAT3002P",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=THAT3002P",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "THAT3002",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.7,
      "beta": 450,
      "vceSat": 0.1
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.03,
      "powerDissipationW": 0.7,
      "beta": 450,
      "vceSat": 0.1
    },
    "datasheetRatings": {
      "partNumber": "THAT3002P",
      "manufacturer": "THAT Corp",
      "series": "THAT3",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.03,
      "powerDissipationW": 0.7,
      "thermalResistanceCPerW": 214.3,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 450,
      "transitionFreqMhz": 350,
      "vceSatV": 0.1
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "THAT3002: Matched Quad Low-Noise Audio Transistor Array. Manufacturer: THAT Corp."
  },
  {
    "templateId": "trans_20_uln2004a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "7-Channel CMOS Darlington Sink Array",
    "subCategory": "7-Channel CMOS Darlington Sink Array",
    "subSubType": "50V 500mA 7-Channel CMOS/PMOS Buffer Array",
    "name": "ULN2004A (7-Channel CMOS Darlington Sink Array)",
    "componentName": "ULN2004A (7-Channel CMOS Darlington Sink Array)",
    "series": "ULN20",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "ULN2004AN",
    "manufacturerPartNumber": "ULN2004AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ULN2004AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "ULN2004A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "datasheetRatings": {
      "partNumber": "ULN2004AN",
      "manufacturer": "Texas Instruments",
      "series": "ULN20",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.1
    },
    "pins": [
      {
        "id": "1",
        "name": "I1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "I2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "I3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "I4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "I5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "I6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "I7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "GND",
        "x": -30,
        "y": 59,
        "pinType": "power"
      },
      {
        "id": "9",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "O7",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "11",
        "name": "O6",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "O5",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "O4",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "O3",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "O2",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "O1",
        "x": 30,
        "y": 59,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ULN2004A: 50V 500mA 7-Channel CMOS/PMOS Buffer Array. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_20_uln2803a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "8-Channel High-Current Darlington Array",
    "subCategory": "8-Channel High-Current Darlington Array",
    "subSubType": "50V 500mA 8-Channel TTL/CMOS Darlington Array DIP-18",
    "name": "ULN2803A (8-Channel High-Current Darlington Array)",
    "componentName": "ULN2803A (8-Channel High-Current Darlington Array)",
    "series": "ULN28",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "ULN2803AN",
    "manufacturerPartNumber": "ULN2803AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ULN2803AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-18",
    "defaultValue": "ULN2803A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1.2,
      "beta": 1000,
      "vceSat": 1.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1.2,
      "beta": 1000,
      "vceSat": 1.1
    },
    "datasheetRatings": {
      "partNumber": "ULN2803AN",
      "manufacturer": "Texas Instruments",
      "series": "ULN28",
      "package": "DIP-18",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1.2,
      "thermalResistanceCPerW": 125,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.1
    },
    "pins": [
      {
        "id": "1",
        "name": "IN1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "IN2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "IN3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "IN4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "IN5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "IN6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "IN7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "IN8",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "GND",
        "x": -30,
        "y": 71,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "11",
        "name": "OUT8",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "OUT7",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "OUT6",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "OUT5",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "OUT4",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "OUT3",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "17",
        "name": "OUT2",
        "x": 30,
        "y": 59,
        "pinType": "output"
      },
      {
        "id": "18",
        "name": "OUT1",
        "x": 30,
        "y": 71,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ULN2803A: 50V 500mA 8-Channel TTL/CMOS Darlington Array DIP-18. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_20_udn2981a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "8-Channel High-Voltage Source Driver",
    "subCategory": "8-Channel High-Voltage Source Driver",
    "subSubType": "50V 500mA 8-Channel High-Side Source Driver DIP-18",
    "name": "UDN2981A (8-Channel High-Voltage Source Driver)",
    "componentName": "UDN2981A (8-Channel High-Voltage Source Driver)",
    "series": "UDN2",
    "libraryTier": "real",
    "manufacturer": "Allegro",
    "partNumber": "UDN2981A-T",
    "manufacturerPartNumber": "UDN2981A-T",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=UDN2981A-T",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-18",
    "defaultValue": "UDN2981A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1.5,
      "beta": 1000,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1.5,
      "beta": 1000,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "UDN2981A-T",
      "manufacturer": "Allegro",
      "series": "UDN2",
      "package": "DIP-18",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1.5,
      "thermalResistanceCPerW": 100,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.8
    },
    "pins": [
      {
        "id": "1",
        "name": "IN1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "IN2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "IN3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "IN4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "IN5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "IN6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "IN7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "IN8",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "VS",
        "x": -30,
        "y": 71,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "GND",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "11",
        "name": "OUT8",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "OUT7",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "OUT6",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "OUT5",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "OUT4",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "OUT3",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "17",
        "name": "OUT2",
        "x": 30,
        "y": 59,
        "pinType": "output"
      },
      {
        "id": "18",
        "name": "OUT1",
        "x": 30,
        "y": 71,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "UDN2981A: 50V 500mA 8-Channel High-Side Source Driver DIP-18. Manufacturer: Allegro."
  },
  {
    "templateId": "trans_20_mpq2222",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Bipolar Transistor Arrays",
    "subType": "Quad NPN Switching Transistor Array DIP-14",
    "subCategory": "Quad NPN Switching Transistor Array DIP-14",
    "subSubType": "40V 500mA Quad High-Speed Switching NPN Array",
    "name": "MPQ2222 (Quad NPN Switching Transistor Array DIP-14)",
    "componentName": "MPQ2222 (Quad NPN Switching Transistor Array DIP-14)",
    "series": "MPQ2",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "MPQ2222",
    "manufacturerPartNumber": "MPQ2222",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPQ2222",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "MPQ2222",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "MPQ2222",
      "manufacturer": "Central Semi",
      "series": "MPQ2",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 250,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "MPQ2222: 40V 500mA Quad High-Speed Switching NPN Array. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_21_mpq6700",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Quad Complementary N/P MOSFET Array",
    "subCategory": "Quad Complementary N/P MOSFET Array",
    "subSubType": "60V Quad Complementary 2N/2P MOSFET Array DIP-14",
    "name": "MPQ6700 (Quad Complementary N/P MOSFET Array)",
    "componentName": "MPQ6700 (Quad Complementary N/P MOSFET Array)",
    "series": "MPQ6",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "MPQ6700",
    "manufacturerPartNumber": "MPQ6700",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPQ6700",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "MPQ6700",
    "defaultParams": {
      "vMax": 60,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "rdsOn": 3,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "rdsOn": 3,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "MPQ6700",
      "manufacturer": "Central Semi",
      "series": "MPQ6",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 3,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "MPQ6700: 60V Quad Complementary 2N/2P MOSFET Array DIP-14. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_21_irf7103",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Dual N-Channel Power MOSFET SOIC-8",
    "subCategory": "Dual N-Channel Power MOSFET SOIC-8",
    "subSubType": "50V 3.0A 130mOhm Dual N-MOSFET SOIC-8",
    "name": "IRF7103 (Dual N-Channel Power MOSFET SOIC-8)",
    "componentName": "IRF7103 (Dual N-Channel Power MOSFET SOIC-8)",
    "series": "IRF7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF7103PBF",
    "manufacturerPartNumber": "IRF7103PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF7103PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "IRF7103",
    "defaultParams": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 2,
      "rdsOn": 0.13,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 3,
      "powerDissipationW": 2,
      "rdsOn": 0.13,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "IRF7103PBF",
      "manufacturer": "Infineon",
      "series": "IRF7",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 3,
      "powerDissipationW": 2,
      "thermalResistanceCPerW": 75,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.13,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "1",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "G1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "S2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G2",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "D2_A",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D2_B",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "D1_A",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "D1_B",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "IRF7103: 50V 3.0A 130mOhm Dual N-MOSFET SOIC-8. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_21_irf7303",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Dual N-Channel HEXFET Power MOSFET",
    "subCategory": "Dual N-Channel HEXFET Power MOSFET",
    "subSubType": "30V 4.9A 50mOhm Dual N-MOSFET SOIC-8",
    "name": "IRF7303 (Dual N-Channel HEXFET Power MOSFET)",
    "componentName": "IRF7303 (Dual N-Channel HEXFET Power MOSFET)",
    "series": "IRF7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF7303PBF",
    "manufacturerPartNumber": "IRF7303PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF7303PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "IRF7303",
    "defaultParams": {
      "vMax": 30,
      "iMax": 4.9,
      "powerDissipationW": 2,
      "rdsOn": 0.05,
      "vgsTh": 1.5
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 4.9,
      "powerDissipationW": 2,
      "rdsOn": 0.05,
      "vgsTh": 1.5
    },
    "datasheetRatings": {
      "partNumber": "IRF7303PBF",
      "manufacturer": "Infineon",
      "series": "IRF7",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 4.9,
      "powerDissipationW": 2,
      "thermalResistanceCPerW": 75,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 1.5
    },
    "pins": [
      {
        "id": "1",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "G1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "S2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G2",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "D2_A",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D2_B",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "D1_A",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "D1_B",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "IRF7303: 30V 4.9A 50mOhm Dual N-MOSFET SOIC-8. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_21_irf7343",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Dual N and P-Channel Complementary MOSFET",
    "subCategory": "Dual N and P-Channel Complementary MOSFET",
    "subSubType": "55V 4.7A/3.4A Dual N/P Power HEXFET SOIC-8",
    "name": "IRF7343 (Dual N and P-Channel Complementary MOSFET)",
    "componentName": "IRF7343 (Dual N and P-Channel Complementary MOSFET)",
    "series": "IRF7",
    "libraryTier": "real",
    "manufacturer": "Infineon",
    "partNumber": "IRF7343PBF",
    "manufacturerPartNumber": "IRF7343PBF",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=IRF7343PBF",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "IRF7343",
    "defaultParams": {
      "vMax": 55,
      "iMax": 4.7,
      "powerDissipationW": 2,
      "rdsOn": 0.05,
      "vgsTh": 1.8
    },
    "electricalParameters": {
      "vMax": 55,
      "iMax": 4.7,
      "powerDissipationW": 2,
      "rdsOn": 0.05,
      "vgsTh": 1.8
    },
    "datasheetRatings": {
      "partNumber": "IRF7343PBF",
      "manufacturer": "Infineon",
      "series": "IRF7",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 55,
      "maxCurrentA": 4.7,
      "powerDissipationW": 2,
      "thermalResistanceCPerW": 75,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.05,
      "vgsThV": 1.8
    },
    "pins": [
      {
        "id": "1",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "G1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "S2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G2",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "D2_A",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D2_B",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "D1_A",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "D1_B",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "IRF7343: 55V 4.7A/3.4A Dual N/P Power HEXFET SOIC-8. Manufacturer: Infineon."
  },
  {
    "templateId": "trans_21_fdc6333c",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Dual Complementary N/P MOSFET SuperSOT-6",
    "subCategory": "Dual Complementary N/P MOSFET SuperSOT-6",
    "subSubType": "30V 2.5A Dual N/P MOSFET SuperSOT-6",
    "name": "FDC6333C (Dual Complementary N/P MOSFET SuperSOT-6)",
    "componentName": "FDC6333C (Dual Complementary N/P MOSFET SuperSOT-6)",
    "series": "FDC6",
    "libraryTier": "real",
    "manufacturer": "Onsemi",
    "partNumber": "FDC6333C",
    "manufacturerPartNumber": "FDC6333C",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=FDC6333C",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SuperSOT-6",
    "defaultValue": "FDC6333C",
    "defaultParams": {
      "vMax": 30,
      "iMax": 2.5,
      "powerDissipationW": 0.9,
      "rdsOn": 0.095,
      "vgsTh": 1.2
    },
    "electricalParameters": {
      "vMax": 30,
      "iMax": 2.5,
      "powerDissipationW": 0.9,
      "rdsOn": 0.095,
      "vgsTh": 1.2
    },
    "datasheetRatings": {
      "partNumber": "FDC6333C",
      "manufacturer": "Onsemi",
      "series": "FDC6",
      "package": "SuperSOT-6",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 30,
      "maxCurrentA": 2.5,
      "powerDissipationW": 0.9,
      "thermalResistanceCPerW": 166.7,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.095,
      "vgsThV": 1.2
    },
    "pins": [
      {
        "id": "1",
        "name": "G1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "S2",
        "x": -30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "3",
        "name": "G2",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "D2",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "S1",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D1",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "FDC6333C: 30V 2.5A Dual N/P MOSFET SuperSOT-6. Manufacturer: Onsemi."
  },
  {
    "templateId": "trans_21_si4946bey",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "MOSFET Arrays",
    "subType": "Dual N-Channel 60V Power MOSFET SOIC-8",
    "subCategory": "Dual N-Channel 60V Power MOSFET SOIC-8",
    "subSubType": "60V 5.8A 33mOhm TrenchFET Dual N-MOSFET",
    "name": "SI4946BEY (Dual N-Channel 60V Power MOSFET SOIC-8)",
    "componentName": "SI4946BEY (Dual N-Channel 60V Power MOSFET SOIC-8)",
    "series": "SI49",
    "libraryTier": "real",
    "manufacturer": "Vishay",
    "partNumber": "SI4946BEY-T1-E3",
    "manufacturerPartNumber": "SI4946BEY-T1-E3",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=SI4946BEY-T1-E3",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-8",
    "defaultValue": "SI4946BEY",
    "defaultParams": {
      "vMax": 60,
      "iMax": 5.8,
      "powerDissipationW": 2.5,
      "rdsOn": 0.033,
      "vgsTh": 2
    },
    "electricalParameters": {
      "vMax": 60,
      "iMax": 5.8,
      "powerDissipationW": 2.5,
      "rdsOn": 0.033,
      "vgsTh": 2
    },
    "datasheetRatings": {
      "partNumber": "SI4946BEY-T1-E3",
      "manufacturer": "Vishay",
      "series": "SI49",
      "package": "SOIC-8",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 60,
      "maxCurrentA": 5.8,
      "powerDissipationW": 2.5,
      "thermalResistanceCPerW": 60,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "rdsOnOhm": 0.033,
      "vgsThV": 2
    },
    "pins": [
      {
        "id": "1",
        "name": "S1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "G1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "S2",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "G2",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "D2_A",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "D2_B",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "D1_A",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "D1_B",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "SI4946BEY: 60V 5.8A 33mOhm TrenchFET Dual N-MOSFET. Manufacturer: Vishay."
  },
  {
    "templateId": "trans_22_uln2001a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "General-Purpose 7-Ch Darlington Array DIP-16",
    "subCategory": "General-Purpose 7-Ch Darlington Array DIP-16",
    "subSubType": "50V 500mA General Logic 7-Ch Darlington Array",
    "name": "ULN2001A (General-Purpose 7-Ch Darlington Array DIP-16)",
    "componentName": "ULN2001A (General-Purpose 7-Ch Darlington Array DIP-16)",
    "series": "ULN20",
    "libraryTier": "real",
    "manufacturer": "STMicroelectronics",
    "partNumber": "ULN2001A",
    "manufacturerPartNumber": "ULN2001A",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ULN2001A",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "ULN2001A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "datasheetRatings": {
      "partNumber": "ULN2001A",
      "manufacturer": "STMicroelectronics",
      "series": "ULN20",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.1
    },
    "pins": [
      {
        "id": "1",
        "name": "I1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "I2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "I3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "I4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "I5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "I6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "I7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "GND",
        "x": -30,
        "y": 59,
        "pinType": "power"
      },
      {
        "id": "9",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "O7",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "11",
        "name": "O6",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "O5",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "O4",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "O3",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "O2",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "O1",
        "x": 30,
        "y": 59,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ULN2001A: 50V 500mA General Logic 7-Ch Darlington Array. Manufacturer: STMicroelectronics."
  },
  {
    "templateId": "trans_22_uln2002a",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "14-25V PMOS Compatible Darlington Array",
    "subCategory": "14-25V PMOS Compatible Darlington Array",
    "subSubType": "50V 500mA 14-25V PMOS Compatible Sink Driver",
    "name": "ULN2002A (14-25V PMOS Compatible Darlington Array)",
    "componentName": "ULN2002A (14-25V PMOS Compatible Darlington Array)",
    "series": "ULN20",
    "libraryTier": "real",
    "manufacturer": "Texas Instruments",
    "partNumber": "ULN2002AN",
    "manufacturerPartNumber": "ULN2002AN",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=ULN2002AN",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "ULN2002A",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.1
    },
    "datasheetRatings": {
      "partNumber": "ULN2002AN",
      "manufacturer": "Texas Instruments",
      "series": "ULN20",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.1
    },
    "pins": [
      {
        "id": "1",
        "name": "I1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "I2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "I3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "I4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "I5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "I6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "I7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "GND",
        "x": -30,
        "y": 59,
        "pinType": "power"
      },
      {
        "id": "9",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "O7",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "11",
        "name": "O6",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "O5",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "O4",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "O3",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "O2",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "O1",
        "x": 30,
        "y": 59,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "ULN2002A: 50V 500mA 14-25V PMOS Compatible Sink Driver. Manufacturer: Texas Instruments."
  },
  {
    "templateId": "trans_22_td62083afg",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "8-Channel Low-Saturation Sink Driver SOP-18",
    "subCategory": "8-Channel Low-Saturation Sink Driver SOP-18",
    "subSubType": "50V 500mA 8-Ch Low Saturation Sink Driver",
    "name": "TD62083AFG (8-Channel Low-Saturation Sink Driver SOP-18)",
    "componentName": "TD62083AFG (8-Channel Low-Saturation Sink Driver SOP-18)",
    "series": "TD62",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "TD62083AFG",
    "manufacturerPartNumber": "TD62083AFG",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TD62083AFG",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-18",
    "defaultValue": "TD62083AFG",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1
    },
    "datasheetRatings": {
      "partNumber": "TD62083AFG",
      "manufacturer": "Toshiba",
      "series": "TD62",
      "package": "SOIC-18",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1
    },
    "pins": [
      {
        "id": "1",
        "name": "IN1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "IN2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "IN3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "IN4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "IN5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "IN6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "IN7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "IN8",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "GND",
        "x": -30,
        "y": 71,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "COM",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "11",
        "name": "OUT8",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "OUT7",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "OUT6",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "OUT5",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "OUT4",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "OUT3",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "17",
        "name": "OUT2",
        "x": 30,
        "y": 59,
        "pinType": "output"
      },
      {
        "id": "18",
        "name": "OUT1",
        "x": 30,
        "y": 71,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "TD62083AFG: 50V 500mA 8-Ch Low Saturation Sink Driver. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_22_td62783afg",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "8-Channel High-Voltage Source Driver SOP-18",
    "subCategory": "8-Channel High-Voltage Source Driver SOP-18",
    "subSubType": "50V 500mA 8-Ch High-Voltage Source Driver",
    "name": "TD62783AFG (8-Channel High-Voltage Source Driver SOP-18)",
    "componentName": "TD62783AFG (8-Channel High-Voltage Source Driver SOP-18)",
    "series": "TD62",
    "libraryTier": "real",
    "manufacturer": "Toshiba",
    "partNumber": "TD62783AFG",
    "manufacturerPartNumber": "TD62783AFG",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=TD62783AFG",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "SMD",
    "mountingType": "SMD",
    "footprint": "SOIC-18",
    "defaultValue": "TD62783AFG",
    "defaultParams": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.8
    },
    "electricalParameters": {
      "vMax": 50,
      "iMax": 0.5,
      "powerDissipationW": 1,
      "beta": 1000,
      "vceSat": 1.8
    },
    "datasheetRatings": {
      "partNumber": "TD62783AFG",
      "manufacturer": "Toshiba",
      "series": "TD62",
      "package": "SOIC-18",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 50,
      "maxCurrentA": 0.5,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 1000,
      "transitionFreqMhz": 1,
      "vceSatV": 1.8
    },
    "pins": [
      {
        "id": "1",
        "name": "IN1",
        "x": -30,
        "y": -25,
        "pinType": "input"
      },
      {
        "id": "2",
        "name": "IN2",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "IN3",
        "x": -30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "4",
        "name": "IN4",
        "x": -30,
        "y": 11,
        "pinType": "input"
      },
      {
        "id": "5",
        "name": "IN5",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "IN6",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "IN7",
        "x": -30,
        "y": 47,
        "pinType": "input"
      },
      {
        "id": "8",
        "name": "IN8",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "VCC",
        "x": -30,
        "y": 71,
        "pinType": "power"
      },
      {
        "id": "10",
        "name": "GND",
        "x": 30,
        "y": -25,
        "pinType": "power"
      },
      {
        "id": "11",
        "name": "OUT8",
        "x": 30,
        "y": -13,
        "pinType": "output"
      },
      {
        "id": "12",
        "name": "OUT7",
        "x": 30,
        "y": -1,
        "pinType": "output"
      },
      {
        "id": "13",
        "name": "OUT6",
        "x": 30,
        "y": 11,
        "pinType": "output"
      },
      {
        "id": "14",
        "name": "OUT5",
        "x": 30,
        "y": 23,
        "pinType": "output"
      },
      {
        "id": "15",
        "name": "OUT4",
        "x": 30,
        "y": 35,
        "pinType": "output"
      },
      {
        "id": "16",
        "name": "OUT3",
        "x": 30,
        "y": 47,
        "pinType": "output"
      },
      {
        "id": "17",
        "name": "OUT2",
        "x": 30,
        "y": 59,
        "pinType": "output"
      },
      {
        "id": "18",
        "name": "OUT1",
        "x": 30,
        "y": 71,
        "pinType": "output"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "TD62783AFG: 50V 500mA 8-Ch High-Voltage Source Driver. Manufacturer: Toshiba."
  },
  {
    "templateId": "trans_22_mpq3904",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "Quad NPN Transistor Array DIP-14",
    "subCategory": "Quad NPN Transistor Array DIP-14",
    "subSubType": "40V 200mA Quad General Purpose NPN Array DIP-14",
    "name": "MPQ3904 (Quad NPN Transistor Array DIP-14)",
    "componentName": "MPQ3904 (Quad NPN Transistor Array DIP-14)",
    "series": "MPQ3",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "MPQ3904",
    "manufacturerPartNumber": "MPQ3904",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPQ3904",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "MPQ3904",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "MPQ3904",
      "manufacturer": "Central Semi",
      "series": "MPQ3",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 250,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "MPQ3904: 40V 200mA Quad General Purpose NPN Array DIP-14. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_22_mpq3906",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "Quad PNP Transistor Array DIP-14",
    "subCategory": "Quad PNP Transistor Array DIP-14",
    "subSubType": "40V 200mA Quad General Purpose PNP Array DIP-14",
    "name": "MPQ3906 (Quad PNP Transistor Array DIP-14)",
    "componentName": "MPQ3906 (Quad PNP Transistor Array DIP-14)",
    "series": "MPQ3",
    "libraryTier": "real",
    "manufacturer": "Central Semi",
    "partNumber": "MPQ3906",
    "manufacturerPartNumber": "MPQ3906",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=MPQ3906",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-14",
    "defaultValue": "MPQ3906",
    "defaultParams": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.25
    },
    "electricalParameters": {
      "vMax": 40,
      "iMax": 0.2,
      "powerDissipationW": 1,
      "beta": 100,
      "vceSat": 0.25
    },
    "datasheetRatings": {
      "partNumber": "MPQ3906",
      "manufacturer": "Central Semi",
      "series": "MPQ3",
      "package": "DIP-14",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 40,
      "maxCurrentA": 0.2,
      "powerDissipationW": 1,
      "thermalResistanceCPerW": 150,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 250,
      "vceSatV": 0.25
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "NC",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "E2",
        "x": -30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "6",
        "name": "B2",
        "x": -30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "7",
        "name": "C2",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "C3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "9",
        "name": "B3",
        "x": 30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "10",
        "name": "E3",
        "x": 30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "NC2",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "12",
        "name": "E4",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "B4",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "14",
        "name": "C4",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "MPQ3906: 40V 200mA Quad General Purpose PNP Array DIP-14. Manufacturer: Central Semi."
  },
  {
    "templateId": "trans_22_ca3127e",
    "category25Id": "transistors",
    "type": "TRANSISTOR_ARRAY",
    "designatorPrefix": "U",
    "category": "semiconductors",
    "familyType": "Special Transistor Arrays",
    "subType": "High-Frequency 5-Transistor NPN Array DIP-16",
    "subCategory": "High-Frequency 5-Transistor NPN Array DIP-16",
    "subSubType": "15V 20mA 1.2GHz High-Frequency NPN Array DIP-16",
    "name": "CA3127E (High-Frequency 5-Transistor NPN Array DIP-16)",
    "componentName": "CA3127E (High-Frequency 5-Transistor NPN Array DIP-16)",
    "series": "CA31",
    "libraryTier": "real",
    "manufacturer": "Intersil",
    "partNumber": "CA3127E",
    "manufacturerPartNumber": "CA3127E",
    "datasheetUrl": "https://www.alldatasheet.com/view.jsp?Searchword=CA3127E",
    "source": "JEDEC / Manufacturer Datasheet",
    "simulationModel": "TRANSISTOR_ARRAY Compact SPICE Model",
    "simulationStatus": "full_mna",
    "packageType": "THT",
    "mountingType": "THT",
    "footprint": "DIP-16",
    "defaultValue": "CA3127E",
    "defaultParams": {
      "vMax": 15,
      "iMax": 0.02,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.3
    },
    "electricalParameters": {
      "vMax": 15,
      "iMax": 0.02,
      "powerDissipationW": 0.75,
      "beta": 100,
      "vceSat": 0.3
    },
    "datasheetRatings": {
      "partNumber": "CA3127E",
      "manufacturer": "Intersil",
      "series": "CA31",
      "package": "DIP-16",
      "semiconductorMaterial": "Silicon (Si)",
      "maxVoltageV": 15,
      "maxCurrentA": 0.02,
      "powerDissipationW": 0.75,
      "thermalResistanceCPerW": 200,
      "junctionTempMaxC": 150,
      "operatingTempMinC": -55,
      "operatingTempMaxC": 150,
      "hfeGain": 100,
      "transitionFreqMhz": 1200,
      "vceSatV": 0.3
    },
    "pins": [
      {
        "id": "1",
        "name": "C1",
        "x": -30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "2",
        "name": "B1",
        "x": -30,
        "y": -13,
        "pinType": "input"
      },
      {
        "id": "3",
        "name": "E1",
        "x": -30,
        "y": -1,
        "pinType": "passive"
      },
      {
        "id": "4",
        "name": "C2",
        "x": -30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "5",
        "name": "B2",
        "x": -30,
        "y": 23,
        "pinType": "input"
      },
      {
        "id": "6",
        "name": "E2",
        "x": -30,
        "y": 35,
        "pinType": "passive"
      },
      {
        "id": "7",
        "name": "C3",
        "x": -30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "8",
        "name": "B3",
        "x": -30,
        "y": 59,
        "pinType": "input"
      },
      {
        "id": "9",
        "name": "E3",
        "x": 30,
        "y": -25,
        "pinType": "passive"
      },
      {
        "id": "10",
        "name": "E4",
        "x": 30,
        "y": -13,
        "pinType": "passive"
      },
      {
        "id": "11",
        "name": "B4",
        "x": 30,
        "y": -1,
        "pinType": "input"
      },
      {
        "id": "12",
        "name": "C4",
        "x": 30,
        "y": 11,
        "pinType": "passive"
      },
      {
        "id": "13",
        "name": "E5",
        "x": 30,
        "y": 23,
        "pinType": "passive"
      },
      {
        "id": "14",
        "name": "B5",
        "x": 30,
        "y": 35,
        "pinType": "input"
      },
      {
        "id": "15",
        "name": "C5",
        "x": 30,
        "y": 47,
        "pinType": "passive"
      },
      {
        "id": "16",
        "name": "SUB",
        "x": 30,
        "y": 59,
        "pinType": "power"
      }
    ],
    "width": 50,
    "height": 50,
    "symbolSvg": "transistor_array",
    "description": "CA3127E: 15V 20mA 1.2GHz High-Frequency NPN Array DIP-16. Manufacturer: Intersil."
  }
];
