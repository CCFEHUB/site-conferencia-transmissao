/* ---------- molde ---------- */
function curva(out, tag, n, p0, p1, p2, p3) {
  for (let i = 0; i < n; i++) { const t = i / n, u = 1 - t; out.push([0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]).concat(tag)); }
}
function molde(golaY) {
  const m = [], reta = (tag, a, b, n = 8) => curva(m, tag, n, a, [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3], [a[0] + (b[0] - a[0]) * 2 / 3, a[1] + (b[1] - a[1]) * 2 / 3], b);
  curva(m, 'gola', 16, [0, golaY], [.11, golaY], [.185, golaY + (.735 - golaY) * .45], [.205, .735]);
  // medidas tiradas da foto da camiseta: comprimento 1.5; o pano tem folga para dar a volta em um corpo com volume de verdade
  curva(m, 'costura', 26, [.205, .735], [.36, .67], [.55, .59], [.655, .43]);
  reta('costura', [.655, .43], [.975, -.03], 14);
  reta('abre', [.975, -.03], [.632, -.2], 12); // punho
  curva(m, 'costura', 10, [.632, -.2], [.63, -.18], [.627, -.13], [.612, -.13]); // a manga nasce baixa e fica encostada no tronco
  curva(m, 'costura', 24, [.612, -.13], [.585, -.16], [.565, -.4], [.575, -.735]);
  curva(m, 'abre', 16, [.575, -.735], [.4, -.755], [.2, -.76], [0, -.76]);
  const e = m.slice(1).reverse().map(([x, y, t], i, a) => [-x, y, t]);
  // a etiqueta descreve o trecho que começa no ponto; ao espelhar, usa a do ponto anterior
  const esq = e.map((p, i) => [p[0], p[1], m[m.length - 1 - i - 1] ? m[m.length - 1 - i - 1][2] : 'gola']);
  return [...m, [0, -.76, 'abre'], ...esq];
}
function perto(pts, x, y) {
  let m = 1e9, r = null, dentro = false;
  for (let i = 0, n = pts.length; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), px = a[0] + t * dx, py = a[1] + t * dy, d = (px - x) ** 2 + (py - y) ** 2;
    if (d < m) { m = d; r = { x: px, y: py, tag: a[2] }; }
    if ((a[1] > y) !== (b[1] > y) && x < dx * (y - a[1]) / dy + a[0]) dentro = !dentro;
  }
  r.d = Math.sqrt(m); r.dentro = dentro; return r;
}
/* ---------- pano: frente ou costas ---------- */
export function pano(golaY, sinal, celula) {
  const pts = molde(golaY), X0 = -1.02, Y0 = -.91, W = Math.ceil(2.04 / celula) + 1, H = Math.ceil(1.7 / celula) + 1, N = W * H;
  const info = new Array(N), u = new Float32Array(N);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) info[j * W + i] = perto(pts, X0 + i * celula, Y0 + j * celula);
  for (const q of info) if (q.dentro && q.d < celula * .32) q.dentro = false; // encosta na borda o que está quase nela
  // inflar: resolve ∇²u = -1, preso nas costuras e solto nas aberturas
  const viz = [];
  for (let k = 0; k < N; k++) if (info[k].dentro) { const v = []; let n = 0; for (const o of [1, -1, W, -W]) { const q = info[k + o]; if (!q) continue; if (q.dentro) { v.push(k + o); n++; } else if (q.tag === 'costura') n += 1 / Math.max(.25, info[k].d / (info[k].d + q.d + 1e-6)); } viz.push([k, v, n || 1]); }
  const h2 = celula * celula;
  for (let it = 0; it < 420; it++) for (const [k, v, n] of viz) { let s = h2; for (let q = 0; q < v.length; q++) s += u[v[q]]; u[k] += 1.88 * (s / n - u[k]); }
  let mx = 0; for (const [k] of viz) mx = Math.max(mx, u[k]);
  const alt = new Float32Array(N); for (const [k] of viz) { const t = Math.sqrt(Math.max(0, u[k] / mx)); alt[k] = .27 * t * (1.25 - .25 * t); }

  const xy = [], zs = [], cost = [], idx = [], id = new Int32Array(N).fill(-1), borda = [];
  const vert = k => {
    if (id[k] >= 0) return id[k];
    const q = info[k], i = k % W, j = (k - i) / W; let x = X0 + i * celula, y = Y0 + j * celula, z;
    if (q.dentro) z = alt[k];
    else { x = q.x; y = q.y; if (q.tag === 'costura') z = 0; else { let s = 0, n = 0; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const o = k + a + b * W; if (!info[o]?.dentro) continue; const w = Math.exp(-(((X0 + (i + a) * celula - x) ** 2 + (Y0 + (j + b) * celula - y) ** 2) / (h2 * 2))); s += alt[o] * w; n += w; } z = n ? s / n : 0; if (q.tag === 'gola') borda.push(xy.length); } }
    id[k] = xy.length; xy.push([x, y]); zs.push(z * sinal); cost.push(!q.dentro && q.tag === 'costura');
    return id[k];
  };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const k = j * W + i, q = [k, k + 1, k + W + 1, k + W]; if (!q.some(c => info[c].dentro)) continue;
    const [a, b, c, d] = q.map(vert); const tr = info[k].dentro === info[k + W + 1].dentro ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
    if (sinal > 0) idx.push(...tr); else for (let t = 0; t < 6; t += 3) idx.push(tr[t], tr[t + 2], tr[t + 1]);
  }
  return { xy, z: zs, costura: cost, idx, gola: borda, grade: { id, W, H } };
}
