// Titles and the closing mark, drawn once per frame at output resolution.
import { MARK, HAND, clamp, lerp, ramp, smooth, outP, inOut, settle } from './timeline.js';
const IVORY = '#F2EADB';
// the two pieces of the real logo (assets/logo-white.svg)
const LOGO = ['M 749,317 L 609,317 L 609,519 L 603,532 L 595,539 L 585,543 L 325,543 L 325,688 L 469,687 L 487,683 L 506,676 L 525,666 L 543,653 L 563,633 L 578,613 L 594,582 L 602,556 L 608,548 L 646,540 L 672,529 L 699,510 L 712,497 L 727,477 L 741,448 L 748,419 Z',
  'M 928,543 L 788,543 L 772,545 L 749,551 L 725,562 L 695,584 L 677,604 L 667,619 L 654,645 L 646,672 L 641,678 L 637,680 L 606,685 L 582,694 L 569,701 L 550,715 L 538,727 L 522,749 L 511,773 L 504,802 L 503,912 L 643,913 L 643,713 L 647,702 L 657,692 L 668,688 L 928,688 Z'];
const poly = d => d.match(/[-\d.]+,[-\d.]+/g).map(p => p.split(',').map(Number)).map(([x, y]) => [(x - 626.5) / 596, (y - 615) / 596]);
const resample = (p, n) => { const L = [0]; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const T = L.at(-1), out = []; let j = 0; for (let i = 0; i < n; i++) { const s = T * i / n; while (L[j + 1] < s) j++; const a = p[j], b = p[(j + 1) % p.length], k = (s - L[j]) / (L[j + 1] - L[j]); out.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]); } return out; };
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
// half a candle with its wick; y down, unit = candle height
const halfC = s => { const w = .42 / 1.6 / 2, k = .021 / 1.6 + .001, b = .5 / 1.6, e = .5; const p = [[-w, 0], [-w, -b], [-k, -b], [-k, -e], [k, -e], [k, -b], [w, -b], [w, 0]]; return s > 0 ? p : p.map(([x, y]) => [-x, -y]); };
const N = 240, SH = [0, 1].map(i => { let a = resample(halfC(i ? -1 : 1), N), b = poly(LOGO[i]); if (Math.sign(area(a)) !== Math.sign(area(b))) b.reverse(); b = resample(b, N); let best = 0, bd = 1e9; for (let o = 0; o < N; o++) { let d = 0; for (let k = 0; k < N; k += 6) { const q = b[(k + o) % N]; d += (a[k][0] - q[0]) ** 2 + (a[k][1] - q[1]) ** 2; } if (d < bd) { bd = d; best = o; } } return { a, b: a.map((_, k) => b[(k + best) % N]) }; });
const markAt = (g, t, f, solid) => { const m = MARK[f], e = settle(t, HAND + .05, 28.0, .05), c = smooth(t, 27.45, 28.3), sp = Math.sin(Math.PI * ramp(t, HAND, 28)) * .06, size = lerp(m.ch, m.size, clamp(e)), mixc = (a, b) => Math.round(lerp(a, b, solid ? 0 : c)); g.fillStyle = solid ? 'rgb(30,190,96)' : `rgb(${mixc(104, 242)},${mixc(226, 234)},${mixc(164, 219)})`;
  g.beginPath(); SH.forEach(({ a, b }, i) => { a.forEach((p, j) => { const q = b[j], d = i ? 1 : -1; g[j ? 'lineTo' : 'moveTo'](m.cx + lerp(p[0], q[0], e) * size, m.cy + (lerp(p[1], q[1], e) + d * sp) * size); }); g.closePath(); }); g.fill(); };
// only the glow source: added to the light buffer so the bloom comes from the mark itself
export function drawMark(g, t, f, W, H) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); const k = W / (f === 'v' ? 1080 : 1920); g.scale(k, k); markAt(g, t, f, true); }
export function drawOverlay(g, t, f, W, H) {
  const v = f === 'v', k = W / (v ? 1080 : 1920); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.textBaseline = 'alphabetic'; g.fontKerning = 'normal';
  const text = (s, x, y, size, a, o = {}) => { if (a <= 0) return; g.globalAlpha = a; g.font = `${o.w ?? 600} ${size}px VUI`; g.letterSpacing = `${(o.ls ?? -.035) * size}px`; g.textAlign = o.al ?? 'left'; g.fillStyle = IVORY; g.fillText(s, x, y); g.globalAlpha = 1; };
  const rise = (t0, d = .5) => (1 - outP(t, t0, t0 + d, 4)) * 34, io = (a, b) => smooth(t, a, a + .22) * (1 - smooth(t, b - .2, b));
  // 1. hook
  { const s = v ? 168 : 156, x = v ? 90 : 130, y = v ? 400 : 500, sx = -(outP(t, 2.78, 3.1, 1) ** 2.2) * 2600, on = t < 3.1; if (on) { text('The trade', x + sx, y + rise(.3), s, smooth(t, .3, .6)); if (t >= 1.75) text('ends.', x + sx * 1.05, y + s * 1.0, s, 1); } }
  // 5. three features, three words at most
  const cap = (s, a, b) => text(s, v ? 90 : 120, (v ? 440 : 930) + rise(a), v ? 95 : 104, io(a, b)); cap('Write it down.', 16.3, 17.95); cap('Every day, noted.', 18.25, 19.95); cap('Lessons come back.', 20.25, 21.75);
  // the label stays up for as long as sample figures do; in vertical it steps down while a card's title passes behind it
  const tagOn = .5 * smooth(t, 13.05, 13.25) * (1 - smooth(t, 25.7, 26)), low = v ? smooth(t, 21.85, 22) * (1 - smooth(t, 22.6, 22.72)) : 0, tagAt = (y, a) => text('Sample data', v ? 90 : 1800, y, v ? 27 : 23, tagOn * a, { w: 500, ls: 0, al: v ? 'left' : 'right' });
  tagAt(v ? (t < 16 ? 1392 : 290) : 1016, 1 - low); if (low) tagAt(1490, low);
  // 7. the halves open into the mark
  if (t >= HAND) { const m = MARK[f]; markAt(g, t, f, false);
    const s = v ? 200 : 186, x = m.cx + m.size / 2 + (v ? 46 : 44), q = 1 - outP(t, 27.55, 28.35, 4); g.save(); g.beginPath(); g.rect(m.cx + m.size / 2 + 14, 0, 2000, 3000); g.clip(); text('Vanta', x - q * 120, m.cy + s * .365, s, smooth(t, 27.55, 27.95)); g.restore();
    text('The lesson shouldn’t.', v ? 540 : 960, m.cy + (v ? 250 : 218) + rise(28, .6) * .7, v ? 76 : 66, smooth(t, 28, 28.4), { al: 'center', w: 500, ls: -.025 }); }
  const s1 = v ? .35 * (1 - smooth(t, 1.9, 2.4)) : 0, s5 = smooth(t, 16.2, 16.5) * (1 - smooth(t, 21.6, 21.9)) * .93; return { scrimT: v ? Math.max(s1, s5) : 0, scrimB: v ? 0 : s5, scrimL: v ? 0 : .97 * smooth(t, 16.2, 16.5) * (1 - smooth(t, 17.75, 18)) }; // scrimL: clears the form fields behind 'Write it down.'
}
