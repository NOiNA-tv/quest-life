/* A day as a patch of sand: how many grains are lit is the sum, how they split between colours is where it came from.
   Every grain has a place in the mixed state and a place in the layered one, so switching just moves the sand. */
QL.RGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
QL.sand = (x0, y0, w, h, n, by) => { // grains in threshold order: [x, y mixed, x, y layered, colour, delay]
  const N = QL.TH.blue, lit = n ? .1 + .9 * Math.min(1, n / 1000) : 0, cum = [], p = []; let a = 0; by.forEach(v => cum.push(a += v / (n || 1)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if ((!x || x === w - 1) && (!y || y === h - 1)) continue; const k = N[(y0 + y) & 31][(x0 + x) & 31]; if (k >= lit) continue; let j = 0; while (j < by.length - 1 && k / lit >= cum[j]) j++; p.push({ x, y, k, j, up: h - y + (N[(y0 + y + 11) & 31][(x0 + x + 5) & 31] - .5) * h * .2 }); }
  p.sort((a, b) => a.k - b.k); const from = by.map(() => []), to = by.map(() => []), pile = [...p].sort((a, b) => a.up - b.up); let i = 0; p.forEach(g => from[g.j].push(g)); from.forEach((l, j) => { to[j] = pile.slice(i, i += l.length); }); // the same number of grains of each colour, stacked from the bottom
  const col = (a, b) => a.x - b.x || a.y - b.y; from.forEach((l, j) => { const s = [...l].sort(col), t = to[j].sort(col); s.forEach((g, i) => { g.tx = t[i].x; g.ty = t[i].y; g.d = N[(i * 7 + y0) & 31][(i * 3 + x0) & 31] * .5 + (1 - g.y / h) * .5; }); }); return p; };
QL.drawSand = (im, W, c, pal, o) => { // c: a cell {x,y,w,h,g}; o.q: 0..1 on the way to o.to (0 mixed, 1 layered)
  const d = im.data, { w, h } = c, put = (x, y, r) => { const i = ((c.y + y) * W + c.x + x) * 4; d[i] = r[0]; d[i + 1] = r[1]; d[i + 2] = r[2]; d[i + 3] = 255; }, corner = (x, y) => (!x || x === w - 1) && (!y || y === h - 1), cap = (v, a, b) => v < a ? a : v > b ? b : v;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!corner(x, y)) put(x, y, [13, 12, 44]);
  const m = Math.ceil(c.g.length * (o.grow ?? 1)), moving = o.q < 1; for (let i = 0; i < m; i++) { const g = c.g[i]; let x = o.to ? g.tx : g.x, y = o.to ? g.ty : g.y; if (moving) { const u = cap(o.q * 1.6 - g.d * .6, 0, 1), s = 1 - (1 - u) ** 2, wig = Math.sin(u * 9 + g.d * 20) * (1 - u) * u * 5;
      if (o.to) { x = g.x + (g.tx - g.x) * s + wig; y = g.y + (g.ty - g.y) * u * u; } else { x = g.tx + (g.x - g.tx) * s + wig; y = g.ty + (g.y - g.ty) * s - Math.sin(u * Math.PI) * h * .22; } x = cap(Math.round(x), 0, w - 1); y = cap(Math.round(y), 0, h - 1); if (corner(x, y)) continue; }
    put(x, y, o.full && Math.abs(x + y - o.shine) < 2 ? [255, 255, 255] : pal[g.j]); }
  if (o.ring) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((!x || !y || x === w - 1 || y === h - 1) && !corner(x, y)) put(x, y, [255, 255, 255]); };
