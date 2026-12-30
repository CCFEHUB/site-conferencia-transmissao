/**
 * CONFERÊNCIA DE JOVENS CCFE · super planilha
 * Pedidos (o dinheiro), Pessoas (quem vem e a camiseta), Produção, Ofertas, Gastos e Mural em um lugar só.
 * Cole em Extensões > Apps Script de uma planilha nova, rode "setup" e implante como App da Web.
 *
 * Cada envio do site é UM pedido, com uma ou mais pessoas da família. O pagamento é marcado só em Pedidos.
 * Segurança: o site só consegue ENVIAR. Ele nunca recebe nome, telefone ou pedido de ninguém.
 */
const FUSO = 'America/Sao_Paulo';
const NORMAIS = ['PP', 'P', 'M', 'G', 'GG', 'XG'], ESPECIAIS = ['2 anos', '4 anos', '6 anos', 'X2'], TAM = NORMAIS.concat(ESPECIAIS), MAX = 8;
const COR = { p: '#0a0a0a', c: '#1b1b1a', b: '#f2f2ee', a: '#f2ec9b', z: '#a8a8a1' }; // as cores do site
const PAGO = ['Aguardando', 'Pago', 'Cancelado'], FORMAS = ['Pix', 'Dinheiro', 'Cartão'];

const ABAS = {
  'Pedidos': ['Código', 'Data', 'Quem inscreveu', 'WhatsApp', 'Pessoas', 'Total', 'Pagamento', 'Forma', 'Mensagem', 'Anotações'],
  'Pessoas': ['Pedido', 'Data', 'Nome', 'WhatsApp', 'Nascimento', 'Idade no dia', 'Camiseta', 'Responsável', 'WhatsApp resp.', 'Igreja', 'Primeira vez', 'Observações', 'Ideia de frase', 'Pagamento', 'Chegou', 'Pegou a camiseta'],
  'Ofertas': ['Data', 'De quem / origem', 'Valor', 'Forma', 'Observações'],
  'Gastos': ['Data', 'Descrição', 'Área', 'Valor', 'Pago por', 'Reembolsado', 'Observações'],
  'Mural': ['Código', 'Data', 'Frase', 'Aprovada'],
};
const CONFIG = [
  ['Valor da inscrição', 90, 'Por pessoa, com a camiseta. 0 = o site mostra "a definir".'],
  ['Família: 2 pessoas', 0, 'Valor POR PESSOA quando vêm 2 da família. 0 = desconto ainda não definido.'],
  ['Família: 3 pessoas', 0, 'Valor POR PESSOA quando vêm 3.'],
  ['Família: 4 ou mais', 0, 'Valor POR PESSOA quando vêm 4 ou mais.'],
  ['Inscrições abertas', true, 'Desmarque para fechar as inscrições no site.'],
  ['Limite de pessoas', 0, '0 = sem limite.'],
  ['Meta de arrecadação', 0, 'Aparece como barra no Painel.'],
  ['Chave Pix', '', 'Chave da igreja. Celular com +55. Vazia = o site não mostra Pix.'],
  ['Nome no Pix', 'CCFE', 'Nome de quem recebe, até 25 letras.'],
  ['Cidade no Pix', '', 'Cidade de quem recebe, até 15 letras.'],
  ['WhatsApp da equipe', '', 'Quem recebe os comprovantes, com DDD. Aparece no site só depois da inscrição. Vazio = sem botão.'],
  ['Link da planilha da cafeteria', '', 'Cole o link da planilha do estoque para somar o dinheiro da cafeteria.'],
  ['Cafeteria: dinheiro recebido', '', 'Automático. Se aparecer #REF!, clique na célula e em "Permitir acesso".'],
  ['Cafeteria: gastos', '', 'Automático.'],
];
const cel_ = n => 'B' + (CONFIG.findIndex(c => c[0] === n) + 2); // endereço de um item na aba Config

