import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const $ = (id) => document.getElementById(id);
const SUF = /^(.*)\.([a-z0-9]{1,4})$/;
const base = (n) => { const m = SUF.exec(n || ''); return m ? m[1] : (n || ''); };
const suffix = (n) => { const m = SUF.exec(n || ''); return m ? m[2] : ''; };
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COLORS = { 1: '#e8dcc0', 3: '#9fc6e0', 4: '#c4574e', 5: '#d24a4a', 6: '#8bbf6a', 7: '#e6c34a', 8: '#c98fb5', 9: '#b0b0b0' };

const S = {
  systems: [], names: {}, where: {}, labels: [], defsAr: null, defsEn: null,
  groups: {}, loading: {}, byKey: new Map(), hidden: new Set(), selected: null, landmarks: null,
};

// ---------- three.js setup ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x1d2126);
$('view').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.005, 50);
camera.position.set(0, 1.0, 3.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.zoomSpeed = 1.2;
scene.add(new THREE.HemisphereLight(0xffffff, 0x50555c, 1.4));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(1, 2, 3);
camera.add(key);
scene.add(camera);

let needsRender = true;
const requestRender = () => { needsRender = true; };
controls.addEventListener('change', requestRender);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  viewOffset();
});
let anim = null;
function loop(t) {
  requestAnimationFrame(loop);
  if (anim) {
    const k = Math.min(1, (t - anim.t0) / 450), e = k * (2 - k);
    camera.position.lerpVectors(anim.p0, anim.p1, e);
    controls.target.lerpVectors(anim.c0, anim.c1, e);
    if (k >= 1) anim = null;
    needsRender = true;
  }
  if (controls.update()) needsRender = true;
  if (needsRender) { renderer.render(scene, camera); needsRender = false; }
}
requestAnimationFrame(loop);

function flyTo(box) {
  const c = box.getCenter(new THREE.Vector3());
  const r = Math.max(box.getSize(new THREE.Vector3()).length() / 2, 0.02);
  const dist = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.15;
  const dir = camera.position.clone().sub(controls.target).normalize();
  anim = { t0: performance.now(), p0: camera.position.clone(), c0: controls.target.clone(),
           p1: c.clone().add(dir.multiplyScalar(dist)), c1: c };
}

// ---------- data ----------
const status = (t) => { $('status').textContent = t || ''; };
async function getJSON(p) { const r = await fetch(p); if (!r.ok) throw new Error(p); return r.json(); }

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const matCache = new Map();
const WHITE = new THREE.Color(1, 1, 1);
function lightMaterial(m, sys) {
  const id = m.uuid + ':' + sys;
  if (!matCache.has(id)) {
    let color = m.color ? m.color.clone() : new THREE.Color(0xdddddd);
    let opacity = m.opacity ?? 1, transparent = m.transparent && opacity < 1;
    // Z-Anatomy colours muscles in its own shader nodes, which glTF does not carry
    if (sys !== 1 && color.equals(WHITE)) color = new THREE.Color(0xb3483f);
    if (/^Fascia/.test(m.name)) { opacity = 0.3; transparent = true; }
    matCache.set(id, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent, opacity,
      depthWrite: !transparent }));
  }
  return matCache.get(id);
}

function loadSystem(n) {
  if (S.groups[n]) return Promise.resolve(S.groups[n]);
  if (S.loading[n]) return S.loading[n];
  setSysState(n, 'جارٍ التحميل…');
  S.loading[n] = new Promise((resolve, reject) => {
    loader.load(`models/s${n}.glb`, (g) => {
      const grp = g.scene;
      grp.traverse((o) => {
        if (!o.isMesh) return;
        let p = o, dn = null, nm = o.name;
        while (p && !dn) { if (p.userData && p.userData.dn) { dn = p.userData.dn; nm = p.name; } p = p.parent; }
        const k = base(dn || nm);
        o.userData.key = k; o.userData.sys = n; o.userData.side = suffix(nm);
        o.material = lightMaterial(o.material, n);
        o.userData.mat = o.material;
        if (!S.byKey.has(k)) S.byKey.set(k, []);
        S.byKey.get(k).push(o);
        if (S.hidden.has(k)) o.visible = false;
      });
      scene.add(grp);
      S.groups[n] = grp;
      setSysState(n, '');
      requestRender();
      resolve(grp);
    }, (e) => { if (e.total) setSysState(n, Math.round(e.loaded / e.total * 100) + '%'); },
    (err) => { setSysState(n, 'خطأ'); reject(err); });
  });
  return S.loading[n];
}

function setLandmarks(on) {
  if (on && !S.landmarks) {
    const geo = new THREE.SphereGeometry(0.0035, 10, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffd34d });
    const im = new THREE.InstancedMesh(geo, mat, S.labels.length);
    const m = new THREE.Matrix4();
    S.labels.forEach((l, i) => { m.makeTranslation(l.p[0], l.p[1], l.p[2]); im.setMatrixAt(i, m); });
    im.userData.isLandmarks = true;
    S.landmarks = im;
    scene.add(im);
  }
  if (S.landmarks) S.landmarks.visible = on;
  $('landmarks').checked = on;
  requestRender();
}

