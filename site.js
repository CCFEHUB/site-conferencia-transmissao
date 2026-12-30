import { criarRaspa } from './raspa.js';
import { criarCapa } from './capa.js';
import { IDEIAS } from './ideias.js';
import { coro, story } from './final.js';

/* ===== configuração ===== */
const API = 'https://script.google.com/macros/s/AKfycbyYy9KX5B7guMXkeAFA3LxhoKa6wuaQkdAmOtMlQMXZf9in52cLCTjEJLyfVBHKVmtRgQ/exec';            // link /exec do Apps Script. Vazio = modo teste, nada sai do aparelho.
// os mesmos da planilha (TAM e ESPECIAIS, no Code.gs)
const TAMANHOS = ['PP', 'P', 'M', 'G', 'GG', 'XG'], ESPECIAIS = { 'Infantil': ['2 anos', '4 anos', '6 anos'], 'Muito grande': ['X2'] };
const EXEMPLOS = ['ME CUROU', 'É FIEL', 'ME OUVE', 'ME SALVOU', 'É PAI', 'ME ACHOU', 'É VIDA'];
// familia: preço por pessoa quando vêm 2, 3 e 4 ou mais. 0 = desconto ainda não definido.
let CONF = { combo: 90, familia: [0, 0, 0], inscricoes: true, mural: EXEMPLOS };
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

const $ = s => document.querySelector(s), novo = (t, p = {}, ...f) => { const e = Object.assign(document.createElement(t), p); e.append(...f); return e; };
const real = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
$('#demo').hidden = !!API;
async function enviar(acao, dados) {
  if (!API) { const k = 'teste_' + acao, l = JSON.parse(localStorage.getItem(k) || '[]'); l.push(dados); localStorage.setItem(k, JSON.stringify(l)); await new Promise(r => setTimeout(r, 500)); return { codigo: 'TESTE' + l.length, total: conta(1 + dados.familia.length).total }; }
  const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao, dados }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.erro); return j.data;
}

// uma foto por TV. foco: que parte da foto fica na tela (0 a 1, da esquerda e de baixo)
const EPOCAS = [{ ano: '2012', foco: [.5, .5] }, { ano: '2015', foco: [.5, .5] }, { ano: '2019', foco: [.5, 1] }, { ano: '2026', foco: [.5, .8] }].map(e => ({ ...e, src: `assets/tv/${e.ano}.jpg` })), FOTOS = EPOCAS.map(e => e.src);

// logo: o ponto e as três ondas acendem conforme a história passa de geração em geração
const ondas = [];
fetch('assets/logo.svg').then(r => r.text()).then(s => { $('#logo').innerHTML = s; const R = [...document.querySelectorAll('#logo rect')].map(e => ({ e, x: +e.getAttribute('x'), y: +e.getAttribute('y'), w: +e.getAttribute('width'), h: +e.getAttribute('height') })), toca = (a, b) => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
  while (R.length) { const g = [R.pop()]; for (let i = 0; i < g.length; i++) for (let j = R.length - 1; j >= 0; j--) if (toca(g[i], R[j])) g.push(...R.splice(j, 1)); ondas.push(g); } ondas.sort((a, b) => Math.min(...a.map(q => q.x)) - Math.min(...b.map(q => q.x))); acende(0); });
function acende(p) { ondas.forEach((g, i) => { const o = i === 0 ? 1 : Math.max(.16, Math.min(1, p * 3.6 - i + 1)); for (const q of g) q.e.style.opacity = o; }); }

// cores tiradas das fotos, para a poeira ser a mesma do tema até a imagem final
const cores = Promise.all(FOTOS.map(async f => { const i = new Image(); i.src = f; await i.decode(); const c = novo('canvas', { width: 9, height: 7 }).getContext('2d', { willReadFrequently: true }); c.drawImage(i, 0, 0, 9, 7); const d = c.getImageData(0, 0, 9, 7).data, l = []; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] > 150) l.push(`rgb(${d[k]},${d[k + 1]},${d[k + 2]})`); return l; })).then(l => l.flat()).catch(() => ['#f2f2ee']);

