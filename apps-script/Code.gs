/**
 * CONFERÊNCIA DE JOVENS CCFE · super planilha
 * Inscrições, camisetas, dinheiro, produção e mural em um lugar só.
 * Cole em Extensões > Apps Script de uma planilha nova, rode "setup" e implante como App da Web.
 *
 * Segurança: o site só consegue ENVIAR. Ele nunca recebe nome, telefone ou pedido de ninguém.
 */
const FUSO = 'America/Sao_Paulo';
const TAM = ['PP', 'P', 'M', 'G', 'GG', 'XG'];
const TEC = { caneta: 'Caneta', bordado: 'Bordado', lantejoula: 'Lantejoula', tinta: 'Tinta', jeans: 'Jeans', retalho: 'Retalho', broche: 'Broche', pedra: 'Pedraria' };
const PAGO = ['Aguardando', 'Pago', 'Cancelado'], FORMAS = ['Pix', 'Dinheiro', 'Cartão'];
const COMBO = 'Inscrição com camiseta', SO_I = 'Só inscrição', SO_C = 'Só camiseta';
const PROD = ['Na fila', 'Produzindo', 'Pronta', 'Entregue'];

const ABAS = {
  'Inscrições': ['Código', 'Data', 'Nome', 'WhatsApp', 'Nascimento', 'Idade no dia', 'Responsável', 'WhatsApp resp.', 'É da CCFE', 'Igreja', 'Primeira vez', 'Observações', 'Valor', 'Pagamento', 'Forma', 'Chegou', 'Camiseta'],
  'Camisetas': ['Código', 'Data', 'Nome', 'WhatsApp', 'Tamanho', 'Qtd', 'Frase', 'Feita com', 'Letras', 'Enfeites', 'Entrega', 'Cidade', 'Valor un.', 'Total', 'Pagamento', 'Forma', 'Produção', 'Observações', 'Arte (dados)'],
  'Ofertas': ['Data', 'De quem / origem', 'Valor', 'Forma', 'Observações'],
  'Gastos': ['Data', 'Descrição', 'Área', 'Valor', 'Pago por', 'Reembolsado', 'Observações'],
  'Mural': ['Código', 'Data', 'Frase', 'Aprovada'],
};
const CONFIG = [
  [COMBO, 0, 'O caminho principal: a pessoa se inscreve e ganha a camiseta. 0 = o site mostra "a definir".'],
  [SO_I, 0, 'Valor para quem não quer a camiseta. 0 = "a definir".'],
  [SO_C, 0, 'Valor de cada camiseta avulsa. 0 = "a definir".'],
  ['Pedidos de camiseta abertos', true, 'Desmarque quando fechar o lote: o site passa a oferecer só a inscrição.'],
  ['Inscrições abertas', true, 'Desmarque para fechar as inscrições no site.'],
  ['Limite de inscrições', 0, '0 = sem limite.'],
  ['Meta de arrecadação', 0, 'Aparece como barra no Painel.'],
  ['Chave Pix', '', 'Chave da igreja. Celular com +55. Vazia = o site não mostra Pix.'],
  ['Nome no Pix', 'CCFE', 'Nome de quem recebe, até 25 letras.'],
  ['Cidade no Pix', '', 'Cidade de quem recebe, até 15 letras.'],
  ['Link da planilha da cafeteria', '', 'Cole o link da planilha do estoque para somar o dinheiro da cafeteria.'],
  ['Cafeteria: dinheiro recebido', '', 'Automático. Se aparecer #REF!, clique na célula e em "Permitir acesso".'],
  ['Cafeteria: gastos', '', 'Automático.'],
];

