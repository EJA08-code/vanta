// Draws any moment of the film into a canvas. Each frame is the average of many sub-frames, each with its own
// time, lens position and pixel offset, which gives real motion blur, depth of field and anti-aliasing.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from './timeline.js';
import * as S from './shaders.js';
import { drawOverlay, drawMark } from './overlay.js';
const { V, clamp, lerp, ramp, smooth, inOut, settle } = T;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });

const INK = ['chased it', 'too early', 'why did I exit?', 'moved my stop', 'size down', 'same mistake', 'be patient', 'wait for the close', 'no plan', 'felt rushed', 'good read, bad entry', 'news at 10:00', 'took it anyway', 'should have waited', 'next time...', 'again?'];
const STAMP = ['09:42', '10:12:07', '09:31', 'Oct 14', '14:05', '11:58:30', 'Tue 09:47', '15:59'];
async function atlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2560; const g = c.getContext('2d'), r = rng(5), cells = { paper: [], ink: [], stamp: [], line: [] };
  const cell = i => ({ x: (i % 4) * 512, y: Math.floor(i / 4) * 256 }); let n = 0; const uv = ({ x, y }) => [x / 2048, 1 - (y + 256) / 2560, .25, .1];
  const hand = i => ['Hand1', 'Hand2', 'Hand3'][i % 3];
  const write = (s, i, x, y, col, max) => { let z = [74, 92, 78][i % 3]; g.font = `${z}px ${hand(i)}`; while (g.measureText(s).width > max) g.font = `${z -= 3}px ${hand(i)}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); return g.measureText(s).width; };
  INK.forEach((s, i) => { const q = cell(n++); cells.paper.push(uv(q)); g.save(); g.translate(q.x, q.y); g.beginPath(); const e = 26, pts = []; for (let k = 0; k <= 12; k++) pts.push([e + (460) * k / 12, e + r() * 5]); for (let k = 0; k <= 6; k++) pts.push([486 - r() * 5, e + 204 * k / 6]); for (let k = 12; k >= 0; k--) pts.push([e + 460 * k / 12, 230 - r() * 12]); for (let k = 6; k >= 0; k--) pts.push([e + r() * 5, e + 204 * k / 6]);
    pts.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); const G = g.createLinearGradient(0, 0, 512, 256); G.addColorStop(0, '#EDE4D0'); G.addColorStop(1, '#D8CCB2'); g.fillStyle = G; g.fill(); g.clip(); g.strokeStyle = 'rgba(60,50,35,.13)'; g.lineWidth = 2; for (let y = 72; y < 230; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    const w = write(s, i, 256, 126, '#1b1814', 400); if (i % 4 === 1) { g.strokeStyle = '#1b1814'; g.lineWidth = 4; g.beginPath(); g.moveTo(256 - w / 2, 168); g.quadraticCurveTo(256, 178, 256 + w / 2, 164); g.stroke(); } g.restore(); });
  INK.forEach((s, i) => { const q = cell(n++); cells.ink.push(uv(q)); g.save(); g.translate(q.x, q.y); const w = write(s, i + 1, 256, 128, '#EFE6D4', 430); if (i % 5 === 2) { g.strokeStyle = '#EFE6D4'; g.lineWidth = 4; g.beginPath(); g.moveTo(256 - w / 2, 130); g.lineTo(256 + w / 2, 122); g.stroke(); } g.restore(); });
  STAMP.forEach(s => { const q = cell(n++); cells.stamp.push(uv(q)); g.font = '500 84px VUI'; g.letterSpacing = '-3px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#EFE6D4'; let z = 84; while (g.measureText(s).width > 420) g.font = `500 ${z -= 4}px VUI`; g.fillText(s, q.x + 256, q.y + 130); }); g.letterSpacing = '0px';
  return { tex: tex(c), cells };
}
function tex(img, aniso = 1) { const t = new THREE.Texture(img); t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t; }
const PAD = .06;
function padded(img) { const c = document.createElement('canvas'); c.width = Math.round(img.width / (1 - 2 * PAD)); c.height = Math.round(img.height / (1 - 2 * PAD)); c.getContext('2d').drawImage(img, (c.width - img.width) / 2, (c.height - img.height) / 2); return c; }

export async function createFilm(canvas, { format: f, base, quality = 1 }) {
  const url = p => base + p, W = canvas.width, H = canvas.height;
  for (const [n, p] of [['VUI', 'inter'], ['Hand1', 'hand1'], ['Hand2', 'hand2'], ['Hand3', 'hand3']]) { const ff = new FontFace(n, `url(${url(`fonts/${p}.woff2`)})`, n === 'VUI' ? { weight: '100 900' } : {}); await ff.load(); document.fonts.add(ff); }
  const L = await (await fetch(url('layers/layers.json'))).json();
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0, 1);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, .04, 400), r = rng(20261);
  const common = { uHero: { value: V(0, 0, 0) }, uCam: { value: V(0, 0, 0) }, uHeroI: { value: 1 }, uFocus: { value: 5 }, uBlur: { value: 0 }, uCut: { value: 0 } };
  const mat = (v, fr, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: fr, uniforms: { ...common, ...u }, ...o });
  const PM = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };

  /* hero: two halves, two wicks, a hot core that only shows while it is open */
  const tag = (g, p) => { g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(p), 1)); return g.index ? g.toNonIndexed() : g; };
  const half = s => tag(new RoundedBoxGeometry(.42, .5, .42, 5, .034).translate(0, s * .25, 0), s), wick = s => tag(new THREE.CylinderGeometry(.021, .021, .3, 20, 1).translate(0, s * .65, 0), s * 2);
  const hu = { uM: { value: new THREE.Matrix4() }, uMi: { value: new THREE.Matrix4() }, uGap: { value: 0 }, uGlow: { value: 1 }, uFlash: { value: 0 }, uFlat: { value: 0 }, uTime: { value: 0 }, uSink: { value: 1 }, uMacro: { value: 1 } };
  const heroMesh = new THREE.Mesh(mergeGeometries([half(1), half(-1), wick(1), wick(-1), tag(new THREE.CylinderGeometry(.085, .085, .3, 24, 1), 0)]), mat(S.heroV, S.heroF, hu)); heroMesh.frustumCulled = false; heroMesh.renderOrder = -10; scene.add(heroMesh);

  /* ---- chaos ---- */
  const { tex: atlasTex, cells } = await atlas(); const paths = []; for (let i = 0; i <= 300; i++) paths.push(T.along(T.LEN * i / 300));
  const clear = (p, m) => paths.every(q => q.distanceToSquared(p) > m * m);
  const around = (s, rad, ang) => { const P = T.along(s), d = T.along(Math.min(T.LEN, s + 1)).sub(T.along(Math.max(0, s - 1))).normalize(), a = V(0, 0, 0).crossVectors(d, V(0, 1, 0)).normalize(), b = V(0, 0, 0).crossVectors(a, d); return P.addScaledVector(a, Math.cos(ang) * rad).addScaledVector(b, Math.sin(ang) * rad); };
  const behind = () => { const dep = 2.5 + 52 * r() ** 1.5, a = r() * 6.283, rad = .5 + (1 + dep * .95) * r() ** .62; return T.E_.clone().addScaledVector(T.DIR, dep).addScaledVector(T.SIDE, Math.cos(a) * rad).add(V(0, Math.sin(a) * rad * 1.05, 0)); };
  const frags = [], add = (kind, pos, size, o = {}) => frags.push({ kind, pos, size, q: new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * 1.5, (r() - .5) * 2.4 - 1.2, (r() - .5) * 1.3)), ax: V(r() - .5, r() - .5, r() - .5).normalize(), sp: (r() - .5) * 1.1, ph: r() * 6.28, ch: [.62 + r() * .5, .3 + r() * .3, .25 + r() * .3], up: r() < .5, dim: .55 + r() * .45, uv: kind === 'c' ? null : cells[kind][Math.floor(r() * cells[kind].length)], ...o });
  // most writing is turned roughly towards the approaching lens, so it can be read as it passes
  const facing = (dir, spread) => new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().setY(0).normalize().multiplyScalar(-1)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * spread, (r() - .5) * spread * 1.3, (r() - .5) * spread)));
  const turned = (k, dir, spread, share) => k !== 'c' && r() < share ? { q: facing(dir, spread), sp: (r() - .5) * .35 } : {};
  const kinds = () => { const x = r(); return x < .42 ? 'c' : x < .62 ? 'paper' : x < .85 ? 'ink' : 'stamp'; };
  for (let i = 0; i < 640; i++) { const s = 7 + r() * (T.LEN - 6), p = around(s, 1.5 + 13 * r() ** 1.25, r() * 6.283); const k = kinds(), size = k === 'c' ? .5 + r() * .9 : .7 + r() * 1.2; if (clear(p, .85 + size * .55) && p.distanceTo(T.E_) > 3) add(k, p, size, turned(k, T.along(Math.min(T.LEN, s + 1)).sub(T.along(Math.min(T.LEN, s + 1) - 2)), 1.1, .7)); }
  for (let i = 0; i < 430; i++) { const p = behind(), k = kinds(), e = p.clone().sub(T.E_), dep = e.dot(T.DIR), lat = e.addScaledVector(T.DIR, -dep).length(); if (lat > (dep < 9 ? 1.7 : dep < 16 ? .9 : 0)) add(k, p, k === 'c' ? .5 + r() * 1 : .7 + r() * 1.4, turned(k, T.DIR, .9, .8)); }
  // a wide field that only the wide end of the dolly zoom can see: this is what stretches
  for (let i = 0; i < 420; i++) { const dep = 1 + 34 * r() ** 1.3, a = r() * 6.283, rad = 2.6 + dep * .9 + (6 + dep * 1.7) * r(), p = T.E_.clone().addScaledVector(T.DIR, dep).addScaledVector(T.SIDE, Math.cos(a) * rad).add(V(0, Math.sin(a) * rad, 0)), k = kinds(); add(k, p, k === 'c' ? .6 + r() * 1.3 : .8 + r() * 1.7, turned(k, T.DIR, .9, .75)); }
  for (let i = 0; i < 46; i++) add(kinds(), V((r() - .5) * 16, (r() - .5) * 14, -7 - r() * 16), .8 + r(), { dim: .5 });
  for (const n of T.NEAR) { const paper = n.i % 3 !== 1, d = T.along(n.s + 1).sub(T.along(n.s - 1)).normalize(), a = V(0, 0, 0).crossVectors(d, V(0, 1, 0)).normalize(); add(paper ? 'paper' : 'c', T.along(n.s).addScaledVector(a, n.side * (paper ? 1.15 : .8)).add(V(0, .55 + (n.i % 2 ? .22 : -.2), 0)), paper ? 1.7 : 1.15, { sp: .3, near: true, dim: 1, q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d.clone().multiplyScalar(-1).addScaledVector(a, -n.side * .7).normalize()) }); }
  const WL = f === 'w' ? ['side', 'total', 'curve', 'stats', 'past', 'bar'] : ['side', 'total', 'curve', 'stats', 'past', 'month', 'bar'];
  const ARR = { plate: 12.5, side: 13, total: 13.5, bar: 13.75, curve: 14, stats: 14.5, past: 14.75, month: 15 };
  const near = frags.filter(p => p.pos.distanceTo(T.E_) < 34 && !p.near).sort((a, b) => a.ph - b.ph);
  near.forEach((p, i) => { const n = i % 5 === 0 ? 'side' : WL[i % WL.length], l = L[`${f}-${n}`]; p.to = T.winPoint(f, l.x + (.08 + r() * .84) * l.w, l.y + (.1 + r() * .8) * l.h, .16); p.at = ARR[n] - .15 + r() * .35; p.t0 = p.at - 1.25 - r() * .8; });
  const qs = frags.filter(p => p.kind !== 'c'), cs = frags.filter(p => p.kind === 'c');
  const inst = (geo, m, n, attrs) => { const g = geo.clone(); for (const [k, s] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s)); const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; scene.add(x); return x; };
  const fu = { uTex: { value: atlasTex }, uFog: { value: .03 }, uAll: { value: 1 } };
  const qm = inst(new THREE.PlaneGeometry(1, .5, 8, 4), mat(S.fragV, S.fragF, fu, PM), qs.length, { aUv: 4, aCol: 4 });
  const cGeo = mergeGeometries([new RoundedBoxGeometry(.4, 1, .4, 2, .03).toNonIndexed(), new THREE.CylinderGeometry(.03, .03, .8, 8).translate(0, .5, 0).toNonIndexed(), new THREE.CylinderGeometry(.03, .03, .8, 8).translate(0, -.5, 0).toNonIndexed()]);
  const cm = inst(cGeo, mat(S.candV, S.candF, fu), cs.length, { aCol: 4 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(0, 0, 0), Sc = V(1, 1, 1);
  function place(p, t, wt) {
    Q.setFromAxisAngle(p.ax, p.sp * wt).multiply(p.q); P.copy(p.pos); const a = .3; P.x += a * Math.sin(wt * .8 + p.ph); P.y += a * Math.sin(wt * .63 + p.ph * 2.1); P.z += a * Math.cos(wt * .71 + p.ph * 1.3); let s = p.size, al = 1;
    if (t > 11) { if (p.to) { const k = inOut(t, p.t0, p.at, 2.6); if (k > 0) { const sw = Math.sin(Math.PI * k); P.lerp(p.to, k); P.addScaledVector(T.SIDE, sw * 1.6 * Math.cos(p.ph)); P.y += sw * 1.5 * Math.sin(p.ph); Q.slerp(T.WQ, smooth(k, .3, .95)); s = lerp(s, .2, smooth(k, .25, 1)); al = 1 - smooth(t, p.at - .06, p.at + .16); } } else al = 1 - smooth(t, 11.6, 13.4); }
    return { s, al };
  }
  function chaos(t) { const on = t < 15.6; qm.visible = cm.visible = on; if (!on) return; const wt = T.worldTime(t); fu.uFog.value = t > 7 ? lerp(.03, .024, smooth(t, 7, 9)) : .03; fu.uAll.value = lerp(.35, 1.3, smooth(t, 1.75, 3)) * (t < 1.75 ? .6 : 1);
    const cp = cam.position, vis = [];
    for (const p of qs) { const { s, al } = place(p, t, wt); if (al < .004) continue; vis.push([P.distanceToSquared(cp), P.clone(), Q.clone(), s, al, p]); } vis.sort((a, b) => b[0] - a[0]);
    const U = qm.geometry.attributes.aUv, C = qm.geometry.attributes.aCol; vis.forEach(([, a, b, s, al, p], i) => { qm.setMatrixAt(i, M.compose(a, b, Sc.set(s, s, s))); U.setXYZW(i, ...p.uv); const d = p.kind === 'paper' ? p.dim * .62 : p.dim * .95; C.setXYZW(i, d, d, d, (p.kind === 'paper' ? 1 : 0) + al * .99); }); qm.count = vis.length; qm.instanceMatrix.needsUpdate = U.needsUpdate = C.needsUpdate = true;
    let n = 0; const D = cm.geometry.attributes.aCol; for (const p of cs) { const { s, al } = place(p, t, wt); if (al < .004) continue; cm.setMatrixAt(n, M.compose(P, Q, Sc.set(s * .8, s * p.ch[0], s * .8))); D.setXYZW(n++, p.up ? p.dim : .05, 0, 0, al); } cm.count = n; cm.instanceMatrix.needsUpdate = D.needsUpdate = true; }

  /* ---- real interface layers ---- */
  const texs = {}; const getTex = async n => texs[n] ??= tex(padded(await loadImg(url(`layers/${n}.png`))), 4);
  const plane = new THREE.PlaneGeometry(1, 1);
  async function layer(name, pos, quat, u, order) { const l = L[name], w = l.w * u, h = l.h * u, k = 1 / (1 - 2 * PAD); const m = new THREE.Mesh(plane, mat(S.quadV, S.layerF, { uTex: { value: await getTex(name) }, uOp: { value: 1 }, uGain: { value: 1 }, uLit: { value: 1 }, uNor: { value: V(0, 0, 1).applyQuaternion(quat) }, uRev: { value: new THREE.Vector4(0, 0, 0, 0) }, uBox: { value: new THREE.Vector4(PAD, PAD, l.w, l.h) }, uDim: { value: 0 } }, PM)); m.scale.set(w * k, h * k, 1); m.quaternion.copy(quat); m.position.copy(pos); m.renderOrder = order; m.userData.home = pos.clone(); scene.add(m); return m; }
  const plate = (w, h, rad, pos, quat, order) => { const m = new THREE.Mesh(plane, mat(S.quadV, S.plateF, { uSize: { value: new THREE.Vector2(w, h) }, uOp: { value: 1 }, uR: { value: rad }, uSoft: { value: .003 }, uNor: { value: V(0, 0, 1).applyQuaternion(quat) } }, PM)); m.scale.set(w + .6, h + .6, 1); m.position.copy(pos); m.quaternion.copy(quat); m.renderOrder = order; m.userData.home = pos.clone(); scene.add(m); return m; };
  const WN = T.WIN[f], win = {}; win.plate = plate(WN.w * WN.u, WN.h * WN.u, 12 * WN.u, T.WC, T.WQ, 1);
  { const c = document.createElement('canvas'); c.width = 240; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#4a4a4e'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(52 + i * 80, 48, 24, 0, 7); g.fill(); } L.dots = { w: 60, h: 24 }; texs.dots = tex(padded(c)); }
  const Z = { side: .13, total: .2, bar: .1, curve: .14, stats: .14, past: .2, month: .12 };
  for (const [i, n] of WL.entries()) { const l = L[`${f}-${n}`]; win[n] = await layer(`${f}-${n}`, T.winPoint(f, l.x + l.w / 2, l.y + l.h / 2, Z[n]), T.WQ, WN.u, 2 + i); }
  win.dots = await layer('dots', T.winPoint(f, 40, 17, .02), T.WQ, WN.u, 2);
  function windowAt(t) { const on = t > 11.9 && t < 16.0; for (const [n, m] of Object.entries(win)) { const at = ARR[n === 'dots' ? 'plate' : n], k = ramp(t, at - .55, at + .1); m.visible = on && k > 0; if (!m.visible) continue; const e = settle(t, at - .55, at + .3, .05); m.position.copy(m.userData.home).addScaledVector(T.DIR, (1 - e) * (n === 'plate' ? -1.6 : 2.2)); m.material.uniforms.uOp.value = smooth(k, .15, 1) * (n === 'dots' ? .9 : 1); if (m.material.uniforms.uGain) m.material.uniforms.uGain.value = 1 + 1.4 * Math.exp(-Math.abs(t - at) * 6); if (n === 'curve') m.material.uniforms.uRev.value.set(0, L[`${f}-curve`].w * inOut(t, 13.75, 15, 2) + 4, -20, 2000); } }

  /* ---- macro stage ---- */
  const PL = T.PL[f], I = new THREE.Quaternion(), stage = {}; const rel = (n, parent, at, z) => { const a = L[n], b = L[parent]; return at.clone().add(V((a.x + a.w / 2 - b.x - b.w / 2) / 100, (b.y + b.h / 2 - a.y - a.h / 2) / 100, z)); };
  const sheetAt = PL.A.clone().sub(rel(f + 'note', f + 'sheet', V(0, 0, 0), 0)); stage.sheet = await layer(f + 'sheet', sheetAt, I, .01, 10); stage.note = await layer(f + 'note', PL.A.clone().add(V(0, 0, .1)), I, .01, 11);
  const calAt = PL.B.clone().sub(rel('wday', 'wcal', V(0, 0, 0), 0)); stage.cal = await layer('wcal', calAt, I, .01, 6); stage.day = await layer('wday', PL.B.clone(), I, .01, 7);
  stage.panel = await layer('wdaypanel', f === 'w' ? rel('wdaypanel', 'wcal', calAt, .35) : PL.B.clone().add(V(.35, -2.75, 1.0)), I, .01, 9);
  if (f === 'v') stage.back = plate(3.7, 4.15, .16, PL.B.clone().add(V(.35, -2.75, .97)), I, 8);
  const pastAt = PL.C.clone().sub(rel(f + 'quote', f + 'past', V(0, 0, 0), 0)); stage.past = await layer(f + 'past', pastAt, I, .01, 12); stage.quote = await layer(f + 'quote', PL.C.clone().add(V(0, 0, .1)), I, .01, 13); stage.src = await layer(f + 'src', rel(f + 'src', f + 'past', pastAt, .08), I, .01, 13);
  function stageAt(t) { const on = t >= 16 && t < 22.6; for (const m of Object.values(stage)) m.visible = on; if (!on) return; const nt = L[f + 'note'].type, a = T.typing(nt, t, T.TYPE); stage.note.material.uniforms.uRev.value.set(a.line, t > T.TYPE[1] ? 9999 : a.x, nt.top, nt.line); if (t > T.TYPE[1]) stage.note.material.uniforms.uRev.value.x = 9;
    const qt = L[f + 'quote'].type, b = T.typing(qt, t, T.READ), u = stage.quote.material.uniforms; u.uRev.value.set(t > T.READ[1] ? 9 : t < T.READ[0] ? -1 : b.line, b.x, qt.top, qt.line); u.uDim.value = .13;
    const lift = settle(t, 18.15, 18.7, .12); stage.day.position.z = stage.day.userData.home.z + .42 * lift; stage.day.material.uniforms.uGain.value = 1 + .5 * lift; stage.cal.material.uniforms.uGain.value = 1 - .35 * lift;
    for (const n of ['src']) stage[n].material.uniforms.uGain.value = lerp(.5, 1.15, smooth(t, 21.2, 21.5)); const out = 1 - smooth(t, 22.0, 22.5); for (const m of Object.values(stage)) m.material.uniforms.uOp.value = out; for (const n of ['cal', 'day', 'panel', 'back']) if (stage[n]) stage[n].material.uniforms.uOp.value = out * (1 - smooth(t, 20.0, 20.45)); if (t < 18.6) stage.past.visible = stage.quote.visible = stage.src.visible = false; if (t > 19.2) stage.sheet.visible = stage.note.visible = false; if (t > 21.2) for (const n of ['cal', 'day', 'panel', 'back']) if (stage[n]) stage[n].visible = false; }

  /* ---- landscape of entries ---- */
  const cc = document.createElement('canvas'), CW = 512, CH = 456; cc.width = CW * 6; cc.height = CH * 4; { const g = cc.getContext('2d'); for (let i = 0; i < L.cards.length; i++) { const im = await loadImg(url(`layers/card${i}.png`)); g.drawImage(im, (i % 6) * CW + (CW - im.width) / 2, Math.floor(i / 6) * CH + (CH - im.height) / 2); } }
  const cards = [], X = c => c * 2.62 + Math.floor((c + 3) / 6) * 1.5, Zr = q => q * 2.42 + Math.floor((q + 2) / 5) * 1.7, hi = L.cards.indexOf('hero');
  for (let q = -46; q <= 13; q++) for (let c = -34; c <= 34; c++) { const x = X(c), z = Zr(q); if (Math.abs(x) > 26 - z * .9 + 14) continue; cards.push({ x, z, y: smooth(-z, 16, 60) * 2.6 * (Math.sin(x * .085 + 1) * Math.cos(z * .07) + .3), i: !c && !q ? hi : (Math.abs(c * 7 + q * 13 + (c * q % 5)) % 23 + (Math.abs(c * 7 + q * 13 + (c * q % 5)) % 23 >= hi ? 1 : 0)), j: r() }); }
  const cu = { uTex: { value: tex(cc, 8) }, uWave: { value: 0 }, uBack: { value: 999 }, uLift: { value: 0 }, uPulse: { value: -99 }, uFade: { value: 1 } }, ground = inst(plane, mat(S.cardV, S.cardF, cu, PM), cards.length, { aUv: 4, aId: 3 }); ground.renderOrder = 5;
  { const flat = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2); cards.sort((a, b) => a.z - b.z).forEach((k, i) => { ground.setMatrixAt(i, M.compose(V(k.x, k.y, k.z).add(PL.G), flat, Sc.set(CW / 200, CH / 200, 1))); ground.geometry.attributes.aUv.setXYZW(i, (k.i % 6) / 6, 1 - (Math.floor(k.i / 6) + 1) / 4, 1 / 6, 1 / 4); ground.geometry.attributes.aId.setXYZ(i, k.x, k.z, k.j); }); }
  const groundAt = t => { ground.visible = t > 21.2 && t < 27.6; cu.uWave.value = lerp(-6, 9, smooth(t, 21.25, 21.7)) + 150 * inOut(t, 22.3, 25.9, 2.3); cu.uFade.value = 1 - smooth(t, 26.75, 27.2); cu.uLift.value = 3.6 * smooth(t, 22.8, 25.2); cu.uPulse.value = t < 24 ? -99 : lerp(0, 120, ramp(t, 24, 26.4)); cu.uBack.value = lerp(130, -2, inOut(t, 25.7, 27.25, 2)); };

  /* ---- buffers ---- */
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const sub = rt(W, H, { depthBuffer: true, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }), acc = rt(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), hdr = rt(W, H), mips = []; for (let i = 1; i <= 7; i++) mips.push(rt(Math.max(2, W >> i), Math.max(2, H >> i)));
  const ps = new THREE.Scene(), pc = new THREE.Camera(), pq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); pq.frustumCulled = false; ps.add(pq); const pm = (fr, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: S.post.v, fragmentShader: fr, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true };
  const mAdd = pm(S.post.add, { t: { value: sub.texture }, k: { value: 1 } }, ADD), mCopy = pm(S.post.add, { t: { value: acc.texture }, k: { value: 1 } }), mDown = pm(S.post.down, { t: { value: null }, px: { value: new THREE.Vector2() } }), mUp = pm(S.post.up, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: .8 } }, ADD);
  const ovC = document.createElement('canvas'); ovC.width = W; ovC.height = H; const ovT = new THREE.Texture(ovC); ovT.premultiplyAlpha = true; ovT.generateMipmaps = false; ovT.minFilter = THREE.LinearFilter;
  const mkC = document.createElement('canvas'); mkC.width = W; mkC.height = H; const mkT = new THREE.Texture(mkC); mkT.premultiplyAlpha = true; mkT.generateMipmaps = false; mkT.minFilter = THREE.LinearFilter; const mMark = pm(S.post.add, { t: { value: mkT }, k: { value: 1 } }, ADD);
  const mOut = pm(S.post.out, { t: { value: hdr.texture }, b: { value: mips[0].texture }, ov: { value: ovT }, res: { value: new THREE.Vector2(W, H) }, dir: { value: new THREE.Vector2() }, seed: { value: 0 }, bloom: { value: .045 }, scrimT: { value: 0 }, scrimB: { value: 0 }, scrimL: { value: 0 }, vig: { value: .55 } });
  const CELL = 20 * H / (f === 'v' ? 1920 : 1080), tw = Math.ceil(W / CELL), th = Math.ceil(H / CELL), near1 = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, sp = rt(W, H, near1), tA = rt(tw, th, near1), tB = rt(tw, th, near1);
  const su = { t: { value: sub.texture }, d: { value: sub.depthTexture }, res: { value: new THREE.Vector2(W, H) }, vHero: { value: new THREE.Vector2() }, near: { value: cam.near }, far: { value: cam.far }, focus: { value: 5 }, ap: { value: 0 }, re: { value: new THREE.Matrix4() }, cell: { value: new THREE.Vector2(1 / tw, 1 / th) }, m: { value: sp.texture }, g: { value: tB.texture }, k: { value: 1 } };
  const mSpan = pm(S.soften.span, su), mTile = pm(S.soften.tile, su), mGrow = pm(S.soften.grow, { t: { value: tA.texture }, cell: su.cell }), mSoft = pm(S.soften.add, su, ADD);
  const pass = (m, to) => { pq.material = m; R.setRenderTarget(to); R.render(ps, pc); };

  const fwd = V(0, 0, 0), rx = V(0, 0, 0), uy = V(0, 0, 0), eu = new THREE.Euler();
  function setup(t, i, N) {
    const c = T.camera(t, f, L), h = T.hero(t, f, L); cam.position.copy(c.pos); cam.quaternion.copy(c.quat); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    fwd.set(0, 0, -1).applyQuaternion(c.quat); rx.set(1, 0, 0).applyQuaternion(c.quat); uy.set(0, 1, 0).applyQuaternion(c.quat);
    Q.setFromEuler(eu.set(h.tiltX, h.yaw, h.tiltZ, 'ZYX')); let sc = h.scale;
    if (h.flat > 0) { const m = T.MARK[f], d = c.focus, hh = d * Math.tan(c.fov * Math.PI / 360), y = 1 - 2 * m.cy / m.H, x = (2 * m.cx / m.W - 1) * m.W / m.H; const p = c.pos.clone().addScaledVector(fwd, d).addScaledVector(rx, x * hh).addScaledVector(uy, y * hh); h.pos.lerp(p, h.flat); sc = lerp(sc, m.ch / m.H * 2 * hh / 1.6, h.flat); Q.slerp(c.quat, smooth(h.flat, 0, .95)); }
    heroMesh.visible = t < T.HAND; hu.uM.value.compose(h.pos, Q, Sc.set(sc, sc, sc)); hu.uMi.value.copy(hu.uM.value).invert(); hu.uGap.value = h.gap; hu.uGlow.value = h.glow; hu.uFlash.value = h.flash; hu.uFlat.value = smooth(h.flat, .55, 1); hu.uTime.value = t; hu.uSink.value = t < 1.7 ? 1 : lerp(.16, 1, smooth(t, 1.92, 2.5)); hu.uMacro.value = 1 - smooth(t, 1.8, 2.3);
    common.uHero.value.copy(h.pos); common.uHeroI.value = (h.glow + h.flash * 4) * (t < 16 ? .6 : t < 22 ? .55 : lerp(.55, 5, smooth(t, 22.4, 25)) * (1 - smooth(t, 26.1, 27))) * (sc > .5 && t < 16 ? 1 : .8);
    chaos(t); windowAt(t); stageAt(t); groundAt(t);
    // lens and pixel offsets
    const a = (i + .5) / N, th = i * 2.39996, rad = Math.sqrt(a) * c.ap, ox = Math.cos(th) * rad, oy = Math.sin(th) * rad, e = cam.projectionMatrix.elements;
    cam.position.addScaledVector(rx, ox).addScaledVector(uy, oy); cam.updateMatrixWorld(); e[8] -= e[0] * ox / c.focus; e[9] -= e[5] * oy / c.focus; e[8] += ((i * .7549 + .5) % 1 - .5) * 2 / W; e[9] += ((i * .5698 + .5) % 1 - .5) * 2 / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    common.uCam.value.copy(cam.position); common.uFocus.value = c.focus; common.uBlur.value = c.ap * e[5] * H / 2 * (t < 11 ? 1.2 : .6) / Math.sqrt(N); return c;
  }
  // transparent surfaces leave no depth behind, so they are drawn a second time into depth alone: the softening pass needs to know how each one moves
  const seeThrough = [], solid = []; scene.traverse(o => { if (o.isMesh) (o.material.transparent ? seeThrough : solid).push(o); });
  function depthOf() { const shown = solid.map(o => o.visible); solid.forEach(o => { o.visible = false; }); for (const o of seeThrough) { o.material.colorWrite = false; o.material.depthWrite = true; } common.uCut.value = .12; R.render(scene, cam);
    solid.forEach((o, i) => { o.visible = shown[i]; }); for (const o of seeThrough) { o.material.colorWrite = true; o.material.depthWrite = false; } common.uCut.value = 0; }
  const reCam = new THREE.PerspectiveCamera(), reVP = new THREE.Matrix4(), shift = V(0, 0, 0), hA = V(0, 0, 0), hB = V(0, 0, 0);
  const px = (a, b) => { const v = V(0, 0, -1).applyQuaternion(b.quat).applyQuaternion(a.quat.clone().invert()); const k = H / 2 / Math.tan(a.fov * Math.PI / 360); return [v.x / -v.z * k, v.y / -v.z * k]; };
  function samples(t) { const d = .8 / T.FPS, a = T.camera(t, f, L), b = T.camera(t + d, f, L), m = Math.hypot(...px(a, b)) / W * 1080; const spd = a.pos.distanceTo(b.pos) / d; const fly = t < 2 ? 18 : t > 2.9 && t < 7 ? 30 : t >= 7 && t < 11 ? 22 : t >= 11 && t < 15 ? 36 : t < 16.4 ? 28 : t > 21.7 && t < 22.15 ? 44 : 16; return clamp(Math.round(Math.max(fly, m / 5) * quality), 4, 48); }
  function render(frame) {
    const t0 = frame / T.FPS, sh = .8 / T.FPS, N = samples(t0); R.setRenderTarget(acc); R.setClearColor(0, 0); R.clear();
    // the last shot ends locked and the marks are flat, so sub-frames stay inside one side of every hard cut
    for (let i = 0; i < N; i++) {
      const t = Math.min(t0 + sh * (i + .5) / N, 29.999), c = setup(t, i, N), e = cam.projectionMatrix.elements; R.setRenderTarget(sub); R.setClearColor(0, 1); R.clear(); R.render(scene, cam); depthOf(); 
      // where this image's surfaces will be one sub-frame later, and how wide its patch of lens is on them
      const c2 = T.camera(t + sh / N, f, L); reCam.fov = c2.fov; reCam.aspect = cam.aspect; reCam.near = cam.near; reCam.far = cam.far; reCam.updateProjectionMatrix(); reCam.position.copy(c2.pos).add(shift.copy(cam.position).sub(c.pos)); reCam.quaternion.copy(c2.quat); reCam.updateMatrixWorld();
      const q = reCam.projectionMatrix.elements; q[8] = e[8]; q[9] = e[9]; reVP.multiplyMatrices(reCam.projectionMatrix, reCam.matrixWorldInverse); su.re.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse).premultiply(reVP);
      hA.copy(T.hero(t, f, L).pos).project(cam); hB.copy(T.hero(t + sh / N, f, L).pos).applyMatrix4(reVP); su.vHero.value.set((hB.x - hA.x) * W / 2, (hB.y - hA.y) * H / 2);
      su.focus.value = c.focus; su.ap.value = c.ap / c.focus * e[5] * H / 2 * 1.5 / Math.sqrt(N); su.k.value = 1 / N; pass(mSpan, sp); pass(mTile, tA); pass(mGrow, tB); pass(mSoft, acc);
    }
    pass(mCopy, hdr); if (t0 >= T.HAND) { drawMark(mkC.getContext('2d'), t0, f, W, H); mkT.needsUpdate = true; mMark.uniforms.k.value = lerp(2.4, .25, smooth(t0, 27.6, 28.8)); pass(mMark, hdr); } let src = hdr; for (const m of mips) { mDown.uniforms.t.value = src.texture; mDown.uniforms.px.value.set(.5 / m.width, .5 / m.height); pass(mDown, m); src = m; }
    for (let i = mips.length - 1; i > 0; i--) { mUp.uniforms.t.value = mips[i].texture; mUp.uniforms.px.value.set(.5 / mips[i].width, .5 / mips[i].height); pass(mUp, mips[i - 1]); }
    const o = drawOverlay(ovC.getContext('2d'), t0, f, W, H); ovT.needsUpdate = true; const m = px(T.camera(t0, f, L), T.camera(t0 + sh, f, L)), u = mOut.uniforms, len = Math.hypot(...m) / N; u.dir.value.set(len > 1.5 ? m[0] / N / W : 0, len > 1.5 ? m[1] / N / H : 0);
    u.seed.value = (frame * .61803) % 1 * 40; u.scrimT.value = o.scrimT; u.scrimB.value = o.scrimB; u.scrimL.value = o.scrimL; pass(mOut, null); R.getContext().finish(); return N;
  }
  return { render, count: frags.length };
}