/* ===== estúdio da camiseta ===== */
const est = { frase: '', tecnica: 'bordado', linhas: [null, null, null, null], apliques: [] };
let aoEscrever = () => {}, cam = null, arte = null, sel = 0, fila = null, anima = null, escolhido = null;
const LINHAS = ['NÃO VOU', 'ESCONDER', 'QUE', 'DEUS'];
const pinta = (quais, an) => { if (an) anima = an; if (!cam) return; const q = new Set([...(fila || []), ...(quais || ['costas'])]); if (!fila) requestAnimationFrame(async () => { const f = [...fila], a = anima; fila = anima = null; await cam.pintar(est, f, a); }); fila = [...q]; };
const marca = (pai, f) => { for (const b of pai.children) { const on = f(b); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
const limpa = v => v.toUpperCase().replace(/[^A-ZÀ-Ü0-9 !?]/g, '').replace(/^DEUS /, '');
function painel() {
  escreve();
  marca($('#tecs'), b => b.dataset.v === est.tecnica); [...$('#letras').children].forEach((b, i) => { const t = est.linhas[i]; b.classList.toggle('on', !!t); b.setAttribute('aria-pressed', !!t); b.lastChild.textContent = t ? arte.TECNICAS.find(x => x.id === t).nome : 'branca'; });
  $('#enf').replaceChildren(...[0, 1, 2, 3, 4, 5].map(k => { const cv = novo('canvas', { width: 92, height: 92 }); arte.miniatura(cv, est.tecnica, k); const b = novo('button', { type: 'button', ariaLabel: 'Enfeite ' + (k + 1), onclick: () => { sel = k; painel(); } }, cv); b.classList.toggle('on', k === sel); b.setAttribute('aria-pressed', k === sel); return b; }));
  $('#desfaz').disabled = !est.apliques.length;
}
function cola(lado, x, y, k = sel, tec = est.tecnica) { est.apliques.push({ lado, x: +x.toFixed(3), y: +y.toFixed(3), k, tec, t: +(1 + Math.random() * .45).toFixed(2), r: +((Math.random() - .5) * .6).toFixed(2) }); if (est.apliques.length > 24) est.apliques.shift(); cam.sincronizar(est.apliques); }
const LUGARES = [[.17, .12], [.83, .14], [.87, .31], [.86, .58], [.2, .74], [.38, .78], [.57, .73], [.76, .78], [.29, .85], [.64, .85]];
const LADOS = v => { marca($('.lados'), b => b.dataset.lado === v); };
function surpresa() {
  const T = arte.TECNICAS, sorte = a => a[Math.random() * a.length | 0];
  est.tecnica = sorte(T.filter(t => t.id !== est.tecnica)).id; est.frase = sorte(EXEMPLOS.filter(f => f !== est.frase)); const mix = Math.random(); est.linhas = LINHAS.map(() => mix < .25 ? null : mix < .65 ? est.tecnica : Math.random() < .7 ? sorte(T).id : null); est.apliques = [];
  LUGARES.forEach(([x, y], i) => { if (Math.random() < .8) setTimeout(() => { cola('costas', x + (Math.random() - .5) * .04, y + (Math.random() - .5) * .03, i % 6); painel(); }, calmo ? 0 : 700 + i * 110); });
  cam.sincronizar(est.apliques); cam.abrir();
  painel(); pinta(['costas']); cam.virar('costas', calmo ? 0 : 1); LADOS('costas');
}
async function estudio() {
  try {
    const [a, c] = await Promise.all([import('./arte.js'), import('./camiseta3d.js')]); arte = a; await a.preparar();
    cam = await c.criarCamiseta($('#c3d'), { calmo, cores: await cores, aoFormar() { if (est.frase) pinta(['costas'], { tec: est.tecnica }); },
      aoTocar(lado, x, y) { cola(lado, x, y); painel(); $('#dica').textContent = 'arraste o enfeite para mudar de lugar'; $('#mais').open = true; },
      aoSelecionar(a) { escolhido = a; $('#alca').hidden = !a; $('#dica').hidden = !!a; } });
  } catch (e) { console.error(e); $('#carrega').textContent = 'este aparelho não abriu o 3D'; return; }
  for (const t of arte.TECNICAS) { const cv = novo('canvas', { width: 92, height: 92 }); arte.miniatura(cv, t.id, 0); const b = novo('button', { type: 'button', onclick: () => { est.tecnica = t.id; mostra(true); } }, cv, t.nome); b.dataset.v = t.id; $('#tecs').append(b); }
  const mostra = an => { painel(); pinta(['costas'], an && { tec: est.tecnica }); if (an) cam.focar(2300); cam.virar('costas'); LADOS('costas'); };
  LINHAS.forEach((t, i) => $('#letras').append(novo('button', { type: 'button', onclick: () => { est.linhas[i] = est.linhas[i] === est.tecnica ? null : est.tecnica; painel(); pinta(['costas'], est.linhas[i] && { tec: est.tecnica, linha: i }); cam.virar('costas'); LADOS('costas'); } }, novo('b', { textContent: t }), novo('small'))));
  const alca = { gira: a => { a.r = +(a.r + .35).toFixed(2); }, menor: a => { a.t = Math.max(.6, +(a.t - .2).toFixed(2)); }, maior: a => { a.t = Math.min(2.4, +(a.t + .2).toFixed(2)); }, tira: a => { est.apliques = est.apliques.filter(x => x !== a); cam.escolher(null); cam.sincronizar(est.apliques); painel(); } };
  for (const b of $('#alca').children) b.onclick = () => { const a = escolhido; if (!a) return; alca[b.dataset.v](a); cam.reassentar(a); };
  aoEscrever = () => { painel(); pinta(['costas'], est.frase && { tec: est.tecnica }); cam.virar('costas'); LADOS('costas'); };
  for (const b of $('.lados').children) b.onclick = () => { cam.virar(b.dataset.lado); LADOS(b.dataset.lado); };
  $('#c3d').addEventListener('pointerup', () => setTimeout(() => LADOS(cam.lado()), 60));
  $('#surpresa').onclick = surpresa;
  $('#desfaz').onclick = () => { est.apliques.pop(); cam.sincronizar(est.apliques); painel(); };
  $('#limpa').onclick = () => { est.apliques = []; est.frase = ''; est.linhas = [null, null, null, null]; cam.sincronizar([]); painel(); pinta(); };
  painel(); await cam.pintar(est); $('#carrega').remove();
  cam.virar('costas');
}
let abriu = false; const abreEstudio = () => { if (!abriu) { abriu = true; estudio(); } };
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); abreEstudio(); } }).observe($('#camiseta'));


