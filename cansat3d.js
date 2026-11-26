/* EDITH · Explore CanSat — simplified educational 3D model (Three.js) */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const PARTS = {
  parachute: { name: 'Parachute', text: 'The parachute opens after release and catches the air. This creates drag, which slows the CanSat to a safe, steady speed (about 5 m/s is planned). A slower fall means more time to collect data and a softer landing.', fact: 'Falling 150 m at 5 m/s takes about 30 seconds.' },
  loop: { name: 'Parachute loop', text: 'A strong loop on top of the CanSat holds the parachute cord. It must survive the sudden pull when the parachute opens, so it will be pull-tested before flight.', fact: 'Strength tests are part of our test plan.' },
  antenna: { name: 'Radio antenna', text: 'The antenna sends a small data message to the ground station about once every second using LoRa, a long-range, low-power radio.', fact: 'Radio messages can be affected by how the antenna is pointing.' },
  computer: { name: 'Flight computer', text: 'The "brain" of the CanSat. This small microcontroller board reads every sensor, saves the data, triggers the camera and sends radio messages.', fact: 'It works through simple modes: boot → self-test → armed → descent → landed.' },
  pm: { name: 'Particle sensor', text: 'A small sensor with a tiny fan and laser light that counts particles in the air and reports PM1.0, PM2.5 and PM10.', fact: 'How EDITH uses it will be revealed with our missions. 🔒' },
  baro: { name: 'Barometer', text: 'Measures air pressure. Because pressure drops as you go up, the CanSat uses it to calculate its height at every moment of the fall.', fact: 'Near the ground, pressure falls about 1.2 hPa for every 10 m.' },
  imu: { name: 'Motion sensor', text: 'Measures how the CanSat tilts, swings and spins under the parachute.', fact: 'It has an accelerometer and a gyroscope.' },
  gps: { name: 'GPS antenna', text: 'A flat GPS antenna sits in a window in the wall. It records the real position and time of the CanSat.', fact: 'GPS works with signals from satellites in space.' },
  camera: { name: 'Downward camera', text: 'Looks down through the bottom of the CanSat and saves photos during the fall.', fact: 'Photos are saved on board — they are not sent by radio.' },
  sd: { name: 'Memory card', text: 'Saves all measurements about once per second. If a radio message is lost, the data is still safe here.', fact: 'Rule: a lost packet must never mean lost data.' },
  battery: { name: 'Battery & switch', text: 'The battery sits in a slide-out drawer at the bottom, with an on/off switch nearby. Power regulators feed the computer, sensors and radio.', fact: 'The battery must last for the whole launch window.' },
  vents: { name: 'Air vents', text: 'Small holes around the shell let outside air reach the particle, pressure and humidity sensors — so they measure the real air, not the air inside.', fact: 'Vent design is tested so spinning does not change the sensor readings.' },
  shell: { name: '3D-printed shell', text: 'The can-sized body is 3D-printed in PETG plastic: strong, light and more heat-resistant than PLA. It is made of separate parts for easy assembly and repair.', fact: 'It must fit inside the official CanSat size limit.' }
};

const host = document.getElementById('three');
const loading = document.getElementById('threeLoading');