/* ===================== site ===================== */
function doGet() {
  const c = conf_(), frases = linhas_('Mural').filter(r => r[3] === true).map(r => String(r[2]).replace(/^'/, ''));
  return json_({ ok: true, data: {
    combo: num_(c[COMBO]), inscricao: num_(c[SO_I]), camiseta: num_(c[SO_C]),
    camisetas: c['Pedidos de camiseta abertos'] === true, inscricoes: c['Inscrições abertas'] === true && !lotado_(c), mural: frases.slice(-40).reverse(),
  } });
}
function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents), f = b.acao === 'participar' && participar_;
    if (!f) throw new Error('Ação desconhecida');
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { freio_(); return json_({ ok: true, data: f(b.dados || {}) }); } finally { lock.releaseLock(); }
  } catch (err) { return json_({ ok: false, erro: String((err && err.message) || err) }); }
}
/** Um envio só. Inscrição com camiseta grava nas duas abas com o mesmo código; o valor fica na inscrição. */
function participar_(d) {
  const c = conf_(), tipo = d.tipo, vem = tipo === COMBO || tipo === SO_I, veste = tipo === COMBO || tipo === SO_C;
  if (!vem && !veste) throw new Error('Escolha como quer participar.');
  if (vem && c['Inscrições abertas'] !== true) throw new Error('As inscrições estão fechadas.');
  if (veste && c['Pedidos de camiseta abertos'] !== true) throw new Error('Os pedidos de camiseta estão fechados.');
  // confere tudo antes de gravar qualquer linha
  const nome = nome_(d.nome), fone = fone_(d.whats), frase = txt_(d.frase, 12).toUpperCase(), peca = veste ? peca_(d, tipo === SO_C, frase) : null;
  let cod, valor;
  if (vem) {
    const nasc = data_(d.nascimento), idade = idade_(nasc), menor = idade < 18, casa = d.daCasa === 'Sim';
    if (menor && !String(d.resp || '').trim()) throw new Error('Informe o responsável.');
    const foneResp = menor ? fone_(d.respWhats) : '';
    const rep = linhas_('Inscrições').find(r => so_(r[3]) === so_(fone) && r[2].toLowerCase() === nome.toLowerCase() && r[13] !== 'Cancelado');
    if (rep) { if ((rep[16] !== 'Não') !== veste) throw new Error('Você já está inscrito com o código ' + rep[0] + '. Para mudar a camiseta, fale com a equipe.'); return { codigo: rep[0], total: num_(rep[12]), pix: rep[13] === 'Pago' ? '' : pix_(c, num_(rep[12]), rep[0]) }; }
    if (lotado_(c)) throw new Error('As vagas acabaram.');
    valor = num_(c[tipo]); cod = codigo_('I', 'Inscrições');
    grava_('Inscrições', [cod, new Date(), nome, fone, nasc, idade, menor ? txt_(d.resp, 80) : '', foneResp, casa ? 'Sim' : 'Não', casa ? 'CCFE' : txt_(d.igreja, 80), d.primeira === 'Sim' ? 'Sim' : 'Não', txt_(d.obs, 300), valor, 'Aguardando', '', false, veste ? d.tamanho : 'Não']);
  } else { valor = num_(c[SO_C]) * peca.qtd; cod = codigo_('C', 'Camisetas'); }
  if (veste) {
    const preco = vem ? 0 : num_(c[SO_C]);
    const l = grava_('Camisetas', [cod, new Date(), nome, fone, d.tamanho, peca.qtd, frase || 'EM BRANCO', peca.tec, peca.letras, peca.enfeites, peca.entrega, peca.cidade, preco, preco * peca.qtd, 'Aguardando', '', 'Na fila', vem ? 'Junto com a inscrição' : '', peca.arte]);
    // pagou a inscrição, a camiseta fica paga sozinha
    if (vem) aba_('Camisetas').getRange(l, 15).setFormula(`=IFERROR(INDEX('Inscrições'!N:N,MATCH(A${l},'Inscrições'!A:A,0)),"Aguardando")`);
  }
  if (frase && d.mural === 'Pode') grava_('Mural', [cod, new Date(), frase, false]);
  return { codigo: cod, total: valor, pix: pix_(c, valor, cod) };
}
function peca_(d, avulsa, frase) {
  const qtd = avulsa ? Math.floor(num_(d.qtd)) : 1, casa = avulsa && d.entrega === 'Receber em casa', cidade = txt_(d.cidade, 80);
  if (TAM.indexOf(d.tamanho) < 0) throw new Error('Escolha o tamanho.');
  if (!(qtd >= 1 && qtd <= 5)) throw new Error('Escolha a quantidade.');
  if (frase && !TEC[d.tecnica]) throw new Error('Escolha como a frase é feita.');
  if (casa && !cidade) throw new Error('Informe a cidade.');
  const enf = (Array.isArray(d.apliques) ? d.apliques : []).slice(0, 24).filter(a => a && TEC[a.tec])
    .map(a => ({ lado: a.lado === 'frente' ? 'frente' : 'costas', tec: a.tec, k: num_(a.k), x: num_(a.x), y: num_(a.y), r: num_(a.r), t: num_(a.t) }));
  const conta = {}; enf.forEach(a => { conta[TEC[a.tec]] = (conta[TEC[a.tec]] || 0) + 1; });
  const lin = (Array.isArray(d.linhas) ? d.linhas : []).slice(0, 4), PAL = ['NÃO VOU', 'ESCONDER', 'QUE', 'DEUS'];
  return { qtd, tec: frase ? TEC[d.tecnica] : 'Em branco', letras: PAL.map((p, i) => TEC[lin[i]] ? p + ': ' + TEC[lin[i]] : '').filter(String).join(', ') || 'brancas',
    enfeites: Object.keys(conta).map(k => conta[k] + '× ' + k).join(', '), entrega: casa ? 'Receber em casa' : 'Retirar na conferência', cidade: casa ? cidade : '',
    arte: JSON.stringify({ linhas: PAL.map((p, i) => TEC[lin[i]] ? lin[i] : null), enfeites: enf }) };
}

