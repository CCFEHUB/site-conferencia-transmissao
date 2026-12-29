// Costura e simula a camiseta (tecido + manequim invisível) e grava assets/camiseta.bin.
// Rodar: node ferramentas/costurar.mjs
import { writeFileSync } from 'node:fs';
const src = (await import('node:fs')).readFileSync(new URL('./molde.js', import.meta.url), 'utf8');
const { pano } = await import('data:text/javascript,' + encodeURIComponent(src));
// caimento boxy: tronco largo e reto, ombro caído, braço no mesmo ângulo da manga (P no ambiente troca qualquer valor para testar)
const P = { tronco: [[-1.2, .18, .27, 0], [-.4, .18, .27, 0], [-.08, .175, .275, .01], [.18, .18, .26, .01], [.36, .17, .205, -.01], [.5, .13, .135, -.02], [.62, .05, .11, -.02], [1.2, 0, .11, 0]], ombro: .09, omb: .42, omy: .455, apoia: .8, fundo: 1, braco: [[.42, .36, .53, -.32, .115], [.46, .38, .67, -.32, .115]], abre: .02, g: 9, duro: 20, ...JSON.parse(process.env.P || '{}') }, cel = P.cel || .015, faces = [pano(.575, 1, cel), pano(.685, -1, cel)];

/* junta os dois panos pelas costuras */
const X = [], R = [], mapa = new Map(), ids = [];
faces.forEach((f, q) => { ids[q] = f.xy.map(([x, y], i) => { const k = Math.round(x * 1e4) + ',' + Math.round(y * 1e4); if (f.costura[i]) { if (mapa.has(k)) return mapa.get(k); mapa.set(k, R.length); } R.push([x, y]); X.push(x, y, f.z[i]); return R.length - 1; }); });
const N = R.length, x = Float64Array.from(X), p = Float64Array.from(X), v = new Float64Array(N * 3);
const solta = new Map(), fios = []; // fios da beirada (barra, punhos, gola) e do meio do pano
const A = [], B = [], L = [], C = [], add = (a, b, l, c) => { A.push(a); B.push(b); L.push(l); C.push(c); };
const d2 = (a, b) => Math.hypot(R[a][0] - R[b][0], R[a][1] - R[b][1]);
faces.forEach((f, q) => {
  const ar = new Map(); for (let t = 0; t < f.idx.length; t += 3) { const T = f.idx.slice(t, t + 3).map(i => ids[q][i]); for (let e = 0; e < 3; e++) { const a = T[e], b = T[(e + 1) % 3], k = a < b ? a * N + b : b * N + a; if (!ar.has(k)) ar.set(k, [a, b]); ar.get(k).push(T[(e + 2) % 3]); } }
  for (const [a, b, c, d] of ar.values()) { const l = d2(a, b); if (l > 1e-5) add(a, b, l, 2e-8); fios.push([a, b, d === undefined]); if (d === undefined) { solta.set(a, 1); solta.set(b, 1); } if (d !== undefined) { const m = d2(c, d); if (m > 1e-5) add(c, d, m, 6e-6); } }
  const g = f.grade; for (const n of [3, 7]) for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) for (const [a, b] of [[n, 0], [0, n]]) { if (i + a >= g.W || j + b >= g.H) continue; const s = g.id[j * g.W + i], t = g.id[(j + b) * g.W + i + a]; if (s < 0 || t < 0) continue; add(ids[q][s], ids[q][t], d2(ids[q][s], ids[q][t]), n === 3 ? 5e-5 : 3e-4); }
});
let sem = 7; const sorte = () => (sem = sem * 16807 % 2147483647) / 2147483647, ordem = [...A.keys()]; for (let i = ordem.length - 1; i > 0; i--) { const j = sorte() * (i + 1) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
const a = Int32Array.from(ordem, i => A[i]), b = Int32Array.from(ordem, i => B[i]), l = Float64Array.from(ordem, i => L[i]), c = Float64Array.from(ordem, i => C[i]), M = a.length;

/* manequim */
// tronco: em cada altura [y, meia-largura reta, raio, centro z], ligado sem degraus; depois ombros e braços (cápsulas)
let caps; const TR = P.tronco;
function corpo(abaixa) {
  caps = [];
  for (const s of [-1, 1]) { caps.push([s * .06, .62, -.02, s * P.omb, P.omy, -.01, P.ombro]); const gira = (px, py) => { const c = Math.cos(abaixa), z = Math.sin(abaixa), u = px - .45, w = py - .42; return [s * (.45 + u * c - w * z), .42 + u * z + w * c]; }; for (const [ax, ay, bx, by, r] of P.braco) { const [e, f] = gira(ax, ay), [g, h] = gira(bx, by); caps.push([e, f, 0, g, h, 0, r, 1]); } }
}
// corte do tronco: oval cheio, como o de uma pessoa
function oval(x, z, a, b) { const n = 2.5, u = Math.abs(x) / a, w = Math.abs(z) / b, f = Math.pow(Math.pow(u, n) + Math.pow(w, n), 1 / n); if (f < .05) return -b; const gx = Math.pow(u / f, n - 1) / a, gz = Math.pow(w / f, n - 1) / b; return (f - 1) / Math.hypot(gx, gz); }
function sdf(px, py, pz) { let i = 0; while (i < TR.length - 2 && py > TR[i + 1][0]) i++; const A = TR[i], B = TR[i + 1]; let k = Math.max(0, Math.min(1, (py - A[0]) / (B[0] - A[0]))); k = k * k * (3 - 2 * k); const mi = e => A[e] + (B[e] - A[e]) * k; let m = oval(px, pz - mi(3), mi(1) + mi(2), mi(2));
  for (const q of caps) { const dx = q[3] - q[0], dy = q[4] - q[1], dz = q[5] - q[2], ax = px - q[0], ay = py - q[1], az = (pz - q[2]) * (q[7] ? P.fundo : 1), t = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz))), d = Math.hypot(ax - t * dx, ay - t * dy, az - t * dz) - q[6], h = Math.max(.05 - Math.abs(m - d), 0) / .05; m = Math.min(m, d) - h * h * .0125; } return m; }

