// Simulação do tecido: fios que não esticam, peso, atrito e ar, sobre um corpo invisível.
// O mesmo código prepara o arquivo (ferramentas/vestir.mjs) e roda no site.
// tronco oval: [altura, meia-largura reta, raio, centro z]; as mesmas medidas de ferramentas/costurar.mjs, com um dedo de folga
const TR = [[-1.2, .17, .26, 0], [-.4, .17, .26, 0], [-.08, .165, .265, .01], [.18, .17, .25, .01], [.36, .16, .2, -.01], [.5, .13, .135, -.02], [.62, .05, .11, -.02], [1.2, 0, .11, 0]];
const CAPS = []; for (const s of [-1, 1]) CAPS.push([s * .06, .62, -.02, s * .42, .455, -.01, .09], [s * .42, .36, 0, s * .53, -.32, 0, .11], [s * .46, .38, 0, s * .67, -.32, 0, .11]);
function oval(x, z, a, b) { const n = 2.5, u = Math.abs(x) / a, w = Math.abs(z) / b, f = Math.pow(Math.pow(u, n) + Math.pow(w, n), 1 / n); if (f < .05) return -b; const gx = Math.pow(u / f, n - 1) / a, gz = Math.pow(w / f, n - 1) / b; return (f - 1) / Math.hypot(gx, gz); }
function sdf(px, py, pz) {
  let i = 0; while (i < TR.length - 2 && py > TR[i + 1][0]) i++; const A = TR[i], B = TR[i + 1]; let k = Math.max(0, Math.min(1, (py - A[0]) / (B[0] - A[0]))); k = k * k * (3 - 2 * k); const mi = e => A[e] + (B[e] - A[e]) * k; let m = oval(px, pz - mi(3), mi(1) + mi(2), mi(2));
  for (const q of CAPS) { const dx = q[3] - q[0], dy = q[4] - q[1], dz = q[5] - q[2], ax = px - q[0], ay = py - q[1], az = pz - q[2], t = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz))), d = Math.hypot(ax - t * dx, ay - t * dy, az - t * dz) - q[6], h = Math.max(.05 - Math.abs(m - d), 0) / .05; m = Math.min(m, d) - h * h * .0125; }
  return m;
}
// o corpo vira uma grade de distâncias, para a consulta ser barata no celular
const GX = 57, GY = 57, GZ = 29, BX = -1.12, BY = -1.12, BZ = -.42, GP = .04, BZP = .03; let corpo = null;
function fazCorpo() { corpo = new Float32Array(GX * GY * GZ); for (let k = 0, i = 0; k < GZ; k++) for (let j = 0; j < GY; j++) for (let e = 0; e < GX; e++, i++) corpo[i] = sdf(BX + e * GP, BY + j * GP, BZ + k * BZP); }

