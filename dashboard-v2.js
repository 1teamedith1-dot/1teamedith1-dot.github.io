import './dashboard-v2-visuals.js?v=7.1';
import {
  createLineReader, demoPacket, demoProfiles, distanceBetween, exportRecording, importRecording, parsePacket,
} from './dashboard-v2-telemetry.js';

const byId = id => document.getElementById(id);
const set = (id, value) => {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
};
const listen = (id, event, handler) => byId(id).addEventListener(event, handler);
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const timezoneFormat = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium', hour12: false });
const timeLabel = timestamp => timestamp == null ? '—' : timezoneFormat.format(timestamp);
const staleAfter = 30000;
const warningVoltage = 6.6;
const maxRecordingEntries = 25000;
const charts = ['temperature', 'humidity', 'pressure', 'altitude', 'pm1', 'pm25', 'pm4', 'pm10',
  'accelX', 'accelY', 'accelZ', 'gyroX', 'gyroY', 'gyroZ'];
const sensors = {
  environment: ['temperature', 'humidity', 'pressure', 'altitude'],
  particulate: ['pm1', 'pm25', 'pm4', 'pm10', 'nc05', 'nc1', 'nc25', 'nc4', 'nc10', 'typicalSize'],
  motion: ['accelX', 'accelY', 'accelZ', 'gyroX', 'gyroY', 'gyroZ', 'roll', 'pitch'],
  gps: ['gpsFix', 'latitude', 'longitude', 'satelliteCount', 'gpsAltitude', 'groundSpeed'],
  power: ['batteryVoltage', 'batteryPercent', 'rail5v', 'rail3v3', 'currentA'],
  servo1: ['servo1Angle', 'servo1Active'], servo2: ['servo2Angle', 'servo2Active'],
  camera: ['cameraStatus'], sd: ['sdStatus'],
};
const enums = {
  gpsFix: ['No fix', '2D fix', '3D fix'], phase: ['Standby', 'Ascent', 'Descent', 'Landed'],
  cameraStatus: ['Offline', 'Ready', 'Capturing'], sdStatus: ['Offline', 'Ready', 'Recording', 'Error'],
  servo1Active: ['Inactive', 'Commanded active'], servo2Active: ['Inactive', 'Commanded active'],
};
const precisions = { latitude: 6, longitude: 6, batteryVoltage: 2, rail5v: 2, rail3v3: 2,
  currentA: 3, typicalSize: 2, accelX: 2, accelY: 2, accelZ: 2, satelliteCount: 0, batteryPercent: 0 };
const fieldNodes = [...document.querySelectorAll('[data-field]')];
const extremeNodes = [...document.querySelectorAll('[data-extreme]')];
const sensorNodes = [...document.querySelectorAll('[data-sensor]')];
const visuals = window.EdithVisuals.createDashboardVisuals();
const secureSerial = window.isSecureContext && Boolean(navigator.serial?.requestPort);
const relaySupported = typeof window.EventSource === 'function';
const defaultRelayPort = 8787;
const relayHelp = 'Start the Windows relay, then connect. If this site cannot reach it, open the local dashboard link.';

function newMission() {
  return {
    readings: {}, extremes: {}, samples: [], events: [], track: { points: [], distance: 0 },
    packets: 0, invalid: 0, missing: 0, sequenced: 0, last: null,
    boot: null, retiredBoots: new Set(), sequence: null, version: null,
    started: null, finished: null, phase: null, phaseTime: null, trackBreak: false,
  };
}

let mission = newMission();
let mode = 'demo';
let portState = null;
let bridgeState = null;
let serialStatus = 'Disconnected';
let serialError = '';
let rawLines = [];
let demo = null;
let replay = null;
let recordings = [];
let recording = false;
let cameraPreview = '';
const uploadedImages = [];

function elapsedLabel(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
}

function retainEntry(entry) {
  if (!recording) return;
  if (recordings.length < maxRecordingEntries) recordings.push(entry);
  else {
    recording = false;
    logEvent('Recording reached its entry limit. Export the saved session before recording again.', entry.timestamp, false);
  }
}

function logEvent(message, timestamp, retain = true) {
  mission.events.push({ message, timestamp });
  if (mission.events.length > 120) mission.events.shift();
  if (retain && mode !== 'replay') retainEntry({ timestamp, source: mode, kind: 'event', payload: message });
}

function resetMission() {
  mission = newMission();
  visuals.clear();
}