/* ===== a frase ===== */
const CHIPS = document.querySelectorAll('.chips');
function escreve() { const i = $('#frase'); if (i.value !== est.frase) i.value = est.frase; for (const c of CHIPS) marca(c, b => b.textContent === est.frase); atualiza(); }
for (const c of CHIPS) for (const f of EXEMPLOS.slice(0, 4)) c.append(novo('button', { type: 'button', textContent: f, onclick: () => { est.frase = f; escreve(); aoEscrever(); } }));
let espera; $('#frase').oninput = e => { est.frase = limpa(e.target.value).trimStart(); escreve(); clearTimeout(espera); espera = setTimeout(() => aoEscrever(), 350); };
$('#frase').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('#quero').onclick = async () => { est.frase = est.frase.trim(); escreve(); if (cam) { clearTimeout(espera); await cam.pintar(est, ['costas']); $('#foto').src = cam.foto(); $('#resumo').hidden = false; await $('#foto').decode().catch(() => {}); } $('#inscricao').scrollIntoView(); };

/* ===== inscrição: você, sua camiseta e sua família ===== */
const form = $('#form'), campo = n => form.elements[n], val = n => (campo(n)?.value || '').trim();
const OUTRA = 'Outra igreja', MAX = 8; // pessoas por envio, contando quem inscreve
const opcoes = (cx, nome, l) => cx.append(...l.map(v => novo('label', { className: 'op' }, novo('input', { type: 'radio', name: nome, value: v }), novo('span', { textContent: v }))));
const tamanhos = nome => { // os normais à vista; os especiais dentro de uma aba que abre só para quem precisa
  const grade = (l, c = '') => { const g = novo('div', { className: 'ops tams' + c }); opcoes(g, nome, l); return g; }, aba = novo('details', { className: 'esp' }, novo('summary', { textContent: 'Camisetas especiais' }));
  for (const [t, l] of Object.entries(ESPECIAIS)) aba.append(novo('p', { textContent: t }), grade(l, ' inf')); return [grade(TAMANHOS), aba];
};
opcoes($('[data-ops=casa]'), 'casa', ['CCFE', OUTRA, 'Nenhuma']); $('[data-c=tamanho]').append(...tamanhos('tamanho'));
const fone = v => { const d = v.replace(/\D/g, '').slice(0, 11); return d.length < 3 ? d : `(${d.slice(0, 2)}) ${d.length > 7 ? d.slice(2, d.length - 4) + '-' + d.slice(-4) : d.slice(2)}`; };
const iso = v => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v); if (!m) return ''; const d = new Date(+m[3], m[2] - 1, +m[1], 12); return d.getDate() === +m[1] && d.getMonth() === m[2] - 1 && +m[3] > 1925 && d < new Date() ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const caso = () => { const n = iso(val('nasc')); return { menor: !!n && new Date(n + 'T12:00') > new Date(2009, 1, 5, 12), outra: val('casa') === OUTRA, frase: !!est.frase.trim() }; };