// ---------- drawer ----------
function setSysState(n, t) { const el = document.querySelector(`#systems [data-n="${n}"] .st`); if (el) el.textContent = t; }
function buildDrawer() {
  const ul = $('systems');
  for (const s of S.systems) {
    const li = document.createElement('li');
    li.dataset.n = s.n;
    li.innerHTML = `<input type="checkbox" ${s.on ? 'checked' : ''}><span class="sw" style="background:${COLORS[s.n] || '#888'}"></span><span>${esc(s.ar)}</span><span class="st"></span>`;
    li.querySelector('input').addEventListener('change', async (e) => {
      if (e.target.checked) { const g = await loadSystem(s.n); g.visible = true; }
      else if (S.groups[s.n]) S.groups[s.n].visible = false;
      requestRender();
    });
    ul.appendChild(li);
  }
  $('landmarks').addEventListener('change', (e) => setLandmarks(e.target.checked));
  $('showEn').addEventListener('change', (e) => document.body.classList.toggle('noen', !e.target.checked));
  $('showAll').addEventListener('click', showAll);
  $('menuBtn').addEventListener('click', () => { $('drawer').hidden = !$('drawer').hidden; });
}

function sysChecked(n, on) {
  const cb = document.querySelector(`#systems [data-n="${n}"] input`);
  if (cb) cb.checked = on;
}

// ---------- selection ----------
function clearHighlight() {
  if (S.selected && S.selected.meshes) for (const o of S.selected.meshes) o.material = o.userData.mat;
}
const HL = new THREE.MeshLambertMaterial({ color: 0x4fb3a9, emissive: 0x1f6f68, side: THREE.DoubleSide });
const pin = new THREE.Mesh(new THREE.SphereGeometry(0.006, 16, 12), new THREE.MeshBasicMaterial({ color: 0x4fb3a9, depthTest: false }));
pin.renderOrder = 10; pin.visible = false; scene.add(pin);

async function select(k, opts = {}) {
  clearHighlight();
  const meshes = S.byKey.get(k) || [];
  const li = S.labels.findIndex((l) => l.name === k);
  S.selected = { key: k, meshes, label: li >= 0 ? S.labels[li] : null };
  for (const o of meshes) o.material = HL;
  pin.visible = !!S.selected.label && !meshes.length;
  if (pin.visible) pin.position.set(...S.selected.label.p);
  await showSheet(k);
  if (opts.focus) focusSelected();
  requestRender();
}

function selectionBox() {
  const box = new THREE.Box3();
  const meshes = (S.selected.meshes || []).filter((o) => o.visible && o.parent.visible);
  for (const o of meshes) box.expandByObject(o);
  if (box.isEmpty() && S.selected.label) {
    const p = new THREE.Vector3(...S.selected.label.p);
    box.setFromCenterAndSize(p, new THREE.Vector3(0.22, 0.22, 0.22));
  }
  return box;
}
function focusSelected() { if (!S.selected) return; const b = selectionBox(); if (!b.isEmpty()) flyTo(b); }

function hideSelected() {
  if (!S.selected) return;
  S.hidden.add(S.selected.key);
  for (const o of S.selected.meshes) o.visible = false;
  closeSheet();
}
function isolateSelected() {
  if (!S.selected) return;
  for (const [k, list] of S.byKey) if (k !== S.selected.key) { S.hidden.add(k); for (const o of list) o.visible = false; }
  focusSelected();
  requestRender();
}
function showAll() {
  S.hidden.clear();
  for (const list of S.byKey.values()) for (const o of list) o.visible = true;
  requestRender();
}

// ---------- info sheet ----------
const SIDE = { r: 'الجانب الأيمن', l: 'الجانب الأيسر' };
async function ensureDefs() {
  if (!S.defsAr) [S.defsAr, S.defsEn] = await Promise.all([getJSON('data/defs_ar.json'), getJSON('data/defs_en.json')]);
}
function formatDef(text, title, ltr) {
  const out = [];
  const lines = text.split('\n');
  let first = true;
  for (let raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (first) { first = false; if (line === title || line.toUpperCase() === line) continue; }
    const h = /^=+\s*(.*?)\s*=+$/.exec(line);
    if (h) { out.push(`<h4>${esc(h[1])}</h4>`); continue; }
    if (/^https?:\/\//.test(line)) { out.push(`<p class="src">${esc(line)}</p>`); continue; }
    out.push(`<p>${esc(line.replace(/^-\s*/, '• '))}</p>`);
  }
  return ltr ? `<div class="ltr">${out.join('')}</div>` : out.join('');
}
async function showSheet(k) {
  const n = S.names[k] || { ar: '', en: k };
  $('arName').textContent = n.ar || n.en;
  $('enName').textContent = n.ar ? n.en : '';
  const sel = S.selected, meta = [];
  const side = sel.meshes.length === 1 ? SIDE[(sel.meshes[0].userData.side || '').slice(-1)] : '';
  if (side) meta.push(side);
  const sys = (S.where[k] || []).filter((x) => x !== 'L').map((x) => (S.systems.find((s) => s.n === x) || {}).ar).filter(Boolean);
  if (sys.length) meta.push(sys.join('، '));
  if (sel.label && !sel.meshes.length) meta.push('معلم على العظم');
  $('meta').textContent = meta.join(' · ');
  $('def').innerHTML = '<p class="small">…</p>';
  $('sheet').hidden = false;
  $('drawer').hidden = true;
  viewOffset();
  await ensureDefs();
  if (S.selected !== sel) return;
  if (S.defsAr[k]) $('def').innerHTML = formatDef(S.defsAr[k], n.ar, false);
  else if (S.defsEn[k]) $('def').innerHTML = '<p class="note">لم يُترجم هذا التعريف بعد؛ النص الأصلي بالإنجليزية:</p>' + formatDef(S.defsEn[k], n.en, true);
  else $('def').innerHTML = '<p class="small">لا يوجد تعريف لهذه البنية.</p>';
}
function viewOffset() {  // keep the picked part above the info sheet
  if ($('sheet').hidden) camera.clearViewOffset();
  else camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.22, innerWidth, innerHeight);
  requestRender();
}
function closeSheet() { clearHighlight(); pin.visible = false; S.selected = null; $('sheet').hidden = true; viewOffset(); }