/* ===================== site ===================== */
function doGet() {
  const c = conf_(), frases = linhas_('Mural').filter(r => r[3] === true).map(r => String(r[2]).replace(/^'/, ''));
  return json_({ ok: true, data: { combo: num_(c['Valor da inscrição']), familia: faixas_(c), inscricoes: c['Inscrições abertas'] === true && !lotado_(c, 1), mural: frases.slice(-40).reverse() } });
}
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.acao !== 'inscrever') throw new Error('Ação desconhecida');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { freio_(); return json_({ ok: true, data: inscrever_(b.dados || {}) }); } finally { SpreadsheetApp.flush(); lock.releaseLock(); }
  } catch (err) { return json_({ ok: false, erro: String((err && err.message) || err) }); }
}
function faixas_(c) { return ['2 pessoas', '3 pessoas', '4 ou mais'].map(n => num_(c['Família: ' + n])); }
/** Valor para n pessoas. aberto = vem família, mas o desconto ainda não foi definido em Config. */
function conta_(c, n) {
  const f = faixas_(c); let cada = num_(c['Valor da inscrição']), achou = false;
  for (let k = 2; k <= Math.min(n, 4); k++) if (f[k - 2] > 0) { cada = f[k - 2]; achou = true; }
  return { total: cada * n, aberto: n > 1 && !achou };
}
function inscrever_(d) {
  const c = conf_(); if (c['Inscrições abertas'] !== true) throw new Error('As inscrições estão fechadas.');
  // confere tudo antes de gravar qualquer linha
  const fone = fone_(d.whats), eu = pessoa_(d), menor = eu.idade < 18;
  const resp = menor ? nome_(d.resp, 'Informe o nome completo do responsável.') : eu.nome, foneResp = menor ? fone_(d.respWhats) : fone;
  if (d.familia != null && !Array.isArray(d.familia)) throw new Error('Confira a família.');
  const todos = [eu].concat((d.familia || []).slice(0, MAX).map(pessoa_)), n = todos.length; if (n > MAX) throw new Error('São no máximo ' + MAX + ' pessoas por vez.');
  const chave = l => l.map(x => x.toLowerCase()).sort().join('|'), nomes = todos.map(p => p.nome); if (new Set(nomes.map(x => x.toLowerCase())).size < n) throw new Error('Tem um nome repetido.');

  // o mesmo envio de novo (internet caiu, clicou duas vezes) devolve o mesmo pedido
  const antes = linhas_('Pedidos').find(r => so_(r[3]) === so_(fone) && String(r[2]).toLowerCase() === eu.nome.toLowerCase() && r[6] !== 'Cancelado');
  if (antes) {
    if (chave(linhas_('Pessoas').filter(r => r[0] === antes[0]).map(r => String(r[2]))) !== chave(nomes)) throw new Error('Você já tem a inscrição ' + antes[0] + '. Para incluir ou trocar alguém, fale com a equipe.');
    return volta_(c, antes[0], num_(antes[5]), antes[6] === 'Pago', /^Combinar/.test(antes[9]));
  }
  if (lotado_(c, n)) throw new Error('Não há mais vagas para essa quantidade de pessoas.');

  const v = conta_(c, n), cod = codigo_(), hoje = new Date(), igreja = txt_(d.igreja, 80) || 'Nenhuma', frase = txt_(d.frase, 12).toUpperCase();
  try {
    const l = grava_('Pedidos', [[cod, hoje, eu.nome, fone, n, v.total, 'Aguardando', '', '', v.aberto ? 'Combinar o desconto da família' : '']]);
    aba_('Pedidos').getRange(l, 9).setFormula(`=HYPERLINK("https://wa.me/55"&REGEXREPLACE(D${l},"\\D","")&"?text="&ENCODEURL("Oi, "&INDEX(SPLIT(C${l}," "),1)&"! Aqui é da equipe da conferência. "&IF(G${l}="Pago","Sua inscrição "&A${l}&" está confirmada.","Sua inscrição "&A${l}&" está aguardando o pagamento de "&"R$ "&F${l}&".")),"Chamar")`);
    const p = grava_('Pessoas', todos.map((x, i) => [cod, hoje, x.nome, fone, x.nasc, x.idade, x.tam, x.idade < 18 ? resp : '', x.idade < 18 ? foneResp : '', igreja, i ? '' : d.primeira === true ? 'Sim' : 'Não', i ? '' : txt_(d.obs, 300), i ? '' : frase, '', false, false]));
    // o pagamento de cada pessoa acompanha o pedido
    aba_('Pessoas').getRange(p, 14, n, 1).setFormulas(todos.map((x, i) => [`=IFERROR(INDEX(Pedidos!G:G,MATCH(A${p + i},Pedidos!A:A,0)),"Aguardando")`]));
    if (frase && d.mural === true) grava_('Mural', [[cod, hoje, frase, false]]);
    SpreadsheetApp.flush();
  } catch (err) { // ou grava tudo, ou não fica nada pela metade
    console.error(err); ['Mural', 'Pessoas', 'Pedidos'].forEach(n => { const s = aba_(n), ids = s.getRange('A:A').getValues(); for (let k = ids.length; k > 1; k--) if (ids[k - 1][0] === cod) s.deleteRow(k); });
    throw new Error('A planilha não aceitou a inscrição. Avise a equipe.');
  }
  return volta_(c, cod, v.total, false, v.aberto);
}
function pessoa_(p) {
  const nome = nome_(p && p.nome), nasc = data_(p.nascimento); if (TAM.indexOf(p.tamanho) < 0) throw new Error('Escolha o tamanho da camiseta de ' + nome + '.');
  return { nome, nasc, idade: idade_(nasc), tam: p.tamanho };
}
/** O que volta para o site: só o código, o valor e o Pix de quem acabou de enviar. */
function volta_(c, cod, total, pago, combinar) {
  const f = so_(c['WhatsApp da equipe']).replace(/^55(?=\d{10,11}$)/, '');
  return { codigo: cod, total, combinar, pix: pago || combinar ? '' : pix_(c, total, cod), equipe: f.length >= 10 ? '55' + f : '' };
}

