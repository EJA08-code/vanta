// Original score and effects, synthesised from nothing. Whooshes read the film's own camera speed.
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as T from '../src/engine/timeline.js';
const ad = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), L = JSON.parse(readFileSync(path.join(ad, 'public/layers/layers.json')));
const SR = 48000, N = SR * T.DUR, TAU = Math.PI * 2, bus = () => [new Float32Array(N), new Float32Array(N)], dry = bus(), wet = bus();
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = T.clamp, smooth = T.smooth;
// add a voice: fn(seconds since start, sample index) -> value
function voice(t0, dur, gain, pan, fn, { send = 0, b = dry } = {}) { const s = Math.round(t0 * SR), n = Math.min(N - s, Math.round(dur * SR)), l = Math.cos((pan + 1) * Math.PI / 4) * gain * 1.41, r = Math.sin((pan + 1) * Math.PI / 4) * gain * 1.41; for (let i = 0; i < n; i++) { if (s + i < 0) continue; const v = fn(i / SR, i); b[0][s + i] += v * l; b[1][s + i] += v * r; if (send) { wet[0][s + i] += v * l * send; wet[1][s + i] += v * r * send; } } }
const svf = () => { let lo = 0, bp = 0; return (x, f, q) => { const g = 2 * Math.sin(Math.PI * Math.min(f, 11000) / SR); lo += g * bp; const hi = x - lo - q * bp; bp += g * hi; return [lo, bp, hi]; }; };
const env = (t, a, d) => Math.min(1, t / a) * Math.exp(-Math.max(0, t - a) / d);

/* camera speed, 240 readings a second: how fast the picture sweeps plus how fast the camera travels */
const R = 240, spd = [], trn = []; { let p = T.camera(0, 'w', L), hold = null; for (let i = 1; i <= T.DUR * R; i++) { const c = T.camera(Math.min(29.999, i / R), 'w', L); const jump = c.pos.distanceTo(p.pos) > 30; const d = 2 * Math.acos(clamp(Math.abs(c.quat.dot(p.quat)))); trn.push(jump ? trn.at(-1) : d * R); spd.push(jump ? spd.at(-1) : c.pos.distanceTo(p.pos) * R); p = c; } }
const at = (a, t) => { const x = clamp(t * R, 0, a.length - 1.001), i = x | 0; return a[i] + (a[i + 1] - a[i]) * (x - i); };
const lp = (a, k) => { let y = 0; const f = a.map(v => (y += (v - y) * k)); y = 0; return f.reverse().map(v => (y += (v - y) * k)).reverse(); }; const sS = lp(spd, .08), tS = lp(trn, .08);
{ const fl = svf(), fr = svf(), f2 = svf(); for (let i = 0; i < N; i++) { const t = i / SR, s = clamp(at(sS, t) / 34), w = clamp(at(tS, t) / 5), gate = 1 - smooth(t, 6.93, 6.985) + smooth(t, 11, 11.3); const a = (s ** 1.4 * .30 + w ** 1.2 * .30) * gate * (1 - smooth(t, 26.5, 28)); if (a < 1e-5) { rnd(); rnd(); continue; } const f = 180 + 2600 * (s * .6 + w * .6) ** 1.3, x = rnd(), y = rnd(); const l = fl(x, f, .9)[1], r = fr(y, f * 1.07, .9)[1]; const pan = .35 * Math.sin(t * 5.1); dry[0][i] += l * a * (1 - pan) * .5; dry[1][i] += r * a * (1 + pan) * .5; } }

/* low pulse: heartbeat of the film, 120 BPM; gone at 0:07, back at 0:11 */
const kick = (t, g) => voice(t, .5, g, 0, x => Math.sin(TAU * (47 * x + 3.4 * (1 - Math.exp(-x * 26)))) * env(x, .002, .13));
const sub = (t, n, d, g) => voice(t, d, g, 0, x => { const e = Math.min(1, x / .02) * Math.min(1, (d - x) / .06); const f = hz(n); return (Math.sin(TAU * f * x) + .28 * Math.sin(TAU * 2 * f * x) + .1 * Math.sin(TAU * 3 * f * x)) * e; });
for (let t = 0; t < 3; t += 1) { kick(t, .30); kick(t + .25, .15); }
for (let t = 3; t < 6.9; t += .5) { kick(t, .52); }
for (let t = 3; t < 6.9; t += .25) sub(t, [38, 38, 41, 36][Math.floor((t - 3) / 1)], .2, .20 * (.7 + .3 * ((t * 4) % 2)));
for (let t = 11; t < 16; t += .5) { kick(t, .36 + .02 * (t - 11)); sub(t + .25, [38, 38, 34, 34, 36][Math.floor(t - 11)], .2, .16); }
for (let t = 16; t < 22; t += 1) { kick(t, .30); kick(t + .25, .13); } for (let t = 22; t < 26; t += .5) kick(t, .42);
for (let t = 16; t < 22; t += .5) sub(t, [38, 34, 36][Math.floor((t - 16) / 2)], .42, .10);
[[22, 34], [23, 36], [24, 41], [25, 36]].forEach(([t, n]) => sub(t, n, .96, .19));
/* ticking thirty-seconds during the flight, quarter ticks in the macro shot */
const tick = (t, g, p, f = 5200) => { const v = svf(); voice(t, .05, g, p, x => v(rnd(), f, .35)[1] * Math.exp(-x * 160), { send: .15 }); };
for (let t = 3; t < 6.95; t += .125) tick(t, .10 + .05 * (Math.round(t * 8) % 4 === 0), Math.sin(t * 9) * .6);