/* ===================== planilha ===================== */
/** Rode uma vez. Pode rodar de novo: refaz o Painel e a Produção e não apaga dados. */
function setup() {
  const ss = SpreadsheetApp.getActive(); ss.setSpreadsheetTimeZone(FUSO); ss.setSpreadsheetLocale('pt_BR');
  Object.keys(ABAS).forEach(n => {
    const sh = ss.getSheetByName(n) || ss.insertSheet(n), w = ABAS[n].length;
    sh.getRange(1, 1, 1, w).setValues([ABAS[n]]).setFontWeight('bold').setBackground('#0a0a0a').setFontColor('#f2ec9b'); sh.setFrozenRows(1);
  });
  const I = ss.getSheetByName('Inscrições'), C = ss.getSheetByName('Camisetas'), O = ss.getSheetByName('Ofertas'), G = ss.getSheetByName('Gastos'), M = ss.getSheetByName('Mural');
  const DH = 'dd/MM/yyyy HH:mm', D = 'dd/MM/yyyy', RS = 'R$ #,##0.00';
  I.getRange('B2:B').setNumberFormat(DH); I.getRange('E2:E').setNumberFormat(D); I.getRange('M2:M').setNumberFormat(RS); lista_(I, 'N2:N', PAGO); lista_(I, 'O2:O', FORMAS);
  C.getRange('B2:B').setNumberFormat(DH); C.getRange('M2:N').setNumberFormat(RS); lista_(C, 'O2:O', PAGO); lista_(C, 'P2:P', FORMAS); lista_(C, 'Q2:Q', PROD); C.hideColumns(19);
  O.getRange('A2:A').setNumberFormat(D); O.getRange('C2:C').setNumberFormat(RS); lista_(O, 'D2:D', FORMAS);
  G.getRange('A2:A').setNumberFormat(D); G.getRange('D2:D').setNumberFormat(RS); lista_(G, 'C2:C', ['Camisetas', 'Som e luz', 'Decoração', 'Comida', 'Divulgação', 'Convidados', 'Outros']); lista_(G, 'F2:F', ['Não precisa', 'Falta reembolsar', 'Reembolsado']);
  M.getRange('B2:B').setNumberFormat(DH);
  cores_(I, 'N2:N'); cores_(C, 'O2:O'); cores_(C, 'Q2:Q');
  [[I, 3, 230], [I, 12, 220], [C, 3, 230], [C, 10, 200], [C, 11, 180], [O, 2, 240], [G, 2, 280]].forEach(([s, col, w]) => s.setColumnWidth(col, w));

  let K = ss.getSheetByName('Config'); const antes = K ? conf_() : {}; if (!K) K = ss.insertSheet('Config');
  K.getRange(1, 1, 1, 3).setValues([['O que', 'Valor', 'Como usar']]).setFontWeight('bold').setBackground('#0a0a0a').setFontColor('#f2ec9b'); K.setFrozenRows(1); K.getRange(2, 2, CONFIG.length, 1).clearDataValidations();
  CONFIG.forEach(([n, v, a], i) => { const cel = K.getRange(i + 2, 2); K.getRange(i + 2, 1).setValue(n); K.getRange(i + 2, 3).setValue(a); if (typeof v === 'boolean') cel.insertCheckboxes(); if (n === 'Chave Pix') cel.setNumberFormat('@'); if (n.indexOf('Cafeteria:') < 0) cel.setValue(n in antes ? antes[n] : v); });
  K.getRange('B13').setFormula('=IF(B12="",0,IMPORTRANGE(B12,"Resumo!B7"))'); K.getRange('B14').setFormula('=IF(B12="",0,IMPORTRANGE(B12,"Resumo!B8"))');
  ['B2:B4', 'B8', 'B13:B14'].forEach(a => K.getRange(a).setNumberFormat(RS));
  K.setColumnWidth(1, 250); K.setColumnWidth(2, 260); K.setColumnWidth(3, 480);

  producao_(ss); painel_(ss);
  ['Painel', 'Inscrições', 'Camisetas', 'Produção', 'Ofertas', 'Gastos', 'Mural', 'Config'].forEach((n, i) => { ss.setActiveSheet(ss.getSheetByName(n)); ss.moveActiveSheet(i + 1); });
  ss.getSheets().forEach(s => { if (/^(Página|Sheet|Folha)\s?1$/.test(s.getName()) && s.getLastRow() === 0) ss.deleteSheet(s); });
  ss.setActiveSheet(ss.getSheetByName('Painel'));
}
function painel_(ss) {
  const p = ss.getSheetByName('Painel') || ss.insertSheet('Painel'); p.clear(); p.setHiddenGridlines(true);
  const ip = "SUMIFS('Inscrições'!M:M,'Inscrições'!N:N,\"Pago\"", cp = 'SUMIFS(Camisetas!N:N,Camisetas!O:O,"Pago"';
  const vI = "COUNTIFS('Inscrições'!A:A,\"I*\",'Inscrições'!N:N,\"<>Cancelado\"", vC = 'SUMIFS(Camisetas!F:F,Camisetas!O:O,"<>Cancelado"';
  const forma = f => `=${ip},'Inscrições'!O:O,"${f}")+${cp},Camisetas!P:P,"${f}")+SUMIFS(Ofertas!C:C,Ofertas!D:D,"${f}")`;
  const dir = [ // colunas D e E
    ['PESSOAS', ''], ['Inscritos', `=${vI})`], ['Já chegaram', "=COUNTIF('Inscrições'!P:P,TRUE)"], ['Primeira vez', `=${vI},'Inscrições'!K:K,"Sim")`], ['De outras igrejas', `=${vI},'Inscrições'!I:I,"Não")`], ['Só inscrição, sem camiseta', `=${vI},'Inscrições'!Q:Q,"Não")`], ['Menores de 18', `=${vI},'Inscrições'!F:F,"<18")`],
    ['', ''], ['CAMISETAS', ''], ['Pedidas', `=${vC})`], ['Pagas', '=SUMIFS(Camisetas!F:F,Camisetas!O:O,"Pago")'], ['Prontas para entregar', `=${vC},Camisetas!Q:Q,"Pronta")`], ['Entregues', `=${vC},Camisetas!Q:Q,"Entregue")`], ['Para enviar pelo correio', `=${vC},Camisetas!K:K,"Receber em casa",Camisetas!Q:Q,"<>Entregue")`],
    ['', ''], ['ATENÇÃO', ''], ['Frases do mural para aprovar', '=COUNTIFS(Mural!A:A,"?*",Mural!D:D,FALSE)'], ['Reembolsos pendentes', '=COUNTIF(Gastos!F:F,"Falta reembolsar")'],
  ];
  const esq = [ // colunas A e B
    ['DINHEIRO', ''], ['Camisetas avulsas pagas', `=${cp})`], ['Inscrições pagas (com e sem camiseta)', `=${ip})`], ['Ofertas', '=SUM(Ofertas!C2:C)'], ['Cafeteria', '=IFERROR(Config!B13,0)'], ['ARRECADADO', '=SUM(B5:B8)'],
    ['Gastos da conferência', '=SUM(Gastos!D2:D)'], ['Gastos da cafeteria', '=IFERROR(Config!B14,0)'], ['SALDO', '=B9-B10-B11'], ['Falta receber', "=SUMIFS('Inscrições'!M:M,'Inscrições'!N:N,\"Aguardando\")+SUMIFS(Camisetas!N:N,Camisetas!O:O,\"Aguardando\")"],
    ['', ''], ['RECEBIDO POR FORMA (sem cafeteria)', ''], ['Pix', forma('Pix')], ['Dinheiro', forma('Dinheiro')], ['Cartão', forma('Cartão')], ['Pago sem forma marcada', '=B9-B8-SUM(B16:B18)'], ['', ''],
  ];
  p.getRange('A1').setValue('CONFERÊNCIA DE JOVENS · 05 02 27').setFontSize(20).setFontWeight('bold');
  p.getRange('A2').setFormula('=IF(DATE(2027,2,5)>TODAY(),"Faltam "&(DATE(2027,2,5)-TODAY())&" dias","É hoje ou já passou")');
  p.getRange(4, 1, esq.length, 2).setValues(esq); p.getRange(4, 4, dir.length, 2).setValues(dir);
  p.getRange('B5:B20').setNumberFormat('R$ #,##0.00'); p.getRange('E5:E20').setNumberFormat('0');
  ['A4:B4', 'A15:B15', 'D4:E4', 'D12:E12', 'D19:E19'].forEach(a => p.getRange(a).setFontWeight('bold').setBackground('#0a0a0a').setFontColor('#f2f2ee'));
  ['A9:B9', 'A12:B12'].forEach(a => p.getRange(a).setFontWeight('bold').setFontSize(14).setBackground('#f2ec9b'));
  p.getRange('A22').setValue('META').setFontWeight('bold'); p.getRange('B22').setFormula('=IF(Config!B8>0,B9/Config!B8,"sem meta")').setNumberFormat('0%');
  p.getRange('D22').setFormula('=IF(Config!B8>0,REPT("█",MIN(20,ROUND(20*B22)))&REPT("░",20-MIN(20,ROUND(20*B22))),"defina a meta em Config")');
  p.setColumnWidth(1, 300); p.setColumnWidth(2, 160); p.setColumnWidth(3, 40); p.setColumnWidth(4, 260); p.setColumnWidth(5, 110);
}
/** Lista para mandar à serigrafia: conta só o que está pago, com o total pedido ao lado. */
function producao_(ss) {
  const p = ss.getSheetByName('Produção') || ss.insertSheet('Produção'); p.clear();
  const bloco = (l, t, itens, col) => {
    const a = l + 2, z = l + 1 + itens.length;
    p.getRange(l, 1).setValue(t).setFontWeight('bold').setFontSize(14);
    p.getRange(l + 1, 1, 1, 3).setValues([['', 'Pagas', 'Todas as pedidas']]).setFontWeight('bold').setBackground('#0a0a0a').setFontColor('#f2ec9b');
    p.getRange(a, 1, itens.length, 3).setValues(itens.map((n, i) => [n, `=SUMIFS(Camisetas!F:F,Camisetas!${col}:${col},A${a + i},Camisetas!O:O,"Pago")`, `=SUMIFS(Camisetas!F:F,Camisetas!${col}:${col},A${a + i},Camisetas!O:O,"<>Cancelado")`]));
    p.getRange(z + 1, 1, 1, 3).setValues([['TOTAL', `=SUM(B${a}:B${z})`, `=SUM(C${a}:C${z})`]]).setFontWeight('bold').setBackground('#f2ec9b');
    return z + 3;
  };
  let l = bloco(1, 'Por tamanho', TAM, 'E'); l = bloco(l, 'Por tipo de personalização', Object.keys(TEC).map(k => TEC[k]).concat('Em branco'), 'H'); bloco(l, 'Letras em relevo (*:* = com cor)', ['brancas', '*:*'], 'I');
  p.setColumnWidth(1, 260); p.setColumnWidth(3, 150);
}
function lista_(sh, a, op) { sh.getRange(a).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(op, true).setAllowInvalid(false).build()); }
function cores_(sh, a) {
  const r = sh.getRange(a), regra = (t, bg, fg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(t).setBackground(bg).setFontColor(fg).setRanges([r]).build();
  const nomes = ['Aguardando', 'Pago', 'Cancelado', 'Na fila', 'Produzindo', 'Pronta', 'Entregue'], outras = sh.getConditionalFormatRules().filter(x => !x.getRanges().some(q => q.getColumn() === r.getColumn()));
  const pal = [['#f2ec9b', '#0a0a0a'], ['#0a0a0a', '#f2f2ee'], ['#dddddd', '#888888'], ['#f2ec9b', '#0a0a0a'], ['#bfeffa', '#0a0a0a'], ['#2a4fa8', '#ffffff'], ['#0a0a0a', '#f2f2ee']];
  sh.setConditionalFormatRules(outras.concat(nomes.map((n, i) => regra(n, pal[i][0], pal[i][1]))));
}

/* ===================== utilitários ===================== */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function aba_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }
function linhas_(n) { const s = aba_(n), u = s.getLastRow(); return u < 2 ? [] : s.getRange(2, 1, u - 1, ABAS[n].length).getValues().filter(r => r[0] !== ''); }
function grava_(n, linha) {
  const s = aba_(n), ids = s.getRange('A:A').getValues(); let u = ids.length; while (u > 0 && ids[u - 1][0] === '') u--;
  if (u + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 200);
  s.getRange(u + 1, 1, 1, linha.length).setValues([linha.map(seguro_)]);
  const cx = linha.indexOf(false); if (cx >= 0) s.getRange(u + 1, cx + 1).insertCheckboxes();
  return u + 1;
}
/** Impede que um texto enviado pelo site vire fórmula na planilha. */
function seguro_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function conf_() { const s = aba_('Config'), o = {}; s.getRange(2, 1, CONFIG.length, 2).getValues().forEach(r => { if (r[0]) o[r[0]] = r[1]; }); return o; }
function lotado_(c) { const l = num_(c['Limite de inscrições']); return l > 0 && linhas_('Inscrições').filter(r => r[13] !== 'Cancelado').length >= l; }
/** Freio contra robôs: no máximo 40 envios por minuto somando todo mundo. */
function freio_() { const c = CacheService.getScriptCache(), k = 'm' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0); if (n >= 40) throw new Error('Muita gente enviando agora. Tente em um minuto.'); c.put(k, String(n + 1), 120); }
function codigo_(l, n) { const usados = linhas_(n).map(r => r[0]), abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c; do { c = l; for (let i = 0; i < 4; i++) c += abc[Math.floor(Math.random() * abc.length)]; } while (usados.indexOf(c) >= 0); return c; }
function txt_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function num_(v) { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
function so_(v) { return String(v).replace(/\D/g, ''); }
function nome_(v) { const n = txt_(v, 80); if (n.indexOf(' ') < 0) throw new Error('Informe nome e sobrenome.'); return n; }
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