/* ===================== planilha ===================== */
function onOpen() { SpreadsheetApp.getUi().createMenu('Conferência').addItem('Refazer o visual', 'setup').addToUi(); }
/** Rode uma vez. Pode rodar de novo: refaz o Painel e a Produção e não apaga dados. */
function setup() {
  const ss = SpreadsheetApp.getActive(); ss.setSpreadsheetTimeZone(FUSO); ss.setSpreadsheetLocale('pt_BR');
  const velha = aba_('Pessoas'); if (velha && velha.getRange('N1').getValue() === 'Estilo que quer usar') velha.deleteColumn(14); // coluna que existia na primeira versão
  Object.keys(ABAS).forEach(n => { const sh = ss.getSheetByName(n) || ss.insertSheet(n); sh.getRange(1, 1, 1, ABAS[n].length).setValues([ABAS[n]]); sh.setFrozenRows(1); papel_(sh, ABAS[n].length); });
  const P = aba_('Pedidos'), G = aba_('Pessoas'), O = aba_('Ofertas'), S = aba_('Gastos'), M = aba_('Mural');
  const DH = 'dd/MM/yyyy HH:mm', D = 'dd/MM/yyyy', RS = 'R$ #,##0.00', f = (sh, a, x) => sh.getRange(a).setNumberFormat(x);
  f(P, 'B2:B', DH); f(P, 'F2:F', RS); lista_(P, 'G2:G', PAGO); lista_(P, 'H2:H', FORMAS);
  f(G, 'B2:B', DH); f(G, 'E2:E', D); lista_(G, 'G2:G', TAM); G.setFrozenColumns(3);
  f(O, 'A2:A', D); f(O, 'C2:C', RS); lista_(O, 'D2:D', FORMAS);
  f(S, 'A2:A', D); f(S, 'D2:D', RS); lista_(S, 'C2:C', ['Camisetas', 'Som e luz', 'Decoração', 'Comida', 'Divulgação', 'Convidados', 'Outros']); lista_(S, 'F2:F', ['Não precisa', 'Falta reembolsar', 'Reembolsado']);
  f(M, 'B2:B', DH); cores_(P, 'G2:G'); cores_(G, 'N2:N');
  [[P, 2, 130], [P, 3, 230], [P, 4, 130], [P, 10, 260], [G, 2, 130], [G, 3, 230], [G, 4, 130], [P, 7, 120], [P, 9, 110], [G, 6, 130], [G, 8, 200], [G, 9, 150], [G, 11, 130], [G, 12, 240], [G, 13, 150], [G, 14, 120], [G, 16, 170], [O, 2, 240], [S, 2, 280], [M, 3, 200]].forEach(([s, col, w]) => s.setColumnWidth(col, w));
  P.getRange('G1').setNote('Marque "Pago" aqui. As pessoas do pedido ficam pagas sozinhas.'); P.getRange('F1').setNote('Pode corrigir à mão, por exemplo ao combinar um desconto.');
  G.getRange('N1').setNote('Automático: vem de Pedidos. Se só uma pessoa da família desistir, escreva "Cancelado" por cima e corrija o Total em Pedidos.');

  let K = aba_('Config'); const antes = K ? conf_() : {}; if (!K) K = ss.insertSheet('Config');
  K.getRange(1, 1, 1, 3).setValues([['O que', 'Valor', 'Como usar']]); K.setFrozenRows(1); papel_(K, 3); K.getRange(2, 2, CONFIG.length, 1).clearDataValidations().setHorizontalAlignment('left');
  CONFIG.forEach(([n, v, a], i) => { const c = K.getRange(i + 2, 2); K.getRange(i + 2, 1).setValue(n); K.getRange(i + 2, 3).setValue(a); if (typeof v === 'boolean') c.insertCheckboxes(); if (/^(Chave Pix|WhatsApp)/.test(n)) c.setNumberFormat('@'); if (n.indexOf('Cafeteria:') < 0) c.setValue(n in antes ? antes[n] : v); });
  const link = cel_('Link da planilha da cafeteria');
  [['Cafeteria: dinheiro recebido', 'B7'], ['Cafeteria: gastos', 'B8']].forEach(([n, a]) => K.getRange(cel_(n)).setFormula(`=IF(${link}="",0,IMPORTRANGE(${link},"Resumo!${a}"))`).setNumberFormat(RS));
  ['Valor da inscrição', 'Família: 2 pessoas', 'Família: 3 pessoas', 'Família: 4 ou mais', 'Meta de arrecadação'].forEach(n => f(K, cel_(n), RS));
  K.setColumnWidth(1, 250); K.setColumnWidth(2, 260); K.setColumnWidth(3, 680);

  K.getRange(2, 2, CONFIG.length, 1).setFontWeight('bold').setFontSize(12); K.getRange(2, 3, CONFIG.length, 1).setFontColor('#6b6b65');
  [P, G, M].forEach(s => s.getRange('A2:A').setFontFamily('VT323').setFontSize(15));
  P.getRange('F2:F').setFontWeight('bold'); [[P, 'G2:H'], [P, 'E2:E'], [P, 'I2:I'], [G, 'F2:G'], [G, 'K2:K'], [G, 'N2:P']].forEach(([s, a]) => s.getRange(a).setHorizontalAlignment('center'));

  producao_(ss); painel_(ss); ['Painel', 'Produção'].forEach(n => aba_(n).setTabColor(COR.a));
  ['Painel', 'Pedidos', 'Pessoas', 'Produção', 'Ofertas', 'Gastos', 'Mural', 'Config'].forEach((n, i) => { ss.setActiveSheet(ss.getSheetByName(n)); ss.moveActiveSheet(i + 1); });
  ss.getSheets().forEach(s => { if (/^(Página|Planilha|Sheet|Folha)\s?1$/.test(s.getName()) && s.getLastRow() === 0) ss.deleteSheet(s); });
  ss.setActiveSheet(ss.getSheetByName('Painel'));
}
/** Aba refeita do zero a cada setup, do tamanho certo e toda escura. */
function tela_(ss, n, cols, lins) {
  const resto = ss.getSheetByName(n + ' novo'); if (resto) ss.deleteSheet(resto); // sobra de um setup interrompido
  const velha = ss.getSheetByName(n), p = ss.insertSheet(n + ' novo'); if (velha) ss.deleteSheet(velha); p.setName(n);
  p.deleteColumns(cols + 1, p.getMaxColumns() - cols); p.deleteRows(lins + 1, p.getMaxRows() - lins); p.setHiddenGridlines(true);
  p.getRange(1, 1, lins, cols).setBackground(COR.p).setFontColor(COR.b).setFontFamily('Archivo').setFontSize(11).setVerticalAlignment('middle').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  return p;
}
/** Escreve em uma área (junta as células). o: tam, tv (fonte do título), cor, bg, lado, fmt, forte */
function por_(p, a, v, o) {
  const r = p.getRange(a), x = o || {}; if (a.indexOf(':') > 0) r.merge();
  if (x.bg) r.setBackground(x.bg); if (x.cor) r.setFontColor(x.cor); if (x.tv) r.setFontFamily('VT323'); if (x.tam) r.setFontSize(x.tam); if (x.lado) r.setHorizontalAlignment(x.lado); if (x.fmt) r.setNumberFormat(x.fmt); if (x.forte) r.setFontWeight('bold');
  const c = p.getRange(a.split(':')[0]); if (v[0] === '=') c.setFormula(v); else if (v !== '') c.setValue(v);
}
/** Bloco de barras (20 blocos no máximo, para caber na célula em qualquer fonte). c = colunas [nome de, até, barra de, até, número]; itens = [nome, fórmula]; max = fórmula do tamanho cheio (vazio = o maior da lista). */
function barras_(p, l, titulo, itens, c, o) {
  const x = o || {}, a = l + 1, z = l + itens.length, max = x.max || `MAX(${c[4]}${a}:${c[4]}${z})`;
  por_(p, `${c[0]}${l}:${c[4]}${l}`, titulo, { tv: true, tam: 20, cor: COR.a }); p.setRowHeight(l, 40);
  itens.forEach(([n, f], i) => {
    const r = a + i, num = c[4] + r; p.setRowHeight(r, 28);
    por_(p, `${c[0]}${r}:${c[1]}${r}`, n, { cor: COR.b }); por_(p, num, f, { tv: true, tam: 17, lado: 'right', fmt: x.fmt || '0' });
    por_(p, `${c[2]}${r}:${c[3]}${r}`, `=IF(N(${num})<=0,"",REPT("█",MAX(1,MIN(20,ROUND(20*${num}/MAX(1,${max}))))))`, { tv: true, tam: 14, cor: x.cor || COR.a });
  });
}
const PESSOA = (...x) => '=COUNTIFS(' + ['Pessoas!A:A,"C*"', 'Pessoas!N:N,"<>Cancelado"'].concat(x).join(',') + ')';
function painel_(ss) {
  // contas do gráfico de dias, em uma aba escondida
  const d = tela_(ss, 'Dados', 2, 31); d.getRange('A1:B1').setValues([['Dia', 'Inscrições']]);
  d.getRange(2, 1, 30, 2).setFormulas(Array.from({ length: 30 }, (_, i) => [`=TODAY()-${29 - i}`, PESSOA(`Pessoas!B:B,">="&A${i + 2}`, `Pessoas!B:B,"<"&(A${i + 2}+1)`)])); d.getRange('A2:A31').setNumberFormat('dd/MM');

  // quatro cartões de 3 colunas, com colunas finas entre eles
  const p = tela_(ss, 'Painel', 17, 37), RS = '[$R$ ]#,##0', k = n => 'Config!' + cel_(n), ESQ = ['B', 'C', 'D', 'G', 'H'], DIR = ['J', 'K', 'L', 'O', 'P'];
  for (let c = 1; c <= 17; c++) p.setColumnWidth(c, c === 1 || c === 17 ? 30 : c === 5 || c === 13 ? 14 : c === 9 ? 34 : 88);
  por_(p, 'B2:K2', 'O QUE OUVIMOS, CONTAREMOS', { tv: true, tam: 34 }); por_(p, 'L2:P2', '05 02 27', { tv: true, tam: 34, cor: COR.a, lado: 'right' });
  por_(p, 'B3:K3', 'Conferência de Jovens CCFE', { cor: COR.z }); por_(p, 'L3:P3', '=IF(DATE(2027,2,5)>TODAY(),"Faltam "&(DATE(2027,2,5)-TODAY())&" dias",IF(DATE(2027,2,5)=TODAY(),"É hoje","Já aconteceu"))', { cor: COR.z, lado: 'right' });
  const cartao = (a, b, nome, f, nota, fmt, claro) => { const bg = claro ? COR.a : COR.c, cor = claro ? COR.p : COR.b; por_(p, `${a}5:${b}5`, '      ' + nome, { bg, cor: claro ? COR.p : COR.z }); por_(p, `${a}6:${b}6`, f, { bg, cor, tv: true, tam: 44, fmt: '" "' + fmt, lado: 'left' }); por_(p, `${a}7:${b}7`, nota, { bg, cor: claro ? COR.p : COR.z, tam: 10 }); };
  cartao('B', 'D', 'Pessoas inscritas', PESSOA(), '="       "&P22&" pagas, "&(B6-P22)&" aguardando"', '0', true);
  cartao('F', 'H', 'Arrecadado', '=SUM(H22:H24)', '="       Inscrições, ofertas e cafeteria"', RS);
  cartao('J', 'L', 'Falta receber', '=SUMIFS(Pedidos!F:F,Pedidos!G:G,"Aguardando")', '="       "&COUNTIFS(Pedidos!G:G,"Aguardando")&" pedidos em aberto"', RS);
  cartao('N', 'P', 'Saldo', `=F6-SUM(Gastos!D2:D)-IFERROR(${k('Cafeteria: gastos')},0)`, '="       Já sem os gastos"', RS);
  const meta = k('Meta de arrecadação'), pct = `ROUND(44*MIN(1,F6/${meta}))`;
  por_(p, 'B9:C9', 'META', { tv: true, tam: 20, cor: COR.a }); por_(p, 'D9:N9', `=IF(N(${meta})<=0,"Defina a meta na aba Config",REPT("█",${pct})&REPT("░",44-${pct}))`, { tv: true, tam: 18, cor: COR.a }); por_(p, 'O9:P9', `=IF(N(${meta})<=0,"",F6/${meta})`, { tv: true, tam: 24, lado: 'right', fmt: '0%' });

  por_(p, 'B11:H11', 'INSCRIÇÕES NOS ÚLTIMOS 30 DIAS', { tv: true, tam: 20, cor: COR.a });
  barras_(p, 11, 'CAMISETAS POR TAMANHO', NORMAIS.map(t => [t, PESSOA(`Pessoas!G:G,"${t}"`)]).concat([['Especiais', '=' + ESPECIAIS.map(t => PESSOA(`Pessoas!G:G,"${t}"`).slice(1)).join('+')]]), DIR);
  const eixo = { color: COR.z, fontSize: 10 };
  p.insertChart(p.newChart().asColumnChart().addRange(d.getRange('A1:B31')).setNumHeaders(1).setPosition(12, 2, 0, 0).setOption('width', 542).setOption('height', 222).setOption('backgroundColor', COR.p).setOption('colors', [COR.a]).setOption('legend', { position: 'none' })
    .setOption('bar', { groupWidth: '70%' }).setOption('chartArea', { left: 34, top: 10, width: '92%', height: '78%' }).setOption('hAxis', { textStyle: eixo, format: 'dd/MM', gridlines: { color: COR.p } }).setOption('vAxis', { textStyle: eixo, minValue: 0, gridlines: { color: '#2b2b29' }, baselineColor: '#5a5a54' }).build());

  const forma = f => `=SUMIFS(Pedidos!F:F,Pedidos!G:G,"Pago",Pedidos!H:H,"${f}")+SUMIFS(Ofertas!C:C,Ofertas!D:D,"${f}")`;
  barras_(p, 21, 'DINHEIRO', [['Inscrições', '=SUMIFS(Pedidos!F:F,Pedidos!G:G,"Pago")'], ['Ofertas', '=SUM(Ofertas!C2:C)'], ['Cafeteria', `=IFERROR(${k('Cafeteria: dinheiro recebido')},0)`], ['Em Pix', forma('Pix')], ['Em dinheiro', forma('Dinheiro')], ['No cartão', forma('Cartão')], ['Sem forma marcada', '=H22+H23-SUM(H25:H27)']], ESQ, { fmt: RS });
  barras_(p, 21, 'QUEM VEM', [['Pagas', PESSOA('Pessoas!N:N,"Pago"')], ['Primeira vez', PESSOA('Pessoas!K:K,"Sim"')], ['De fora da CCFE', PESSOA('Pessoas!J:J,"<>CCFE"')], ['Menores de 18', PESSOA('Pessoas!F:F,"<18"')], ['Já chegaram', PESSOA('Pessoas!O:O,TRUE')], ['Pegaram a camiseta', PESSOA('Pessoas!P:P,TRUE')]], DIR, { max: 'B$6' });
  barras_(p, 30, 'IDADES', [['Até 12', 0, 12], ['13 a 17', 13, 17], ['18 a 24', 18, 24], ['25 a 34', 25, 34], ['35 ou mais', 35, 200]].map(([n, a, b]) => [n, PESSOA(`Pessoas!F:F,">=${a}"`, `Pessoas!F:F,"<=${b}"`)]), ESQ);
  por_(p, 'J30:P30', 'PRECISA DE ATENÇÃO', { tv: true, tam: 20, cor: COR.a });
  const nomes = 'FILTER(Pessoas!C2:C,Pessoas!C2:C<>"",Pessoas!N2:N<>"Cancelado")';
  [['Pedidos sem pagar há mais de 3 dias', '=COUNTIFS(Pedidos!G:G,"Aguardando",Pedidos!B:B,"<"&(TODAY()-3))'], ['Famílias para combinar desconto', '=COUNTIFS(Pedidos!G:G,"Aguardando",Pedidos!J:J,"Combinar*")'], ['Nomes repetidos para conferir', `=IFERROR(ROWS(${nomes})-COUNTUNIQUE(${nomes}),0)`], ['Frases do mural para aprovar', '=COUNTIFS(Mural!A:A,"C*",Mural!D:D,FALSE)'], ['Reembolsos pendentes', '=COUNTIF(Gastos!F:F,"Falta reembolsar")']]
    .forEach(([n, f], i) => { por_(p, `J${31 + i}:O${31 + i}`, n); por_(p, 'P' + (31 + i), f, { tv: true, tam: 17, lado: 'center', fmt: '0' }); });
  p.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0).setBackground(COR.a).setFontColor(COR.p).setRanges([p.getRange('P31:P35')]).build()]);
  [[1, 18], [2, 50], [3, 24], [4, 20], [5, 36], [6, 62], [7, 34], [8, 16], [9, 40], [10, 14], [19, 28], [20, 22], [29, 22]].forEach(([l, h]) => p.setRowHeight(l, h));
  d.hideSheet();
}
/** Para comprar as camisetas: o que está pago e o total pedido ao lado. */
function producao_(ss) {
  const p = tela_(ss, 'Produção', 6, 18); [30, 230, 330, 100, 150, 30].forEach((w, i) => p.setColumnWidth(i + 1, w)); p.setRowHeight(1, 18);
  const bloco = (l, t, itens, col) => {
    const a = l + 1, z = l + itens.length, n = (x, c) => `=COUNTIFS(Pessoas!${col}:${col},"${x}",Pessoas!N:N,"${c}")`, tot = { tv: true, tam: 22, bg: COR.a, cor: COR.p };
    por_(p, `B${l}:C${l}`, t, { tv: true, tam: 26, cor: COR.a }); por_(p, 'D' + l, 'Pagas', { cor: COR.z, lado: 'right' }); por_(p, 'E' + l, 'Todas as pedidas', { cor: COR.z, lado: 'right' }); p.setRowHeight(l, 48);
    itens.forEach((x, i) => { const r = a + i; p.setRowHeight(r, 32); por_(p, 'B' + r, x, { tam: 12 }); por_(p, 'D' + r, n(x, 'Pago'), { tv: true, tam: 20, lado: 'right' }); por_(p, 'E' + r, n(x, '<>Cancelado'), { tv: true, tam: 20, lado: 'right' });
      por_(p, 'C' + r, `=IF(E${r}=0,"",REPT("█",ROUND(22*D${r}/MAX(E$${a}:E$${z})))&REPT("░",ROUND(22*E${r}/MAX(E$${a}:E$${z}))-ROUND(22*D${r}/MAX(E$${a}:E$${z}))))`, { tv: true, tam: 15, cor: COR.a }); });
    const r = z + 1; por_(p, 'B' + r, 'TOTAL', tot); por_(p, 'C' + r, '', tot); ['D', 'E'].forEach(c => por_(p, c + r, `=SUM(${c}${a}:${c}${z})`, Object.assign({ lado: 'right' }, tot))); p.setRowHeight(r, 42); return r + 2;
  };
  bloco(bloco(2, 'CAMISETAS BRANCAS', NORMAIS, 'G'), 'CAMISETAS ESPECIAIS', ESPECIAIS, 'G');
}
/** Visual das abas de preencher: papel claro, linhas alternadas e topo da conferência. */
function papel_(sh, w) {
  const l = sh.getMaxRows(), r = sh.getRange(1, 1, l, w); sh.getBandings().forEach(b => b.remove()); sh.setHiddenGridlines(true); sh.setTabColor(COR.b);
  r.setFontFamily('Archivo').setFontSize(10).setVerticalAlignment('middle').setFontColor(COR.p); r.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false).setHeaderRowColor(COR.p).setFirstRowColor('#ffffff').setSecondRowColor(COR.b);
  topo_(sh.getRange(1, 1, 1, w)); sh.setRowHeight(1, 42);
}
function topo_(r) { return r.setBackground(COR.p).setFontColor(COR.a).setFontFamily('VT323').setFontSize(16).setFontWeight('normal').setVerticalAlignment('middle'); }
function lista_(sh, a, op) { sh.getRange(a).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(op, true).setAllowInvalid(false).build()); }
function cores_(sh, a) {
  const r = sh.getRange(a); sh.setConditionalFormatRules([['Aguardando', '#f2ec9b', '#0a0a0a'], ['Pago', '#0a0a0a', '#f2ec9b'], ['Cancelado', '#dddddd', '#777777']].map(([t, bg, fg]) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(t).setBackground(bg).setFontColor(fg).setRanges([r]).build()));
}