/* a família: cada pessoa é um cartão com nome, nascimento e tamanho */
let serie = 0; const cartoes = () => [...$('#familia').children], le = (p, n) => { const i = p.querySelector(n === 'tam' ? '[type=radio]:checked' : `[data-n=${n}]`); return i ? i.value.trim() : ''; };
function adiciona() {
  const id = ++serie;
  const entra = (c, rotulo, meio, p) => { const i = novo('input', p), l = novo('label', { className: 'campo' + (meio ? ' meio' : '') }, rotulo, i); l.dataset.c = c; i.dataset.n = c; return l; };
  const t = novo('fieldset', { className: 'campo' }, novo('legend', { textContent: 'Tamanho da camiseta' }), ...tamanhos('tam' + id)); t.dataset.c = 'tamanho';
  const p = novo('div', { className: 'pessoa' }, novo('div', { className: 'topoP' }, novo('span'), novo('button', { type: 'button', textContent: 'Tirar', onclick: () => { p.remove(); atualiza(); $('#mais1').focus({ preventScroll: true }); } })),
    entra('nome', 'Nome completo', true, { maxLength: 80, name: 'nome' + id, autocomplete: 'off' }), entra('nasc', 'Nascimento', true, { inputMode: 'numeric', placeholder: 'dia/mês/ano', maxLength: 10, name: 'nasc' + id, autocomplete: 'off' }), t);
  $('#familia').append(p); atualiza(); p.querySelector('input').focus({ preventScroll: true }); p.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
}
$('#mais1').onclick = adiciona;

