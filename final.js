// O fim da inscrição: a frase da pessoa entra no meio das outras, e uma imagem fica pronta para postar.
const VT = 'VT323, monospace', TX = 'Archivo, system-ui, sans-serif', AMARELO = '#f2ec9b', CLARO = '#f2f2ee', PRETO = '#0a0a0a';
const suave = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

/** Linhas de frases; CONTAREMOS aparece em claro por cima delas. */
export async function coro(canvas, frases, minha, calmo) {
  await Promise.all([document.fonts.load('100px VT323', 'CONTAREMOS'), document.fonts.load('600 14px Archivo', 'Deus')]);
  const W = canvas.clientWidth, partes = W < 700 ? ['CONTA', 'REMOS'] : ['CONTAREMOS'], dpr = Math.min(devicePixelRatio, 2), cel = W / partes[0].length, corpo = cel / .4, altLinha = corpo * .62, H = Math.round(altLinha * partes.length + corpo * .06), fs = W < 700 ? 9 : 12, lh = fs * 1.22;
  canvas.style.height = H + 'px'; canvas.width = W * dpr; canvas.height = H * dpr; const nova = () => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const x = c.getContext('2d'); x.scale(dpr, dpr); return [c, x]; };
  const lista = frases.length ? frases : [minha || 'CONTAREMOS'], n = Math.ceil(H / lh), alvoLinha = Math.floor(n * .5); let alvo = null;
  const linhas = (x, cor) => { x.font = `600 ${fs}px ${TX}`; x.textBaseline = 'top'; let k = 0; for (let j = 0; j < n; j++) { let px = -(j * 47 % 90); while (px < W) { const meio = j === alvoLinha && !alvo && minha && px > W * .36, eu = alvo && j === alvoLinha && Math.abs(px - alvo.x) < .5, t = meio || eu ? 'DEUS ' + minha : 'DEUS ' + lista[k++ % lista.length], w = x.measureText(t).width; if (meio) alvo = { x: px, y: j * lh, w, t }; if (!meio && !eu) { x.fillStyle = cor; x.fillText(t, px, j * lh); } px += w + fs * .9; } } };
  const [apagado, a] = nova(), [aceso, b] = nova(); linhas(a, '#3b3b37'); b.fillStyle = CLARO; b.fillRect(0, 0, W, H); linhas(b, '#45453f');
  b.globalCompositeOperation = 'destination-in'; { const [mask, m] = nova(); m.font = `${corpo}px ${VT}`; m.lineWidth = corpo * .035; m.textAlign = 'center'; partes.forEach((p, i) => { const y = altLinha * (i + 1) - corpo * .02; m.fillText(p, W / 2, y); m.strokeText(p, W / 2, y); }); b.setTransform(1, 0, 0, 1, 0, 0); b.drawImage(mask, 0, 0); }
  // pontos: da frase grande para o lugar dela na linha
  const pontos = []; let fg = 0; if (alvo) {
    const [g, x] = nova(), T = alvo.t; x.font = `100px ${VT}`; fg = Math.min(H * .5, 100 * W * .9 / x.measureText(T).width); x.font = `${fg}px ${VT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(T, W / 2, H / 2); const d = x.getImageData(0, 0, g.width, g.height).data, larg = x.measureText(T).width, passo = Math.max(2, Math.round(fg / 26)) * dpr;
    for (let j = 0; j < g.height; j += passo) for (let i = 0; i < g.width; i += passo) if (d[(j * g.width + i) * 4 + 3] > 120) { const X = i / dpr, Y = j / dpr; pontos.push([X, Y, alvo.x + (X - (W - larg) / 2) / larg * alvo.w, alvo.y + (Y - H / 2 + fg * .3) / (fg * .6) * fs, Math.random(), Math.random()]); }
    pontos.lado = passo / dpr;
  }
  const c = canvas.getContext('2d'), desenha = s => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); const e = alvo ? suave((s - 1.7) / 1.8) : suave(s / 1.5);
    c.globalAlpha = e; c.drawImage(apagado, 0, 0); c.drawImage(aceso, 0, 0); c.globalAlpha = 1; c.setTransform(dpr, 0, 0, dpr, 0, 0); if (!alvo) return;
    c.fillStyle = AMARELO; if (s < 3.4) for (const [x, y, u, v, p, q] of pontos) { const t = suave((s - 1 - p * .7) / 1.5), ar = Math.sin(t * Math.PI), l = pontos.lado * (1 - t) + 1.1 * t; c.fillRect(x + (u - x) * t + ar * (q - .5) * W * .3, y + (v - y) * t - ar * (p - .2) * H * .45, l, l); }
    const f = suave((s - 2.9) / .5); if (f) { c.globalAlpha = f; c.fillRect(alvo.x - 3, alvo.y - 2, alvo.w + 6, fs + 3); c.fillStyle = PRETO; c.font = `600 ${fs}px ${TX}`; c.textBaseline = 'top'; c.fillText(alvo.t, alvo.x, alvo.y); c.globalAlpha = 1; }
  };
  if (calmo) return desenha(9); desenha(0);
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now(), q = t => { const s = (t - t0) / 1000; desenha(s); if (s < 3.6 && canvas.isConnected) requestAnimationFrame(q); }; requestAnimationFrame(q); }, { threshold: .5 }).observe(canvas);
}

/** Imagem 1080 x 1920. foto = camiseta com fundo transparente, ou nada para quem não pediu a camiseta. */
export async function story({ foto, frase, cores }) {
  await Promise.all([document.fonts.load('100px VT323', 'O QUE'), document.fonts.load('500 34px Archivo', 'Jovens')]);
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const c = cv.getContext('2d'); c.fillStyle = PRETO; c.fillRect(0, 0, 1080, 1920); c.textAlign = 'center';
  const meio = foto ? 740 : 800; let s = 7; const ac = () => (s = s * 16807 % 2147483647) / 2147483647; // poeira das fotos em volta
  for (let i = 0; i < 1500; i++) { const an = ac() * 6.283, r = 330 + ac() ** 1.6 * 620, l = 4 + ac() * 9; c.globalAlpha = Math.max(0, .85 - (r - 330) / 700); c.fillStyle = cores[i % cores.length] || CLARO; c.fillRect(540 + Math.cos(an) * r * .95, meio + Math.sin(an) * r * .95, l, l); } c.globalAlpha = 1;
  const linha = (t, y, max, cor, larg = 920) => { c.font = `100px ${VT}`; const f = Math.min(max, 100 * larg / c.measureText(t).width); c.font = `${f}px ${VT}`; c.strokeStyle = PRETO; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeText(t, 540, y); c.fillStyle = cor; c.fillText(t, 540, y); };
  linha('O QUE OUVIMOS, CONTAREMOS', 290, 90, CLARO);
  if (foto) { const im = new Image(); im.src = foto; await im.decode(); c.drawImage(im, 60, 270, 960, 960); }
  if (frase) { linha('Não vou esconder que Deus', foto ? 1300 : 760, 84, CLARO); linha(frase, foto ? 1440 : 940, foto ? 170 : 240, AMARELO); } else if (!foto) linha('EU VOU', 860, 260, AMARELO);
  linha('05 02 27', 1565, 110, CLARO); c.font = `500 34px ${TX}`; c.fillStyle = CLARO; c.fillText('Conferência de Jovens CCFE', 540, 1625);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
}
