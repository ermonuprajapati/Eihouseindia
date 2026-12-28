'use client';

import React, { useRef, useEffect, useState } from 'react';
import { CircuitComponent, CircuitWire, WireRoutingStyle, PadSpec } from '@/modules/engineering-lab/types';
import {
  findCoreCatalogTemplate,
  type ComponentTemplate,
} from '@/modules/engineering-lab/circuit-engine/core-catalog';
import {
  resolvePhysicalSpec,
  resolveComponentMetadata,
} from '@/modules/engineering-lab/circuit-engine/component-physical-registry';
import { getSimulationBadgeInfo } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { Sliders, RotateCw, Trash2, Zap, X, FlipHorizontal, ChevronLeft, ChevronRight, Copy, Cable, Check, Unplug, Cpu, FileText, ExternalLink } from 'lucide-react';
import {
  isTaxonomyBehavioralSensor,
  getTaxonomySensorControlSpec,
} from '@/modules/engineering-lab/circuit-engine/taxonomy-solver-dispatch';

interface PropertiesInspectorProps {
  component: CircuitComponent | null;
  selectedWire?: CircuitWire | null;
  components?: CircuitComponent[];
  wires?: CircuitWire[];
  onUpdateComponent: (updated: CircuitComponent) => void;
  onUpdateWire?: (updated: CircuitWire) => void;
  onRotateComponent: (id: string) => void;
  onMirrorComponent?: (id: string) => void;
  onDeleteComponent: (id: string) => void;
  onDeleteWire?: (wireId: string) => void;
  onDisconnectWire?: (wireId: string) => void;
  onDisconnectWireEndpoint?: (wireId: string, endpoint: 'start' | 'end') => void;
  onDuplicateComponent?: (id: string) => void;
  onClose: () => void;
  simState?: {
    voltage: number;
    current: number;
    on?: boolean;
    brightness?: number;
    status?: 'NORMAL' | 'WARNING' | 'BURNED';
    faultState?: 'NORMAL' | 'WARNING' | 'BURNED';
    burned?: boolean;
    isBurnedOut?: boolean;
    thermalStress?: number;
    fault?: string;
    onRed?: boolean;
    onGreen?: boolean;
    onBlue?: boolean;
  };
  wireCurrent?: number;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  width?: number;
  onWidthChange?: (width: number) => void;
  isAuthenticated?: boolean;
  onRequireAuth?: (actionLabel?: string) => void;
}

export interface FootprintOption {
  value: string;
  label: string;
  categories: string[];
}

export interface Model3DOption {
  value: string;
  label: string;
  categories: string[];
}

export interface PhysicalPackagePreset {
  id: string;
  label: string;
  category: string;
  packageType: 'THT' | 'SMD' | 'Module' | 'Chassis';
  footprint: string;
  model3d: string;
}

