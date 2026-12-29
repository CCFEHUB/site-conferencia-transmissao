// Mede se o tecido volta ao lugar depois de girar. Rodar: node ferramentas/medir.mjs
import './vestir.mjs';
import { readFileSync } from 'node:fs';
const { criarTecido, brisa } = await import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../tecido.js', import.meta.url), 'utf8')));
const d = globalThis.D, { N } = d;
for (const [nome, alvo] of [['meia volta', () => Math.PI], ['volta inteira', () => Math.PI * 2], ['sacudindo', f => f < 150 ? Math.sin(f / 7) * 1.2 : 0]]) {
  const e = criarTecido(d); let g = 0, w = 0, pico = 0, onde = ''; const dist = () => { let m = 0, k = 0; for (let i = 0; i < N; i++) { const h = Math.hypot(...[0, 1, 2].map(q => e.x[i * 3 + q] - d.x[i * 3 + q])); if (h > m) { m = h; k = i; } } return [m, [...d.x.slice(k * 3, k * 3 + 3)].map(v => v.toFixed(2)).join(',')]; };
  const tremor = []; for (let f = 0; f < 420; f++) { const dw = Math.max(-30, Math.min(30, 14 * (alvo(f) - g) - 7.5 * w)); w += dw / 60; g += w / 60; e.quadro({ w, dw }); const [m, k] = dist(); if (m > pico) { pico = m; onde = k; } if (f > 300) tremor.push(Math.max(...e.v.map(Math.abs))); }
  const [m, k] = dist(); console.log(nome, 'pico', pico.toFixed(3), 'em', onde, '| no fim', m.toFixed(3), 'em', k, '| tremor', Math.max(...tremor).toFixed(3));
}
{ const e = criarTecido(d); let m = 0, s = 0, vm = 0, est = 0, n = 0; for (let f = 0; f < 1500; f++) { e.quadro({ ar: brisa(f / 60) }); if (f % 5) continue; n++; let q = 0; for (let i = 0; i < N; i++) { const h = Math.hypot(...[0, 1, 2].map(k => e.x[i * 3 + k] - d.x[i * 3 + k])); if (h > q) q = h; } m = Math.max(m, q); s += q; } console.log('brisa: pico', m.toFixed(3), 'média', (s / n).toFixed(3)); }
