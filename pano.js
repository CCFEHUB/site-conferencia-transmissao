// Liga a simulação (tecido.js) à camiseta: o deslocamento vira uma imagem pequena que a placa de vídeo lê.
import * as THREE from 'three';
import { criarTecido, FPS } from './tecido.js';

const CEL = .05, X0 = -1.02, Y0 = -.91, W = 42, H = 35;
const suave = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

export const GLSL = `uniform sampler2D uPf,uPc;attribute vec2 molde;attribute float lado;attribute vec4 fio;
vec4 peso3(float t){float a=1.-t,b=t*t,c=b*t;return vec4(a*a*a,3.*c-6.*b+4.,3.*(b+t-c)+1.,c)/6.;}
vec3 liso(sampler2D s,vec2 p){vec2 T=vec2(${W}.,${H}.),q=clamp((p-vec2(${X0},${Y0}))/${CEL},vec2(1.),T-2.001),i=floor(q),f=q-i;vec4 a=peso3(f.x),b=peso3(f.y);
  vec2 g0=vec2(a.x+a.y,b.x+b.y),g1=vec2(a.z+a.w,b.z+b.w),h0=(i-.5+vec2(a.y,b.y)/g0)/T,h1=(i+1.5+vec2(a.w,b.w)/g1)/T;
  return g0.y*(g0.x*texture2D(s,h0).xyz+g1.x*texture2D(s,vec2(h1.x,h0.y)).xyz)+g1.y*(g0.x*texture2D(s,vec2(h0.x,h1.y)).xyz+g1.x*texture2D(s,h1).xyz);}
vec3 pano(vec2 m){return lado>.999?liso(uPf,m):lado<.001?liso(uPc,m):mix(liso(uPc,m),liso(uPf,m),lado);}
`;

/** prepara cada pano da peça: de que lado está cada ponto (nas costuras, meio a meio) e a direção do fio */
export function vestir(panos) {
  const costura = [], mapa = new Map(), ch = (P, i) => Math.round(P[i] * 5e3) + ',' + Math.round(P[i + 1] * 5e3) + ',' + Math.round(P[i + 2] * 5e3), [A, B] = panos.map(p => p.g.attributes);
  for (let i = 0; i < A.position.count; i++) mapa.set(ch(A.position.array, i * 3), i); for (let i = 0; i < B.position.count; i++) if (mapa.has(ch(B.position.array, i * 3))) costura.push([B.molde.getX(i), B.molde.getY(i)]);
  const R = .09, casa = new Map(), q = v => Math.floor(v / R); for (const c of costura) { const k = q(c[0]) + ',' + q(c[1]); casa.has(k) ? casa.get(k).push(c) : casa.set(k, [c]); }
  for (const p of panos) {
    const a = p.g.attributes, n = a.position.count, L = new Float32Array(n), T = new Float32Array(n * 3), F4 = new Float32Array(n * 4), P = a.position.array, M = a.molde.array, I = p.g.index.array;
    for (let i = 0; i < n; i++) { const x = M[i * 2], y = M[i * 2 + 1]; let m = R; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (const c of casa.get((q(x) + u) + ',' + (q(y) + w)) || []) m = Math.min(m, Math.hypot(c[0] - x, c[1] - y)); const s = .5 + .5 * suave(0, R, m); L[i] = p.sinal > 0 ? s : 1 - s; }
    for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [I[t], I[t + 1], I[t + 2]], u1 = M[j * 2] - M[i * 2], v1 = M[j * 2 + 1] - M[i * 2 + 1], u2 = M[k * 2] - M[i * 2], v2 = M[k * 2 + 1] - M[i * 2 + 1], D = u1 * v2 - u2 * v1; if (Math.abs(D) < 1e-9) continue; for (let e = 0; e < 3; e++) { const g = ((P[j * 3 + e] - P[i * 3 + e]) * v2 - (P[k * 3 + e] - P[i * 3 + e]) * v1) / D * Math.abs(D); T[i * 3 + e] += g; T[j * 3 + e] += g; T[k * 3 + e] += g; } }
    for (let i = 0; i < n * 3; i += 3) { const h = Math.hypot(T[i], T[i + 1], T[i + 2]) || 1; T[i] /= h; T[i + 1] /= h; T[i + 2] /= h; const j = i / 3 * 4; F4[j] = T[i]; F4[j + 1] = T[i + 1]; F4[j + 2] = T[i + 2]; F4[j + 3] = p.sinal; }
    p.g.setAttribute('lado', new THREE.BufferAttribute(L, 1)); p.g.setAttribute('fio', new THREE.BufferAttribute(F4, 4));
  }
}

