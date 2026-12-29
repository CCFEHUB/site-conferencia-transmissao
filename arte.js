// Desenha a personalização da camiseta em canvas: cor, relevo e brilho.
// Os visuais seguem os vídeos da camiseta (video/src/CamisetaBrilho.tsx).
export const PX = 1536;                         // resolução da estampa
const LETRAS = { x: 448, y: 185, s: 640 };      // onde ficam as letras em relevo: largura de um A3, logo abaixo da gola
const VAO = { x: 787, base: 791, w: 290, h: 89 }; // espaço depois de "DEUS"

export const TECNICAS = [
  { id: 'caneta', nome: 'Caneta', fonte: '400 100px "Permanent Marker"' },
  { id: 'bordado', nome: 'Bordado', fonte: '700 100px "Fredoka"' },
  { id: 'lantejoula', nome: 'Lantejoula', fonte: '700 100px "Fredoka"' },
  { id: 'tinta', nome: 'Tinta', fonte: '400 100px "Permanent Marker"' },
  { id: 'jeans', nome: 'Jeans', fonte: '400 100px "Anton"' },
  { id: 'retalho', nome: 'Retalho', fonte: '400 100px "Alfa Slab One"' },
  { id: 'broche', nome: 'Broche', fonte: '700 100px "Fredoka"' },
  { id: 'pedra', nome: 'Pedraria', fonte: '700 100px "Fredoka"' },
];
const TINTAS = ['#f5d92e', '#ff3c46', '#18b7dc', '#23379c', '#ff7fa8'];
const TAU = Math.PI * 2;
const acaso = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const tela = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- formas, em caixa de -50 a 50 ---------- */
const estrela5 = Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? 21 : 48, a = -Math.PI / 2 + i * Math.PI / 5; return (q * Math.cos(a)).toFixed(1) + ' ' + (q * Math.sin(a)).toFixed(1); });
export const FORMAS = {
  estrela: 'M' + estrela5.join('L') + 'Z',
  coracao: 'M0 42C-60 2 -48 -42 -22 -42C-8 -42 0 -32 0 -24C0 -32 8 -42 22 -42C48 -42 60 2 0 42Z',
  cruz: 'M-12 -48H12V-20H36V4H12V48H-12V4H-36V-20H-12Z',
  raio: 'M10 -48L-26 8H-4L-12 48L28 -12H6Z',
  coroa: 'M-44 30L-48 -24L-22 2L0 -38L22 2L48 -24L44 30Z',
};
const F = Object.fromEntries(Object.entries(FORMAS).map(([k, v]) => [k, new Path2D(v)]));
export const corPadrao = (tec, k) => tec === 'lantejoula' ? ['#f5b52e', '#ff4f86', '#6b5cf0', '#2fb4ee'][k % 4] : ['#ff3c46', '#f2d34a', '#2a4fa8', '#1c1c20', '#ef86a5', '#f1ede2'][k % 6];
const LISTA = [F.coracao, F.cruz, F.estrela, F.raio, F.coroa];

/* ---------- tecidos ---------- */
const padroes = {};
function fio(c, nome, a, b, d, ang) {
  if (!padroes[nome]) {
    const t = tela(6), q = t.getContext('2d');
    q.fillStyle = a; q.fillRect(0, 0, 6, 6); q.fillStyle = b; q.fillRect(0, 0, 6, 2); q.fillStyle = d; q.fillRect(0, 3, 6, 1.4);
    padroes[nome] = c.createPattern(t, 'repeat'); padroes[nome].setTransform(new DOMMatrix().rotate(ang).scale(.8));
  }
  return padroes[nome];
}
const verm = c => fio(c, 'verm', '#d8213a', '#a01126', '#f4707d', 24);
const rosa = c => fio(c, 'rosa', '#ee86a4', '#c25478', '#ffb9cc', -30);
const amar = c => fio(c, 'amar', '#efd253', '#bd9a22', '#fff0a0', 60);
const azul = c => fio(c, 'azul', '#27408f', '#152660', '#5570c4', -15);
const sarja = c => fio(c, 'sarja', '#23446f', '#456c9b', '#1a3353', -38);
const metal = (c, r) => { const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#b9bcc4'); g.addColorStop(.6, '#f6f7fa'); g.addColorStop(1, '#6d717c'); return g; };
const bola = (c, x, y, r, cor) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = cor; c.fill(); };
const oval = (c, x, y, a, b, rot, cor) => { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fillStyle = cor; c.fill(); };