function read(key, timestamp, showStale = false) {
  const entry = mission.readings[key];
  if (entry?.value == null || (!showStale && isStale(entry.timestamp, timestamp))) return null;
  return entry.value;
}

function isStale(receivedAt, timestamp) {
  return timestamp - receivedAt > staleAfter || (mode === 'live' &&
    (serialStatus !== 'Connected' || receiverUnavailable() || receivedAt < (activeTransport()?.openedAt ?? 0)));
}

const activeTransport = () => portState ?? bridgeState;
const receiverUnavailable = () => ['opening', 'offline'].includes(bridgeState?.receiverState);

function rawStatus(key, timestamp) {
  const entry = mission.readings[key];
  if (entry?.value == null) return 'unavailable';
  if (isStale(entry.timestamp, timestamp)) return 'stale';
  return mode === 'demo' ? 'simulated' : mode === 'replay' ? 'replay' : 'live';
}

function applyPacket(packet, timestamp, line) {
  const { values, boot, sequence, version } = packet;
  if (version === 2 && mission.retiredBoots.has(boot)) return false;
  if (version === 2 && boot === mission.boot) {
    const jump = (sequence - mission.sequence) >>> 0;
    if (jump === 0 || jump >= 0x80000000) return false;
    mission.missing += jump - 1;
  } else if ((version === 2 && mission.boot !== null) || (version === 1 && mission.version === 2)) {
    if (mission.boot !== null) mission.retiredBoots.add(mission.boot);
    mission.readings = {};
    mission.samples.push({ timestamp, breakBefore: true, ...Object.fromEntries(charts.map(key => [key, null])) });
    mission.trackBreak = true;
    mission.phase = null;
    mission.phaseTime = null;
    mission.boot = null;
    logEvent('Telemetry stream changed. Sensor readings await fresh reports.', timestamp, false);
  }
  if (version === 2) {
    mission.sequenced += 1;
    mission.boot = boot;
    mission.sequence = sequence;
  }
  if (mission.started === null) mission.started = timestamp;
  if (version !== mission.version) logEvent(`Telemetry protocol ${version === 2 ? 'ED2' : 'legacy v1'} detected.`, timestamp, false);
  mission.version = version;
  mission.last = timestamp;
  mission.packets += 1;
  const previousPhase = mission.phase;
  for (const [key, value] of Object.entries(values)) {
    if (key === 'event') continue;
    const previous = mission.readings[key]?.value;
    mission.readings[key] = { value, timestamp };
    if (value !== null && ['temperature', 'humidity', 'pressure', 'altitude'].includes(key)) {
      const stats = mission.extremes[key] ??= { min: value, max: value };
      stats.min = Math.min(stats.min, value);
      stats.max = Math.max(stats.max, value);
    }
    if (['servo1Active', 'servo2Active'].includes(key) && value === 1 && previous !== 1) {
      mission.readings[`${key.slice(0, 6)}Last`] = { value: timestamp, timestamp };
      logEvent(`Servo ${key[5]} activation reported.`, timestamp, false);
    }
  }
  if (Object.hasOwn(values, 'phase')) {
    mission.phase = values.phase;
    if (values.phase !== previousPhase) {
      mission.phaseTime = timestamp;
      if (values.phase === 1 && previousPhase === 0) mission.started = timestamp;
      if (values.phase === 3 && mission.finished === null) mission.finished = timestamp;
      if (values.phase !== null) logEvent(`Mission phase · ${enums.phase[values.phase]}`, timestamp, false);
    }
  }
  const fix = read('gpsFix', timestamp);
  const positionReported = Object.hasOwn(values, 'latitude') && Object.hasOwn(values, 'longitude');
  if (fix == null || fix === 0 || (positionReported && (values.latitude == null || values.longitude == null))) mission.trackBreak = true;
  if (positionReported && fix > 0 && values.latitude != null && values.longitude != null) {
    const track = mission.track;
    const point = { latitude: values.latitude, longitude: values.longitude, timestamp };
    const previous = track.points.at(-1);
    point.breakBefore = mission.trackBreak || (previous && timestamp - previous.timestamp > staleAfter);
    if (previous && !point.breakBefore) track.distance += distanceBetween(previous, point);
    if (!previous || point.breakBefore || previous.latitude !== point.latitude || previous.longitude !== point.longitude) {
      track.points.push(point);
      if (track.points.length > 5000) track.points.shift();
    } else previous.timestamp = timestamp;
    mission.trackBreak = false;
    if (mission.phase === 1 && !track.launch && timestamp - mission.phaseTime <= staleAfter) track.launch = point;
    if (mission.phase === 3 && !track.landing && timestamp - mission.phaseTime <= staleAfter) track.landing = point;
  }
  const sample = { timestamp };
  for (const key of charts) if (Object.hasOwn(values, key)) sample[key] = values[key];
  if (Object.keys(sample).length > 1) {
    const last = mission.samples.at(-1);
    if (last?.timestamp === timestamp) Object.assign(last, sample);
    else mission.samples.push(sample);
    if (mission.samples.length > 900) mission.samples.shift();
  }
  if (values.event) logEvent(values.event, timestamp, false);
  if (line) retainEntry({ timestamp, source: mode, kind: 'packet', payload: line });
  return true;
}

