#include <Arduino.h>
#include <LoRa.h>
#include <SPI.h>
#include <string.h>

namespace {
// Classic Nano defaults. Match these three pins to the actual receiver harness.
constexpr int kRadioNss = 10;
constexpr int kRadioReset = 9;
constexpr int kRadioDio0 = 2;
constexpr unsigned long kUsbBaud = 9600;
constexpr size_t kMaxPayload = 255;
char payload[kMaxPayload];

bool startRadio();

bool startRadio() {
  LoRa.setPins(kRadioNss, kRadioReset, kRadioDio0);
  if (!LoRa.begin(433000000L)) return false;
  LoRa.setSpreadingFactor(7);
  LoRa.setSignalBandwidth(125000L);
  LoRa.setCodingRate4(5);
  LoRa.setSyncWord(0x12);
  LoRa.disableCrc();
  return true;
}
}  // namespace

void setup() {
  Serial.begin(kUsbBaud);
  while (!startRadio()) {
    Serial.println(F("# RX LoRa initialization failed. Check power and SPI wiring."));
    delay(2000);
  }
  Serial.println(F("# Team EDITH receiver V2 ready"));
}

void loop() {
  const int packetSize = LoRa.parsePacket();
  if (packetSize <= 0) return;
  const int rssi = LoRa.packetRssi();
  const float snr = LoRa.packetSnr();

  size_t length = 0;
  while (length < sizeof(payload) && LoRa.available()) {
    payload[length++] = static_cast<char>(LoRa.read());
  }
  if (length != static_cast<size_t>(packetSize)) {
    Serial.println(F("# RX dropped a truncated radio frame"));
    return;
  }
  while (length > 0 && (payload[length - 1] == '\r' || payload[length - 1] == '\n')) --length;
  for (size_t i = 0; i < length; ++i) {
    const uint8_t ch = static_cast<uint8_t>(payload[i]);
    if (ch < 0x20 || ch > 0x7e) {
      Serial.println(F("# RX dropped a non-ASCII or multiline radio frame"));
      return;
    }
  }
  if (length == 0) return;

  Serial.write(reinterpret_cast<const uint8_t*>(payload), length);
  if (length >= 4 && memcmp(payload, "ED2,", 4) == 0) {
    Serial.print(F(",rssi="));
    Serial.print(rssi);
    Serial.print(F(",snr="));
    Serial.print(snr, 2);
  }
  Serial.println();
}
