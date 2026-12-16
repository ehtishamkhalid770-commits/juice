// Berrio — procedural 3D strawberries (Three.js). No external model files needed.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- shape of a strawberry: unit sphere direction -> berry surface ---------- */
function berryPoint(x, y, z, out) {
  const u = (y + 1) / 2;
  const taper = 0.40 + 0.60 * Math.pow(u, 0.62);
  let px = x * taper, pz = z * taper, py = y * 1.1;
  const r2 = x * x + z * z;
  if (y > 0) py -= 0.17 * Math.exp(-r2 / 0.04) * y;        // dimple where the leaves sit
  out.set(px, py, pz);
  return out;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
function berryNormal(dir, outN, outP) {
  const e = 0.01;
  const t1 = Math.abs(dir.y) > 0.99 ? _a.set(1, 0, 0) : _a.set(0, 1, 0).cross(dir).normalize();
  const t2 = _b.copy(dir).cross(t1).normalize();
  const p0 = berryPoint(dir.x, dir.y, dir.z, outP || _c);
  const d1 = _d.copy(dir).addScaledVector(t1, e).normalize();
  const p1 = berryPoint(d1.x, d1.y, d1.z, new THREE.Vector3());
  const d2 = _d.copy(dir).addScaledVector(t2, e).normalize();
  const p2 = berryPoint(d2.x, d2.y, d2.z, new THREE.Vector3());
  outN.copy(p1.sub(p0)).cross(p2.sub(p0)).normalize();
  if (outN.dot(p0) < 0) outN.negate();
  return outN;
}

/* ---------- build one berry (shared geometry & materials) ---------- */
export function buildBerry(low = false) {
  const group = new THREE.Group();

  // body
  const geo = new THREE.SphereGeometry(1, low ? 36 : 64, low ? 28 : 48);
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const cTip = new THREE.Color('#ff7c88'), cMid = new THREE.Color('#e3192f'), cTop = new THREE.Color('#9e0c22'), c = new THREE.Color();
  const dir = new THREE.Vector3(), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    dir.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    berryNormal(dir, n, p);
    pos.setXYZ(i, p.x, p.y, p.z);
    nor.setXYZ(i, n.x, n.y, n.z);
    const u = (dir.y + 1) / 2;
    if (u < 0.5) c.copy(cTip).lerp(cMid, smooth(0, 0.5, u)); else c.copy(cMid).lerp(cTop, smooth(0.55, 1, u));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bodyMat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.22, sheen: 0.2, sheenColor: new THREE.Color('#ff6f80') });
  const body = new THREE.Mesh(geo, bodyMat);
  group.add(body);

  // seeds (+ little dark pits underneath)
  const N = low ? 110 : 210, seedList = [];
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const y = lerp(0.9, -0.97, (i + 0.5) / N);
    const r = Math.sqrt(1 - y * y), th = i * 2.399963;
    seedList.push(new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r));
  }
  const seeds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, low ? 5 : 10, low ? 4 : 8), new THREE.MeshStandardMaterial({ color: '#ffd978', roughness: 0.45 }), N);
  const pits = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#6b0618', roughness: 0.9 }), N);
  const m = new THREE.Matrix4(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), tn = new THREE.Vector3(), yy = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  seedList.forEach((d, i) => {
    berryNormal(d, n, p);
    q1.setFromUnitVectors(Z, n);
    tn.copy(down).addScaledVector(n, -down.dot(n)).normalize();
    yy.copy(Y).applyQuaternion(q1);
    const ang = Math.atan2(new THREE.Vector3().crossVectors(yy, tn).dot(n), yy.dot(tn));
    q2.setFromAxisAngle(n, ang);
    const q = q2.multiply(q1);
    ps.copy(p).addScaledVector(n, 0.004);
    m.compose(ps, q, low ? sc.set(0.04, 0.066, 0.026) : sc.set(0.026, 0.045, 0.018)); seeds.setMatrixAt(i, m);
    ps.copy(p).addScaledVector(n, -0.006);
    m.compose(ps, q, sc.set(0.042, 0.066, 0.024)); pits.setMatrixAt(i, m);
  });
  if (!low) group.add(pits);
  group.add(seeds);

  // leaves (calyx) — one merged custom geometry
  const leafCount = 9, SEG_T = 10, SEG_S = 4;
  const lp = [], ln = [], lc = [], li = [];
  const g1 = new THREE.Color('#2a7336'), g2 = new THREE.Color('#5fc35f');
  for (let k = 0; k < leafCount; k++) {
    const a = k / leafCount * Math.PI * 2 + (k % 2) * 0.12;
    const L = 0.62 + (k % 3) * 0.08, W = 0.17 + (k % 2) * 0.03;
    const base = lp.length / 3;
    for (let ti = 0; ti <= SEG_T; ti++) {
      const t = ti / SEG_T;
      const r = 0.04 + t * L;
      const y = 0.99 + 0.09 * Math.sin(t * 2.2) - 0.46 * t * t;
      const w = W * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - 0.25 * t);
      for (let si = 0; si <= SEG_S; si++) {
        const s = si / SEG_S * 2 - 1;
        const cup = Math.abs(s) * w * 0.35;
        const px = Math.cos(a) * r - Math.sin(a) * s * w;
        const pz = Math.sin(a) * r + Math.cos(a) * s * w;
        lp.push(px, y + cup, pz);
        ln.push(0, 1, 0);
        c.copy(g1).lerp(g2, t); lc.push(c.r, c.g, c.b);
      }
    }
    for (let ti = 0; ti < SEG_T; ti++) for (let si = 0; si < SEG_S; si++) {
      const i0 = base + ti * (SEG_S + 1) + si, i1 = i0 + 1, i2 = i0 + SEG_S + 1, i3 = i2 + 1;
      li.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  lgeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3));
  lgeo.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  lgeo.setIndex(li); lgeo.computeVertexNormals();
  const leaves = new THREE.Mesh(lgeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
  group.add(leaves);

  // stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#3f8f3f', roughness: 0.6 }));
  stem.position.set(0.02, 1.12, 0); stem.rotation.z = -0.25;
  group.add(stem);

  group.userData.parts = { body, seeds, pits, leaves, stem };
  return group;
}

