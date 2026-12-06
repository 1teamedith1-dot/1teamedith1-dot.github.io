export const LEGACY_FIELDS = [
  'temperature', 'pressure', 'altitude', 'accelX', 'accelY', 'accelZ',
  'gyroX', 'gyroY', 'gyroZ', 'latitude', 'longitude', 'humidity', 'batteryVoltage', 'satelliteCount',
];

const keys = {
  t: 'temperature', rh: 'humidity', p: 'pressure', alt: 'altitude',
  pm1: 'pm1', pm25: 'pm25', pm4: 'pm4', pm10: 'pm10',
  n05: 'nc05', n1: 'nc1', n25: 'nc25', n4: 'nc4', n10: 'nc10', ps: 'typicalSize',
  ax: 'accelX', ay: 'accelY', az: 'accelZ', gx: 'gyroX', gy: 'gyroY', gz: 'gyroZ',
  roll: 'roll', pitch: 'pitch', lat: 'latitude', lon: 'longitude', sats: 'satelliteCount',
  fix: 'gpsFix', galt: 'gpsAltitude', speed: 'groundSpeed', bv: 'batteryVoltage',
  bpct: 'batteryPercent', v5: 'rail5v', v33: 'rail3v3', ma: 'currentA',
  s1a: 'servo1Angle', s1on: 'servo1Active', s2a: 'servo2Angle', s2on: 'servo2Active',
  cam: 'cameraStatus', sd: 'sdStatus', phase: 'phase', evt: 'event', rssi: 'rssi', snr: 'snr',
};

const constraints = {
  rh: [0, 100], p: [0.01, 1500], pm1: [0, Infinity], pm25: [0, Infinity],
  pm4: [0, Infinity], pm10: [0, Infinity], n05: [0, Infinity], n1: [0, Infinity],
  n25: [0, Infinity], n4: [0, Infinity], n10: [0, Infinity], ps: [0, Infinity],
  lat: [-90, 90], lon: [-180, 180], sats: [0, 255, true], fix: [0, 2, true],
  speed: [0, Infinity], bv: [0, Infinity], bpct: [0, 100], v5: [0, Infinity],
  v33: [0, Infinity], ma: [0, Infinity], s1a: [0, 180], s2a: [0, 180],
  roll: [-180, 180], pitch: [-90, 90], s1on: [0, 1, true], s2on: [0, 1, true],
  cam: [0, 2, true], sd: [0, 3, true], phase: [0, 3, true],
};

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
const uint32 = /^\d{1,10}$/;
const legacyMeasured = ['temperature', 'pressure', 'altitude', 'humidity'];

function readNumber(value, range = [-Infinity, Infinity]) {
  const number = Number(value);
  if (!decimal.test(value) || !Number.isFinite(number) || number < range[0] || number > range[1]
    || (range[2] && !Number.isInteger(number))) {
    throw new Error('Invalid numeric value');
  }
  return number;
}

export function parsePacket(input) {
  const line = input.trim().replace(/^(?:RX|Received packet)\s*:\s*/i, '');
  const tokens = line.split(',').map(token => token.trim());
  if (tokens[0] === 'ED2') {
    const [, boot, sequence, uptime, ...fields] = tokens;
    if (line.length > 300 || !/^[A-Za-z0-9_-]{1,16}$/.test(boot || '') || !uint32.test(sequence || '')
      || !uint32.test(uptime || '') || Number(sequence) > 0xffffffff || Number(uptime) > 0xffffffff
      || !fields.length) throw new Error('Invalid ED2 header or length');
    const values = {};
    const seen = new Set();
    for (const field of fields) {
      const pair = /^([a-z][a-z0-9_]{0,23})=(\S+)$/.exec(field);
      if (!pair || seen.has(pair[1])) throw new Error('Malformed or duplicate ED2 field');
      const [, key, raw] = pair;
      seen.add(key);
      if (!Object.hasOwn(keys, key)) continue;
      if (raw === 'na') values[keys[key]] = null;
      else if (key === 'evt') {
        const message = decodeURIComponent(raw);
        if (!message || message.length > 128 || /[\x00-\x1f\x7f]/.test(message)) throw new Error('Invalid ED2 event');
        values.event = message;
      } else {
        const number = readNumber(raw, constraints[key]);
        values[keys[key]] = key === 'ma' ? number / 1000 : number;
      }
    }
    return { version: 2, boot, sequence: Number(sequence), uptime: Number(uptime), values };
  }
  if (/^ED\d+/i.test(tokens[0])) throw new Error('Unsupported telemetry version');
  if (tokens.length !== LEGACY_FIELDS.length) throw new Error('Expected 14 legacy fields or an ED2 packet');
  const values = {};
  for (const [index, name] of LEGACY_FIELDS.entries()) {
    const range = name === 'humidity' ? constraints.rh : name === 'pressure' ? constraints.p : undefined;
    const value = readNumber(tokens[index], range);
    if (legacyMeasured.includes(name)) values[name] = value;
  }
  return { version: 1, values };
}