export const FPS = 60, SUB = 5, G = 13;
/** uma brisa que vai e vem, com pausas: [x, z] em um instante s */
export function brisa(s, forca = 1.5) { const sopro = Math.max(0, Math.sin(s * .8) * .55 + Math.sin(s * .37 + 1) * .55 + .12), k = forca * sopro * (3 + .9 * Math.sin(s * 2.3) + .5 * Math.sin(s * 4.1 + 1)), a = .5 + .9 * Math.sin(s * .21); return [Math.sin(a) * k, Math.cos(a) * k]; }
/** d: { N, x (posição de equilíbrio), n (normais), a, b (fios), l (comprimentos), c (folga), preso } */
export function criarTecido(d) {
  if (!corpo) fazCorpo(); const { N, a, b, l, c } = d, M = a.length, E = d.x, x = Float32Array.from(E), p = new Float32Array(N * 3), v = new Float32Array(N * 3), dt = 1 / FPS / SUB, al = Float32Array.from(c, k => k / dt / dt), g3 = [0, 0, 0];
  const manga = Float32Array.from({ length: N }, (_, i) => { const q = Math.max(0, Math.min(1, (Math.abs(E[i * 3]) - .44) / .12)); return q * q * (3 - 2 * q); }); // a manga veste o braço: acompanha mais de perto que a barra
  let t = 0; const folga = new Float32Array(N).fill(.012);
  function longe(px, py, pz) { // distância ao corpo e direção para fora
    let i = (px - BX) / GP, j = (py - BY) / GP, k = (pz - BZ) / BZP; i = Math.max(0, Math.min(GX - 1.001, i)); j = Math.max(0, Math.min(GY - 1.001, j)); k = Math.max(0, Math.min(GZ - 1.001, k)); const I = i | 0, J = j | 0, K = k | 0, u = i - I, w = j - J, q = k - K, o = K * GY * GX + J * GX + I, X = 1, Y = GX, Z = GX * GY, s = corpo;
    const a0 = s[o], a1 = s[o + X], a2 = s[o + Y], a3 = s[o + X + Y], b0 = s[o + Z], b1 = s[o + Z + X], b2 = s[o + Z + Y], b3 = s[o + Z + X + Y];
    const e0 = a0 + (a1 - a0) * u, e1 = a2 + (a3 - a2) * u, f0 = b0 + (b1 - b0) * u, f1 = b2 + (b3 - b2) * u, h0 = e0 + (e1 - e0) * w, h1 = f0 + (f1 - f0) * w;
    g3[0] = (((a1 - a0) * (1 - w) + (a3 - a2) * w) * (1 - q) + ((b1 - b0) * (1 - w) + (b3 - b2) * w) * q) / GP; g3[1] = ((e1 - e0) * (1 - q) + (f1 - f0) * q) / GP; g3[2] = (h1 - h0) / BZP; return h0 + (h1 - h0) * q;
  }
  if (!d.livre) for (let i = 0; i < N; i++) folga[i] = Math.min(.012, longe(E[i * 3], E[i * 3 + 1], E[i * 3 + 2])); // pano espremido entre a manga e o tronco descansa ali, sem ser empurrado de um lado para o outro
  /** um quadro (1/60 s). w: velocidade de giro do corpo; dw: aceleração; ar: [x, z] vento visto do corpo; volta: força que recoloca a peça no lugar */
  function quadro({ w = 0, dw = 0, ar = [0, 0], freio = .6, volta = 3.5, peso = 1 } = {}) {
    for (let s = 0; s < SUB; s++) {
      t += dt; const am = Math.exp(-freio * dt);
      for (let i = 0; i < N; i++) {
        const k = i * 3, px = x[k], py = x[k + 1], pz = x[k + 2], nx = d.n[k], ny = d.n[k + 1], nz = d.n[k + 2], pr = d.preso[i];
        // o corpo é a referência: ao girar, o tecido sente a inércia
        let fx = -dw * pz + w * w * px - 2 * w * v[k + 2], fy = -G * peso, fz = dw * px + w * w * pz + 2 * w * v[k];
        // ar: só empurra de frente para o pano
        const rx = ar[0] - v[k] - w * pz, ry = -v[k + 1], rz = ar[1] - v[k + 2] + w * px, e = (rx * nx + ry * ny + rz * nz) * 2.4; fx += nx * e; fy += ny * e; fz += nz * e;
        const m = volta + pr * 900 + (volta ? manga[i] * 80 : 0); fx += (E[k] - px) * m; fy += (E[k + 1] - py) * m; fz += (E[k + 2] - pz) * m; const q = pr > .01 ? am * Math.exp(-pr * 30 * dt) : am * (1 - manga[i] * 6 * dt);
        v[k] = (v[k] + fx * dt) * q; v[k + 1] = (v[k + 1] + fy * dt) * q; v[k + 2] = (v[k + 2] + fz * dt) * q; for (let h = 0; h < 3; h++) { p[k + h] = x[k + h]; x[k + h] += v[k + h] * dt; }
      }
      for (let i = 0; i < M; i++) { const g = a[i] * 3, h = b[i] * 3, dx = x[g] - x[h], dy = x[g + 1] - x[h + 1], dz = x[g + 2] - x[h + 2], q = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, r = (q - l[i]) / (2 + al[i]) / q; x[g] -= dx * r; x[g + 1] -= dy * r; x[g + 2] -= dz * r; x[h] += dx * r; x[h + 1] += dy * r; x[h + 2] += dz * r; }
      for (let i = 0; i < N; i++) { const k = i * 3, q = longe(x[k], x[k + 1], x[k + 2]) - folga[i]; if (q < 0) { const h = Math.hypot(g3[0], g3[1], g3[2]) || 1; for (let e = 0; e < 3; e++) { x[k + e] -= g3[e] / h * q; p[k + e] += (x[k + e] - p[k + e]) * .3; } } }
      for (let k = 0; k < N * 3; k++) { v[k] = Math.max(-5, Math.min(5, (x[k] - p[k]) / dt)); }
    }
  }
  return { x, v, quadro, volta() { x.set(E); v.fill(0); } };
}