export const FOOTPRINT_OPTIONS: FootprintOption[] = [
  // Resistors
  { value: 'Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal', label: 'Through-Hole Axial Resistor (1/4W, 7.62mm)', categories: ['resistor'] },
  { value: 'Resistor_SMD:R_0805_2012Metric', label: 'Resistor SMD 0805 (2012 Metric)', categories: ['resistor'] },
  { value: 'Resistor_SMD:R_1206_3216Metric', label: 'Resistor SMD 1206 (3216 Metric)', categories: ['resistor'] },
  { value: 'Potentiometer_THT:Potentiometer_Bourns_3386P_Vertical', label: 'Bourns 3386P 3-Pin Trimmer', categories: ['resistor'] },
  { value: 'Inductor_THT:L_Axial_L7.0mm_D3.3mm_P10.16mm_Horizontal', label: 'Through-Hole Axial Inductor (10.16mm)', categories: ['resistor', 'inductor'] },

  // Capacitors
  { value: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', label: 'Capacitor Disc Ceramic (5.0mm)', categories: ['capacitor'] },
  { value: 'Capacitor_THT:CP_Radial_D6.3mm_P2.50mm', label: 'Capacitor Radial Can Electrolytic (6.3mm)', categories: ['capacitor'] },
  { value: 'Capacitor_SMD:C_0805_2012Metric', label: 'Capacitor SMD 0805 (2012 Metric)', categories: ['capacitor'] },

  // Diodes
  { value: 'Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal', label: 'Through-Hole Diode DO-41 (1N4007)', categories: ['diode'] },
  { value: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', label: 'Through-Hole Diode DO-35 (1N4148)', categories: ['diode'] },
  { value: 'Diode_SMD:D_SOD-123', label: 'Surface Mount Diode SOD-123', categories: ['diode'] },

  // LEDs
  { value: 'LED_THT:LED_D5.0mm', label: 'LED 5mm Through-Hole (Round Diffused)', categories: ['led'] },
  { value: 'LED_THT:LED_D3.0mm', label: 'LED 3mm Through-Hole (Compact)', categories: ['led'] },
  { value: 'LED_THT:THT-5MM-4PIN', label: '5mm RGB LED 4-Pin Through-Hole (2.54mm Pitch)', categories: ['led'] },
  { value: 'THT-5MM-4PIN', label: 'THT-5MM-4PIN (4-Pin 2.54mm Pitch)', categories: ['led'] },
  { value: 'LED_THT:LED_D5.0mm-4', label: 'RGB LED 4-Pin Common Cathode (5mm)', categories: ['led'] },
  { value: 'LED_SMD:LED_0805_2012Metric', label: 'SMD 0805 Chip LED (2012 Metric)', categories: ['led'] },

  // Transistors
  { value: 'Package_TO_SOT_THT:TO-92_Inline', label: 'TO-92 Transistor Package (BJT/Small Signal)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-126-3_Vertical', label: 'TO-126 Power Transistor (Medium Power)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-220-3_Vertical', label: 'TO-220 Power Package (MOSFET/7805)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-247-3_Vertical', label: 'TO-247 High Power Transistor/MOSFET/IGBT', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-3', label: 'TO-3 Metal Diamond Package (High Power)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-18-3', label: 'TO-18 Metal Can Package (Small Signal/RF)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_THT:TO-39-3', label: 'TO-39 Metal Can Package (Medium Power)', categories: ['transistor'] },
  { value: 'Package_TO_SOT_SMD:SOT-23', label: 'SOT-23 Surface Mount Transistor', categories: ['transistor'] },
  { value: 'Package_TO_SOT_SMD:SOT-223-3_TabPin2', label: 'SOT-223 Surface Mount Transistor', categories: ['transistor'] },
  { value: 'Package_TO_SOT_SMD:SOT-89-3', label: 'SOT-89 Surface Mount Power Transistor', categories: ['transistor'] },
  { value: 'Package_TO_SOT_SMD:TO-252-2', label: 'TO-252 DPAK Surface Mount Transistor', categories: ['transistor'] },
  { value: 'Package_TO_SOT_SMD:TO-263-3', label: 'TO-263 D2PAK Surface Mount Power Transistor', categories: ['transistor'] },
  { value: 'Module:IGBT_Module_6Pack', label: 'Industrial 6-Pack IGBT Power Module', categories: ['transistor'] },

  // ICs / Logic / DIP
  { value: 'Package_DIP:DIP-8_W7.62mm', label: 'DIP-8 (Through-Hole, 7.62mm pitch)', categories: ['ic'] },
  { value: 'Package_DIP:DIP-14_W7.62mm', label: 'DIP-14 Logic IC (74HC/CD4000)', categories: ['ic'] },
  { value: 'Package_DIP:DIP-16_W7.62mm', label: 'DIP-16 Driver/Logic IC', categories: ['ic'] },
  { value: 'Package_SO:SOIC-8_3.9x4.9mm_P1.27mm', label: 'SOIC-8 SMD Package (1.27mm pitch)', categories: ['ic'] },

  // Switches & Buttons
  { value: 'Button_Switch_THT:SW_PUSH_6mm_H5mm', label: 'Tactile Pushbutton 6mm', categories: ['switch'] },
  { value: 'Button_Switch_THT:SW_Slide_1P2T_Straight', label: 'Mini Slide Switch SPDT (2.54mm)', categories: ['switch'] },

  // Audio / Sound
  { value: 'Buzzer_Beeper:Buzzer_12x9.5RM7.6', label: 'Active Piezo Buzzer 12mm THT', categories: ['buzzer'] },
  { value: 'Buzzer_Beeper:Buzzer_CUI_CPE-122', label: 'Compact Radial Piezo Beeper', categories: ['buzzer'] },

  // Sensors
  { value: 'Sensor:MODULE-HCSR04', label: 'HC-SR04 Ultrasonic Sonar Module 4-Pin (2.54mm Pitch)', categories: ['sensor'] },
  { value: 'MODULE-HCSR04', label: 'MODULE-HCSR04 (4-Pin 2.54mm Pitch)', categories: ['sensor'] },
  { value: 'Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical', label: 'Pin Header 1x04 (2.54mm, HC-SR04/Sensors)', categories: ['sensor'] },
  { value: 'Sensor_Optical:LDR_5mm_Radial', label: 'LDR Photoresistor 5mm Radial', categories: ['sensor'] },

  // Displays
  { value: 'Connector_PinHeader_2.54mm:PinHeader_1x16_P2.54mm_Vertical', label: 'Pin Header 1x16 (2.54mm, LCD 16x2)', categories: ['display'] },
  { value: 'Display:OLED_0.96_I2C_4Pin', label: 'OLED 0.96" 4-Pin I2C Header', categories: ['display'] },

  // RF & Wireless / Bluetooth
  { value: 'Connector_PinHeader_2.54mm:PinHeader_1x06_P2.54mm_Vertical', label: 'Pin Header 1x06 (2.54mm, HC-05 Bluetooth)', categories: ['bluetooth'] },
  { value: 'Connector_PinHeader_2.54mm:PinHeader_2x04_P2.54mm_Vertical', label: 'Pin Header 2x04 (2.54mm, nRF24L01 Module)', categories: ['bluetooth'] },

  // Power / Batteries
  { value: 'BatteryHolder_Keystone_2460_1xAA', label: 'Battery Clip / Holder 9V Block', categories: ['battery'] },

  // Microcontrollers
  { value: 'Module:Arduino_Uno_R3', label: 'Arduino Uno R3 Dev Board', categories: ['mcu'] },
  { value: 'Module:Arduino_Mega_2560', label: 'Arduino Mega 2560 R3 Board', categories: ['mcu'] },
  { value: 'Module:Arduino_Nano', label: 'Arduino Nano V3 DIP-30', categories: ['mcu'] },
  { value: 'Module:ESP32-WROOM-32', label: 'ESP32-WROOM-32 DevKit', categories: ['mcu'] },
  { value: 'Module:RP2040_Pico', label: 'Raspberry Pi Pico (RP2040)', categories: ['mcu'] },

  // Connectors & Relay
  { value: 'TerminalBlock:TerminalBlock_bornier-2_P5.08mm', label: 'Screw Terminal Block 2-Pin 5.08mm', categories: ['connector'] },
  { value: 'Relay_THT:Relay_SPDT_Songle_SRD-Series', label: 'Songle SRD SPDT Relay 5V', categories: ['relay'] },
];

const MODEL_3D_OPTIONS: Model3DOption[] = [
  // Resistors
  { value: 'resistor_axial_horiz', label: 'Resistor Axial 1/4W (Horizontal)', categories: ['resistor'] },
  { value: 'resistor_smd_0805', label: 'Resistor SMD 0805 (Surface Mount)', categories: ['resistor'] },
  { value: 'inductor_axial_0912', label: 'Inductor Axial 0912 Coiled', categories: ['resistor', 'inductor'] },

  // Capacitors
  { value: 'capacitor_disc_ceramic', label: 'Capacitor Ceramic Disc 5.0mm', categories: ['capacitor'] },
  { value: 'capacitor_radial_can', label: 'Capacitor Radial Aluminum Can', categories: ['capacitor'] },

  // Diodes
  { value: 'diode_axial_do41', label: 'Diode DO-41 Axial Rectifier', categories: ['diode'] },

  // LEDs
  { value: 'led_5mm_diffused', label: 'LED 5mm Diffused Round Dome', categories: ['led'] },
  { value: 'led_rgb_5mm', label: 'LED 5mm RGB (4-Pin Common Cathode)', categories: ['led'] },

  // Transistors
  { value: 'to92_transistor', label: 'TO-92 Small Signal Transistor', categories: ['transistor'] },
  { value: 'to126_transistor', label: 'TO-126 Power Transistor', categories: ['transistor'] },
  { value: 'to220_mosfet', label: 'TO-220 Power Package (Metal Tab)', categories: ['transistor'] },
  { value: 'to247_transistor', label: 'TO-247 High Power Package', categories: ['transistor'] },
  { value: 'to3_metal_can', label: 'TO-3 Metal Diamond Package', categories: ['transistor'] },
  { value: 'to18_metal_can', label: 'TO-18 Metal Can Transistor', categories: ['transistor'] },
  { value: 'sot23_transistor', label: 'SOT-23 SMD Transistor', categories: ['transistor'] },
  { value: 'sot223_transistor', label: 'SOT-223 SMD Power Transistor', categories: ['transistor'] },
  { value: 'dpak_transistor', label: 'TO-252 DPAK SMD Transistor', categories: ['transistor'] },
  { value: 'igbt_module', label: 'Industrial IGBT Power Module', categories: ['transistor'] },

  // ICs
  { value: 'dip8_integrated_circuit', label: 'DIP-8 Integrated Circuit (NE555/Op-Amp)', categories: ['ic'] },
  { value: 'dip14_logic_ic', label: 'DIP-14 Logic IC Package', categories: ['ic'] },
  { value: 'dip16_logic_ic', label: 'DIP-16 Integrated Circuit Package', categories: ['ic'] },
  { value: 'soic8_smd_ic', label: 'SOIC-8 Surface Mount IC', categories: ['ic'] },

  // Switches
  { value: 'pushbutton_tactile_6mm', label: 'Tactile Pushbutton 6mm', categories: ['switch'] },
  { value: 'switch_slide_spdt', label: 'Mini Slide Switch SPDT', categories: ['switch'] },

  // Audio / Buzzers
  { value: 'buzzer_active_piezo', label: 'Active Piezo Buzzer 5V Housing', categories: ['buzzer'] },

  // Sensors
  { value: 'hcsr04_ultrasonic', label: 'HC-SR04 Dual Transducer Sonar Module', categories: ['sensor'] },
  { value: 'sensor_ldr_5mm', label: 'LDR Photoresistor 5mm Face', categories: ['sensor'] },

  // Displays
  { value: 'lcd1602_hd44780', label: 'LCD 16x2 Flat Face-Up Character Display', categories: ['display'] },
  { value: 'oled_ssd1306', label: 'OLED 0.96" Graphic Screen (SSD1306)', categories: ['display'] },

  // Bluetooth / RF
  { value: 'module_bluetooth_hc05', label: 'HC-05 Bluetooth SPP Breakout PCB with Antenna', categories: ['bluetooth'] },

  // MCUs
  { value: 'arduino_uno_r3', label: 'Arduino Uno R3 (3D Board)', categories: ['mcu'] },
  { value: 'arduino_mega_2560', label: 'Arduino Mega 2560 (3D Board)', categories: ['mcu'] },
  { value: 'arduino_nano_v3', label: 'Arduino Nano V3 (3D Module)', categories: ['mcu'] },
  { value: 'esp32_wroom_32', label: 'ESP32-WROOM-32 (3D Module)', categories: ['mcu'] },
  { value: 'raspberry_pi_pico', label: 'Raspberry Pi Pico (3D Board)', categories: ['mcu'] },

  // Power
  { value: 'battery_9v_block', label: 'Battery 9V Alkaline Block', categories: ['battery'] },

  // Relays & Connectors
  { value: 'relay_songle_srd', label: 'Songle SRD Relay 5V Module', categories: ['relay'] },
  { value: 'header_2pin_2.54mm', label: 'Screw Terminal / Pin Header Strip', categories: ['connector'] },
];

const PHYSICAL_PACKAGES: PhysicalPackagePreset[] = [
  // Bluetooth / RF
  { id: 'bt_hc05_module', label: 'HC-05 Bluetooth 6-Pin Breakout PCB (Antenna)', category: 'bluetooth', packageType: 'Module', footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x06_P2.54mm_Vertical', model3d: 'module_bluetooth_hc05' },
  { id: 'rf_nrf24_module', label: 'nRF24L01+ 2.4GHz RF Transceiver 8-Pin', category: 'bluetooth', packageType: 'Module', footprint: 'Connector_PinHeader_2.54mm:PinHeader_2x04_P2.54mm_Vertical', model3d: 'module_bluetooth_hc05' },

  // Sensors
  { id: 'sen_hcsr04', label: 'HC-SR04 Ultrasonic Sonar Module (4-Pin)', category: 'sensor', packageType: 'Module', footprint: 'Sensor:MODULE-HCSR04', model3d: 'hcsr04_ultrasonic' },
  { id: 'sen_ldr', label: 'LDR Photoresistor 5mm (Radial Leads)', category: 'sensor', packageType: 'THT', footprint: 'Sensor_Optical:LDR_5mm_Radial', model3d: 'sensor_ldr_5mm' },

  // Displays
  { id: 'disp_lcd1602', label: 'LCD 1602 HD44780 16-Pin Flat Face-Up', category: 'display', packageType: 'Module', footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x16_P2.54mm_Vertical', model3d: 'lcd1602_hd44780' },
  { id: 'disp_oled_i2c', label: 'OLED 0.96" 128x64 I2C Display (4-Pin)', category: 'display', packageType: 'Module', footprint: 'Display:OLED_0.96_I2C_4Pin', model3d: 'oled_ssd1306' },

  // Audio / Sound
  { id: 'buzzer_active_5v', label: 'Active Piezo Buzzer 5V Through-Hole', category: 'buzzer', packageType: 'THT', footprint: 'Buzzer_Beeper:Buzzer_12x9.5RM7.6', model3d: 'buzzer_active_piezo' },

  // LEDs
  { id: 'led_tht_5mm', label: '5mm THT LED Round (Diffused)', category: 'led', packageType: 'THT', footprint: 'LED_THT:LED_D5.0mm', model3d: 'led_5mm_diffused' },
  { id: 'led_tht_3mm', label: '3mm THT LED Round Compact', category: 'led', packageType: 'THT', footprint: 'LED_THT:LED_D3.0mm', model3d: 'led_5mm_diffused' },
  { id: 'led_rgb_5mm', label: '5mm RGB LED (4-Pin Common Cathode)', category: 'led', packageType: 'THT', footprint: 'LED_THT:THT-5MM-4PIN', model3d: 'led_rgb_5mm' },
  { id: 'led_smd_0805', label: 'SMD 0805 Chip LED (2012 Metric)', category: 'led', packageType: 'SMD', footprint: 'LED_SMD:LED_0805_2012Metric', model3d: 'led_5mm_diffused' },

  // Resistors
  { id: 'res_tht_axial', label: 'Through-Hole Axial (1/4W 7.62mm)', category: 'resistor', packageType: 'THT', footprint: 'Resistor_THT:R_Axial_DIN0207_P7.62mm_Horizontal', model3d: 'resistor_axial_horiz' },
  { id: 'res_smd_0805', label: 'Surface Mount SMD 0805 (2012 Metric)', category: 'resistor', packageType: 'SMD', footprint: 'Resistor_SMD:R_0805_2012Metric', model3d: 'resistor_smd_0805' },
  { id: 'res_smd_1206', label: 'Surface Mount SMD 1206 (3216 Metric)', category: 'resistor', packageType: 'SMD', footprint: 'Resistor_SMD:R_1206_3216Metric', model3d: 'resistor_smd_0805' },

  // Capacitors
  { id: 'cap_tht_disc', label: 'Through-Hole Ceramic Disc (5.0mm)', category: 'capacitor', packageType: 'THT', footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', model3d: 'capacitor_disc_ceramic' },
  { id: 'cap_tht_radial', label: 'Through-Hole Radial Can (Electrolytic)', category: 'capacitor', packageType: 'THT', footprint: 'Capacitor_THT:CP_Radial_D6.3mm_P2.50mm', model3d: 'capacitor_radial_can' },
  { id: 'cap_smd_0805', label: 'Surface Mount SMD 0805 Capacitor', category: 'capacitor', packageType: 'SMD', footprint: 'Capacitor_SMD:C_0805_2012Metric', model3d: 'capacitor_disc_ceramic' },

  // Inductors & Transformers
  { id: 'ind_tht_toroid', label: 'Through-Hole Toroidal Inductor (T25)', category: 'inductor', packageType: 'THT', footprint: 'Inductor_THT:L_Toroid_Vertical_D25.0mm_P10.00mm', model3d: 'inductor_toroid' },
  { id: 'ind_tht_radial', label: 'Through-Hole Radial Drum Inductor (D8mm)', category: 'inductor', packageType: 'THT', footprint: 'Inductor_THT:L_Radial_D8.0mm_P5.00mm', model3d: 'inductor_drum' },
  { id: 'ind_smd_0805', label: 'Surface Mount SMD 0805 Chip Inductor', category: 'inductor', packageType: 'SMD', footprint: 'Inductor_SMD:L_0805_2012Metric', model3d: 'inductor_smd_0805' },
  { id: 'xfmr_tht_ei', label: 'Through-Hole Power Transformer EI-28', category: 'inductor', packageType: 'THT', footprint: 'Transformer_THT:Transformer_EI28_Vertical_P10.00mm', model3d: 'transformer_ei' },

  // Diodes
  { id: 'diode_do41', label: 'DO-41 Through-Hole Axial (1N4007)', category: 'diode', packageType: 'THT', footprint: 'Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal', model3d: 'diode_axial_do41' },
  { id: 'diode_do35', label: 'DO-35 Glass Axial (1N4148)', category: 'diode', packageType: 'THT', footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', model3d: 'diode_axial_do41' },

  // ICs / Timers
  { id: 'ic_dip8', label: 'Through-Hole DIP-8 (7.62mm pitch)', category: 'ic', packageType: 'THT', footprint: 'Package_DIP:DIP-8_W7.62mm', model3d: 'dip8_integrated_circuit' },
  { id: 'ic_soic8', label: 'Surface Mount SOIC-8 (1.27mm pitch)', category: 'ic', packageType: 'SMD', footprint: 'Package_SO:SOIC-8_3.9x4.9mm_P1.27mm', model3d: 'soic8_smd_ic' },
  { id: 'ic_dip14', label: 'Through-Hole DIP-14 Logic (7.62mm)', category: 'ic', packageType: 'THT', footprint: 'Package_DIP:DIP-14_W7.62mm', model3d: 'dip14_logic_ic' },
  { id: 'ic_dip16', label: 'Through-Hole DIP-16 Driver (7.62mm)', category: 'ic', packageType: 'THT', footprint: 'Package_DIP:DIP-16_W7.62mm', model3d: 'dip16_logic_ic' },

  // Transistors
  { id: 'to92_inline', label: 'Through-Hole TO-92 Transistor Inline', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-92_Inline', model3d: 'to92_transistor' },
  { id: 'to126_power', label: 'Through-Hole TO-126 Medium Power', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-126-3_Vertical', model3d: 'to126_transistor' },
  { id: 'to220_power', label: 'Through-Hole TO-220 Power Package', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-220-3_Vertical', model3d: 'to220_mosfet' },
  { id: 'to247_power', label: 'Through-Hole TO-247 High Power', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-247-3_Vertical', model3d: 'to247_transistor' },
  { id: 'to3_diamond', label: 'Through-Hole TO-3 Metal Diamond', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-3', model3d: 'to3_metal_can' },
  { id: 'to18_can', label: 'Through-Hole TO-18 Metal Can', category: 'transistor', packageType: 'THT', footprint: 'Package_TO_SOT_THT:TO-18-3', model3d: 'to18_metal_can' },
  { id: 'sot23_smd', label: 'Surface Mount SOT-23 Transistor', category: 'transistor', packageType: 'SMD', footprint: 'Package_TO_SOT_SMD:SOT-23', model3d: 'sot23_transistor' },
  { id: 'sot223_smd', label: 'Surface Mount SOT-223 Power Transistor', category: 'transistor', packageType: 'SMD', footprint: 'Package_TO_SOT_SMD:SOT-223-3_TabPin2', model3d: 'sot223_transistor' },
  { id: 'dpak_smd', label: 'Surface Mount TO-252 DPAK Transistor', category: 'transistor', packageType: 'SMD', footprint: 'Package_TO_SOT_SMD:TO-252-2', model3d: 'dpak_transistor' },
  { id: 'igbt_mod_6pack', label: 'Industrial 6-Pack IGBT Power Module', category: 'transistor', packageType: 'Module', footprint: 'Module:IGBT_Module_6Pack', model3d: 'igbt_module' },

  // Switches
  { id: 'sw_push_6mm', label: 'Tactile Pushbutton 6mm', category: 'switch', packageType: 'THT', footprint: 'Button_Switch_THT:SW_PUSH_6mm_H5mm', model3d: 'pushbutton_tactile_6mm' },
  { id: 'sw_slide_spdt', label: 'Mini Slide Switch SPDT (2.54mm)', category: 'switch', packageType: 'THT', footprint: 'Button_Switch_THT:SW_Slide_1P2T_Straight', model3d: 'switch_slide_spdt' },

  // Power / Batteries
  { id: 'battery_9v', label: '9V Alkaline Block Battery Clip', category: 'battery', packageType: 'Chassis', footprint: 'BatteryHolder_Keystone_2460_1xAA', model3d: 'battery_9v_block' },

  // MCUs
  { id: 'mcu_uno', label: 'Arduino Uno R3 Dev Board', category: 'mcu', packageType: 'Module', footprint: 'Module:Arduino_Uno_R3', model3d: 'arduino_uno_r3' },
  { id: 'mcu_nano', label: 'Arduino Nano V3 Compact DIP-30', category: 'mcu', packageType: 'Module', footprint: 'Module:Arduino_Nano', model3d: 'arduino_nano_v3' },
  { id: 'mcu_mega', label: 'Arduino Mega 2560 R3 Board', category: 'mcu', packageType: 'Module', footprint: 'Module:Arduino_Mega_2560', model3d: 'arduino_mega_2560' },
  { id: 'mcu_esp32', label: 'ESP32-WROOM-32 DevKit Board', category: 'mcu', packageType: 'Module', footprint: 'Module:ESP32-WROOM-32', model3d: 'esp32_wroom_32' },
  { id: 'mcu_pico', label: 'Raspberry Pi Pico RP2040 Board', category: 'mcu', packageType: 'Module', footprint: 'Module:RP2040_Pico', model3d: 'raspberry_pi_pico' },
];

function getCategoryForComponent(type: string, category?: string, subCategory?: string): string {
  const t = (type || '').toUpperCase();
  const cat = (category || '').toLowerCase();
  const sub = (subCategory || '').toLowerCase();

  if (t.includes('BLUETOOTH') || t.includes('HC05') || t.includes('HC06') || t.includes('NRF24') || t.includes('WIRELESS') || t.includes('LORA') || sub.includes('wireless') || sub.includes('rf')) return 'bluetooth';
  if (t.includes('ULTRASONIC') || t.includes('SR04') || t.includes('DHT11') || t.includes('LDR') || cat.includes('sensor')) return 'sensor';
  if (t.includes('LCD') || t.includes('OLED') || t.includes('DISPLAY') || sub.includes('display')) return 'display';
  if (t.includes('BUZZER') || sub.includes('sound') || sub.includes('audio')) return 'buzzer';
  if (t.includes('LED') || sub.includes('led')) return 'led';
  if (t.includes('RESISTOR') || t.includes('POTENTIOMETER') || sub.includes('resistor')) return 'resistor';
  if (t.includes('CAPACITOR') || sub.includes('capacitor')) return 'capacitor';
  if (t.includes('INDUCTOR') || t.includes('TRANSFORMER') || t.includes('CHOKE') || sub.includes('inductor') || sub.includes('magnetic')) return 'inductor';
  if (t.includes('DIODE') || sub.includes('diode')) return 'diode';
  if (t.includes('THYRISTOR') || t.includes('SCR') || t.includes('TRIAC') || t.includes('DIAC') || t.includes('SIDAC') || sub.includes('thyristor')) return 'thyristor';
  if (t.includes('TRANSISTOR') || t.includes('BJT') || t.includes('MOSFET') || t.includes('TO92') || t.includes('TO220') || sub.includes('transistor')) return 'transistor';
  if (t.includes('RELAY') || sub.includes('relay')) return 'relay';
  if (t.includes('CONNECTOR') || t.includes('TERMINAL') || t.includes('HEADER') || cat.includes('connector')) return 'connector';
  if (t.includes('555') || t.includes('TIMER') || t.includes('DIP') || t.includes('IC_') || t.includes('LOGIC') || cat.includes('integrated_circuits')) return 'ic';
  if (t.includes('ARDUINO') || t.includes('ESP32') || t.includes('PICO') || t.includes('STM32') || t.includes('MCU') || cat.includes('microcontroller')) return 'mcu';
  if (t.includes('BATTERY') || t.includes('DC_VOLTAGE') || t.includes('SOURCE') || cat.includes('power')) return 'battery';
  if (t.includes('BUTTON') || t.includes('SWITCH')) return 'switch';
  return 'general';
}

const LED_COLOR_PRESETS: Array<{ name: string; hex: string; vf: number; wavelength: string }> = [
  { name: 'Red', hex: '#EF4444', vf: 2.0, wavelength: '630nm' },
  { name: 'Green', hex: '#10B981', vf: 2.2, wavelength: '525nm' },
  { name: 'Blue', hex: '#3B82F6', vf: 3.1, wavelength: '470nm' },
  { name: 'Amber', hex: '#F59E0B', vf: 2.1, wavelength: '590nm' },
  { name: 'White', hex: '#FFFFFF', vf: 3.1, wavelength: 'Warm' },
  { name: 'Cyan', hex: '#00E5FF', vf: 3.0, wavelength: '505nm' },
  { name: 'Purple', hex: '#B026FF', vf: 3.2, wavelength: '405nm' },
];

function resolveLedColor(val?: string | number | boolean): { name: string; hex: string; vf: number } {
  const str = String(val || 'Red').trim().toLowerCase();
  if (str === 'white' || str.includes('white') || str === '#ffffff' || str === '#f8fafc') {
    return { name: 'White', hex: '#FFFFFF', vf: 3.1 };
  }
  if (str === 'cyan' || str.includes('cyan') || str === '#00e5ff' || str === '#06b6d4') {
    return { name: 'Cyan', hex: '#00E5FF', vf: 3.0 };
  }
  if (str === 'purple' || str.includes('purple') || str.includes('violet') || str === '#b026ff' || str === '#a855f7') {
    return { name: 'Purple', hex: '#B026FF', vf: 3.2 };
  }
  if (str === 'green' || str.includes('green') || str === '#10b981') {
    return { name: 'Green', hex: '#10B981', vf: 2.2 };
  }
  if (str === 'blue' || str.includes('blue') || str === '#3b82f6') {
    return { name: 'Blue', hex: '#3B82F6', vf: 3.1 };
  }
  if (str === 'amber' || str === 'yellow' || str.includes('amber') || str.includes('yellow') || str === '#f59e0b') {
    return { name: 'Amber', hex: '#F59E0B', vf: 2.1 };
  }
  if (str === 'red' || str.includes('red') || str === '#ef4444' || str === '#ff1a1a') {
    return { name: 'Red', hex: '#EF4444', vf: 2.0 };
  }
  if (str.startsWith('#')) {
    return { name: 'Custom', hex: String(val).toUpperCase(), vf: 2.5 };
  }
  return { name: 'Red', hex: '#EF4444', vf: 2.0 };
}

export function PropertiesInspector({
  component,
  selectedWire,
  components,
  wires,
  onUpdateComponent: rawOnUpdateComponent,
  onUpdateWire: rawOnUpdateWire,
  onRotateComponent: rawOnRotateComponent,
  onMirrorComponent: rawOnMirrorComponent,
  onDeleteComponent: rawOnDeleteComponent,
  onDeleteWire: rawOnDeleteWire,
  onDisconnectWire: rawOnDisconnectWire,
  onDuplicateComponent: rawOnDuplicateComponent,
  onClose,
  simState,
  wireCurrent,
  isOpen = true,
  onToggleOpen,
  width = 320,
  onWidthChange,
  isAuthenticated = true,
  onRequireAuth,
}: PropertiesInspectorProps) {
  const onUpdateComponent = (updated: CircuitComponent) => {
    if (!isAuthenticated) {
      onRequireAuth?.('modify component parameters');
      return;
    }
    rawOnUpdateComponent(updated);
  };
  const onUpdateWire = rawOnUpdateWire
    ? (updated: CircuitWire) => {
        if (!isAuthenticated) {
          onRequireAuth?.('edit wire properties');
          return;
        }
        rawOnUpdateWire(updated);
      }
    : undefined;
  const onRotateComponent = (id: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('rotate components');
      return;
    }
    rawOnRotateComponent(id);
  };
  const onMirrorComponent = rawOnMirrorComponent
    ? (id: string) => {
        if (!isAuthenticated) {
          onRequireAuth?.('mirror components');
          return;
        }
        rawOnMirrorComponent(id);
      }
    : undefined;
  const onDeleteComponent = (id: string) => {
    if (!isAuthenticated) {
      onRequireAuth?.('delete components');
      return;
    }
    rawOnDeleteComponent(id);
  };
  const onDeleteWire = rawOnDeleteWire
    ? (wireId: string) => {
        if (!isAuthenticated) {
          onRequireAuth?.('delete wires');
          return;
        }
        rawOnDeleteWire(wireId);
      }
    : undefined;
  const onDisconnectWire = rawOnDisconnectWire
    ? (wireId: string) => {
        if (!isAuthenticated) {
          onRequireAuth?.('disconnect wires');
          return;
        }
        rawOnDisconnectWire(wireId);
      }
    : undefined;
  const onDuplicateComponent = rawOnDuplicateComponent
    ? (id: string) => {
        if (!isAuthenticated) {
          onRequireAuth?.('duplicate components');
          return;
        }
        rawOnDuplicateComponent(id);
      }
    : undefined;
  const isResizingRef = useRef(false);
  const [pinFilterMode, setPinFilterMode] = useState<'all' | 'connected'>('all');
  const [datasheetModalOpen, setDatasheetModalOpen] = useState(false);
  const [extendedCatalogApi, setExtendedCatalogApi] = useState<{
    findCatalogTemplate: (typeOrId: string, templateId?: string) => ComponentTemplate | undefined;
    getTaxonomyEntryById: (templateId?: string) => ComponentTemplate | undefined;
  } | null>(null);

  useEffect(() => {
    if (!component || extendedCatalogApi) return;
    const inCore = Boolean(findCoreCatalogTemplate(component.type, component.templateId));
    if (!inCore || Boolean(component.templateId && !findCoreCatalogTemplate('', component.templateId))) {
      Promise.all([
        import('@/modules/engineering-lab/circuit-engine/component-catalog'),
        import('@/modules/engineering-lab/circuit-engine/taxonomy'),
      ])
        .then(([catMod, taxMod]) => {
          setExtendedCatalogApi({
            findCatalogTemplate: catMod.findCatalogTemplate,
            getTaxonomyEntryById: taxMod.getTaxonomyEntryById,
          });
        })
        .catch(() => {
          // Non-fatal: inspector falls back to component's embedded fields
        });
    }
  }, [component, extendedCatalogApi]);

  const lookupCatalogTemplate = (typeOrId: string, templateId?: string): ComponentTemplate | undefined =>
    extendedCatalogApi?.findCatalogTemplate(typeOrId, templateId) || findCoreCatalogTemplate(typeOrId, templateId);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingRef.current || !onWidthChange) return;
      const newWidth = Math.max(240, Math.min(550, window.innerWidth - e.clientX));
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

  // PERSISTENT COLLAPSED TAB ON RIGHT EDGE
  if (!isOpen) {
    return (
      <div className="relative z-30 shrink-0 pointer-events-none">
        <button
          onClick={onToggleOpen || onClose}
          className="pointer-events-auto absolute right-0 top-1/2 -translate-y-1/2 bg-[#0B1528] hover:bg-slate-800 border-y border-l border-slate-700 text-slate-300 hover:text-white py-3 px-2 rounded-l-lg shadow-2xl transition-all flex flex-col items-center gap-2 group cursor-pointer"
          title="Open Properties Inspector (Shortcut: I)"
        >
          <ChevronLeft className="w-4 h-4 text-sky-400 group-hover:scale-125 transition-transform" />
          <span className="[writing-mode:vertical-lr] font-mono tracking-widest text-[11px] font-bold uppercase text-slate-300 group-hover:text-sky-400">
            Inspector [I]
          </span>
          <Sliders className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400" />
        </button>
      </div>
    );
  }

  // DEDICATED WIRE CONNECTION INSPECTOR VIEW
  if (!component && selectedWire) {
    const fromComp = components?.find((c) => c.id === selectedWire.fromCompId);
    const toComp = components?.find((c) => c.id === selectedWire.toCompId);
    const fromPin = fromComp?.pins.find((p) => p.id === selectedWire.fromPinId);
    const toPin = toComp?.pins.find((p) => p.id === selectedWire.toPinId);

    const wireColors = [
      { name: 'Red (+5V / VCC)', hex: '#EF4444' },
      { name: 'Black (GND / 0V)', hex: '#1E293B' },
      { name: 'Blue (Signal / Net)', hex: '#3B82F6' },
      { name: 'Green (Data)', hex: '#10B981' },
      { name: 'Yellow (Clock / PWM)', hex: '#F59E0B' },
      { name: 'Orange (Analog)', hex: '#F97316' },
      { name: 'Purple (Digital)', hex: '#A855F7' },
      { name: 'White (Neutral)', hex: '#F8FAFC' },
    ];

    const currentAmps = wireCurrent ?? 0;
    const currentMa = Math.abs(currentAmps) * 1000;

    return (
      <aside
        style={{ width: `${width}px` }}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="bg-[#0B1528] border-l border-slate-800 flex flex-col h-full text-slate-200 text-xs select-none fixed lg:relative inset-y-0 right-0 z-40 lg:z-20 shrink-0 overflow-y-auto max-w-[85vw] shadow-2xl lg:shadow-none"
      >
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            isResizingRef.current = true;
          }}
          className="absolute top-0 left-0 w-1.5 h-full cursor-col-resize hover:bg-sky-500/60 active:bg-sky-500 transition-colors z-30"
          title="Drag to resize inspector"
        />

        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/40">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Cable className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Wire Connection</h3>
              <span className="text-[10px] text-slate-400 font-mono">Net ID: {selectedWire.id}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
            title="Collapse Inspector (I)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-5 flex-1">
          {/* Terminals Connection Card */}
          <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/60 space-y-3 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Connected Terminals</span>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500">From Source</span>
                <strong className="text-emerald-400">{fromComp?.label || selectedWire.fromCompId}</strong>
                <span className="text-[11px] text-slate-300">Pin: {fromPin?.name || selectedWire.fromPinId}</span>
              </div>
              <span className="text-slate-600 text-base">➔</span>
              <div className="flex flex-col text-right">
                <span className="text-[10px] text-slate-500">To Destination</span>
                <strong className="text-sky-400">{toComp?.label || selectedWire.toCompId}</strong>
                <span className="text-[11px] text-slate-300">Pin: {toPin?.name || selectedWire.toPinId}</span>
              </div>
            </div>
          </div>

          {/* Real-time Wire Telemetry */}
          <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2 font-mono">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Net Telemetry</span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-950/80 rounded border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Conduction Current</span>
                <span className="text-amber-400 font-bold text-sm">
                  {currentMa < 1 && currentMa > 0.001 ? `${(currentMa * 1000).toFixed(1)} µA` : `${currentMa.toFixed(3)} mA`}
                </span>
              </div>
              <div className="p-2 bg-slate-950/80 rounded border border-slate-800">
                <span className="text-[10px] text-slate-500 block">Current Direction</span>
                <span className={`font-bold text-sm ${currentAmps >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {Math.abs(currentAmps) < 0.000001 ? 'Idle (0 A)' : currentAmps >= 0 ? 'Forward (➔)' : 'Reverse (⬅)'}
                </span>
              </div>
            </div>
          </div>

          {/* Wire Routing Style */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Routing Style</span>
              <span className="font-mono text-[10px] text-amber-400 font-bold">
                {selectedWire.style === 'diagonal45' ? '45° Chamfer' : selectedWire.style === 'straight' ? 'Straight Direct' : '90° Orthogonal'}
              </span>
            </label>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'orthogonal', label: '90° Ortho' },
                { id: 'diagonal45', label: '45° Chamfer' },
                { id: 'straight', label: 'Straight' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateWire?.({ ...selectedWire, style: st.id as WireRoutingStyle })}
                  className={`py-1.5 px-2 rounded text-[10px] font-mono font-semibold border transition-all cursor-pointer ${
                    (selectedWire.style || 'orthogonal') === st.id
                      ? 'bg-amber-600/30 border-amber-500 text-amber-300 shadow-sm'
                      : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Net Name / Label */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Net Name / Label</span>
              <span className="text-[10px] text-slate-500">e.g. VCC, GND, CLK</span>
            </label>
            <input
              type="text"
              value={selectedWire.netName || ''}
              onChange={(e) => onUpdateWire?.({ ...selectedWire, netName: e.target.value })}
              placeholder="Assign Net Label (optional)"
              className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 uppercase"
            />
          </div>

          {/* Wire Color Chooser */}
          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span>Wire Insulation Color</span>
              <span className="font-mono text-[10px] text-slate-400">{selectedWire.color || '#10B981'}</span>
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {wireColors.map((col) => (
                <button
                  key={col.hex}
                  type="button"
                  onClick={() => onUpdateWire?.({ ...selectedWire, color: col.hex })}
                  className={`h-7 rounded border flex items-center justify-center transition-all cursor-pointer ${
                    (selectedWire.color || '#10B981') === col.hex ? 'border-white ring-2 ring-white/50 scale-105' : 'border-slate-700 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: col.hex }}
                  title={col.name}
                >
                  {(selectedWire.color || '#10B981') === col.hex && <Check className="w-3.5 h-3.5 text-white drop-shadow stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Operations: Delete and Disconnect */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Wire Actions</span>

            {/* Single Disconnect Wire Button */}
            {(onDisconnectWire || onDeleteWire) && (
              <button
                type="button"
                onClick={() => {
                  if (onDisconnectWire) onDisconnectWire(selectedWire.id);
                  else if (onDeleteWire) onDeleteWire(selectedWire.id);
                }}
                className="w-full py-2 px-3 rounded-lg bg-amber-950/80 hover:bg-amber-900 border border-amber-600/70 text-amber-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                title="Disconnect wire completely from both terminal pins"
              >
                <Unplug className="w-3.5 h-3.5 text-amber-400" />
                <span>Disconnect Wire</span>
              </button>
            )}

            {/* Delete Wire Button */}
            {onDeleteWire && (
              <button
                type="button"
                onClick={() => onDeleteWire(selectedWire.id)}
                className="w-full py-2 px-3 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/80 text-rose-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>Delete Wire [Delete Key]</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    );
  }

  if (!component) {
    return (
      <aside
        style={{ width: `${width}px` }}
        className="bg-[#0B1528] border-l border-slate-800 flex flex-col items-center justify-center p-6 text-center text-slate-500 text-xs select-none fixed lg:relative inset-y-0 right-0 z-40 lg:z-20 shrink-0 max-w-[85vw] shadow-2xl lg:shadow-none"
      >
        <div
          onMouseDown={(e) => {
            e.preventDefault();
            isResizingRef.current = true;
          }}
          className="absolute top-0 left-0 w-1.5 h-full cursor-col-resize hover:bg-sky-500/60 active:bg-sky-500 transition-colors z-30"
          title="Drag to resize inspector"
        />
        <div className="absolute top-3 right-3">
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
            title="Collapse Inspector (I)"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <Sliders className="w-8 h-8 text-slate-700 mb-2 stroke-1" />
        <p className="font-semibold text-slate-400">No Component Selected</p>
        <p className="text-[11px] text-slate-600 mt-1 max-w-[200px]">
          Click any placed component on the schematic to inspect and edit its physical, electrical, and simulation properties.
        </p>
      </aside>
    );
  }

  const { type, designator, parameters } = component;
  const currentDesignator = designator || component.label.split(' ')[0] || type.slice(0, 3);
  const isTaxTransistorId = Boolean(component.templateId && /^trans_\d{2}_/.test(component.templateId));
  const isTransformerComp =
    type === 'TRANSFORMER' ||
    (type.includes('TRANSFORMER') && !type.includes('RELAY_DIFF')) ||
    Boolean(component.templateId?.startsWith('trans_') && !isTaxTransistorId) ||
    Boolean(component.footprint && component.footprint.toLowerCase().includes('transformer')) ||
    Boolean(component.subCategory && component.subCategory.toLowerCase().includes('transformer') && !component.templateId?.startsWith('prot_'));

  // Helper to update specific parameter and value
  const updateParameter = (key: string, val: number | string | boolean, formattedValue?: string) => {
    const updatedParams = { ...component.parameters, [key]: val };
    if (key === 'color' && component.type === 'LED') {
      const resolved = resolveLedColor(val);
      updatedParams.forwardVoltage = resolved.vf;
      updatedParams.forwardVoltageV = resolved.vf;
    }
    const nextComp: CircuitComponent = {
      ...component,
      parameters: updatedParams,
    };
    if (formattedValue !== undefined) {
      nextComp.value = formattedValue;
    }
    onUpdateComponent(nextComp);
  };

  const powerMw = simState ? Math.abs(simState.voltage * simState.current * 1000) : 0;

  return (
    <aside
      style={{ width: `${width}px` }}
      className="bg-[#0B1528] border-l border-slate-800 flex flex-col h-full z-40 lg:z-20 select-none shadow-2xl lg:shadow-none text-slate-200 fixed lg:relative inset-y-0 right-0 shrink-0 transition-[width] duration-75 max-w-[85vw]"
    >
      {/* Draggable Resize Handle on Left Edge */}
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          isResizingRef.current = true;
        }}
        className="absolute top-0 left-0 w-1.5 h-full cursor-col-resize hover:bg-sky-500/60 active:bg-sky-500 transition-colors z-30"
        title="Drag to resize inspector"
      />
      {/* Panel Header */}
      <div className="p-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-400" />
          <div>
            <h3 className="font-semibold text-xs tracking-wider text-slate-100 uppercase font-mono">
              Inspector: {currentDesignator}
            </h3>
            <p className="text-[10px] text-slate-400 font-mono">{type.replace(/_/g, ' ')}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors"
          title="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs scrollbar-thin scrollbar-thumb-slate-800">
        {/* COMPONENT IDENTITY & PHYSICAL CLASSIFICATION CARD */}
        {(() => {
          const catComp = lookupCatalogTemplate(component.type, component.templateId);
          const meta = resolveComponentMetadata(component);
          const compName = catComp?.name || component.label || component.type.replace(/_/g, ' ');
          const partNum = meta.partNumber || catComp?.partNumber || component.parameters?.partNumber || component.value || '-';
          const mfr = meta.manufacturer || catComp?.manufacturer || component.parameters?.manufacturer || 'Generic Standard';
          const tier = (component.libraryTier || catComp?.libraryTier || meta.libraryTier || 'generic').toLowerCase();
          const simInfo = getSimulationBadgeInfo(component.simulationStatus || catComp?.simulationStatus || 'full_mna');

          const tierColor =
            tier === 'real'
              ? 'bg-purple-950/80 text-purple-300 border-purple-700/60'
              : tier === 'industrial'
              ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
              : 'bg-slate-900 text-slate-300 border-slate-700/60';

          return (
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-white truncate" title={compName}>
                    {compName}
                  </h4>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                    <span>MPN: </span>
                    <span className="text-cyan-300 font-semibold">{partNum}</span>
                    <span className="text-slate-600 mx-1">|</span>
                    <span className="text-slate-400">{mfr}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase ${tierColor}`}>
                    {tier === 'real' ? 'Real Part' : tier === 'industrial' ? 'Industrial' : 'Generic'}
                  </span>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded uppercase ${simInfo.badgeClass}`}>
                    {simInfo.label}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* SECTION 1: REFERENCE DESIGNATOR & LABEL */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-2.5">
          <div className="text-[10px] uppercase font-mono text-emerald-400 font-bold tracking-wider flex items-center justify-between">
            <span>Reference &amp; Identity</span>
            <span className="text-slate-500 font-normal">IEEE 315</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Designator</label>
              <input
                type="text"
                value={currentDesignator}
                onChange={(e) =>
                  onUpdateComponent({
                    ...component,
                    designator: e.target.value.toUpperCase().trim(),
                    label: e.target.value.toUpperCase().trim(),
                  })
                }
                placeholder="e.g. R1, C1, BT1"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-emerald-300 font-mono font-bold focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">User Note</label>
              <input
                type="text"
                value={component.label}
                onChange={(e) => onUpdateComponent({ ...component, label: e.target.value })}
                placeholder="e.g. Pullup"
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 font-medium focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: ELECTRICAL & SIMULATION PARAMETERS */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-3">
          <div className="text-[10px] uppercase font-mono text-cyan-400 font-bold tracking-wider flex items-center justify-between">
            <span>Electrical Parameters</span>
            <span className="text-slate-500 font-normal">MNA Solver</span>
          </div>

          {/* VOLTAGE SOURCES / BATTERY / AC MAINS */}
          {(type === 'DC_VOLTAGE' ||
            type === 'BATTERY' ||
            type === 'DC_SUPPLY_12V' ||
            type === 'POWER_SUPPLY_24V' ||
            type.startsWith('AC_MAINS') ||
            type.startsWith('SIM_VOLTAGE') ||
            type.startsWith('TEST_EQUIP')) && (
            <div className="space-y-3">
              {type.startsWith('AC_MAINS') && (
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-amber-400 font-semibold block">
                    AC Supply Phase Mode
                  </label>
                  <select
                    value={String(parameters.phaseMode || '1-phase')}
                    onChange={(e) => {
                      const mode = e.target.value;
                      updateParameter('phaseMode', mode, mode === '3-phase' ? '400V 3~ 50Hz' : '230V 50Hz');
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs"
                  >
                    <option value="1-phase">1-Phase Mains (230V~ 50Hz L-N-PE)</option>
                    <option value="3-phase">3-Phase Industrial (400V 3~ 50Hz L1-L2-L3)</option>
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Nominal Source Voltage</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {Number(parameters.voltage ?? 9.0).toFixed(1)} V
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="1000"
                    value={Number(parameters.voltage ?? 9.0)}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      const safeV = isNaN(v) ? 0 : v;
                      updateParameter('voltage', safeV, `${safeV}V`);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                  <span className="text-slate-400 font-mono text-xs px-2 py-1.5 bg-slate-950 border border-slate-800 rounded">
                    Volts
                  </span>
                </div>
              </div>

              {/* Internal Resistance */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">
                  Internal Resistance (Rint)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={Number(parameters.internalResistance ?? 0.1)}
                    onChange={(e) => {
                      const r = parseFloat(e.target.value);
                      updateParameter('internalResistance', isNaN(r) ? 0.1 : r);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <span className="text-slate-400 font-mono text-xs px-2 py-1.5 bg-slate-950 border border-slate-800 rounded">
                    Ω
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* RESISTOR & POTENTIOMETER */}
          {(type === 'RESISTOR' || type === 'POTENTIOMETER') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Resistance Value</span>
                  <span className="font-mono text-cyan-400 font-bold">{component.value}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(() => {
                    const currentOhms = Number(parameters.resistance ?? 1000);
                    const activeUnit =
                      currentOhms >= 1000000
                        ? 'M'
                        : currentOhms >= 1000
                        ? 'k'
                        : 'ohm';
                    const displayNum =
                      activeUnit === 'M'
                        ? currentOhms / 1000000
                        : activeUnit === 'k'
                        ? currentOhms / 1000
                        : currentOhms;
                    return (
                      <>
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          value={displayNum}
                          onChange={(e) => {
                            const raw = parseFloat(e.target.value);
                            if (isNaN(raw) || raw <= 0) return;
                            const unitMult = activeUnit === 'M' ? 1000000 : activeUnit === 'k' ? 1000 : 1;
                            const finalOhms = raw * unitMult;
                            const fmt =
                              unitMult === 1000000
                                ? `${raw}MΩ`
                                : unitMult === 1000
                                ? `${raw}kΩ`
                                : `${raw}Ω`;
                            updateParameter('resistance', finalOhms, fmt);
                          }}
                          className="col-span-2 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                        />
                        <select
                          value={activeUnit}
                          onChange={(e) => {
                            const baseVal = displayNum;
                            let newOhms = baseVal;
                            let unitStr = 'Ω';
                            if (e.target.value === 'k') {
                              newOhms = baseVal * 1000;
                              unitStr = 'kΩ';
                            } else if (e.target.value === 'M') {
                              newOhms = baseVal * 1000000;
                              unitStr = 'MΩ';
                            }
                            updateParameter('resistance', newOhms, `${baseVal}${unitStr}`);
                          }}
                          className="col-span-1 bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                        >
                          <option value="ohm">Ω</option>
                          <option value="k">kΩ</option>
                          <option value="M">MΩ</option>
                        </select>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Power Rating & Tolerance */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Tolerance</label>
                  <select
                    value={Number(parameters.tolerancePercent ?? 5)}
                    onChange={(e) => updateParameter('tolerancePercent', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  >
                    <option value={1}>±1% (Metal)</option>
                    <option value={2}>±2%</option>
                    <option value={5}>±5% (Carbon)</option>
                    <option value={10}>±10%</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Power Rating</label>
                  <select
                    value={Number(parameters.powerRatingW ?? 0.25)}
                    onChange={(e) => updateParameter('powerRatingW', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  >
                    <option value={0.125}>0.125 W (1/8W)</option>
                    <option value={0.25}>0.25 W (1/4W)</option>
                    <option value={0.5}>0.5 W (1/2W)</option>
                    <option value={1.0}>1.0 W</option>
                    <option value={2.0}>2.0 W</option>
                  </select>
                </div>
              </div>

              {type === 'POTENTIOMETER' && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Wiper Division (Terminal A ↔ B)</span>
                    <span className="font-mono text-cyan-400 font-bold">
                      {Math.round(Number(parameters.wiperPosition ?? 0.5) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={Number(parameters.wiperPosition ?? 0.5)}
                    onChange={(e) => updateParameter('wiperPosition', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                    <span>Pin 1 (A: 0%)</span>
                    <span>Wiper (Mid)</span>
                    <span>Pin 3 (B: 100%)</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CAPACITOR */}
          {type === 'CAPACITOR' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Capacitance</span>
                  <span className="font-mono text-cyan-400 font-bold">{component.value}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    min="0.001"
                    value={
                      Number(parameters.capacitance ?? 0.00001) >= 0.001
                        ? Number(parameters.capacitance ?? 0.00001) * 1000
                        : Number(parameters.capacitance ?? 0.00001) >= 0.000000001
                        ? Number(parameters.capacitance ?? 0.00001) * 1000000
                        : Number(parameters.capacitance ?? 0.00001) * 1000000000000
                    }
                    onChange={(e) => {
                      const raw = parseFloat(e.target.value);
                      if (isNaN(raw) || raw <= 0) return;
                      const isUf = component.value.includes('µ') || component.value.includes('u');
                      const isNf = component.value.includes('n');
                      const isPf = component.value.includes('p');
                      const mult = isUf ? 1e-6 : isNf ? 1e-9 : isPf ? 1e-12 : 1e-6;
                      const finalF = raw * mult;
                      const unitStr = isUf ? 'µF' : isNf ? 'nF' : isPf ? 'pF' : 'µF';
                      updateParameter('capacitance', finalF, `${raw}${unitStr}`);
                    }}
                    className="col-span-2 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                  <select
                    value={
                      component.value.includes('p')
                        ? 'pF'
                        : component.value.includes('n')
                        ? 'nF'
                        : 'uF'
                    }
                    onChange={(e) => {
                      const cur = Number(parameters.capacitance ?? 0.00001);
                      let base = cur * 1e6;
                      if (e.target.value === 'pF') base = cur * 1e12;
                      else if (e.target.value === 'nF') base = cur * 1e9;
                      const mult = e.target.value === 'pF' ? 1e-12 : e.target.value === 'nF' ? 1e-9 : 1e-6;
                      const raw = parseFloat((base).toFixed(1));
                      updateParameter('capacitance', raw * mult, `${raw}${e.target.value.replace('u', 'µ')}`);
                    }}
                    className="col-span-1 bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                  >
                    <option value="pF">pF</option>
                    <option value="nF">nF</option>
                    <option value="uF">µF</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Voltage Rating</label>
                  <select
                    value={Number(parameters.voltageRatingV ?? 25)}
                    onChange={(e) => updateParameter('voltageRatingV', Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  >
                    <option value={16}>16 V</option>
                    <option value={25}>25 V</option>
                    <option value={50}>50 V</option>
                    <option value={100}>100 V</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Polarity</label>
                  <select
                    value={parameters.polarized ? 'yes' : 'no'}
                    onChange={(e) => updateParameter('polarized', e.target.value === 'yes')}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  >
                    <option value="no">Non-Polarized</option>
                    <option value="yes">Polarized (+/-)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* INDUCTOR */}
          {type === 'INDUCTOR' && !isTransformerComp && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Inductance</span>
                  <span className="font-mono text-cyan-400 font-bold">{component.value}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="any"
                    value={
                      Number(parameters.inductance ?? 0.001) >= 1
                        ? Number(parameters.inductance ?? 0.001)
                        : Number(parameters.inductance ?? 0.001) >= 0.001
                        ? Number(parameters.inductance ?? 0.001) * 1000
                        : Number(parameters.inductance ?? 0.001) * 1000000
                    }
                    onChange={(e) => {
                      const raw = parseFloat(e.target.value) || 0;
                      const cur = Number(parameters.inductance ?? 0.001);
                      let mult = 1e-3;
                      if (cur >= 1) mult = 1;
                      else if (cur < 1e-3) mult = 1e-6;
                      const finalH = raw * mult;
                      let unitStr = 'mH';
                      if (mult === 1) unitStr = 'H';
                      if (mult === 1e-6) unitStr = 'µH';
                      updateParameter('inductance', finalH, `${raw}${unitStr}`);
                    }}
                    className="col-span-2 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                  />
                  <select
                    value={
                      Number(parameters.inductance ?? 0.001) >= 1
                        ? 'H'
                        : Number(parameters.inductance ?? 0.001) >= 0.001
                        ? 'mH'
                        : 'uH'
                    }
                    onChange={(e) => {
                      const cur = Number(parameters.inductance ?? 0.001);
                      let base = cur * 1e3;
                      if (e.target.value === 'H') base = cur;
                      if (e.target.value === 'uH') base = cur * 1e6;
                      let mult = 1e-3;
                      if (e.target.value === 'H') mult = 1;
                      if (e.target.value === 'uH') mult = 1e-6;
                      const raw = parseFloat(base.toFixed(3));
                      updateParameter('inductance', raw * mult, `${raw}${e.target.value.replace('u', 'µ')}`);
                    }}
                    className="col-span-1 bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs focus:outline-none focus:border-cyan-500"
                  >
                    <option value="uH">µH</option>
                    <option value="mH">mH</option>
                    <option value="H">H</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">DC Resistance (DCR Ω)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.001"
                    value={Number(parameters.dcrOhm ?? 0.1)}
                    onChange={(e) => updateParameter('dcrOhm', parseFloat(e.target.value) || 0.1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Max Current (Isat A)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.01"
                    value={Number(parameters.maxCurrentA ?? 1.0)}
                    onChange={(e) => updateParameter('maxCurrentA', parseFloat(e.target.value) || 1.0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TRANSFORMER */}
          {(type === 'TRANSFORMER' || isTransformerComp) && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Primary Voltage</label>
                  <input
                    type="number"
                    step="1"
                    value={Number(parameters.primaryV ?? 230)}
                    onChange={(e) => updateParameter('primaryV', parseFloat(e.target.value) || 230)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Secondary Voltage</label>
                  <input
                    type="number"
                    step="0.5"
                    value={Number(parameters.secondaryV ?? 12)}
                    onChange={(e) => updateParameter('secondaryV', parseFloat(e.target.value) || 12)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Turns Ratio (Np:Ns)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.01"
                  value={Number(parameters.turnsRatio ?? (Number(parameters.primaryV ?? 230) / Math.max(0.1, Number(parameters.secondaryV ?? 12))))}
                  onChange={(e) => updateParameter('turnsRatio', parseFloat(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                />
              </div>
            </div>
          )}

          {/* LED / DIODE / BRIDGE_RECTIFIER */}
          {(type === 'LED' || type === 'DIODE' || type === 'BRIDGE_RECTIFIER') && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">
                    Forward Drop (Vf)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    max="5.0"
                    value={Number(parameters.forwardVoltageV ?? parameters.forwardVoltage ?? (type === 'LED' ? 2.0 : 0.7))}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) || 0.7;
                      updateParameter('forwardVoltageV', val);
                      updateParameter('forwardVoltage', val);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs"
                  />
                </div>

                {type === 'LED' && (
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Preset Color</label>
                    <select
                      value={resolveLedColor(parameters.color).name}
                      onChange={(e) => {
                        const target = LED_COLOR_PRESETS.find((p) => p.name === e.target.value) || LED_COLOR_PRESETS[0];
                        updateParameter('color', target.name, `${target.name} LED`);
                      }}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-slate-300 font-mono text-xs"
                    >
                      {LED_COLOR_PRESETS.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name} ({p.wavelength})
                        </option>
                      ))}
                      {resolveLedColor(parameters.color).name === 'Custom' && (
                        <option value="Custom">Custom Hex</option>
                      )}
                    </select>
                  </div>
                )}

                {(type === 'DIODE' || type === 'BRIDGE_RECTIFIER') && (
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">
                      Max Current (If)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.01"
                      max="500"
                      value={Number(parameters.maxCurrent ?? 1.0)}
                      onChange={(e) => updateParameter('maxCurrent', parseFloat(e.target.value) || 1.0)}
                      className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs"
                    />
                  </div>
                )}
              </div>

              {(type === 'DIODE' || type === 'BRIDGE_RECTIFIER') && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-mono text-slate-400 font-semibold">Peak Inverse (Vrrm)</label>
                      <input
                        type="number"
                        step="10"
                        min="5"
                        max="35000"
                        value={Number(parameters.maxReverseVoltage ?? parameters.vrrm ?? 100)}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 100;
                          updateParameter('maxReverseVoltage', val);
                          updateParameter('vrrm', val);
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                      />
                    </div>
                    {/* Zener or TVS Voltage if configured */}
                    {(parameters.zenerVoltage || parameters.vz) ? (
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-mono text-amber-400 font-bold">Zener Vz (V)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={Number(parameters.zenerVoltage ?? parameters.vz ?? 5.1)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 5.1;
                            updateParameter('zenerVoltage', val);
                            updateParameter('zenerVoltageV', val);
                            updateParameter('vz', val);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-amber-300 font-mono text-xs"
                        />
                      </div>
                    ) : (parameters.clampingVoltage || parameters.vbr) ? (
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-mono text-cyan-400 font-bold">TVS Vbr (V)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={Number(parameters.clampingVoltage ?? parameters.vbr ?? 6.8)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 6.8;
                            updateParameter('clampingVoltage', val);
                            updateParameter('vbr', val);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-cyan-300 font-mono text-xs"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase font-mono text-slate-400 font-semibold">Package Preset</label>
                        <select
                          value={String(parameters.footprint || 'DO-41')}
                          onChange={(e) => {
                            updateParameter('footprint', e.target.value);
                            updateParameter('packageCode', e.target.value);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-300 font-mono text-xs"
                        >
                          <option value="DO-41">DO-41 (1N4007 THT)</option>
                          <option value="DO-35">DO-35 (1N4148 / Zener)</option>
                          <option value="DO-201AD">DO-201AD (1N5408 3A)</option>
                          <option value="SMA_DO-214AC">SMA (DO-214AC SMD)</option>
                          <option value="SOT-23">SOT-23 (BAT54 / BAV99)</option>
                          <option value="DIP-4">DIP-4 (Bridge Rectifier)</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {type === 'LED' && (() => {
                const currentLed = resolveLedColor(parameters.color);
                return (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold flex items-center justify-between">
                      <span>RGB & Custom HEX Color</span>
                      <span className="text-cyan-400 font-mono text-[11px] font-bold">
                        {currentLed.name !== 'Custom' ? `${currentLed.name} LED` : `Custom ${currentLed.hex}`}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={currentLed.hex.length === 7 ? currentLed.hex : '#EF4444'}
                        onChange={(e) => updateParameter('color', e.target.value, `Custom ${e.target.value}`)}
                        className="w-9 h-8 bg-slate-950 border border-slate-700 rounded cursor-pointer p-0.5 shrink-0"
                        title="Pick Custom RGB Color"
                      />
                      <input
                        type="text"
                        placeholder="#RRGGBB"
                        value={String(parameters.color ?? currentLed.name)}
                        onChange={(e) => updateParameter('color', e.target.value, `LED ${e.target.value}`)}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono text-xs focus:outline-none focus:border-cyan-500 uppercase"
                      />
                    </div>
                    {/* Preset Quick Chips */}
                    <div className="flex items-center gap-1.5 pt-1">
                      {LED_COLOR_PRESETS.map((chip) => {
                        const isChipActive = currentLed.name === chip.name;
                        return (
                          <button
                            key={chip.name}
                            type="button"
                            onClick={() => updateParameter('color', chip.name, `${chip.name} LED`)}
                            className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${
                              isChipActive
                                ? 'ring-2 ring-cyan-400 scale-125 border-white shadow-lg'
                                : 'border-slate-600 hover:scale-125'
                            }`}
                            style={{ backgroundColor: chip.hex }}
                            title={`Select ${chip.name} (${chip.hex}, ${chip.vf}V)`}
                          />
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ACTUATOR_RGB_LED */}
          {type === 'ACTUATOR_RGB_LED' && (
            <div className="space-y-3 p-3 bg-slate-900/60 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">RGB LED Parameters</span>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Polarity Configuration</label>
                <select
                  value={String(parameters.commonType ?? 'cathode')}
                  onChange={(e) => updateParameter('commonType', e.target.value, `RGB ${e.target.value === 'cathode' ? 'CC' : 'CA'}`)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 font-mono text-xs"
                >
                  <option value="cathode">Common Cathode (GND common terminal)</option>
                  <option value="anode">Common Anode (+VCC common terminal)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[9px] font-mono text-rose-400 font-bold">Red Vf (V)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="4.0"
                    value={Number(parameters.redVf ?? 2.0)}
                    onChange={(e) => updateParameter('redVf', parseFloat(e.target.value) || 2.0)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-mono text-emerald-400 font-bold">Green Vf (V)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="4.0"
                    value={Number(parameters.greenVf ?? 3.2)}
                    onChange={(e) => updateParameter('greenVf', parseFloat(e.target.value) || 3.2)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-mono text-sky-400 font-bold">Blue Vf (V)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.0"
                    max="4.0"
                    value={Number(parameters.blueVf ?? 3.2)}
                    onChange={(e) => updateParameter('blueVf', parseFloat(e.target.value) || 3.2)}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-100 font-mono text-xs"
                  />
                </div>
              </div>

              {/* Real-time channel telemetry */}
              {simState && (
                <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] font-mono text-center">
                  <div className={`p-1 rounded border ${simState.onRed ? 'bg-rose-950 border-rose-600 text-rose-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                    R: {simState.onRed ? 'ON' : 'OFF'}
                  </div>
                  <div className={`p-1 rounded border ${simState.onGreen ? 'bg-emerald-950 border-emerald-600 text-emerald-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                    G: {simState.onGreen ? 'ON' : 'OFF'}
                  </div>
                  <div className={`p-1 rounded border ${simState.onBlue ? 'bg-sky-950 border-sky-600 text-sky-300 font-bold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                    B: {simState.onBlue ? 'ON' : 'OFF'}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* NE555 TIMER */}
          {type === 'TIMER_555' && (
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold">Operating IC Model</label>
              <select
                value={String(component.value || 'NE555P')}
                onChange={(e) => onUpdateComponent({ ...component, value: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 font-mono text-xs"
              >
                <option value="NE555P">NE555P (Bipolar Standard, 4.5V-16V)</option>
                <option value="TLC555">TLC555 (CMOS Low-Power, 2V-15V)</option>
                <option value="LM555CN">LM555CN (National Semi)</option>
              </select>
            </div>
          )}

          {/* SWITCHES & BUTTONS */}
          {(type.startsWith('SWITCH_') || type.startsWith('PUSHBUTTON_') || type === 'EMERGENCY_STOP') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold uppercase font-mono">Contact State</span>
                <span className={`font-mono font-bold ${
                  type === 'PUSHBUTTON_NO'
                    ? (parameters.closed ? 'text-emerald-400' : 'text-amber-400')
                    : (parameters.closed !== false ? 'text-emerald-400' : 'text-amber-400')
                }`}>
                  {type === 'PUSHBUTTON_NO'
                    ? (parameters.closed ? 'PRESSED (Conducting)' : 'RELEASED (Open NO)')
                    : (parameters.closed !== false ? 'CLOSED (Conducting)' : 'OPEN (Interrupted)')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextState = type === 'PUSHBUTTON_NO' ? !parameters.closed : !(parameters.closed !== false);
                  updateParameter('closed', nextState, nextState ? 'Closed' : 'Open');
                }}
                className={`w-full py-2 px-3 rounded font-mono text-xs font-bold transition-all border ${
                  (type === 'PUSHBUTTON_NO' ? parameters.closed : parameters.closed !== false)
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300 hover:bg-emerald-900/80'
                    : 'bg-amber-950/60 border-amber-600 text-amber-300 hover:bg-amber-900/80'
                }`}
              >
                {type === 'PUSHBUTTON_NO'
                  ? (parameters.closed ? 'Button is PRESSED (Click to Release)' : 'Button is RELEASED (Click to Press)')
                  : type === 'EMERGENCY_STOP'
                  ? (parameters.closed !== false ? 'ESTOP Armed (Click to Trigger Emergency Stop)' : 'ESTOP TRIGGERED (Click to Twist Reset)')
                  : (parameters.closed !== false ? 'Contact CLOSED (Click to Open)' : 'Contact OPEN (Click to Close)')}
              </button>
            </div>
          )}

          {/* CIRCUIT BREAKERS & PROTECTION */}
          {type.startsWith('PROTECTION_') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Breaker Current</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.ratedCurrentA ?? 16)} A</span>
                </div>
                <select
                  value={Number(parameters.ratedCurrentA ?? 16)}
                  onChange={(e) => updateParameter('ratedCurrentA', Number(e.target.value), `${e.target.value}A`)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-200 font-mono text-xs"
                >
                  <option value={6}>6 A (Lighting / Low-Power)</option>
                  <option value={10}>10 A (General Control)</option>
                  <option value={16}>16 A (Standard Branch)</option>
                  <option value={25}>25 A (Small Motors)</option>
                  <option value={32}>32 A (Main Feed / 3-Phase)</option>
                  <option value={63}>63 A (Distribution Panel)</option>
                  <option value={100}>100 A (Main MCCB Incomer)</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold uppercase font-mono">Breaker Mechanism</span>
                <span className={`font-mono font-bold ${parameters.tripped ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {parameters.tripped ? 'TRIPPED (Fault)' : 'ENGAGED (Armed)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateParameter('tripped', !parameters.tripped, parameters.tripped ? 'Normal' : 'Tripped')}
                className={`w-full py-2 px-3 rounded font-mono text-xs font-bold transition-all border ${
                  parameters.tripped
                    ? 'bg-rose-950/80 border-rose-600 text-rose-300 hover:bg-rose-900'
                    : 'bg-emerald-950/60 border-emerald-600 text-emerald-300 hover:bg-emerald-900/80'
                }`}
              >
                {parameters.tripped ? 'Breaker Tripped (Click to Reset Lever)' : 'Breaker Normal (Click to Test Trip)'}
              </button>
            </div>
          )}

          {/* VFD DRIVE */}
          {type === 'VFD_DRIVE' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Output Frequency</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.targetFreqHz ?? 50.0).toFixed(1)} Hz</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  step="0.5"
                  value={Number(parameters.targetFreqHz ?? 50.0)}
                  onChange={(e) => updateParameter('targetFreqHz', parseFloat(e.target.value), `${e.target.value} Hz`)}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Estimated Motor Speed</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {Math.round((Number(parameters.targetFreqHz ?? 50.0) / 50.0) * 1440)} RPM
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* BJT TRANSISTOR (NPN / PNP) */}
          {(type === 'BJT_NPN' || type === 'BJT_PNP' || type === 'TRANSISTOR_BJT_NPN' || type === 'TRANSISTOR_BJT_PNP' || type === 'TRANSISTOR_NPN' || type === 'TRANSISTOR_PNP') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Current Gain (β / hFE)</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.beta ?? 100)}</span>
                </div>
                <input
                  type="number"
                  min="10"
                  max="1000"
                  value={Number(parameters.beta ?? 100)}
                  onChange={(e) => updateParameter('beta', Math.max(10, parseInt(e.target.value) || 100))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Max Collector Current (Ic)</span>
                  <span className="font-mono text-amber-400 font-bold">{Number(parameters.maxIc ?? 0.8)} A</span>
                </div>
                <input
                  type="number"
                  step="0.05"
                  min="0.01"
                  value={Number(parameters.maxIc ?? 0.8)}
                  onChange={(e) => updateParameter('maxIc', Math.max(0.01, parseFloat(e.target.value) || 0.8))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* MOSFET (N-CHANNEL / P-CHANNEL) */}
          {(type === 'MOSFET_N' || type === 'MOSFET_P' || type.includes('MOSFET')) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Gate Threshold (VgsTh)</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.vgsTh ?? 3.0).toFixed(1)} V</span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={Number(parameters.vgsTh ?? 3.0)}
                  onChange={(e) => updateParameter('vgsTh', parseFloat(e.target.value) || 3.0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Drain-Source On-Resistance (RdsOn)</span>
                  <span className="font-mono text-emerald-400 font-bold">{Number(parameters.rdsOn ?? 0.044)} Ω</span>
                </div>
                <input
                  type="number"
                  step="0.005"
                  min="0.001"
                  value={Number(parameters.rdsOn ?? 0.044)}
                  onChange={(e) => updateParameter('rdsOn', Math.max(0.001, parseFloat(e.target.value) || 0.044))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Max Drain Current (Id)</span>
                  <span className="font-mono text-amber-400 font-bold">{Number(parameters.maxId ?? 10.0)} A</span>
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={Number(parameters.maxId ?? 10.0)}
                  onChange={(e) => updateParameter('maxId', Math.max(0.1, parseFloat(e.target.value) || 10.0))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* JFET (N-CHANNEL / P-CHANNEL) */}
          {(type === 'JFET_N' || type === 'JFET_P') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Pinch-off Voltage (VgsOff)</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.vgsOff ?? -4.0).toFixed(1)} V</span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={Number(parameters.vgsOff ?? -4.0)}
                  onChange={(e) => updateParameter('vgsOff', parseFloat(e.target.value) || -4.0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Saturation Drain Current (Idss)</span>
                  <span className="font-mono text-emerald-400 font-bold">{(Number(parameters.idss ?? 0.01) * 1000).toFixed(1)} mA</span>
                </div>
                <input
                  type="number"
                  step="0.001"
                  min="0.0001"
                  value={Number(parameters.idss ?? 0.01)}
                  onChange={(e) => updateParameter('idss', Math.max(0.0001, parseFloat(e.target.value) || 0.01))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* IGBT */}
          {type === 'IGBT' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Gate Threshold (VgeTh)</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.vgeTh ?? 4.5).toFixed(1)} V</span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={Number(parameters.vgeTh ?? 4.5)}
                  onChange={(e) => updateParameter('vgeTh', parseFloat(e.target.value) || 4.5)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Vce Saturation (VceSat)</span>
                  <span className="font-mono text-emerald-400 font-bold">{Number(parameters.vceSat ?? 1.7).toFixed(2)} V</span>
                </div>
                <input
                  type="number"
                  step="0.05"
                  value={Number(parameters.vceSat ?? 1.7)}
                  onChange={(e) => updateParameter('vceSat', parseFloat(e.target.value) || 1.7)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Max Collector Current (Ic)</span>
                  <span className="font-mono text-amber-400 font-bold">{Number(parameters.maxIc ?? 40.0)} A</span>
                </div>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={Number(parameters.maxIc ?? 40.0)}
                  onChange={(e) => updateParameter('maxIc', Math.max(1, parseFloat(e.target.value) || 40.0))}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* THYRISTOR & POWER SWITCHING (SCR / TRIAC / DIAC / SIDAC / GTO / IGCT / MCT / ACS / MODULES) */}
          {(type === 'SCR' || type === 'TRIAC' || type === 'DIAC' || type === 'SIDAC' || type === 'QUADRAC' || type === 'GTO' || type === 'IGCT' || type === 'ETO' || type === 'MCT' || type === 'SITH' || type === 'LASCR' || type === 'SCS' || type === 'SHOCKLEY_DIODE' || type === 'SBS' || type === 'AC_SWITCH' || type === 'THYRISTOR_MODULE' || component.category25Id === 'thyristors_power_semis') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Repetitive Peak Off-State Voltage (VDRM / VRRM)</span>
                  <span className="font-mono text-cyan-400 font-bold">{Number(parameters.vDrm ?? 600)} V</span>
                </div>
                <input
                  type="number"
                  step="50"
                  value={Number(parameters.vDrm ?? 600)}
                  onChange={(e) => updateParameter('vDrm', parseFloat(e.target.value) || 600)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">RMS On-State Current (IT(RMS))</span>
                  <span className="font-mono text-emerald-400 font-bold">{Number(parameters.iRms ?? 12.0)} A</span>
                </div>
                <input
                  type="number"
                  step="0.5"
                  value={Number(parameters.iRms ?? 12.0)}
                  onChange={(e) => updateParameter('iRms', parseFloat(e.target.value) || 12.0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Gate Trigger Voltage / Current (VGT / IGT)</span>
                  <span className="font-mono text-amber-400 font-bold">{Number(parameters.vGt ?? 1.3)}V / {(Number(parameters.iGt ?? 0.015) * 1000).toFixed(1)}mA</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Holding / Latching Current (IH / IL)</span>
                  <span className="font-mono text-purple-400 font-bold">{(Number(parameters.iH ?? 0.02) * 1000).toFixed(1)}mA / {(Number(parameters.iL ?? 0.04) * 1000).toFixed(1)}mA</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Critical Rate of Rise (dv/dt)</span>
                  <span className="font-mono text-sky-400 font-bold">{Number(parameters.dvDt ?? 100)} V/µs</span>
                </div>
              </div>
            </div>
          )}

          {/* INTEGRATED CIRCUITS (ICs) (OP-AMP, COMPARATOR, LOGIC, TIMER, ADC/DAC, PMIC, DRIVERS, MEMORY) */}
          {(type.includes('_IC') || component.category25Id === 'integrated_circuits') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Supply Voltage Range (VCC)</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {Number(parameters.supplyVoltageMinV ?? 3.0)}V – {Number(parameters.supplyVoltageMaxV ?? 18.0)}V
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Quiescent Current (IQ)</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {Number(parameters.quiescentCurrentMa ?? 2.5).toFixed(2)} mA
                  </span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={Number(parameters.quiescentCurrentMa ?? 2.5)}
                  onChange={(e) => updateParameter('quiescentCurrentMa', parseFloat(e.target.value) || 2.5)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Operating Temperature</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {Number(parameters.operatingTempMinC ?? -40)}°C to {Number(parameters.operatingTempMaxC ?? 85)}°C
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Package Footprint / Pins</span>
                  <span className="font-mono text-purple-400 font-bold">{component.footprint || 'DIP-8'} ({component.pins?.length || 8}-pin)</span>
                </div>
              </div>
            </div>
          )}

          {/* MICROCONTROLLERS & PROCESSORS (MCU, MPU, DSP, DSC, GPU/NPU, FPGA, CPLD) */}
          {(component.category25Id === 'microcontrollers_processors' || type.startsWith('MCU_') || type.startsWith('MPU_') || type === 'WIRELESS_MCU' || type === 'DSC' || type === 'DSP' || type === 'GPU_NPU' || type === 'CPLD' || type === 'FPGA' || type === 'SOC_FPGA') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Architecture & Core</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {String(parameters.cpuArchitecture || '32-Bit RISC')} ({String(parameters.dataWidthBits ?? 32)}-bit, {Number(parameters.coreCount ?? 1)} core)
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Clock Frequency</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {Number(parameters.clockMhz ?? 16)} MHz
                  </span>
                </div>
                <input
                  type="number"
                  step="1"
                  value={Number(parameters.clockMhz ?? 16)}
                  onChange={(e) => updateParameter('clockMhz', parseFloat(e.target.value) || 16)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Memory (Flash / SRAM)</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {Number(parameters.flashKb ?? 32)} KB Flash / {Number(parameters.sramKb ?? 2)} KB SRAM
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">GPIO & Peripherals</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {Number(parameters.gpioCount ?? 20)} GPIOs | ADC: {Number(parameters.adcChannels ?? 8)}ch | PWM: {Number(parameters.pwmChannels ?? 6)}ch
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Operating Voltage / I/O</span>
                  <span className="font-mono text-sky-400 font-bold">
                    {Number(parameters.operatingVoltageV ?? 3.3)}V ({String(parameters.debugInterface || 'SWD/JTAG')})
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Package & Emulation</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(parameters.package || component.footprint || 'QFN')} | {String(parameters.emulationStatus || 'Active Logic State')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* OPTOELECTRONICS & DISPLAYS */}
          {(component.category25Id === 'optoelectronics_displays' ||
            type === 'LED' ||
            type === 'IR_EMITTER' ||
            type === 'LASER_DIODE' ||
            type === 'OPTOCOUPLER' ||
            type === 'SOLID_STATE_RELAY' ||
            type === 'OPTICAL_SENSOR' ||
            type === 'OPTICAL_TRANSCEIVER' ||
            type === 'LED_DISPLAY' ||
            type === 'LCD_DISPLAY' ||
            type === 'TFT_DISPLAY' ||
            type === 'OLED_DISPLAY' ||
            type === 'MICROLED_DISPLAY' ||
            type === 'EPAPER_DISPLAY' ||
            type === 'SPECIALTY_DISPLAY' ||
            type === 'TOUCH_PANEL' ||
            type === 'DISPLAY_ACCESSORY') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Opto / Display Spec</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {String(parameters.color || parameters.displayType || type)}
                  </span>
                </div>
              </div>
              {Boolean(parameters.wl) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Wavelength</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {Number(parameters.wl)} nm
                    </span>
                  </div>
                </div>
              )}
              {Boolean(parameters.vf) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Forward Voltage (Vf)</span>
                    <span className="font-mono text-amber-400 font-bold">
                      {Number(parameters.vf).toFixed(2)} V
                    </span>
                  </div>
                </div>
              )}
              {Boolean(parameters.if) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Forward Current (If)</span>
                    <span className="font-mono text-purple-400 font-bold">
                      {Number(parameters.if)} mA
                    </span>
                  </div>
                </div>
              )}
              {Boolean(parameters.mcd) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Luminous Intensity</span>
                    <span className="font-mono text-yellow-400 font-bold">
                      {Number(parameters.mcd)} mcd
                    </span>
                  </div>
                </div>
              )}
              {Boolean(parameters.visolVrms) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">Isolation Voltage</span>
                    <span className="font-mono text-rose-400 font-bold">
                      {Number(parameters.visolVrms)} Vrms
                    </span>
                  </div>
                </div>
              )}
              {Boolean(parameters.ctrPercent) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase font-mono">CTR (Current Transfer Ratio)</span>
                    <span className="font-mono text-sky-400 font-bold">
                      {Number(parameters.ctrPercent)} %
                    </span>
                  </div>
                </div>
              )}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Package & Footprint</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.footprint || parameters.package || 'Opto')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SENSORS & TRANSDUCERS */}
          {(component.category25Id === 'sensors_transducers' ||
            type.startsWith('SENSOR_') ||
            type === 'SENSOR') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Sensing Principle</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {String(component.datasheetRatings?.sensingPrinciple || parameters.sensingPrinciple || 'Transducer')}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Measurement Parameter</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.measurementParameter || parameters.measurementParameter || 'Physical Stimulus')}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Measurement Range</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.measurementRange || parameters.measurementRange || 'Nominal Range')}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Accuracy & Resolution</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.accuracy || '±0.5% FS')} / {String(component.datasheetRatings?.resolution || '16-bit')}
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Sensitivity & Response</span>
                  <span className="font-mono text-sky-400 font-bold">
                    {String(component.datasheetRatings?.sensitivity || 'Standard')} ({String(component.datasheetRatings?.responseTime || '10ms')})
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Supply & Output</span>
                  <span className="font-mono text-rose-400 font-bold">
                    {String(component.datasheetRatings?.supplyVoltageV || 3.3)}V ({String(component.datasheetRatings?.outputType || 'Analog / Digital')})
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Operating Temp</span>
                  <span className="font-mono text-indigo-400 font-bold">
                    {String(component.datasheetRatings?.operatingTempMinC || -40)}°C to {String(component.datasheetRatings?.operatingTempMaxC || 125)}°C
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Package & Footprint</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.footprint || component.physicalSpec?.packageCode || 'Sensor')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SWITCHES, RELAYS & ELECTROMECHANICAL */}
          {(component.category25Id === 'switches_relays_electromechanical' ||
            type.startsWith('SWITCH_') ||
            type.startsWith('RELAY_') ||
            type.startsWith('SSR_') ||
            type.startsWith('SOLENOID_') ||
            type.startsWith('ELECTROMAGNET_') ||
            type.startsWith('BUZZER_') ||
            type.startsWith('SPEAKER_') ||
            type.includes('HAPTIC') ||
            (component.templateId && component.templateId.startsWith('switch_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Contact Form / Type</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {String(component.datasheetRatings?.contactForm || parameters.contactForm || 'Standard')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Contact / Load Rating</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.contactRating || parameters.contactRating || '10A 250VAC')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Coil / Control Voltage</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.coilVoltageV ? component.datasheetRatings.coilVoltageV + ' VDC' : parameters.coilVoltageV ? parameters.coilVoltageV + ' VDC' : '5 VDC')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Coil Resistance</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.coilResistanceOhm ? component.datasheetRatings.coilResistanceOhm + ' Ω' : '70 Ω')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Dielectric Isolation</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.dielectricStrengthVac ? component.datasheetRatings.dielectricStrengthVac + ' VAC' : '1500 VAC')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Mechanical / Electrical Life</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.lifeCycles ? component.datasheetRatings.lifeCycles + ' ops' : '100,000 ops')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* CONNECTORS & INTERCONNECTION */}
          {(component.category25Id === 'connectors_wiring' ||
            type.startsWith('CONN_') ||
            type.startsWith('HEADER_') ||
            type.startsWith('TERMINAL_') ||
            type.includes('CONNECTOR') ||
            type.includes('SOCKET') ||
            (component.templateId && component.templateId.startsWith('conn_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Positions / Pins</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {String(component.datasheetRatings?.pinCount || parameters.pinCount || component.pins.length || 4)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Pin Pitch</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.pitchMm ? component.datasheetRatings.pitchMm + ' mm' : parameters.pitchMm ? parameters.pitchMm + ' mm' : '2.54 mm')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Current</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.currentRatingA ? component.datasheetRatings.currentRatingA + ' A' : parameters.currentRatingA ? parameters.currentRatingA + ' A' : '3 A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Voltage</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.voltageRatingV ? component.datasheetRatings.voltageRatingV + ' V' : parameters.voltageRatingV ? parameters.voltageRatingV + ' V' : '250 V')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Contact Resistance</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.contactResistanceMOhm ? component.datasheetRatings.contactResistanceMOhm + ' mΩ' : '15 mΩ')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Mating Durability</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.matingCycles ? component.datasheetRatings.matingCycles + ' cycles' : '500 cycles')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* BATTERIES & POWER SOURCES */}
          {(component.category25Id === 'batteries_power_sources' ||
            type.startsWith('BATTERY') ||
            type.startsWith('POWER_SOURCE') ||
            type.startsWith('POWER_SUPPLY') ||
            type.startsWith('DCDC_') ||
            type.startsWith('BENCH_SUPPLY') ||
            type.startsWith('SUPERCAPACITOR_') ||
            type.startsWith('SUPERCAP_') ||
            type.startsWith('SOLAR_') ||
            type.startsWith('FUEL_CELL_') ||
            type.startsWith('HARVESTER_') ||
            type.startsWith('SIM_') ||
            type.startsWith('TEST_EQUIP_') ||
            (component.templateId && component.templateId.startsWith('batt_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Chemistry / Tech</span>
                  <span className="font-mono text-cyan-400 font-bold truncate max-w-[120px]">
                    {String(component.datasheetRatings?.chemistry || parameters.chemistry || 'Electrochemical Cell')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Cell Format / Pack</span>
                  <span className="font-mono text-slate-300 font-bold">
                    {String(component.datasheetRatings?.cellFormat || parameters.cellFormat || 'Standard Cell')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Nominal Voltage</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.nominalVoltageV ? component.datasheetRatings.nominalVoltageV + ' V' : parameters.voltage ? parameters.voltage + ' V' : component.value || '3.7 V')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Capacity</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.capacityMah ? component.datasheetRatings.capacityMah + ' mAh' : parameters.capacityMah ? parameters.capacityMah + ' mAh' : '2600 mAh')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Internal ESR</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.internalResistanceMOhm ? component.datasheetRatings.internalResistanceMOhm + ' mΩ' : parameters.esrMilliOhm ? parameters.esrMilliOhm + ' mΩ' : '35 mΩ')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Max Discharge</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.maxDischargeCurrentMa ? component.datasheetRatings.maxDischargeCurrentMa + ' mA' : parameters.maxDischargeCurrentMa ? parameters.maxDischargeCurrentMa + ' mA' : '5000 mA')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Cycle Life</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.cycleLife ? component.datasheetRatings.cycleLife + ' cycles' : '500 cycles')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ELECTRICAL PROTECTION DEVICES */}
          {(component.category25Id === 'circuit_protection' ||
            type.startsWith('FUSE') ||
            type.startsWith('PPTC') ||
            type.startsWith('TVS') ||
            type.startsWith('MOV') ||
            type.startsWith('GDT') ||
            type.startsWith('ESD') ||
            type.startsWith('TCO') ||
            type.startsWith('INRUSH') ||
            type.startsWith('EFUSE') ||
            type.startsWith('CROWBAR') ||
            type.startsWith('SPD') ||
            (component.templateId && component.templateId.startsWith('prot_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Protection Class</span>
                  <span className="font-mono text-cyan-400 font-bold truncate max-w-[120px]">
                    {String(component.datasheetRatings?.protectionCategory || parameters.protectionCategory || 'Circuit Protection')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Voltage</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.voltageMaxV ? component.datasheetRatings.voltageMaxV + ' V' : parameters.voltageMaxV ? parameters.voltageMaxV + ' V' : '250 V')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated / Trip Current</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.currentMaxA ? component.datasheetRatings.currentMaxA + ' A' : parameters.currentRatingA ? parameters.currentRatingA + ' A' : component.value || '1 A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Clamping / Sparkover</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.clampingVoltageV ? component.datasheetRatings.clampingVoltageV + ' V' : parameters.clampingVoltageV ? parameters.clampingVoltageV + ' V' : 'N/A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Surge / Energy Rating</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.surgeCurrentA ? component.datasheetRatings.surgeCurrentA + ' A' : parameters.energyJoule ? parameters.energyJoule + ' J' : 'Standard')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Response Speed</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.responseSpeed || parameters.responseSpeed || '< 1 ns')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* SWITCHGEAR & CONTROLGEAR */}
          {(component.category25Id === 'switchgear_controlgear' ||
            type.startsWith('CONTACTOR') ||
            type.startsWith('STARTER') ||
            type.startsWith('SOFTSTARTER') ||
            type.startsWith('VFD') ||
            type.startsWith('ISOLATOR') ||
            type.startsWith('CHANGEOVER') ||
            type.startsWith('ATS') ||
            type.startsWith('STS') ||
            type.startsWith('CAM_SWITCH') ||
            type.startsWith('SAFETY_') ||
            type.startsWith('SWITCHGEAR_') ||
            (component.templateId && component.templateId.startsWith('swg_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Control Category</span>
                  <span className="font-mono text-cyan-400 font-bold truncate max-w-[120px]">
                    {String(component.datasheetRatings?.controlCategory || parameters.controlCategory || 'Industrial Switchgear')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Operational Voltage</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {String(component.datasheetRatings?.voltageMaxV ? component.datasheetRatings.voltageMaxV + ' V' : parameters.voltageRating ? parameters.voltageRating + ' V' : '400 V')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Thermal Current (Ith / AC-3)</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.currentMaxA ? component.datasheetRatings.currentMaxA + ' A' : parameters.currentRating ? parameters.currentRating + ' A' : component.value || '9 A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Motor Power Rating</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.powerRatingKw ? component.datasheetRatings.powerRatingKw + ' kW' : parameters.powerKw ? parameters.powerKw + ' kW' : '4.0 kW')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Control Coil Voltage</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.coilVoltageV ? component.datasheetRatings.coilVoltageV + ' V' : parameters.coilVoltageV ? parameters.coilVoltageV + ' V' : '24 VDC / 230 VAC')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Standard / Utilization</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.standard || parameters.standard || 'IEC/EN 60947-4-1 (AC-3)')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ELECTRICAL MEASURING INSTRUMENTS */}
          {(component.category25Id === 'measuring_instruments' ||
            component.category === 'instruments' ||
            type.startsWith('METER_') ||
            (component.templateId && component.templateId.startsWith('meas_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Instrument Type</span>
                  <span className="font-mono text-cyan-400 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.instrument_type || parameters.instrument_type || component.type)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Function</span>
                  <span className="font-mono text-cyan-300 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.measurement_function || parameters.measurement_function || component.subCategory || 'Electrical Measuring Instrument')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Range</span>
                  <span className="font-mono text-amber-400 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.measurement_range || parameters.measurement_range || component.value || '600V / 10A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Accuracy</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.accuracy || parameters.accuracy || (component.datasheetRatings?.accuracyClass ? 'Class ' + component.datasheetRatings.accuracyClass : 'Class 0.5'))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Resolution</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    {String(component.datasheetRatings?.resolution || parameters.resolution || '1 mV / 1 mA')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Category Rating</span>
                  <span className="font-mono text-rose-400 font-bold">
                    {String(component.datasheetRatings?.measurement_category || parameters.measurement_category || 'CAT III 600V / CAT IV 300V')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Input Impedance</span>
                  <span className="font-mono text-blue-400 font-bold">
                    {String(component.datasheetRatings?.input_impedance || parameters.input_impedance || '10 MΩ')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Display Type</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px] truncate max-w-[140px]">
                    {String(component.datasheetRatings?.display_type || parameters.display_type || 'Digital LCD')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Interface</span>
                  <span className="font-mono text-slate-300 font-bold text-[9px] truncate max-w-[140px]">
                    {String(component.datasheetRatings?.communication_interface || parameters.communication_interface || 'USB / RS485')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Calibration</span>
                  <span className="font-mono text-emerald-300 font-bold text-[9px]">
                    {String(component.datasheetRatings?.calibration_status || parameters.calibration_status || 'Factory Calibrated (NIST Traceable)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Simulation Model</span>
                  <span className="font-mono text-teal-300 font-bold text-[9px]">
                    {Boolean(component.datasheetRatings?.simulation_model_available ?? true) ? 'Available (Behavioral MNA)' : 'None'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Datasheet</span>
                  <span className="font-mono text-indigo-400 font-bold text-[9px] truncate max-w-[140px]">
                    {String(component.datasheetRatings?.datasheet_url || parameters.datasheet_url || 'Available online')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ELECTRIC MOTORS & DRIVES */}
          {(component.category25Id === 'motors_drives' ||
            component.category === 'motor_control' ||
            type.startsWith('MOTOR_') ||
            type.startsWith('STEPPER_') ||
            type.startsWith('SERVO_') ||
            type.startsWith('GEAR_MOTOR') ||
            type.startsWith('BRAKE_MOTOR') ||
            type.startsWith('DRIVE_') ||
            (component.templateId && component.templateId.startsWith('mot_'))) && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Motor Type</span>
                  <span className="font-mono text-cyan-400 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.motor_type || parameters.motor_type || component.subCategory || component.type)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Phase / System</span>
                  <span className="font-mono text-cyan-300 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.phase || parameters.phase || 'Three-phase (3~)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Power</span>
                  <span className="font-mono text-emerald-400 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.rated_power || parameters.rated_power || (parameters.powerKw ? parameters.powerKw + ' kW' : '0.75 kW (1.0 HP)'))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Voltage</span>
                  <span className="font-mono text-amber-400 font-bold truncate max-w-[140px]">
                    {String(component.datasheetRatings?.rated_voltage || parameters.rated_voltage || (parameters.voltageV ? parameters.voltageV + ' V' : '400 V'))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Current</span>
                  <span className="font-mono text-blue-400 font-bold">
                    {String(component.datasheetRatings?.rated_current || parameters.rated_current || '1.8 A')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Speed</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {String(component.datasheetRatings?.rated_speed || parameters.rated_speed || (parameters.speedRpm ? parameters.speedRpm + ' RPM' : '1500 RPM'))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Rated Torque</span>
                  <span className="font-mono text-rose-400 font-bold">
                    {String(component.datasheetRatings?.rated_torque || parameters.rated_torque || (parameters.torqueNm ? parameters.torqueNm + ' Nm' : '4.8 Nm'))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Efficiency Class</span>
                  <span className="font-mono text-teal-400 font-bold">
                    {String(component.datasheetRatings?.efficiency || parameters.efficiency || 'IE3 Premium (87.5%)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Mounting (IM Code)</span>
                  <span className="font-mono text-slate-300 font-bold">
                    {String(component.datasheetRatings?.mounting || parameters.mounting || 'IM B3 (Foot)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Cooling (IC Code)</span>
                  <span className="font-mono text-slate-300 font-bold">
                    {String(component.datasheetRatings?.cooling || parameters.cooling || 'IC411 (TEFC)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">IP Rating / Enclosure</span>
                  <span className="font-mono text-amber-300 font-bold">
                    {String(component.datasheetRatings?.IP_rating || parameters.IP_rating || 'IP55')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Duty Cycle</span>
                  <span className="font-mono text-emerald-300 font-bold">
                    {String(component.datasheetRatings?.duty_type || parameters.duty_type || 'S1 (Continuous)')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Datasheet</span>
                  <span className="font-mono text-indigo-400 font-bold text-[9px] truncate max-w-[140px]">
                    {String(component.datasheetRatings?.datasheet_url || parameters.datasheet_url || 'https://eihouseindia.in/datasheets')}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* VOLTAGE REGULATORS */}
          {type.startsWith('REGULATOR_') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="font-semibold uppercase font-mono">Regulated VOUT</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {Number(parameters.vOut ?? (type.includes('7805') ? 5.0 : type.includes('7812') ? 12.0 : 3.3)).toFixed(1)} V
                  </span>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={Number(parameters.vOut ?? (type.includes('7805') ? 5.0 : type.includes('7812') ? 12.0 : 3.3))}
                  onChange={(e) => updateParameter('vOut', parseFloat(e.target.value) || 5.0)}
                  className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* RELAY ACTUATOR & INDUSTRIAL RELAY */}
          {(type.includes('RELAY') || type.includes('CONTACTOR')) && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold uppercase font-mono">Coil Excitation</span>
                <span className={`font-mono font-bold ${parameters.energized ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {parameters.energized ? 'ENERGIZED (Active)' : 'DE-ENERGIZED (Relaxed)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateParameter('energized', !parameters.energized)}
                className={`w-full py-2 px-3 rounded font-mono text-xs font-bold transition-all border ${
                  parameters.energized
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300'
                    : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {parameters.energized ? 'Coil Active (Click to De-energize)' : 'Coil Relaxed (Click to Energize)'}
              </button>
            </div>
          )}

          {/* HARDWARE SPECIFICATION CARD FOR MICROCONTROLLERS */}
          {(type.startsWith('ARDUINO_') || type.startsWith('ESP32') || type.startsWith('STM32') || type.startsWith('RASPBERRY_PI') || component.category === 'microcontrollers') && (() => {
            const getSpecs = () => {
              if (type === 'ARDUINO_UNO') {
                return {
                  chip: 'ATmega328P (8-bit AVR RISC)',
                  clock: '16.0 MHz (Crystal)',
                  memory: '32 KB Flash, 2 KB SRAM, 1 KB EEPROM',
                  voltage: '5.0V Logic (7–12V VIN Barrel)',
                  pinout: '14 Digital I/O (6 PWM ~), 6 Analog (10-bit ADC), 1 UART, 1 I2C, 1 SPI',
                };
              }
              if (type === 'ARDUINO_NANO') {
                return {
                  chip: 'ATmega328P (8-bit AVR RISC, TQFP-32)',
                  clock: '16.0 MHz (Crystal)',
                  memory: '32 KB Flash, 2 KB SRAM, 1 KB EEPROM',
                  voltage: '5.0V Logic (7–12V VIN)',
                  pinout: '14 Digital I/O (6 PWM ~), 8 Analog (A0–A7), 1 UART, 1 I2C, 1 SPI (30 DIP)',
                };
              }
              if (type === 'ARDUINO_MEGA') {
                return {
                  chip: 'ATmega2560 (8-bit AVR RISC, TQFP-100)',
                  clock: '16.0 MHz (Crystal)',
                  memory: '256 KB Flash, 8 KB SRAM, 4 KB EEPROM',
                  voltage: '5.0V Logic (7–12V VIN)',
                  pinout: '54 Digital I/O (15 PWM ~), 16 Analog (A0–A15), 4 UARTs, 1 I2C, 1 SPI',
                };
              }
              if (type.startsWith('ESP32')) {
                return {
                  chip: 'ESP32-WROOM-32 (Tensilica 32-bit Dual Xtensa LX6)',
                  clock: '240.0 MHz',
                  memory: '4 MB SPI Flash, 520 KB SRAM, Wi-Fi 802.11 b/g/n + BLE 4.2',
                  voltage: '3.3V Logic (5V VBUS/VIN via AMS1117-3.3)',
                  pinout: '30 Pins: 18 ADC channels (12-bit), 2 DAC, 3 UART, 2 I2C, 3 SPI, capacitive touch',
                };
              }
              if (type.startsWith('RASPBERRY_PI')) {
                return {
                  chip: 'RP2040 (Dual-Core ARM Cortex-M0+)',
                  clock: '133.0 MHz (Overclockable to 250MHz)',
                  memory: '2 MB QSPI Flash, 264 KB on-chip SRAM in 6 banks',
                  voltage: '3.3V Logic (1.8–5.5V VSYS via buck-boost)',
                  pinout: '40 Pins: 26 Multi-function GPIO, 3 Analog ADC (12-bit), 2 UART, 2 I2C, 2 SPI, 8 PIO State Machines',
                };
              }
              if (type.startsWith('STM32')) {
                return {
                  chip: 'STM32F103C8T6 (ARM 32-bit Cortex-M3)',
                  clock: '72.0 MHz',
                  memory: '64 KB Flash, 20 KB SRAM',
                  voltage: '3.3V Logic (5V Tolerant I/O, 5V VIN)',
                  pinout: '40 DIP Pins: 32 GPIO, 2x 12-bit ADC (10 ch), 3 USART, 2 I2C, 2 SPI, USB 2.0 FS',
                };
              }
              return {
                chip: 'Custom Microcontroller SoC',
                clock: '16.0 MHz',
                memory: 'Integrated Flash / SRAM',
                voltage: '5.0V / 3.3V',
                pinout: 'Configurable General Purpose I/O Headers',
              };
            };
            const specs = getSpecs();
            return (
              <div className="space-y-2.5 p-3 rounded-lg bg-slate-950/90 border border-cyan-800/60 shadow-lg">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-cyan-400" />
                    <span className="font-mono text-xs font-bold text-white uppercase tracking-wider">Hardware Spec</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 font-mono font-bold border border-cyan-700/50">
                    {type.replace('ARDUINO_', '').replace('RASPBERRY_PI_', '')}
                  </span>
                </div>
                <div className="space-y-1.5 font-mono text-[11px]">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-slate-500 shrink-0">Processor:</span>
                    <span className="text-slate-200 text-right font-semibold">{specs.chip}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-slate-500 shrink-0">Clock Speed:</span>
                    <span className="text-amber-400 font-bold">{specs.clock}</span>
                  </div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-slate-500 shrink-0">Memory:</span>
                    <span className="text-slate-300 text-right">{specs.memory}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-slate-500 shrink-0">Logic Voltage:</span>
                    <span className="text-emerald-400 font-bold">{specs.voltage}</span>
                  </div>
                  <div className="pt-1 border-t border-slate-800/80">
                    <div className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-0.5">Pinout Summary:</div>
                    <div className="text-[10px] text-slate-300 leading-relaxed bg-slate-900/60 p-1.5 rounded border border-slate-800">
                      {specs.pinout}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* BOARD POWER SUPPLY (USB CABLE & DC JACK) */}
          {(type.startsWith('ARDUINO_') || type.startsWith('ESP32') || type.startsWith('STM32') || type.startsWith('RASPBERRY_PI') || type.includes('MCU')) && (
            <div className="space-y-3 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 font-bold uppercase">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Board Power Supply</span>
                </span>
                <span className={parameters.dcJackPlugged ? 'text-emerald-400 font-bold' : parameters.usbPlugged !== false ? 'text-cyan-400 font-bold' : 'text-slate-500 font-semibold'}>
                  {parameters.dcJackPlugged ? 'DC 9.0V Active' : parameters.usbPlugged !== false ? 'USB 5.0V Active' : 'Power: OFF (0V)'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900/90 rounded border border-slate-800 font-mono text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateComponent({
                      ...component,
                      parameters: {
                        ...parameters,
                        usbPlugged: false,
                        dcJackPlugged: false,
                      },
                    });
                  }}
                  className={`py-1.5 rounded transition-all cursor-pointer ${
                    parameters.usbPlugged === false && !parameters.dcJackPlugged
                      ? 'bg-rose-950 border border-rose-600 text-rose-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Disconnect all power supplies from board"
                >
                  OFF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateComponent({
                      ...component,
                      parameters: {
                        ...parameters,
                        usbPlugged: true,
                        dcJackPlugged: false,
                      },
                    });
                  }}
                  className={`py-1.5 rounded transition-all cursor-pointer ${
                    parameters.usbPlugged !== false && !parameters.dcJackPlugged
                      ? 'bg-cyan-950 border border-cyan-500 text-cyan-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Connect USB 5.0V Power Cable"
                >
                  USB (5V)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateComponent({
                      ...component,
                      parameters: {
                        ...parameters,
                        usbPlugged: false,
                        dcJackPlugged: true,
                      },
                    });
                  }}
                  className={`py-1.5 rounded transition-all cursor-pointer ${
                    parameters.dcJackPlugged
                      ? 'bg-emerald-950 border border-emerald-500 text-emerald-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Connect 9V/12V DC Barrel Jack Adapter"
                >
                  DC (9V)
                </button>
              </div>
            </div>
          )}

          {/* SENSORS INTERACTIVE SIMULATION SLIDERS */}
          {/* HC-SR04 Ultrasonic Sensor */}
          {(type === 'SENSOR_ULTRASONIC' || type === 'HC_SR04') && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Obstacle Distance</span>
                <span className="text-cyan-400 font-bold">{Number(parameters.distanceCm ?? 50)} cm</span>
              </div>
              <input
                type="range"
                min="2"
                max="400"
                value={Number(parameters.distanceCm ?? 50)}
                onChange={(e) => updateParameter('distanceCm', Number(e.target.value), `${e.target.value} cm`)}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>2 cm</span>
                <span>Echo: {Math.round(Number(parameters.distanceCm ?? 50) * 58.82)} µs</span>
                <span>400 cm</span>
              </div>
            </div>
          )}

          {/* DHT11 / DHT22 Temp & Humidity Sensor */}
          {(type === 'SENSOR_DHT11' || type.includes('DHT')) && (
            <div className="space-y-3 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                  <span className="font-semibold uppercase">Temperature</span>
                  <span className="text-amber-400 font-bold">{Number(parameters.temperatureC ?? 25)} °C</span>
                </div>
                <input
                  type="range"
                  min="-20"
                  max="60"
                  value={Number(parameters.temperatureC ?? 25)}
                  onChange={(e) => updateParameter('temperatureC', Number(e.target.value), `${e.target.value}°C`)}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                  <span className="font-semibold uppercase">Relative Humidity</span>
                  <span className="text-cyan-400 font-bold">{Number(parameters.humidityPercent ?? 50)} %</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="95"
                  value={Number(parameters.humidityPercent ?? 50)}
                  onChange={(e) => updateParameter('humidityPercent', Number(e.target.value), `${e.target.value}%`)}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* PIR Motion Sensor */}
          {type === 'SENSOR_PIR' && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Motion Event</span>
                <span className={parameters.motionDetected ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                  {parameters.motionDetected ? 'MOTION DETECTED (HIGH)' : 'IDLE (LOW)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateParameter('motionDetected', !parameters.motionDetected)}
                className={`w-full py-1.5 px-3 rounded font-mono text-xs font-bold border transition-all cursor-pointer ${
                  parameters.motionDetected
                    ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {parameters.motionDetected ? 'Trigger: Motion Active' : 'Click to Simulate Motion'}
              </button>
            </div>
          )}

          {/* LDR Photoresistor */}
          {type === 'SENSOR_LDR' && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Ambient Light Level</span>
                <span className="text-amber-400 font-bold">{Number(parameters.lux ?? 500)} Lux</span>
              </div>
              <input
                type="range"
                min="10"
                max="5000"
                value={Number(parameters.lux ?? 500)}
                onChange={(e) => {
                  const lux = Number(e.target.value);
                  // R_ldr approx 500k at 10 lux, down to 1k at 5000 lux
                  const r = Math.round(500000 / Math.pow(lux / 10, 0.7));
                  updateParameter('lux', lux);
                  updateParameter('resistance', r, `${r >= 1000 ? (r / 1000).toFixed(1) + 'kΩ' : r + 'Ω'}`);
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>Dark (10 Lux)</span>
                <span>Direct Sun (5000 Lux)</span>
              </div>
            </div>
          )}

          {/* MQ-2 Gas Sensor */}
          {(type === 'SENSOR_MQ2' || type.includes('GAS')) && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Gas Concentration</span>
                <span className="text-rose-400 font-bold">{Number(parameters.gasPpm ?? 300)} PPM</span>
              </div>
              <input
                type="range"
                min="200"
                max="5000"
                value={Number(parameters.gasPpm ?? 300)}
                onChange={(e) => updateParameter('gasPpm', Number(e.target.value), `${e.target.value} PPM`)}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          )}

          {/* IR Obstacle Sensor */}
          {type === 'SENSOR_IR_OBSTACLE' && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Obstacle Detection</span>
                <span className={parameters.obstacleDetected ? 'text-rose-400 font-bold' : 'text-slate-500'}>
                  {parameters.obstacleDetected ? 'OBSTACLE DETECTED (LOW)' : 'CLEAR (HIGH)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => updateParameter('obstacleDetected', !parameters.obstacleDetected)}
                className={`w-full py-1.5 px-3 rounded font-mono text-xs font-bold border transition-all cursor-pointer ${
                  parameters.obstacleDetected
                    ? 'bg-rose-950/70 border-rose-500 text-rose-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {parameters.obstacleDetected ? 'Obstacle In Front' : 'Click to Block IR Beam'}
              </button>
            </div>
          )}

          {/* Soil Moisture Sensor */}
          {type === 'SENSOR_SOIL' && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Soil Moisture</span>
                <span className="text-cyan-400 font-bold">{Number(parameters.moisturePercent ?? 45)} %</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={Number(parameters.moisturePercent ?? 45)}
                onChange={(e) => updateParameter('moisturePercent', Number(e.target.value), `${e.target.value}%`)}
                className="w-full accent-cyan-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>Bone Dry (0%)</span>
                <span>Waterlogged (100%)</span>
              </div>
            </div>
          )}

          {/* MPU-6050 6-DoF IMU (Accelerometer + Gyroscope + Die Temp) */}
          {type === 'SENSOR_MPU6050' && (() => {
            const ax = Number(parameters.accelX ?? 0);
            const ay = Number(parameters.accelY ?? 0);
            const az = Number(parameters.accelZ ?? 1.0);
            const gx = Number(parameters.gyroX ?? 0);
            const gy = Number(parameters.gyroY ?? 0);
            const gz = Number(parameters.gyroZ ?? 0);
            const tempC = Number(parameters.temperatureC ?? 25);
            const mpuPresets = [
              { id: 'flat', label: 'Flat', params: { accelX: 0, accelY: 0, accelZ: 1.0, gyroX: 0, gyroY: 0, gyroZ: 0, temperatureC: 25 } },
              { id: 'tilt-left', label: 'Tilt Left', params: { accelX: -0.75, accelY: 0, accelZ: 0.66, gyroX: 0, gyroY: -45, gyroZ: 0, temperatureC: 26 } },
              { id: 'tilt-right', label: 'Tilt Right', params: { accelX: 0.75, accelY: 0, accelZ: 0.66, gyroX: 0, gyroY: 45, gyroZ: 0, temperatureC: 26 } },
              { id: 'shake', label: 'Shake', params: { accelX: 1.85, accelY: -1.4, accelZ: 1.65, gyroX: 180, gyroY: -165, gyroZ: 210, temperatureC: 28 } },
            ];
            return (
              <div className="space-y-2.5 p-2.5 rounded bg-slate-950 border border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="text-[10px] font-mono font-bold uppercase text-sky-400">
                    MPU-6050 6-DoF IMU (I2C 0x68)
                  </div>
                  <span className="text-[9px] font-mono font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                    Test MPU-6050
                  </span>
                </div>

                {/* One-click preset test bar + live numeric telemetry summary */}
                <div className="grid grid-cols-4 gap-1">
                  {mpuPresets.map((preset) => {
                    const isMatch =
                      Math.abs(ax - preset.params.accelX) < 0.01 &&
                      Math.abs(ay - preset.params.accelY) < 0.01 &&
                      Math.abs(az - preset.params.accelZ) < 0.01 &&
                      Math.abs(gx - preset.params.gyroX) < 1 &&
                      Math.abs(gy - preset.params.gyroY) < 1 &&
                      Math.abs(gz - preset.params.gyroZ) < 1;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          if (!component) return;
                          onUpdateComponent({
                            ...component,
                            parameters: {
                              ...parameters,
                              ...preset.params,
                            },
                          });
                        }}
                        className={`px-1.5 py-1 rounded text-[9px] font-mono font-bold transition-colors cursor-pointer border ${
                          isMatch
                            ? 'bg-sky-600/30 border-sky-400 text-sky-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-1 p-1.5 rounded bg-slate-900/70 border border-slate-800/80 text-[9px] font-mono text-slate-300">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Accel X/Y/Z (g):</span>
                    <span className="text-sky-300 font-bold">
                      {ax.toFixed(2)} / {ay.toFixed(2)} / {az.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Gyro X/Y/Z (°/s):</span>
                    <span className="text-cyan-300 font-bold">
                      {gx.toFixed(0)} / {gy.toFixed(0)} / {gz.toFixed(0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Temp (°C):</span>
                    <span className="text-amber-300 font-bold">{tempC.toFixed(1)} °C</span>
                  </div>
                </div>

                {[
                  { key: 'accelX', label: 'Accel X (g)', min: -2, max: 2, step: 0.05, def: 0 },
                  { key: 'accelY', label: 'Accel Y (g)', min: -2, max: 2, step: 0.05, def: 0 },
                  { key: 'accelZ', label: 'Accel Z (g)', min: -2, max: 2, step: 0.05, def: 1.0 },
                  { key: 'gyroX', label: 'Gyro X (°/s)', min: -250, max: 250, step: 1, def: 0 },
                  { key: 'gyroY', label: 'Gyro Y (°/s)', min: -250, max: 250, step: 1, def: 0 },
                  { key: 'gyroZ', label: 'Gyro Z (°/s)', min: -250, max: 250, step: 1, def: 0 },
                  { key: 'temperatureC', label: 'Die Temp (°C)', min: -20, max: 85, step: 1, def: 25 },
                ].map((axis) => (
                  <div key={axis.key} className="space-y-0.5">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                      <span>{axis.label}</span>
                      <span className="text-sky-400 font-bold">{Number(parameters[axis.key] ?? axis.def)}</span>
                    </div>
                    <input
                      type="range"
                      min={axis.min}
                      max={axis.max}
                      step={axis.step}
                      value={Number(parameters[axis.key] ?? axis.def)}
                      onChange={(e) => updateParameter(axis.key, Number(e.target.value))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            );
          })()}

          {/* SG90 Servo Horn Angle Control */}
          {(type === 'ACTUATOR_SERVO_SG90' || type === 'SERVO_SG90' || type.includes('SERVO')) && (
            <div className="space-y-2 p-2.5 rounded bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                <span className="font-semibold uppercase">Servo Horn Angle</span>
                <span className="text-amber-400 font-bold">{Number(parameters.currentAngle ?? 90)}°</span>
              </div>
              <input
                type="range"
                min="0"
                max="180"
                value={Number(parameters.currentAngle ?? 90)}
                onChange={(e) => updateParameter('currentAngle', Number(e.target.value), `${e.target.value}°`)}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                <span>0°</span>
                <span>Center (90°)</span>
                <span>180°</span>
              </div>
            </div>
          )}

          {/* Auto-Generated Live Sliders for All 17 Taxonomy SENSOR_* Families */}
          {component && isTaxonomyBehavioralSensor(component) && (() => {
            const spec = getTaxonomySensorControlSpec(component);
            const curVal = Number(parameters[spec.paramKey] ?? parameters.value ?? spec.defaultValue);
            const isTriggered = Boolean(parameters.triggered);
            const unitSuffix = spec.unit ? ` ${spec.unit}` : '';
            return (
              <div className="space-y-2.5 p-2.5 rounded bg-slate-950 border border-slate-800">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                  <span className="font-semibold uppercase text-cyan-300">{spec.label}</span>
                  <span className="text-amber-400 font-bold">
                    {curVal}{unitSuffix}
                  </span>
                </div>
                <input
                  type="range"
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={Math.max(spec.min, Math.min(spec.max, Number.isFinite(curVal) ? curVal : spec.defaultValue))}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    updateParameter(spec.paramKey, num, `${num}${unitSuffix}`);
                  }}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                  <span>{spec.min}{unitSuffix}</span>
                  <span>{spec.max}{unitSuffix}</span>
                </div>
                <button
                  type="button"
                  onClick={() => updateParameter('triggered', !isTriggered)}
                  className={`w-full py-1 px-2.5 rounded font-mono text-[10px] font-bold border transition-all cursor-pointer ${
                    isTriggered
                      ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  {isTriggered ? 'Digital Trigger: ACTIVE (DO HIGH)' : 'Digital Threshold: AUTO'}
                </button>
              </div>
            );
          })()}
        </div>

        {/* SECTION 3: REAL-TIME ELECTRICAL TELEMETRY */}
        {simState && (() => {
          const isBurned = Boolean(simState.status === 'BURNED' || simState.burned || simState.isBurnedOut);
          return (
            <div className={`rounded-lg border p-3 space-y-2.5 ${
              isBurned
                ? 'border-rose-700 bg-rose-950/40 text-rose-200'
                : 'border-cyan-900/60 bg-cyan-950/20'
            }`}>
              <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                <div className={`flex items-center gap-1.5 ${isBurned ? 'text-rose-400' : 'text-cyan-400'}`}>
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>{isBurned ? 'CIRCUIT FAULT / DAMAGE TELEMETRY' : 'Real-Time In-Circuit Telemetry'}</span>
                </div>
                {isBurned && (
                  <span className="px-2 py-0.5 rounded bg-rose-900/90 border border-rose-500 text-rose-200 text-[10px] font-bold animate-pulse">
                    BURNED OUT
                  </span>
                )}
              </div>

              {isBurned && simState.fault && (
                <div className="p-2 rounded bg-rose-950 border border-rose-800 text-rose-200 text-[11px] font-mono leading-relaxed">
                  {simState.fault}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="bg-slate-950/90 p-2 rounded border border-slate-800">
                  <div className="text-slate-500 text-[9px] font-semibold">VOLTAGE DROP</div>
                  <div className={`font-bold text-sm mt-0.5 ${isBurned ? 'text-rose-300' : 'text-cyan-300'}`}>
                    {isBurned ? '0.000 V' : `${simState.voltage.toFixed(3)} V`}
                  </div>
                </div>
                <div className="bg-slate-950/90 p-2 rounded border border-slate-800">
                  <div className="text-slate-500 text-[9px] font-semibold">BRANCH CURRENT</div>
                  <div className={`font-bold text-sm mt-0.5 ${isBurned ? 'text-rose-400' : 'text-amber-400'}`}>
                    {isBurned ? '0.00 mA' : `${(simState.current * 1000).toFixed(2)} mA`}
                  </div>
                </div>
              </div>
              <div className="bg-slate-950/90 p-2 rounded border border-slate-800 text-[11px] font-mono flex items-center justify-between">
                <span className="text-slate-500 text-[9px] font-semibold">POWER DISSIPATION</span>
                <span className={`font-bold ${isBurned ? 'text-rose-300 line-through' : 'text-purple-300'}`}>
                  {isBurned ? '0.00 mW' : `${powerMw.toFixed(2)} mW`}
                </span>
              </div>
            </div>
          );
        })()}

        {/* SECTION 4: PCB FOOTPRINT & 3D CAD MODEL MAPPING */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-3">
          <div className="text-[10px] uppercase font-mono text-purple-400 font-bold tracking-wider flex items-center justify-between">
            <span>Physical Representation</span>
            <span className="text-slate-500 font-normal">IPC-7351 Standard</span>
          </div>

          {(() => {
            const compCategory = getCategoryForComponent(component.type, component.category, component.subCategory);
            const availablePackages = PHYSICAL_PACKAGES.filter((p) => p.category === compCategory);
            const currentPresetId = availablePackages.find(
              (p) => p.footprint === component.footprint && p.model3d === component.model3d
            )?.id || 'custom';

            const filteredFootprints = FOOTPRINT_OPTIONS.filter(
              (f) => f.categories.includes(compCategory) || f.categories.includes('all')
            );
            const hasCurrentFp = filteredFootprints.some((f) => f.value === component.footprint);

            const filteredModels = MODEL_3D_OPTIONS.filter(
              (m) => m.categories.includes(compCategory) || m.categories.includes('all')
            );
            const hasCurrentModel = filteredModels.some((m) => m.value === (component.model3d || ''));

            return (
              <div className="space-y-3">
                {/* 1. Package Preset (Context Filtered) */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-300 font-semibold flex items-center justify-between">
                    <span>Physical Package Preset</span>
                    <span className="text-purple-400 font-bold">Auto 2D &amp; 3D Sync</span>
                  </label>
                  <select
                    value={currentPresetId}
                    onChange={(e) => {
                      const pkg = availablePackages.find((p) => p.id === e.target.value);
                      if (pkg) {
                        let mappedType = component.type;
                        if (pkg.id === 'mcu_mega') mappedType = 'ARDUINO_MEGA';
                        else if (pkg.id === 'mcu_uno') mappedType = 'ARDUINO_UNO';
                        else if (pkg.id === 'mcu_nano') mappedType = 'ARDUINO_NANO';
                        else if (pkg.id === 'mcu_esp32') mappedType = 'ESP32_DEVKIT';
                        else if (pkg.id === 'mcu_pico') mappedType = 'RASPBERRY_PI_PICO';
                        else if (pkg.id === 'bt_hc05_module') mappedType = 'MODULE_BLUETOOTH_HC05';
                        else if (pkg.id === 'buzzer_active_5v') mappedType = 'ACTUATOR_BUZZER_ACTIVE';
                        else if (pkg.id === 'led_rgb_5mm') mappedType = 'ACTUATOR_RGB_LED';
                        else if (pkg.id === 'sen_hcsr04') mappedType = 'HC_SR04';
                        else if (pkg.id === 'disp_lcd1602') mappedType = 'DISPLAY_LCD1602';

                        onUpdateComponent({
                          ...component,
                          type: mappedType,
                          packageType: pkg.packageType,
                          footprint: pkg.footprint,
                          model3d: pkg.model3d,
                          parameters: {
                            ...component.parameters,
                            packageType: pkg.packageType,
                            footprint: pkg.footprint,
                            model3d: pkg.model3d,
                          },
                        });
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700/80 rounded px-2.5 py-1.5 text-purple-200 font-mono text-[11px] font-semibold focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    <option value="custom">-- Custom / Manual Configuration --</option>
                    {availablePackages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Package Mounting Technology (THT / SMD / Module / Chassis) */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold flex items-center justify-between">
                    <span>Package Mounting Type</span>
                    <span className="text-slate-500">Assembly</span>
                  </label>
                  <select
                    value={component.packageType || 'THT'}
                    onChange={(e) => {
                      const newPkgType = e.target.value as 'THT' | 'SMD' | 'Module' | 'Chassis';
                      onUpdateComponent({
                        ...component,
                        packageType: newPkgType,
                        parameters: {
                          ...component.parameters,
                          packageType: newPkgType,
                        },
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 font-mono text-[11px] focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    <option value="THT">Through-Hole Technology (THT / DIP)</option>
                    <option value="SMD">Surface Mount Device (SMD / SMT)</option>
                    <option value="Module">Breakout PCB Module (Header Pins)</option>
                    <option value="Chassis">Chassis / Enclosure Mount</option>
                  </select>
                </div>

                {/* 3. PCB Footprint Selection (Strictly Context-Filtered) */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold flex items-center justify-between">
                    <span>PCB Footprint Package</span>
                    <span className="text-slate-500">2D Layout</span>
                  </label>
                  <select
                    value={component.footprint}
                    onChange={(e) => {
                      const newFp = e.target.value;
                      onUpdateComponent({
                        ...component,
                        footprint: newFp,
                        parameters: {
                          ...component.parameters,
                          footprint: newFp,
                        },
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 font-mono text-[11px] focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    {!hasCurrentFp && component.footprint && (
                      <option value={component.footprint}>
                        Current: {component.footprint}
                      </option>
                    )}
                    {filteredFootprints.map((fp) => (
                      <option key={fp.value} value={fp.value}>
                        {fp.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 4. 3D CAD Model Mapping (Strictly Context-Filtered) */}
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold flex items-center justify-between">
                    <span>3D CAD Model Mapping</span>
                    <span className="text-slate-500">WebGL 3D Live</span>
                  </label>
                  <select
                    value={component.model3d || ''}
                    onChange={(e) => {
                      const m3dVal = e.target.value;
                      let mappedType = component.type;
                      if (m3dVal === 'arduino_mega_2560') mappedType = 'ARDUINO_MEGA';
                      else if (m3dVal === 'arduino_uno_r3') mappedType = 'ARDUINO_UNO';
                      else if (m3dVal === 'arduino_nano_v3') mappedType = 'ARDUINO_NANO';
                      else if (m3dVal.startsWith('esp32')) mappedType = 'ESP32_DEVKIT';
                      else if (m3dVal === 'raspberry_pi_pico') mappedType = 'RASPBERRY_PI_PICO';
                      else if (m3dVal === 'module_bluetooth_hc05') mappedType = 'MODULE_BLUETOOTH_HC05';
                      else if (m3dVal === 'buzzer_active_piezo') mappedType = 'ACTUATOR_BUZZER_ACTIVE';
                      else if (m3dVal === 'led_rgb_5mm') mappedType = 'ACTUATOR_RGB_LED';
                      else if (m3dVal === 'hcsr04_ultrasonic') mappedType = 'HC_SR04';
                      else if (m3dVal === 'lcd1602_hd44780') mappedType = 'DISPLAY_LCD1602';

                      onUpdateComponent({
                        ...component,
                        type: mappedType,
                        model3d: m3dVal,
                        parameters: {
                          ...component.parameters,
                          model3d: m3dVal,
                        },
                      });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-slate-300 font-mono text-[11px] focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    {!hasCurrentModel && component.model3d && (
                      <option value={component.model3d}>
                        Current: {component.model3d}
                      </option>
                    )}
                    {filteredModels.map((m3d) => (
                      <option key={m3d.value} value={m3d.value}>
                        {m3d.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 5. Physical Metadata & Accurate Footprint Preview */}
                {(() => {
                  const catComp = lookupCatalogTemplate(component.type, component.templateId);
                  const spec = component.physicalSpec || catComp?.physicalSpec || resolvePhysicalSpec(component);
                  const isMcu =
                    component.type.startsWith('ARDUINO_') ||
                    component.type.startsWith('ESP32') ||
                    component.type.startsWith('RASPBERRY_PI') ||
                    component.type.includes('MCU');

                  const widthMm = spec?.bodyDimensionsMm?.width ?? spec?.dimensionsMm?.width ?? (isMcu ? 68.6 : 19.0);
                  const heightMm = spec?.bodyDimensionsMm?.height ?? spec?.dimensionsMm?.height ?? (isMcu ? 53.4 : 6.3);
                  const depthMm = spec?.bodyDimensionsMm?.depth ?? spec?.dimensionsMm?.depth ?? (isMcu ? 15.0 : 4.5);
                  const cwMm = spec?.courtyardMm?.width ?? (widthMm + 2.0);
                  const cdMm = spec?.courtyardMm?.depth ?? (depthMm + 2.0);
                  const pitchMm = spec?.pinPitchMm ?? 2.54;
                  const mountType = spec?.mountingType ?? (isMcu ? 'Socketed' : 'THT');
                  const pkgCode = spec?.packageCode ?? spec?.packageType ?? component.packageType ?? 'Module';
                  const tier = component.libraryTier ?? 'generic';
                  const placementClass = spec?.placementClass ?? component.placementClass ?? 'single-passive';

                  // Compute dynamic auto-scaled KiCad footprint bounding box
                  const pads = spec?.pads || [];
                  let minX = -cwMm / 2;
                  let maxX = cwMm / 2;
                  let minY = -cdMm / 2;
                  let maxY = cdMm / 2;

                  pads.forEach((p: PadSpec) => {
                    const r = (p.padDiameterMm || 1.8) / 2;
                    if (p.xMm - r < minX) minX = p.xMm - r;
                    if (p.xMm + r > maxX) maxX = p.xMm + r;
                    if (p.yMm - r < minY) minY = p.yMm - r;
                    if (p.yMm + r > maxY) maxY = p.yMm + r;
                  });

                  const padMargin = 2.5;
                  const vbX = minX - padMargin;
                  const vbY = minY - padMargin;
                  const vbW = Math.max(12, (maxX - minX) + 2 * padMargin);
                  const vbH = Math.max(12, (maxY - minY) + 2 * padMargin);

                  return (
                    <div className="space-y-2 pt-1 border-t border-slate-800/80">
                      {/* Physical Spec Engineering Data Card */}
                      <div className="grid grid-cols-2 gap-1.5 p-2 rounded bg-slate-950 border border-slate-800/80 text-[10px] font-mono">
                        <div>
                          <span className="text-slate-500 block">Body Dimensions</span>
                          <span className="text-cyan-400 font-bold">
                            {widthMm} × {depthMm} × {heightMm} mm
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Courtyard Envelope</span>
                          <span className="text-emerald-400 font-bold">
                            {cwMm.toFixed(1)} × {cdMm.toFixed(1)} mm
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Pin Pitch</span>
                          <span className="text-amber-400 font-bold">
                            {pitchMm} mm ({Math.round((pitchMm / 2.54) * 100)} mil)
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Package / Code</span>
                          <span className="text-purple-300 font-bold">{pkgCode}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Mounting Type</span>
                          <span className="text-emerald-400 font-bold">{mountType}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Library Tier</span>
                          <span className="text-indigo-400 font-bold uppercase">{tier}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Placement Class</span>
                          <span className="text-slate-300 font-bold truncate block">{placementClass}</span>
                        </div>
                      </div>

                      {/* Accurate KiCad-Style Footprint SVG Preview */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[9px] uppercase font-mono text-slate-400">
                          <span>KiCad PCB Vector Footprint Preview</span>
                          <span className="text-slate-600 font-bold">IPC-7351 Auto-Scaled</span>
                        </div>
                        <div className="relative w-full h-28 rounded bg-[#07131F] border border-slate-800/80 flex items-center justify-center p-2 overflow-hidden shadow-inner">
                          <svg
                            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
                            className="w-full h-full max-h-24"
                            style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}
                          >
                            {/* Dark PCB Substrate */}
                            <rect
                              x={vbX}
                              y={vbY}
                              width={vbW}
                              height={vbH}
                              rx="1"
                              fill="#091824"
                              stroke="#00878F"
                              strokeWidth={vbW > 50 ? '0.8' : '0.4'}
                            />

                            {/* Dashed Courtyard Envelope */}
                            <rect
                              x={-cwMm / 2}
                              y={-cdMm / 2}
                              width={cwMm}
                              height={cdMm}
                              rx="0.5"
                              fill="#031E2A"
                              stroke="#00C4CC"
                              strokeWidth={vbW > 50 ? '0.5' : '0.25'}
                              strokeDasharray="1.5,1.5"
                              opacity="0.8"
                            />

                            {/* White Silkscreen Body Outline */}
                            <rect
                              x={-widthMm / 2}
                              y={-depthMm / 2}
                              width={widthMm}
                              height={depthMm}
                              rx="0.4"
                              fill="none"
                              stroke="#F8FAFC"
                              strokeWidth={vbW > 50 ? '0.6' : '0.3'}
                              opacity="0.9"
                            />

                            {/* Silkscreen Pin-1 Notch / Dot Indicator */}
                            <circle
                              cx={-widthMm / 2 + Math.min(1.2, widthMm * 0.1)}
                              cy={-depthMm / 2 + Math.min(1.2, depthMm * 0.1)}
                              r={Math.max(0.3, Math.min(0.8, widthMm * 0.04))}
                              fill="#F8FAFC"
                            />

                            {/* Silkscreen Component Label */}
                            <text
                              x="0"
                              y={-depthMm / 2 - 0.6}
                              fill="#94A3B8"
                              fontSize={Math.max(1.5, Math.min(3.2, vbW * 0.05))}
                              fontFamily="monospace"
                              textAnchor="middle"
                              fontWeight="bold"
                            >
                              {pkgCode}
                            </text>

                            {/* Real Plated Pads with Gold Copper Plating, Drills & Pin Numbers */}
                            {pads.map((pad: PadSpec, idx: number) => {
                              const dia = pad.padDiameterMm || 1.8;
                              const hole = pad.drillMm ?? (pad.shape === 'rect' ? 0 : 0.9);
                              const isSquare = pad.shape === 'rect' || idx === 0 || pad.pinNumber === 1 || pad.pinNumber === '1';

                              return (
                                <g key={`pad-${pad.pinId}-${idx}`}>
                                  {isSquare ? (
                                    <rect
                                      x={pad.xMm - dia / 2}
                                      y={pad.yMm - dia / 2}
                                      width={dia}
                                      height={dia}
                                      fill="#F59E0B"
                                      stroke="#D97706"
                                      strokeWidth={dia * 0.08}
                                    />
                                  ) : (
                                    <circle
                                      cx={pad.xMm}
                                      cy={pad.yMm}
                                      r={dia / 2}
                                      fill="#F59E0B"
                                      stroke="#D97706"
                                      strokeWidth={dia * 0.08}
                                    />
                                  )}
                                  {hole > 0 && <circle cx={pad.xMm} cy={pad.yMm} r={hole / 2} fill="#031E2A" />}
                                  <text
                                    x={pad.xMm}
                                    y={pad.yMm + dia * 0.18}
                                    fill="#031E2A"
                                    fontSize={Math.max(0.8, dia * 0.52)}
                                    fontFamily="monospace"
                                    textAnchor="middle"
                                    fontWeight="bold"
                                  >
                                    {pad.pinNumber}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 6. Datasheet & Package Specifications */}
                {(() => {
                  const tax = component.templateId ? extendedCatalogApi?.getTaxonomyEntryById(component.templateId) : undefined;
                  const catComp = lookupCatalogTemplate(component.type, component.templateId);
                  const family = component.familyType || tax?.familyType || catComp?.familyType;
                  const subType = component.subType || tax?.subType || catComp?.subType;
                  const subSubType = component.subSubType || tax?.subSubType || catComp?.subSubType;
                  const series = component.series || tax?.series || catComp?.series;
                  const mfr = component.manufacturer || tax?.manufacturer || catComp?.manufacturer;
                  const mpn =
                    component.partNumber ||
                    component.manufacturerPartNumber ||
                    tax?.partNumber ||
                    tax?.manufacturerPartNumber ||
                    catComp?.partNumber ||
                    catComp?.manufacturerPartNumber;
                  const tempMin = component.operatingTempMinC ?? tax?.operatingTempMinC ?? catComp?.operatingTempMinC;
                  const tempMax = component.operatingTempMaxC ?? tax?.operatingTempMaxC ?? catComp?.operatingTempMaxC;
                  const ratings = component.datasheetRatings || tax?.datasheetRatings || catComp?.datasheetRatings || {};
                  const ratingEntries = Object.entries(ratings).filter(
                    ([k]) => k !== 'id' && k !== 'name' && k !== 'datasheet_url' && k !== 'simulation_model_available'
                  );

                  const resolvedTemplate: ComponentTemplate = {
                    ...(catComp || {}),
                    ...(tax || {}),
                    templateId: component.templateId || catComp?.templateId,
                    type: component.type,
                    name: component.componentName || catComp?.name || component.label || component.type,
                    designatorPrefix: catComp?.designatorPrefix || (component.designator || 'U').replace(/\d+$/, '') || 'U',
                    category: component.category,
                    familyType: family,
                    subType,
                    subSubType,
                    series,
                    manufacturer: mfr,
                    partNumber: mpn,
                    manufacturerPartNumber: component.manufacturerPartNumber || mpn,
                    datasheetUrl: component.datasheetUrl || tax?.datasheetUrl || catComp?.datasheetUrl,
                    operatingTempMinC: tempMin,
                    operatingTempMaxC: tempMax,
                    datasheetRatings: ratings,
                    electricalParameters: component.parameters || catComp?.electricalParameters,
                    defaultValue: component.value || catComp?.defaultValue || '',
                    defaultParams: component.parameters || catComp?.defaultParams || {},
                    pins: component.pins,
                    footprint: component.footprint || catComp?.footprint || 'Standard',
                    packageType: component.packageType || catComp?.packageType,
                    mountingType: component.physicalSpec?.mountingType || catComp?.mountingType,
                    physicalSpec: component.physicalSpec || catComp?.physicalSpec,
                    width: component.width || catComp?.width || 60,
                    height: component.height || catComp?.height || 40,
                    symbolSvg: catComp?.symbolSvg || 'ic',
                    description: catComp?.description || `${component.label || component.type} (${mpn || component.value})`,
                    simulationModel: component.simulationModel || catComp?.simulationModel,
                    libraryTier: component.libraryTier || catComp?.libraryTier,
                  };
                  const dsLinks = resolveCatalogDatasheetLinks(resolvedTemplate);

                  return (
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] uppercase font-mono text-cyan-400 font-semibold flex items-center gap-1">
                          <span>📋 Datasheet &amp; Package Specifications</span>
                        </label>
                        {component.lockedDatasheetRatings && (
                          <span className="text-[9px] font-mono text-amber-400 bg-amber-950/60 px-1.5 py-0.2 rounded border border-amber-800/40">
                            Locked Ratings
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded p-2 text-[10px] font-mono space-y-1.5">
                        {family && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Family Type:</span>
                            <span className="font-semibold text-cyan-300 text-right max-w-[180px] truncate" title={family}>{family}</span>
                          </div>
                        )}
                        {subType && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Subtype:</span>
                            <span className="font-semibold text-slate-200 text-right max-w-[180px] truncate" title={subType}>{subType}</span>
                          </div>
                        )}
                        {subSubType && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Preset / Variant:</span>
                            <span className="font-semibold text-emerald-400 text-right max-w-[180px] truncate" title={subSubType}>{subSubType}</span>
                          </div>
                        )}
                        {series && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Series:</span>
                            <span className="font-semibold text-purple-300 text-right max-w-[180px] truncate" title={series}>{series}</span>
                          </div>
                        )}
                        {(mfr || mpn) && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Part / MPN:</span>
                            <span className="font-semibold text-slate-300 truncate max-w-[180px]" title={`${mfr || ''} ${mpn || ''}`}>
                              {mfr ? `${mfr} ` : ''}{mpn || ''}
                            </span>
                          </div>
                        )}
                        {(tempMin !== undefined || tempMax !== undefined) && (
                          <div className="flex justify-between items-center text-slate-300">
                            <span className="text-slate-500">Operating Temp:</span>
                            <span className="font-semibold text-amber-300">
                              {tempMin !== undefined ? `${tempMin}°C` : '-55°C'} to {tempMax !== undefined ? `+${tempMax}°C` : '+125°C'}
                            </span>
                          </div>
                        )}

                        {ratingEntries.length > 0 && (
                          <div className="pt-1.5 mt-1 border-t border-slate-800/80 space-y-1">
                            <span className="text-slate-400 font-bold block text-[9px] uppercase tracking-wider">
                              Electrical Ratings:
                            </span>
                            <div className="grid grid-cols-2 gap-1 text-[9px]">
                              {ratingEntries.map(([k, v]) => (
                                <div key={k} className="bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-800/60 flex justify-between gap-1">
                                  <span className="text-slate-500 capitalize truncate" title={k}>
                                    {k.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                                  </span>
                                  <span className="text-slate-300 font-semibold shrink-0 max-w-[90px] truncate" title={String(v)}>
                                    {String(v)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Working Datasheet Actions */}
                        <div className="pt-2 mt-1.5 border-t border-slate-800/80 grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDatasheetModalOpen(true)}
                            className="py-1.5 px-2 rounded bg-cyan-600/20 hover:bg-cyan-600/35 border border-cyan-500/50 text-cyan-300 font-semibold text-[10px] flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            title="Open Full Interactive Engineering Datasheet & Pinout"
                          >
                            <FileText className="w-3 h-3" />
                            <span>View Datasheet</span>
                          </button>
                          <a
                            href={dsLinks.verifiedManufacturerUrl || dsLinks.allDataSheetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-[10px] flex items-center justify-center gap-1 transition-colors"
                            title={dsLinks.verifiedManufacturerUrl ? 'Open Official Manufacturer Datasheet' : `Search ${dsLinks.cleanSearchTerm} on AllDataSheet`}
                          >
                            <span>{dsLinks.verifiedManufacturerUrl ? 'Mfr PDF' : 'AllDataSheet'}</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        </div>
                      </div>

                      {datasheetModalOpen && (
                        <div
                          className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
                          onClick={() => setDatasheetModalOpen(false)}
                        >
                          <div
                            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl border border-slate-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
                              <span className="font-mono text-xs font-bold text-slate-600 uppercase">
                                Interactive Engineering Datasheet · {dsLinks.partNumber}
                              </span>
                              <div className="flex items-center gap-2">
                                <a
                                  href={dsLinks.localDatasheetUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                                >
                                  <span>Open Full Page</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setDatasheetModalOpen(false)}
                                  className="rounded-md p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                  aria-label="Close datasheet modal"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <CatalogDatasheetView entry={resolvedTemplate} isModal />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })()}
        </div>

        {/* SECTION 5: ELECTRICAL PIN CONNECTIONS & NETLIST MAP */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase font-mono text-slate-400 font-semibold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              <span>Terminal Pins &amp; Netlist ({component.pins.length})</span>
            </label>
            <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800 text-[9px] font-mono">
              <button
                type="button"
                onClick={() => setPinFilterMode('all')}
                className={`px-1.5 py-0.5 rounded transition-colors ${
                  pinFilterMode === 'all'
                    ? 'bg-slate-800 text-white font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({component.pins.length})
              </button>
              <button
                type="button"
                onClick={() => setPinFilterMode('connected')}
                className={`px-1.5 py-0.5 rounded transition-colors ${
                  pinFilterMode === 'connected'
                    ? 'bg-emerald-950 text-emerald-300 font-bold border border-emerald-700/60'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Connected
              </button>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded divide-y divide-slate-800/80 font-mono text-[10px] max-h-56 overflow-y-auto">
            {component.pins
              .map((pin) => {
                const connectedWire = wires?.find(
                  (w) =>
                    (w.fromCompId === component.id && w.fromPinId === pin.id) ||
                    (w.toCompId === component.id && w.toPinId === pin.id)
                );
                let targetDesc = 'NC (Floating)';
                let netLabel = 'Unconnected';
                let isConnected = false;

                if (connectedWire) {
                  isConnected = true;
                  const isFrom = connectedWire.fromCompId === component.id && connectedWire.fromPinId === pin.id;
                  const otherCompId = isFrom ? connectedWire.toCompId : connectedWire.fromCompId;
                  const otherPinId = isFrom ? connectedWire.toPinId : connectedWire.fromPinId;
                  const otherComp = components?.find((c) => c.id === otherCompId);
                  const otherPin = otherComp?.pins.find((p) => p.id === otherPinId);
                  targetDesc = `${otherComp?.designator || otherComp?.label || otherCompId} (${otherPin?.name || otherPinId})`;
                  netLabel = connectedWire.netName || `Net_${connectedWire.id.slice(0, 5)}`;
                }

                return { pin, connectedWire, targetDesc, netLabel, isConnected };
              })
              .filter((item) => (pinFilterMode === 'connected' ? item.isConnected : true))
              .map(({ pin, isConnected, netLabel, targetDesc }) => (
                <div key={pin.id} className="p-2 flex items-center justify-between text-slate-300 gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isConnected ? 'bg-emerald-400 ring-2 ring-emerald-500/30' : 'bg-slate-600'
                      }`}
                    />
                    <span className="font-bold text-slate-200 shrink-0">{pin.name}</span>
                    <span className="text-slate-500 text-[9px] shrink-0">[{pin.id}]</span>
                  </div>

                  {isConnected ? (
                    <div className="flex items-center gap-1 text-[9px] truncate text-right">
                      <span className="text-amber-400 font-bold bg-amber-950/60 px-1 py-0.2 rounded border border-amber-800/40 shrink-0">
                        {netLabel}
                      </span>
                      <span className="text-slate-500">➔</span>
                      <span className="text-emerald-300 font-semibold truncate">{targetDesc}</span>
                    </div>
                  ) : (
                    <span className="text-slate-500 text-[9px] italic">NC (Floating)</span>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/80 flex items-center gap-2">
        <button
          onClick={() => onRotateComponent(component.id)}
          className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center justify-center gap-1.5 font-medium transition-colors text-xs"
          title="Rotate 90 degrees clockwise (R key)"
        >
          <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>Rotate 90°</span>
        </button>

        {onDuplicateComponent && (
          <button
            onClick={() => onDuplicateComponent(component.id)}
            className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center justify-center gap-1.5 font-medium transition-colors text-xs"
            title="Duplicate component (Ctrl+D)"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>Duplicate</span>
          </button>
        )}

        {onMirrorComponent && (
          <button
            onClick={() => onMirrorComponent(component.id)}
            className="py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center justify-center gap-1.5 font-medium transition-colors text-xs"
            title="Mirror horizontally"
          >
            <FlipHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Mirror</span>
          </button>
        )}

        <button
          onClick={() => onDeleteComponent(component.id)}
          className="py-1.5 px-3 bg-rose-950/80 hover:bg-rose-900 text-rose-300 rounded border border-rose-800/60 transition-colors text-xs"
          title="Delete Component (Del key)"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