/** quanto fica para n pessoas. aberto = vem família, mas o desconto ainda não foi definido */
function conta(n) { const f = CONF.familia || []; let cada = CONF.combo, achou = false; for (let k = 2; k <= Math.min(n, 4); k++) if (f[k - 2] > 0) { cada = f[k - 2]; achou = true; } return { cada, total: cada * n, aberto: n > 1 && !achou }; }
const curto = v => real(v).replace(',00', ''), curtoNome = v => { const p = v.split(/\s+/).filter(Boolean); return p.length > 1 ? p[0] + ' ' + p.at(-1) : p[0] || ''; };
/** mostra só os campos que valem para a escolha feita e preenche o ingresso */
function atualiza() {
  const c = caso(); for (const e of form.querySelectorAll('[data-se]')) e.hidden = !c[e.dataset.se];
  const fam = cartoes(), k = conta(1 + fam.length), linha = (nome, vago, tam) => { const li = novo('li', {}, novo('span', { textContent: curtoNome(nome) || vago }), novo('b', { textContent: tam })); li.classList.toggle('vago', !nome); return li; };
  fam.forEach((p, i) => { p.querySelector('.topoP span').textContent = curtoNome(le(p, 'nome')) || `Pessoa ${i + 2}`; });
  $('#bNomes').replaceChildren(linha(val('nome'), 'Seu nome aqui', val('tamanho')), ...fam.map((p, i) => linha(le(p, 'nome'), `Pessoa ${i + 2}`, le(p, 'tam'))));
  $('#bTotal').textContent = CONF.combo ? curto(k.total) : 'A definir';
  $('#bNota').textContent = k.aberto ? 'Valor sem o desconto da família. A equipe confirma o valor final com você.' : fam.length ? `${curto(k.cada)} por pessoa, com o desconto da família. As camisetas já estão incluídas.` : 'A camiseta já está incluída.';
  const f = [2, 3, 4].filter(n => CONF.familia?.[n - 2] > 0).map(n => `${n === 4 ? '4 ou mais' : n} pessoas: ${curto(CONF.familia[n - 2])} cada`);
  $('#faixas').textContent = f.length ? f.join('. ') + '.' : 'Quanto mais gente da família, maior o desconto.'; $('#mais1').hidden = fam.length >= MAX - 1;
  if (!$('#envia').disabled) $('#envia').textContent = passo < PASSOS.length - 1 ? 'Continuar' : CONF.combo ? `Confirmar · ${curto(k.total)}` : 'Confirmar inscrição';
}
const PASSOS = [...form.querySelectorAll('.passo')]; let passo = 0; $('#trilha').append(...['Você', 'Camiseta', 'Família'].map(t => novo('li', { textContent: t })));
function vai(n) {
  passo = n; PASSOS.forEach((p, i) => { p.hidden = i !== n; }); $('#volta').hidden = !n; $('#erro').textContent = ''; for (const cx of form.querySelectorAll('.campo')) avisa(cx, '');
  [...$('#trilha').children].forEach((li, i) => { li.classList.toggle('foi', i <= n); i === n ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); }); atualiza();
}
function anda(n) { vai(n); PASSOS[n].querySelector('h3').focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView(); }
$('#volta').onclick = () => anda(passo - 1);
function ficha() { if (CONF.inscricoes) atualiza(); else { $('#cInscricao').replaceChildren(novo('h2', { textContent: 'As inscrições estão fechadas' })); } }