function init() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x040a16, 8, 22);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(3.6, 2.2, 4.4);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.minDistance = 2.5; controls.maxDistance = 10;
  controls.target.set(0, 0.2, 0);
  controls.autoRotate = true; controls.autoRotateSpeed = 1.2;

  scene.add(new THREE.HemisphereLight(0xbfdcff, 0x0b2a52, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 3); scene.add(key);
  const rim = new THREE.PointLight(0x3a8fd6, 30, 12); rim.position.set(-3, 1, -3); scene.add(rim);

  // floor grid
  const grid = new THREE.GridHelper(14, 28, 0x3a8fd6, 0x12305a);
  grid.position.y = -1.3; grid.material.opacity = .35; grid.material.transparent = true; scene.add(grid);

  // falling-air particles for descent mode (move UP past the CanSat = CanSat moving DOWN)
  const pGeo = new THREE.BufferGeometry(), N = 400, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - .5) * 10; pos[i * 3 + 1] = (Math.random() - .5) * 10; pos[i * 3 + 2] = (Math.random() - .5) * 10; }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const airPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x8ec5f0, size: .03, transparent: true, opacity: 0 }));
  scene.add(airPts);

  const root = new THREE.Group(); scene.add(root);
  const R = 0.5, Hh = 1.82; // radius & height (scaled ~ Ø75.6 × 137.8)
  const navy = 0x0b2a52, blue = 0x3a8fd6, ice = 0xeaf3ff;
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, metalness: .15, ...o });

  // --- Shell ---
  const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xdfeaf7, roughness: .35, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, Hh - .3, 64, 1, true), shellMat);
  const shellEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(R, R, Hh - .3, 24, 1, true)), new THREE.LineBasicMaterial({ color: 0x8ec5f0, transparent: true, opacity: .35 }));
  const shellG = new THREE.Group(); shellG.add(shell, shellEdges);
  // blue band like the logo
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + .005, R + .005, .1, 64, 1, true), mat(blue, { side: THREE.DoubleSide }));
  band.position.y = .2; shellG.add(band);
  // vents ring
  const vents = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const v = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .02, 16), mat(0x050c18));
    v.rotation.z = Math.PI / 2; v.position.set(Math.cos(a) * (R + .005), .38, Math.sin(a) * (R + .005)); v.rotation.y = -a;
    vents.add(v);
  }
  shellG.add(vents);
  root.add(shellG);

  // top cap
  const topCap = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(R + .01, R + .01, .15, 64), mat(navy));
  topCap.add(cap);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(.16, .035, 16, 40, Math.PI), mat(ice));
  loop.position.y = .075; topCap.add(loop);
  const antenna = new THREE.Group();
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.018, .025, .8, 12), mat(0x222831));
  ant.position.y = .4; antenna.add(ant);
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .06, 16), mat(0xc9a75a, { metalness: .8 }));
  antBase.position.y = .1; antenna.add(antBase);
  antenna.position.set(.3, .02, 0); topCap.add(antenna);
  topCap.position.y = Hh / 2 - .075;
  root.add(topCap);

  // bottom cap
  const botCap = new THREE.Group();
  const bcap = new THREE.Mesh(new THREE.CylinderGeometry(R + .01, R + .01, .15, 64), mat(navy));
  botCap.add(bcap);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .04, 24), mat(0x0a0f18, { metalness: .9, roughness: .1 }));
  lens.position.y = -.08; botCap.add(lens);
  botCap.position.y = -Hh / 2 + .075;
  root.add(botCap);

  // internal stack
  const inside = new THREE.Group(); root.add(inside);
  function board(y, color = 0x0d4d3a) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .03, 48), mat(color, { roughness: .6 }));
    b.position.y = y; return b;
  }
  const rods = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; const r = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1.4, 8), mat(0xaab4c0, { metalness: .8 })); r.position.set(Math.cos(a) * .33, 0, Math.sin(a) * .33); rods.add(r); }
  inside.add(rods);

  const groups = {};
  function part(id, obj, y) { const g = new THREE.Group(); g.add(obj); g.position.y = y; g.userData.baseY = y; groups[id] = g; inside.add(g); return g; }

  // computer board (top)
  const compG = new THREE.Group(); compG.add(board(0));
  const chip = new THREE.Mesh(new THREE.BoxGeometry(.32, .05, .18), mat(0x1b1f27)); chip.position.y = .04; compG.add(chip);
  const shield = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, .1), mat(0xc0c8d2, { metalness: .9 })); shield.position.set(.08, .075, 0); compG.add(shield);
  part('computer', compG, .55);
  // radio module on top board
  const radio = new THREE.Mesh(new THREE.BoxGeometry(.16, .04, .16), mat(0x1c3f7a)); radio.position.set(.2, .05, .12);
  compG.add(radio);
  // sensor board (middle): PM sensor, baro, imu
  const senG = new THREE.Group(); senG.add(board(0, 0x123e6e));
  const pmBox = new THREE.Mesh(new THREE.BoxGeometry(.42, .14, .42), mat(0xe9edf2)); pmBox.position.set(0, .1, 0);
  const pmG = new THREE.Group(); pmG.add(pmBox);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .02, 24), mat(0x30363f)); fan.position.set(.1, .18, .1); pmG.add(fan);
  senG.add(pmG);
  part('pm', senG, .12);
  const baro = new THREE.Mesh(new THREE.BoxGeometry(.08, .03, .08), mat(0x7a2e8c)); baro.position.set(-.28, .03, .1);
  const imu = new THREE.Mesh(new THREE.BoxGeometry(.09, .03, .09), mat(0x2e7a5a)); imu.position.set(-.26, .03, -.14);
  senG.add(baro, imu);
  // lower board: sd + battery drawer
  const lowG = new THREE.Group(); lowG.add(board(0, 0x0d4d3a));
  const sd = new THREE.Mesh(new THREE.BoxGeometry(.14, .03, .1), mat(0x2a2f38)); sd.position.set(.2, .04, -.12); lowG.add(sd);
  const sdCard = new THREE.Mesh(new THREE.BoxGeometry(.06, .005, .07), mat(0x3a8fd6)); sdCard.position.set(.2, .06, -.12); lowG.add(sdCard);
  part('lower', lowG, -.3);
  const bat = new THREE.Mesh(new THREE.BoxGeometry(.48, .16, .26), mat(0x2d3640));
  const batLabel = new THREE.Mesh(new THREE.BoxGeometry(.3, .162, .262), mat(blue));
  const batG = new THREE.Group(); batG.add(bat, batLabel);
  part('battery', batG, -.55);
  const camBox = new THREE.Mesh(new THREE.BoxGeometry(.18, .08, .2), mat(0x1b1f27));
  const camG = new THREE.Group(); camG.add(camBox);
  const camLens = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .05, 16), mat(0x050505, { metalness: 1, roughness: .05 })); camLens.position.y = -.06; camG.add(camLens);
  part('camera', camG, -.75);
  // GPS patch in wall
  const gps = new THREE.Mesh(new THREE.BoxGeometry(.26, .26, .03), mat(0xc4a24a, { metalness: .5 }));
  gps.position.set(0, .62 - .3, R - .01);
  shellG.add(gps);

  // parachute (for descent mode)
  const chute = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(1.4, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.6);
  const canopy = new THREE.Mesh(canopyGeo, new THREE.MeshStandardMaterial({ color: blue, side: THREE.DoubleSide, roughness: .7 }));
  canopy.scale.y = .6; chute.add(canopy);
  // panel stripes
  for (let i = 0; i < 8; i++) {
    if (i % 2) continue;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(1.405, 8, 12, i / 8 * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.6), new THREE.MeshStandardMaterial({ color: 0x8ec5f0, side: THREE.DoubleSide, roughness: .7 }));
    seg.scale.y = .6; chute.add(seg);
  }
  const lineMat = new THREE.LineBasicMaterial({ color: 0xdbe7f7, transparent: true, opacity: .7 });
  const rimR = 1.4 * Math.sin(Math.PI / 2.6), rimY = 1.4 * Math.cos(Math.PI / 2.6) * .6;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(Math.cos(a) * rimR, rimY, Math.sin(a) * rimR), new THREE.Vector3(0, -1.3, 0)]);
    chute.add(new THREE.Line(g, lineMat));
  }
  chute.position.y = Hh / 2 + 1.5;
  chute.visible = false;
  root.add(chute);

  // ---- hotspots ----
  const hotspots = [];
  const spriteTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(142,197,240,1)'); g.addColorStop(.5, 'rgba(58,143,214,.5)'); g.addColorStop(1, 'rgba(58,143,214,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  function hotspot(id, parent, offset) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteTex, depthTest: false, transparent: true }));
    s.scale.set(.18, .18, .18); s.position.copy(offset); s.userData.id = id; s.renderOrder = 10;
    parent.add(s); hotspots.push(s); return s;
  }
  hotspot('loop', topCap, new THREE.Vector3(0, .3, 0));
  hotspot('antenna', antenna, new THREE.Vector3(0, .82, 0));
  hotspot('computer', groups.computer, new THREE.Vector3(-.15, .12, .2));
  hotspot('pm', groups.pm, new THREE.Vector3(.1, .25, .1));
  hotspot('baro', groups.pm, new THREE.Vector3(-.28, .1, .1));
  hotspot('imu', groups.pm, new THREE.Vector3(-.26, .1, -.14));
  hotspot('gps', shellG, new THREE.Vector3(0, .32, R + .06));
  hotspot('sd', groups.lower, new THREE.Vector3(.2, .12, -.12));
  hotspot('battery', groups.battery, new THREE.Vector3(0, .14, .15));
  hotspot('camera', groups.camera, new THREE.Vector3(0, -.12, .12));
  hotspot('vents', shellG, new THREE.Vector3(R + .05, .38, 0));
  hotspot('shell', shellG, new THREE.Vector3(-R - .06, -.3, 0));
  const chuteSpot = hotspot('parachute', chute, new THREE.Vector3(0, rimY + .25, 0));
  chuteSpot.visible = false;

  // ---- part list UI ----
  const list = document.getElementById('partList');
  list.innerHTML = Object.entries(PARTS).map(([id, p]) => `<button data-part="${id}">${p.name}</button>`).join('');
  let selected = null;
  function select(id) {
    selected = id;
    const p = PARTS[id];
    document.getElementById('partTitle').textContent = p.name;
    document.getElementById('partText').innerHTML = `${p.text}<div class="part-fact">💡 ${p.fact}</div>`;
    list.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.part === id));
    if (id === 'parachute' && mode !== 'descent') setMode('descent');
    if (['computer', 'pm', 'baro', 'imu', 'sd', 'battery', 'camera'].includes(id) && mode === 'assembled') setMode('exploded');
  }
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(b.dataset.part); });

  // ---- modes ----
  let mode = 'assembled', explode = 0, explodeTarget = 0, chuteK = 0, chuteTarget = 0;
  const tools = document.querySelectorAll('.tool[data-view]');
  function setMode(m) {
    mode = m;
    tools.forEach(t => t.classList.toggle('active', t.dataset.view === m));
    explodeTarget = m === 'exploded' ? 1 : 0;
    chuteTarget = m === 'descent' ? 1 : 0;
    if (m === 'descent') { controls.target.set(0, 1, 0); camera.position.set(4.5, 2.6, 6); }
    else { controls.target.set(0, .2, 0); }
  }
  tools.forEach(t => t.addEventListener('click', () => setMode(t.dataset.view)));
  const autoBtn = document.getElementById('autoRotate');
  autoBtn.classList.add('active');
  autoBtn.addEventListener('click', () => { controls.autoRotate = !controls.autoRotate; autoBtn.classList.toggle('active', controls.autoRotate); });

  // ---- picking ----
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(hotspots.filter(h => h.visible && h.parent.visible), false)[0];
    if (hit) select(hit.object.userData.id);
  });
  renderer.domElement.addEventListener('pointermove', e => {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, camera);
    renderer.domElement.style.cursor = ray.intersectObjects(hotspots.filter(h => h.visible), false).length ? 'pointer' : '';
  });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  // only render while visible
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);

  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), .05);
    explode += (explodeTarget - explode) * .08;
    chuteK += (chuteTarget - chuteK) * .06;
    // exploded view
    const spread = { computer: .55, pm: .25, lower: -.25, battery: -.6, camera: -.95 };
    for (const [id, g] of Object.entries(groups)) g.position.y = g.userData.baseY + spread[id] * explode;
    topCap.position.y = Hh / 2 - .075 + explode * 1.0;
    botCap.position.y = -Hh / 2 + .075 - explode * 1.3;
    shellMat.opacity = .32 - explode * .2;
    rods.visible = explode < .5;
    // descent mode: parachute open, swaying, air rushing UP past it (= falling DOWN)
    chute.visible = chuteK > .02; chuteSpot.visible = chuteK > .5;
    chute.scale.set(.2 + chuteK * .8, .2 + chuteK * .8, .2 + chuteK * .8);
    root.rotation.z = Math.sin(t * 1.3) * .08 * chuteK;
    root.rotation.x = Math.cos(t * 1.1) * .05 * chuteK;
    root.rotation.y += .004 * chuteK;
    airPts.material.opacity = .7 * chuteK;
    const p = pGeo.attributes.position.array;
    for (let i = 0; i < N; i++) { p[i * 3 + 1] += .06 * chuteK; if (p[i * 3 + 1] > 5) p[i * 3 + 1] = -5; }
    pGeo.attributes.position.needsUpdate = true;
    grid.position.y = -1.3 - chuteK * 1.5;
    grid.material.opacity = .35 * (1 - chuteK * .7);
    // hotspot pulse
    const s = .16 + Math.sin(t * 3) * .03;
    hotspots.forEach(h => { const k = h.userData.id === selected ? 1.6 : 1; h.scale.set(s * k, s * k, s * k); });
    controls.update();
    renderer.render(scene, camera);
  }
  tick();
  loading.style.display = 'none';
}

try { init(); }
catch (e) { console.error(e); loading.textContent = '3D view is not available on this device. Use the part list to explore.'; }
