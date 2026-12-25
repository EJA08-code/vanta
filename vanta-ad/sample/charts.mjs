// Runs in the page: draws an invented candle chart, used as the "screenshot" on each sample trade.
export function chartPNG({ seed, up, w, h }) {
  let s = seed * 7919 + 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) r();
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d1d20'; g.lineWidth = 2;
  for (let y = 60; y < h; y += 96) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const n = 30, b = []; let p = 0; const turn = .35 + r() * .3;
  for (let i = 0; i < n; i++) { const k = i / n, drift = (k < turn ? -1 : 1.25) * (up ? 1 : -1) * .55; const o = p; p += drift + (r() - .5) * 2.6; b.push([o, p, Math.max(o, p) + r() * 1.1, Math.min(o, p) - r() * 1.1]); }
  const lo = Math.min(...b.map(x => x[3])), hi = Math.max(...b.map(x => x[2])), Y = v => 50 + (h - 100) * (1 - (v - lo) / (hi - lo)), step = (w - 80) / n;
  b.forEach(([o, q, H, L], i) => { const x = 40 + i * step + step / 2, bw = step * .56; g.strokeStyle = g.fillStyle = '#E9E6DE'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x, Y(H)); g.lineTo(x, Y(L)); g.stroke(); const t = Y(Math.max(o, q)), bh = Math.max(3, Math.abs(Y(o) - Y(q)));
    if (q < o) { g.fillStyle = '#121214'; g.fillRect(x - bw / 2, t, bw, bh); g.strokeRect(x - bw / 2, t, bw, bh); } else g.fillRect(x - bw / 2, t, bw, bh); });
  return c.toDataURL('image/png');
}
