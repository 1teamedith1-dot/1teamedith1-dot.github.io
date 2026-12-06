# Team EDITH telemetry protocol

## Transport

The flight transmitter sends one ASCII payload per LoRa packet. Both radios use 433 MHz, SF7, 125 kHz bandwidth, coding rate 4/5, explicit header mode, sync word `0x12`, and radio CRC disabled to match the existing test configuration. The suggested transmitter uses 2 dBm and sends a sample approximately every 10 seconds. The maximum RF payload is 255 bytes before any USB metadata is appended. The transmitter omits the line ending.

The suggested Arduino Nano receiver uses USB serial at **9600 baud, 8N1**. It removes any trailing CR/LF from the RF payload and emits each payload on its own line with CRLF. The dashboard also accepts LF. The Nano appends its own RSSI and SNR to `ED2` frames only. The receiver forwards the legacy 14 values without modification. Diagnostic lines start with `#`. The existing Nano's baud and output have not been verified against receiver source or a radio capture.

Radio CRC is disabled on both supplied sketches. A syntactically valid received field may still have been corrupted in transit. Enabling CRC requires a coordinated update to both radios. The protocol is telemetry only and defines no command or uplink format.

## Legacy positional CSV

The existing 14-value order is fixed as shown below.

```text
temperature,pressure,altitude,accelX,accelY,accelZ,gyroX,gyroY,gyroZ,latitude,longitude,humidity,batteryVoltage,satelliteCount
```

```text
25.00,1014.55,-9.82,0.00,0.00,0.00,0.00,0.00,0.00,0.000000,0.000000,57.70,4.98,9
```

Temperature (°C), pressure (hPa), estimated altitude (m), and relative humidity (%) are reported as legacy measurements. Current legacy firmware uses placeholders for acceleration, gyroscope, position, voltage and satellite count. Those fields remain visible in the raw line and are excluded from live measurement state. SPS30 readings and sequence numbers are absent from legacy packets.

## Extended ED2 CSV

```text
ED2,<bootId>,<seq>,<uptimeMs>,<key>=<value>[,<key>=<value>...]
```

- `bootId` is a sender-chosen per-boot identifier of 1–16 ASCII letters, digits, `_`, or `-`. Generate a new ID after a restart. Monitor one transmitter per receiver channel.
- `seq` is a base-10 unsigned 32-bit count of transmitted RF frames. Start at 0, increment by 1 for each frame, and wrap from `4294967295` to `0`. A sample split into multiple frames uses distinct consecutive sequence numbers. A receiver estimates loss from missing sequence numbers within one boot and handles rollover. The first received frame establishes a baseline and cannot reveal earlier losses. Duplicate, delayed, or out-of-order frames should be excluded from current measurements.
- `uptimeMs` is base-10 uint32 milliseconds since boot and wraps independently of the frame counter. It provides onboard timing, not wall-clock time. Frames from the same sample may share the uptime. The ground station timestamps arrivals with its own clock.
- A frame has one or more fields. Keys are unique per frame, lowercase, and match `[a-z][a-z0-9_]{0,23}`. Field order is flexible. Receivers skip unfamiliar keys for forward compatibility. For a change to existing keys or units, use a new version prefix.
- Numeric values use ASCII decimal digits, an optional sign, and a period for the decimal separator. Do not use thousands separators, scientific notation, empty values, `NaN`, or infinity. Status codes and satellite counts are integers.
- A key omitted from a frame receives no update. A present key set to `na` clears its previous value. Each measurement ages from its own latest arrival. Pending or physically unmeasured channels should be omitted, and a sensor that stops supplying a valid reading can send `na`.
- `evt` holds one UTF-8 mission event encoded with standard percent escapes. Encode spaces as `%20`, commas as `%2C`, and `=` as `%3D`. Limit decoded text to 128 UTF-16 code units and exclude control characters. For the literal message `na` use `%6Ea`, because `evt=na` denotes a missing event. Send event updates once. They are independent of ongoing servo activation state.
- If a sensor group exceeds the RF limit, split the group across frames. Check byte length before sending and never truncate a payload. Reserve `rssi` and `snr` for the receiver's USB output.

### Environmental and particulate readings