// ---------- picking ----------
const ray = new THREE.Raycaster();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 600) return;
  const v = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(v, camera);
  const targets = Object.values(S.groups).filter((g) => g.visible);
  if (S.landmarks && S.landmarks.visible) targets.push(S.landmarks);
  const hits = ray.intersectObjects(targets, true).filter((h) => h.object.visible && (h.object.userData.isLandmarks || h.object.parent.visible));
  if (!hits.length) { closeSheet(); return; }
  const lm = hits.find((h) => h.object.userData.isLandmarks);
  const h = lm && lm.distance - hits[0].distance < 0.01 ? lm : hits[0];
  if (h.object.userData.isLandmarks) select(S.labels[h.instanceId].name);
  else select(h.object.userData.key);
});

// ---------- search ----------
const norm = (s) => (s || '').toLowerCase().replace(/[ً-ْـ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[()]/g, '').trim();
let index = [];
function buildIndex() { index = Object.entries(S.names).map(([k, n]) => [k, norm(n.ar), norm(n.en)]); }
function runSearch(q) {
  const ul = $('results');
  q = norm(q);
  if (q.length < 2) { ul.hidden = true; return; }
  const res = [];
  for (const [k, a, e] of index) {
    const i = Math.min(...[a.indexOf(q), e.indexOf(q)].filter((x) => x >= 0).concat(99));
    if (i < 99) res.push([i, a.length || e.length, k]);
  }
  res.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  ul.innerHTML = res.slice(0, 40).map(([, , k]) => {
    const n = S.names[k];
    return `<li data-k="${esc(k)}"><div>${esc(n.ar || n.en)}</div>${n.ar ? `<div class="en">${esc(n.en)}</div>` : ''}</li>`;
  }).join('') || '<li class="small">لا نتائج</li>';
  ul.hidden = false;
}
$('search').addEventListener('input', (e) => runSearch(e.target.value));
$('results').addEventListener('click', async (e) => {
  const li = e.target.closest('li[data-k]');
  if (!li) return;
  const k = li.dataset.k;
  $('results').hidden = true;
  $('search').blur();
  const w = S.where[k] || [];
  const onlyLandmark = w.length === 1 && w[0] === 'L';
  for (const n of w) {
    if (n === 'L') { if (onlyLandmark) setLandmarks(true); }
    else { const g = await loadSystem(n); g.visible = true; sysChecked(n, true); }
  }
  if (S.hidden.has(k)) { S.hidden.delete(k); for (const o of S.byKey.get(k) || []) o.visible = true; }
  select(k, { focus: true });
});

// ---------- buttons, back key ----------
$('closeSheet').addEventListener('click', closeSheet);
$('focusBtn').addEventListener('click', focusSelected);
$('hideBtn').addEventListener('click', hideSelected);
$('isolateBtn').addEventListener('click', isolateSelected);
$('homeBtn').addEventListener('click', () => { const g = S.groups[1]; if (g) flyTo(new THREE.Box3().setFromObject(g)); });
document.querySelector('#sheet .grip').addEventListener('click', () => $('sheet').classList.toggle('big'));
window.appBack = () => {  // called by the Android back button; true = handled
  if (!$('results').hidden) { $('results').hidden = true; return true; }
  if (!$('drawer').hidden) { $('drawer').hidden = true; return true; }
  if (!$('sheet').hidden) { closeSheet(); return true; }
  return false;
};

// ---------- start ----------
(async () => {
  try {
    status('جارٍ التحميل…');
    [S.systems, S.names, S.where, S.labels] = await Promise.all(
      ['data/systems.json', 'data/names.json', 'data/where.json', 'data/labels_s1.json'].map(getJSON));
    buildDrawer();
    buildIndex();
    const g = await loadSystem(1);
    flyTo(new THREE.Box3().setFromObject(g));
    status('');
  } catch (err) {
    status('تعذّر التحميل: ' + err.message);
    console.error(err);
  }
})();
