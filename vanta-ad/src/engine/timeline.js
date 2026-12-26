// The whole film as pure functions of time. No state, no randomness: frame N is always the same frame.
// Used by the renderer (picture) and by scripts/score.mjs (whooshes follow the real camera speed).
import * as THREE from 'three';
export const FPS = 60, DUR = 30, CUTS = [0, 3, 7, 11, 16, 22, 26, 30];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t, a, b) => { const k = ramp(t, a, b); return k * k * (3 - 2 * k); };
export const inOut = (t, a, b, p = 3) => { const k = ramp(t, a, b); return k < .5 ? .5 * (2 * k) ** p : 1 - .5 * (2 - 2 * k) ** p; };
export const outP = (t, a, b, p = 3) => 1 - (1 - ramp(t, a, b)) ** p;
export const inP = (t, a, b, p = 3) => ramp(t, a, b) ** p;
// arrives a little too far, then comes back: gives the camera weight
export const settle = (t, a, b, over = .06) => { const k = ramp(t, a, b), e = inOut(t, a, b, 3); return e + over * Math.sin(Math.PI * clamp((k - .55) / .45)) * (k > .55 ? 1 : 0); };
const ring = (t, t0, f, d) => t < t0 ? 0 : Math.exp(-(t - t0) * d) * Math.sin((t - t0) * f);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a.clone().lerp(b, k), D2R = Math.PI / 180, UP = V(0, 1, 0);

/* ---- the flight ---- */
const path = new THREE.CatmullRomCurve3([V(0, 0, 0), V(9, 0, 1), V(24, 3, 7), V(38, -2, -2), V(54, -5, -12), V(70, 3, -8), V(86, 6, 6), V(101, 1, 11), V(118, 0, 9)], false, 'centripetal');
path.arcLengthDivisions = 1200; export const LEN = path.getLength();
export const along = s => path.getPointAt(clamp(s / LEN));
export const E_ = path.getPointAt(1), DIR = V(1, 0, -.12).normalize(), SIDE = V(0, 0, 0).crossVectors(DIR, UP).normalize();
const table = (v, total) => { const n = 1200, dt = 10 / n, a = [0]; for (let i = 0; i < n; i++) a.push(a[i] + v(i * dt) * dt); const k = total / a[n]; return t => { const x = clamp(t / 10) * n, i = Math.min(n - 1, x | 0); return lerp(a[i], a[i + 1], x - i) * k; }; };
const pulse = t => 1 + .16 * Math.sin((t - 3.5) * Math.PI * 2);
const sHero = table(t => smooth(t, 2.82, 3.25) * (1 - smooth(t, 6.3, 6.85)) * pulse(t), LEN);
const CAM_END = 10; // how far behind the candle the camera stops
const sCam = table(t => smooth(t, 2.95, 3.6) * (1 - smooth(t, 6.45, 7.0)) * pulse(t - .1), LEN - CAM_END);
// one large fragment brushes past the lens on every half beat
export const NEAR = [3.5, 3.75, 4, 4.25, 4.5, 4.75, 5, 5.25, 5.5, 5.75, 6, 6.25, 6.5].map((t, i) => ({ t, s: sCam(t) + .4, side: i % 2 ? 1 : -1, i }));
export const camS = sCam;

/* ---- world clock: chaos drifts, slows to a stop, holds, resumes ---- */
export const worldTime = t => { const slow = x => { const k = ramp(x, 7, 9.4); return 7 + 2.4 * (k - k ** 2 / 2); }; return t < 7 ? t : t < 11 ? slow(t) : slow(11) + (t - 11) * smooth(t, 11, 11.4) * 1.0; };

/* ---- the window ---- */
export const WIN = { w: { w: 1320, h: 880, u: 5 / 1320 }, v: { w: 940, h: 1400, u: 3.3 / 940 } };
export const WC = E_.clone().addScaledVector(DIR, -.9); // window centre, facing +DIR
export const WQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(UP, DIR).normalize(), UP, DIR));
export const winPoint = (f, px, py, z) => { const W = WIN[f]; return V((px - W.w / 2) * W.u, (W.h / 2 - py) * W.u, z).applyQuaternion(WQ).add(WC); };

/* ---- stage for the macro shot and the landscape, far away from the chaos ---- */
export const ST = V(0, 500, 0), st = (x, y, z) => V(x, y, z).add(ST);
export const PL = { w: { A: st(0, 0, 0), B: st(8.2, 0, -2.6), C: st(18.2, 0, 1), G: st(18.4, -5, 3) }, v: { A: st(0, 0, 0), B: st(5.4, 0, -2.6), C: st(10.8, 0, 1), G: st(10.9, -5.2, 3) } };
// when each piece of the window lands: on the beat, and all done by 14.3 s so the finished window holds for a second
export const ARR = { plate: 12, side: 12.25, total: 12.75, bar: 13, curve: 13.25, stats: 13.5, past: 13.75, month: 14 };
export const TYPE = [16.2, 17.62], READ = [20.35, 21.35];