function handleSerialLine(line) {
  const timestamp = Date.now();
  let status = 'RX';
  if (line.startsWith('#')) status = 'INFO';
  else {
    try {
      if (!applyPacket(parsePacket(line), timestamp, line)) status = 'OUT OF ORDER';
    } catch (error) {
      mission.invalid += 1;
      status = `INVALID · ${error.message}`;
    }
  }
  appendMonitorLine(line, status, timestamp);
  render(timestamp);
}

function appendMonitorLine(line, status, timestamp) {
  rawLines.push(`${timeLabel(timestamp)}  ${status}  ${line}`);
  if (rawLines.length > 120) rawLines.shift();
  const monitor = byId('raw-serial');
  const follow = monitor.scrollHeight - monitor.scrollTop - monitor.clientHeight < 24;
  monitor.textContent = rawLines.join('\n');
  if (follow) monitor.scrollTop = monitor.scrollHeight;
}

function showReading(node, timestamp) {
  const name = node.dataset.field;
  const lookup = name === 'batteryStatus' ? 'batteryVoltage' : name;
  const status = rawStatus(lookup, timestamp);
  const value = read(lookup, timestamp, true);
  node.dataset.state = status;
  node.title = status.charAt(0).toUpperCase() + status.slice(1);
  if (value === null) node.textContent = '—';
  else if (name === 'batteryStatus') node.textContent = value <= warningVoltage ? 'Low voltage' : 'Voltage reported';
  else if (name.endsWith('Last')) {
    node.textContent = timeLabel(value);
    node.dataset.state = mode === 'demo' ? 'simulated' : mode;
    node.title = 'Last reported activation';
  } else if (enums[name]) node.textContent = enums[name][value];
  else node.textContent = value.toFixed(precisions[name] ?? 1);
}