/* a manga encosta no tronco e não o atravessa: guarda até onde o tronco chega em cada altura e profundidade */
const GB = Math.max(.02, cel * 1.3), BW = 40, BH = 60, tronco = [], mangas = [];
for (let i = 0; i < N; i++) { const [u, w] = R[i], q = Math.abs(u); if (w < .3 && q > .3 && (q < .6 || w < -.25)) tronco.push(i); else if (w < .12 && q > .604 && w > -.25) mangas.push(i); }
const lim = new Float64Array(BW * BH * 2), quem = new Int32Array(BW * BH * 2);
function encosta() {
  lim.fill(-9); const casa = i => { const k = i * 3, u = Math.round(x[k + 2] / GB) + BW / 2, w = Math.round((x[k + 1] + .8) / GB); return u < 0 || u >= BW || w < 0 || w >= BH ? -1 : (R[i][0] > 0 ? BW * BH : 0) + w * BW + u; };
  for (const i of tronco) { const c = casa(i), q = Math.abs(x[i * 3]); if (c >= 0 && q > lim[c]) { lim[c] = q; quem[c] = i; } }
  for (const i of mangas) { const c = casa(i); if (c < 0 || lim[c] < 0) continue; const s = Math.sign(R[i][0]), d = lim[c] + .007 - x[i * 3] * s; if (d < 0 && d > -.12 && Math.abs(R[i][0]) < .69 && R[i][1] < .02) { const m = Math.max(d, -.004) * (P.apoia ?? .5); x[i * 3] += s * m * .6; x[quem[c] * 3] -= s * m * .4; } // a ponta de baixo do punho descansa no tronco
    if (d > 0 && d < .25) { const m = Math.min(d, .02); x[i * 3] += s * m * .6; x[quem[c] * 3] -= s * m * .4; p[i * 3] += s * m * .5; p[quem[c] * 3] -= s * m * .3; } }
}
// os dois lados caem iguais: cada ponto tem o seu espelho
const chave = (u, w, q) => Math.round(u * 1e4) + ',' + Math.round(w * 1e4) + ',' + q, achar = new Map(), par = new Int32Array(N).fill(-1);
faces.forEach((f, q) => f.xy.forEach(([u, w], i) => achar.set(chave(u, w, q), ids[q][i]))); faces.forEach((f, q) => f.xy.forEach(([u, w], i) => { const j = achar.get(chave(-u, w, q)); if (j !== undefined) par[ids[q][i]] = j; }));
console.log('sem espelho', par.filter(j => j < 0).length);
function espelha() { for (let i = 0; i < N; i++) { const j = par[i]; if (j < 0 || j < i) continue; for (const A of [x, v]) { const X = (A[i * 3] - A[j * 3]) / 2, Y = (A[i * 3 + 1] + A[j * 3 + 1]) / 2, Z = (A[i * 3 + 2] + A[j * 3 + 2]) / 2; A[i * 3] = X; A[j * 3] = -X; A[i * 3 + 1] = A[j * 3 + 1] = Y; A[i * 3 + 2] = A[j * 3 + 2] = Z; } } }
const sub = 12, dt = 1 / 60 / sub, quadros = 250, al = c.map(k => k / (k > 1e-6 ? (P.duro || 1) : 1) / dt / dt);
for (let f = 0; f < quadros; f++) {
  corpo(P.abre * (1 - Math.min(1, Math.max(0, (f - 30) / 110))));
  espelha();
  const am = f > 200 ? .97 : .9992, vento = f < 170 ? (P.vento ?? 0) * Math.sin(f * .11) : 0;
  for (let s = 0; s < sub; s++) {
    for (let i = 0; i < N; i++) { const k = i * 3; v[k] = (v[k] + vento * dt) * am; v[k + 1] = (v[k + 1] - (P.g || 5.5) * dt) * am; v[k + 2] = (v[k + 2] + vento * .4 * dt) * am; for (let e = 0; e < 3; e++) { p[k + e] = x[k + e]; x[k + e] += v[k + e] * dt; } }
    for (let i = 0; i < M; i++) { const g = a[i] * 3, h = b[i] * 3, dx = x[g] - x[h], dy = x[g + 1] - x[h + 1], dz = x[g + 2] - x[h + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, w = (d - l[i]) / (2 + al[i]) / d; x[g] -= dx * w; x[g + 1] -= dy * w; x[g + 2] -= dz * w; x[h] += dx * w; x[h + 1] += dy * w; x[h + 2] += dz * w; }
    if (s % 2 === 0) for (let i = 0; i < N; i++) { const k = i * 3, d = sdf(x[k], x[k + 1], x[k + 2]) - .008; if (d < 0) { const e = .002, gx = sdf(x[k] + e, x[k + 1], x[k + 2]) - .008 - d, gy = sdf(x[k], x[k + 1] + e, x[k + 2]) - .008 - d, gz = sdf(x[k], x[k + 1], x[k + 2] + e) - .008 - d, n = Math.hypot(gx, gy, gz) || 1; x[k] -= gx / n * d; x[k + 1] -= gy / n * d; x[k + 2] -= gz / n * d; for (let q = 0; q < 3; q++) p[k + q] += (x[k + q] - p[k + q]) * .35; } }
    encosta();
    for (let k = 0; k < N * 3; k++) { v[k] = (x[k] - p[k]) / dt; if (v[k] > 4) v[k] = 4; else if (v[k] < -4) v[k] = -4; }
  }
}
let est = 0; for (let i = 0; i < M; i++) if (c[i] < 1e-7) est = Math.max(est, 0) + Math.hypot(...[0, 1, 2].map(e => x[a[i] * 3 + e] - x[b[i] * 3 + e])) / l[i]; 
/* passa a ferro: tira ruguinhas menores que ~3 cm sem encolher a peça (Taubin); a beirada só alisa ao longo dela mesma */
const viz = Array.from({ length: N }, () => []); for (const [i, j, beira] of fios) { if (!solta.has(i) || beira) viz[i].push(j * 3); if (!solta.has(j) || beira) viz[j].push(i * 3); }
const dono = new Int8Array(N), canto = new Set(); ids.forEach((l, q) => l.forEach(i => { dono[i] |= 1 << q; })); for (const i of solta.keys()) if (dono[i] === 3) canto.add(i); // as pontas da barra ficam retas
for (let it = 0; it < (P.ferro ?? 120) * 2; it++) { const o = Float64Array.from(x), k = it % 2 ? -.615 : .6; for (let i = 0; i < N; i++) { const V = viz[i], m = V.length; if (m < 2 || canto.has(i)) continue; for (let e = 0; e < 3; e++) { let z = 0; for (const j of V) z += o[j + e]; x[i * 3 + e] += k * (z / m - o[i * 3 + e]); } } }
// o pano que sobra embaixo do braço fazia uma dobra no tronco: ali cada fio vertical é esticado até a barra; a curva em volta do corpo não muda
{ const rampa = (a, b, q) => { q = Math.max(0, Math.min(1, (q - a) / (b - a))); return q * q * (3 - 2 * q); }, peso = R.map(([u, w]) => { const q = Math.abs(u); return q > .613 || (w > -.13 && q > .6) ? 0 : rampa(P.a0 ?? -.72, P.a1 ?? -.5, w) * (1 - rampa(P.a2 ?? 0, P.a3 ?? .5, w)); });
  const lig = viz.map((V, i) => { let s = 0; const l = V.map(j => { const du = R[j / 3][0] - R[i][0], dw = R[j / 3][1] - R[i][1], h = du * du + dw * dw || 1, k = (dw * dw / h) ** (P.reto ?? 20) + .002; s += k; return [j, k]; }); return l.map(([j, k]) => [j, k / s]); }), quais = [...peso.keys()].filter(i => peso[i] > .001 && !canto.has(i));
  for (let it = 0; it < (P.estica ?? 900) * (.0125 / cel) ** 2; it++) { const o = Float64Array.from(x); for (const i of quais) for (let e = 0; e < 3; e++) { let z = 0; for (const [j, k] of lig[i]) z += o[j + e] * k; x[i * 3 + e] += .7 * peso[i] * (z - o[i * 3 + e]); } }
  for (let it = 0; it < 160; it++) { const o = Float64Array.from(x), k = it % 2 ? -.62 : .6; for (const i of quais) { const V = viz[i], f = rampa(.02, .3, peso[i]); for (let e = 0; e < 3; e++) { let z = 0; for (const j of V) z += o[j + e]; x[i * 3 + e] += k * f * (z / V.length - o[i * 3 + e]); } } } } // e um último ferro, para a costura do lado sair lisa
// lado do tronco, do punho até a barra: frente e costas viram uma superfície só (ajuste local de grau 2), sem marca na emenda
{ const rampa = (a, b, q) => { q = Math.max(0, Math.min(1, (q - a) / (b - a))); return q * q * (3 - 2 * q); }, face = new Int8Array(N), beira = []; ids.forEach((l, q) => l.forEach((i, k) => { if (faces[q].costura[k]) face[i] = 0; else face[i] = q ? -1 : 1; }));
  for (let i = 0; i < N; i++) if (!face[i] && R[i][0] > .5 && R[i][0] < .613 && R[i][1] < -.128) beira.push(R[i]); beira.sort((a, b) => a[1] - b[1]);
  const borda = w => { let k = 1; while (k < beira.length - 1 && beira[k][1] < w) k++; const [a, b] = [beira[k - 1], beira[k]], t = Math.max(0, Math.min(1, (w - a[1]) / (b[1] - a[1] || 1))); return a[0] + (b[0] - a[0]) * t; };
  for (const lado of [-1, 1]) { const pts = []; for (let i = 0; i < N; i++) { const [u, w] = R[i], q = u * lado; if (q > .3 && w < -.128 && q < .6135) pts.push([i, face[i] * (borda(w) - q), w]); }
    for (let volta = 0; volta < (P.voltas ?? 3); volta++) { const o = Float64Array.from(x), raio = P.raio ?? .13;
      for (const [i, s0, w0] of pts) { const peso = rampa(.2, .08, Math.abs(s0)) * rampa(-.15, -.2, w0); if (peso < .001) continue; const A = Array.from({ length: 6 }, () => new Float64Array(9));
        for (const [j, s1, w1] of pts) { const a = (s1 - s0) / raio, b = (w1 - w0) / raio, d = a * a + b * b; if (d > 1) continue; const g = (1 - d) ** 2, B = [1, a, b, a * a, a * b, b * b]; for (let m = 0; m < 6; m++) { for (let n = 0; n < 6; n++) A[m][n] += g * B[m] * B[n]; for (let e = 0; e < 3; e++) A[m][6 + e] += g * B[m] * o[j * 3 + e]; } }
        for (let m = 0; m < 6; m++) { A[m][m] += 1e-7; for (let n = 0; n < 6; n++) { if (n === m) continue; const f = A[n][m] / A[m][m]; for (let e = m; e < 9; e++) A[n][e] -= f * A[m][e]; } }
        for (let e = 0; e < 3; e++) x[i * 3 + e] += peso * (A[0][6 + e] / A[0][0] - o[i * 3 + e]); } } } }
// triângulos inteiros em cima da costura ficam dobrados sobre si mesmos e aparecem como furinhos: saem
for (const f of faces) { const I = []; for (let t = 0; t < f.idx.length; t += 3) { const T = f.idx.slice(t, t + 3); if (!T.every(i => f.costura[i])) I.push(...T); } f.idx = I; }
/* normais no tecido costurado */
const n = new Float64Array(N * 3); faces.forEach((f, q) => { for (let t = 0; t < f.idx.length; t += 3) { const [i, j, k] = f.idx.slice(t, t + 3).map(z => ids[q][z] * 3), u = [0, 1, 2].map(e => x[j + e] - x[i + e]), w = [0, 1, 2].map(e => x[k + e] - x[i + e]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const z of [i, j, k]) for (let e = 0; e < 3; e++) n[z + e] += m[e]; } });
/* arquivo: cabeçalho e, por pano: posição, molde, normal (int16), borda da gola, índices */
const pt = [], cab = [], E = 20000; let min = [9, 9, 9], max = [-9, -9, -9];
faces.forEach((f, q) => { const m = f.xy.length, P = new Int16Array(m * 3), U = new Int16Array(m * 2), Q = new Int16Array(m * 3); f.xy.forEach((u, i) => { const k = ids[q][i] * 3, h = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; for (let e = 0; e < 3; e++) { P[i * 3 + e] = Math.round(x[k + e] * E); Q[i * 3 + e] = Math.round(n[k + e] / h * 32000); min[e] = Math.min(min[e], x[k + e]); max[e] = Math.max(max[e], x[k + e]); } U[i * 2] = Math.round(u[0] * E); U[i * 2 + 1] = Math.round(u[1] * E); }); const G = Uint16Array.from(f.gola), I = Uint16Array.from(f.idx); cab.push(m, G.length, I.length); pt.push(P, U, Q, G, I); });
writeFileSync(P.sai || new URL('../assets/camiseta.bin', import.meta.url), Buffer.concat([Buffer.from(Uint32Array.from(cab).buffer), ...pt.map(q => Buffer.from(q.buffer))]));
console.log({ N, M, min, max, nan: x.some(q => !isFinite(q)), esticado: est / c.filter(k => k < 1e-7).length });
