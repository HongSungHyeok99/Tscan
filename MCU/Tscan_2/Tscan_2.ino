#include <Adafruit_MAX31865.h>
#include <TM1637Display.h>

#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>

// =======================
// MAX31865 (PT100)
// =======================
#define MAX31865_CS   5
#define MAX31865_MOSI 7
#define MAX31865_MISO 4
#define MAX31865_CLK  6

Adafruit_MAX31865 thermo(
  MAX31865_CS,
  MAX31865_MOSI,
  MAX31865_MISO,
  MAX31865_CLK
);

// =======================
// TM1637
// =======================
#define TM_CLK 9
#define TM_DIO 8
TM1637Display display(TM_CLK, TM_DIO);

// =======================
// BLE UUID (표준)
// =======================
#define SERVICE_UUID   "0000181a-0000-1000-8000-00805f9b34fb" // Environmental Sensing
#define TEMP_CHAR_UUID "00002a6e-0000-1000-8000-00805f9b34fb" // Temperature

BLECharacteristic *tempChar;

// =======================
// Setup
// =======================
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("🚀 ESP32-C3 PT100 + TM1637 + BLE");

  // ---- PT100 ----
  thermo.begin(MAX31865_3WIRE);

  // ---- TM1637 ----
  display.setBrightness(0x0f);
  display.clear();

  // ---- BLE ----
  BLEDevice::init("ESP32-C3-BLE");

  BLEServer *server = BLEDevice::createServer();
  BLEService *service = server->createService(SERVICE_UUID);

  tempChar = service->createCharacteristic(
    TEMP_CHAR_UUID,
    BLECharacteristic::PROPERTY_READ |
    BLECharacteristic::PROPERTY_NOTIFY
  );

  service->start();

  BLEAdvertising *adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(SERVICE_UUID);
  adv->setScanResponse(true);
  adv->start();

  Serial.println("📡 BLE Advertising started");
}

// =======================
// Loop
// =======================
void loop() {
  float temp = thermo.temperature(100.0, 430.0);

  // ---- BLE (0.01°C 단위) ----
  int16_t bleTemp = (int16_t)(temp * 100);
  tempChar->setValue((uint8_t *)&bleTemp, 2);
  tempChar->notify();

  // ---- TM1637 표시 ----
  int displayTemp = (int)round(temp);
  uint8_t segC = SEG_A | SEG_F | SEG_E | SEG_D; // 'C'

  display.showNumberDec(displayTemp, false, 3, 0);
  display.setSegments(&segC, 1, 3);

  // ---- Debug ----
  Serial.print("🌡 Temp = ");
  Serial.println(temp);

  delay(1000);
}