function render(timestamp) {
  const age = mission.last === null ? null : Math.max(0, timestamp - mission.last);
  const stale = mission.last !== null && isStale(mission.last, timestamp);
  const source = mode === 'replay' ? 'Replay' : mode === 'live' ? 'Live' : 'Simulation';
  document.documentElement.dataset.mode = mode;
  byId('mode-demo').setAttribute('aria-pressed', String(mode === 'demo'));
  byId('mode-live').setAttribute('aria-pressed', String(mode === 'live'));
  set('mode-badge', mode === 'demo' ? 'Simulation' : mode === 'live' ? 'Live telemetry' : 'Historical replay');
  byId('mode-badge').dataset.state = mode === 'demo' ? 'simulated' : mode;
  byId('demo-controls').hidden = mode !== 'demo';
  byId('live-controls').hidden = mode !== 'live';
  const transport = activeTransport();
  const relayConnected = bridgeState && serialStatus === 'Connected';
  set('connection-status', mode === 'demo' ? 'Simulator active' : mode === 'replay' ? 'Local recording' :
    relayConnected ? 'Connected via relay' : serialStatus);
  byId('connection-status').dataset.state = mode === 'demo' ? 'simulated' : mode === 'replay' ? 'replay'
    : serialStatus === 'Connected' ? 'live' : 'unavailable';
  set('mission-timer', elapsedLabel((mission.finished ?? timestamp) - (mission.started ?? timestamp)));
  set('mission-phase', (mission.phase !== null && read('phase', timestamp) !== null ? enums.phase[mission.phase] : null) ?? '—');
  const timeout = mode === 'live' && serialStatus === 'Connected' && transport && !receiverUnavailable() &&
    timestamp - Math.max(mission.last ?? 0, transport.openedAt) > staleAfter;
  const packetStatus = relayConnected && receiverUnavailable() ?
    (bridgeState.receiverState === 'opening' ? 'Receiver opening' : 'Receiver offline') :
    timeout ? 'Communication timeout' : stale ? 'Stale telemetry' : age === null ? 'Awaiting telemetry' : 'Telemetry current';
  set('packet-status', packetStatus);
  byId('packet-status').dataset.state = stale || packetStatus === 'Communication timeout' ? 'stale' : age === null ? 'unavailable' : mode === 'demo' ? 'simulated' : mode;
  set('packet-count', mission.packets.toLocaleString('en'));
  set('invalid-count', mission.invalid.toLocaleString('en'));
  set('last-packet', timeLabel(mission.last));
  set('packet-age', age === null ? '—' : `${numberFormat.format(age / 1000)} s`);
  set('packet-loss', mission.sequenced ? `${numberFormat.format(100 * mission.missing / (mission.sequenced + mission.missing))}%` : '—');
  for (const [key, unit] of [['rssi', 'dBm'], ['snr', 'dB']]) {
    const value = read(key, timestamp, true);
    set(key, value === null ? '—' : `${numberFormat.format(value)} ${unit}`);
    byId(key).dataset.state = rawStatus(key, timestamp);
  }
  set('serial-error', serialError);
  byId('serial-error').hidden = !serialError;
  const bridgeSelected = byId('live-source').value === 'bridge';
  byId('usb-source-controls').hidden = bridgeSelected;
  byId('bridge-source-controls').hidden = !bridgeSelected;
  byId('serial-support').hidden = bridgeSelected;
  byId('bridge-support').hidden = !bridgeSelected;
  byId('live-source').disabled = Boolean(transport);
  byId('connect').disabled = mode !== 'live' || bridgeSelected || !secureSerial || Boolean(transport);
  byId('connect-bridge').disabled = mode !== 'live' || !bridgeSelected || !relaySupported || Boolean(transport);
  byId('disconnect').disabled = mode !== 'live' || !transport || transport.closing;
  byId('baud').disabled = Boolean(transport);
  byId('bridge-port').disabled = Boolean(transport);
  set('bridge-status', bridgeState?.message ?? (relaySupported ?
    'Relay receiver status will appear here.' : 'This browser does not support the relay stream.'));
  byId('simulation-select').disabled = mode !== 'demo';
  byId('simulation-restart').disabled = mode !== 'demo';
  const replaySource = { demo: 'Recorded simulation.', live: 'Recorded live telemetry.', unknown: 'Source unverified.' }[replay?.source];
  set('data-notice', mode === 'demo' ? 'Simulation · All telemetry is synthetic.' : mode === 'replay'
    ? `Historical replay · ${replaySource ?? 'Values come from the imported file.'}` : mission.version === 1
      ? 'Legacy packets report temperature, humidity, pressure and estimated altitude. Placeholder readings are hidden.'
      : 'Live telemetry · Readings appear as the receiver reports them.');
  for (const node of fieldNodes) showReading(node, timestamp);
  for (const node of extremeNodes) {
    const [key, side] = node.dataset.extreme.split(':');
    node.textContent = mission.extremes[key]?.[side]?.toFixed(1) ?? '—';
  }
  let activeSensors = 0;
  for (const node of sensorNodes) {
    const statuses = (sensors[node.dataset.sensor] ?? []).map(key => rawStatus(key, timestamp));
    const state = statuses.find(value => !['unavailable', 'stale'].includes(value))
      ?? (statuses.includes('stale') ? 'stale' : 'unavailable');
    if (['simulated', 'live', 'replay'].includes(state)) activeSensors += 1;
    node.dataset.state = state;
    node.textContent = ({ live: 'Reporting', simulated: 'Simulated', replay: 'Recorded', unavailable: 'Unavailable', stale: 'Stale' })[state];
  }
  set('sensor-summary', `${activeSensors} / ${sensorNodes.length} reporting`);
  const voltage = read('batteryVoltage', timestamp);
  byId('power-warning').hidden = voltage === null || voltage > warningVoltage;
  set('power-warning', `Low voltage · 2S pack at or below ${warningVoltage.toFixed(1)} V`);
  const fix = read('gpsFix', timestamp);
  if (fix === null || fix === 0) {
    for (const node of fieldNodes.filter(field => ['latitude', 'longitude', 'gpsAltitude', 'groundSpeed'].includes(field.dataset.field))) {
      if (node.dataset.state !== 'stale' || fix === 0) {
        node.textContent = '—';
        node.dataset.state = 'unavailable';
      }
    }
  }
  if (fix === 1) {
    const altitude = fieldNodes.find(node => node.dataset.field === 'gpsAltitude');
    altitude.textContent = '—';
    altitude.dataset.state = 'unavailable';
    altitude.title = 'GPS altitude requires a 3D fix';
  }
  set('gps-launch', coordinateLabel(mission.track.launch));
  set('gps-landing', coordinateLabel(mission.track.landing));
  set('gps-distance', mission.track.points.length < 2 ? '—' : `${numberFormat.format(mission.track.distance)} m`);
  const roll = read('roll', timestamp);
  const pitch = read('pitch', timestamp);
  const orientation = roll === null || pitch === null ? null : { roll, pitch };
  set('orientation-status', orientation ? `${source} · roll and pitch` : 'Orientation unavailable');
  visuals.render({ samples: mission.samples, track: mission.track, orientation });
  renderEvents();
  renderRecording();
}

