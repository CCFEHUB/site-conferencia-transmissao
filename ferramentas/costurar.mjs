// Costura e simula a camiseta (tecido + manequim invisível) e grava assets/camiseta.bin.
// Rodar: node ferramentas/costurar.mjs
import { writeFileSync } from 'node:fs';
const src = (await import('node:fs')).readFileSync(new URL('./molde.js', import.meta.url), 'utf8');
const { pano } = await import('data:text/javascript,' + encodeURIComponent(src));
const cel = .0125, faces = [pano(.575, 1, cel), pano(.685, -1, cel)];

/* junta os dois panos pelas costuras */
const X = [], R = [], mapa = new Map(), ids = [];
faces.forEach((f, q) => { ids[q] = f.xy.map(([x, y], i) => { const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4); if (f.costura[i]) { if (mapa.has(k)) return mapa.get(k); mapa.set(k, R.length); } R.push([x, y]); X.push(x, y, f.z[i]); return R.length - 1; }); });
const N = R.length, x = Float64Array.from(X), p = Float64Array.from(X), v = new Float64Array(N * 3);
const A = [], B = [], L = [], C = [], add = (a, b, l, c) => { A.push(a); B.push(b); L.push(l); C.push(c); };
const d2 = (a, b) => Math.hypot(R[a][0] - R[b][0], R[a][1] - R[b][1]);
faces.forEach((f, q) => {
  const ar = new Map(); for (let t = 0; t < f.idx.length; t += 3) { const T = f.idx.slice(t, t + 3).map(i => ids[q][i]); for (let e = 0; e < 3; e++) { const a = T[e], b = T[(e + 1) % 3], k = a < b ? a * N + b : b * N + a; if (!ar.has(k)) ar.set(k, [a, b]); ar.get(k).push(T[(e + 2) % 3]); } }
  for (const [a, b, c, d] of ar.values()) { const l = d2(a, b); if (l > 1e-5) add(a, b, l, 2e-8); if (d !== undefined) { const m = d2(c, d); if (m > 1e-5) add(c, d, m, 6e-6); } }
  const g = f.grade; for (const n of [3, 7]) for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) for (const [a, b] of [[n, 0], [0, n]]) { if (i + a >= g.W || j + b >= g.H) continue; const s = g.id[j * g.W + i], t = g.id[(j + b) * g.W + i + a]; if (s < 0 || t < 0) continue; add(ids[q][s], ids[q][t], d2(ids[q][s], ids[q][t]), n === 3 ? 5e-5 : 3e-4); }
});
const ordem = [...A.keys()]; for (let i = ordem.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
const a = Int32Array.from(ordem, i => A[i]), b = Int32Array.from(ordem, i => B[i]), l = Float64Array.from(ordem, i => L[i]), c = Float64Array.from(ordem, i => C[i]), M = a.length;

/* manequim */
let caps; const KZ = 1.12;
function corpo(abaixa) {
  caps = [[.36, .235, .2], [.16, .235, .195], [-.08, .245, .18], [-.35, .26, .175], [-.65, .27, .18], [-1, .27, .18]].map(([y, h, r]) => [-h, y, 0, h, y, 0, r]);
  caps.push([0, .55, -.02, 0, 1.1, 0, .115]);
  for (const s of [-1, 1]) { caps.push([s * .06, .63, -.02, s * .42, .515, -.01, .09]); const an = Math.atan2(-.36, .30) - abaixa, ox = .44, oy = .485; caps.push([s * ox, oy, 0, s * (ox + Math.cos(an) * .75), oy + Math.sin(an) * .75, .03, .106]); }
}
function sdf(px, py, pz) { pz *= KZ; let m = 1e9; for (const q of caps) { const dx = q[3] - q[0], dy = q[4] - q[1], dz = q[5] - q[2], ax = px - q[0], ay = py - q[1], az = pz - q[2], t = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz))), d = Math.hypot(ax - t * dx, ay - t * dy, az - t * dz) - q[6], h = Math.max(.05 - Math.abs(m - d), 0) / .05; m = Math.min(m, d) - h * h * .05 * .25; } return m; }

