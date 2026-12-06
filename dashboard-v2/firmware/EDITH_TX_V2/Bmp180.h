#ifndef EDITH_BMP180_H
#define EDITH_BMP180_H

#include <Arduino.h>
#include <Wire.h>
#include <math.h>

// Bosch BMP180 factory calibration and pressure compensation, with every
// I2C transaction checked before its data can be reported as telemetry.
class Bmp180 {
 public:
  bool begin() {
    uint8_t chipId = 0;
    uint8_t cal[22] = {};
    if (!read(0xD0, &chipId, 1) || chipId != 0x55 || !read(0xAA, cal, sizeof(cal))) {
      return false;
    }
    ac1_ = signedWord(cal);
    ac2_ = signedWord(cal + 2);
    ac3_ = signedWord(cal + 4);
    ac4_ = word(cal + 6);
    ac5_ = word(cal + 8);
    ac6_ = word(cal + 10);
    b1_ = signedWord(cal + 12);
    b2_ = signedWord(cal + 14);
    mc_ = signedWord(cal + 18);
    md_ = signedWord(cal + 20);
    return ac4_ != 0 && ac4_ != 0xffff && ac5_ != 0 && ac5_ != 0xffff;
  }

  double pressureHpa() {
    uint8_t temperature[2] = {};
    uint8_t pressure[3] = {};
    if (!write(0xF4, 0x2E)) return NAN;
    delay(5);
    if (!read(0xF6, temperature, sizeof(temperature))) return NAN;

    constexpr int kOversampling = 3;
    if (!write(0xF4, 0x34 + (kOversampling << 6))) return NAN;
    delay(26);
    if (!read(0xF6, pressure, sizeof(pressure))) return NAN;
    const int32_t rawPressure = (static_cast<int32_t>(word(pressure)) * 256 + pressure[2]) >>
                                (8 - kOversampling);

    const int32_t pascals = compensate(word(temperature), rawPressure, kOversampling);
    return pascals >= 30000 && pascals <= 110000 ? pascals / 100.0 : NAN;
  }

 private:
  static constexpr uint8_t kAddress = 0x77;

  static uint16_t word(const uint8_t* bytes) {
    return static_cast<uint16_t>(bytes[0]) * 256 + bytes[1];
  }

  static int32_t signedWord(const uint8_t* bytes) {
    const int32_t value = word(bytes);
    return value < 32768 ? value : value - 65536;
  }

  static bool read(uint8_t reg, uint8_t* out, size_t length) {
    Wire.beginTransmission(kAddress);
    Wire.write(reg);
    if (Wire.endTransmission(false) != 0 || Wire.requestFrom(kAddress, length, true) != length) {
      return false;
    }
    for (size_t i = 0; i < length; ++i) out[i] = static_cast<uint8_t>(Wire.read());
    return true;
  }

  static bool write(uint8_t reg, uint8_t value) {
    Wire.beginTransmission(kAddress);
    Wire.write(reg);
    Wire.write(value);
    return Wire.endTransmission() == 0;
  }

  int32_t compensate(int32_t rawTemperature, int32_t rawPressure, int oversampling) const {
    int64_t x1 = (static_cast<int64_t>(rawTemperature - ac6_) * ac5_) >> 15;
    if (x1 + md_ == 0) return 0;
    int64_t x2 = (static_cast<int64_t>(mc_) * 2048) / (x1 + md_);
    const int64_t b6 = x1 + x2 - 4000;
    const int64_t b6Squared = (b6 * b6) >> 12;

    x1 = (b2_ * b6Squared) >> 11;
    x2 = (ac2_ * b6) >> 11;
    int64_t x3 = x1 + x2;
    const int64_t b3 = (((ac1_ * 4 + x3) * (1 << oversampling)) + 2) >> 2;

    x1 = (ac3_ * b6) >> 13;
    x2 = (b1_ * b6Squared) >> 16;
    x3 = (x1 + x2 + 2) >> 2;
    const int64_t b4 = (ac4_ * (x3 + 32768)) >> 15;
    const int64_t b7 = (rawPressure - b3) * (50000 >> oversampling);
    if (b4 <= 0 || b7 <= 0) return 0;

    // Bosch uses two divisions to avoid overflowing a 32-bit unsigned product.
    int64_t value = b7 < 0x80000000LL ? (b7 * 2) / b4 : (b7 / b4) * 2;
    if (value < 0 || value > 200000) return 0;
    x1 = value >> 8;
    x1 = (x1 * x1 * 3038) >> 16;
    x2 = (-7357 * value) >> 16;
    return static_cast<int32_t>(value + ((x1 + x2 + 3791) >> 4));
  }

  int32_t ac1_ = 0, ac2_ = 0, ac3_ = 0, ac4_ = 0, ac5_ = 0, ac6_ = 0;
  int32_t b1_ = 0, b2_ = 0, mc_ = 0, md_ = 0;
};

#endif