/* ===================== utilitários ===================== */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function aba_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }
function linhas_(n) { const s = aba_(n), u = s.getLastRow(); return u < 2 ? [] : s.getRange(2, 1, u - 1, ABAS[n].length).getValues().filter(r => r[0] !== ''); }
/** Grava as linhas logo depois da última com código e devolve o número da primeira. */
function grava_(n, linhas) {
  const s = aba_(n), ids = s.getRange('A:A').getValues(); let u = ids.length; while (u > 0 && ids[u - 1][0] === '') u--;
  if (u + linhas.length > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 200);
  linhas[0].forEach((v, j) => { if (v === false) s.getRange(u + 1, j + 1, linhas.length, 1).insertCheckboxes(); });
  s.getRange(u + 1, 1, linhas.length, linhas[0].length).setValues(linhas.map(l => l.map(seguro_)));
  return u + 1;
}
/** Impede que um texto enviado pelo site vire fórmula na planilha. */
function seguro_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function conf_() { const s = aba_('Config'), o = {}; s.getRange(2, 1, CONFIG.length, 2).getValues().forEach(r => { if (r[0]) o[r[0]] = r[1]; }); return o; }
function lotado_(c, n) { const l = num_(c['Limite de pessoas']); return l > 0 && linhas_('Pessoas').filter(r => r[13] !== 'Cancelado').length + n > l; }
/** Freio contra robôs: no máximo 40 envios por minuto somando todo mundo. */
function freio_() { const c = CacheService.getScriptCache(), k = 'm' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0); if (n >= 40) throw new Error('Muita gente enviando agora. Tente em um minuto.'); c.put(k, String(n + 1), 120); }
function codigo_() { const usados = linhas_('Pedidos').map(r => r[0]), abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c; do { c = 'C'; for (let i = 0; i < 4; i++) c += abc[Math.floor(Math.random() * abc.length)]; } while (usados.indexOf(c) >= 0); return c; }
function txt_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function num_(v) { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
function so_(v) { return String(v).replace(/\D/g, ''); }
function nome_(v, msg) { const n = txt_(v, 80); if (n.indexOf(' ') < 0) throw new Error(msg || 'Informe nome e sobrenome.'); return n; }
function fone_(v) { const d = so_(v).replace(/^55(?=\d{10,11}$)/, ''); if (d.length < 10 || d.length > 11) throw new Error('Confira o WhatsApp.'); return '(' + d.slice(0, 2) + ') ' + d.slice(2, -4) + '-' + d.slice(-4); }
function data_(v) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v)); const d = m && new Date(+m[1], +m[2] - 1, +m[3], 12); if (!d || d > new Date() || +m[1] < 1920) throw new Error('Confira a data de nascimento.'); return d; }
function idade_(d) { let i = 2027 - d.getFullYear(); if (d.getMonth() > 1 || (d.getMonth() === 1 && d.getDate() > 5)) i--; return i; }
/** Pix copia e cola com valor e código do pedido (padrão BR Code do Banco Central). */
function pix_(c, valor, cod) {
  const chave = String(c['Chave Pix'] || '').trim(); if (!chave || !(valor > 0)) return '';
  const asc = (s, n) => String(s || '').normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, n), t = (id, v) => id + ('0' + v.length).slice(-2) + v;
  const s = t('00', '01') + t('26', t('00', 'br.gov.bcb.pix') + t('01', chave)) + t('52', '0000') + t('53', '986') + t('54', valor.toFixed(2)) + t('58', 'BR') + t('59', asc(c['Nome no Pix'], 25) || 'CCFE') + t('60', asc(c['Cidade no Pix'], 15) || 'BRASIL') + t('62', t('05', cod)) + '6304';
  let r = 0xFFFF; for (let i = 0; i < s.length; i++) { r ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) r = r & 0x8000 ? (r << 1) ^ 0x1021 : r << 1; r &= 0xFFFF; }
  return s + ('000' + r.toString(16).toUpperCase()).slice(-4);
}
