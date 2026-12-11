# Team EDITH · CanSat Ground Station V2

[Open the dashboard](https://1teamedith1-dot.github.io/dashboard-v2.html) · [Team EDITH website](https://1teamedith1-dot.github.io/)

The dashboard is a standalone GitHub Pages entry point. It links to the original team website and uses the official logo. Its HTML, CSS and JavaScript run without a backend, browser extensions or third-party runtime libraries.

## Connect the ground station

1. Connect the Arduino Nano ground receiver by USB. Close the Arduino IDE Serial Monitor and any other application holding the port.
2. Open `/dashboard-v2.html` in desktop Chrome or Edge over HTTPS or on a localhost HTTP server. Other browsers can use Demo and import recordings. [Web Serial browser support](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API#browser_compatibility)
3. Select **Live mode**, set the receiver's baud rate, then select **Connect USB serial** and choose the Nano port. Use **9600 baud, 8N1** with the proposed Nano sketch. Match the actual configuration if you are using the existing receiver.
4. Power the CanSat and watch the packet count. Open **LoRa radio → Raw serial monitor** to inspect incoming lines and parser errors. The proposed firmware transmits every ten seconds.
5. If you need a capture from another browser, save the receiver's serial output to a text file with one packet per line and import it from **Recording & replay**. Stop browser recording and export before refreshing or leaving the page.

For a shared receiver, start the EDITH Windows relay on the computer attached to the USB receiver. In **Live mode**, select **Local Windows relay** and **Connect via relay**. The relay provides a local dashboard address for direct same-origin access and can forward the receiver bytes to a second client. Set the baud rate in the relay before connecting. Hosted-to-local access depends on browser local-network permissions.

The existing hardware and pins are documented in the [firmware guide](dashboard-v2/firmware/README.md). Pending subsystems can publish their verified measurements or statuses using the [ED2 telemetry protocol](dashboard-v2/PROTOCOL.md).

## Operate the dashboard

| Feature | Operation |
| --- | --- |
| Demo | Choose nominal, crosswind or short flight. Restart starts from the pad. The nominal scenario has a simulated lift to 150 m and a 30-second descent. |
| Live | Legacy packets supply measured temperature, humidity, pressure and pressure-derived altitude. The monitor retains the raw line, including legacy placeholders. ED2 fills additional readings as their fields arrive. |
| Freshness | After 30 seconds without a new report a field is stale. The dashboard retains the last number in amber. An explicit `na` clears a field. A connected receiver with no valid telemetry for 30 seconds shows a communication timeout. |
| Flight track | Pan or zoom on the offline WGS84 coordinate grid and choose **Fit** to refocus. Distance sums successive valid positions and skips gaps across a lost fix. Launch and landing markers require a valid position and a reported phase. |
| Orientation | Drag to orbit Team EDITH’s CanSat V7.1 model and use **Reset view** to restore the camera. The model comes from the team’s STEP design and uses reported roll and pitch when both estimates are valid. |
| Power | The voltage warning uses a 6.6 V threshold for the 2S pack. Treat it as a dashboard advisory and verify the operational threshold on the team's measured pack under flight load. Charge percentage is shown only if the transmitter supplies a verified estimate. |
| Camera | Enter an image or MJPEG endpoint reachable by your browser. The published HTTPS dashboard needs an HTTPS endpoint. The gallery accepts image uploads and shows their import timestamps. The camera’s reported telemetry status and browser preview have separate indicators. |
| Recording | Start and stop browser recording from **Recording & replay**. Export CSV or JSON. A new recording replaces the previous in-memory capture. Onboard SD status is reported separately. |
| Replay | Import a V2 recording or newline-delimited legacy or ED2 packet text. Scrub the time bar, set playback speed, and use **Exit replay** to return to Live. Raw captures without timestamps use a synthetic ten-second interval between input lines. |
| Full screen | Select **Full screen** to monitor. Use **Exit full screen** or press Escape to return to the regular view. |

CSV exports have `timestamp,source,kind,payload` columns. JSON exports use the `team-edith-ground-station-v2` format. Recorded packets preserve their serial text. Chart times are UTC. Packet arrivals and event log times use the browser's local timezone. The raw monitor keeps its latest 120 lines and the chart memory its latest 900 samples. Recordings are held in memory and capped at 25,000 entries. Starting another recording or reloading discards the in-memory capture.

## Local preview

Unzip the source package into a writable directory, or use a checkout of the original repository. Serve the folder containing `dashboard-v2.html`. For example, with Python 3 installed:

```bash
python -m http.server 5517 --bind 127.0.0.1
```

Open `http://localhost:5517/dashboard-v2.html`. The package includes the reused logo for standalone preview. The team website link works beside the original `index.html` in the repository.

## Checks and hardware validation

- The parser was checked against the legacy example, the shared ED2 fixture and malformed input. Tests cover partial serial reads, oversized lines, unsupported versions, range checking, explicit missing values, quoted text, and CSV and JSON round trips.
- Automated Chrome checks exercised demo phase transitions, the mock USB receiver, invalid data, timeout and stale readings, packet loss and rollover, GPS markers, low voltage, servo events, full-screen fallback, recording, replay, and camera upload and preview. Desktop, tablet and phone widths were checked in Chrome and Edge. Canvas checks in both browsers covered chart drawing, GPS controls and 3D orbit/reset. Native fullscreen, actual USB serial and a camera stream still need on-device checks.
- The proposed ESP32 and Nano builds were attempted. Windows blocked both GCC executables before source compilation. Confirm compilation on a working Arduino toolchain, then validate the receiver pinout and serial output, ESP32 sensor readings, radio link, real Web Serial connection, and pending sensors on the bench. The [firmware guide](dashboard-v2/firmware/README.md#bench-and-connection-checks) lists the hardware checks.