function typedAt(type, k) { const x = clamp(k) * type.out.length, i = Math.floor(x), a = type.out[Math.max(0, i - 1)], b = type.out[Math.min(type.out.length - 1, i)]; if (k <= 0) return { line: 0, x: 0 }; return a[0] === b[0] ? { line: a[0], x: lerp(a[1], b[1], x - i) } : { line: b[0], x: b[1] * (x - i) }; }
export const typing = (type, t, span) => typedAt(type, ramp(t, ...span));

/* ---- hero candle ---- */
export function hero(t, f, L) {
  const o = { pos: V(0, 0, 0), yaw: 0, tiltX: 0, tiltZ: 0, scale: 1, gap: 0, glow: 1, flash: 0, flat: 0 };
  o.flash = Math.exp(-Math.max(0, t - 1.75) * 8) * (t > 1.75 ? 1 : 0);
  if (t < 1.75) { o.gap = lerp(.075, .1, .5 + .5 * Math.sin(t * 5.2)) * (1 - inP(t, 1.66, 1.75, 2)); o.yaw = -.34 + t * .05; return o; }
  if (t < 7) { const s = sHero(t); o.pos = along(s); const w = smooth(t, 2.9, 3.4) * (1 - smooth(t, 6.4, 6.9));
    o.yaw = -.25 + (t - 1.75) * .12 + smooth(t, 2.8, 7) * (Math.PI * 2 - 1.1); o.pos.y += w * .5 * Math.sin(t * 5.1); o.pos.addScaledVector(SIDE, w * .8 * Math.sin(t * 3.7));
    o.tiltX = w * .5 * Math.sin(t * 4.3); o.tiltZ = -w * .75 + ring(t, 6.7, 14, 5) * .25; o.gap = 0; o.glow = 1 + .1 * w; o.scale = 1 + .55 * w; return o; }
  if (t < 16) { o.pos = E_.clone(); o.yaw = -.25 + 5.25 * .12 + Math.PI * 2 - 1.1 + (worldTime(t) - 7) * .16; o.tiltZ = ring(t, 6.7, 14, 5) * .25;
    o.glow = 1 - .3 * smooth(t, 8, 9.6) + .12 * Math.sin((t - 9) * Math.PI) * smooth(t, 9, 9.5) * (1 - smooth(t, 10.8, 11)) + .8 * smooth(t, 11, 11.2) * (1 - smooth(t, 11.2, 12.5));
    if (L) { const d = L[f + '-dot'], p = winPoint(f, d.x, d.y, .34), k = settle(t, 12.5, 14.2, .03); o.pos = mix(o.pos, p, k); o.pos.addScaledVector(UP, .5 * Math.sin(Math.PI * clamp(k))); o.scale = lerp(1, .26, k); }
    return o; }
  const { A, B, C, G } = PL[f], GY = G.y; o.scale = .26; o.yaw = .5 + (t - 16) * .6;
  const nt = L[f + 'note'], qt = L[f + 'quote'];
  const on = (l, c, p, z) => c.clone().add(V((p.x - l.w / 2) / 100, (l.h / 2 - l.type.top - (p.line + .5) * l.type.line) / 100, z));
  const pa = on(nt, A, typing(nt.type, t, TYPE), .22), pb = B.clone().add(V(f === 'v' ? .1 : .3, .62, .5)), q0 = typing(qt.type, t, READ), pc = on(qt, C, { line: q0.line, x: q0.x }, .3);
  pa.x += .1; pc.x += .1;
  const k1 = settle(t, 17.7, 18.4, .05), k2 = settle(t, 19.75, 20.4, .04);
  o.pos = mix(pa, pb, k1); o.pos.z += 1.1 * Math.sin(Math.PI * clamp(k1)); o.pos.y += .3 * Math.sin(Math.PI * clamp(k1));
  if (k2 > 0) { o.pos.lerp(pc, k2); o.pos.z += .9 * Math.sin(Math.PI * clamp(k2)); }
  o.tiltZ = -.9 * (Math.sin(Math.PI * clamp(k1)) + Math.sin(Math.PI * clamp(k2)));
  const fall = inP(t, 21.6, 22.0, 2.2); if (t > 21.45) { o.pos.lerp(V(pc.x, pc.y, pc.z + 1.1), inOut(t, 21.4, 21.75, 2)); o.pos = V(lerp(o.pos.x, G.x, smooth(t, 21.6, 22)), lerp(o.pos.y, G.y + .28, fall), lerp(o.pos.z, G.z - .1, smooth(t, 21.55, 22))); o.pos.y += .22 * Math.abs(ring(t, 22, 12, 6)); }
  o.scale = lerp(.26, 3.2, inOut(t, 22.6, 25.6, 2)); if (t > 22) o.pos.y = G.y + o.scale * .84 + .22 * Math.abs(ring(t, 22, 12, 6));
  o.glow = 1 + .5 * smooth(t, 25.4, 26) ; o.flat = inOut(t, 26.0, 27.15, 3);
  return o;
}

