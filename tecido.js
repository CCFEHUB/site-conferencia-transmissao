// Simulação do tecido: fios que não esticam, peso, atrito e ar, sobre um corpo invisível.
// O mesmo código prepara o arquivo (ferramentas/vestir.mjs) e roda no site.
const CAPS = (() => { // tronco, pescoço, ombros e braços, já com os braços abaixados
  const c = [[.36, .235, .2], [.16, .235, .195], [-.08, .245, .18], [-.35, .26, .175], [-.65, .27, .18], [-1, .27, .18]].map(([y, h, r]) => [-h, y, 0, h, y, 0, r]); c.push([0, .55, -.02, 0, 1.1, 0, .115]);
  for (const s of [-1, 1]) { c.push([s * .06, .63, -.02, s * .42, .515, -.01, .09]); const an = Math.atan2(-.36, .30) - .27, ox = .44, oy = .485; c.push([s * ox, oy, 0, s * (ox + Math.cos(an) * .75), oy + Math.sin(an) * .75, .03, .106]); } return c;
})();
function sdf(px, py, pz) { pz *= 1.12; let m = 1e9; for (const q of CAPS) { const dx = q[3] - q[0], dy = q[4] - q[1], dz = q[5] - q[2], ax = px - q[0], ay = py - q[1], az = pz - q[2], t = Math.max(0, Math.min(1, (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz))), d = Math.hypot(ax - t * dx, ay - t * dy, az - t * dz) - q[6], h = Math.max(.05 - Math.abs(m - d), 0) / .05; m = Math.min(m, d) - h * h * .0125; } return m; }
// o corpo vira uma grade de distâncias, para a consulta ser barata no celular
const GX = 57, GY = 57, GZ = 29, BX = -1.12, BY = -1.12, BZ = -.42, GP = .04, BZP = .03; let corpo = null;
function fazCorpo() { corpo = new Float32Array(GX * GY * GZ); for (let k = 0, i = 0; k < GZ; k++) for (let j = 0; j < GY; j++) for (let e = 0; e < GX; e++, i++) corpo[i] = sdf(BX + e * GP, BY + j * GP, BZ + k * BZP); }

export const FPS = 60, SUB = 5, G = 13;
/** d: { N, x (posição de equilíbrio), n (normais), a, b (fios), l (comprimentos), c (folga), preso } */
export function criarTecido(d) {
  if (!corpo) fazCorpo(); const { N, a, b, l, c } = d, M = a.length, E = d.x, x = Float32Array.from(E), p = new Float32Array(N * 3), v = new Float32Array(N * 3), dt = 1 / FPS / SUB, al = Float32Array.from(c, k => k / dt / dt), g3 = [0, 0, 0];
  const manga = Float32Array.from({ length: N }, (_, i) => { const q = Math.max(0, Math.min(1, (Math.abs(E[i * 3]) - .42) / .16)); return q * q * (3 - 2 * q); }); // a manga veste o braço: acompanha mais de perto que a barra
  let t = 0;
  function longe(px, py, pz) { // distância ao corpo e direção para fora
    let i = (px - BX) / GP, j = (py - BY) / GP, k = (pz - BZ) / BZP; i = Math.max(0, Math.min(GX - 1.001, i)); j = Math.max(0, Math.min(GY - 1.001, j)); k = Math.max(0, Math.min(GZ - 1.001, k)); const I = i | 0, J = j | 0, K = k | 0, u = i - I, w = j - J, q = k - K, o = K * GY * GX + J * GX + I, X = 1, Y = GX, Z = GX * GY, s = corpo;
    const a0 = s[o], a1 = s[o + X], a2 = s[o + Y], a3 = s[o + X + Y], b0 = s[o + Z], b1 = s[o + Z + X], b2 = s[o + Z + Y], b3 = s[o + Z + X + Y];
    const e0 = a0 + (a1 - a0) * u, e1 = a2 + (a3 - a2) * u, f0 = b0 + (b1 - b0) * u, f1 = b2 + (b3 - b2) * u, h0 = e0 + (e1 - e0) * w, h1 = f0 + (f1 - f0) * w;
    g3[0] = (((a1 - a0) * (1 - w) + (a3 - a2) * w) * (1 - q) + ((b1 - b0) * (1 - w) + (b3 - b2) * w) * q) / GP; g3[1] = ((e1 - e0) * (1 - q) + (f1 - f0) * q) / GP; g3[2] = (h1 - h0) / BZP; return h0 + (h1 - h0) * q;
  }
  /** um quadro (1/60 s). w: velocidade de giro do corpo; dw: aceleração; ar: [x, z] vento visto do corpo; volta: força que recoloca a peça no lugar */
  function quadro({ w = 0, dw = 0, ar = [0, 0], freio = .6, volta = 5, peso = 1 } = {}) {
    for (let s = 0; s < SUB; s++) {
      t += dt; const am = Math.exp(-freio * dt);
      for (let i = 0; i < N; i++) {
        const k = i * 3, px = x[k], py = x[k + 1], pz = x[k + 2], nx = d.n[k], ny = d.n[k + 1], nz = d.n[k + 2], pr = d.preso[i];
        // o corpo é a referência: ao girar, o tecido sente a inércia
        let fx = -dw * pz + w * w * px - 2 * w * v[k + 2], fy = -G * peso, fz = dw * px + w * w * pz + 2 * w * v[k];
        // ar: só empurra de frente para o pano
        const rx = ar[0] - v[k] - w * pz, ry = -v[k + 1], rz = ar[1] - v[k + 2] + w * px, e = (rx * nx + ry * ny + rz * nz) * 2.4; fx += nx * e; fy += ny * e; fz += nz * e;
        const m = volta + pr * 900 + (volta ? manga[i] * 150 : 0); fx += (E[k] - px) * m; fy += (E[k + 1] - py) * m; fz += (E[k + 2] - pz) * m; const q = pr > .01 ? am * Math.exp(-pr * 30 * dt) : am * (1 - manga[i] * 9 * dt);
        v[k] = (v[k] + fx * dt) * q; v[k + 1] = (v[k + 1] + fy * dt) * q; v[k + 2] = (v[k + 2] + fz * dt) * q; for (let h = 0; h < 3; h++) { p[k + h] = x[k + h]; x[k + h] += v[k + h] * dt; }
      }
      for (let i = 0; i < M; i++) { const g = a[i] * 3, h = b[i] * 3, dx = x[g] - x[h], dy = x[g + 1] - x[h + 1], dz = x[g + 2] - x[h + 2], q = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, r = (q - l[i]) / (2 + al[i]) / q; x[g] -= dx * r; x[g + 1] -= dy * r; x[g + 2] -= dz * r; x[h] += dx * r; x[h + 1] += dy * r; x[h + 2] += dz * r; }
      for (let i = 0; i < N; i++) { const k = i * 3, q = longe(x[k], x[k + 1], x[k + 2]) - .012; if (q < 0) { const h = Math.hypot(g3[0], g3[1], g3[2]) || 1; for (let e = 0; e < 3; e++) { x[k + e] -= g3[e] / h * q; p[k + e] += (x[k + e] - p[k + e]) * .3; } } }
      for (let k = 0; k < N * 3; k++) { v[k] = Math.max(-5, Math.min(5, (x[k] - p[k]) / dt)); }
    }
  }
  return { x, v, quadro, volta() { x.set(E); v.fill(0); } };
}
