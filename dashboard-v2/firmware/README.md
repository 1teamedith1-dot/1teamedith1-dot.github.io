# Team EDITH firmware V2

These are separate Arduino sketches for bench evaluation. Save a copy of the team's working sketches before uploading either version. The public website repository did not contain transmitter or receiver source. Confirm the existing Nano's wiring and serial settings against the actual hardware before replacing its firmware.

## Transmitter · ESP32 DevKit

Open `EDITH_TX_V2/EDITH_TX_V2.ino` with its `Bmp180.h` companion file in the same directory. Select the board that matches the DevKit. The generic classic ESP32 target for a build check is `esp32:esp32:esp32`.

Install the following packages in Arduino Library Manager.

- LoRa by Sandeep Mistry, version 0.8.0. [Library](https://github.com/sandeepmistry/arduino-LoRa)
- DHT sensor library by Adafruit, version 1.4.6, and Adafruit Unified Sensor, version 1.1.15. [DHT library](https://github.com/adafruit/DHT-sensor-library)
- Sensirion I2C SPS30, version 1.0.1, and Sensirion Core, version 0.7.3. [SPS30 library](https://github.com/Sensirion/arduino-i2c-sps30)

The sketch pairs DHT11 temperature and humidity with BMP180 pressure and pressure-derived altitude. It adds the SPS30 data to the radio payload after a 30-second startup interval and when a reading is ready. It converts SPS30 UINT16 particle size from nm to µm. Failed or unavailable readings use `na`. The transmitter's USB diagnostic port runs at **115200 baud**, independent of the Nano port. The sensor conversions follow the [BMP180 datasheet](https://cdn-shop.adafruit.com/datasheets/BST-BMP180-DS000-09.pdf#page=15) and the [SPS30 datasheet](https://sensirion.com/file/datasheet_sps30#page=6).

| Component | Existing supply and connections |
| --- | --- |
| LoRa | 3.3 V, SCK GPIO18, MISO GPIO19, MOSI GPIO23, NSS GPIO5, RST GPIO14, DIO0 GPIO26 |
| DHT11 | 3.3 V, DATA GPIO27 |
| BMP180 | 3.3 V, SDA GPIO21, SCL GPIO22, I²C address `0x77` |
| SPS30 | 5 V supply, SDA GPIO21, SCL GPIO22, SEL to GND, address `0x69`, I²C at 10 kHz, UINT16 |

Use common ground and verify SDA/SCL idle levels are appropriate for the ESP32 before connecting the sensor breakouts. The existing 5 V SPS30 supply and the bus's logic voltage are separate. If adding the MPU6050 later, verify its breakout's address selection and use `0x68` where supported to avoid the SPS30 address. The proposed MicroSD CS GPIO4 and servo signal GPIO25/GPIO33 are unused and require validation. Pending motion, GPS, servo, camera, power and storage integrations can publish fields defined in [the telemetry protocol](../PROTOCOL.md) when measured data or verified device status is available.

## Receiver · classic Arduino Nano

Open `EDITH_RX_V2/EDITH_RX_V2.ino`, select **Arduino Nano** from the Arduino AVR Boards core, and install the LoRa library listed above. Choose the processor/bootloader option that matches the Nano for upload. The sketch uses hardware SPI on a classic ATmega328P Nano. It expects the proposed radio connections below.

| LoRa signal | Classic Nano pin |
| --- | --- |
| SCK | D13 |
| MISO | D12 |
| MOSI | D11 |
| NSS | D10 |
| RST | D9 |
| DIO0 | D2 |

Check the module's supply and logic-level requirements. A 3.3 V-only radio and a 5 V Nano require a suitable 3.3 V supply, common ground, and level translation on Nano outputs to the radio. Verify the module or breakout before powering it. If the team's wiring differs, update the three configurable assignments in the receiver sketch and keep hardware SPI on the correct pins for the board. [LoRa library hardware notes](https://github.com/sandeepmistry/arduino-LoRa#semtech-sx127678-wiring)

## Bench and connection checks

1. Build each sketch in Arduino IDE with its board selected. For Arduino CLI run the commands below from the repository root.
2. Attach appropriate antennas to the radios. Start with the confirmed radio wiring and a bench setup. Start the Nano serial monitor at 9600 baud and reset the Nano to see its startup diagnostic.
3. Power the transmitter. Check accepted `ED2` lines about every 10 seconds, increasing sequence values, RSSI and SNR on the Nano, and SPS30 fields after warm-up. Cross-check DHT11 and pressure against reference instruments and confirm the altitude reference before flight.
4. Test the original transmitter against the V2 Nano. Verify the original 14 fields arrive in the same order. The dashboard should display environmental measurements and keep the placeholder fields unavailable.
5. Close the Arduino serial monitor to release the port. Open the dashboard in Chrome or Edge, switch to Live, choose 9600 baud for this receiver, select **Connect USB serial**, and pick the Nano's USB port. When using an existing receiver, choose its configured baud rate. If Web Serial is unavailable, capture one receiver payload per line in a serial terminal, save as `.txt`, and choose **Import telemetry**. Raw imports skip diagnostic lines that begin with `#` and assume a 10-second interval between packets.
6. Exercise link interruption, transmitter reset, and sensor disconnection separately. Check the expected timeout indicator, new boot ID, and `na` or stale sensor readings. Check flight equipment integrations separately before publishing additional ED2 fields.

```shell
arduino-cli compile --fqbn esp32:esp32:esp32 dashboard-v2/firmware/EDITH_TX_V2
arduino-cli compile --fqbn arduino:avr:nano dashboard-v2/firmware/EDITH_RX_V2
```

The dashboard parser accepted five valid fixture lines and rejected six malformed or unsupported lines. A host arithmetic check reproduced the Bosch datasheet's pressure result of 69,964 Pa. A fully populated example sensor frame using maximum-width integer fields measured 184 bytes. A board compile was attempted using Arduino CLI 1.2.0 with ESP32 core 3.2.0 and Arduino AVR core 1.8.6. Windows blocked both GCC executables from launching with `Illegal System DLL Relocation`. Compilation, flashing, live USB and LoRa operation, and sensor accuracy remain to be verified on the boards.