export const GPS_DISTANCE_RADIUS = 6371008.8;

export function distanceBetween(a, b) {
  const radians = degrees => degrees * Math.PI / 180;
  const latitude = radians(b.latitude - a.latitude);
  const longitude = radians(b.longitude - a.longitude);
  const h = Math.sin(latitude / 2) ** 2 + Math.cos(radians(a.latitude))
    * Math.cos(radians(b.latitude)) * Math.sin(longitude / 2) ** 2;
  return 2 * GPS_DISTANCE_RADIUS * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function createLineReader(consume, oversized, limit = 1024) {
  const decoder = new TextDecoder();
  let pending = '';
  let dropping = false;
  const push = text => {
    const lines = text.split('\n');
    for (let index = 0; index < lines.length; index += 1) {
      if (!dropping) {
        pending += lines[index];
        if (pending.length > limit) {
          dropping = true;
          pending = '';
          oversized();
        }
      }
      if (index < lines.length - 1) {
        if (pending.trim() && !dropping) consume(pending.trim());
        pending = '';
        dropping = false;
      }
    }
  };
  return { write: bytes => push(decoder.decode(bytes, { stream: true })) };
}

function csvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let closed = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else field += char;
    } else if (char === ',' || char === '\n' || char === '\r') {
      row.push(field);
      field = '';
      closed = false;
      if (char !== ',') {
        if (char === '\r' && text[index + 1] === '\n') index += 1;
        rows.push(row);
        row = [];
      }
    } else if (char === '"' && !field && !closed) quoted = true;
    else {
      if (closed || char === '"') throw new Error('Malformed CSV quoting');
      field += char;
    }
  }
  if (quoted) throw new Error('Unterminated CSV field');
  if (field || closed || row.length) rows.push([...row, field]);
  return rows.filter(cells => cells.some(cell => cell.trim()));
}

const recordingFormat = 'team-edith-ground-station-v2';
const csvHeader = ['timestamp', 'source', 'kind', 'payload'];
const maxEntries = 25000;

export function exportRecording(entries, type) {
  if (type === 'json') return JSON.stringify({ format: recordingFormat, entries }, null, 2);
  const quote = value => `"${String(value).replaceAll('"', '""')}"`;
  const rows = entries.map(e => [new Date(e.timestamp).toISOString(), e.source, e.kind, e.payload]);
  return `${csvHeader.join(',')}\r\n${rows.map(row => row.map(quote).join(',')).join('\r\n')}\r\n`;
}

export function importRecording(text) {
  const content = text.replace(/^\uFEFF/, '').trim();
  if (!content) throw new Error('The telemetry file is empty');
  let input;
  if (content.startsWith('{')) {
    const json = JSON.parse(content);
    if (json.format !== recordingFormat || !Array.isArray(json.entries)) throw new Error('Unsupported JSON recording format');
    input = json.entries;
  } else {
    const firstLine = content.split(/\r?\n/, 1)[0].toLowerCase().replaceAll('"', '');
    if (firstLine === csvHeader.join(',')) {
      input = csvRows(content).slice(1).map(([timestamp, source, kind, payload, ...extra]) => (
        extra.length ? null : { timestamp: Date.parse(timestamp), source, kind, payload }
      ));
    } else {
      const lines = content.split(/\r\n|\n|\r/).filter(line => line.trim() && !line.trimStart().startsWith('#'));
      if (lines[0]?.toLowerCase().replaceAll('"', '').replaceAll(/\s/g, '') === LEGACY_FIELDS.join(',').toLowerCase()) lines.shift();
      input = lines.map((payload, index) => ({ timestamp: index * 10000, source: 'unknown', kind: 'packet', payload }));
    }
  }
  if (input.length > maxEntries) throw new Error(`Recordings are limited to ${maxEntries.toLocaleString('en')} entries`);
  let rejected = 0;
  const entries = [];
  for (const item of input) {
    try {
      if (!item || !Number.isSafeInteger(item.timestamp) || item.timestamp < 0 || item.timestamp > 8640000000000000
        || typeof item.payload !== 'string' || item.payload.length > 1024
        || !['live', 'demo', 'unknown'].includes(item.source) || !['packet', 'event'].includes(item.kind)) {
        throw new Error('Invalid recording row');
      }
      const packet = item.kind === 'packet' ? parsePacket(item.payload) : null;
      entries.push({ timestamp: item.timestamp, source: item.source, kind: item.kind, payload: item.payload, packet });
    } catch {
      rejected += 1;
    }
  }
  if (!entries.some(e => e.kind === 'packet')) throw new Error('No valid telemetry packets were found');
  entries.sort((a, b) => a.timestamp - b.timestamp);
  return { entries, rejected };
}