function coordinateLabel(point) {
  return point ? `${point.latitude.toFixed(5)}°, ${point.longitude.toFixed(5)}°` : '—';
}

let renderedEvents = null;
let renderedEvent = null;
function renderEvents() {
  const latest = mission.events.at(-1);
  if (renderedEvents === mission.events && renderedEvent === latest) return;
  renderedEvents = mission.events;
  renderedEvent = latest;
  const el = byId('event-log');
  const rows = mission.events.slice(-50).reverse().map(event => {
    const li = document.createElement('li');
    const time = document.createElement('time');
    time.textContent = timeLabel(event.timestamp);
    li.append(time, document.createTextNode(` ${event.message}`));
    return li;
  });
  if (!rows.length) {
    const li = document.createElement('li');
    li.textContent = 'No mission events yet.';
    rows.push(li);
  }
  el.replaceChildren(...rows);
}

async function closeSerial() {
  const session = portState;
  if (!session || session.closing) return;
  session.closing = true;
  serialStatus = 'Disconnecting…';
  render(clock());
  await session.reader?.cancel().catch(() => {});
  if (session.task) await session.task;
}

async function readSerial(session) {
  const stream = createLineReader(handleSerialLine, () => {
    mission.invalid += 1;
    handleSerialLine('# Serial line exceeded 1024 characters and was discarded.');
  });
  try {
    session.reader = session.port.readable.getReader();
    while (!session.closing) {
      const { value, done } = await session.reader.read();
      if (done) break;
      if (mode === 'live' && !session.closing) stream.write(value);
    }
    if (!session.closing) serialError = 'The serial stream ended. Check the USB cable and reconnect.';
  } catch (error) {
    if (!session.closing) serialError = `Serial read failed · ${error.message}`;
  } finally {
    session.reader?.releaseLock();
    session.reader = null;
    try {
      await session.port.close();
    } catch {
      // Some operating systems close the handle when the device is removed.
    }
    if (portState === session) portState = null;
    serialStatus = 'Disconnected';
    if (mode === 'live') logEvent('USB serial disconnected.', Date.now());
    render(clock());
  }
}

