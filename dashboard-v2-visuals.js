(() => {
  'use strict';

  const colors = {
    grid: '#29404d', quietGrid: '#1a303b', label: '#b3c7d5', ink: '#ecf7fb',
    background: '#0c1822', cyan: '#5bdbe6', mint: '#79e4b1',
    amber: '#ffd282', violet: '#c3adff', salmon: '#ff9d98',
  };
  const font = (size = 10) => `${size}px "IBM Plex Mono", Consolas, monospace`;
  const radians = Math.PI / 180;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const isNumber = Number.isFinite;
  const charts = [
    { id: 'chart-temperature', series: [['temperature', 'Temp', colors.salmon]] },
    { id: 'chart-humidity', series: [['humidity', 'RH', colors.cyan]] },
    { id: 'chart-pressure', series: [['pressure', 'Pressure', colors.violet]] },
    { id: 'chart-altitude', series: [['altitude', 'Altitude', colors.mint]] },
    { id: 'chart-particulate', series: [
      ['pm1', 'PM1.0', colors.cyan], ['pm25', 'PM2.5', colors.mint],
      ['pm4', 'PM4.0', colors.amber], ['pm10', 'PM10', colors.violet],
    ] },
    { id: 'chart-acceleration', series: [
      ['accelX', 'X', colors.cyan], ['accelY', 'Y', colors.amber], ['accelZ', 'Z', colors.violet],
    ] },
    { id: 'chart-gyroscope', series: [
      ['gyroX', 'X', colors.cyan], ['gyroY', 'Y', colors.amber], ['gyroZ', 'Z', colors.violet],
    ] },
  ];

  function drawLine(ctx, x1, y1, x2, y2, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawDot(ctx, x, y, radius, color, outline) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function polygon(ctx, vertices, fill, stroke) {
    ctx.beginPath();
    vertices.forEach(({ x, y }, index) => {
      if (index) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function message(ctx, text, width, height) {
    ctx.font = font(11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const boxWidth = ctx.measureText(text).width + 20;
    ctx.fillStyle = colors.background;
    ctx.fillRect((width - boxWidth) / 2, height / 2 - 11, boxWidth, 22);
    ctx.fillStyle = colors.label;
    ctx.fillText(text, width / 2, height / 2);
  }

  function niceStep(step) {
    const magnitude = 10 ** Math.floor(Math.log10(step));
    const factor = step / magnitude;
    return (factor <= 1 ? 1 : factor <= 2 ? 2 : factor <= 5 ? 5 : 10) * magnitude;
  }

  function formatReading(value, decimals = 2) {
    if (!isNumber(value)) return '—';
    if (Math.abs(value) >= 100000 || (value !== 0 && Math.abs(value) < 0.001)) {
      return value.toExponential(1);
    }
    return Number(value.toFixed(decimals)).toString();
  }

  const sampleValue = (sample, field) => (sample.values ?? sample)[field];
  const formatTime = (time) => new Date(time).toISOString().slice(11, 19);

  function drawChart(ctx, width, height, chart, samples, cursor) {
    const plot = { left: 46, right: width - 14, top: 13, bottom: height - 24 };
    if (plot.right - plot.left < 28 || plot.bottom - plot.top < 24) return;

    let minimum = Infinity;
    let maximum = -Infinity;
    for (const sample of samples) {
      for (const [field] of chart.series) {
        const value = sampleValue(sample, field);
        if (isNumber(value)) {
          minimum = Math.min(minimum, value);
          maximum = Math.max(maximum, value);
        }
      }
    }

    const hasData = isNumber(minimum) && isNumber(maximum);
    const ticks = height >= 160 ? 4 : 3;
    const range = hasData ? maximum - minimum : 0;
    const margin = range ? range * 0.12 : Math.max(0.08 * Math.abs(minimum), 0.1);
    const step = hasData ? niceStep((range + 2 * margin) / ticks) : 1;
    const low = hasData ? Math.floor((minimum - margin) / step) * step : 0;
    const high = hasData ? Math.ceil((maximum + margin) / step) * step : ticks;
    const xStart = samples[0]?.timestamp ?? 0;
    const xEnd = samples.at(-1)?.timestamp ?? xStart;
    const xFor = (time) => xEnd === xStart ? (plot.left + plot.right) / 2 :
      plot.left + (time - xStart) / (xEnd - xStart) * (plot.right - plot.left);
    const yFor = (value) => plot.bottom - (value - low) / (high - low) * (plot.bottom - plot.top);

    ctx.font = font();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    const tickCount = Math.min(12, Math.round((high - low) / step));
    for (let index = 0; index <= tickCount; index += 1) {
      const value = low + index * step;
      const y = yFor(value);
      drawLine(ctx, plot.left, y, plot.right, y, colors.quietGrid);
      if (hasData) {
        ctx.fillStyle = colors.label;
        ctx.fillText(formatReading(value, 4), plot.left - 7, y);
      }
    }

    const plotWidth = plot.right - plot.left;
    const timeLabelWidth = ctx.measureText('00:00:00').width;
    const timeTicks = plotWidth < 2 * timeLabelWidth + 8 ? 0 :
      clamp(Math.floor(plotWidth / (1.5 * timeLabelWidth + 8)), 1, 4);
    const gridTicks = timeTicks || 2;
    for (let index = 0; index <= gridTicks; index += 1) {
      const x = plot.left + plotWidth * index / gridTicks;
      drawLine(ctx, x, plot.top, x, plot.bottom, colors.quietGrid);
      if (hasData && xStart !== xEnd && timeTicks) {
        ctx.textAlign = index === 0 ? 'left' : index === timeTicks ? 'right' : 'center';
        ctx.fillStyle = colors.label;
        ctx.fillText(formatTime(xStart + (xEnd - xStart) * index / timeTicks), x, plot.bottom + 12);
      }
    }
    if (!hasData) {
      message(ctx, 'Waiting for measurements', width, height);
      return;
    }

    if (xStart === xEnd || !timeTicks) {
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.label;
      ctx.fillText(formatTime(xEnd), (plot.left + plot.right) / 2, plot.bottom + 12);
    }

    for (const [field, , color] of chart.series) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      let previous = null;
      let firstInSegment = null;
      const dots = [];
      for (const sample of samples) {
        const value = sampleValue(sample, field);
        if (value === undefined && !sample.breakBefore) continue;
        if (!isNumber(value) || sample.breakBefore) {
          if (firstInSegment === previous && previous) dots.push(previous);
          previous = null;
          firstInSegment = null;
          if (!isNumber(value)) continue;
        }
        const point = { x: xFor(sample.timestamp), y: yFor(value) };
        if (previous) ctx.lineTo(point.x, point.y);
        else {
          ctx.moveTo(point.x, point.y);
          firstInSegment = point;
        }
        previous = point;
      }
      ctx.stroke();
      if (previous) dots.push(previous);
      for (const point of dots) drawDot(ctx, point.x, point.y, 2.5, color);
    }
    ctx.lineWidth = 1;

    if (cursor === null || cursor < plot.left || cursor > plot.right) return;
    const target = xStart + (xEnd - xStart) * (cursor - plot.left) / (plot.right - plot.left);
    let closest = null;
    for (const sample of samples) {
      if ((!closest || Math.abs(sample.timestamp - target) < Math.abs(closest.timestamp - target)) &&
          chart.series.some(([field]) => sampleValue(sample, field) !== undefined)) closest = sample;
    }
    const cursorX = xFor(closest.timestamp);
    drawLine(ctx, cursorX, plot.top, cursorX, plot.bottom, colors.grid);
    const readouts = chart.series.map(([field, label, color]) => {
      const value = sampleValue(closest, field);
      if (isNumber(value)) drawDot(ctx, cursorX, yFor(value), 3.5, color, colors.background);
      return { text: `${label} ${formatReading(value)}`, color };
    });
    readouts.unshift({ text: `${formatTime(closest.timestamp)} UTC`, color: colors.ink });
    const widthNeeded = Math.max(...readouts.map(({ text }) => ctx.measureText(text).width)) + 16;
    const left = clamp(cursorX + 8, plot.left, Math.max(plot.left, plot.right - widthNeeded));
    ctx.fillStyle = colors.background;
    ctx.strokeStyle = colors.grid;
    ctx.fillRect(left, plot.top, widthNeeded, readouts.length * 15 + 6);
    ctx.strokeRect(left, plot.top, widthNeeded, readouts.length * 15 + 6);
    ctx.textAlign = 'left';
    readouts.forEach(({ text, color }, index) => {
      ctx.fillStyle = color;
      ctx.fillText(text, left + 8, plot.top + 10 + index * 15);
    });
  }

  const validFix = (point) => point && isNumber(point.latitude) && isNumber(point.longitude) &&
    Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180;
  const wrappedLongitude = (longitude) => ((longitude % 360 + 540) % 360) - 180;
  const sameFix = (first, second) => first && second && first.latitude === second.latitude &&
    first.longitude === second.longitude;
  const minZoom = 0.0000006;
  const maxZoom = 12;

  function fitTrack(map, width, height) {
    let west = Infinity;
    let east = -Infinity;
    let south = Infinity;
    let north = -Infinity;
    for (const { x, y } of [...map.points, map.launch, map.landing].filter(Boolean)) {
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    if (!isNumber(west)) {
      Object.assign(map, { x: 0, y: 0, zoom: 1 });
      return;
    }
    Object.assign(map, {
      x: (west + east) / 2,
      y: (south + north) / 2,
      zoom: clamp(Math.min((width - 104) / Math.max(100, east - west),
        (height - 94) / Math.max(100, north - south)), minZoom, maxZoom),
    });
  }

  function updateTrack(map, track) {
    const points = (track?.points ?? []).filter(validFix);
    const launch = validFix(track?.launch) ? track.launch : null;
    const landing = validFix(track?.landing) ? track.landing : null;
    if (!points.length && !launch && !landing) {
      Object.assign(map, { autoFit: true, origin: null, points: [], launch: null, landing: null, latest: null });
      return;
    }

    map.origin ??= launch ?? points[0] ?? landing;
    map.metersPerLongitude = 111320 * Math.max(0.0001, Math.cos(map.origin.latitude * radians));
    const project = (point) => point && ({
      x: wrappedLongitude(point.longitude - map.origin.longitude) * map.metersPerLongitude,
      y: (point.latitude - map.origin.latitude) * 111320,
      fix: point,
      breakBefore: point.breakBefore,
    });
    map.points = points.map(project);
    map.launch = project(launch);
    map.landing = project(landing);
    map.latest = project(points.at(-1));
  }

  function marker(ctx, point, label, color, xFor, yFor, width, height, verticalOffset = 0) {
    if (!point) return;
    const x = xFor(point.x);
    const y = yFor(point.y);
    if (x < 0 || x > width || y < 0 || y > height) return;
    drawDot(ctx, x, y, 5, color, colors.background);
    ctx.font = font(10);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const boxWidth = ctx.measureText(label).width + 12;
    const left = x + 8 + boxWidth < width ? x + 8 : Math.max(0, x - 8 - boxWidth);
    const top = clamp(y - 12 + verticalOffset, 2, height - 21);
    ctx.fillStyle = colors.background;
    ctx.fillRect(left, top, boxWidth, 17);
    ctx.fillStyle = color;
    ctx.fillText(label, left + 6, top + 8.5);
  }

  function drawMap(ctx, width, height, map) {
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, width, height);
    if (map.autoFit) fitTrack(map, width, height);

    const xFor = (x) => width / 2 + (x - map.x) * map.zoom;
    const yFor = (y) => height / 2 - (y - map.y) * map.zoom;
    const west = map.x - width / (2 * map.zoom);
    const east = map.x + width / (2 * map.zoom);
    const south = map.y - height / (2 * map.zoom);
    const north = map.y + height / (2 * map.zoom);
    const step = niceStep(42 / map.zoom);

    ctx.font = font();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const longitudePlaces = clamp(1 + Math.ceil(-Math.log10(step / map.metersPerLongitude)), 1, 6);
    const latitudePlaces = clamp(1 + Math.ceil(-Math.log10(step / 111320)), 1, 6);
    let labelEnd = 2;
    for (let x = Math.ceil(west / step) * step; x <= east; x += step) {
      const screenX = xFor(x);
      drawLine(ctx, screenX, 0, screenX, height, colors.quietGrid);
      if (map.origin) {
        const longitude = wrappedLongitude(map.origin.longitude + x / map.metersPerLongitude);
        const label = `${longitude.toFixed(longitudePlaces)}°`;
        const halfWidth = ctx.measureText(label).width / 2;
        if (screenX - halfWidth > labelEnd + 6 && screenX + halfWidth < width - 6) {
          ctx.fillStyle = colors.label;
          ctx.fillText(label, screenX, height - 7);
          labelEnd = screenX + halfWidth;
        }
      }
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let y = Math.ceil(south / step) * step; y <= north; y += step) {
      const screenY = yFor(y);
      drawLine(ctx, 0, screenY, width, screenY, colors.quietGrid);
      if (map.origin && screenY > 16 && screenY < height - 54) {
        const latitude = map.origin.latitude + y / 111320;
        if (Math.abs(latitude) > 90) continue;
        ctx.fillStyle = colors.label;
        ctx.fillText(`${latitude.toFixed(latitudePlaces)}°`, 7, screenY);
      }
    }

    if (!map.origin) {
      message(ctx, 'Waiting for a GPS fix', width, height);
      return;
    }

    ctx.beginPath();
    ctx.strokeStyle = colors.cyan;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    map.points.forEach((point, index) => {
      const x = xFor(point.x);
      const y = yFor(point.y);
      const previous = map.points[index - 1];
      const projectionBreak = previous && Math.abs(point.x - previous.x) > 180 * map.metersPerLongitude;
      if (index && !point.breakBefore && !projectionBreak) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.stroke();
    ctx.lineWidth = 1;

    marker(ctx, map.launch, 'LAUNCH', colors.mint, xFor, yFor, width, height);
    if (map.latest && !sameFix(map.latest.fix, map.launch?.fix) && !sameFix(map.latest.fix, map.landing?.fix)) {
      marker(ctx, map.latest, 'LAST FIX', colors.cyan, xFor, yFor, width, height);
    }
    marker(ctx, map.landing, 'LANDING', colors.amber, xFor, yFor, width, height,
      sameFix(map.launch?.fix, map.landing?.fix) ? 20 : 0);

    const northX = width - 24;
    ctx.fillStyle = colors.ink;
    ctx.font = font(11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', northX, 16);
    polygon(ctx, [{ x: northX, y: 26 }, { x: northX - 5, y: 39 },
      { x: northX, y: 36 }, { x: northX + 5, y: 39 }], colors.cyan);

    const scaleLength = step / (step * map.zoom > 92 ? 2 : 1);
    const scaleRight = 14 + scaleLength * map.zoom;
    const scaleY = height - 26;
    ctx.fillStyle = colors.background;
    ctx.fillRect(7, scaleY - 23, scaleRight + 12, 26);
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'left';
    ctx.fillText(scaleLength >= 1000 ? `${formatReading(scaleLength / 1000)} km` :
      `${formatReading(scaleLength)} m`, 14, scaleY - 13);
    drawLine(ctx, 14, scaleY, scaleRight, scaleY, colors.ink);
    drawLine(ctx, 14, scaleY, 14, scaleY - 4, colors.ink);
    drawLine(ctx, scaleRight, scaleY, scaleRight, scaleY - 4, colors.ink);
  }

  const cameraDefault = { azimuth: -0.64, elevation: 0.31 };
  const cameraLimit = 1.43;
  const cylSegments = 20;
  const cylinderRing = (radius, height) => Array.from({ length: cylSegments }, (_, index) => {
    const angle = index * 2 * Math.PI / cylSegments;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), z: height };
  });
  const bodyRings = [
    { ring: cylinderRing(0.66, -0.96), color: '#4b8e9c' },
    { ring: cylinderRing(0.74, -0.87), color: '#204654' },
    { ring: cylinderRing(0.74, -0.72), color: '#254252' },
    { ring: cylinderRing(0.70, 0.28), color: '#2d6474' },
    { ring: cylinderRing(0.72, 0.42), color: '#254252' },
    { ring: cylinderRing(0.69, 0.72), color: '#487f8d' },
    { ring: cylinderRing(0.74, 0.81), color: '#2f5869' },
    { ring: cylinderRing(0.74, 0.89), color: '#305463' },
  ];
  const topPlate = bodyRings.at(-1).ring;
  const bottomPlate = [...bodyRings[0].ring].reverse();

  function drawOrientation(ctx, width, height, camera, orientation) {
    const actual = isNumber(orientation?.roll) && isNumber(orientation?.pitch);
    const roll = actual ? orientation.roll * radians : 0;
    const pitch = actual ? orientation.pitch * radians : 0;
    const [cosRoll, sinRoll] = [Math.cos(roll), Math.sin(roll)];
    const [cosPitch, sinPitch] = [Math.cos(pitch), Math.sin(pitch)];
    const [cosAzimuth, sinAzimuth] = [Math.cos(camera.azimuth), Math.sin(camera.azimuth)];
    const [cosElevation, sinElevation] = [Math.cos(camera.elevation), Math.sin(camera.elevation)];
    const scale = Math.min(width, height) * 0.29;
    const centerX = width / 2;
    const centerY = height / 2 - 6;

    function project(point, rotateBody = true) {
      const rolledY = rotateBody ? point.y * cosRoll - point.z * sinRoll : point.y;
      const rolledZ = rotateBody ? point.y * sinRoll + point.z * cosRoll : point.z;
      const worldX = rotateBody ? point.x * cosPitch + rolledZ * sinPitch : point.x;
      const worldZ = rotateBody ? -point.x * sinPitch + rolledZ * cosPitch : point.z;
      const cameraX = worldX * cosAzimuth - rolledY * sinAzimuth;
      const cameraY = worldX * sinAzimuth + rolledY * cosAzimuth;
      const depth = cameraY * cosElevation + worldZ * sinElevation;
      const perspectiveScale = scale * 12 / (12 - depth);
      return {
        x: centerX + cameraX * perspectiveScale,
        y: centerY - (worldZ * cosElevation - cameraY * sinElevation) * perspectiveScale,
        depth,
      };
    }

    for (let grid = -4; grid <= 4; grid += 1) {
      const position = grid * 0.40;
      for (const direction of ['x', 'y']) {
        const otherDirection = direction === 'x' ? 'y' : 'x';
        const near = project({ [direction]: position, [otherDirection]: -1.6, z: -1.26 }, false);
        const far = project({ [direction]: position, [otherDirection]: 1.6, z: -1.26 }, false);
        drawLine(ctx, near.x, near.y, far.x, far.y, grid ? colors.quietGrid : colors.grid);
      }
    }

    const faces = [];
    const addFace = (vertices, fill, edge) => {
      const projected = vertices.map((vertex) => project(vertex));
      faces.push({ vertices: projected, fill, edge,
        depth: projected.reduce((total, vertex) => total + vertex.depth, 0) / projected.length });
    };

    addFace(topPlate, '#315768', '#81c3ce');
    addFace(bottomPlate, '#1b3444', '#65a8b6');
    for (let ringIndex = 1; ringIndex < bodyRings.length; ringIndex += 1) {
      const lower = bodyRings[ringIndex - 1];
      const upper = bodyRings[ringIndex];
      lower.ring.forEach((vertex, index) => {
        const next = (index + 1) % cylSegments;
        const seam = index % 5 === 0;
        addFace([vertex, lower.ring[next], upper.ring[next], upper.ring[index]],
          lower.color, seam ? '#437285' : lower.color);
      });
    }

    faces.sort((first, second) => first.depth - second.depth);
    ctx.globalAlpha = actual ? 1 : 0.62;
    for (const face of faces) polygon(ctx, face.vertices, face.fill, face.edge);

    const antennaPoints = [project({ x: -0.25, y: 0.15, z: 0.89 }),
      project({ x: -0.31, y: 0.17, z: 1.36 })];
    const [base, tip] = antennaPoints;
    if (tip.depth > base.depth || Math.abs(tip.x - centerX) > scale * 0.65 ||
        Math.abs(tip.y - centerY) > scale * 0.8) {
      ctx.lineWidth = 2;
      drawLine(ctx, base.x, base.y, tip.x, tip.y, '#94ccd5');
      drawDot(ctx, tip.x, tip.y, 2, colors.cyan);
      ctx.lineWidth = 1;
    }
    ctx.globalAlpha = 1;

    ctx.font = font(11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = colors.label;
    const caption = actual ? `ROLL ${formatReading(orientation.roll, 1)}°  PITCH ${formatReading(orientation.pitch, 1)}°` :
      'Orientation unavailable';
    ctx.fillText(caption, centerX, height - 9);
  }

  function createDashboardVisuals(root = document) {
    const controller = new AbortController();
    const signal = controller.signal;
    const surfaces = new Map();
    const pending = new Set();
    const map = { autoFit: true, origin: null, points: [], launch: null, landing: null, x: 0, y: 0, zoom: 1 };
    const camera = { ...cameraDefault };
    let frame;
    let samples = [];
    let orientation = null;

    const schedule = (surface) => {
      if (!surface || signal.aborted) return;
      pending.add(surface);
      if (frame === undefined) frame = requestAnimationFrame(() => {
        frame = undefined;
        for (const { canvas, ctx, draw } of pending) {
          const width = canvas.clientWidth;
          const height = canvas.clientHeight;
          if (width < 1 || height < 1) continue;
          const ratio = clamp(window.devicePixelRatio || 1, 1, 3);
          const pixelWidth = Math.round(width * ratio);
          const pixelHeight = Math.round(height * ratio);
          if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
          if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
          ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
          ctx.clearRect(0, 0, width, height);
          ctx.lineWidth = 1;
          draw(ctx, width, height);
        }
        pending.clear();
      });
    };

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver((entries) => {
      for (const entry of entries) schedule(surfaces.get(entry.target));
    }) : null;
    window.addEventListener('resize', () => surfaces.forEach(schedule), { signal });

    function addSurface(id, draw) {
      const canvas = root.querySelector(`#${id}`);
      const ctx = canvas?.getContext('2d');
      if (!ctx) return null;
      const surface = { canvas, ctx, draw };
      surfaces.set(canvas, surface);
      observer?.observe(canvas);
      schedule(surface);
      return surface;
    }

    const on = (target, type, handler, options = {}) => {
      target?.addEventListener(type, handler, { ...options, signal });
    };

    for (const chart of charts) {
      let cursor = null;
      const surface = addSurface(chart.id, (ctx, width, height) => drawChart(ctx, width, height, chart, samples, cursor));
      on(surface?.canvas, 'pointermove', (event) => {
        cursor = event.offsetX;
        schedule(surface);
      });
      on(surface?.canvas, 'pointerleave', () => {
        cursor = null;
        schedule(surface);
      });
    }

    function drag(canvas, move) {
      let pointer = null;
      on(canvas, 'pointerdown', (event) => {
        if (pointer || event.button !== 0) return;
        canvas.focus({ preventScroll: true });
        canvas.setPointerCapture(event.pointerId);
        pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      });
      on(canvas, 'pointermove', (event) => {
        if (event.pointerId !== pointer?.id) return;
        move(event.clientX - pointer.x, event.clientY - pointer.y);
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      });
      on(canvas, 'lostpointercapture', () => { pointer = null; });
    }

    const mapSurface = addSurface('gps-map', (ctx, width, height) => drawMap(ctx, width, height, map));
    if (mapSurface) {
      const { canvas } = mapSurface;
      const manual = () => {
        if (map.autoFit) fitTrack(map, canvas.clientWidth, canvas.clientHeight);
        map.autoFit = false;
      };
      const zoom = (factor, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2) => {
        if (!map.origin) return;
        manual();
        const old = map.zoom;
        map.zoom = clamp(old * factor, minZoom, maxZoom);
        map.x += (x - canvas.clientWidth / 2) * (1 / old - 1 / map.zoom);
        map.y -= (y - canvas.clientHeight / 2) * (1 / old - 1 / map.zoom);
        schedule(mapSurface);
      };
      const pan = (dx, dy) => {
        if (!map.origin) return;
        manual();
        map.x -= dx / map.zoom;
        map.y += dy / map.zoom;
        schedule(mapSurface);
      };
      const fit = () => {
        map.autoFit = true;
        schedule(mapSurface);
      };

      drag(canvas, pan);
      on(canvas, 'wheel', (event) => {
        if (!map.origin || canvas !== document.activeElement) return;
        event.preventDefault();
        zoom(event.deltaY < 0 ? 1.28 : 1 / 1.28, event.offsetX, event.offsetY);
      }, { passive: false });
      on(canvas, 'keydown', (event) => {
        const actions = {
          '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6), Home: fit,
          ArrowUp: () => pan(0, 34), ArrowDown: () => pan(0, -34),
          ArrowLeft: () => pan(34, 0), ArrowRight: () => pan(-34, 0),
        };
        if (!Object.hasOwn(actions, event.key)) return;
        event.preventDefault();
        actions[event.key]();
      });
      on(root.querySelector('#map-zoom-in'), 'click', () => zoom(1.6));
      on(root.querySelector('#map-zoom-out'), 'click', () => zoom(1 / 1.6));
      on(root.querySelector('#map-fit'), 'click', fit);
    }

    const orientationSurface = addSurface('orientation-view', (ctx, width, height) =>
      drawOrientation(ctx, width, height, camera, orientation));
    if (orientationSurface) {
      const { canvas } = orientationSurface;
      const orbit = (dx, dy) => {
        camera.azimuth = (camera.azimuth + dx * 0.012) % (2 * Math.PI);
        camera.elevation = clamp(camera.elevation - dy * 0.012, -cameraLimit, cameraLimit);
        schedule(orientationSurface);
      };
      const reset = () => {
        Object.assign(camera, cameraDefault);
        schedule(orientationSurface);
      };
      drag(canvas, orbit);
      on(canvas, 'keydown', (event) => {
        const actions = {
          ArrowUp: () => orbit(0, -14), ArrowDown: () => orbit(0, 14),
          ArrowLeft: () => orbit(-14, 0), ArrowRight: () => orbit(14, 0), Home: reset,
        };
        if (!Object.hasOwn(actions, event.key)) return;
        event.preventDefault();
        actions[event.key]();
      });
      on(root.querySelector('#orientation-reset'), 'click', reset);
    }

    const render = (state = {}) => {
      samples = (state.samples ?? []).filter((sample) => isNumber(sample?.timestamp) &&
        Math.abs(sample.timestamp) <= 8.64e15).sort((first, second) => first.timestamp - second.timestamp);
      orientation = state.orientation ?? null;
      updateTrack(map, state.track);
      surfaces.forEach(schedule);
    };

    return {
      render,
      clear() {
        map.autoFit = true;
        Object.assign(camera, cameraDefault);
        render();
      },
      destroy() {
        controller.abort();
        observer?.disconnect();
        if (frame !== undefined) cancelAnimationFrame(frame);
        pending.clear();
        surfaces.clear();
      },
    };
  }

  window.EdithVisuals = Object.freeze({ createDashboardVisuals });
})();