const REGRAS = {
  nome: v => /\S\s+\S/.test(v) || 'Coloque nome e sobrenome', whats: v => v.replace(/\D/g, '').length >= 10 || 'Coloque o DDD e o número', nasc: v => !!iso(v) || 'Use dia/mês/ano, como 25/03/2008',
  tamanho: v => !!v || 'Escolha um tamanho', casa: v => !!v || 'Escolha uma opção', igreja: v => !!v || 'Coloque o nome da igreja',
};
const valor = cx => { const i = cx.querySelector('[type=radio]') ? cx.querySelector(':checked') : cx.querySelector('input'); return i ? i.value.trim() : ''; };
function avisa(cx, msg) { cx.querySelector('.erro')?.remove(); const i = cx.querySelectorAll('input'); i.forEach(x => msg ? x.setAttribute('aria-invalid', 'true') : x.removeAttribute('aria-invalid')); if (msg) cx.append(novo('span', { className: 'erro', textContent: msg })); }
form.oninput = e => { const i = e.target, cx = i.closest('.campo'), t = cx?.dataset.c; if (t === 'whats') i.value = fone(i.value); if (t === 'nasc' && e.inputType !== 'deleteContentBackward') i.value = i.value.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2'); if (cx) avisa(cx, ''); atualiza(); };
form.onsubmit = async e => {
  e.preventDefault(); if ($('#envia').disabled) return; $('#erro').textContent = ''; let primeiro;
  for (const cx of PASSOS[passo].querySelectorAll('.campo')) { const ok = cx.hidden || !REGRAS[cx.dataset.c] || REGRAS[cx.dataset.c](valor(cx)); avisa(cx, ok === true ? '' : ok); if (ok !== true) primeiro ??= cx; }
  if (primeiro) { primeiro.querySelector('input').focus({ preventScroll: true }); primeiro.scrollIntoView({ block: 'center' }); return; }
  if (passo < PASSOS.length - 1) return anda(passo + 1);
  const c = caso(), b = $('#envia'), frase = est.frase.trim(), d = { nome: val('nome'), whats: val('whats'), nascimento: iso(val('nasc')), igreja: c.outra ? val('igreja') : val('casa'), primeira: campo('primeira').checked, tamanho: val('tamanho'), obs: val('obs'),
    frase, mural: !!frase && campo('mural').checked, familia: cartoes().map(p => ({ nome: le(p, 'nome'), nascimento: iso(le(p, 'nasc')), tamanho: le(p, 'tam') })) };
  if (c.menor) Object.assign(d, { resp: val('resp'), respWhats: val('respWhats') });
  b.disabled = true; b.textContent = 'Enviando'; try { await pronto(await enviar('inscrever', d), d); } catch (x) { $('#erro').textContent = 'Não foi enviado. ' + (x instanceof TypeError ? 'Confira a internet e tente de novo.' : x.message || 'Tente de novo.'); b.disabled = false; atualiza(); }
};
async function pronto(x, d) {
  const c = novo('p', { className: 'cod', textContent: x.codigo, tabIndex: -1 }), cv = novo('canvas', { className: 'coro' }), lado = novo('div', { className: 'postar' }), pago = novo('div', {}, novo('p', { textContent: 'Seu código' }), c, novo('p', { className: 'aj', textContent: 'Tire um print desta tela. ' + $('#branca').textContent })); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'A palavra contaremos formada pelas frases de todos');
  if (x.combinar) pago.append(novo('p', { className: 'aj', textContent: 'A equipe vai chamar você no WhatsApp com o valor final da família.' })); else if (x.total) $('#bTotal').textContent = curto(x.total);
  if (x.pix) pago.append(novo('p', { className: 'pix', textContent: x.pix }), novo('button', { type: 'button', className: 'bt', textContent: `Copiar Pix de ${curto(x.total)}`, onclick: e => navigator.clipboard.writeText(x.pix).then(() => { e.target.textContent = 'Pix copiado'; }).catch(() => getSelection().selectAllChildren(pago.querySelector('.pix'))) }));
  if (x.equipe) pago.append(novo('a', { className: 'bt', target: '_blank', rel: 'noopener', href: `https://wa.me/${x.equipe}?text=${encodeURIComponent(`Oi! Minha inscrição na conferência é a ${x.codigo}.`)}`, textContent: x.pix ? 'Enviar comprovante' : 'Falar com a equipe' }));
  const feito = novo('div', { className: 'feito' }, $('#bilhete'), pago);
  $('#inscricao').classList.add('feita'); $('#cInscricao').replaceChildren(novo('h2', { textContent: 'Agora a história também é sua' }), feito, cv, lado); c.focus({ preventScroll: true }); $('#inscricao').scrollIntoView();
  coro(cv, CONF.mural, d.frase, calmo).catch(console.error);
  try {
    const img = await story({ foto: cam ? cam.foto() : '', frase: d.frase, cores: await cores }), arq = new File([img], 'eu-conto.jpg', { type: 'image/jpeg' }), url = URL.createObjectURL(img), pode = navigator.canShare?.({ files: [arq] }) && matchMedia('(pointer:coarse)').matches;
    lado.append(novo('img', { src: url, alt: 'Imagem pronta para postar, com a sua frase e a data' }), novo('div', {}, novo('h3', { textContent: 'Conte para mais alguém' }), novo('p', { textContent: 'Sua imagem está pronta para os stories.' }), pode ? novo('button', { type: 'button', className: 'bt', textContent: 'Compartilhar', onclick: () => navigator.share({ files: [arq] }).catch(() => {}) }) : novo('a', { className: 'bt', href: url, download: 'eu-conto.jpg', textContent: 'Baixar imagem' })));
  } catch (e) { console.error(e); lado.remove(); }
}
escreve(); ficha(); vai(0);

/* ===== prazos e valores da planilha ===== */
if (API) fetch(API).then(r => r.json()).then(j => { if (!j.data.mural?.length) delete j.data.mural; Object.assign(CONF, j.data); if ($('#form')) ficha(); }).catch(() => {}); // sem resposta, vale o que está em CONF
new IntersectionObserver(([e]) => document.body.classList.toggle('na-ficha', e.isIntersecting), { rootMargin: '-45% 0px -45% 0px' }).observe($('#inscricao'));