/* ---------- apliques: um desenho por técnica, k escolhe a variação ---------- */
const APLIQUE = {
  caneta(c, k) {
    c.strokeStyle = '#18181c'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round';
    if (k % 6 === 5) { c.beginPath(); c.arc(0, 0, 42, 0, TAU); c.moveTo(-15, -16); c.lineTo(-15, -6); c.moveTo(15, -16); c.lineTo(15, -6); c.moveTo(-20, 12); c.quadraticCurveTo(0, 34, 20, 12); c.stroke(); }
    else c.stroke(LISTA[k % 6]);
  },
  bordado(c, k) {
    const pet = [verm, rosa, amar, azul][k % 4](c), miolo = [amar, verm, rosa, amar][k % 4](c);
    for (const a of [.45, 2.7]) oval(c, 46 * Math.cos(a), 46 * Math.sin(a), 24, 10, a, azul(c));
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; oval(c, 25 * Math.cos(a), 25 * Math.sin(a), 21, 14, a, pet); c.strokeStyle = 'rgba(60,0,20,.25)'; c.lineWidth = 1; c.stroke(); }
    bola(c, 0, 0, 12, miolo);
  },
  lantejoula(c, k) { contas(c, q => q.fill(LISTA[k % 4]), 7.2, k, 0); },
  tinta(c, k) {
    const cor = TINTAS[k % 5], r = i => acaso(k * 31 + i);
    for (let i = 0; i < 11; i++) { const a = r(i) * TAU, d = 12 + r(i + 20) * 14; bola(c, d * Math.cos(a), d * Math.sin(a), 9 + r(i + 40) * 9, cor); }
    for (let i = 0; i < 12; i++) { const a = r(i + 60) * TAU, d = 36 + r(i + 80) * 14; bola(c, d * Math.cos(a), d * Math.sin(a), 1.5 + r(i + 90) * 5, cor); }
    c.fillRect(-6, 0, 8, 46); bola(c, -2, 46, 4, cor); oval(c, -10, -12, 9, 5, -.5, 'rgba(255,255,255,.45)');
  },
  jeans(c, k) {
    if (k % 4 === 2) { bola(c, 0, 0, 26, metal(c, 26)); c.strokeStyle = '#5d616b'; c.lineWidth = 2; c.stroke(); bola(c, -7, -8, 5, '#fff'); return; }
    const d = [F.coracao, F.cruz, null, F.estrela][k % 4];
    c.lineJoin = 'round'; c.strokeStyle = '#9db8d8'; c.lineWidth = 10; c.stroke(d); c.strokeStyle = c.fillStyle = sarja(c); c.lineWidth = 5; c.stroke(d); c.fill(d);
    c.save(); c.scale(.8, .8); c.strokeStyle = '#f3e6bf'; c.lineWidth = 3; c.setLineDash([8, 6]); c.stroke(d); c.restore();
  },
  retalho(c, k) {
    const cor = ['#ff3c46', '#f2d34a', '#2a4fa8', '#17171a', '#ef86a5', '#f1ede2'][k % 6];
    bola(c, 0, 0, 40, cor); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(0, 0, 28, 0, TAU); c.lineWidth = 4; c.stroke();
    for (const [x, y] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) bola(c, x, y, 5, 'rgba(0,0,0,.6)');
    c.strokeStyle = k % 6 === 5 ? '#c3182b' : '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.moveTo(9, -9); c.lineTo(-9, 9); c.stroke();
  },
  broche(c, k) {
    const [bg, fg] = [['#17171a', '#f2ec9b'], ['#ff3c46', '#fff'], ['#f2ec9b', '#17171a'], ['#2a4fa8', '#fff']][k % 4];
    bola(c, 0, 0, 48, bg); c.strokeStyle = metal(c, 48); c.lineWidth = 4; c.stroke();
    c.save(); c.scale(.58, .58); c.fillStyle = fg; c.fill(LISTA[(k * 3 + 1) % 5]); c.restore();
    c.beginPath(); c.arc(0, 0, 40, 3.7, 4.6); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke();
  },
  pedra(c, k) {
    const [a, b] = [['#ff5d8f', '#a80f45'], ['#4d8dff', '#122f86'], ['#ffd75a', '#a9760c'], ['#f4f6ff', '#8a93b5']][k % 4];
    for (let i = 0; i < 12; i++) { const t = i * TAU / 12; bola(c, 42 * Math.cos(t), 42 * Math.sin(t), 7.5, i % 2 ? '#fff6e6' : '#dcbf7a'); }
    for (let i = 0; i < 8; i++) { const t = i * TAU / 8, u = t + TAU / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(35 * Math.cos(t), 35 * Math.sin(t)); c.lineTo(35 * Math.cos(u), 35 * Math.sin(u)); c.closePath(); c.fillStyle = i % 2 ? a : b; c.fill(); if (i % 3 === 0) { c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(); } }
    bola(c, 0, 0, 16, a); oval(c, -5, -5, 6, 4, -.6, 'rgba(255,255,255,.8)');
  },
};
export function miniatura(canvas, tecnica, k) {
  const c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, canvas.height);
  c.save(); c.translate(canvas.width / 2, canvas.height / 2); c.scale(canvas.width / 118, canvas.height / 118); APLIQUE[tecnica](c, k); c.restore();
}

