// O chuvisco que cobre a camiseta. A pessoa raspa com o dedo (ou passa o mouse) e a imagem aparece.
export function criarRaspa(caixa, { calmo, aoAbrir }) {
  const cv = caixa.querySelector('canvas'), c = cv.getContext('2d'), G = 3; let W = 0, H = 0, im, px, M, ult = null, estado = 'fora', q = 0, visto = false, brilho = 1;
  function mede() { const w = Math.ceil(caixa.clientWidth / G), h = Math.ceil(caixa.clientHeight / G); if (!w || (w === W && h === H)) return; const velho = M && soma() < .97; W = cv.width = w; H = cv.height = h; im = c.createImageData(W, H); px = new Uint32Array(im.data.buffer); M = new Uint8Array(W * H).fill(estado === 'some' || velho ? 0 : 255); if (velho && estado === 'raspa') abre(); pinta(); }
  const soma = () => { let s = 0, n = 0; for (let i = 0; i < M.length; i += 13) { s += M[i]; n++; } return s / n / 255; };
  function pinta() { // números sorteados rápido: um só gerador por quadro
    let z = (Math.random() * 4294967295) >>> 0 || 1; const t = performance.now() / 1000, faixa = (t * 38) % (H * 1.4) - H * .2;
    for (let y = 0, i = 0; y < H; y++) { const claro = Math.abs(y - faixa) < H * .07 ? 1.35 : 1, lin = (y & 1 ? .8 : 1) * claro * brilho; for (let x = 0; x < W; x++, i++) { const a = M[i]; if (!a) { px[i] = 0; continue; } z ^= z << 13; z ^= z >>> 17; z ^= z << 5; const r = (z >>> 24) / 255, v = Math.min(255, (14 + r * r * 190) * lin) | 0; px[i] = a << 24 | v << 16 | v << 8 | v; } }
    c.putImageData(im, 0, 0);
  }
  function risca(x, y) { const R = Math.max(21, Math.min(W, H) * .13), R2 = R * R; for (let j = Math.max(0, y - R | 0); j < Math.min(H, y + R); j++) for (let i = Math.max(0, x - R | 0); i < Math.min(W, x + R); i++) { const d = ((i - x) ** 2 + (j - y) ** 2) / R2; if (d < .62 || (d < 1 && Math.random() > (d - .62) * 2.7)) M[j * W + i] = 0; } }
  function passa(e) {
    if (estado !== 'raspa' || (e.pointerType !== 'mouse' && !e.buttons)) return; const b = cv.getBoundingClientRect();
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const x = (p.clientX - b.left) / G, y = (p.clientY - b.top) / G; if (ult) { const d = Math.hypot(x - ult[0], y - ult[1]), n = Math.ceil(d / 7); for (let k = 1; k <= n; k++) risca(ult[0] + (x - ult[0]) * k / n, ult[1] + (y - ult[1]) * k / n); } else risca(x, y); ult = [x, y]; }
    if (!visto) { visto = true; caixa.classList.add('tocou'); } if (++q % 6 === 0 && soma() < .66) abre();
  }
  /** muda de canal: um chuvisco cheio esconde a troca de tela, e depois ele some */
  function abre() {
    if (estado === 'some') return; estado = 'some'; caixa.classList.add('tocou'); caixa.style.pointerEvents = 'none'; if (calmo) { aoAbrir(); caixa.remove(); return; }
    M.fill(255); brilho = 1.25; const t0 = performance.now(); let trocou = false;
    const f = t => { const s = (t - t0) / 1000; if (s > .16 && !trocou) { trocou = true; aoAbrir(); mede(); M.fill(255); } if (s > .3) { const k = (s - .3) / .75; for (let i = 0; i < M.length; i++) if (M[i] && Math.random() < k * .3) M[i] = 0; } pinta(); if (s < 1.05) requestAnimationFrame(f); else caixa.remove(); }; requestAnimationFrame(f);
  }
  cv.addEventListener('pointerdown', e => { ult = null; if (e.pointerType !== 'mouse') cv.setPointerCapture(e.pointerId); passa(e); }); cv.addEventListener('pointermove', passa); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) cv.addEventListener(n, () => { ult = null; });
  caixa.querySelector('button').onclick = abre; new ResizeObserver(mede).observe(caixa); mede();
  let ant = 0; const vive = t => { if (estado !== 'raspa') return; if (t - ant > 40) { ant = t; pinta(); } requestAnimationFrame(vive); };
  new IntersectionObserver(([e]) => { if (estado === 'some') return; if (e.isIntersecting && estado === 'fora') { estado = 'raspa'; calmo ? pinta() : requestAnimationFrame(vive); } else if (!e.isIntersecting) estado = 'fora'; }).observe(caixa);
  return { abre };
}