/* ---- camera ---- */
const orient = (pos, look, roll) => { const m = new THREE.Matrix4().lookAt(pos, look, UP), q = new THREE.Quaternion().setFromRotationMatrix(m); return q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), roll)); };
const HOLD = { w: 1.85, v: 2.6 }; // distance x tan(fov/2): the candle keeps its size while this stays constant
const fovOf = tan => 2 * Math.atan(tan) / D2R;
const dollyD = t => lerp(CAM_END, 2.15, inOut(t, 7.12, 9.5, 2.4));
export function camera(t, f, L) {
  const v = f === 'v'; let pos, look, roll = 0, fov, focus = null, ap = .02, shake = .004;
  if (t < 7) {
    const push = inOut(t, -.6, 1.75, 1.6), back = settle(t, 1.76, 2.6, .07);
    const p0 = V(lerp(.24, .1, push), lerp(.13, .035, push), lerp(1.02, .62, push)), l0 = V(lerp(-.03, .0, push) - (v ? 0 : .1), lerp(.045, .0, push) + (v ? .012 : 0), .2);
    const p1 = v ? V(.5, .55, 6.0) : V(-.2, .35, 5.0), l1 = v ? V(0, .42, 0) : V(-.95, .05, 0);
    pos = mix(p0, p1, back); look = mix(l0, l1, back); fov = 30; pos.z -= (t - 2.4) * .12 * smooth(t, 2.3, 2.6);
    pos.y += ring(t, 1.75, 40, 9) * .012; focus = lerp(p0.z - .21, pos.distanceTo(V(0, 0, .2)), clamp(back)); ap = lerp(.028, .05, clamp(back));
    if (t > 2.8) { const s = sCam(t), k = smooth(t, 2.85, 3.55), P = along(s), h = hero(t, f, L).pos;
      const lift = V(0, .55, 0); pos = mix(pos, P.clone().add(lift), k); const ahead = along(s + 9); look = mix(look, h, smooth(t, 2.82, 3.06)); look.lerp(ahead, .35 * smooth(t, 3.4, 3.8) * (1 - smooth(t, 6.3, 6.8)));
      const a = along(s + 1).sub(along(s - 1 < 0 ? 0 : s - 1)).normalize(), b = along(s + 8).sub(along(s + 6)).normalize(); const turn = a.x * b.z - a.z * b.x;
      roll = clamp(turn * 1.9, -1, 1) * smooth(t, 3.2, 3.7) * (1 - smooth(t, 6.35, 6.95)) - .3 * Math.sin(Math.PI * smooth(t, 2.8, 3.4));
      fov = lerp(30, v ? 92 : 76, smooth(t, 2.85, 3.5)); const e = inOut(t, 6.45, 7, 2.2); fov = lerp(fov, fovOf(HOLD[f] / CAM_END), e);
      pos.lerp(E_.clone().addScaledVector(DIR, -CAM_END), smooth(t, 6.6, 7)); look.lerp(E_, smooth(t, 6.6, 7));
      focus = pos.distanceTo(h); ap = lerp(ap, .035, k); shake = .02 * smooth(t, 3, 3.6) * (1 - smooth(t, 6.4, 7)) + .004; }
  } else if (t < 16) {
    const th = Math.PI * settle(t, 11, 14.3, .035) - (v ? .1 : .2) * smooth(t, 13.8, 15.6), W = WIN[f], far = v ? 10.6 : 7.6;
    const kick = ring(t, 7, 11, 5) * .35, k = inOut(t, 11.1, 14.1, 2); const d0 = dollyD(t), d = lerp(d0, far, k) + kick, tan0 = HOLD[f] / d0;
    const H = hero(t, f, L).pos, c = mix(E_, WC, smooth(t, 11.8, 14.1)); fov = lerp(fovOf(tan0), 32, k);
    pos = DIR.clone().multiplyScalar(-1).applyAxisAngle(UP, th).multiplyScalar(d).add(c); pos.y += 1.5 * Math.sin(Math.PI * smooth(t, 11, 14.3)) + .25 * k; look = c.clone(); roll = -.12 * Math.sin(Math.PI * smooth(t, 11.1, 14));
    focus = pos.distanceTo(t < 13 ? H : c); ap = lerp(.05, .018, smooth(t, 7, 9.5)); shake = lerp(.004, .01, smooth(t, 11, 11.5));
    const z = inP(t, 15.35, 16, 2.6); if (z > 0) { const q = H.clone().addScaledVector(DIR, macroD(f) * .9).addScaledVector(SIDE, .1); pos.lerp(q, z); look.lerp(H, smooth(t, 15.25, 15.85)); fov = lerp(32, 34, z); focus = pos.distanceTo(H); }
  } else {
    const { A, B, C, G } = PL[f], S = stations(f), k1 = settle(t, 17.72, 18.5, .045), k2 = settle(t, 19.72, 20.5, .045), dr = (a, b, n) => S[n].drift.clone().multiplyScalar(t - (a + b) / 2);
    const pA = S[0].pos.clone().add(dr(16, 18, 0)), pB = S[1].pos.clone().add(dr(18, 20, 1)), pC = S[2].pos.clone().add(dr(20, 22, 2));
    pos = mix(mix(pA, pB, k1), pC, k2); look = mix(mix(S[0].look, S[1].look, k1), S[2].look, k2); fov = 34; roll = .05 * (Math.sin(Math.PI * clamp(k1)) - Math.sin(Math.PI * clamp(k2)));
    const e = 1 - smooth(t, 16, 17); if (e > 0) { const H = hero(t, f, L).pos; pos.lerp(H.clone().add(V(-.1, 0, macroD(f) * .9)), e); look.lerp(H, e); }
    const dep = z => pos.distanceTo(z); focus = lerp(lerp(dep(A), dep(B), smooth(t, 17.8, 18.35)), dep(C), smooth(t, 19.8, 20.4)); ap = .085; shake = .012;
    if (t > 21.4) { const d = v ? 6.6 : 4.4, top = G.clone().add(V(-.3, d, d * .42)), k = settle(t, 21.5, 22.3, .04); pos.lerp(top, k); look.lerp(t < 22 ? hero(t, f, L).pos : G, smooth(t, 21.4, 21.75)); focus = pos.distanceTo(G); 
      const far = v ? G.clone().add(V(-8, 21, 40)) : G.clone().add(V(-12, 15, 34)), fl = v ? G.clone().add(V(0, 0, -11)) : G.clone().add(V(2, 0, -14));
      const c = lerp(inOut(t, 22.35, 26.3, 2.3) * .965, 1, 0) + .035 * outP(t, 24.3, 28.4, 2); pos.x = lerp(pos.x, far.x, c ** 1.15); pos.y = lerp(pos.y, far.y, c ** .9); pos.z = lerp(pos.z, far.z, c ** 1.35); look.lerp(fl, c ** .8); fov = lerp(34, v ? 46 : 40, c); focus = lerp(focus, pos.distanceTo(fl), c); ap = lerp(.085, .1, c); roll = .06 * Math.sin(Math.PI * c); shake = .012 * (1 - smooth(t, 26, 28.4)); }
  }
  const h = (a, b, c) => (Math.sin(t * a) + .6 * Math.sin(t * b + 1.7) + .4 * Math.sin(t * c + .6)) * shake; const dist = pos.distanceTo(look);
  look.x += h(1.7, 3.1, 5.3) * dist * .22; look.y += h(1.3, 2.7, 4.9) * dist * .22; roll += h(1.1, 2.3, 3.9) * .3;
  return { pos, quat: orient(pos, look, roll), fov, focus, ap };
}
const macroD = f => f === 'v' ? 3.2 : 2.6;
const stations = f => { const { A, B, C } = PL[f]; return f === 'v' ? [
  { pos: A.clone().add(V(-2.2, -1, 12.9)), look: A.clone().add(V(.1, 1.0, 0)), drift: V(.7, .15, -.35) },
  { pos: B.clone().add(V(2.6, .8, 12)), look: B.clone().add(V(.15, -.75, 0)), drift: V(-.7, 0, -.35) },
  { pos: C.clone().add(V(-1.8, -.7, 11.3)), look: C.clone().add(V(.1, .62, 0)), drift: V(.6, .1, -.4) }] : [
  { pos: A.clone().add(V(-2.4, -.9, 6.2)), look: A.clone().add(V(.1, -.35, 0)), drift: V(.8, .15, -.3) },
  { pos: B.clone().add(V(4.9, .5, 8.2)), look: B.clone().add(V(2.5, -.55, 0)), drift: V(-.8, 0, -.3) },
  { pos: C.clone().add(V(-3.3, -.5, 7.6)), look: C.clone().add(V(-.75, -.55, 0)), drift: V(.7, .1, -.35) }]; };

/* ---- end card, in full-size pixels ---- */
export const HAND = 27.15; // the 3D candle hands over to the flat mark here
export const MARK = { v: { W: 1080, H: 1920, cx: 280, cy: 860, size: 158, ch: 200 }, w: { W: 1920, H: 1080, cx: 712, cy: 490, size: 150, ch: 190 } };