/* pads: soft detuned stacks, D minor opening to F major */
function pad(t0, d, notes, g, bright = 900) { notes.forEach((n, k) => [-.09, .0, .08].forEach((dt, j) => { const f = hz(n + dt), v = svf(), ph = (k * .37 + j * .21) % 1; voice(t0, d, g / notes.length, (j - 1) * .6, x => { const e = smooth(x, 0, Math.min(1.1, d * .4)) * (1 - smooth(x, d - .7, d)), p = (f * x + ph) % 1; return v(2 * p - 1, bright * (.6 + .5 * Math.sin(x * .7 + k)), 1.1)[0] * e; }, { send: .5 }); })); }
pad(0, 3.3, [38, 50, 57], .10, 420); pad(3, 3.9, [38, 50, 53, 57], .10, 1100); pad(11, 2.4, [50, 57, 62, 65], .12, 900); pad(12.9, 2, [46, 53, 58, 65], .13, 1200); pad(14.6, 1.9, [48, 55, 60, 64], .13, 1400);
pad(16, 2.5, [50, 57, 62, 65], .10, 800); pad(18, 2.5, [46, 53, 62, 65], .10, 850); pad(20, 2.4, [48, 55, 60, 67], .11, 950); pad(21.9, 1.5, [46, 53, 58, 62, 65], .17, 1700); pad(23, 1.4, [48, 55, 60, 64, 67], .18, 2000); pad(24, 1.5, [53, 57, 60, 65, 69], .20, 2500); pad(25, 2, [48, 55, 60, 64, 72], .19, 2300); pad(26.4, 2.4, [46, 53, 58, 65], .11, 1200);

/* the candle: a glassy voice that follows it through the film */
const glass = (t, n, g, d = .9, p = 0) => { const f = hz(n); voice(t, d * 4, g, p, x => (Math.sin(TAU * f * x + 1.1 * Math.exp(-x * 9) * Math.sin(TAU * f * 3.01 * x)) + .28 * Math.sin(TAU * f * 2.003 * x) * Math.exp(-x * 3)) * env(x, .004, d), { send: .7 }); };
// snap shut
{ const v = svf(); voice(1.735, .12, .9, 0, x => v(rnd(), 2600 - 9000 * x, .3)[1] * Math.exp(-x * 60), { send: .35 }); voice(1.75, .9, .75, 0, x => Math.sin(TAU * (52 * x + 2.6 * (1 - Math.exp(-x * 34)))) * Math.exp(-x * 5.5), { send: .15 }); voice(1.75, .4, .22, 0, x => (Math.sin(TAU * 1310 * x) + Math.sin(TAU * 2087 * x) * .6 + Math.sin(TAU * 3301 * x) * .4) * Math.exp(-x * 22), { send: .5 }); }
{ const v = svf(); voice(0, 1.72, .14, 0, x => v(rnd(), 300 + 1500 * (x / 1.72) ** 3, .25)[1] * (.25 + (x / 1.72) ** 2)); }
// near misses, panned to the side they pass on
T.NEAR.forEach(({ t, side }) => { const v = svf(); voice(t - .16, .42, .42, side * .8, x => { const k = x - .16; return v(rnd(), 900 * (k < 0 ? 1.5 : .8) + 700, .5)[1] * Math.exp(-((k / (k < 0 ? .055 : .085)) ** 2)); }, { send: .12 }); });
// 0:07: everything is cut (see gate below); one thin tone and two far heartbeats are left
voice(7, .7, .42, 0, x => Math.sin(TAU * (38 * x + 1.4 * (1 - Math.exp(-x * 20)))) * Math.exp(-x * 5.5)); voice(7.05, 3.95, .010, 0, x => Math.sin(TAU * hz(86) * x) * smooth(x, 0, 1.5) * (1 - smooth(x, 3.6, 3.9)), { send: 1 }); kick(8.5, .10); kick(8.75, .05); kick(10, .10); kick(10.25, .05);
// reversed swell into 0:11
{ const v = svf(); voice(10.35, .66, .20, 0, x => v(rnd(), 400 + 3800 * (x / .66) ** 2, .4)[1] * (x / .66) ** 3); } glass(11, 74, .10, 1.2);
// window layers click home, rising; then the interface
[[12.5, 62], [13, 65], [13.5, 69], [13.75, 70], [14, 72], [14.5, 74], [14.75, 77], [15, 81]].forEach(([t, n], i) => { glass(t, n, .065, .45, (i % 2 ? .4 : -.4)); tick(t, .22, i % 2 ? .4 : -.4, 2600); });
{ const ty = L.wnote.type, n = ty.text.length; let last = 0; for (let i = 0; i < n; i++) { const t = T.TYPE[0] + (T.TYPE[1] - T.TYPE[0]) * (i + .5) / n; if (ty.text[i] === ' ' || t - last < .038) continue; last = t; tick(t, .11 + .04 * Math.abs(rnd()), -.3 + .6 * i / n, 1900 + 900 * Math.abs(rnd())); } }
glass(18.42, 74, .10, .9, -.2); glass(18.55, 81, .05, .9, .2); [[20.4, 69], [20.65, 72], [20.9, 74], [21.15, 77], [21.35, 81]].forEach(([t, n], i) => glass(t, n, .06, .7, -.4 + i * .2));
// drop on to the entry, then the landscape opens
voice(22, .8, .55, 0, x => Math.sin(TAU * (45 * x + 2.2 * (1 - Math.exp(-x * 28)))) * Math.exp(-x * 5), { send: .2 }); glass(22, 74, .10, 1);
for (let i = 0; i < 26; i++) { const t = 22.6 + 3.1 * (i / 26) ** .8; glass(t, [74, 77, 81, 84, 86, 89][i * 5 % 6], .022, .35, Math.sin(i * 2.4) * .8); }
// halves open into the mark, then one clean last note
{ const v = svf(); voice(27.1, .1, .35, 0, x => v(rnd(), 3000, .3)[1] * Math.exp(-x * 70), { send: .4 }); } glass(27.55, 72, .07, .8, -.2);
[[53, .14], [65, .10], [72, .13], [77, .07]].forEach(([n, g]) => glass(28, n, g, 1.15)); voice(28, 1.95, .15, 0, x => Math.sin(TAU * hz(41) * x) * Math.exp(-x * 1.5) * Math.min(1, x / .01));