| Keys | Unit | Measurement |
| --- | --- | --- |
| `t` | °C | DHT11 ambient temperature |
| `rh` | % | Relative humidity, 0–100 |
| `p` | hPa | Absolute barometric pressure |
| `alt` | m | Pressure-based altitude estimate relative to the transmitter's documented reference pressure |
| `pm1`, `pm25`, `pm4`, `pm10` | µg/m³ | SPS30 mass concentration PM1.0, PM2.5, PM4.0 and PM10 |
| `n05`, `n1`, `n25`, `n4`, `n10` | #/cm³ | SPS30 number concentration for PM0.5, PM1.0, PM2.5, PM4.0 and PM10 |
| `ps` | µm | Typical particle size. Divide the SPS30 UINT16 result in nm by 1000 |

Particulate values are sensor concentrations. Barometric altitude can be negative when pressure exceeds the chosen reference. The suggested firmware uses a standard atmosphere reference of 1013.25 hPa. Set it explicitly for a different reference and record the change in the mission notes.

### Motion and GPS

| Keys | Unit | Measurement |
| --- | --- | --- |
| `ax`, `ay`, `az` | m/s² | Acceleration on the CanSat body axes |
| `gx`, `gy`, `gz` | °/s | Angular velocity about the body axes |
| `roll`, `pitch` | ° | Valid orientation estimates, roll within ±180° and pitch within ±90° |
| `lat`, `lon` | ° | Signed decimal latitude/longitude (WGS84). Report both in the same frame, with `fix` |
| `sats` | count | Satellites reported by the GPS receiver, 0–255 |
| `fix` | code | `0` no fix, `1` 2D fix, `2` 3D fix |
| `galt` | m | GPS altitude above reported mean sea level. Require a valid 3D fix |
| `speed` | m/s | Ground speed with a valid GPS solution |

Only transmit roll and pitch once the body-axis mapping and estimation method are verified. There is no absolute heading key. On GPS fix loss, send `fix=0,lat=na,lon=na,galt=na,speed=na`. Latitude and longitude can legitimately be zero when a fix is valid. Include `phase` with a valid GPS position to associate launch or landing with a position.

### Power, equipment and radio

| Keys | Unit | Measurement |
| --- | --- | --- |
| `bv` | V | Measured voltage across the 2S pack |
| `bpct` | % | Battery charge estimate, 0–100, only with a validated estimation method |
| `v5`, `v33` | V | Measured 5 V and 3.3 V rail voltages |
| `ma` | mA | Measured current draw |
| `s1a`, `s2a` | ° | Reported commanded angles, 0–180 |
| `s1on`, `s2on` | code | Reported activation, `0` inactive, `1` active |
| `cam` | code | `0` offline, `1` ready, `2` capturing |
| `sd` | code | `0` offline, `1` ready, `2` recording, `3` error |
| `phase` | code | `0` standby, `1` ascent, `2` descent, `3` landed |
| `evt` | text | Percent-encoded mission event, including any reported deployment event |
| `rssi` | dBm | Received signal strength measured by the Nano's radio |
| `snr` | dB | Signal-to-noise ratio measured by the Nano's radio |

Send servo angle and activation as status from the same system that issued the command. Status reports do not establish that a servo physically reached its commanded position. The `cam` field reports camera status only. Camera images use a separate browser upload or stream. Software recording in the ground station is independent of the onboard `sd` status. Set `phase` only when the flight phase is known.

### Sample output

The first example shows a constructed sensor frame as forwarded by the Nano.

```text
ED2,6fa1d49a52c813b6,3,30000,t=25.00,rh=57.70,p=1014.55,alt=-10.82,pm1=6,pm25=8,pm4=9,pm10=10,n05=36,n1=42,n25=49,n4=51,n10=52,ps=0.510,rssi=-72,snr=8.25
```

The next two partial test frames include GPS and equipment status.

```text
ED2,6fa1d49a52c813b6,4,40000,phase=1,fix=2,lat=26.219814,lon=50.542250,sats=9,galt=128.40,speed=6.25,bv=7.64,rssi=-73,snr=8.00
ED2,6fa1d49a52c813b6,5,40000,s1a=0,s1on=0,s2a=0,s2on=0,cam=1,sd=2,evt=Ascent%20recorded,rssi=-73,snr=7.75
```

Use [the serial fixture](firmware/telemetry-fixture.txt) to exercise legacy, partial, missing, corrupt and unsupported-version inputs. It is test data for the dashboard parser, not a hardware capture.