/* ===== as televisões ===== */
const palco = $('#palcoTv'), ano = $('#ano'), capa = criarCapa($('#capa .palco'), { calmo });
import('./tvs.js').then(t => { const { FOTO1, FALA, APAGA, PASSOS, CHUVISCO } = t; let vi = -1, ps = -1; $('#historia').style.height = `calc(${PASSOS + 1} * 100svh)`;
  return t.criarTvs($('#historia'), palco.querySelector('canvas'), { fotos: EPOCAS, calmo, aoAndar(s, ch) {
    if (s === ps) return; ps = s; if (s > 1.6) { capa.carrega(); abreEstudio(); } acende(s / 3.4);
    palco.classList.toggle('inicio', s < FOTO1); palco.classList.toggle('falando', s > FALA[0] && s < FALA[1]); palco.classList.toggle('dentro', s > 3.75); palco.style.opacity = 1 - Math.max(0, Math.min(1, (s - CHUVISCO[0]) / (CHUVISCO[1] - CHUVISCO[0]))); palco.classList.toggle('fim', s > APAGA); espia(s > APAGA); if (cam) cam.pausa(s < CHUVISCO[0] - .05); // o chuvisco, que já está atrás, toma o lugar da imagem
    if (ch !== vi) { vi = ch; ano.textContent = ch ? EPOCAS[ch - 1].ano : ''; if (!calmo) ano.getAnimations().forEach(a => a.cancel()), ano.animate([{ translate: '-12px', color: '#28e1ff' }, { translate: '9px', color: '#ff3c46' }, { translate: 0 }], { duration: 240, easing: 'steps(3)' }); }
  } }); }).catch(e => { console.error(e); capa.carrega(); abreEstudio(); $('#historia').classList.add('sem3d'); $('#historia').style.height = ''; palco.querySelector('.fala').before(...EPOCAS.map(x => novo('figure', {}, novo('img', { src: x.src, alt: 'Jovens da igreja em ' + x.ano }), novo('figcaption', { textContent: x.ano })))); });

/* ===== raspar a tela ===== */
// A foto já está presa na tela, no lugar certo, quando a TV apaga. Ao abrir, a página não muda de altura.
const lugar = () => $('#historia').getBoundingClientRect().bottom - palco.clientHeight, irCapa = b => scrollTo({ top: scrollY + lugar() + 1, behavior: b });
const raspa = criarRaspa($('#raspa'), { calmo, aoAbrir() { const falta = lugar(); capa.abre(); if (falta > 1) irCapa('instant'); removeEventListener('scroll', passou); } });
// raspar é só um convite: quem não raspa vê a camiseta do mesmo jeito, logo em seguida
let abreSo; function espia(v) { if (!v) { clearTimeout(abreSo); abreSo = 0; } else abreSo ||= setTimeout(raspa.abre, 1800); }
function passou() { if (lugar() < -innerHeight * .04) raspa.abre(); } addEventListener('scroll', passou, { passive: true }); // quem passou direto não fica com a tela coberta

/* ===== carrossel ===== */
for (const m of IDEIAS) $('#trilho').append(novo('article', {}, novo('img', { src: `assets/ideias/${m.id}.webp?v=${document.documentElement.dataset.v}`, alt: `Camiseta com a frase Não vou esconder que Deus ${m.frase.toLowerCase()}, feita com ${m.nome.toLowerCase()}`, loading: 'lazy', width: 900, height: 900 }), novo('h3', { textContent: m.nome }), novo('button', { type: 'button', textContent: 'Usar esta ideia', onclick() { Object.assign(est, { tecnica: m.tecnica, frase: m.frase, linhas: [...m.linhas], apliques: m.apliques.map(a => ({ ...a })) }); $('#camiseta').scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); if (cam) { cam.sincronizar(est.apliques); aoEscrever(); } else escreve(); } })));
$('.setas').onclick = e => { const i = [...$('.setas').children].indexOf(e.target); if (i >= 0) $('#trilho').scrollBy({ left: (i ? 1 : -1) * $('#trilho').firstElementChild.getBoundingClientRect().width, behavior: calmo ? 'auto' : 'smooth' }); };

/* ===== o estilo muda, a mensagem fica ===== */
if (!calmo) { const E = ['VT323', 'Anton', 'Permanent Marker', 'Alfa Slab One', 'Fredoka', 'Archivo'], m = $('#muda'); let k = 0, tm;
  const troca = () => { m.style.fontFamily = `"${E[++k % E.length]}"`; }; new IntersectionObserver(([e]) => { clearInterval(tm); if (e.isIntersecting) tm = setInterval(troca, 850); }).observe(m); for (const f of E) document.fonts.load(`40px "${f}"`, 'O estilo'); }