/* ---------- soft studio environment for glossy reflections ---------- */
function makeEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0xffd9de, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, v) => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); mat.color.setRGB(v, v, v);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z); mesh.lookAt(0, 0, 0); s.add(mesh);
  };
  panel(14, 8, -8, 9, 8, 7); panel(6, 14, 11, 2, 4, 4); panel(18, 5, 0, -10, 6, 2.5); panel(8, 8, 0, 12, -8, 3);
  const rt = pm.fromScene(s, 0.03); pm.dispose();
  return rt.texture;
}

function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.8;
  r.setClearColor(0x000000, 0);
  return r;
}

/* =====================================================================
   Page-wide backdrop: berries & juice drops float, spin and pop out as you scroll
   ===================================================================== */
export function initBackdrop(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-400, 700, 900); scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xff9aa8, 0.45));

  const FOV = 30;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 50, 8000);
  let W = 1, H = 1, camZ = 1000, docH = 4000;

  const template = buildBerry(true);
  const root = new THREE.Group(); scene.add(root);
  let items = [];

  // droplets
  const DN = 80;
  const dropGeo = new THREE.SphereGeometry(1, 18, 14);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, DN);
  drops.frustumCulled = false; scene.add(drops);
  let dropData = [];

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camZ = (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.position.z = camZ; camera.updateProjectionMatrix();
  }

  function layout(newDocH) {
    docH = newDocH;
    items.forEach(it => root.remove(it.g)); items = [];
    const R = rng(11), mobile = W < 760, heroH = Math.min(docH, 6.2 * H);
    const count = Math.round(heroH / (mobile ? 1500 : 1000) + (docH - heroH) / (mobile ? 640 : 430));
    for (let i = 0; i < count; i++) {
      const g = template.clone(true);
      const inHero = false;
      // spread over document; hero zone is sparser
      let t = (i + 0.5) / count;
      const docY = t * docH + (R() - 0.5) * 200;
      const side = (docY < H * 1.3) ? -1 : (i % 2 ? 1 : -1);
      const z = lerp(-260, 420, R());
      const edge = mobile ? lerp(0.62, 1.02, R()) : lerp(0.66, 1.02, R());
      const size = (mobile ? lerp(26, 46, R()) : lerp(44, 92, R()));
      g.scale.setScalar(0);
      g.rotation.set(R() * 6, R() * 6, R() * 6);
      root.add(g);
      items.push({ g, docY, x: side * edge * W / 2, z, size, phase: R() * 6.28, bob: lerp(8, 22, R()), bobS: lerp(0.6, 1.4, R()), spin: lerp(0.15, 0.5, R()) * (R() > .5 ? 1 : -1), tilt: R() * 0.8, t0: null, delay: R() * 0.25 });
    }
    // droplets
    const D = rng(5), cols = ['#e5283c', '#fff6f6', '#ff8da1', '#e5283c'];
    dropData = [];
    for (let i = 0; i < DN; i++) {
      const side = D() > 0.5 ? 1 : -1;
      dropData.push({ docY: D() * docH, x: side * lerp(0.35, 1.0, D()) * W / 2, z: lerp(-200, 380, D()), s: lerp(4, mobile ? 9 : 13, D()), ph: D() * 6.28, sp: lerp(0.4, 1.2, D()) });
      drops.setColorAt(i, new THREE.Color(cols[i % cols.length]));
    }
    drops.instanceColor.needsUpdate = true;
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  let prevY = 0, vel = 0, mx = 0, my = 0, smx = 0, smy = 0;

  function update(scrollY, time, dt, mouse) {
    vel = lerp(vel, (scrollY - prevY) / Math.max(dt, 0.001), 0.12); prevY = scrollY;
    smx = lerp(smx, mouse.x, 0.05); smy = lerp(smy, mouse.y, 0.05);
    camera.position.y = -(scrollY + H / 2);
    camera.position.x = smx * 18;
    for (const it of items) {
      const sy = it.docY - scrollY;
      const vis = sy > -260 && sy < H + 260;
      it.g.visible = vis;
      if (!vis) continue;
      if (it.t0 === null && sy < H * 0.92) it.t0 = time;
      const age = it.t0 === null ? -1 : time - it.t0 - it.delay;
      const pop = age < 0 ? 0 : elastic(clamp(age / 1.2, 0, 1));
      it.g.scale.setScalar(Math.max(0.0001, it.size * pop));
      const bob = Math.sin(time * it.bobS + it.phase) * it.bob;
      it.g.position.set(it.x + Math.sin(time * 0.4 + it.phase) * 12 + smx * it.z * 0.05, -it.docY + bob, it.z);
      it.g.rotation.y += (it.spin * dt) + vel * 0.00045 * Math.sign(it.spin);
      it.g.rotation.x = lerp(it.g.rotation.x, it.tilt - 0.3 + smy * 0.35, 0.05);
      it.g.rotation.z = Math.sin(time * 0.5 + it.phase) * 0.25;
    }
    for (let i = 0; i < DN; i++) {
      const d = dropData[i];
      const sy = d.docY - scrollY;
      if (sy < -80 || sy > H + 80) { s3.set(0, 0, 0); m4.compose(v3.set(0, 0, 0), q.identity(), s3); drops.setMatrixAt(i, m4); continue; }
      const y = -d.docY + Math.sin(time * d.sp + d.ph) * 18 - vel * 0.02 * (d.z > 0 ? 1 : 0.4);
      const sc = d.s * (1 + 0.15 * Math.sin(time * 2 + d.ph));
      m4.compose(v3.set(d.x + Math.cos(time * d.sp * 0.7 + d.ph) * 16, y, d.z), q.identity(), s3.set(sc, sc * (1 + Math.min(Math.abs(vel) * 0.0006, 0.6)), sc));
      drops.setMatrixAt(i, m4);
    }
    drops.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  resize();
  return { update, resize, layout, dispose() { renderer.dispose(); } };
}

/* =====================================================================
   Anatomy: one big berry that rotates with scroll and opens up
   ===================================================================== */
export function initAnatomy(canvas) {
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  scene.environment = makeEnv(renderer);
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(-3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8da1, 1.2); rim.position.set(5, 1, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffa0ae, 0.4));
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  const berry = buildBerry(); const holder = new THREE.Group(); holder.add(berry); scene.add(holder);
  const parts = berry.userData.parts;

  // orbiting juice drops
  const orb = new THREE.Group(); scene.add(orb);
  const R = rng(3), dm = [new THREE.MeshPhysicalMaterial({ color: '#e5283c', roughness: .12, clearcoat: 1 }), new THREE.MeshPhysicalMaterial({ color: '#fff4f4', roughness: .12, clearcoat: 1 }), new THREE.MeshPhysicalMaterial({ color: '#ff8da1', roughness: .12, clearcoat: 1 })];
  const dg = new THREE.SphereGeometry(1, 20, 16), orbs = [];
  for (let i = 0; i < 22; i++) {
    const mesh = new THREE.Mesh(dg, dm[i % 3]); const s = lerp(0.05, 0.15, R()); mesh.scale.setScalar(s);
    orb.add(mesh); orbs.push({ mesh, a: R() * 6.28, r: lerp(1.7, 2.5, R()), y: lerp(-1.2, 1.3, R()), sp: lerp(0.15, 0.5, R()) * (R() > .5 ? 1 : -1) });
  }

  let w = 1, h = 1;
  function resize() {
    const r = canvas.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const fit = 7.0 * Math.max(1, 0.95 / camera.aspect * 0.9);
    camera.position.set(0, 0.1, fit); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  }
  const rotX = [0.75, 0.05, -0.25, 0.2];
  function update(p, time, mouse) {
    const seg = clamp(p, 0, 0.999) * 3, i = Math.floor(seg), f = smooth(0, 1, seg - i);
    const tx = lerp(rotX[i], rotX[Math.min(3, i + 1)], f);
    holder.rotation.y = p * Math.PI * 2.4 + 0.5 + mouse.x * 0.25;
    holder.rotation.x = tx + mouse.y * 0.15;
    const lift = smooth(0.0, 0.18, p) * (1 - smooth(0.2, 0.34, p)) * 0.55;   // leaves float up when the leaves step is active
    parts.leaves.position.y = lift; parts.stem.position.y = 1.12 + lift;
    const spread = smooth(0.2, 0.36, p) * (1 - smooth(0.52, 0.7, p));          // seeds pop outward on the seeds step
    parts.seeds.scale.setScalar(1 + spread * 0.12);
    holder.scale.setScalar(1 + smooth(0.52, 0.75, p) * 0.1);
    holder.position.y = Math.sin(time * 1.1) * 0.06;
    orbs.forEach(o => { o.a += o.sp * 0.016; o.mesh.position.set(Math.cos(o.a) * o.r, o.y + Math.sin(time * o.sp * 3 + o.a) * .15, Math.sin(o.a) * o.r); });
    orb.rotation.z = 0.25;
    renderer.render(scene, camera);
  }
  resize();
  return { update, resize };
}