const sub = 12, dt = 1 / 60 / sub, quadros = 250, al = c.map(k => k / dt / dt);
for (let f = 0; f < quadros; f++) {
  corpo(.27 * Math.min(1, Math.max(0, (f - 30) / 110)));
  const am = f > 200 ? .97 : .9992, vento = f < 170 ? .5 * Math.sin(f * .11) : 0;
  for (let s = 0; s < sub; s++) {
    for (let i = 0; i < N; i++) { const k = i * 3; v[k] = (v[k] + vento * dt) * am; v[k + 1] = (v[k + 1] - 5.5 * dt) * am; v[k + 2] = (v[k + 2] + vento * .4 * dt) * am; for (let e = 0; e < 3; e++) { p[k + e] = x[k + e]; x[k + e] += v[k + e] * dt; } }
    for (let i = 0; i < M; i++) { const g = a[i] * 3, h = b[i] * 3, dx = x[g] - x[h], dy = x[g + 1] - x[h + 1], dz = x[g + 2] - x[h + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, w = (d - l[i]) / (2 + al[i]) / d; x[g] -= dx * w; x[g + 1] -= dy * w; x[g + 2] -= dz * w; x[h] += dx * w; x[h + 1] += dy * w; x[h + 2] += dz * w; }
    if (s % 2 === 0) for (let i = 0; i < N; i++) { const k = i * 3, d = sdf(x[k], x[k + 1], x[k + 2]) - .008; if (d < 0) { const e = .002, gx = sdf(x[k] + e, x[k + 1], x[k + 2]) - .008 - d, gy = sdf(x[k], x[k + 1] + e, x[k + 2]) - .008 - d, gz = sdf(x[k], x[k + 1], x[k + 2] + e) - .008 - d, n = Math.hypot(gx, gy, gz) || 1; x[k] -= gx / n * d; x[k + 1] -= gy / n * d; x[k + 2] -= gz / n * d; for (let q = 0; q < 3; q++) p[k + q] += (x[k + q] - p[k + q]) * .35; } }
    for (let k = 0; k < N * 3; k++) { v[k] = (x[k] - p[k]) / dt; if (v[k] > 4) v[k] = 4; else if (v[k] < -4) v[k] = -4; }
  }
}
let est = 0; for (let i = 0; i < M; i++) if (c[i] < 1e-7) est = Math.max(est, 0) + Math.hypot(...[0, 1, 2].map(e => x[a[i] * 3 + e] - x[b[i] * 3 + e])) / l[i]; 
/* normais no tecido costurado */
const n = new Float64Array(N * 3); faces.forEach((f, q) => { for (let t = 0; t < f.idx.length; t += 3) { const [i, j, k] = f.idx.slice(t, t + 3).map(z => ids[q][z] * 3), u = [0, 1, 2].map(e => x[j + e] - x[i + e]), w = [0, 1, 2].map(e => x[k + e] - x[i + e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const z of [i, j, k]) for (let e = 0; e < 3; e++) n[z + e] += m[e]; } });
/* arquivo: cabeçalho e, por pano: posição, molde, normal (int16), borda da gola, índices */
const pt = [], cab = [], E = 20000; let min = [9, 9, 9], max = [-9, -9, -9];
faces.forEach((f, q) => { const m = f.xy.length, P = new Int16Array(m * 3), U = new Int16Array(m * 2), Q = new Int16Array(m * 3); f.xy.forEach((u, i) => { const k = ids[q][i] * 3, h = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; for (let e = 0; e < 3; e++) { P[i * 3 + e] = Math.round(x[k + e] * E); Q[i * 3 + e] = Math.round(n[k + e] / h * 32000); min[e] = Math.min(min[e], x[k + e]); max[e] = Math.max(max[e], x[k + e]); } U[i * 2] = Math.round(u[0] * E); U[i * 2 + 1] = Math.round(u[1] * E); }); const G = Uint16Array.from(f.gola), I = Uint16Array.from(f.idx); cab.push(m, G.length, I.length); pt.push(P, U, Q, G, I); });
writeFileSync(new URL('../assets/camiseta.bin', import.meta.url), Buffer.concat([Buffer.from(Uint32Array.from(cab).buffer), ...pt.map(q => Buffer.from(q.buffer))]));
console.log({ N, M, min, max, nan: x.some(q => !isFinite(q)), esticado: est / c.filter(k => k < 1e-7).length });