/* ---------- lantejoulas: bolinhas inteiras só onde a forma existe ---------- */
const PAL = [[245, 190, 60], [255, 95, 140], [120, 110, 235], [60, 185, 235]];
function contas(c, forma, passo, k, modo) {
  const t = tela(110), q = t.getContext('2d', { willReadFrequently: true }); q.translate(55, 55); q.fillStyle = '#000'; forma(q);
  pontos(c, q.getImageData(0, 0, 110, 110).data, 110, 110, passo, -55, -55, () => PAL[k % 4], modo);
}
function pontos(c, d, w, h, passo, x0, y0, corDe, modo) {
  for (let j = 0, y = passo / 2; y < h; j++, y += passo * .86) for (let x = (j % 2) * passo / 2 + 1; x < w; x += passo) {
    if (d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 120) continue;
    const z = acaso(x * 3.1 + y * 7.7), l = .62 + z * .6, br = z > .88 ? .7 : 0, r = passo * .53;
    const [R, G, B] = corDe(x, y).map(v => Math.round(Math.min(255, v * l) * (1 - br) + 255 * br));
    bola(c, x + x0 + .7, y + y0 + 1.3, r, 'rgba(30,20,50,.4)'); bola(c, x + x0, y + y0, r, `rgb(${R},${G},${B})`);
    bola(c, x + x0 - r * .25, y + y0 - r * .3, r * .3, modo ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.35)');
  }
}