export const demoProfiles = {
  nominal: { ascent: 28, descent: 30, height: 150, drift: 48 },
  wind: { ascent: 28, descent: 34, height: 150, drift: 145 },
  drop: { ascent: 13, descent: 16, height: 75, drift: 28 },
};

export function demoPacket(profile, second) {
  const pad = 4;
  const { ascent, descent, height, drift } = profile;
  const flight = Math.max(0, second - pad);
  const phase = second < pad ? 0 : flight < ascent ? 1 : flight < ascent + descent ? 2 : 3;
  const altitude = phase === 1 ? height * flight / ascent
    : phase === 2 ? height * (1 - (flight - ascent) / descent) : 0;
  const range = drift * Math.min(1, flight / (ascent + descent));
  const movement = phase === 1 || phase === 2;
  const wave = (scale, rate = 1) => Math.sin(second * rate) * scale;
  const event = second === pad ? 'Launch detected' : second === pad + ascent ? 'Servo 1 release commanded'
    : second === pad + ascent + descent ? 'Touchdown' : null;
  const fields = {
    t: (29.8 - altitude * .0065 + wave(.16, .31)).toFixed(2),
    rh: (61.4 + altitude * .008 + wave(.8, .17)).toFixed(2),
    p: (1013.25 * (1 - altitude / 44330) ** 5.255).toFixed(2), alt: altitude.toFixed(2),
    pm1: (7.4 + wave(2, .21) + altitude * .004).toFixed(1),
    pm25: (10.8 + wave(2, .21) + altitude * .005).toFixed(1),
    pm4: (13.4 + wave(2.5, .21) + altitude * .005).toFixed(1),
    pm10: (17.5 + wave(3, .21) + altitude * .006).toFixed(1),
    n05: (45 + wave(8, .2)).toFixed(1), n1: (57 + wave(8, .2)).toFixed(1),
    n25: (63 + wave(9, .2)).toFixed(1), n4: (64 + wave(9, .2)).toFixed(1),
    n10: (65 + wave(9, .2)).toFixed(1), ps: .59,
    ax: (movement ? wave(2.3, .74) : .02).toFixed(2),
    ay: (movement ? wave(1.7, .53) : -.04).toFixed(2),
    az: (movement ? (phase === 1 ? 11.4 : 8.9) + wave(1.3, 1.5) : 9.81).toFixed(2),
    gx: (movement ? wave(29, .33) : 0).toFixed(1),
    gy: (movement ? wave(16, .51) : 0).toFixed(1),
    gz: (movement ? wave(9, .72) : 0).toFixed(1),
    roll: (movement ? wave(22, .55) : 0).toFixed(1), pitch: (movement ? wave(15, .41) : 0).toFixed(1),
    lat: (26.046321 + (range * .71) / 111195).toFixed(6),
    lon: (50.519953 + (range * .61) / 99880).toFixed(6),
    sats: 10 + Math.round(wave(2, .19)), fix: 2, galt: (15 + altitude).toFixed(1),
    speed: (movement ? drift / (ascent + descent) : 0).toFixed(2),
    bv: (8.15 - second * .0031).toFixed(2), v5: 5.01, v33: 3.30,
    ma: movement ? 380 : 240, s1a: phase >= 2 ? 90 : 0, s1on: phase >= 2 ? 1 : 0,
    s2a: 0, s2on: 0, sd: 2, cam: 1, phase,
    rssi: Math.round(-63 - altitude * .047 + wave(2, .79)), snr: (9.1 - altitude * .012).toFixed(1),
  };
  const entries = Object.entries(fields);
  const groups = [entries.slice(0, 13), entries.slice(13, 21), entries.slice(21)];
  if (event) groups[2].push(['evt', encodeURIComponent(event)]);
  return groups.map((group, index) => `ED2,demo,${second * 3 + index},${second * 1000},${group.map(pair => pair.join('=')).join(',')}`);
}
