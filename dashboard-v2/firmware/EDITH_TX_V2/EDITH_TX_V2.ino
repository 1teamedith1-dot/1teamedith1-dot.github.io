#include <Arduino.h>
#include <DHT.h>
#include <LoRa.h>
#include <SPI.h>
#include <SensirionI2cSps30.h>
#include <Wire.h>
#include <esp_random.h>
#include <math.h>
#include <stdarg.h>
#include <stdio.h>

#include "Bmp180.h"

namespace {
constexpr int kRadioSck = 18;
constexpr int kRadioMiso = 19;
constexpr int kRadioMosi = 23;
constexpr int kRadioNss = 5;
constexpr int kRadioReset = 14;
constexpr int kRadioDio0 = 26;
constexpr int kDhtPin = 27;
constexpr int kSda = 21;
constexpr int kScl = 22;
constexpr uint32_t kI2cClock = 10000;
constexpr uint32_t kIntervalMs = 10000;
constexpr uint32_t kSpsWarmupMs = 30000;
constexpr double kReferencePressureHpa = 1013.25;

DHT dht(kDhtPin, DHT11);
Bmp180 bmp;
SensirionI2cSps30 sps;
bool i2cReady = false;
bool bmpReady = false;
bool spsStarted = false;
bool radioReady = false;
uint32_t spsStartedAt = 0;
uint32_t lastCycle = 0;
uint32_t nextSequence = 0;
char bootId[17];

// One frame can hold 255 bytes, plus a private NUL terminator for formatting.
class Frame {
 public:
  bool append(const char* format, ...) {
    if (!valid_) return false;
    va_list args;
    va_start(args, format);
    const int count = vsnprintf(data_ + length_, sizeof(data_) - length_, format, args);
    va_end(args);
    valid_ = count >= 0 && static_cast<size_t>(count) < sizeof(data_) - length_;
    if (valid_) length_ += static_cast<size_t>(count);
    return valid_;
  }

  void measurement(const char* key, double value, int decimals) {
    if (isfinite(value)) {
      append(",%s=%.*f", key, decimals, value);
    } else {
      append(",%s=na", key);
    }
  }

  bool valid() const { return valid_; }
  const char* data() const { return data_; }
  size_t length() const { return length_; }

 private:
  char data_[256] = {};
  size_t length_ = 0;
  bool valid_ = true;
};

bool startRadio();
bool startSps();
bool startI2c();
double readPressureHpa();
void appendSps(Frame& frame);

bool startRadio() {
  LoRa.setPins(kRadioNss, kRadioReset, kRadioDio0);
  if (!LoRa.begin(433000000L)) {
    Serial.println(F("# TX LoRa initialization failed. Retrying on the next cycle."));
    return false;
  }
  LoRa.setSpreadingFactor(7);
  LoRa.setSignalBandwidth(125000L);
  LoRa.setCodingRate4(5);
  LoRa.setSyncWord(0x12);
  LoRa.disableCrc();
  LoRa.setTxPower(2);
  return true;
}

bool startSps() {
  // The sensor can remain powered through an ESP32 reset.
  sps.stopMeasurement();
  if (sps.startMeasurement(SPS30_OUTPUT_FORMAT_OUTPUT_FORMAT_UINT16) != 0) return false;
  spsStartedAt = millis();
  return true;
}

bool startI2c() {
  if (!Wire.begin(kSda, kScl, kI2cClock)) {
    Serial.println(F("# TX I2C initialization failed. Retrying on the next cycle."));
    return false;
  }
  bmpReady = bmp.begin();
  sps.begin(Wire, SPS30_I2C_ADDR_69);
  spsStarted = startSps();
  return true;
}

double readPressureHpa() {
  if (!i2cReady) return NAN;
  if (!bmpReady) {
    bmpReady = bmp.begin();
    if (!bmpReady) return NAN;
  }
  const double pressure = bmp.pressureHpa();
  bmpReady = isfinite(pressure);
  return pressure;
}

void appendSps(Frame& frame) {
  const char* keys[] = {"pm1", "pm25", "pm4", "pm10", "n05", "n1", "n25", "n4", "n10", "ps"};
  uint16_t data[10] = {};
  bool valid = false;
  if (i2cReady) {
    if (!spsStarted) spsStarted = startSps();
    if (spsStarted && millis() - spsStartedAt >= kSpsWarmupMs) {
      uint16_t ready = 0;
      const int16_t readyResult = sps.readDataReadyFlag(ready);
      if (readyResult != 0) {
        spsStarted = false;
      } else if (ready == 1) {
        valid = sps.readMeasurementValuesUint16(data[0], data[1], data[2], data[3], data[4],
                                              data[5], data[6], data[7], data[8], data[9]) == 0;
        if (!valid) spsStarted = false;
      }
    }
  }

  for (size_t i = 0; i < 9; ++i) {
    if (valid) {
      frame.append(",%s=%u", keys[i], static_cast<unsigned>(data[i]));
    } else {
      frame.append(",%s=na", keys[i]);
    }
  }
  // SPS30 UINT16 particle size is in nanometers per the sensor datasheet.
  frame.measurement(keys[9], valid ? data[9] / 1000.0 : NAN, 3);
}
}  // namespace

void setup() {
  Serial.begin(115200);
  snprintf(bootId, sizeof(bootId), "%08lx%08lx", static_cast<unsigned long>(esp_random()),
           static_cast<unsigned long>(esp_random()));
  dht.begin();
  i2cReady = startI2c();
  SPI.begin(kRadioSck, kRadioMiso, kRadioMosi, kRadioNss);
  radioReady = startRadio();
  lastCycle = millis() - kIntervalMs;
  Serial.println(F("# Team EDITH transmitter V2"));
}

void loop() {
  const uint32_t now = millis();
  if (now - lastCycle < kIntervalMs) {
    delay(10);
    return;
  }
  lastCycle = now;
  if (!i2cReady) i2cReady = startI2c();

  Frame frame;
  frame.append("ED2,%s,%lu,%lu", bootId, static_cast<unsigned long>(nextSequence),
               static_cast<unsigned long>(now));
  frame.measurement("t", dht.readTemperature(), 2);
  frame.measurement("rh", dht.readHumidity(), 2);
  const double pressure = readPressureHpa();
  frame.measurement("p", pressure, 2);
  const double altitude = isfinite(pressure)
                              ? 44330.0 * (1.0 - pow(pressure / kReferencePressureHpa, 1.0 / 5.255))
                              : NAN;
  frame.measurement("alt", altitude, 2);
  appendSps(frame);

  if (!frame.valid()) {
    Serial.println(F("# TX frame exceeds the LoRa payload limit."));
    return;
  }
  if (!radioReady) radioReady = startRadio();
  if (!radioReady) return;
  if (!LoRa.beginPacket() ||
      LoRa.write(reinterpret_cast<const uint8_t*>(frame.data()), frame.length()) != frame.length() ||
      !LoRa.endPacket()) {
    Serial.println(F("# TX could not send frame."));
    return;
  }

  ++nextSequence;
  Serial.println(frame.data());
}
