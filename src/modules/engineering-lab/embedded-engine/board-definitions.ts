export type CpuEmulationLevel =
  | 'high_level_api'
  | 'instruction_set_emulation'
  | 'non_executable_codegen';

export type PhysicalUploadMethod =
  | 'web_serial_bootloader'
  | 'drag_drop_uf2'
  | 'stlink_swd_webusb'
  | 'manual_binary_download';

export interface TargetBoardSpec {
  id: string;
  name: string;
  shortName: string;
  mcu: string;
  architecture: string;
  flashBytes: number;
  flashLabel: string;
  ramBytes: number;
  ramLabel: string;
  clockMhz: number;
  supportedCompiler: string;
  buildFormat: '.hex' | '.bin' | '.uf2' | '.elf';
  runtime: string;
  cpuEmulationLevel: CpuEmulationLevel;
  supportedPeripherals: string[];
  unsupportedPeripherals: string[];
  physicalUploadAvailability: PhysicalUploadMethod;
  simulationEngine: string;
  isExecutable: boolean;
  limitations: string;
  defaultSketch: string;
  pinout: { pin: number | string; name: string; type: 'digital' | 'analog' | 'power' | 'comm' }[];
}

export const TARGET_BOARDS: TargetBoardSpec[] = [
  {
    id: 'arduino-uno',
    name: 'Arduino Uno R3',
    shortName: 'Uno R3',
    mcu: 'ATmega328P',
    architecture: 'AVR 8-bit RISC (16 MHz)',
    flashBytes: 32256,
    flashLabel: '32 KB (0.5 KB used by bootloader)',
    ramBytes: 2048,
    ramLabel: '2 KB SRAM',
    clockMhz: 16,
    supportedCompiler: 'avr-gcc 12.2.0 (C++17 / Arduino Core 1.8.x)',
    buildFormat: '.hex',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['14 Digital GPIO (6 PWM)', '6 Analog Inputs (10-bit ADC)', 'UART (Serial.print/println)', 'millis/micros timer', 'delay/delayMicroseconds'],
    unsupportedPeripherals: ['Direct AVR machine binary opcodes', 'Hardware Watchdog reset', 'Hardware timer interrupt registers (TCCR1A, etc.)', 'EEPROM endurance fatigue'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes standard Arduino C++ APIs. Does not execute raw compiled .hex AVR machine opcodes or direct hardware register manipulation.',
    defaultSketch: `// Arduino Uno R3 - Virtual Firmware
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("[SYSTEM] Arduino Uno R3 initialized");
}

void loop() {
  digitalWrite(13, HIGH);
  Serial.println("LED Built-in: HIGH (5V)");
  delay(1000);
  digitalWrite(13, LOW);
  Serial.println("LED Built-in: LOW (0V)");
  delay(1000);
}`,
    pinout: [
      { pin: 0, name: 'RX0 (D0)', type: 'comm' },
      { pin: 1, name: 'TX0 (D1)', type: 'comm' },
      { pin: 2, name: 'D2 (INT0)', type: 'digital' },
      { pin: 3, name: 'D3 (PWM)', type: 'digital' },
      { pin: 4, name: 'D4', type: 'digital' },
      { pin: 5, name: 'D5 (PWM)', type: 'digital' },
      { pin: 6, name: 'D6 (PWM)', type: 'digital' },
      { pin: 7, name: 'D7', type: 'digital' },
      { pin: 8, name: 'D8', type: 'digital' },
      { pin: 9, name: 'D9 (PWM)', type: 'digital' },
      { pin: 10, name: 'D10 (SS/PWM)', type: 'digital' },
      { pin: 11, name: 'D11 (MOSI/PWM)', type: 'digital' },
      { pin: 12, name: 'D12 (MISO)', type: 'digital' },
      { pin: 13, name: 'D13 (SCK/LED)', type: 'digital' },
      { pin: 'A0', name: 'A0', type: 'analog' },
      { pin: 'A1', name: 'A1', type: 'analog' },
      { pin: 'A2', name: 'A2', type: 'analog' },
      { pin: 'A3', name: 'A3', type: 'analog' },
      { pin: 'A4', name: 'A4 (SDA)', type: 'analog' },
      { pin: 'A5', name: 'A5 (SCL)', type: 'analog' },
    ],
  },
  {
    id: 'arduino-mega',
    name: 'Arduino Mega 2560',
    shortName: 'Mega 2560',
    mcu: 'ATmega2560',
    architecture: 'AVR 8-bit RISC (16 MHz)',
    flashBytes: 262144,
    flashLabel: '256 KB (8 KB used by bootloader)',
    ramBytes: 8192,
    ramLabel: '8 KB SRAM',
    clockMhz: 16,
    supportedCompiler: 'avr-gcc 12.2.0 (Arduino AVR Core)',
    buildFormat: '.hex',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['54 Digital GPIO (15 PWM)', '16 Analog Inputs (A0-A15)', 'Hardware UART0-UART3 APIs', 'GPIO matrix'],
    unsupportedPeripherals: ['External Memory Interface (XMEM)', 'Direct register writes (PORTA-PORTL)', 'Low-level timer capture interrupts'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'High-level multi-UART and GPIO API execution; hardware bus timing is approximated in JS event loop.',
    defaultSketch: `// Arduino Mega 2560 - Multi-UART Firmware
void setup() {
  Serial.begin(115200);
  pinMode(13, OUTPUT);
  Serial.println("[SYSTEM] Arduino Mega 2560 Ready (54 I/O, 4 UARTs)");
}

void loop() {
  digitalWrite(13, HIGH);
  Serial.println("Mega Tick: HIGH");
  delay(500);
  digitalWrite(13, LOW);
  Serial.println("Mega Tick: LOW");
  delay(500);
}`,
    pinout: [
      { pin: 13, name: 'D13 (LED)', type: 'digital' },
      { pin: 0, name: 'RX0', type: 'comm' },
      { pin: 1, name: 'TX0', type: 'comm' },
      { pin: 18, name: 'TX1', type: 'comm' },
      { pin: 19, name: 'RX1', type: 'comm' },
      { pin: 'A0', name: 'A0', type: 'analog' },
      { pin: 'A15', name: 'A15', type: 'analog' },
    ],
  },
  {
    id: 'arduino-nano',
    name: 'Arduino Nano V3',
    shortName: 'Nano V3',
    mcu: 'ATmega328P',
    architecture: 'AVR 8-bit RISC (16 MHz)',
    flashBytes: 30720,
    flashLabel: '32 KB (2 KB used by bootloader)',
    ramBytes: 2048,
    ramLabel: '2 KB SRAM',
    clockMhz: 16,
    supportedCompiler: 'avr-gcc 12.2.0 (Arduino Nano target)',
    buildFormat: '.hex',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['14 Digital GPIO (6 PWM)', '8 Analog Inputs (A0-A7)', 'UART Serial', 'Basic PWM'],
    unsupportedPeripherals: ['Direct assembly instruction execution', 'Sleep power modes', 'Direct bitwise PORT writes'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Behavioral execution of standard sketch functions; pins A6 and A7 lack internal pullups per ATmega328P datasheet.',
    defaultSketch: `// Arduino Nano - Compact Controller
void setup() {
  pinMode(13, OUTPUT);
  Serial.begin(9600);
  Serial.println("[NANO] Sub-system online");
}

void loop() {
  digitalWrite(13, HIGH);
  delay(250);
  digitalWrite(13, LOW);
  delay(250);
  Serial.println("Nano Heartbeat Active");
}`,
    pinout: [
      { pin: 13, name: 'D13 (LED)', type: 'digital' },
      { pin: 'A0', name: 'A0', type: 'analog' },
      { pin: 'A7', name: 'A7 (Analog-only)', type: 'analog' },
    ],
  },
  {
    id: 'esp32',
    name: 'ESP32 Dev Module (WROOM-32)',
    shortName: 'ESP32',
    mcu: 'ESP32-D0WDQ6',
    architecture: 'Xtensa Dual-Core 32-bit LX6 (240 MHz)',
    flashBytes: 4194304,
    flashLabel: '4 MB SPI Flash',
    ramBytes: 532480,
    ramLabel: '520 KB SRAM',
    clockMhz: 240,
    supportedCompiler: 'xtensa-esp32-elf-gcc (ESP-IDF / Arduino ESP32 Core)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['Digital GPIO', 'ADC Analog Inputs', 'LEDC PWM', 'Serial UART output', 'Basic Virtual Sensor reading'],
    unsupportedPeripherals: ['Hardware 802.11 Wi-Fi baseband & RF physics', 'Bluetooth BLE controller', 'FreeRTOS preemptive dual-core scheduler', 'Hardware crypto acceleration'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'WiFi/BLE RF physics is virtualized via mock APIs; FreeRTOS dual-core tasks execute cooperatively in the browser event loop.',
    defaultSketch: `// ESP32 Dual-Core DevKit Firmware
#define LED_PIN 2

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("[ESP32] Xtensa Dual-Core 240MHz Booted");
  Serial.println("[WIFI] Scanning SSIDs (Virtual)... 4 APs found");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  Serial.println("ESP32 Sensor Read: Temperature=24.6C, Pressure=1013hPa");
  delay(1000);
  digitalWrite(LED_PIN, LOW);
  delay(1000);
}`,
    pinout: [
      { pin: 2, name: 'GPIO 2 (LED)', type: 'digital' },
      { pin: 4, name: 'GPIO 4', type: 'digital' },
      { pin: 16, name: 'GPIO 16 (RX2)', type: 'comm' },
      { pin: 17, name: 'GPIO 17 (TX2)', type: 'comm' },
      { pin: 34, name: 'GPIO 34 (ADC1_CH6)', type: 'analog' },
    ],
  },
  {
    id: 'esp32-s3',
    name: 'ESP32-S3 DevKitC-1',
    shortName: 'ESP32-S3',
    mcu: 'ESP32-S3-WROOM-1',
    architecture: 'Xtensa Dual-Core 32-bit LX7 with Vector Extensions (240 MHz)',
    flashBytes: 8388608,
    flashLabel: '8 MB Octal SPI Flash',
    ramBytes: 524288,
    ramLabel: '512 KB SRAM + 2MB PSRAM',
    clockMhz: 240,
    supportedCompiler: 'xtensa-esp32s3-elf-gcc (ESP-IDF v5.x / Arduino Core)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['45 Digital GPIO (LEDC PWM)', '12-bit ADC', 'Hardware UART / SPI / I2C', 'External Interrupts', 'GPIO 48 Built-in RGB/Status LED'],
    unsupportedPeripherals: ['Xtensa LX7 Vector Instructions', 'Hardware USB-OTG PHY', 'Octal SPI PSRAM timing', 'Wi-Fi/BLE radio'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes high-level ESP32-S3 Arduino/ESP-IDF APIs in browser. Xtensa LX7 vector instructions and native USB-OTG PHY are approximated.',
    defaultSketch: `// ESP32-S3 DevKitC-1 Firmware
#define RGB_LED 48

void setup() {
  Serial.begin(115200);
  pinMode(RGB_LED, OUTPUT);
  Serial.println("[ESP32-S3] Booted (GPIO48 LED Active)");
}

void loop() {
  digitalWrite(RGB_LED, HIGH);
  delay(800);
  digitalWrite(RGB_LED, LOW);
  delay(800);
}`,
    pinout: [
      { pin: 48, name: 'GPIO 48 (RGB LED)', type: 'digital' },
      { pin: 43, name: 'GPIO 43 (UART0 TX)', type: 'comm' },
      { pin: 44, name: 'GPIO 44 (UART0 RX)', type: 'comm' },
      { pin: 10, name: 'GPIO 10 (FSPICS0 / SS)', type: 'comm' },
      { pin: 11, name: 'GPIO 11 (FSPID / MOSI)', type: 'comm' },
      { pin: 12, name: 'GPIO 12 (FSPICLK / SCK)', type: 'comm' },
      { pin: 13, name: 'GPIO 13 (FSPIQ / MISO)', type: 'comm' },
      { pin: 8, name: 'GPIO 8 (I2C SDA)', type: 'comm' },
      { pin: 9, name: 'GPIO 9 (I2C SCL)', type: 'comm' },
      { pin: 19, name: 'GPIO 19 (USB D-)', type: 'comm' },
      { pin: 20, name: 'GPIO 20 (USB D+)', type: 'comm' },
    ],
  },
  {
    id: 'esp32-c3',
    name: 'ESP32-C3 RISC-V Mini',
    shortName: 'ESP32-C3',
    mcu: 'ESP32-C3FN4',
    architecture: 'RISC-V 32-bit Single-Core RV32IMC (160 MHz)',
    flashBytes: 4194304,
    flashLabel: '4 MB Embedded Flash',
    ramBytes: 409600,
    ramLabel: '400 KB SRAM',
    clockMhz: 160,
    supportedCompiler: 'riscv32-esp-elf-gcc (ESP-IDF v5.x)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['22 Digital GPIO (LEDC PWM)', '12-bit ADC', 'Hardware UART / SPI / I2C', 'External Interrupts', 'GPIO 8 Built-in LED'],
    unsupportedPeripherals: ['RV32IMC hardware instruction pipeline', 'Hardware crypto accelerator (AES/SHA)', 'Wi-Fi/BLE radio'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes high-level ESP32-C3 Arduino/ESP-IDF APIs in browser. RISC-V hardware pipeline and RF radio are virtualized.',
    defaultSketch: `// ESP32-C3 RISC-V Firmware
#define STATUS_PIN 8

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_PIN, OUTPUT);
  Serial.println("[ESP32-C3] RISC-V Booted (GPIO8 LED)");
}

void loop() {
  digitalWrite(STATUS_PIN, HIGH);
  delay(500);
  digitalWrite(STATUS_PIN, LOW);
  delay(500);
}`,
    pinout: [
      { pin: 8, name: 'GPIO 8 (LED / SDA)', type: 'digital' },
      { pin: 9, name: 'GPIO 9 (BOOT / SCL)', type: 'digital' },
      { pin: 0, name: 'GPIO 0 (ADC1_CH0)', type: 'analog' },
      { pin: 4, name: 'GPIO 4 (SCK)', type: 'comm' },
      { pin: 5, name: 'GPIO 5 (MISO)', type: 'comm' },
      { pin: 6, name: 'GPIO 6 (MOSI)', type: 'comm' },
      { pin: 7, name: 'GPIO 7 (SS)', type: 'comm' },
      { pin: 20, name: 'GPIO 20 (UART0 RX)', type: 'comm' },
      { pin: 21, name: 'GPIO 21 (UART0 TX)', type: 'comm' },
    ],
  },
  {
    id: 'esp8266',
    name: 'NodeMCU V3 ESP8266 (ESP-12E)',
    shortName: 'ESP8266',
    mcu: 'ESP8266EX',
    architecture: 'Tensilica L106 32-bit RISC (80/160 MHz)',
    flashBytes: 4194304,
    flashLabel: '4 MB SPI Flash',
    ramBytes: 81920,
    ramLabel: '80 KB User SRAM',
    clockMhz: 80,
    supportedCompiler: 'xtensa-lx106-elf-gcc (Arduino ESP8266 Core)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['11 Digital GPIO (D0-D8)', '1x 10-bit ADC (A0)', 'Hardware SPI (D5-D8) / I2C (D1-D2)', 'UART (TX/RX)', 'External Interrupts', 'D4 / GPIO2 Active-Low LED'],
    unsupportedPeripherals: ['802.11b/g/n RF physical layer', 'Hardware TCP/IP Offload'],
    physicalUploadAvailability: 'web_serial_bootloader',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes standard ESP8266 Arduino APIs; Wi-Fi RF stack is virtualized and onboard blue LED on D4/GPIO2 is active-low.',
    defaultSketch: `// NodeMCU ESP8266 - Blink Built-in LED (Active-Low D4 / GPIO2)
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(115200);
  Serial.println("[ESP8266] NodeMCU V3 Initialized");
}

void loop() {
  digitalWrite(LED_BUILTIN, LOW);  // Active-low LED ON
  delay(500);
  digitalWrite(LED_BUILTIN, HIGH); // Active-low LED OFF
  delay(500);
}`,
    pinout: [
      { pin: 'D0', name: 'D0 (GPIO16)', type: 'digital' },
      { pin: 'D1', name: 'D1 (GPIO5 / SCL)', type: 'comm' },
      { pin: 'D2', name: 'D2 (GPIO4 / SDA)', type: 'comm' },
      { pin: 'D3', name: 'D3 (GPIO0 / FLASH)', type: 'digital' },
      { pin: 'D4', name: 'D4 (GPIO2 / Active-Low LED)', type: 'digital' },
      { pin: 'D5', name: 'D5 (GPIO14 / SCK)', type: 'comm' },
      { pin: 'D6', name: 'D6 (GPIO12 / MISO)', type: 'comm' },
      { pin: 'D7', name: 'D7 (GPIO13 / MOSI)', type: 'comm' },
      { pin: 'D8', name: 'D8 (GPIO15 / CS)', type: 'comm' },
      { pin: 'A0', name: 'A0 (10-bit ADC)', type: 'analog' },
      { pin: 'RX', name: 'RX (GPIO3)', type: 'comm' },
      { pin: 'TX', name: 'TX (GPIO1)', type: 'comm' },
    ],
  },
  {
    id: 'stm32f103',
    name: 'STM32F103C8T6 (Blue Pill)',
    shortName: 'STM32F103',
    mcu: 'STM32F103C8T6',
    architecture: 'ARM 32-bit Cortex-M3 (72 MHz)',
    flashBytes: 65536,
    flashLabel: '64 KB Flash (Up to 128 KB on some batches)',
    ramBytes: 20480,
    ramLabel: '20 KB SRAM',
    clockMhz: 72,
    supportedCompiler: 'arm-none-eabi-gcc (STM32duino / STM32CubeHAL)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['37 Digital GPIO', '12-bit ADC (PA0-PA7, PB0-PB1)', 'SPI1 / I2C1 / USART1 APIs', 'External Interrupts', 'PC13 Active-Low User LED'],
    unsupportedPeripherals: ['ARM Cortex-M3 Thumb-2 binary instruction execution', 'Hardware CAN bus controller', 'DMA controller', 'Hardware USB PHY'],
    physicalUploadAvailability: 'stlink_swd_webusb',
    simulationEngine: 'High-Level STM32duino / Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes high-level STM32duino C++ APIs (PC13 active-low user LED, GPIO, SPI, I2C, ADC, Interrupts). Raw Thumb-2 opcodes are not executed.',
    defaultSketch: `// STM32F103 Blue Pill - Active-Low PC13 LED
#define LED_PIN PC13

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(LED_PIN, LOW);
  delay(100);
  digitalWrite(LED_PIN, HIGH);
  delay(900);
}`,
    pinout: [
      { pin: 'PC13', name: 'PC13 (User LED, Active-Low)', type: 'digital' },
      { pin: 'PA0', name: 'PA0 (ADC0 / WKUP)', type: 'analog' },
      { pin: 'PA4', name: 'PA4 (SPI1 NSS)', type: 'comm' },
      { pin: 'PA5', name: 'PA5 (SPI1 SCK)', type: 'comm' },
      { pin: 'PA6', name: 'PA6 (SPI1 MISO)', type: 'comm' },
      { pin: 'PA7', name: 'PA7 (SPI1 MOSI)', type: 'comm' },
      { pin: 'PA9', name: 'PA9 (USART1 TX)', type: 'comm' },
      { pin: 'PA10', name: 'PA10 (USART1 RX)', type: 'comm' },
      { pin: 'PB6', name: 'PB6 (I2C1 SCL)', type: 'comm' },
      { pin: 'PB7', name: 'PB7 (I2C1 SDA)', type: 'comm' },
    ],
  },
  {
    id: 'stm32-nucleo-f401',
    name: 'STM32 Nucleo-F401RE',
    shortName: 'Nucleo-F401',
    mcu: 'STM32F401RET6',
    architecture: 'ARM 32-bit Cortex-M4 with FPU (84 MHz)',
    flashBytes: 524288,
    flashLabel: '512 KB Flash',
    ramBytes: 98304,
    ramLabel: '96 KB SRAM',
    clockMhz: 84,
    supportedCompiler: 'arm-none-eabi-gcc (Mbed OS / STM32CubeIDE)',
    buildFormat: '.bin',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['GPIO (PA/PB/PC & Arduino Headers)', '12-bit ADC', 'SPI1 / I2C1 / USART2', 'External Interrupts', 'PA5 / D13 Green User LED'],
    unsupportedPeripherals: ['ARM Cortex-M4F binary execution', 'Hardware Floating Point Unit (FPU)', 'DMA 2', 'USB OTG FS'],
    physicalUploadAvailability: 'stlink_swd_webusb',
    simulationEngine: 'High-Level STM32duino / Mbed API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Executes high-level STM32 C++/Arduino APIs (PA5 Green LED, PC13 Button, SPI, I2C, ADC, Interrupts). Raw ARM ELF opcodes are not executed.',
    defaultSketch: `// STM32 Nucleo-F401RE Firmware
#define USER_BUTTON PC13
#define GREEN_LED PA5

void setup() {
  pinMode(GREEN_LED, OUTPUT);
  pinMode(USER_BUTTON, INPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(GREEN_LED, HIGH);
  delay(500);
  digitalWrite(GREEN_LED, LOW);
  delay(500);
}`,
    pinout: [
      { pin: 'PA5', name: 'PA5 (Arduino D13 / Green LED / SPI1 SCK)', type: 'digital' },
      { pin: 'PA4', name: 'PA4 (SPI1 NSS)', type: 'comm' },
      { pin: 'PA6', name: 'PA6 (SPI1 MISO)', type: 'comm' },
      { pin: 'PA7', name: 'PA7 (SPI1 MOSI)', type: 'comm' },
      { pin: 'PA2', name: 'PA2 (USART2 TX)', type: 'comm' },
      { pin: 'PA3', name: 'PA3 (USART2 RX)', type: 'comm' },
      { pin: 'PB8', name: 'PB8 (I2C1 SCL)', type: 'comm' },
      { pin: 'PB9', name: 'PB9 (I2C1 SDA)', type: 'comm' },
      { pin: 'PC13', name: 'PC13 (User Push Button)', type: 'digital' },
    ],
  },
  {
    id: 'rp2040-pico',
    name: 'Raspberry Pi Pico (RP2040)',
    shortName: 'Pi Pico',
    mcu: 'RP2040',
    architecture: 'Dual-Core ARM Cortex-M0+ (133 MHz)',
    flashBytes: 2097152,
    flashLabel: '2 MB QSPI Flash',
    ramBytes: 270336,
    ramLabel: '264 KB On-chip SRAM in 6 banks',
    clockMhz: 133,
    supportedCompiler: 'arm-none-eabi-gcc (Raspberry Pi Pico SDK / Arduino Mbed Core)',
    buildFormat: '.uf2',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['26 GPIO Digital I/O', '3x 12-bit ADC', 'PWM slices', 'UART Serial output', 'LED built-in (GP25)'],
    unsupportedPeripherals: ['Programmable I/O (PIO) assembly state machines', 'Hardware Dual-Core multicore_launch_core1', 'DMA channels'],
    physicalUploadAvailability: 'drag_drop_uf2',
    simulationEngine: 'High-Level C++/Arduino API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Simulates high-level Pico SDK & Arduino C++ APIs. Hardware PIO state machine bytecode and multicore FIFO are not emulated.',
    defaultSketch: `// Raspberry Pi Pico (RP2040 Dual ARM Core)
#define PICO_LED 25

void setup() {
  Serial.begin(115200);
  pinMode(PICO_LED, OUTPUT);
  Serial.println("[RP2040] Dual ARM Cortex-M0+ Pico Initialized");
}

void loop() {
  digitalWrite(PICO_LED, HIGH);
  Serial.println("Pico Core0: Running / High-Level API Active");
  delay(500);
  digitalWrite(PICO_LED, LOW);
  delay(500);
}`,
    pinout: [
      { pin: 25, name: 'GP25 (Onboard LED)', type: 'digital' },
      { pin: 0, name: 'GP0 (UART0 TX)', type: 'comm' },
      { pin: 1, name: 'GP1 (UART0 RX)', type: 'comm' },
      { pin: 26, name: 'GP26 (ADC0)', type: 'analog' },
      { pin: 27, name: 'GP27 (ADC1)', type: 'analog' },
      { pin: 28, name: 'GP28 (ADC2)', type: 'analog' },
    ],
  },
  {
    id: 'rp2350',
    name: 'Raspberry Pi Pico 2 (RP2350)',
    shortName: 'Pi Pico 2',
    mcu: 'RP2350',
    architecture: 'Dual ARM Cortex-M33 / Dual Hazard3 RISC-V (150 MHz selectable)',
    flashBytes: 4194304,
    flashLabel: '4 MB QSPI Flash',
    ramBytes: 532480,
    ramLabel: '520 KB SRAM in 10 banks',
    clockMhz: 150,
    supportedCompiler: 'arm-none-eabi-gcc / riscv32-unknown-elf-gcc (Pico SDK 2.x)',
    buildFormat: '.uf2',
    runtime: 'In-Browser Sandboxed C++/Arduino Runtime',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['30 GPIO Digital I/O', '12-bit ADC (GP26-GP28)', 'PWM / SPI / I2C / UART', 'External Interrupts', 'GP25 Built-in LED'],
    unsupportedPeripherals: ['Arm TrustZone security extensions', 'Hazard3 RISC-V co-processor', 'PIO 2.0 blocks', 'HSTX high-speed serial'],
    physicalUploadAvailability: 'drag_drop_uf2',
    simulationEngine: 'High-Level Pico SDK / Arduino C++ API Behavioral Runtime (AST/Sandbox)',
    isExecutable: true,
    limitations: 'Simulates high-level RP2350 Pico SDK & Arduino C++ APIs (GP25 LED, GPIO, SPI, I2C, ADC, Interrupts); hardware PIO assembly is not emulated.',
    defaultSketch: `// Raspberry Pi Pico 2 (RP2350) Firmware
#define PICO_LED 25

void setup() {
  pinMode(PICO_LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(PICO_LED, HIGH);
  delay(500);
  digitalWrite(PICO_LED, LOW);
  delay(500);
}`,
    pinout: [
      { pin: 25, name: 'GP25 (Onboard LED)', type: 'digital' },
      { pin: 0, name: 'GP0 (UART0 TX)', type: 'comm' },
      { pin: 1, name: 'GP1 (UART0 RX)', type: 'comm' },
      { pin: 16, name: 'GP16 (SPI0 RX / MISO)', type: 'comm' },
      { pin: 17, name: 'GP17 (SPI0 CSn / SS)', type: 'comm' },
      { pin: 18, name: 'GP18 (SPI0 SCK)', type: 'comm' },
      { pin: 19, name: 'GP19 (SPI0 TX / MOSI)', type: 'comm' },
      { pin: 26, name: 'GP26 (ADC0)', type: 'analog' },
      { pin: 27, name: 'GP27 (ADC1)', type: 'analog' },
      { pin: 28, name: 'GP28 (ADC2)', type: 'analog' },
    ],
  },
  {
    id: 'at89s52',
    name: 'AT89S52 (8051 8-Bit MCU, DIP-40)',
    shortName: 'AT89S52 (8051)',
    mcu: 'AT89S52',
    architecture: '8-bit CMOS MCS-51 / 8051 Core (11.0592 MHz)',
    flashBytes: 8192,
    flashLabel: '8 KB In-System Programmable Flash',
    ramBytes: 256,
    ramLabel: '256 Bytes Internal RAM',
    clockMhz: 11.0592,
    supportedCompiler: 'SDCC 8051 / Keil C51 + Virtual High-Level Pin Bridge',
    buildFormat: '.hex',
    runtime: '8051 Port Bridge (P0..P3 / DIP-40 Pinout)',
    cpuEmulationLevel: 'high_level_api',
    supportedPeripherals: ['GPIO Ports P0-P3', 'Timers T0/T1/T2', 'UART (P3.0/P3.1)', 'INT0/INT1'],
    unsupportedPeripherals: ['External XDATA SRAM bus cycle-exact ALE wait states'],
    physicalUploadAvailability: 'manual_binary_download',
    simulationEngine: 'Virtual 8051 Port & Pin Runtime (P0_0..P3_7 & DIP-40 Pins 1..40)',
    isExecutable: true,
    limitations: 'Executes 8051 I/O port logic (P0_0..P3_7, P1.0..P3.7, and DIP-40 pins 1..40) at behavioral millisecond resolution.',
    defaultSketch: `// AT89S52 (8051 DIP-40) LED & Motor Control Sketch
void setup() {
  pinMode(P1_0, OUTPUT);
  pinMode(P2_0, OUTPUT);
}

void loop() {
  digitalWrite(P1_0, HIGH);
  digitalWrite(P2_0, LOW);
  delay(500);
  digitalWrite(P1_0, LOW);
  digitalWrite(P2_0, HIGH);
  delay(500);
}`,
    pinout: [
      { pin: 'P1_0', name: 'P1.0 / T2 (Pin 1)', type: 'digital' },
      { pin: 'P1_1', name: 'P1.1 / T2EX (Pin 2)', type: 'digital' },
      { pin: 'P3_0', name: 'P3.0 / RXD (Pin 10)', type: 'comm' },
      { pin: 'P3_1', name: 'P3.1 / TXD (Pin 11)', type: 'comm' },
      { pin: 'P2_0', name: 'P2.0 / A8 (Pin 21)', type: 'digital' },
      { pin: 'P0_0', name: 'P0.0 / AD0 (Pin 39)', type: 'digital' },
    ],
  },
];