export async function criarPano() {
  const buf = await (await fetch('assets/pano.bin')).arrayBuffer(); let o = 0; const pega = (T, n) => { const a = new T(buf, o, n); o += n * 2; return a; }, f32 = (n, e) => Float32Array.from(pega(Int16Array, n), v => v / e);
  const [N, M, w0, h0] = pega(Uint16Array, 4); if (w0 !== W || h0 !== H) throw new Error('pano.bin antigo');
  const d = { N, x: f32(N * 3, 20000), n: f32(N * 3, 32000), preso: f32(N, 32000), a: pega(Uint16Array, M), b: pega(Uint16Array, M), l: f32(M, 25000), c: Float32Array.from(pega(Uint16Array, M), k => [1e-7, 2e-5, 1.2e-4][k]) }, grade = [pega(Int16Array, W * H), pega(Int16Array, W * H)];
  const sim = criarTecido(d), px = grade.map(() => new Uint16Array(W * H * 4)), t = px.map(p => { const x = new THREE.DataTexture(p, W, H, THREE.RGBAFormat, THREE.HalfFloatType); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; });
  // descansa com o vento parado para o ponto zero ser o equilíbrio do próprio aparelho
  for (let i = 0; i < 20; i++) sim.quadro({ freio: 5 }); const Z = Float32Array.from(sim.x), D = new Float32Array(N * 3); let resto = 0, wAnt = 0, tempo = 0, parado = false;
  function envia() { for (let i = 0; i < N * 3; i++) D[i] = parado ? 0 : sim.x[i] - Z[i]; grade.forEach((g, q) => { const p = px[q]; for (let i = 0; i < W * H; i++) { const k = g[i] * 3; for (let e = 0; e < 3; e++) p[i * 4 + e] = THREE.DataUtils.toHalfFloat(D[k + e]); } t[q].needsUpdate = true; }); }
  const B = u => { const a = 1 - u, b = u * u, c = b * u; return [a * a * a / 6, (3 * c - 6 * b + 4) / 6, (3 * (b + u - c) + 1) / 6, c / 6]; }, opc = { w: 0, dw: 0, ar: [0, 0] };
  return {
    U: { uPf: { value: t[0] }, uPc: { value: t[1] } },
    /** giro: ângulo do corpo; w: velocidade do giro */
    anda(dt, giro, w) {
      resto = Math.min(resto + dt, 3 / FPS); if (resto < 1 / FPS) return; const n = Math.floor(resto * FPS); resto -= n / FPS; w = Math.max(-7, Math.min(7, w)); const passo = (w - wAnt) / n;
      for (let i = 0; i < n; i++) { tempo += 1 / FPS; wAnt += passo; opc.w = wAnt; opc.dw = Math.max(-30, Math.min(30, passo * FPS));
        // uma brisa leve que vai e vem, com pausas
        const s = tempo, sopro = Math.max(0, Math.sin(s * .55) * .6 + Math.sin(s * .23 + 1) * .6), k = sopro * (1.5 + .5 * Math.sin(s * 2.1) + .3 * Math.sin(s * 3.7 + 1)), a = .5 + .5 * Math.sin(s * .17), vx = Math.sin(a) * k, vz = Math.cos(a) * k; opc.ar[0] = Math.cos(giro) * vx - Math.sin(giro) * vz; opc.ar[1] = Math.sin(giro) * vx + Math.cos(giro) * vz; sim.quadro(opc); }
      envia();
    },
    /** um toque: afunda o pano em volta do ponto e ele se solta sozinho */
    empurra(p, n, f, raio = .012) { for (let i = 0; i < N; i++) { const k = i * 3, g = f * Math.exp(-((Z[k] - p.x) ** 2 + (Z[k + 1] - p.y) ** 2 + (Z[k + 2] - p.z) ** 2) / raio); sim.v[k] -= n.x * g; sim.v[k + 1] -= n.y * g; sim.v[k + 2] -= n.z * g; } },
    /** o deslocamento em um ponto do molde, igual ao da placa de vídeo */
    em(m, lado, saida) {
      const qx = Math.max(1, Math.min(W - 2.001, (m.x - X0) / CEL)), qy = Math.max(1, Math.min(H - 2.001, (m.y - Y0) / CEL)), i = Math.floor(qx), j = Math.floor(qy), a = B(qx - i), b = B(qy - j); let x = 0, y = 0, z = 0;
      grade.forEach((g, q) => { const w = q ? 1 - lado : lado; if (w < .001) return; for (let u = 0; u < 4; u++) for (let v = 0; v < 4; v++) { const k = g[(j + u - 1) * W + i + v - 1] * 3, h = w * b[u] * a[v]; x += h * D[k]; y += h * D[k + 1]; z += h * D[k + 2]; } }); return saida.set(x, y, z);
    },
    /** para a foto: a peça em repouso; devolve como voltar ao movimento */
    guarda() { parado = true; envia(); return () => { parado = false; envia(); }; },
  };
}