/* room: eight-line feedback delay network */
{ const ds = [1687, 1931, 2293, 2647, 3001, 3491, 3907, 4397].map(d => new Float32Array(d)), ix = ds.map(() => 0), dm = ds.map(() => 0); for (let i = 0; i < N; i++) { const o = ds.map((d, k) => d[ix[k]]); let s = 0; for (const v of o) s += v; s *= .25; for (let k = 0; k < 8; k++) { const x = (o[k] - s) * .855; dm[k] += (x - dm[k]) * .45; ds[k][ix[k]] = dm[k] + (k % 2 ? wet[1][i] : wet[0][i]) * .5; ix[k] = (ix[k] + 1) % ds[k].length; } const cut = i / SR > 6.97 && i / SR < 7.4 ? .0 : 1; dry[0][i] += (o[0] + o[2] + o[4] + o[6]) * .34 * cut; dry[1][i] += (o[1] + o[3] + o[5] + o[7]) * .34 * cut; } }
/* the drop: 25 ms and the room is empty. Only voices written for the silence pass */
for (let i = Math.round(6.965 * SR); i < 7 * SR; i++) { const k = 1 - smooth(i / SR, 6.965, 6.995); dry[0][i] *= k; dry[1][i] *= k; }
/* master: DC removal, gentle saturation, fixed peak, short fades */
const drive = 1.5, M = [0, 1].map(c => { let xp = 0, y = 0; return dry[c].map((x, i) => { y = x - xp + .9993 * y; xp = x; const t = i / SR; return Math.tanh(y * drive) * smooth(t, 0, .02) * (1 - smooth(t, 29.55, 29.98)); }); });
let pk = 0; for (const c of M) for (const v of c) pk = Math.max(pk, Math.abs(v)); const g = .80 / pk; // about -1.9 dBFS, leaves room for AAC overshoot
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) buf.writeInt16LE(Math.round(clamp(M[c][i] * g, -1, 1) * 32767), 44 + i * 4 + c * 2);
writeFileSync(path.join(ad, 'public/score.wav'), buf);
const rms = (a, b) => { let s = 0; for (let i = a * SR | 0; i < b * SR; i++) s += (M[0][i] * g) ** 2; return (10 * Math.log10(s / ((b - a) * SR) + 1e-12)).toFixed(1); };
console.log('score.wav ok. RMS dB per shot:', T.CUTS.slice(0, -1).map((a, i) => rms(a, T.CUTS[i + 1])).join(' '), '| freeze 8-10.9:', rms(7.8, 9.9));