/* ---------- letras em relevo ---------- */
let mascara, alturaLetras, dobras; // dobras: ruguinhas reais do algodão, tiradas da foto da camiseta
export async function preparar() {
  const im = new Image(); im.src = 'assets/letras.png';
  dobras = new Image(); dobras.src = 'assets/dobras.jpg?v=' + document.documentElement.dataset.v;
  await Promise.all([dobras.decode().catch(() => { dobras = null; }), im.decode(), ...TECNICAS.map(t => document.fonts.load(t.fonte, 'DEUS É').catch(() => 0))]);
  mascara = tela(PX); mascara.getContext('2d').drawImage(im, LETRAS.x, LETRAS.y, LETRAS.s, LETRAS.s);
  // altura fofa: média de cópias deslocadas (ctx.filter não existe em todos os iPhones)
  alturaLetras = fofo(mascara, 4.5, 24);
}
const tingir = (src, estilo) => { const t = tela(PX), c = t.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-in'; if (typeof estilo === 'function') { const f = tela(PX); estilo(f.getContext('2d')); c.drawImage(f, 0, 0); } else { c.fillStyle = estilo; c.fillRect(0, 0, PX, PX); } return t; };
function fofo(src, raio, n) {
  const b = tingir(src, '#fff'), t = tela(PX), c = t.getContext('2d');
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 / n;
  for (let i = 0; i < n; i++) { const r = raio * Math.sqrt((i + .5) / n), a = i * 2.39996; c.drawImage(b, r * Math.cos(a), r * Math.sin(a)); }
  return t;
}
const FAIXAS = [0, .297, .532, .797, 1]; // NÃO VOU / ESCONDER / QUE + TV / DEUS
function fundoLetras(tec) {
  return {
    caneta: c => { c.strokeStyle = '#1b1b20'; c.lineWidth = 8; for (let x = -PX; x < PX * 2; x += 17) { c.beginPath(); c.moveTo(x, PX); c.lineTo(x + PX, 0); c.stroke(); } },
    bordado: c => [rosa, amar, azul, rosa].forEach((f, i) => { c.fillStyle = f(c); c.fillRect(0, i ? LETRAS.y + [0, 187, 347, 507][i] : 0, PX, PX); }),
    jeans: c => { c.fillStyle = sarja(c); c.fillRect(0, 0, PX, PX); },
    tinta: c => { c.fillStyle = TINTAS[0]; c.fillRect(0, 0, PX, PX); for (let k = 0; k < 60; k++) bola(c, LETRAS.x + acaso(k) * LETRAS.s, LETRAS.y + acaso(k + 99) * LETRAS.s, 45 + acaso(k + 200) * 70, TINTAS[k % 5]); },
    retalho: c => { for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { c.fillStyle = ['#ff3c46', '#f2d34a', '#2a4fa8', '#ef86a5', '#17171a'][Math.floor(acaso(i * 7 + j * 13) * 5)]; c.fillRect(i * 128, j * 180, 128, 180); } },
    broche: c => { c.fillStyle = '#1c1c20'; c.fillRect(0, 0, PX, PX); },
  }[tec];
}

/* ---------- palavra que completa "DEUS ____" ---------- */
function palavra(c, tec, texto) {
  if (!texto) return;
  const t = TECNICAS.find(x => x.id === tec), esp = { retalho: 14, jeans: 10, lantejoula: 7, pedra: 7, bordado: 5 }[tec] || 0;
  c.save(); c.font = t.fonte; c.lineJoin = 'round';
  let x = 0; const ls = [...texto].map(ch => { const w = ch === ' ' ? 28 : c.measureText(ch).width, o = { ch, x, w }; x += w + esp; return o; });
  const W = x - esp, alto = /[ÁÉÍÓÚÂÊÔÃÕ]/.test(texto), cap = c.measureText('E').actualBoundingBoxAscent, alt = cap * (alto ? 1.3 : 1), m = tec === 'broche' ? .8 : 1;
  const s = Math.min(VAO.w / W, VAO.h / alt) * m;
  if (tec === 'lantejoula' || tec === 'pedra') {
    const w = Math.ceil(W * s) + 24, h = Math.ceil(alt * s) + 34, q = tela(w, h).getContext('2d', { willReadFrequently: true });
    q.translate(12, h - 14); q.scale(s, s); q.font = t.fonte; q.lineWidth = 4; q.lineJoin = 'round'; ls.forEach(l => { q.fillText(l.ch, l.x, 0); q.strokeText(l.ch, l.x, 0); });
    c.translate(VAO.x + (VAO.w - w) / 2, VAO.base - h + 8);
    c.globalAlpha = .9; const base = tela(w, h).getContext('2d'); base.drawImage(q.canvas, 0, 0); base.globalCompositeOperation = 'source-in'; base.fillStyle = tec === 'pedra' ? '#14225f' : '#8f0c22'; base.fillRect(0, 0, w, h); c.drawImage(base.canvas, 0, 0); c.globalAlpha = 1;
    pontos(c, q.getImageData(0, 0, w, h).data, w, h, 5.4, 0, 0, () => tec === 'pedra' ? [70, 120, 245] : [225, 28, 58], tec === 'pedra');
    c.restore(); return;
  }
  c.translate(VAO.x + (VAO.w - W * s) / 2, VAO.base - (m < 1 ? 14 : 4)); c.rotate(-.01); c.scale(s, s);
  if (tec === 'broche') { c.fillStyle = '#17171a'; c.beginPath(); c.roundRect(-24, -alt - 14, W + 48, alt + 28, 8); c.fill(); c.strokeStyle = '#f2ec9b'; c.lineWidth = 2.5; c.setLineDash([8, 5]); c.strokeRect(-17, -alt - 7, W + 34, alt + 14); c.setLineDash([]); }
  ls.forEach((l, k) => {
    if (l.ch === ' ') return;
    const w = (cor, lw) => { c.strokeStyle = cor; c.lineWidth = lw; c.strokeText(l.ch, l.x, 0); }, f = cor => { c.fillStyle = cor; c.fillText(l.ch, l.x, 0); };
    c.save(); const g = tec === 'retalho' ? .22 : tec === 'jeans' ? .08 : 0, cx = l.x + l.w / 2; c.translate(cx, -cap / 2); c.rotate((acaso(k + 3) - .5) * g); c.translate(-cx, cap / 2);
    if (tec === 'caneta') f('#18181c');
    if (tec === 'bordado') { w('rgba(80,0,15,.45)', 7); w(verm(c), 4); f(verm(c)); }
    if (tec === 'jeans') { w('#8fadd0', 11); w(sarja(c), 6); f(sarja(c)); c.setLineDash([6, 5]); w('#f3e6bf', 1.6); }
    if (tec === 'tinta') { w('#111', 14); f(TINTAS[[0, 1, 2, 4][k % 4]]); }
    if (tec === 'retalho') { const [a, b] = [['#f2ec9b', '#111'], ['#111', '#f2f2ee'], ['#ff3c46', '#fff'], ['#2f5583', '#fff'], ['#e4e1d6', '#111']][k % 5]; c.fillStyle = a; c.fillRect(l.x - 5, -alt - 9, l.w + 10, alt + 18); c.setLineDash([5, 4]); c.strokeStyle = b; c.lineWidth = 1.6; c.strokeRect(l.x - 1, -alt - 5, l.w + 2, alt + 10); f(b); }
    if (tec === 'broche') f('#f2ec9b');
    c.restore();
  });
  c.restore();
}

/* ---------- monta as três camadas de um lado da camiseta ---------- */
// caixa da palavra, para a câmera e as ferramentas
export const CAIXA = { u0: VAO.x / PX, u1: (VAO.x + VAO.w) / PX, v0: (VAO.base - VAO.h) / PX, v1: VAO.base / PX };
export const CAIXA_LINHA = i => ({ u0: LETRAS.x / PX, u1: (LETRAS.x + LETRAS.s) / PX, v0: (LETRAS.y + FAIXAS[i] * LETRAS.s) / PX, v1: (LETRAS.y + FAIXAS[i + 1] * LETRAS.s) / PX });
export function novaFace() { return { cor: tela(PX), relevo: tela(PX), brilho: tela(PX) }; }
// SEGREDO: faz parte do tema. Não publicar o site antes da revelação (vídeo 8).
const DETALHE_FRENTE = 'SALMOS 78';
export async function pintarFace(face, lado, est) {
  const cor = face.cor.getContext('2d'), rel = face.relevo.getContext('2d'), bri = face.brilho.getContext('2d');
  cor.globalAlpha = 1; cor.fillStyle = '#ecece9'; cor.fillRect(0, 0, PX, PX);
  if (dobras) { cor.save(); cor.globalCompositeOperation = 'overlay'; if (lado === 'costas') { cor.translate(PX, 0); cor.scale(-1, 1); } cor.drawImage(dobras, 0, 0, PX, PX); cor.globalAlpha = .6; cor.drawImage(dobras, 0, 0, PX, PX); cor.restore(); }
  rel.fillStyle = '#000'; rel.fillRect(0, 0, PX, PX);
  bri.fillStyle = 'rgb(0,225,0)'; bri.fillRect(0, 0, PX, PX); // verde = fosco, azul = metal

  const cam = tela(PX), c = cam.getContext('2d'); // enfeites e palavra
  if (lado === 'costas') {
    // sombra assada: deixa a letra branca legível sobre o tecido branco
    cor.globalAlpha = .4; cor.drawImage(tingir(alturaLetras, '#4a4a66'), 3, 6); cor.globalAlpha = 1;
    cor.drawImage(tingir(mascara, '#ffffff'), 0, 0);
    const { x, y, s } = LETRAS;
    est.linhas.forEach((tec, i) => {
      if (!tec) return;
      const y0 = Math.round(FAIXAS[i] * s), h = Math.round(FAIXAS[i + 1] * s) - y0, so = tela(PX), sc = so.getContext('2d');
      sc.drawImage(mascara, x, y + y0, s, h, x, y + y0, s, h);
      if (tec === 'lantejoula' || tec === 'pedra') {
        pontos(cor, sc.getImageData(x, y + y0, s, h).data, s, h, tec === 'pedra' ? 11 : 8.4, x, y + y0, (px, py) => { const u = Math.min(2.999, (py + y0) / s * 3), n = Math.floor(u), t = u - n; return PAL[n].map((v, q) => v * (1 - t) + PAL[n + 1][q] * t); }, tec === 'pedra');
        bri.drawImage(tingir(so, 'rgb(0,80,120)'), 0, 0);
      } else { cor.globalCompositeOperation = 'multiply'; cor.drawImage(tingir(so, fundoLetras(tec)), 0, 0); cor.globalCompositeOperation = 'source-over'; }
    });
    rel.drawImage(alturaLetras, 0, 0);
    if (!est.frase) { cor.fillStyle = 'rgba(60,60,80,.55)'; cor.fillRect(VAO.x, VAO.base, VAO.w - 8, 4); }
    palavra(c, est.tecnica, est.frase);
  } else {
    // frente: só o detalhe em relevo, branco no branco, perto da barra (lado esquerdo de quem veste)
    const t = tela(PX), q = t.getContext('2d'); q.font = '400 60px VT323'; q.textAlign = 'center'; q.fillText(DETALHE_FRENTE, 1036, 1350);
    const f = fofo(t, 2, 12); cor.globalAlpha = .55; cor.drawImage(tingir(f, '#4a4a66'), 1.5, 2); cor.globalAlpha = 1; cor.drawImage(tingir(t, '#ffffff'), 0, 0); rel.globalAlpha = .3; rel.drawImage(f, 0, 0); rel.globalAlpha = 1;
  }
  const sombra = tingir(cam, '#1e1e34'); cor.globalAlpha = .13; for (let i = 1; i < 5; i++) cor.drawImage(sombra, i * .8, i * 1.7); cor.globalAlpha = 1;
  cor.drawImage(cam, 0, 0);
  rel.globalAlpha = .55; rel.drawImage(fofo(cam, 3, 8), 0, 0); rel.globalAlpha = 1;
  // só o que é metálico ganha brilho
  const met = tela(PX), m = met.getContext('2d');
  if (lado === 'costas' && (est.tecnica === 'lantejoula' || est.tecnica === 'pedra')) palavra(m, est.tecnica, est.frase);
  bri.drawImage(tingir(met, 'rgb(0,75,110)'), 0, 0);
  // moldura lisa: o que passa da área da estampa repete a borda
  for (const [q, k] of [[cor, '#ecece9'], [rel, '#000'], [bri, 'rgb(0,225,0)']]) { q.strokeStyle = k; q.lineWidth = 24; q.strokeRect(0, 0, PX, PX); }
}