async function connectSerial() {
  if (!secureSerial || mode !== 'live' || byId('live-source').value !== 'usb' || activeTransport()) return;
  const baudRate = Number(byId('baud').value);
  if (!Number.isInteger(baudRate) || baudRate < 300 || baudRate > 2000000) {
    serialError = 'Choose a valid baud rate between 300 and 2,000,000.';
    render(clock());
    return;
  }
  const session = { port: null, reader: null, task: null, closing: false };
  portState = session;
  serialError = '';
  serialStatus = 'Selecting USB port…';
  render(clock());
  let opened = false;
  try {
    const port = await navigator.serial.requestPort();
    if (session.closing || mode !== 'live') return;
    await port.open({ baudRate, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none' });
    opened = true;
    session.port = port;
    if (session.closing || mode !== 'live') return;
    resetLiveInput();
    session.openedAt = Date.now();
    serialStatus = 'Connected';
    logEvent(`USB serial connected at ${baudRate} baud.`, session.openedAt);
    session.task = readSerial(session);
    render(clock());
  } catch (error) {
    if (!session.closing) serialError = error.name === 'NotFoundError' ? 'Port selection cancelled.'
      : `Could not open the port · ${error.message}`;
  } finally {
    if (!session.task) {
      if (opened) await session.port.close().catch(() => {});
      if (portState === session) portState = null;
      serialStatus = 'Disconnected';
      render(clock());
    }
  }
}

function resetLiveInput() {
  rawLines = [];
  set('raw-serial', '');
  resetMission();
}

function relayOrigin() {
  const port = byId('bridge-port').valueAsNumber;
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? `http://127.0.0.1:${port}` : null;
}

function closeBridge(error = '') {
  const session = bridgeState;
  if (!session) return;
  bridgeState = null;
  session.source.close();
  serialStatus = 'Disconnected';
  serialError = error;
  if (mode === 'live' && session.hasOpened) logEvent('Windows relay disconnected.', Date.now());
  render(clock());
}

function closeLive() {
  if (bridgeState) closeBridge();
  else return closeSerial();
}

function connectBridge() {
  if (!relaySupported || mode !== 'live' || byId('live-source').value !== 'bridge' || activeTransport()) return;
  const origin = relayOrigin();
  if (!origin) {
    serialError = 'Enter the Windows relay port between 1 and 65535.';
    render(clock());
    return;
  }
  const source = new EventSource(`${origin}/events`);
  const session = { source, openedAt: null, hasOpened: false, receiverState: null,
    message: 'Waiting for a response from the Windows relay…' };
  bridgeState = session;
  serialError = '';
  serialStatus = 'Connecting to relay…';
  render(clock());

  source.addEventListener('open', () => {
    if (bridgeState !== session) return;
    if (!session.hasOpened) resetLiveInput();
    session.openedAt = Date.now();
    session.receiverState = null;
    session.message = 'Relay connected. Waiting for receiver status…';
    serialStatus = 'Connected';
    serialError = '';
    logEvent(session.hasOpened ? 'Windows relay reconnected.' : 'Windows relay connected.', session.openedAt);
    session.hasOpened = true;
    render(clock());
  });

  source.addEventListener('status', event => {
    if (bridgeState !== session || serialStatus !== 'Connected' || event.data.length > 4096) return;
    let status;
    try { status = JSON.parse(event.data); } catch { return; }
    if (!['opening', 'ready', 'offline'].includes(status?.state) || typeof status.message !== 'string') return;
    if (status.state === 'ready' && receiverUnavailable()) session.openedAt = Date.now();
    session.receiverState = status.state;
    session.message = status.message.slice(0, 512);
    render(clock());
  });

  source.addEventListener('line', event => {
    if (bridgeState !== session || mode !== 'live' || serialStatus !== 'Connected' || receiverUnavailable()) return;
    let line;
    try {
      if (event.data.length <= 6200) line = JSON.parse(event.data);
    } catch {
      // The monitor below reports an invalid transport frame.
    }
    if (typeof line === 'string' && line.trim().length && line.length <= 1024 && !/[\r\n]/.test(line)) {
      handleSerialLine(line.trim());
    } else {
      mission.invalid += 1;
      const timestamp = Date.now();
      appendMonitorLine('Malformed relay event discarded.', 'INVALID', timestamp);
      render(timestamp);
    }
  });

  source.addEventListener('error', () => {
    if (bridgeState !== session) return;
    if (!session.hasOpened || source.readyState === EventSource.CLOSED) {
      closeBridge(`Could not reach the Windows relay. ${relayHelp}`);
      return;
    }
    if (serialStatus !== 'Reconnecting to relay…') logEvent('Windows relay stream interrupted.', Date.now());
    serialStatus = 'Reconnecting to relay…';
    session.message = 'Relay connection interrupted. Retrying…';
    render(clock());
  });
}

function startDemo(preview = false) {
  if (recording) stopRecording();
  resetMission();
  const now = Date.now();
  const lead = preview ? 13 : 0;
  const profile = demoProfiles[byId('simulation-select').value] ?? demoProfiles.nominal;
  demo = {
    start: now - lead * 1000,
    second: -1,
    profile,
    duration: 4 + profile.ascent + profile.descent + 4,
  };
  logEvent('Flight simulation started.', demo.start, false);
  tickDemo(now);
}

function tickDemo(timestamp) {
  if (!demo) return;
  const second = Math.min(Math.floor((timestamp - demo.start) / 1000), demo.duration);
  while (demo.second < second) {
    demo.second += 1;
    for (const line of demoPacket(demo.profile, demo.second)) {
      applyPacket(parsePacket(line), demo.start + demo.second * 1000, line);
    }
  }
}

function switchMode(next) {
  if (next === mode) return;
  if (recording) stopRecording();
  if (mode === 'live') void closeLive();
  if (replay) replay.playing = false;
  mode = next;
  resetMission();
  serialError = '';
  if (next === 'demo') startDemo(true);
  render(clock());
}

function clock() {
  if (mode === 'replay' && replay) return replay.minimum + replay.position;
  if (mode === 'demo' && demo) return Math.min(Date.now(), demo.start + demo.duration * 1000);
  return Date.now();
}

function startRecording() {
  if (recording || mode === 'replay') return;
  const timestamp = Date.now();
  recordings = [];
  recording = true;
  logEvent('Browser recording started.', timestamp);
  render(timestamp);
}

function stopRecording() {
  if (!recording) return;
  logEvent('Browser recording stopped.', Date.now());
  recording = false;
  render(clock());
}

function download(type) {
  if (!recordings.some(entry => entry.kind === 'packet')) return;
  const blob = new Blob([exportRecording(recordings, type)], {
    type: type === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `edith-${recordings[0].source}-${new Date(recordings[0].timestamp).toISOString().replaceAll(':', '-')}.${type}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderRecording() {
  const canExport = recordings.some(entry => entry.kind === 'packet');
  byId('record-start').disabled = recording || mode === 'replay' || (mode === 'demo' && demo?.second === demo?.duration);
  byId('record-stop').disabled = !recording;
  byId('export-csv').disabled = !canExport;
  byId('export-json').disabled = !canExport;
  set('record-status', `${recording ? 'Recording in browser' : 'Browser recording off'}${recordings.length ? ` · ${recordings.length} entries` : ''}`);
  byId('record-status').dataset.state = recording ? 'live' : 'unavailable';
  const isReplay = mode === 'replay' && replay;
  byId('replay-toggle').disabled = !isReplay;
  byId('replay-seek').disabled = !isReplay;
  byId('replay-speed').disabled = !isReplay;
  byId('replay-close').disabled = !isReplay;
  byId('replay-close').hidden = !isReplay;
  set('replay-toggle', isReplay && replay.playing ? 'Pause' : 'Play');
  set('replay-status', isReplay ? `${elapsedLabel(replay.position)} / ${elapsedLabel(replay.duration)}${replay.playing ? ' · Playing' : ''}` : 'No recording open');
  if (isReplay) byId('replay-seek').value = replay.duration ? Math.round(replay.position / replay.duration * 1000) : 0;
}

function advanceReplay(position, reset = false) {
  if (reset || position < replay.position) {
    resetMission();
    replay.index = 0;
    replay.source = null;
  }
  replay.position = Math.min(Math.max(position, 0), replay.duration);
  const limit = replay.minimum + replay.position;
  while (replay.index < replay.entries.length && replay.entries[replay.index].timestamp <= limit) {
    const entry = replay.entries[replay.index++];
    if (replay.source && entry.source !== replay.source) resetMission();
    replay.source = entry.source;
    if (entry.packet) applyPacket(entry.packet, entry.timestamp);
    else logEvent(entry.payload, entry.timestamp, false);
  }
  if (replay.position >= replay.duration) replay.playing = false;
}

async function openRecording(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 12 * 1024 * 1024) throw new Error('Choose a recording under 12 MB');
    const { entries, rejected } = importRecording(await file.text());
    const minimum = entries[0].timestamp;
    switchMode('replay');
    replay = { entries, minimum, duration: entries.at(-1).timestamp - minimum, position: 0, index: 0, playing: false };
    advanceReplay(0, true);
    set('import-report', `Opened ${file.name} · ${entries.length} entries${rejected ? ` · ${rejected} skipped` : ''}`);
    render(clock());
  } catch (error) {
    set('import-report', `Import failed · ${error.message}`);
  }
}

function applyCamera() {
  try {
    const entered = byId('camera-url').value.trim();
    const url = new URL(entered);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Enter an HTTP or HTTPS image or MJPEG URL.');
    if (location.protocol === 'https:' && url.protocol !== 'https:') throw new Error('Use an HTTPS stream URL from the published dashboard.');
    cameraPreview = url.href;
    byId('camera-image').hidden = false;
    byId('camera-image').src = cameraPreview;
    set('camera-status-message', 'Opening camera preview…');
  } catch (error) {
    set('camera-status-message', error instanceof TypeError ? 'Enter a complete camera stream URL.' : error.message);
  }
}

function clearCamera() {
  cameraPreview = '';
  byId('camera-image').removeAttribute('src');
  byId('camera-image').hidden = true;
  set('camera-status-message', 'No stream configured.');
}

function addImages(event) {
  const files = Array.from(event.target.files ?? []);
  event.target.value = '';
  if (!files.length) return;
  let count = 0;
  for (const file of files) {
    if (uploadedImages.length >= 50 || !/^image\/(?:jpe?g|png|webp|gif|avif)$/.test(file.type)
      || file.size > 20 * 1024 * 1024) continue;
    const url = URL.createObjectURL(file);
    uploadedImages.push(url);
    count += 1;
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = url;
    image.alt = file.name;
    image.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = `${file.name} · Imported ${new Date().toLocaleString()}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    link.append(image);
    figure.append(link, caption);
    byId('image-gallery').append(figure);
  }
  set('camera-status-message', `${count} image${count === 1 ? '' : 's'} added${count < files.length ? ' · Unsupported, oversized or gallery full' : ''}.`);
}

listen('mode-demo', 'click', () => switchMode('demo'));
listen('mode-live', 'click', () => switchMode('live'));
listen('connect', 'click', connectSerial);
listen('connect-bridge', 'click', connectBridge);
listen('disconnect', 'click', closeLive);
listen('live-source', 'change', () => { serialError = ''; render(clock()); });
listen('bridge-port', 'input', () => {
  const origin = relayOrigin() ?? `http://127.0.0.1:${defaultRelayPort}`;
  byId('bridge-local-link').href = `${origin}/dashboard-v2.html`;
});
listen('simulation-select', 'change', () => { startDemo(); render(clock()); });
listen('simulation-restart', 'click', () => { startDemo(); render(clock()); });
listen('serial-clear', 'click', () => { rawLines = []; set('raw-serial', ''); });
listen('record-start', 'click', startRecording);
listen('record-stop', 'click', stopRecording);
listen('export-csv', 'click', () => download('csv'));
listen('export-json', 'click', () => download('json'));
listen('import-telemetry', 'change', openRecording);
listen('replay-toggle', 'click', () => {
  if (!replay || mode !== 'replay' || !replay.duration) return;
  const shouldPlay = !replay.playing;
  if (replay.position >= replay.duration) advanceReplay(0, true);
  replay.playing = shouldPlay;
  replay.tick = performance.now();
  render(clock());
});
listen('replay-seek', 'input', event => {
  if (!replay || mode !== 'replay') return;
  replay.tick = performance.now();
  advanceReplay(replay.duration * Number(event.target.value) / 1000);
  render(clock());
});
listen('replay-close', 'click', () => switchMode('live'));
listen('camera-apply', 'click', applyCamera);
listen('camera-clear', 'click', clearCamera);
listen('camera-image', 'load', () => { if (cameraPreview) set('camera-status-message', 'Camera preview active.'); });
listen('camera-image', 'error', () => {
  if (!cameraPreview) return;
  clearCamera();
  set('camera-status-message', 'Could not load the preview. Check the stream URL and network.');
});
listen('image-upload', 'change', addImages);
listen('fullscreen', 'click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.classList.contains('monitor-view')) document.documentElement.classList.remove('monitor-view');
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else document.documentElement.classList.toggle('monitor-view');
  } catch {
    document.documentElement.classList.toggle('monitor-view');
  }
  updateFullscreen();
});
function updateFullscreen() {
  const active = Boolean(document.fullscreenElement || document.documentElement.classList.contains('monitor-view'));
  byId('fullscreen').setAttribute('aria-pressed', String(active));
  byId('fullscreen').setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
}
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.documentElement.classList.contains('monitor-view')) {
    document.documentElement.classList.remove('monitor-view');
    updateFullscreen();
  }
});
window.addEventListener('beforeunload', event => { if (recording) event.preventDefault(); });

if (location.origin === `http://127.0.0.1:${defaultRelayPort}`) byId('live-source').value = 'bridge';
set('serial-support', secureSerial ? 'Web Serial available on this browser.' : 'USB serial is unavailable in this browser. Use the local relay, or import a recording.');
clearCamera();
startDemo(true);
render(clock());
setInterval(() => {
  if (mode === 'demo') tickDemo(Date.now());
  if (mode === 'replay' && replay.playing) {
    const now = performance.now();
    advanceReplay(replay.position + (now - replay.tick) * Number(byId('replay-speed').value));
    replay.tick = now;
  }
  render(clock());
}, 250);
