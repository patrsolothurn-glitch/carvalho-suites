// ════════════════════════════════════════════════════════════════════════════
// APP CARVALHO TABELAS — folhas A4 livres (blocos de tabela, texto e, mais tarde, imagem) para imprimir.
// Só admin (linha de registo em src/10-shell.js; o cartão do menu acrescenta-se no fim deste ficheiro).
// Tabelas: tabelas_docs e tabelas_modelos (sql/43_tabelas_base.sql). Ano / mês / semana ISO são SEMPRE calculados
// a partir de data_doc, nunca guardados.
// Regras: nunca .catch()/.finally() direto numa query do Supabase (tbExec usa .then(a, b) sobre o builder);
// erros visíveis (console.error '[tabelas]' + aviso no ecrã); se a gravação falhar o ecrã não finge que gravou
// (o estado local só muda depois de a base confirmar); sem escrita offline em fila; rascunho local enquanto se edita;
// NADA de base64 na base de dados; componentes e helpers ao nível do módulo; autocomplete="off" em todos os inputs.
// ════════════════════════════════════════════════════════════════════════════

var TB_ACENTO = '#06B6D4';
var TB_ACENTO_TXT = '#04222A';
var TB_DOCS = 'tabelas_docs';
var TB_MODS = 'tabelas_modelos';
// A4 a 96 dpi = 793,7 × 1122,5 px. A folha tem de ter MENOS que a página, senão sobra meio pixel e sai uma 2.ª página em branco.
var TB_PAGE = { vertical: { w: 793, h: 1122 }, horizontal: { w: 1122, h: 793 } };
var TB_PAD = 38;                       // ~10 mm de margem na folha
var TB_RASC = 'tabelas_rascunho_';
var TB_MAX_JSON = 900000;              // a base recusa > 1 000 000 caracteres em blocos
var TB_MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
var TB_DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
var tbH = React.createElement;

// ── erros ──────────────────────────────────────────────────────────────────
function tbLog(op, err) { console.error('[tabelas] ' + op + ':', err); }
function tbMsgErro(err) {
  var m = (err && (err.message || err.msg)) || String(err);
  var c = err && err.code;
  return (c ? '[' + c + '] ' : '') + m;
}
function tbSemRede(err) {
  var m = String((err && (err.message || err.msg)) || err || '');
  return (typeof navigator !== 'undefined' && navigator.onLine === false) || /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(m);
}
function tbTextoErro(op, err, escrita) {
  if (/bucket not found/i.test(String((err && (err.message || err.msg)) || ''))) {
    return 'O armazenamento de imagens ainda não está preparado na base de dados (falta correr o sql/44_tabelas_imagens.sql no Supabase). As folhas e tabelas funcionam sem ele.';
  }
  if (tbSemRede(err)) {
    return escrita
      ? 'Sem ligação: NÃO foi guardado (' + op + '). O rascunho ficou neste aparelho; tenta outra vez quando a rede voltar.'
      : 'Sem ligação: não consegui ' + op + '. Tenta outra vez quando a rede voltar.';
  }
  return 'Falhou ao ' + op + ': ' + tbMsgErro(err);
}

function tbNovoId() {
  try { if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID(); } catch (e) { /* sem randomUUID: usa o gerador abaixo */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
}

// ── datas (tudo em UTC sobre strings AAAA-MM-DD: sem problemas de fuso nem de hora de verão) ──
function tbPad(n) { return (n < 10 ? '0' : '') + n; }
function tbParseData(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  return d;
}
function tbIsoDe(d) { return d.getUTCFullYear() + '-' + tbPad(d.getUTCMonth() + 1) + '-' + tbPad(d.getUTCDate()); }
function tbDataValida(s) { return !!tbParseData(s); }
function tbHoje() { var n = new Date(); return n.getFullYear() + '-' + tbPad(n.getMonth() + 1) + '-' + tbPad(n.getDate()); }
function tbSomaDias(s, n) { var d = tbParseData(s); if (!d) return s; d.setUTCDate(d.getUTCDate() + n); return tbIsoDe(d); }
function tbDiasEntre(a, b) { var x = tbParseData(a), y = tbParseData(b); return x && y ? Math.round((y.getTime() - x.getTime()) / 86400000) : 0; }
function tbFmt(s) { return tbDataValida(s) ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4) : '—'; }
function tbFmtCurto(s) { return tbDataValida(s) ? s.slice(8, 10) + '.' + s.slice(5, 7) + '.' : '—'; }
function tbDiaSemana(s) { var d = tbParseData(s); return d ? TB_DIAS[d.getUTCDay()] : ''; }
function tbFmtHora(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? '' : tbPad(d.getDate()) + '.' + tbPad(d.getMonth() + 1) + '. ' + tbPad(d.getHours()) + ':' + tbPad(d.getMinutes()); }
// Semana ISO (segunda a domingo). O ANO ISO é o do dia de quinta-feira dessa semana (29/12/2025 → KW 1 de 2026).
function tbSemanaIso(s) {
  var d = tbParseData(s);
  if (!d) return null;
  var dow = (d.getUTCDay() + 6) % 7;                       // 0 = segunda
  var qui = new Date(d.getTime()); qui.setUTCDate(qui.getUTCDate() - dow + 3);
  var ano = qui.getUTCFullYear();
  var j4 = new Date(Date.UTC(ano, 0, 4));
  var sem = 1 + Math.round(((qui.getTime() - j4.getTime()) / 86400000 - 3 + ((j4.getUTCDay() + 6) % 7)) / 7);
  var seg = new Date(d.getTime()); seg.setUTCDate(seg.getUTCDate() - dow);
  var dom = new Date(seg.getTime()); dom.setUTCDate(dom.getUTCDate() + 6);
  return { ano: ano, semana: sem, segunda: tbIsoDe(seg), domingo: tbIsoDe(dom), chave: ano + '-' + tbPad(sem) };
}
function tbRotuloSemana(w) { return w ? 'KW ' + w.semana + '/' + w.ano + ' · ' + tbFmtCurto(w.segunda) + '–' + tbFmtCurto(w.domingo) : ''; }
function tbSemAcentos(s) { var t = String(s == null ? '' : s); try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { /* sem normalize */ } return t.toLowerCase(); }

// ── blocos ─────────────────────────────────────────────────────────────────
function tbLarg(w) { var n = parseInt(w, 10); return isNaN(n) ? 2 : Math.max(1, Math.min(8, n)); }
function tbNovaColuna(nome) { return { id: tbNovoId(), n: nome || '', w: 2 }; }
function tbNovaLinha(ncols) { var c = []; for (var i = 0; i < ncols; i++) c.push(''); return { id: tbNovoId(), c: c }; }
function tbNovoBlocoTabela() {
  var cols = [tbNovaColuna('Coluna 1'), tbNovaColuna('Coluna 2'), tbNovaColuna('Coluna 3')];
  return { id: tbNovoId(), tipo: 'tabela', origem: 'manual', titulo: '', cols: cols, rows: [tbNovaLinha(3), tbNovaLinha(3), tbNovaLinha(3)] };
}
function tbNovoBlocoTexto() { return { id: tbNovoId(), tipo: 'texto', origem: 'manual', texto: '', tam: 'm', neg: false }; }
// Normaliza o que vem da base (ou de um rascunho): nunca rebenta com dados incompletos; tipos desconhecidos mantêm-se.
function tbNormBlocos(arr) {
  var out = [];
  (Array.isArray(arr) ? arr : []).forEach(function (b) {
    if (!b || typeof b !== 'object') return;
    if (b.tipo === 'tabela') {
      var cols = (Array.isArray(b.cols) ? b.cols : []).map(function (c) {
        return { id: c && c.id ? String(c.id) : tbNovoId(), n: c && c.n != null ? String(c.n) : '', w: tbLarg(c && c.w) };
      });
      if (!cols.length) cols = [tbNovaColuna('')];
      var rows = (Array.isArray(b.rows) ? b.rows : []).map(function (r) {
        var src = r && Array.isArray(r.c) ? r.c : [], c = [];
        for (var i = 0; i < cols.length; i++) c.push(src[i] != null ? String(src[i]) : '');
        return { id: r && r.id ? String(r.id) : tbNovoId(), c: c };
      });
      out.push({ id: b.id ? String(b.id) : tbNovoId(), tipo: 'tabela', origem: b.origem || 'manual', titulo: b.titulo ? String(b.titulo) : '', cols: cols, rows: rows });
    } else if (b.tipo === 'texto') {
      out.push({ id: b.id ? String(b.id) : tbNovoId(), tipo: 'texto', origem: b.origem || 'manual', texto: b.texto != null ? String(b.texto) : '', tam: (b.tam === 'p' || b.tam === 'g') ? b.tam : 'm', neg: !!b.neg });
    } else if (b.tipo === 'imagem') {
      out.push({ id: b.id ? String(b.id) : tbNovoId(), tipo: 'imagem', origem: b.origem || 'manual', path: b.path ? String(b.path) : '', w: tbInt(b.w), h: tbInt(b.h), larg: tbLargImg(b.larg), centrar: b.centrar !== false });
    } else {
      out.push(Object.assign({}, b, { id: b.id ? String(b.id) : tbNovoId(), origem: b.origem || 'manual' }));
    }
  });
  return out;
}
function tbMover(arr, i, d) {
  var j = i + d;
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr;
  var c = arr.slice(); var t = c[i]; c[i] = c[j]; c[j] = t; return c;
}
function tbSubst(arr, i, novo) { var c = arr.slice(); c[i] = novo; return c; }
function tbRemover(arr, i) { var c = arr.slice(); c.splice(i, 1); return c; }
function tbTabAddLinha(b) { return Object.assign({}, b, { rows: b.rows.concat([tbNovaLinha(b.cols.length)]) }); }
function tbTabRemLinha(b, i) { return Object.assign({}, b, { rows: tbRemover(b.rows, i) }); }
function tbTabMoverLinha(b, i, d) { return Object.assign({}, b, { rows: tbMover(b.rows, i, d) }); }
function tbTabAddColuna(b) {
  return Object.assign({}, b, {
    cols: b.cols.concat([tbNovaColuna('Coluna ' + (b.cols.length + 1))]),
    rows: b.rows.map(function (r) { return Object.assign({}, r, { c: r.c.concat(['']) }); })
  });
}
function tbTabRemColuna(b, i) {
  if (b.cols.length <= 1) return b;
  return Object.assign({}, b, { cols: tbRemover(b.cols, i), rows: b.rows.map(function (r) { return Object.assign({}, r, { c: tbRemover(r.c, i) }); }) });
}
function tbTabMoverColuna(b, i, d) {
  if (i + d < 0 || i + d >= b.cols.length) return b;
  return Object.assign({}, b, { cols: tbMover(b.cols, i, d), rows: b.rows.map(function (r) { return Object.assign({}, r, { c: tbMover(r.c, i, d) }); }) });
}
function tbTabCab(b, ci, v) { return Object.assign({}, b, { cols: tbSubst(b.cols, ci, Object.assign({}, b.cols[ci], { n: v })) }); }
function tbTabLarg(b, ci, delta) { return Object.assign({}, b, { cols: tbSubst(b.cols, ci, Object.assign({}, b.cols[ci], { w: tbLarg(b.cols[ci].w + delta) })) }); }
function tbTabCel(b, ri, ci, v) {
  var r = b.rows[ri];
  return Object.assign({}, b, { rows: tbSubst(b.rows, ri, Object.assign({}, r, { c: tbSubst(r.c, ci, v) })) });
}
// Cópia com ids novos (duplicar folha, usar modelo). `limpar` esvazia as células das tabelas (modelo sem conteúdo).
function tbClonaBlocos(blocos, limpar) {
  return tbNormBlocos(JSON.parse(JSON.stringify(blocos || []))).map(function (b) {
    var n = Object.assign({}, b, { id: tbNovoId() });
    if (b.tipo === 'tabela') {
      n.cols = b.cols.map(function (c) { return Object.assign({}, c, { id: tbNovoId() }); });
      n.rows = b.rows.map(function (r) { return { id: tbNovoId(), c: r.c.map(function (x) { return limpar ? '' : x; }) }; });
    }
    return n;
  });
}

// ── folhas e modelos ───────────────────────────────────────────────────────
// Estado: 'por_imprimir' | 'impresso' | 'alterada' (impressa e o CONTEÚDO mudou depois: titulo, data, orientação ou blocos).
function tbEstado(doc) {
  if (!doc || doc.estado_impressao !== 'impresso') return 'por_imprimir';
  if (doc.impresso_em && doc.conteudo_editado && new Date(doc.conteudo_editado).getTime() > new Date(doc.impresso_em).getTime()) return 'alterada';
  return 'impresso';
}
function tbPorImprimir(doc) { return tbEstado(doc) !== 'impresso'; }
function tbDadosDoc(row) {
  return {
    titulo: row.titulo || '', data_doc: row.data_doc || tbHoje(), orientacao: row.orientacao === 'horizontal' ? 'horizontal' : 'vertical',
    etiqueta: row.etiqueta || '', imprimir_ate: row.imprimir_ate || '', blocos: tbNormBlocos(row.blocos)
  };
}
function tbDadosModelo(row) { return { nome: row.nome || '', orientacao: row.orientacao === 'horizontal' ? 'horizontal' : 'vertical', blocos: tbNormBlocos(row.blocos) }; }
function tbNormDados(modo, d) { return modo === 'd' ? tbDadosDoc(d || {}) : tbDadosModelo(d || {}); }
function tbDadosFolha(row) { return { titulo: row.titulo || '', data_doc: row.data_doc, orientacao: row.orientacao, etiqueta: row.etiqueta || '', blocos: tbNormBlocos(row.blocos) }; }
function tbCamposDoc(d) {
  return { titulo: String(d.titulo || '').trim(), data_doc: d.data_doc, orientacao: d.orientacao, etiqueta: String(d.etiqueta || '').trim(), imprimir_ate: d.imprimir_ate || null, blocos: d.blocos };
}
function tbCamposModelo(d) { return { nome: String(d.nome || '').trim(), orientacao: d.orientacao, blocos: d.blocos }; }
function tbValidaBlocos(blocos) {
  var s = JSON.stringify(blocos || []);
  if (s.length > TB_MAX_JSON) return 'A folha é demasiado grande. Tira conteúdo ou divide-a em duas folhas.';
  if (s.indexOf(';base64,') !== -1) return 'Não é permitido guardar imagens embutidas (base64) na folha.';
  return null;
}
function tbValidaDoc(d) {
  if (String(d.titulo || '').length > 200) return 'O título tem mais de 200 caracteres.';
  if (!tbDataValida(d.data_doc)) return 'Escolhe uma data válida para a folha.';
  if (String(d.etiqueta || '').trim().length > 60) return 'A etiqueta tem mais de 60 caracteres.';
  if (d.imprimir_ate && !tbDataValida(d.imprimir_ate)) return '"Imprimir até" não é uma data válida.';
  return tbValidaBlocos(d.blocos);
}
function tbValidaModelo(d) {
  var n = String(d.nome || '').trim();
  if (!n) return 'Escreve o nome do modelo.';
  if (n.length > 200) return 'O nome tem mais de 200 caracteres.';
  return tbValidaBlocos(d.blocos);
}
function tbOrdemRecente(a, b) { return a.data_doc < b.data_doc ? 1 : a.data_doc > b.data_doc ? -1 : (a.criado < b.criado ? 1 : a.criado > b.criado ? -1 : 0); }
function tbEtiquetas(docs) {
  var m = {};
  docs.forEach(function (d) { if (d.etiqueta) m[d.etiqueta] = true; });
  return Object.keys(m).sort(function (a, b) { return tbSemAcentos(a) < tbSemAcentos(b) ? -1 : 1; });
}
function tbFiltra(docs, texto, etiqueta, soPorImprimir) {
  var q = tbSemAcentos(String(texto || '').trim());
  return docs.filter(function (d) {
    if (q && tbSemAcentos(d.titulo).indexOf(q) === -1) return false;
    if (etiqueta && d.etiqueta !== etiqueta) return false;
    if (soPorImprimir && !tbPorImprimir(d)) return false;
    return true;
  });
}
// Ano → Mês → Semana → folhas, tudo calculado a partir de data_doc. Ano e mês são os de data_doc; a semana mostra o
// ano ISO (29/12/2025 fica em 2025 › Dezembro › KW 1/2026).
function tbAgrupar(docs) {
  var anos = {};
  docs.slice().sort(tbOrdemRecente).forEach(function (d) {
    var w = tbSemanaIso(d.data_doc); if (!w) return;
    var a = d.data_doc.slice(0, 4), m = d.data_doc.slice(5, 7);
    var A = anos[a] || (anos[a] = { ano: a, meses: {} });
    var M = A.meses[m] || (A.meses[m] = { mes: m, semanas: {} });
    var S = M.semanas[w.chave] || (M.semanas[w.chave] = { chave: w.chave, info: w, docs: [] });
    S.docs.push(d);
  });
  return Object.keys(anos).sort().reverse().map(function (a) {
    var A = anos[a];
    return { ano: a, meses: Object.keys(A.meses).sort().reverse().map(function (m) {
      var M = A.meses[m];
      return { mes: m, semanas: Object.keys(M.semanas).map(function (k) { return M.semanas[k]; }).sort(function (x, y) { return x.info.segunda < y.info.segunda ? 1 : -1; }) };
    }) };
  });
}

// ── rascunhos locais (só neste aparelho; nunca substituem a gravação na base) ──
function tbRascLer(chave) { try { var s = localStorage.getItem(chave); return s ? JSON.parse(s) : null; } catch (e) { tbLog('ler rascunho', e); return null; } }
function tbRascGravar(chave, obj) { try { localStorage.setItem(chave, JSON.stringify(obj)); return true; } catch (e) { tbLog('gravar rascunho', e); return false; } }
function tbRascApagar(chave) { try { localStorage.removeItem(chave); } catch (e) { tbLog('apagar rascunho', e); } }
function tbRascListar() {
  var out = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf(TB_RASC) === 0) { var o = tbRascLer(k); if (o && o.dados && o.id) out.push({ chave: k, obj: o }); }
    }
  } catch (e) { tbLog('listar rascunhos', e); }
  return out;
}

// ── acesso à base (o builder do Supabase só tem .then: tbExec devolve sempre {data} ou {erro}) ──
function tbExec(op, builder) {
  return builder.then(function (res) {
    if (res && res.error) { tbLog(op, res.error); return { erro: res.error, op: op }; }
    return { data: res ? res.data : null };
  }).then(null, function (e) { tbLog(op + ' (exceção)', e); return { erro: e, op: op }; });
}
function tbCarregar(db, owner) {
  return Promise.all([
    tbExec('carregar folhas', db.from(TB_DOCS).select('*').eq('member_id', owner).order('data_doc', { ascending: false }).limit(1000)),
    tbExec('carregar modelos', db.from(TB_MODS).select('*').eq('member_id', owner).order('nome', { ascending: true }).limit(500))
  ]);
}
function tbInserir(db, tabela, row) {
  return tbExec('criar', db.from(tabela).insert(row).select('*')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true, row: r.data[0] };
    return { erro: { message: 'A base não devolveu a linha criada (0 linhas).' } };
  });
}
// Compare-and-swap: só grava se `editado` ainda for o que este aparelho viu. 0 linhas → verifica se foi apagada ou alterada.
function tbGuardar(db, tabela, id, base, campos) {
  return tbExec('guardar', db.from(tabela).update(campos).eq('id', id).eq('editado', base).select('*')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true, row: r.data[0] };
    return tbExec('verificar conflito', db.from(tabela).select('*').eq('id', id)).then(function (v) {
      if (v.erro) return v;
      return { conflito: true, servidor: (v.data && v.data[0]) || null };
    });
  });
}
function tbApagar(db, tabela, id) {
  return tbExec('apagar', db.from(tabela).delete().eq('id', id).select('id')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true };
    return { erro: { message: 'A base não apagou nenhuma linha (talvez já tenha sido apagada noutro aparelho).' } };
  });
}
function tbMarcarImpresso(db, ids) {
  return tbExec('marcar como impresso', db.from(TB_DOCS).update({ estado_impressao: 'impresso', impresso_em: new Date().toISOString() }).in('id', ids).select('*'));
}

// ── imagens (Passo 2): comprimem-se ao entrar (JPEG, lado maior limitado) e vão para o bucket PRIVADO tabelas-imagens;
// na tabela só fica o CAMINHO. Leitura por URL assinado. Nunca base64 na base de dados (nem a base o aceita).
// Caminho: <id do utilizador>/<id da folha>/<id da imagem>.jpg (a 1.ª pasta é o dono, como em voz e saude-docs). ──
var TB_BUCKET = 'tabelas-imagens';
var TB_IMG_LADO = 1600;                       // lado maior máximo, em pixéis (A4 a ~200 dpi)
var TB_IMG_MAX_BYTES = 2900000;               // o bucket recusa ficheiros > 3 MB
var TB_IMG_ENTRADA_MAX = 30 * 1024 * 1024;
var TB_URL_SEGUNDOS = 3600;
function tbInt(n) { var v = parseInt(n, 10); return isNaN(v) ? 0 : v; }
function tbLargImg(l) { var v = parseInt(l, 10); return isNaN(v) ? 100 : Math.max(10, Math.min(100, v)); }
function tbCaminhosImagens(blocos) { var o = []; (blocos || []).forEach(function (b) { if (b && b.tipo === 'imagem' && b.path) o.push(b.path); }); return o; }
function tbSemImagens(blocos) { return (blocos || []).filter(function (b) { return !(b && b.tipo === 'imagem'); }); }
function tbDiff(a, b) { var m = {}; b.forEach(function (x) { m[x] = true; }); return a.filter(function (x) { return !m[x]; }); }
function tbIdsOk(uid, docId) { var ok = /^[0-9a-fA-F-]{8,40}$/; return ok.test(String(uid || '')) && ok.test(String(docId || '')); }
function tbCaminhoImg(uid, docId) { return uid + '/' + docId + '/' + tbNovoId() + '.jpg'; }
function tbNovoBlocoImagem(path, w, h) { return { id: tbNovoId(), tipo: 'imagem', origem: 'manual', path: path, w: w, h: h, larg: 100, centrar: true }; }
function tbArmazem(db) { return db.storage.from(TB_BUCKET); }
function tbEnviarImg(db, caminho, blob) { return tbExec('enviar a imagem', tbArmazem(db).upload(caminho, blob, { contentType: 'image/jpeg', upsert: false })); }
function tbRemoverImgs(db, caminhos) { return caminhos.length ? tbExec('remover imagens', tbArmazem(db).remove(caminhos)) : Promise.resolve({ data: [] }); }
function tbCopiarImg(db, de, para) { return tbExec('copiar a imagem', tbArmazem(db).copy(de, para)); }
function tbBaixarImg(db, caminho) { return tbExec('abrir a imagem', tbArmazem(db).download(caminho)); }
function tbAssinar(db, caminhos) {
  return tbExec('abrir as imagens', tbArmazem(db).createSignedUrls(caminhos, TB_URL_SEGUNDOS)).then(function (r) {
    if (r.erro) return r;
    var mapa = {};
    (r.data || []).forEach(function (x) { if (x && x.path && x.signedUrl && !x.error) mapa[x.path] = x.signedUrl; });
    return { data: mapa };
  });
}
// Copia as imagens de uma folha para a pasta de outra folha (duplicar / repetir): nenhuma imagem é partilhada entre folhas,
// por isso apagar uma folha nunca estraga outra. Se uma cópia falhar, apaga as já copiadas.
function tbCopiarImagensDoc(db, uid, docId, blocos) {
  var lista = tbClonaBlocos(blocos, false), copiados = [], seq = Promise.resolve({ ok: true });
  if (!tbCaminhosImagens(lista).length) return Promise.resolve({ blocos: lista, copiados: copiados });
  if (!tbIdsOk(uid, docId)) return Promise.resolve({ erro: { message: 'Não consegui identificar a sessão para copiar as imagens.' } });
  lista.forEach(function (b, i) {
    if (b.tipo !== 'imagem' || !b.path) return;
    seq = seq.then(function (r) {
      if (r.erro) return r;
      var para = tbCaminhoImg(uid, docId);
      return tbCopiarImg(db, b.path, para).then(function (c) {
        if (c.erro) return c;
        copiados.push(para); lista[i] = Object.assign({}, b, { path: para }); return { ok: true };
      });
    });
  });
  return seq.then(function (r) {
    if (r.erro) return tbRemoverImgs(db, copiados).then(function () { return r; });
    return { blocos: lista, copiados: copiados };
  });
}

// ── tratamento de imagem em canvas ──
function tbCarregarImg(blob) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(blob), im = new Image();
    im.onload = function () { resolve({ src: im, w: im.naturalWidth, h: im.naturalHeight, url: url }); };
    im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Não consegui ler a imagem (formato não suportado?).')); };
    im.src = url;
  });
}
function tbCarregarBitmap(blob) {
  if (typeof createImageBitmap !== 'function') return tbCarregarImg(blob);
  return createImageBitmap(blob, { imageOrientation: 'from-image' }).then(function (bm) { return { src: bm, w: bm.width, h: bm.height }; }, function (e) { tbLog('createImageBitmap (uso o método alternativo)', e); return tbCarregarImg(blob); });
}
function tbLibertarImg(im) { try { if (im.url) URL.revokeObjectURL(im.url); if (im.src && typeof im.src.close === 'function') im.src.close(); } catch (e) { tbLog('libertar imagem', e); } }
// brilho e contraste de -100 a 100; pb = preto e branco. Opera sobre o array RGBA de um ImageData.
function tbAplicaFiltros(d, f) {
  var b = (f.brilho || 0) * 2.55, c = (f.contraste || 0) * 2.55, fator = (259 * (c + 255)) / (255 * (259 - c));
  for (var i = 0; i < d.length; i += 4) {
    var r = d[i], g = d[i + 1], bl = d[i + 2];
    if (f.pb) { r = g = bl = 0.299 * r + 0.587 * g + 0.114 * bl; }
    d[i] = fator * (r + b - 128) + 128; d[i + 1] = fator * (g + b - 128) + 128; d[i + 2] = fator * (bl + b - 128) + 128;
  }
}
// Roda, corta (percentagens de cada lado, na imagem já rodada), reduz ao lado maior pedido e aplica os filtros.
function tbRenderEdicao(src, sw, sh, o, maxLado) {
  var rot = ((o.rot % 360) + 360) % 360, lado = (rot === 90 || rot === 270);
  var rw = lado ? sh : sw, rh = lado ? sw : sh;
  var r = document.createElement('canvas'); r.width = rw; r.height = rh;
  var rx = r.getContext('2d'); rx.fillStyle = '#fff'; rx.fillRect(0, 0, rw, rh);
  rx.translate(rw / 2, rh / 2); rx.rotate(rot * Math.PI / 180); rx.drawImage(src, -sw / 2, -sh / 2);
  var cx = Math.round(rw * o.corte.e / 100), cy = Math.round(rh * o.corte.t / 100);
  var cw = Math.max(1, Math.round(rw * (1 - (o.corte.e + o.corte.d) / 100))), ch = Math.max(1, Math.round(rh * (1 - (o.corte.t + o.corte.b) / 100)));
  var s = Math.min(1, maxLado / Math.max(cw, ch)), ow = Math.max(1, Math.round(cw * s)), oh = Math.max(1, Math.round(ch * s));
  var out = document.createElement('canvas'); out.width = ow; out.height = oh;
  var ox = out.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, ow, oh); ox.drawImage(r, cx, cy, cw, ch, 0, 0, ow, oh);
  if (o.brilho || o.contraste || o.pb) { var id = ox.getImageData(0, 0, ow, oh); tbAplicaFiltros(id.data, o); ox.putImageData(id, 0, 0); }
  return out;
}
// JPEG que caiba no limite do bucket: baixa a qualidade e, se for preciso, a resolução.
function tbCanvasParaJpeg(canvas) {
  var etapa = function (c, qi) {
    return new Promise(function (resolve, reject) {
      c.toBlob(function (b) { if (!b) reject(new Error('Não consegui comprimir a imagem.')); else resolve(b); }, 'image/jpeg', [0.82, 0.7, 0.55][qi]);
    }).then(function (b) {
      if (b.size <= TB_IMG_MAX_BYTES) return { blob: b, w: c.width, h: c.height };
      if (qi < 2) return etapa(c, qi + 1);
      if (c.width < 200) throw new Error('A imagem continua demasiado grande.');
      var c2 = document.createElement('canvas'); c2.width = Math.round(c.width * 0.75); c2.height = Math.round(c.height * 0.75);
      var x = c2.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c2.width, c2.height); x.drawImage(c, 0, 0, c2.width, c2.height);
      return etapa(c2, 0);
    });
  };
  return etapa(canvas, 0);
}
// Comprime ao entrar: JPEG, lado maior limitado, orientação EXIF respeitada. Devolve {blob, w, h}.
function tbComprimir(blob) {
  if (!blob || !/^image\//.test(blob.type || '')) return Promise.reject(new Error('O ficheiro não é uma imagem.'));
  if (blob.size > TB_IMG_ENTRADA_MAX) return Promise.reject(new Error('A imagem é demasiado grande (máximo 30 MB).'));
  return tbCarregarBitmap(blob).then(function (im) {
    var s = Math.min(1, TB_IMG_LADO / Math.max(im.w, im.h)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(im.w * s)); c.height = Math.max(1, Math.round(im.h * s));
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im.src, 0, 0, c.width, c.height);
    tbLibertarImg(im);
    return tbCanvasParaJpeg(c);
  });
}
// ── colar do Excel / Word (Passo 3): lê text/html (<table>) e, se não houver, text/plain separado por tabs ──
var TB_COLAR_MAX_LINHAS = 500;
var TB_COLAR_MAX_COLUNAS = 40;
var TB_COLAR_MAX_CELULA = 2000;
function tbLimpaCelula(t) {
  return String(t == null ? '' : t).replace(/\u00a0/g, ' ').replace(/[ \t\f\v]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').replace(/^[\s]+|[\s]+$/g, '').slice(0, TB_COLAR_MAX_CELULA);
}
// Texto de uma célula HTML: <br> e parágrafos viram quebras de linha (Excel e Word).
function tbTextoCelulaHtml(td) {
  var c = td.cloneNode(true), i, l;
  l = c.querySelectorAll('br'); for (i = 0; i < l.length; i++) l[i].replaceWith('\n');
  l = c.querySelectorAll('p,div,li'); for (i = 0; i < l.length; i++) l[i].append('\n');
  return tbLimpaCelula(c.textContent);
}
// Matriz de strings a partir do HTML copiado (colspan e rowspan respeitados), ou null se não houver tabela.
function tbMatrizDeHtml(html) {
  if (!html || !/<table[\s>]/i.test(html) || typeof DOMParser === 'undefined') return null;
  var doc = new DOMParser().parseFromString(html, 'text/html'), tab = doc.querySelector('table');
  return tab ? tbMatrizDeTabelaEl(tab) : null;
}
function tbMatrizDeTabelaEl(tab) {
  var grelha = [], ocupado = {};
  Array.prototype.forEach.call(tab.rows, function (tr, r) {
    var c = 0; grelha[r] = grelha[r] || [];
    Array.prototype.forEach.call(tr.cells, function (td) {
      while (ocupado[r + ',' + c]) c++;
      var cs = Math.max(1, parseInt(td.getAttribute('colspan'), 10) || 1), rs = Math.max(1, parseInt(td.getAttribute('rowspan'), 10) || 1);
      if (cs > TB_COLAR_MAX_COLUNAS) cs = TB_COLAR_MAX_COLUNAS;
      if (rs > TB_COLAR_MAX_LINHAS) rs = TB_COLAR_MAX_LINHAS;
      for (var dr = 0; dr < rs; dr++) for (var dc = 0; dc < cs; dc++) {
        grelha[r + dr] = grelha[r + dr] || [];
        grelha[r + dr][c + dc] = (dr === 0 && dc === 0) ? tbTextoCelulaHtml(td) : '';
        if (dr || dc) ocupado[(r + dr) + ',' + (c + dc)] = true;
      }
      c += cs;
    });
  });
  var out = grelha.filter(function (x) { return !!x; }), n = 0;
  out.forEach(function (x) { n = Math.max(n, x.length); });
  return out.map(function (x) { var y = []; for (var i = 0; i < n; i++) y.push(x[i] == null ? '' : x[i]); return y; });
}
// TSV do Excel: colunas por tab, linhas por \n, células com aspas quando têm tab/quebra/aspas ("" = aspa).
function tbMatrizDeTexto(t) {
  var rows = [], row = [], f = '', q = false, i, n = t.length;
  for (i = 0; i < n; i++) {
    var c = t.charAt(i);
    if (q) { if (c === '"') { if (t.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === '\t') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t.charAt(i + 1) === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  var m = 0; rows.forEach(function (x) { m = Math.max(m, x.length); });
  return rows.map(function (x) { var y = []; for (var k = 0; k < m; k++) y.push(k < x.length ? tbLimpaCelula(x[k]) : ''); return y; });
}
// Devolve null (não é uma tabela: deixa o colar normal), {erro} (demasiado grande) ou {matriz}.
function tbLerClipboardTabela(dt) {
  if (!dt) return null;
  var html = '', texto = '', m = null;
  try { html = dt.getData('text/html') || ''; } catch (e) { tbLog('ler text/html', e); }
  try { texto = dt.getData('text/plain') || ''; } catch (e) { tbLog('ler text/plain', e); }
  try { m = tbMatrizDeHtml(html); } catch (e) { tbLog('ler a tabela do HTML', e); m = null; }
  if (!m || !m.length) m = texto.indexOf('\t') !== -1 ? tbMatrizDeTexto(texto) : null;
  if (!m || !m.length) return null;
  var nc = m[0].length;
  if (m.length === 1 && nc <= 1) return null;                    // uma só célula: colar normal no campo
  if (m.length > TB_COLAR_MAX_LINHAS || nc > TB_COLAR_MAX_COLUNAS) return { erro: 'A tabela copiada é demasiado grande (' + m.length + ' linhas × ' + nc + ' colunas; máximo ' + TB_COLAR_MAX_LINHAS + ' × ' + TB_COLAR_MAX_COLUNAS + '). Copia um pedaço mais pequeno.' };
  return { matriz: m };
}
function tbClipboardTemTexto(dt) {
  if (!dt || !dt.types) return false;
  for (var i = 0; i < dt.types.length; i++) { if (dt.types[i] === 'text/plain' || dt.types[i] === 'text/html') return true; }
  return false;
}
// modo 'substituir': o nº de colunas passa a ser o da cópia (larguras mantidas onde já havia coluna); cab = 1.ª linha são os cabeçalhos.
// modo 'acrescentar': junta as linhas no fim e cria as colunas que faltarem.
function tbAplicaColagem(b, m, modo, cab) {
  var nc = 0; m.forEach(function (r) { nc = Math.max(nc, r.length); });
  var pad = function (r, n) { var o = []; for (var i = 0; i < n; i++) o.push(i < r.length ? r[i] : ''); return o; };
  if (modo === 'substituir') {
    var cols = [];
    for (var i = 0; i < nc; i++) {
      var velha = b.cols[i];
      cols.push({ id: velha ? velha.id : tbNovoId(), n: cab ? (m[0][i] || '') : (velha ? velha.n : 'Coluna ' + (i + 1)), w: velha ? velha.w : 2 });
    }
    var dados = cab ? m.slice(1) : m;
    return Object.assign({}, b, { cols: cols, rows: dados.map(function (r) { return { id: tbNovoId(), c: pad(r, nc) }; }) });
  }
  var cols2 = b.cols.slice();
  while (cols2.length < nc) cols2.push(tbNovaColuna('Coluna ' + (cols2.length + 1)));
  return Object.assign({}, b, {
    cols: cols2,
    rows: b.rows.map(function (r) { return { id: r.id, c: pad(r.c, cols2.length) }; }).concat(m.map(function (r) { return { id: tbNovoId(), c: pad(r, cols2.length) }; }))
  });
}

function tbImagensDoClipboard(dt) {
  var out = [];
  if (!dt || !dt.items) return out;
  for (var i = 0; i < dt.items.length; i++) { var it = dt.items[i]; if (it.kind === 'file' && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) out.push(f); } }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// FASE 2 — ENTRADA DE FICHEIROS: o utilizador larga, escolhe ou cola um ficheiro e a app lê-o e faz a tabela.
// Excel / CSV / Word / PDF com texto: leitura EXATA e LOCAL (sem IA, sem custo). Imagens e PDF digitalizado:
// leitura por visão na Edge Function "tabelas-ler" (só admin; a chave é secret da função, nunca no código).
// Bibliotecas por CDN (jsDelivr = ficheiros exatos do npm), versão FIXA e SRI, carregadas só quando são precisas.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
var TB_CDN = 'https://cdn.jsdelivr.net/npm/';
var TB_LIBS = {
  xlsx: { url: TB_CDN + 'xlsx@0.18.5/dist/xlsx.full.min.js', sri: 'sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw', variavel: 'XLSX', glob: 'XLSX' },
  mammoth: { url: TB_CDN + 'mammoth@1.13.0/mammoth.browser.min.js', sri: 'sha384-8NWE3bZDrmRI4IePMoQaEoLhAQ1MmRMJkdNgnGiHRFanTqsFKr0TmK6aSZvFJ/PO', variavel: 'mammoth', glob: 'mammoth' },
  pdfjs: { url: TB_CDN + 'pdfjs-dist@3.11.174/build/pdf.min.js', sri: 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e', variavel: 'pdfjsLib', glob: 'pdfjsLib', alt: 'pdfjs-dist/build/pdf',
    worker: TB_CDN + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js', workerSri: 'sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2' }
};
var TB_EXT = { xlsx: 'excel', xls: 'excel', xlsm: 'excel', csv: 'csv', docx: 'docx', pdf: 'pdf', png: 'imagem', jpg: 'imagem', jpeg: 'imagem', webp: 'imagem' };
var TB_FICHEIRO_MAX = 25 * 1024 * 1024;
var TB_PDF_MAX_PAGINAS = 8;
var TB_COLUNAS_HORIZONTAL = 8;          // a partir de tantas colunas a folha nova abre em horizontal

function tbExtensao(nome) { var m = /\.([a-z0-9]+)$/i.exec(String(nome || '')); return m ? m[1].toLowerCase() : ''; }
function tbNomeSemExt(nome) { return String(nome || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim(); }
// 'excel' | 'csv' | 'docx' | 'pdf' | 'imagem' | null (tipo não suportado)
function tbTipoFicheiro(f) {
  var ext = tbExtensao(f && f.name), t = String((f && f.type) || '').toLowerCase();
  if (TB_EXT[ext]) return TB_EXT[ext];
  if (t === 'application/pdf') return 'pdf';
  if (/^image\/(png|jpeg|webp)$/.test(t)) return 'imagem';
  if (t === 'text/csv') return 'csv';
  if (t === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || t === 'application/vnd.ms-excel') return 'excel';
  if (t === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
  return null;
}
function tbMsgNaoSuportado(nomes) {
  var doc = nomes.some(function (n) { return tbExtensao(n) === 'doc'; });
  return 'Não consigo ler ' + nomes.map(function (n) { return '«' + n + '»'; }).join(', ') + '. Aceito .xlsx, .xls, .csv, .docx, .pdf e imagens (png, jpg, webp).' + (doc ? ' Um .doc antigo: abre-o no Word e grava-o como .docx.' : '');
}
function tbLerBuffer(f) {
  return new Promise(function (resolve, reject) {
    if (f.arrayBuffer) { f.arrayBuffer().then(resolve, reject); return; }
    var fr = new FileReader(); fr.onload = function () { resolve(fr.result); }; fr.onerror = function () { reject(fr.error || new Error('Não consegui ler o ficheiro.')); }; fr.readAsArrayBuffer(f);
  });
}
function tbBlobParaBase64(blob) {      // só para enviar à função de leitura (transporte); NUNCA vai para a base de dados
  return new Promise(function (resolve, reject) {
    var fr = new FileReader();
    fr.onload = function () { resolve(String(fr.result).replace(/^data:[^,]*,/, '')); };
    fr.onerror = function () { reject(fr.error || new Error('Não consegui preparar a imagem.')); };
    fr.readAsDataURL(blob);
  });
}

// ── carregamento lazy de bibliotecas ──
// O head.html define globais CommonJS (const exports/module/require). Uma biblioteca UMD carregada por <script> registar-se-ia
// aí e window.XLSX nunca existiria. Por isso vai-se buscar o código com fetch + SRI e executa-se com module/exports/define
// SOMBREADOS (indefinidos), o que faz a biblioteca usar o ramo "global do browser".
var TbLibCache = {};
function tbFetchCodigo(url, sri) {
  return fetch(url, { integrity: sri, mode: 'cors', credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); });
}
function tbCarregarLib(nome) {
  if (TbLibCache[nome]) return TbLibCache[nome];
  var L = TB_LIBS[nome];
  var p = tbFetchCodigo(L.url, L.sri).then(function (codigo) {
    var fn = new Function('module', 'exports', 'define', 'require', codigo + '\n;return (typeof ' + L.variavel + ' !== "undefined") ? ' + L.variavel + ' : null;');
    var lib = fn.call(window) || window[L.glob] || (L.alt ? window[L.alt] : null);
    if (!lib) throw new Error('a biblioteca carregou mas não ficou disponível');
    if (!L.worker) return lib;
    return tbFetchCodigo(L.worker, L.workerSri).then(function (w) {
      lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([w], { type: 'text/javascript' }));
      return lib;
    });
  });
  TbLibCache[nome] = p.then(null, function (e) {
    delete TbLibCache[nome]; tbLog('carregar a biblioteca ' + nome, e);
    throw new Error('Não consegui carregar a biblioteca «' + nome + '» (sem rede, ou o CDN não respondeu).');
  });
  return TbLibCache[nome];
}
// SheetJS 0.18.5 (a última no npm) tem uma vulnerabilidade conhecida de "prototype pollution" com ficheiros feitos de propósito.
// Mitigação: se a leitura alterar Object.prototype, desfaz-se e o ficheiro é recusado.
function tbProtegeProto(fn) {
  var antes = Object.getOwnPropertyNames(Object.prototype), r = fn(), depois = Object.getOwnPropertyNames(Object.prototype);
  if (depois.length !== antes.length) {
    depois.forEach(function (k) { if (antes.indexOf(k) === -1) { try { delete Object.prototype[k]; } catch (e) { tbLog('desfazer alteração ao protótipo', e); } } });
    throw new Error('O ficheiro tentou alterar o ambiente da app (ficheiro suspeito). Não foi aberto.');
  }
  return r;
}

// ── matrizes: utilitários comuns a Excel, CSV, Word, PDF e visão ──
function tbColLetra(n) { var s = ''; n = n + 1; while (n > 0) { var r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; }
function tbLetraCol(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64); return n - 1; }
function tbParseIntervalo(t) {
  var m = /^\s*([A-Za-z]{1,3})(\d{1,6})\s*(?::\s*([A-Za-z]{1,3})(\d{1,6}))?\s*$/.exec(String(t || ''));
  if (!m) return null;
  var c0 = tbLetraCol(m[1].toUpperCase()), r0 = parseInt(m[2], 10) - 1, c1 = m[3] ? tbLetraCol(m[3].toUpperCase()) : c0, r1 = m[4] ? parseInt(m[4], 10) - 1 : r0;
  if (r0 < 0 || r1 < 0) return null;
  return { r0: Math.min(r0, r1), c0: Math.min(c0, c1), r1: Math.max(r0, r1), c1: Math.max(c0, c1) };
}
function tbIntervaloTexto(iv) { return tbColLetra(iv.c0) + (iv.r0 + 1) + ':' + tbColLetra(iv.c1) + (iv.r1 + 1); }
function tbCelVazia(x) { return x == null || String(x).trim() === ''; }
// Limites da zona com conteúdo (a partir de A1), ou null se estiver tudo vazio.
function tbIntervaloUsado(m) {
  var r0 = -1, r1 = -1, c0 = 1e9, c1 = -1;
  m.forEach(function (row, r) { row.forEach(function (x, c) { if (!tbCelVazia(x)) { if (r0 < 0) r0 = r; r1 = r; if (c < c0) c0 = c; if (c > c1) c1 = c; } }); });
  return r1 < 0 ? null : { r0: r0, c0: c0, r1: r1, c1: c1 };
}
function tbFatia(m, iv) {
  var out = [];
  for (var r = iv.r0; r <= iv.r1; r++) { var row = []; for (var c = iv.c0; c <= iv.c1; c++) row.push(m[r] && m[r][c] != null ? String(m[r][c]) : ''); out.push(row); }
  return out;
}
// Tira TODAS as linhas e colunas totalmente vazias.
function tbLimpaMatriz(m) {
  var rows = m.filter(function (r) { return r.some(function (x) { return !tbCelVazia(x); }); });
  var n = 0; rows.forEach(function (r) { n = Math.max(n, r.length); });
  var manter = []; for (var c = 0; c < n; c++) { if (rows.some(function (r) { return !tbCelVazia(r[c]); })) manter.push(c); }
  return rows.map(function (r) { return manter.map(function (c) { return r[c] == null ? '' : String(r[c]); }); });
}
// Zonas = blocos separados por 2 ou mais linhas totalmente vazias. Cada zona sai limpa.
function tbZonas(m, separar) {
  if (!separar) { var u = tbLimpaMatriz(m); return u.length ? [u] : []; }
  var zonas = [], atual = [], vazias = 0;
  m.forEach(function (r) {
    if (r.every(tbCelVazia)) { vazias++; if (vazias >= 2 && atual.length) { zonas.push(atual); atual = []; } if (vazias === 1) atual.push(r); }
    else { vazias = 0; atual.push(r); }
  });
  if (atual.length) zonas.push(atual);
  return zonas.map(tbLimpaMatriz).filter(function (z) { return z.length; });
}
function tbEhNumerico(x) {
  var t = String(x == null ? '' : x).trim();
  return t !== '' && (/^[-+]?[\d\s.,']+(?:\s?(?:%|CHF|EUR|€|\$))?$/i.test(t) || /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(t) || /^\d{1,2}:\d{2}(:\d{2})?$/.test(t));
}
// A 1.ª linha é cabeçalho? Sim se for toda texto, sem repetidos, e as linhas de baixo tiverem números/datas onde ela não tem.
function tbDetetaCabecalho(m) {
  if (!m.length) return false;
  var r0 = m[0], n = r0.length;
  var preenchidas = r0.filter(function (x) { return !tbCelVazia(x); });
  if (preenchidas.length < Math.max(1, Math.ceil(n * 0.6))) return false;
  if (preenchidas.some(tbEhNumerico)) return false;
  var vistos = {}, rep = false; preenchidas.forEach(function (x) { var k = String(x).trim().toLowerCase(); if (vistos[k]) rep = true; vistos[k] = true; });
  if (rep) return false;
  if (m.length === 1) return true;
  var corpoNum = m.slice(1, 12).some(function (r) { return r.some(tbEhNumerico); });
  return corpoNum || m.length > 2;
}

// ── blocos de revisão: o bloco 'tabela' normal + duv (células duvidosas por id de linha/coluna) + temCab (só na revisão) ──
function tbBlocoDeMatriz(m, o) {
  o = o || {};
  var n = 0; m.forEach(function (r) { n = Math.max(n, r.length); });
  var cab = !!o.cabecalho && m.length > 0;
  var cols = [], duv = {};
  for (var i = 0; i < n; i++) {
    var nome = cab ? String((m[0][i] == null ? '' : m[0][i])) : 'Coluna ' + (i + 1);
    var c = { id: tbNovoId(), n: nome, w: 2 }; cols.push(c);
    if (cab && o.duvidas && o.duvidas[0] && o.duvidas[0][i]) { duv._cab = duv._cab || {}; duv._cab[c.id] = true; }
  }
  var corpo = cab ? m.slice(1) : m, off = cab ? 1 : 0;
  var rows = corpo.map(function (r, ri) {
    var row = { id: tbNovoId(), c: [] };
    for (var k = 0; k < n; k++) {
      row.c.push(r[k] == null ? '' : String(r[k]));
      if (o.duvidas && o.duvidas[ri + off] && o.duvidas[ri + off][k]) { duv[row.id] = duv[row.id] || {}; duv[row.id][cols[k].id] = true; }
    }
    return row;
  });
  return { id: tbNovoId(), tipo: 'tabela', origem: o.origem || 'manual', titulo: o.titulo || '', cols: cols, rows: rows, duv: duv, temCab: cab };
}
function tbTemDuvida(b) { var d = b.duv || {}; return Object.keys(d).some(function (k) { return Object.keys(d[k] || {}).length > 0; }); }
function tbBlocoFinal(b) {   // o que vai para a folha: sem os campos só da revisão
  return { id: b.id, tipo: 'tabela', origem: b.origem || 'manual', titulo: b.titulo || '', cols: b.cols.map(function (c) { return { id: c.id, n: c.n, w: c.w }; }), rows: b.rows.map(function (r) { return { id: r.id, c: r.c.slice() }; }) };
}
function tbLimpaDuv(b, rowKey, colId) {
  if (!b.duv || !b.duv[rowKey] || !b.duv[rowKey][colId]) return b;
  var d = Object.assign({}, b.duv), x = Object.assign({}, d[rowKey]); delete x[colId]; d[rowKey] = x;
  return Object.assign({}, b, { duv: d });
}
function tbTrocaCabecalho(b) {
  var duv = Object.assign({}, b.duv || {});
  if (b.temCab) {   // o cabeçalho passa a ser a 1.ª linha
    var linha = { id: tbNovoId(), c: b.cols.map(function (c) { return c.n; }) };
    if (duv._cab) { duv[linha.id] = duv._cab; delete duv._cab; }
    return Object.assign({}, b, { temCab: false, cols: b.cols.map(function (c, i) { return { id: c.id, n: 'Coluna ' + (i + 1), w: c.w }; }), rows: [linha].concat(b.rows), duv: duv });
  }
  if (!b.rows.length) return b;
  var p = b.rows[0];
  if (duv[p.id]) { duv._cab = duv[p.id]; delete duv[p.id]; }
  return Object.assign({}, b, { temCab: true, cols: b.cols.map(function (c, i) { return { id: c.id, n: p.c[i] || '', w: c.w }; }), rows: b.rows.slice(1), duv: duv });
}
function tbJuntar(a, b) {   // acrescenta as linhas de b ao fim de a (cria colunas se b tiver mais)
  var n = Math.max(a.cols.length, b.cols.length), cols = a.cols.slice();
  while (cols.length < n) cols.push({ id: tbNovoId(), n: b.cols[cols.length] ? b.cols[cols.length].n : '', w: 2 });
  var pad = function (c) { var o = c.slice(); while (o.length < n) o.push(''); return o; };
  var rows = a.rows.map(function (r) { return { id: r.id, c: pad(r.c) }; });
  var duv = Object.assign({}, a.duv || {});
  if (b.temCab && !(a.temCab && JSON.stringify(a.cols.map(function (c) { return c.n; })) === JSON.stringify(b.cols.map(function (c) { return c.n; })))) {
    rows.push({ id: tbNovoId(), c: pad(b.cols.map(function (c) { return c.n; })) });
  }
  b.rows.forEach(function (r) {
    rows.push({ id: r.id, c: pad(r.c) });
    if (b.duv && b.duv[r.id]) { var m = {}; Object.keys(b.duv[r.id]).forEach(function (cid) { var i = b.cols.findIndex(function (c) { return c.id === cid; }); if (i >= 0) m[cols[i].id] = true; }); duv[r.id] = m; }
  });
  return Object.assign({}, a, { cols: cols, rows: rows, duv: duv });
}
function tbSepararEm(b, ri) {   // [0..ri-1] e [ri..]: a 2.ª tabela repete os cabeçalhos
  if (ri <= 0 || ri >= b.rows.length) return [b];
  var mapa = {}, cols2 = b.cols.map(function (c) { var n = { id: tbNovoId(), n: c.n, w: c.w }; mapa[c.id] = n.id; return n; });
  var duv1 = {}, duv2 = {};
  if (b.duv && b.duv._cab) { duv1._cab = b.duv._cab; duv2._cab = {}; Object.keys(b.duv._cab).forEach(function (k) { duv2._cab[mapa[k]] = true; }); }
  b.rows.forEach(function (r, i) { if (b.duv && b.duv[r.id]) { if (i < ri) duv1[r.id] = b.duv[r.id]; else { duv2[r.id] = {}; Object.keys(b.duv[r.id]).forEach(function (k) { duv2[r.id][mapa[k]] = true; }); } } });
  var a = Object.assign({}, b, { rows: b.rows.slice(0, ri), duv: duv1 });
  var c = Object.assign({}, b, { id: tbNovoId(), titulo: b.titulo ? b.titulo + ' (2)' : '', cols: cols2, rows: b.rows.slice(ri), duv: duv2, temCab: true });
  return [a, c];
}

// ── CSV (leitor próprio: não precisa de biblioteca; datas e números ficam como estão no ficheiro) ──
function tbDecodificaTexto(buf) {
  var u8 = new Uint8Array(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u8).replace(/^﻿/, ''); }
  catch (e) { tbLog('o ficheiro não é UTF-8; uso Windows-1252', e); return new TextDecoder('windows-1252').decode(u8); }
}
function tbContaForaDeAspas(l, d) { var n = 0, q = false; for (var i = 0; i < l.length; i++) { var c = l.charAt(i); if (c === '"') q = !q; else if (c === d && !q) n++; } return n; }
function tbDetetaDelimitador(t) {
  var linhas = t.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; }).slice(0, 12), melhor = ',', score = -1;
  [';', '\t', ',', '|'].forEach(function (d) {
    var cnt = linhas.map(function (l) { return tbContaForaDeAspas(l, d); }), min = Math.min.apply(null, cnt.concat([1e9])), soma = cnt.reduce(function (a, b) { return a + b; }, 0);
    var s = min > 0 ? min * 10 + soma / Math.max(1, linhas.length) : soma / (Math.max(1, linhas.length) * 10);
    if (s > score) { score = s; melhor = d; }
  });
  return melhor;
}
function tbParseDsv(t, d) {
  var rows = [], row = [], f = '', q = false, n = t.length, i;
  for (i = 0; i < n; i++) {
    var c = t.charAt(i);
    if (q) { if (c === '"') { if (t.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === d) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t.charAt(i + 1) === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.map(function (r) { return r.map(function (x) { return x.trim(); }); });
}

// ── Excel (.xlsx/.xls): folhas como matrizes ancoradas em A1; texto TAL COMO o ficheiro o mostra ──
// O SheetJS 0.18.5 não gera o texto formatado das datas (devolve o nº de série) e, com cellDates, ignora o formato do ficheiro.
// Por isso o texto de cada célula faz-se aqui: o formatado do ficheiro (w) se existir; senão o formato da célula (z) aplicado com o SSF
// do próprio SheetJS. O formato "data curta" predefinido do Excel depende do idioma (m/d/yy): mostra-se como dd.mm.aaaa.
var TB_XLSX_MAX_CELULAS = 2000000;
function tbTextoCelulaXlsx(X, c) {
  if (!c) return '';
  if (c.w != null && String(c.w) !== '') return String(c.w);
  if (c.t === 'n' && c.z) {
    var z = (c.z === 'm/d/yy' || c.z === 'mm-dd-yy') ? 'dd\\.mm\\.yyyy' : c.z;
    // O SSF do SheetJS trata um "." num formato de data como separador decimal e falha ("dd.mm.yyyy"); o Excel guarda "dd\.mm\.yyyy".
    z = String(z).replace(/([dmyDMY])\.(?=[dmyDMY])/g, '$1\\.');
    try { return String(X.SSF.format(z, c.v)); }
    catch (e) {
      tbLog('formatar a célula (' + c.z + ')', e);
      if (/[dmy]/i.test(c.z)) { try { return String(X.SSF.format('dd\\.mm\\.yyyy', c.v)); } catch (e2) { tbLog('formato de data de recurso', e2); } }
    }
  }
  if (c.t === 'b') return c.v ? 'VERDADEIRO' : 'FALSO';
  if (c.v == null) return '';
  if (c.t === 'd') { var d = new Date(c.v); return isNaN(d.getTime()) ? String(c.v) : tbPad(d.getUTCDate()) + '.' + tbPad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
  return String(c.v);
}
function tbFolhasDoWorkbook(X, wb) {
  return wb.SheetNames.map(function (nome) {
    var ws = wb.Sheets[nome];
    if (!ws || !ws['!ref']) return { nome: nome, matriz: [], aviso: '' };
    var r = X.utils.decode_range(ws['!ref']), aviso = '';
    var nl = r.e.r + 1, nc = r.e.c + 1;
    if (nl * nc > TB_XLSX_MAX_CELULAS) { nl = Math.min(nl, 20000); nc = Math.min(nc, 200); aviso = 'A folha «' + nome + '» é enorme: li só as primeiras ' + nl + ' linhas e ' + nc + ' colunas.'; }
    var m = [];
    for (var ri = 0; ri < nl; ri++) { var row = []; for (var ci = 0; ci < nc; ci++) row.push(tbTextoCelulaXlsx(X, ws[X.utils.encode_cell({ r: ri, c: ci })])); m.push(row); }
    return { nome: nome, matriz: m, aviso: aviso };
  });
}
function tbLerExcel(buf) {
  return tbCarregarLib('xlsx').then(function (X) {
    var wb = tbProtegeProto(function () { return X.read(buf, { type: 'array', cellNF: true, cellFormula: false, cellHTML: false, cellStyles: false }); });
    return tbFolhasDoWorkbook(X, wb);
  });
}
function tbLerCsv(buf) {
  var t = tbDecodificaTexto(buf);
  return [{ nome: 'CSV', matriz: tbParseDsv(t, tbDetetaDelimitador(t)) }];
}
// Prepara o que cada folha tem: intervalo usado, nº de zonas; e se é preciso deixar o utilizador escolher.
function tbPrepararFolhas(folhas) {
  var fs = folhas.map(function (f) {
    var iv = tbIntervaloUsado(f.matriz), zonas = iv ? tbZonas(tbFatia(f.matriz, iv), true).length : 0;
    return { nome: f.nome, matriz: f.matriz, intervalo: iv ? tbIntervaloTexto(iv) : '', zonas: zonas, ativa: !!iv, linhas: iv ? iv.r1 - iv.r0 + 1 : 0, colunas: iv ? iv.c1 - iv.c0 + 1 : 0 };
  });
  var comDados = fs.filter(function (f) { return f.ativa; });
  var grande = comDados.some(function (f) { return f.linhas > TB_COLAR_MAX_LINHAS || f.colunas > TB_COLAR_MAX_COLUNAS; });
  return { folhas: fs, precisaEscolha: comDados.length > 1 || comDados.some(function (f) { return f.zonas > 1; }) || grande };
}
// Das folhas escolhidas (com intervalo e opção de separar zonas) saem os blocos de revisão.
function tbTabelasDeFolhas(folhas, separar, origem) {
  var out = [], erro = '';
  folhas.forEach(function (f) {
    if (!f.ativa) return;
    var iv = tbParseIntervalo(f.intervalo) || tbIntervaloUsado(f.matriz);
    if (!iv) return;
    var zonas = tbZonas(tbFatia(f.matriz, iv), separar);
    zonas.forEach(function (z, i) {
      if (z.length > TB_COLAR_MAX_LINHAS || z[0].length > TB_COLAR_MAX_COLUNAS) { erro = 'A folha «' + f.nome + '» é demasiado grande (' + z.length + ' × ' + z[0].length + '; máximo ' + TB_COLAR_MAX_LINHAS + ' × ' + TB_COLAR_MAX_COLUNAS + '). Escolhe um intervalo mais pequeno.'; return; }
      out.push(tbBlocoDeMatriz(z, { origem: origem, titulo: folhas.length > 1 || zonas.length > 1 ? f.nome + (zonas.length > 1 ? ' — zona ' + (i + 1) : '') : '', cabecalho: tbDetetaCabecalho(z) }));
    });
  });
  return { tabelas: out, erro: erro };
}

// ── Word (.docx): todas as tabelas do documento, via mammoth → HTML → DOM ──
function tbLerDocx(buf) {
  return tbCarregarLib('mammoth').then(function (m) {
    return m.convertToHtml({ arrayBuffer: buf }, { convertImage: m.images.imgElement(function () { return Promise.resolve({ src: '' }); }) });
  }).then(function (r) {
    var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + r.value + '</body></html>', 'text/html');
    var itens = [], tabelas = [];
    Array.prototype.forEach.call(doc.body.children, function (el) {
      var tag = el.tagName.toLowerCase();
      if (tag === 'table') {
        var mx = tbMatrizDeTabelaEl(el);
        if (mx.length) { var ant = itens[itens.length - 1], tit = ant && ant.t === 'p' && ant.txt.length <= 80 ? ant.txt : ''; itens.push({ t: 'tab', matriz: mx }); tabelas.push({ matriz: mx, titulo: tit }); }
      } else {
        var txt = tbLimpaCelula(el.textContent || ''); if (txt) itens.push({ t: 'p', txt: txt });
      }
    });
    return { itens: itens, tabelas: tabelas, avisos: (r.messages || []).filter(function (x) { return x.type === 'error'; }).map(function (x) { return x.message; }) };
  });
}

// ── PDF com texto: reconstrói a tabela por ALINHAMENTO de colunas (posições do texto, sem IA) ──
// itens: [{s, x, y, w, h}] (coordenadas do PDF: y cresce para cima).
function tbPdfCelulas(itens, h) {
  var cel = [], lim = h * 0.55;
  itens.forEach(function (i) {
    var c = cel[cel.length - 1];
    if (c && (i.x - c.x1) <= lim) {
      var sep = (i.x - c.x1) > h * 0.08 && !/\s$/.test(c.t) && !/^\s/.test(i.s) ? ' ' : '';
      c.t += sep + i.s; c.x1 = Math.max(c.x1, i.x + i.w);
    } else cel.push({ t: i.s, x0: i.x, x1: i.x + i.w });
  });
  cel.forEach(function (c) { c.t = c.t.replace(/\s+/g, ' ').trim(); });
  return cel.filter(function (c) { return c.t !== ''; });
}
function tbPdfColunas(linhas, h) {   // colunas = zonas do eixo x ocupadas por texto nas linhas da tabela
  var iv = [];
  linhas.forEach(function (L) { L.celulas.forEach(function (c) { iv.push([c.x0, c.x1]); }); });
  iv.sort(function (a, b) { return a[0] - b[0]; });
  var cols = [];
  iv.forEach(function (i) { var c = cols[cols.length - 1]; if (c && i[0] <= c[1] + h * 0.1) c[1] = Math.max(c[1], i[1]); else cols.push([i[0], i[1]]); });
  return cols;
}
function tbPdfTabelasDaPagina(itens) {
  var its = itens.filter(function (i) { return String(i.s).trim() !== ''; });
  if (!its.length) return [];
  var hs = its.map(function (i) { return i.h; }).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
  var h = hs.length ? hs[Math.floor(hs.length / 2)] : 10;
  its.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
  var linhas = [];
  its.forEach(function (i) { var L = linhas[linhas.length - 1]; if (L && Math.abs(L.y - i.y) <= h * 0.5) L.itens.push(i); else linhas.push({ y: i.y, itens: [i] }); });
  linhas.forEach(function (L) { L.itens.sort(function (a, b) { return a.x - b.x; }); L.celulas = tbPdfCelulas(L.itens, h); });
  var grupos = [], atual = null, ultimoY = null;
  linhas.forEach(function (L, idx) {
    var multi = L.celulas.length >= 2, prox = linhas[idx + 1];
    if (multi) {
      if (atual && (ultimoY - L.y) <= h * 3.2) atual.linhas.push(L);
      else { atual = { linhas: [L], antes: idx > 0 ? linhas[idx - 1] : null }; grupos.push(atual); }
      ultimoY = L.y;
    } else if (atual && prox && prox.celulas.length >= 2 && (ultimoY - L.y) <= h * 3.2) { L.continuacao = true; atual.linhas.push(L); ultimoY = L.y; }
    else atual = null;
  });
  return grupos.map(function (g) {
    var multis = g.linhas.filter(function (L) { return !L.continuacao; }), cols = tbPdfColunas(multis, h);
    var colDe = function (c) {
      var melhor = 0, ov = -1;
      cols.forEach(function (k, i) { var o = Math.min(k[1], c.x1) - Math.max(k[0], c.x0); if (o > ov) { ov = o; melhor = i; } });
      return melhor;
    };
    var m = g.linhas.map(function (L) {
      var row = cols.map(function () { return ''; });
      L.celulas.forEach(function (c) { var i = L.continuacao ? cols.reduce(function (b, k, j) { return Math.abs(k[0] - c.x0) < Math.abs(cols[b][0] - c.x0) ? j : b; }, 0) : colDe(c); row[i] = row[i] ? row[i] + ' ' + c.t : c.t; });
      return row;
    });
    var titulo = g.antes && g.antes.celulas.length === 1 && (g.antes.y - g.linhas[0].y) <= h * 3.5 ? g.antes.celulas[0].t : '';
    return { titulo: titulo.length <= 80 ? titulo : '', matriz: tbLimpaMatriz(m), cols: cols };
  }).filter(function (t) { return t.matriz.length > 0 && t.matriz[0].length > 1; });
}
function tbPdfJuntaPaginas(porPagina, h) {   // uma tabela que continua na página seguinte (mesmas colunas) junta-se
  var out = [];
  porPagina.forEach(function (tabs, pi) {
    tabs.forEach(function (t, ti) {
      var ant = out[out.length - 1];
      var igual = ant && ti === 0 && ant.pagina === pi - 1 && ant.cols.length === t.cols.length && ant.cols.every(function (c, i) { return Math.abs(c[0] - t.cols[i][0]) <= 25; });
      if (igual) { ant.matriz = ant.matriz.concat(t.matriz); ant.pagina = pi; }
      else out.push({ titulo: t.titulo, matriz: t.matriz, cols: t.cols, pagina: pi });
    });
  });
  return out;
}
function tbRenderPaginaPdf(pg) {
  var vp0 = pg.getViewport({ scale: 1 }), s = Math.min(3, TB_IMG_LADO / Math.max(vp0.width, vp0.height)), vp = pg.getViewport({ scale: s });
  var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return pg.render({ canvasContext: x, viewport: vp }).promise.then(function () { return tbCanvasParaJpeg(c); }).then(function (r) { return { blob: r.blob, w: r.w, h: r.h, url: URL.createObjectURL(r.blob) }; });
}
function tbLerPdf(buf) {
  return tbCarregarLib('pdfjs').then(function (P) {
    return P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise.then(function (pdf) {
      var n = Math.min(pdf.numPages, TB_PDF_MAX_PAGINAS), porPagina = [], paginas = [], chars = 0, seq = Promise.resolve();
      for (var i = 1; i <= n; i++) {
        (function (i) {
          seq = seq.then(function () {
            return pdf.getPage(i).then(function (pg) {
              return pg.getTextContent().then(function (tc) {
                var its = tc.items.map(function (it) { return { s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) }; });
                its.forEach(function (it) { chars += it.s.trim().length; });
                porPagina.push(tbPdfTabelasDaPagina(its));
                return tbRenderPaginaPdf(pg).then(function (r) { paginas.push(r); });
              });
            });
          });
        })(i);
      }
      return seq.then(function () {
        var tabelas = tbPdfJuntaPaginas(porPagina, 10);
        return { paginas: paginas, tabelas: tabelas, semTexto: chars < 15 * n, truncado: pdf.numPages > n, total: pdf.numPages };
      });
    });
  });
}

// ── leitura por visão (Edge Function tabelas-ler): imagem comprimida → JSON de tabelas; células duvidosas marcadas ──
function tbNormVisao(data) {
  var tabs = Array.isArray(data && data.tabelas) ? data.tabelas : [];
  var cel = function (x) { return (x && typeof x === 'object') ? { t: x.t == null ? '' : String(x.t), d: !!x.d } : { t: x == null ? '' : String(x), d: false }; };
  var out = [];
  tabs.forEach(function (t) {
    var cabC = (Array.isArray(t.cabecalhos) ? t.cabecalhos : []).map(cel), corpo = (Array.isArray(t.linhas) ? t.linhas : []).map(function (r) { return (Array.isArray(r) ? r : []).map(cel); });
    var n = cabC.length; corpo.forEach(function (r) { n = Math.max(n, r.length); });
    if (!n || n > TB_COLAR_MAX_COLUNAS) return;
    var m = [], dv = [], temCab = cabC.length > 0;
    if (temCab) { var l0 = [], d0 = []; for (var i = 0; i < n; i++) { l0.push(cabC[i] ? cabC[i].t : ''); d0.push(cabC[i] ? cabC[i].d : false); } m.push(l0); dv.push(d0); }
    corpo.slice(0, TB_COLAR_MAX_LINHAS).forEach(function (r) {
      var l = [], d = []; for (var k = 0; k < n; k++) { l.push(r[k] ? r[k].t : ''); d.push(r[k] ? r[k].d : false); }
      if (l.some(function (x) { return !tbCelVazia(x); })) { m.push(l); dv.push(d); }     // linhas totalmente vazias não entram
    });
    out.push(tbBlocoDeMatriz(m, { origem: 'visao', titulo: t.titulo ? String(t.titulo).slice(0, 120) : '', cabecalho: temCab, duvidas: dv }));
  });
  return out;
}
function tbErroVisao(err) {
  var ctx = err && err.context, status = ctx && ctx.status;
  var corpo = (ctx && typeof ctx.json === 'function') ? ctx.json().then(null, function (e) { tbLog('corpo do erro de tabelas-ler', e); return null; }) : Promise.resolve(null);
  return corpo.then(function (j) {
    var cod = (j && j.erro) || (status === 404 ? 'nao_ativa' : (tbSemRede(err) ? 'rede' : 'falha')), msg = (j && j.mensagem) || '';
    var m = {
      nao_ativa: 'Leitura de prints ainda não ativa', sem_chave: 'Leitura de prints ainda não ativa',
      nao_admin: 'Só o administrador pode ler prints.', nao_autenticado: 'A sessão expirou: volta a entrar na suite.',
      limite: 'A IA está com muitos pedidos. Tenta daqui a um minuto.', demasiado_grande: 'A imagem é demasiado grande para ler.',
      rede: 'Sem ligação: não consegui ler o print. Tenta outra vez quando a rede voltar.'
    }[cod] || ('A leitura do print falhou' + (msg ? ': ' + msg : '.'));
    tbLog('tabelas-ler (' + cod + ')', err);
    return { erro: { codigo: cod, mensagem: m, fallbackImagem: true } };
  });
}
function tbChamaVisao(db, blob) {
  return tbBlobParaBase64(blob).then(function (b64) {
    return Promise.resolve(db.functions.invoke('tabelas-ler', { body: { imagem: b64, mime: 'image/jpeg' } }));
  }).then(function (res) {
    if (res && !res.error && res.data) { var t = tbNormVisao(res.data); return { tabelas: t, avisos: Array.isArray(res.data.avisos) ? res.data.avisos : [] }; }
    return tbErroVisao(res && res.error ? res.error : { message: 'resposta vazia' });
  }).then(null, function (e) { tbLog('tabelas-ler (exceção)', e); return tbErroVisao(e); });
}
// Lê todas as imagens da leitura (uma página de cada vez); junta as tabelas; devolve {tabelas} ou {erro}.
function tbLerPorVisao(db, L, cb) {
  var tabelas = [], avisos = [], seq = Promise.resolve(null);
  L.jpegs.forEach(function (j, i) {
    seq = seq.then(function (erro) {
      if (erro) return erro;
      if (cb) cb(L.jpegs.length > 1 ? 'A ler a página ' + (i + 1) + ' de ' + L.jpegs.length + '…' : 'A ler o print…');
      return tbChamaVisao(db, j.blob).then(function (r) {
        if (r.erro) return r;
        r.tabelas.forEach(function (t) { if (L.jpegs.length > 1) t.titulo = (t.titulo ? t.titulo + ' · ' : '') + 'pág. ' + (i + 1); tabelas.push(t); });
        avisos = avisos.concat(r.avisos || []); return null;
      });
    });
  });
  return seq.then(function (erro) {
    if (erro) return erro;
    if (!tabelas.length) return { erro: { codigo: 'sem_tabelas', mensagem: 'Não encontrei nenhuma tabela neste ficheiro.', fallbackImagem: true } };
    return { tabelas: tabelas, avisos: avisos };
  });
}

// ── sugestão de modelo: compara os cabeçalhos lidos com os dos modelos guardados ──
function tbNormCab(s) { return tbSemAcentos(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim(); }
function tbPrimeiraTabela(blocos) { var r = null; tbNormBlocos(blocos).forEach(function (b) { if (!r && b.tipo === 'tabela') r = b; }); return r; }
function tbSugereModelo(tab, modelos) {
  var A = tab.cols.map(function (c) { return tbNormCab(c.n); }).filter(Boolean), melhor = null;
  if (!A.length) return null;
  modelos.forEach(function (m) {
    var t = tbPrimeiraTabela(m.blocos); if (!t) return;
    var B = t.cols.map(function (c) { return tbNormCab(c.n); }).filter(Boolean);
    var inter = A.filter(function (x) { return B.indexOf(x) !== -1; }).length, uniao = A.length + B.length - inter;
    var s = uniao ? inter / uniao : 0;
    if (s >= 0.6 && (!melhor || s > melhor.score)) melhor = { modelo: m, score: s };
  });
  return melhor;
}
// Coloca a tabela lida dentro do bloco do modelo: colunas com o mesmo cabeçalho ficam onde o modelo as tem (e com a sua largura).
function tbEncaixaEmModelo(mb, lido) {
  var cols = mb.cols.map(function (c) { return { id: tbNovoId(), n: c.n, w: c.w }; }), usado = {}, alvo = [];
  lido.cols.forEach(function (c, i) {
    var k = lido.temCab ? mb.cols.findIndex(function (x, j) { return !usado[j] && tbNormCab(x.n) === tbNormCab(c.n) && tbNormCab(c.n) !== ''; }) : (i < mb.cols.length ? i : -1);
    if (k >= 0) { usado[k] = true; alvo.push(k); } else { cols.push({ id: tbNovoId(), n: c.n, w: c.w }); alvo.push(cols.length - 1); }
  });
  var rows = lido.rows.map(function (r) { var c = cols.map(function () { return ''; }); r.c.forEach(function (x, i) { c[alvo[i]] = x; }); return { id: tbNovoId(), c: c }; });
  return { id: tbNovoId(), tipo: 'tabela', origem: lido.origem, titulo: mb.titulo || lido.titulo, cols: cols, rows: rows };
}
function tbMontaBlocosFinais(tabelas, modelo) {
  var tabs = tabelas.map(tbBlocoFinal);
  if (!modelo) return tabs;
  var mod = tbClonaBlocos(modelo.blocos, true), i = mod.findIndex(function (b) { return b.tipo === 'tabela'; });
  if (i < 0 || !tabs.length) return mod.concat(tabs);
  mod[i] = tbEncaixaEmModelo(mod[i], Object.assign({}, tabelas[0], { origem: tabelas[0].origem }));
  return mod.concat(tabs.slice(1));
}
function tbMaxColunas(tabs) { var n = 0; tabs.forEach(function (b) { n = Math.max(n, b.cols.length); }); return n; }
// Muitas colunas → a folha nova abre sozinha em horizontal.
function tbOrientacaoAuto(tabs) { return tbMaxColunas(tabs) >= TB_COLUNAS_HORIZONTAL ? 'horizontal' : 'vertical'; }

// ── orquestrador: lê um ficheiro e devolve {leitura} ou {erro:{mensagem, fallbackImagem?, leitura?}} ──
function tbLerFicheiro(db, f, cb) {
  var tipo = tbTipoFicheiro(f), nome = (f && f.name) || 'ficheiro';
  if (!tipo) return Promise.resolve({ erro: { mensagem: tbMsgNaoSuportado([nome]) } });
  if (f.size > TB_FICHEIRO_MAX) return Promise.resolve({ erro: { mensagem: '«' + nome + '» é demasiado grande (máximo 25 MB).' } });
  var L = { id: tbNovoId(), nome: nome, tipo: tipo, origem: tipo, titulo: tbNomeSemExt(nome), avisos: [], jpegs: [], tabelas: [], folhas: null, itens: null, fase: 'revisao' };
  if (cb) cb('A ler «' + nome + '»…');
  var falha = function (e) { tbLog('ler «' + nome + '»', e); return { erro: { mensagem: 'Não consegui ler «' + nome + '»: ' + tbMsgErro(e) } }; };
  var visao = function () {
    L.origem = 'visao';
    return tbLerPorVisao(db, L, cb).then(function (r) {
      if (r.erro) { r.erro.leitura = L; return { erro: r.erro }; }
      L.tabelas = r.tabelas; L.avisos = L.avisos.concat(r.avisos || []); return { leitura: L };
    });
  };
  if (tipo === 'csv' || tipo === 'excel') {
    return tbLerBuffer(f).then(function (buf) { return tipo === 'csv' ? tbLerCsv(buf) : tbLerExcel(buf); }).then(function (folhas) {
      var prep = tbPrepararFolhas(folhas); L.folhas = prep.folhas; L.separar = true; folhas.forEach(function (x) { if (x.aviso) L.avisos.push(x.aviso); });
      if (!prep.folhas.some(function (x) { return x.ativa; })) return { erro: { mensagem: '«' + nome + '» não tem dados.' } };
      if (prep.precisaEscolha) { L.fase = 'selecao'; return { leitura: L }; }
      var r = tbTabelasDeFolhas(prep.folhas, true, tipo);
      if (r.erro) return { erro: { mensagem: r.erro } };
      L.tabelas = r.tabelas; return { leitura: L };
    }).then(null, falha);
  }
  if (tipo === 'docx') {
    return tbLerBuffer(f).then(tbLerDocx).then(function (r) {
      if (!r.tabelas.length) return { erro: { mensagem: '«' + nome + '» não tem nenhuma tabela.' } };
      L.itens = r.itens; L.avisos = r.avisos;
      L.tabelas = r.tabelas.map(function (t) { return tbBlocoDeMatriz(t.matriz, { origem: 'docx', titulo: t.titulo, cabecalho: tbDetetaCabecalho(t.matriz) }); });
      return { leitura: L };
    }).then(null, falha);
  }
  if (tipo === 'pdf') {
    return tbLerBuffer(f).then(tbLerPdf).then(function (r) {
      L.jpegs = r.paginas; if (r.truncado) L.avisos.push('O PDF tem ' + r.total + ' páginas; li só as primeiras ' + TB_PDF_MAX_PAGINAS + '.');
      if (r.semTexto) { if (cb) cb('O PDF não tem texto (digitalizado): a ler como imagem…'); return visao(); }
      if (!r.tabelas.length) return { erro: { mensagem: 'Não encontrei nenhuma tabela no PDF «' + nome + '».', fallbackImagem: false, leitura: L, tentarVisao: true } };
      L.tabelas = r.tabelas.map(function (t) { return tbBlocoDeMatriz(t.matriz, { origem: 'pdf', titulo: t.titulo, cabecalho: tbDetetaCabecalho(t.matriz) }); });
      return { leitura: L };
    }).then(null, falha);
  }
  return tbComprimir(f).then(function (r) { L.jpegs = [{ blob: r.blob, w: r.w, h: r.h, url: URL.createObjectURL(r.blob) }]; return visao(); }).then(null, falha);
}
function tbRevogaLeitura(L) { if (L && L.jpegs) L.jpegs.forEach(function (j) { try { URL.revokeObjectURL(j.url); } catch (e) { tbLog('libertar imagem', e); } }); }

function tbEnviarAnexos(db, uid, docId, jpegs) {
  if (!jpegs.length) return Promise.resolve({ blocos: [], caminhos: [] });
  if (!tbIdsOk(uid, docId)) return Promise.resolve({ erro: { message: 'Não consegui identificar a sessão para anexar o print.' } });
  var blocos = [], caminhos = [], seq = Promise.resolve({ ok: true });
  jpegs.forEach(function (j) {
    seq = seq.then(function (r) {
      if (r.erro) return r;
      var c = tbCaminhoImg(uid, docId);
      return tbEnviarImg(db, c, j.blob).then(function (u) {
        if (u.erro) return u;
        caminhos.push(c); var b = tbNovoBlocoImagem(c, j.w, j.h); b.origem = 'anexo'; blocos.push(b); return { ok: true };
      });
    });
  });
  return seq.then(function (r) { if (r.erro) return tbRemoverImgs(db, caminhos).then(function () { return r; }); return { blocos: blocos, caminhos: caminhos }; });
}

// ── Fase 2: interface ──────────────────────────────────────────────────────────────────────────────
function TbZonaEntrada(p) {
  var _a = React.useState(false); var sobre = _a[0], setSobre = _a[1];
  var fundo = React.useRef(0), entrada = React.useRef(null);
  var largou = function (e) {
    e.preventDefault(); e.nativeEvent.__tbTratado = true; fundo.current = 0; setSobre(false);
    var fs = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
    if (fs.length) p.onFicheiros(fs);
  };
  return tbH('div', {
    'data-zona': '1', role: 'group', 'aria-label': 'Zona de entrada de ficheiros',
    onDragEnter: function (e) { e.preventDefault(); fundo.current++; setSobre(true); },
    onDragOver: function (e) { e.preventDefault(); },
    onDragLeave: function () { fundo.current--; if (fundo.current <= 0) { fundo.current = 0; setSobre(false); } },
    onDrop: largou,
    style: { border: (sobre ? '4px solid ' : '3px dashed ') + TB_ACENTO, background: sobre ? TB_ACENTO : T.surface, color: sobre ? TB_ACENTO_TXT : T.text, borderRadius: 16, padding: p.compacta ? 14 : 20, textAlign: 'center', margin: '0 0 12px' }
  },
    tbH('div', { style: { fontSize: p.compacta ? 26 : 38 } }, sobre ? '⬇️' : '📥'),
    tbH('div', { style: { fontSize: p.compacta ? 18 : 22, fontWeight: 900, margin: '4px 0' } }, sobre ? 'Larga para ler' : 'Larga aqui o ficheiro ou cola (Ctrl+V)'),
    tbH('div', { style: { fontSize: 14, fontWeight: 700, opacity: 0.85, marginBottom: 10 } }, 'Excel, CSV, Word, PDF ou imagem (print). Podes largar vários de uma vez.'),
    tbH(TbBtn, { tipo: sobre ? 'sec' : 'primario', onClick: function () { entrada.current.click(); } }, '📂 Escolher ficheiro'),
    tbH('input', { ref: entrada, type: 'file', multiple: true, accept: '.xlsx,.xls,.csv,.docx,.pdf,image/*', 'aria-label': 'Escolher ficheiros para ler', style: { display: 'none' },
      onChange: function (e) { var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (fs.length) p.onFicheiros(fs); } }));
}
function TbGrelhaLeitura(p) {
  var m = p.matriz.slice(0, p.maxL || 60), maxC = p.maxC || 30;
  return tbH('div', { style: { overflow: 'auto', maxHeight: p.altura || 300, border: tbBorda(), background: '#fff', color: '#000', marginBottom: 8 } },
    tbH('table', { style: { borderCollapse: 'collapse', fontSize: 12 } }, tbH('tbody', null, m.map(function (r, ri) {
      return tbH('tr', { key: ri }, r.slice(0, maxC).map(function (x, ci) { return tbH('td', { key: ci, style: { border: '1px solid #ccc', padding: '2px 5px', whiteSpace: 'pre-wrap', maxWidth: 220, verticalAlign: 'top' } }, x); }));
    }))));
}
function TbOriginal(p) {
  var L = p.leit, corpo;
  if (L.jpegs && L.jpegs.length) {
    corpo = L.jpegs.map(function (j, i) { return tbH('img', { key: i, src: j.url, alt: 'Original, página ' + (i + 1), style: { width: '100%', display: 'block', marginBottom: 8, background: '#fff', border: tbBorda() } }); });
  } else if (L.itens) {
    corpo = L.itens.map(function (it, i) { return it.t === 'p' ? tbH('div', { key: i, style: { fontSize: 14, margin: '4px 0', whiteSpace: 'pre-wrap' } }, it.txt) : tbH(TbGrelhaLeitura, { key: i, matriz: it.matriz }); });
  } else if (L.folhas) {
    corpo = L.folhas.filter(function (f) { return f.ativa; }).map(function (f, i) {
      var iv = tbParseIntervalo(f.intervalo) || tbIntervaloUsado(f.matriz);
      return tbH('div', { key: i }, tbH('div', { style: { fontSize: 13, fontWeight: 800, color: T.muted, margin: '4px 0' } }, f.nome + ' · ' + f.intervalo), iv ? tbH(TbGrelhaLeitura, { matriz: tbFatia(f.matriz, iv) }) : null);
    });
  }
  return tbH('div', { 'data-original': '1', style: { minWidth: 0 } }, tbH('div', { style: { fontSize: 13, fontWeight: 900, color: T.muted, textTransform: 'uppercase', marginBottom: 6 } }, 'Original · ' + L.nome), corpo);
}
function TbSelecaoExcel(p) {
  var L = p.leit;
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: 'Escolher folha e intervalo', onVoltar: p.onDescartar }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH('div', { style: { fontWeight: 700, marginBottom: 10, lineHeight: 1.4 } }, '«' + L.nome + '» tem várias folhas ou várias zonas. Escolhe o que queres ler e, se quiseres, ajusta o intervalo (ex.: A1:F40).'),
      p.erro ? tbH('div', { role: 'alert', style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 10 } }, p.erro) : null,
      L.folhas.map(function (f, i) {
        return tbH('div', { key: i, 'data-folha': f.nome, style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 10, opacity: f.linhas ? 1 : 0.5 } },
          tbH('label', { style: { display: 'flex', gap: 10, alignItems: 'center', fontWeight: 900, fontSize: 17 } },
            tbH('input', { type: 'checkbox', checked: !!f.ativa, disabled: !f.linhas, onChange: function (e) { p.onFolha(i, { ativa: e.target.checked }); }, style: { width: 24, height: 24 }, 'aria-label': 'Ler a folha ' + f.nome }), f.nome),
          tbH('div', { style: { color: T.muted, fontWeight: 700, margin: '4px 0 8px' } }, f.linhas ? f.linhas + ' linhas × ' + f.colunas + ' colunas' + (f.zonas > 1 ? ' · ' + f.zonas + ' zonas' : '') : 'Sem dados'),
          f.linhas ? tbH('div', null, tbH(TbRotulo, { texto: 'Intervalo' }), tbH(TbInput, { valor: f.intervalo, max: 20, rot: 'Intervalo da folha ' + f.nome, onMudar: function (v) { p.onFolha(i, { intervalo: v }); } })) : null,
          f.linhas && f.ativa ? tbH('div', { style: { marginTop: 8 } }, tbH(TbGrelhaLeitura, { matriz: tbFatia(f.matriz, tbParseIntervalo(f.intervalo) || tbIntervaloUsado(f.matriz)), maxL: 6, altura: 150 })) : null);
      }),
      tbH('label', { style: { display: 'flex', gap: 10, alignItems: 'center', fontWeight: 800, fontSize: 16, margin: '8px 0 14px' } },
        tbH('input', { type: 'checkbox', checked: !!L.separar, onChange: function (e) { p.onSeparar(e.target.checked); }, style: { width: 24, height: 24 }, 'aria-label': 'Separar zonas' }), 'Separar zonas (2 ou mais linhas vazias entre blocos)'),
      tbH('div', { style: { display: 'flex', gap: 8 } },
        tbH(TbBtn, { tipo: 'primario', onClick: p.onContinuar, style: { flex: 2 } }, 'Continuar'),
        tbH(TbBtn, { onClick: p.onDescartar, style: { flex: 1 } }, 'Descartar'))));
}
function TbRevisao(p) {
  var L = p.leit, op = p.op, estreito = p.larg < 900, tabs = L.tabelas;
  var sug = tabs.length && tabs[0].temCab && !op.modeloId ? tbSugereModelo(tabs[0], p.modelos) : null;
  var modeloEsc = null; p.modelos.forEach(function (m) { if (m.id === op.modeloId) modeloEsc = m; });
  var nDuv = 0; tabs.forEach(function (b) { Object.keys(b.duv || {}).forEach(function (k) { nDuv += Object.keys(b.duv[k] || {}).length; }); });
  var orient = op.orientacao || (modeloEsc ? modeloEsc.orientacao : tbOrientacaoAuto(tabs));
  var painel = tbH('div', { style: { minWidth: 0 } },
    tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
      tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Título da folha' }), tbH(TbInput, { valor: op.titulo, max: 200, rot: 'Título da folha', onMudar: function (v) { p.onOp({ titulo: v }); } })),
      tbH(TbRotulo, { texto: 'Orientação' + (op.orientacao ? '' : ' (automática)') }),
      tbH(TbSeg, { valor: orient, opcoes: [{ v: 'vertical', rot: 'Vertical' }, { v: 'horizontal', rot: 'Horizontal' }], onMudar: function (v) { p.onOp({ orientacao: v }); } }),
      tbH('div', { style: { fontSize: 13, color: T.muted, fontWeight: 700, marginTop: 6 } }, tbMaxColunas(tabs) + ' colunas no máximo' + (tbMaxColunas(tabs) >= TB_COLUNAS_HORIZONTAL && !op.orientacao ? ' → a folha abre em horizontal.' : '.'))),
    nDuv ? tbH('div', { role: 'status', style: { background: '#FDE047', color: '#1a1a1a', border: '2px solid #CA8A04', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, nDuv + (nDuv === 1 ? ' célula duvidosa' : ' células duvidosas') + ' a amarelo: confirma-as (ao editar, deixam de estar a amarelo).') : null,
    L.avisos.length ? tbH('div', { style: { color: T.orange, fontWeight: 800, marginBottom: 10 } }, L.avisos.join(' ')) : null,
    sug ? tbH('div', { 'data-sugestao': sug.modelo.id, style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 12, padding: 10, marginBottom: 12 } },
      tbH('div', { style: { fontWeight: 800, marginBottom: 6 } }, 'Os cabeçalhos parecem os do modelo «' + sug.modelo.nome + '» (' + Math.round(sug.score * 100) + '% iguais).'),
      tbH(TbBtn, { tipo: 'primario', pequeno: true, onClick: function () { p.onOp({ modeloId: sug.modelo.id }); } }, 'Usar este modelo')) : null,
    modeloEsc ? tbH('div', { style: { background: T.surface, border: '2px solid ' + T.green, borderRadius: 12, padding: 10, marginBottom: 12, fontWeight: 800 } }, 'A usar o modelo «' + modeloEsc.nome + '». ',
      tbH(TbBtn, { pequeno: true, onClick: function () { p.onOp({ modeloId: '' }); } }, 'Não usar')) : null,
    tabs.map(function (b, i) {
      return tbH(TbEditorTabela, { key: b.id, bloco: b, primeiro: i === 0, ultimo: i === tabs.length - 1,
        onChange: function (nb) { p.onTabela(i, nb); }, onRemover: function () { p.onRemoverTabela(i); }, onMover: function (d) { p.onMoverTabela(i, d); },
        aoColarTabela: function (r) { if (r.erro) p.onAviso(r.erro); else p.onTabela(i, tbAplicaColagem(b, r.matriz, 'acrescentar', false)); },
        aoSepararLinha: function (ri) { p.onSeparar(i, ri); },
        extrasTabela: tbH('div', { style: { display: 'contents' } },
          tbH(TbBtn, { onClick: function () { p.onTabela(i, tbTrocaCabecalho(b)); }, 'aria-pressed': b.temCab }, b.temCab ? '☑ 1.ª linha = cabeçalhos' : '☐ 1.ª linha = cabeçalhos'),
          i > 0 ? tbH(TbBtn, { onClick: function () { p.onJuntar(i); } }, '⤴ Juntar à tabela de cima') : null) });
    }),
    !tabs.length ? tbH('div', { style: { color: T.muted, fontWeight: 800 } }, 'Já não há tabelas. Descarta a leitura ou volta atrás.') : null,
    p.destino === 'novas' && !modeloEsc && !sug ? tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 12, padding: 10, marginBottom: 12 } },
      tbH('label', { style: { display: 'flex', gap: 10, alignItems: 'center', fontWeight: 800 } }, tbH('input', { type: 'checkbox', checked: !!op.guardarModelo, onChange: function (e) { p.onOp({ guardarModelo: e.target.checked }); }, style: { width: 22, height: 22 }, 'aria-label': 'Guardar as colunas como modelo' }), 'Guardar estas colunas como modelo'),
      op.guardarModelo ? tbH('div', { style: { marginTop: 8 } }, tbH(TbInput, { valor: op.nomeModelo, max: 200, rot: 'Nome do modelo', placeholder: 'Nome do modelo', onMudar: function (v) { p.onOp({ nomeModelo: v }); } })) : null) : null);
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: 'Rever a leitura' + (p.pos ? ' · ' + p.pos : ''), onVoltar: p.onDescartar }),
    tbH('div', { style: { display: estreito ? 'block' : 'grid', gridTemplateColumns: estreito ? undefined : 'minmax(280px, 0.9fr) minmax(0, 1.4fr)', gap: 16, padding: 12, paddingBottom: 110, alignItems: 'start' } },
      tbH('div', { style: estreito ? { maxHeight: '38vh', overflow: 'auto', marginBottom: 12, border: tbBorda(), borderRadius: 12, padding: 8, background: T.surface } : { position: 'sticky', top: 70, maxHeight: 'calc(100vh - 90px)', overflow: 'auto' } }, tbH(TbOriginal, { leit: L })),
      painel),
    tbH('div', { className: 'tb-no-print', style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, background: T.bg, borderTop: tbBorda(), padding: '10px 12px', display: 'flex', gap: 8, flexWrap: 'wrap' } },
      L.fase === 'selecao-feita' ? tbH(TbBtn, { onClick: p.onVoltarSelecao }, '↩ Folha/intervalo') : null,
      tbH(TbBtn, { onClick: p.onDescartar, style: { flex: 1 } }, 'Descartar'),
      tbH(TbBtn, { tipo: 'primario', disabled: !tabs.length || !!p.ocupado, onClick: p.onCriar, style: { flex: 2 } }, p.ocupado ? 'A criar…' : (p.destino === 'aberta' ? '＋ Acrescentar à folha aberta' : '✔ Criar folha'))));
}
function TbEntrada(p) {
  var en = p.entrada;
  if (en.fase === 'a-ler') {
    return tbH('div', null, tbH(TbBarraTopo, { titulo: 'A ler…', onVoltar: p.onCancelar }),
      tbH('div', { role: 'status', style: { padding: 24, textAlign: 'center' } },
        tbH('div', { style: { fontSize: 40 } }, '⏳'), tbH('div', { style: { fontSize: 18, fontWeight: 900, margin: '8px 0 14px' } }, en.progresso || 'A ler o ficheiro…'),
        en.fila.length > 1 ? tbH('div', { style: { color: T.muted, fontWeight: 700, marginBottom: 12 } }, 'Ficheiro ' + (en.i + 1) + ' de ' + en.fila.length) : null,
        tbH(TbBtn, { onClick: p.onCancelar }, 'Cancelar')));
  }
  if (en.fase === 'selecao') return tbH(TbSelecaoExcel, { leit: en.leit, erro: en.erro, onFolha: p.onFolha, onSeparar: p.onSepararZonas, onContinuar: p.onContinuarSelecao, onDescartar: p.onDescartar });
  return tbH(TbRevisao, { leit: en.leit, op: en.opcoes, modelos: p.modelos, larg: p.larg, destino: en.destino, ocupado: p.ocupado, pos: en.fila.length > 1 ? (en.i + 1) + ' de ' + en.fila.length : '',
    onTabela: p.onTabela, onRemoverTabela: p.onRemoverTabela, onMoverTabela: p.onMoverTabela, onJuntar: p.onJuntar, onSeparar: p.onSepararTabela, onOp: p.onOp, onAviso: p.onAviso,
    onCriar: p.onCriar, onDescartar: p.onDescartar, onVoltarSelecao: p.onVoltarSelecao });
}

// ── interface: peças base ──────────────────────────────────────────────────
function tbEscuro() { return T.bg === T_DARK.bg; }
function tbBorda() { return '2px solid ' + (tbEscuro() ? '#5B5B70' : '#4A3F2E'); }
function tbEstiloInput() {
  return { width: '100%', boxSizing: 'border-box', padding: '10px 12px', fontSize: 16, fontFamily: 'inherit', background: T.surface2, color: T.text, border: tbBorda(), borderRadius: 10, outline: 'none' };
}
function TbBtn(p) {
  var tipo = p.tipo || 'sec';
  var cores = {
    primario: { background: TB_ACENTO, color: TB_ACENTO_TXT, border: '2px solid ' + TB_ACENTO },
    perigo: { background: T.red, color: '#fff', border: '2px solid ' + T.red },
    sec: { background: T.surface2, color: T.text, border: tbBorda() },
    fantasma: { background: 'transparent', color: T.text, border: '2px solid transparent' }
  }[tipo];
  return tbH('button', {
    type: 'button', onClick: p.onClick, disabled: p.disabled, title: p.title, 'aria-label': p.rot,
    style: Object.assign({ minHeight: p.pequeno ? 34 : 46, padding: p.pequeno ? '4px 10px' : '8px 16px', borderRadius: 12, fontSize: p.pequeno ? 14 : 16, fontWeight: 800, fontFamily: 'inherit', cursor: p.disabled ? 'not-allowed' : 'pointer', opacity: p.disabled ? 0.45 : 1 }, cores, p.style || {})
  }, p.children);
}
function TbChip(p) {
  return tbH('span', { style: Object.assign({ display: 'inline-block', padding: '3px 9px', borderRadius: 999, fontSize: 13, fontWeight: 800, background: p.fundo || T.surface2, color: p.cor || T.text, border: p.fundo ? 'none' : tbBorda() }, p.style || {}) }, p.children);
}
function TbInput(p) {
  return tbH('input', {
    type: p.tipo || 'text', value: p.valor == null ? '' : p.valor, maxLength: p.max, placeholder: p.placeholder || '', autoComplete: 'off', autoCorrect: 'off',
    list: p.lista, disabled: p.disabled, 'aria-label': p.rot || p.placeholder || '', onPaste: p.onPegar, 'data-tb-cel': p.celula ? '1' : undefined,
    onChange: function (e) { p.onMudar(e.target.value); }, style: Object.assign(tbEstiloInput(), p.style || {})
  });
}
function TbTextarea(p) {
  return tbH('textarea', {
    value: p.valor == null ? '' : p.valor, rows: p.linhas || 4, placeholder: p.placeholder || '', autoComplete: 'off', 'aria-label': p.rot || p.placeholder || '',
    onPaste: p.onPegar, 'data-tb-cel': p.celula ? '1' : undefined,
    onChange: function (e) { p.onMudar(e.target.value); }, style: Object.assign(tbEstiloInput(), { resize: 'vertical' }, p.style || {})
  });
}
function TbRotulo(p) { return tbH('label', { style: { display: 'block', fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 4 } }, p.texto); }
function TbSeg(p) {
  return tbH('div', { style: { display: 'flex', gap: 6 } }, p.opcoes.map(function (o) {
    var ativo = o.v === p.valor;
    return tbH('button', {
      key: o.v, type: 'button', onClick: function () { p.onMudar(o.v); }, 'aria-pressed': ativo,
      style: { flex: 1, minHeight: 44, borderRadius: 10, fontSize: 15, fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer', background: ativo ? TB_ACENTO : T.surface2, color: ativo ? TB_ACENTO_TXT : T.text, border: ativo ? '2px solid ' + TB_ACENTO : tbBorda() }
    }, o.rot);
  }));
}
function TbEstilos() {
  return tbH('style', null,
    '.tb-app input:focus,.tb-app textarea:focus,.tb-app select:focus,.tb-app button:focus-visible{outline:3px solid ' + TB_ACENTO + ' !important;outline-offset:1px}' +
    '.tb-app *{box-sizing:border-box}' +
    '@media print{.tb-no-print{display:none !important}}');
}
function TbAviso(p) {
  if (!p.aviso) return null;
  var erro = p.aviso.tipo === 'erro';
  var fundo = erro ? T.red : (p.aviso.tipo === 'ok' ? T.green : TB_ACENTO);
  return tbH('div', { className: 'tb-no-print', role: erro ? 'alert' : 'status', style: { position: 'fixed', top: 8, left: 8, right: 8, zIndex: 2000, background: fundo, color: erro || p.aviso.tipo === 'ok' ? '#fff' : TB_ACENTO_TXT, borderRadius: 12, padding: '12px 14px', fontWeight: 800, fontSize: 15, display: 'flex', gap: 10, alignItems: 'flex-start', boxShadow: '0 6px 24px rgba(0,0,0,.4)', border: '2px solid rgba(255,255,255,.5)' } },
    tbH('div', { style: { flex: 1, whiteSpace: 'pre-wrap' } }, p.aviso.texto),
    tbH('button', { type: 'button', onClick: p.onFechar, 'aria-label': 'Fechar aviso', style: { background: 'rgba(0,0,0,.25)', color: 'inherit', border: 'none', borderRadius: 8, fontSize: 18, fontWeight: 900, width: 34, height: 34, cursor: 'pointer' } }, '✕'));
}
// Diálogo genérico: campos opcionais (date | text | checkbox) e botões. Os botões recebem os valores.
function TbDialogo(p) {
  var _v = React.useState(function () { var o = {}; (p.campos || []).forEach(function (c) { o[c.k] = c.valor == null ? '' : c.valor; }); return o; });
  var v = _v[0], setV = _v[1];
  var invalido = (p.campos || []).some(function (c) {
    if (c.tipo === 'date') return !tbDataValida(v[c.k]);
    if (c.tipo === 'text' && c.obrigatorio) return !String(v[c.k] || '').trim();
    return false;
  });
  return tbH('div', { className: 'tb-no-print', style: { position: 'fixed', inset: 0, zIndex: 1500, background: 'rgba(0,0,0,.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }, role: 'dialog', 'aria-modal': 'true' },
    tbH('div', { style: { background: T.surface, color: T.text, width: '100%', maxWidth: 460, borderRadius: 16, border: tbBorda(), padding: 18, maxHeight: '90vh', overflowY: 'auto' } },
      tbH('div', { style: { fontSize: 20, fontWeight: 900, marginBottom: 8 } }, p.titulo),
      p.texto ? tbH('div', { style: { fontSize: 16, marginBottom: 12, lineHeight: 1.4 } }, p.texto) : null,
      (p.campos || []).map(function (c) {
        return tbH('div', { key: c.k, style: { marginBottom: 12 } },
          c.tipo === 'checkbox'
            ? tbH('label', { style: { display: 'flex', gap: 10, alignItems: 'center', fontSize: 16, fontWeight: 700 } },
              tbH('input', { type: 'checkbox', checked: !!v[c.k], onChange: function (e) { var n = Object.assign({}, v); n[c.k] = e.target.checked; setV(n); }, style: { width: 24, height: 24 } }), c.rot)
            : tbH('div', null, tbH(TbRotulo, { texto: c.rot }),
              tbH(TbInput, { tipo: c.tipo === 'date' ? 'date' : 'text', valor: v[c.k], max: c.max, rot: c.rot, onMudar: function (x) { var n = Object.assign({}, v); n[c.k] = x; setV(n); } })));
      }),
      tbH('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 } }, p.botoes.map(function (b, i) {
        return tbH(TbBtn, { key: i, tipo: b.tipo || 'sec', disabled: b.exigeValido && invalido, onClick: function () { b.fn(v); } }, b.rot);
      }))));
}

// ── a folha A4 (o que se vê, o que se imprime e a miniatura são o mesmo componente) ──
var TbUrlsCtx = React.createContext({});      // caminho da imagem → URL assinado (preenchido pela app)
function TbBlocoFolha(p) {
  var b = p.bloco, urls = React.useContext(TbUrlsCtx);
  if (b.tipo === 'tabela') {
    var soma = 0; b.cols.forEach(function (c) { soma += tbLarg(c.w); });
    var cel = { border: '1px solid #000', padding: '4px 6px', fontSize: 13, lineHeight: 1.3, textAlign: 'left', verticalAlign: 'top', wordBreak: 'break-word', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' };
    return tbH('div', { style: { marginBottom: 14 } },
      b.titulo ? tbH('div', { style: { fontWeight: 800, fontSize: 14, marginBottom: 4 } }, b.titulo) : null,
      tbH('table', { style: { width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' } },
        tbH('colgroup', null, b.cols.map(function (c) { return tbH('col', { key: c.id, style: { width: (tbLarg(c.w) / soma * 100) + '%' } }); })),
        tbH('thead', null, tbH('tr', null, b.cols.map(function (c) { return tbH('th', { key: c.id, style: Object.assign({}, cel, { background: '#E5E7EB', fontWeight: 800 }) }, c.n || ' '); }))),
        tbH('tbody', null, b.rows.map(function (r) { return tbH('tr', { key: r.id }, r.c.map(function (x, i) { return tbH('td', { key: b.cols[i].id, style: Object.assign({}, cel, { height: 22 }) }, x || ' '); })); }))));
  }
  if (b.tipo === 'texto') {
    return tbH('div', { style: { marginBottom: 14, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: b.tam === 'g' ? 20 : (b.tam === 'p' ? 11 : 14), fontWeight: b.neg ? 800 : 400, lineHeight: 1.35 } }, b.texto);
  }
  if (b.tipo === 'imagem') {
    var url = urls[b.path];
    var estilo = { display: 'block', width: tbLargImg(b.larg) + '%', aspectRatio: (b.w && b.h) ? b.w + ' / ' + b.h : '4 / 3', margin: b.centrar ? '0 auto' : 0, background: '#EEE' };
    return tbH('div', { style: { marginBottom: 14 } },
      (p.semImagens || !url)
        ? tbH('div', Object.assign({ style: Object.assign({}, estilo, { border: '1px solid #BBB', color: '#777', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }) }, p.semImagens ? {} : { 'data-img-pendente': '1' }), p.semImagens ? '🖼' : 'A carregar imagem…')
        : tbH('img', { src: url, alt: '', style: estilo }));
  }
  return tbH('div', { style: { marginBottom: 14, padding: 8, border: '1px dashed #888', color: '#555', fontSize: 12 } }, '[bloco «' + b.tipo + '» ainda não suportado nesta versão]');
}
function TbFolha(p) {
  var d = p.dados;
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  var ref = React.useRef(null);
  var _e = React.useState(1); var esc = _e[0], setEsc = _e[1];
  // Se o conteúdo for mais alto que a folha, reduz-se (centrado) para caber numa só página.
  React.useLayoutEffect(function () {
    var el = ref.current; if (!el) return;
    var h = el.offsetHeight, disp = pg.h - 2 * TB_PAD;
    var s = h > disp ? Math.max(0.2, disp / h) : 1;
    s = Math.round(s * 1000) / 1000;
    if (Math.abs(s - esc) > 0.001) setEsc(s);
  });
  var w = tbSemanaIso(d.data_doc);
  return tbH('div', { className: 'tb-folha', style: { width: pg.w, height: pg.h, background: '#fff', color: '#000', position: 'relative', overflow: 'hidden', boxSizing: 'border-box', fontFamily: 'Arial, Helvetica, sans-serif', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } },
    tbH('div', { ref: ref, style: { position: 'absolute', left: TB_PAD, top: TB_PAD, width: pg.w - 2 * TB_PAD, transformOrigin: 'top center', transform: esc < 1 ? 'scale(' + esc + ')' : 'none' } },
      tbH('div', { style: { borderBottom: '3px solid #000', paddingBottom: 6, marginBottom: 12 } },
        tbH('div', { style: { fontSize: 24, fontWeight: 900, lineHeight: 1.15, wordBreak: 'break-word' } }, d.titulo || ' '),
        tbH('div', { style: { fontSize: 13, marginTop: 4, fontWeight: 700 } },
          w ? tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + ' · KW ' + w.semana + '/' + w.ano : '',
          d.etiqueta ? '  ·  ' + d.etiqueta : '')),
      d.blocos.map(function (b) { return tbH(TbBlocoFolha, { key: b.id, bloco: b, semImagens: p.semImagens }); })),
    esc < 0.999 && !p.semAviso ? tbH('div', { className: 'tb-no-print', style: { position: 'absolute', right: 8, bottom: 8, background: '#B45309', color: '#fff', padding: '4px 8px', fontSize: 12, fontWeight: 800 } }, 'Reduzido a ' + Math.round(esc * 100) + '% para caber numa página') : null);
}
// Folha reduzida (pré-visualização / miniatura): cabe numa caixa largura×altura (altura opcional).
function TbFolhaMini(p) {
  var pg = TB_PAGE[p.dados.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  var s = p.altura ? Math.min(p.largura / pg.w, p.altura / pg.h) : p.largura / pg.w;
  var caixaH = p.altura || pg.h * s;
  return tbH('div', { style: { width: p.largura, height: caixaH, display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.surface2, border: tbBorda(), flexShrink: 0, overflow: 'hidden' } },
    tbH('div', { style: { width: pg.w * s, height: pg.h * s, position: 'relative', overflow: 'hidden', flexShrink: 0, background: '#fff' } },
      tbH('div', { style: { position: 'absolute', left: 0, top: 0, width: pg.w, height: pg.h, transform: 'scale(' + s + ')', transformOrigin: '0 0' } },
        tbH(TbFolha, { dados: p.dados, semAviso: p.semAviso, semImagens: p.semImagens }))));
}

// ── editores de bloco ──────────────────────────────────────────────────────
function TbCaixaBloco(p) {
  return tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
    tbH('div', { style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' } },
      tbH('div', { style: { fontWeight: 900, fontSize: 16, flex: 1, minWidth: 90 } }, p.titulo),
      tbH(TbBtn, { pequeno: true, rot: 'Subir bloco', disabled: p.primeiro, onClick: function () { p.onMover(-1); } }, '▲'),
      tbH(TbBtn, { pequeno: true, rot: 'Descer bloco', disabled: p.ultimo, onClick: function () { p.onMover(1); } }, '▼'),
      tbH(TbBtn, { pequeno: true, tipo: 'perigo', rot: 'Remover bloco', onClick: p.onRemover }, '✕ Remover')),
    p.children);
}
function TbEditorTabela(p) {
  var b = p.bloco, on = p.onChange, duv = b.duv || {};
  var amarelo = { background: '#FDE047', color: '#1a1a1a', borderColor: '#CA8A04' };      // célula duvidosa (leitura de print)
  var duvC = function (rid, cid) { return duv[rid] && duv[rid][cid] ? amarelo : {}; };
  // Ctrl+V de células do Excel / tabela do Word: pergunta se substitui ou acrescenta. Uma só célula cola-se normalmente.
  var pegar = function (e) {
    var r = tbLerClipboardTabela(e.clipboardData);
    if (!r) return;
    e.preventDefault(); e.nativeEvent.__tbTabela = true;
    p.aoColarTabela(r);
  };
  return tbH(TbCaixaBloco, { titulo: '▦ Tabela', primeiro: p.primeiro, ultimo: p.ultimo, onMover: p.onMover, onRemover: p.onRemover },
    tbH('div', { style: { marginBottom: 10 } }, tbH(TbInput, { valor: b.titulo, max: 120, placeholder: 'Título da tabela (opcional)', onMudar: function (v) { on(Object.assign({}, b, { titulo: v })); } })),
    tbH('div', { style: { overflowX: 'auto', paddingBottom: 6 } },
      tbH('table', { style: { borderCollapse: 'separate', borderSpacing: 4 } },
        tbH('thead', null, tbH('tr', null,
          tbH('th', { style: { width: 44 } }),
          b.cols.map(function (c, ci) {
            return tbH('th', { key: c.id, style: { minWidth: 150, verticalAlign: 'top', textAlign: 'left' } },
              tbH(TbInput, { valor: c.n, max: 80, rot: 'Cabeçalho da coluna ' + (ci + 1), placeholder: 'Cabeçalho', onPegar: pegar, celula: true, style: Object.assign({ fontWeight: 800 }, duvC('_cab', c.id)), onMudar: function (v) { on(tbLimpaDuv(tbTabCab(b, ci, v), '_cab', c.id)); } }),
              tbH('div', { style: { display: 'flex', gap: 3, marginTop: 4, flexWrap: 'wrap' } },
                tbH(TbBtn, { pequeno: true, rot: 'Coluna para a esquerda', disabled: ci === 0, onClick: function () { on(tbTabMoverColuna(b, ci, -1)); } }, '◀'),
                tbH(TbBtn, { pequeno: true, rot: 'Coluna para a direita', disabled: ci === b.cols.length - 1, onClick: function () { on(tbTabMoverColuna(b, ci, 1)); } }, '▶'),
                tbH(TbBtn, { pequeno: true, rot: 'Estreitar coluna', disabled: c.w <= 1, onClick: function () { on(tbTabLarg(b, ci, -1)); } }, '−'),
                tbH('span', { title: 'Largura relativa da coluna', style: { alignSelf: 'center', fontWeight: 800, fontSize: 13, minWidth: 22, textAlign: 'center' } }, c.w),
                tbH(TbBtn, { pequeno: true, rot: 'Alargar coluna', disabled: c.w >= 8, onClick: function () { on(tbTabLarg(b, ci, 1)); } }, '+'),
                tbH(TbBtn, { pequeno: true, tipo: 'perigo', rot: 'Remover coluna', disabled: b.cols.length <= 1, onClick: function () { on(tbTabRemColuna(b, ci)); } }, '✕')));
          }))),
        tbH('tbody', null, b.rows.map(function (r, ri) {
          return tbH('tr', { key: r.id },
            tbH('td', { style: { verticalAlign: 'top' } },
              tbH('div', { style: { display: 'flex', flexDirection: 'column', gap: 3 } },
                tbH(TbBtn, { pequeno: true, rot: 'Linha para cima', disabled: ri === 0, onClick: function () { on(tbTabMoverLinha(b, ri, -1)); } }, '▲'),
                tbH(TbBtn, { pequeno: true, rot: 'Linha para baixo', disabled: ri === b.rows.length - 1, onClick: function () { on(tbTabMoverLinha(b, ri, 1)); } }, '▼'),
                tbH(TbBtn, { pequeno: true, tipo: 'perigo', rot: 'Remover linha', onClick: function () { on(tbTabRemLinha(b, ri)); } }, '✕'),
                p.aoSepararLinha && ri > 0 ? tbH(TbBtn, { pequeno: true, rot: 'Separar a tabela a partir desta linha', onClick: function () { p.aoSepararLinha(ri); } }, '✂') : null)),
            r.c.map(function (x, ci) {
              return tbH('td', { key: b.cols[ci].id, style: { verticalAlign: 'top' } },
                tbH(TbTextarea, { valor: x, linhas: Math.max(1, String(x).split('\n').length), rot: 'Linha ' + (ri + 1) + ', ' + (b.cols[ci].n || 'coluna ' + (ci + 1)), onPegar: pegar, celula: true, style: Object.assign({ resize: 'none', overflow: 'hidden', minHeight: 44 }, duvC(r.id, b.cols[ci].id)), onMudar: function (v) { on(tbLimpaDuv(tbTabCel(b, ri, ci, v), r.id, b.cols[ci].id)); } }));
            }));
        })))),
    tbH('div', { style: { display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' } },
      tbH(TbBtn, { onClick: function () { on(tbTabAddLinha(b)); } }, '+ Linha'),
      tbH(TbBtn, { onClick: function () { on(tbTabAddColuna(b)); } }, '+ Coluna'),
      p.extrasTabela));
}
function TbEditorTexto(p) {
  var b = p.bloco, on = p.onChange;
  return tbH(TbCaixaBloco, { titulo: '¶ Texto', primeiro: p.primeiro, ultimo: p.ultimo, onMover: p.onMover, onRemover: p.onRemover },
    tbH(TbTextarea, { valor: b.texto, linhas: 4, placeholder: 'Escreve o texto', onMudar: function (v) { on(Object.assign({}, b, { texto: v })); } }),
    tbH('div', { style: { display: 'flex', gap: 10, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('div', { style: { flex: 1, minWidth: 200 } }, tbH(TbSeg, { valor: b.tam, opcoes: [{ v: 'p', rot: 'Pequeno' }, { v: 'm', rot: 'Normal' }, { v: 'g', rot: 'Grande' }], onMudar: function (v) { on(Object.assign({}, b, { tam: v })); } })),
      tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800, fontSize: 15 } },
        tbH('input', { type: 'checkbox', checked: !!b.neg, onChange: function (e) { on(Object.assign({}, b, { neg: e.target.checked })); }, style: { width: 22, height: 22 } }), 'Negrito')));
}
function TbEditorOutro(p) {
  return tbH(TbCaixaBloco, { titulo: 'Bloco «' + p.bloco.tipo + '»', primeiro: p.primeiro, ultimo: p.ultimo, onMover: p.onMover, onRemover: p.onRemover },
    tbH('div', { style: { color: T.muted, fontSize: 14 } }, 'Este tipo de bloco ainda não se edita nesta versão. Mantém-se na folha tal como está.'));
}
function TbEditorBlocos(p) {
  var blocos = p.blocos;
  return tbH('div', null,
    blocos.map(function (b, i) {
      var comum = { key: b.id, bloco: b, primeiro: i === 0, ultimo: i === blocos.length - 1,
        onMover: function (d) { p.onChange(tbMover(blocos, i, d)); }, onRemover: function () { p.onRemover(i); },
        onChange: function (nb) { p.onChange(tbSubst(blocos, i, nb)); }, aoEditarImagem: p.aoEditarImagem, aoColarTabela: function (r) { p.aoColarTabela(b.id, r); } };
      return b.tipo === 'tabela' ? tbH(TbEditorTabela, comum) : b.tipo === 'texto' ? tbH(TbEditorTexto, comum) : b.tipo === 'imagem' ? tbH(TbEditorImagem, comum) : tbH(TbEditorOutro, comum);
    }),
    tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
      tbH(TbBtn, { onClick: function () { p.onChange(blocos.concat([tbNovoBlocoTabela()])); } }, '+ Tabela'),
      tbH(TbBtn, { onClick: function () { p.onChange(blocos.concat([tbNovoBlocoTexto()])); } }, '+ Texto'),
      p.extras));
}

function TbEditorImagem(p) {
  var b = p.bloco, on = p.onChange, url = React.useContext(TbUrlsCtx)[b.path];
  return tbH(TbCaixaBloco, { titulo: '🖼 Imagem', primeiro: p.primeiro, ultimo: p.ultimo, onMover: p.onMover, onRemover: p.onRemover },
    tbH('div', { style: { textAlign: 'center', marginBottom: 10, background: T.surface2, borderRadius: 10, padding: 6, minHeight: 60 } },
      url ? tbH('img', { src: url, alt: 'Imagem da folha', style: { maxWidth: '100%', maxHeight: 240, objectFit: 'contain', background: '#fff' } })
        : tbH('div', { style: { color: T.muted, fontWeight: 700, padding: 18 } }, 'A carregar imagem…')),
    tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
      tbH(TbBtn, { onClick: function () { p.aoEditarImagem(b); } }, '🎨 Editar imagem'),
      tbH(TbBtn, { onClick: function () { on(Object.assign({}, b, { larg: 100 })); } }, '↔ Ajustar à largura do A4'),
      tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800, fontSize: 15, minHeight: 46 } },
        tbH('input', { type: 'checkbox', checked: !!b.centrar, onChange: function (e) { on(Object.assign({}, b, { centrar: e.target.checked })); }, style: { width: 22, height: 22 } }), 'Centrar')),
    tbH(TbRotulo, { texto: 'Largura na folha: ' + b.larg + '%' }),
    tbH('input', { type: 'range', min: 10, max: 100, step: 5, value: b.larg, 'aria-label': 'Largura da imagem na folha', onChange: function (e) { on(Object.assign({}, b, { larg: parseInt(e.target.value, 10) })); }, style: { width: '100%' } }));
}
function TbBotoesImagem(p) {
  var galeria = React.useRef(null), camara = React.useRef(null);
  var lido = function (e) { var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (fs.length) p.onFicheiros(fs); };
  return tbH('div', { style: { display: 'contents' } },
    tbH(TbBtn, { onClick: function () { galeria.current.click(); } }, '🖼 Imagem (galeria)'),
    tbH(TbBtn, { onClick: function () { camara.current.click(); } }, '📷 Câmara'),
    tbH(TbBtn, { onClick: p.onColar }, '📋 Colar'),
    tbH('input', { ref: galeria, type: 'file', accept: 'image/*', multiple: true, onChange: lido, 'aria-label': 'Escolher imagens da galeria', style: { display: 'none' } }),
    tbH('input', { ref: camara, type: 'file', accept: 'image/*', capture: 'environment', onChange: lido, 'aria-label': 'Tirar fotografia', style: { display: 'none' } }));
}
function TbSlider(p) {
  return tbH('div', { style: { marginBottom: 8 } },
    tbH(TbRotulo, { texto: p.rot + ': ' + p.valor + (p.unid || '') }),
    tbH('input', { type: 'range', min: p.min, max: p.max, step: 1, value: p.valor, 'aria-label': p.rot, onChange: function (e) { p.onMudar(parseInt(e.target.value, 10)); }, style: { width: '100%' } }));
}
// Editor de imagem em ecrã inteiro: parte SEMPRE da imagem guardada (já tratada) e guarda a versão nova, não o original.
function TbEditorImagemModal(p) {
  var _s = React.useState(null); var fonte = _s[0], setFonte = _s[1];
  var _o = React.useState({ rot: 0, corte: { e: 0, d: 0, t: 0, b: 0 }, brilho: 0, contraste: 0, pb: false }); var o = _o[0], setO = _o[1];
  var _er = React.useState(''); var erro = _er[0], setErro = _er[1];
  var _oc = React.useState(false); var ocupado = _oc[0], setOcupado = _oc[1];
  var tela = React.useRef(null);
  React.useEffect(function () {
    var vivo = true;
    tbCarregarBitmap(p.blob).then(function (im) { if (vivo) setFonte(im); }, function (e) { tbLog('abrir a imagem para editar', e); if (vivo) setErro('Não consegui abrir a imagem: ' + tbMsgErro(e)); });
    return function () { vivo = false; };
  }, []);
  var oStr = JSON.stringify(o);
  React.useEffect(function () {
    if (!fonte || !tela.current) return;
    var c = tbRenderEdicao(fonte.src, fonte.w, fonte.h, o, 640), t = tela.current;
    t.width = c.width; t.height = c.height; t.getContext('2d').drawImage(c, 0, 0);
  }, [fonte, oStr]);
  var corte = function (k, v) { setO(function (x) { var c = Object.assign({}, x.corte); c[k] = v; return Object.assign({}, x, { corte: c }); }); };
  var campo = function (k, v) { setO(function (x) { var n = Object.assign({}, x); n[k] = v; return n; }); };
  var guardar = function () {
    if (!fonte) return;
    setOcupado(true); setErro('');
    var c = tbRenderEdicao(fonte.src, fonte.w, fonte.h, o, TB_IMG_LADO);
    tbCanvasParaJpeg(c).then(function (r) {
      return Promise.resolve(p.onGuardar(r.blob, r.w, r.h)).then(function (ok) { if (!ok) setOcupado(false); });
    }).then(null, function (e) { tbLog('gerar a imagem tratada', e); setOcupado(false); setErro('Não consegui gerar a imagem: ' + tbMsgErro(e)); });
  };
  return tbH('div', { className: 'tb-no-print', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Editar imagem', style: { position: 'fixed', inset: 0, zIndex: 1600, background: T.bg, overflowY: 'auto', padding: 12 } },
    tbH('div', { style: { maxWidth: 720, margin: '0 auto' } },
      tbH('div', { style: { fontSize: 20, fontWeight: 900, marginBottom: 8 } }, '🎨 Editar imagem'),
      erro ? tbH('div', { role: 'alert', style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 8 } }, erro) : null,
      tbH('div', { style: { textAlign: 'center', background: T.surface2, borderRadius: 10, padding: 6, marginBottom: 10, minHeight: 80 } },
        fonte ? tbH('canvas', { ref: tela, 'aria-label': 'Pré-visualização da imagem', style: { maxWidth: '100%', maxHeight: '45vh', background: '#fff' } }) : tbH('div', { style: { padding: 24, fontWeight: 800 } }, erro ? '' : 'A abrir a imagem…')),
      tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
        tbH(TbBtn, { onClick: function () { campo('rot', (o.rot + 270) % 360); } }, '⟲ Rodar à esquerda'),
        tbH(TbBtn, { onClick: function () { campo('rot', (o.rot + 90) % 360); } }, '⟳ Rodar à direita'),
        tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800, fontSize: 15, minHeight: 46 } },
          tbH('input', { type: 'checkbox', checked: o.pb, onChange: function (e) { campo('pb', e.target.checked); }, style: { width: 22, height: 22 } }), 'Preto e branco'),
        tbH(TbBtn, { onClick: function () { setO({ rot: 0, corte: { e: 0, d: 0, t: 0, b: 0 }, brilho: 0, contraste: 0, pb: false }); } }, 'Repor')),
      tbH(TbSlider, { rot: 'Brilho', min: -100, max: 100, valor: o.brilho, onMudar: function (v) { campo('brilho', v); } }),
      tbH(TbSlider, { rot: 'Contraste', min: -100, max: 100, valor: o.contraste, onMudar: function (v) { campo('contraste', v); } }),
      tbH('div', { style: { fontWeight: 900, margin: '10px 0 4px' } }, '✂ Cortar'),
      tbH(TbSlider, { rot: 'Cortar à esquerda', min: 0, max: 45, valor: o.corte.e, unid: '%', onMudar: function (v) { corte('e', v); } }),
      tbH(TbSlider, { rot: 'Cortar à direita', min: 0, max: 45, valor: o.corte.d, unid: '%', onMudar: function (v) { corte('d', v); } }),
      tbH(TbSlider, { rot: 'Cortar em cima', min: 0, max: 45, valor: o.corte.t, unid: '%', onMudar: function (v) { corte('t', v); } }),
      tbH(TbSlider, { rot: 'Cortar em baixo', min: 0, max: 45, valor: o.corte.b, unid: '%', onMudar: function (v) { corte('b', v); } }),
      tbH('div', { style: { display: 'flex', gap: 8, marginTop: 12 } },
        tbH(TbBtn, { onClick: p.onCancelar, disabled: ocupado, style: { flex: 1 } }, 'Cancelar'),
        tbH(TbBtn, { tipo: 'primario', onClick: guardar, disabled: !fonte || ocupado, style: { flex: 2 } }, ocupado ? 'A guardar…' : '💾 Guardar imagem'))));
}

function tbUsaLargura() {
  var _l = React.useState(typeof window !== 'undefined' ? window.innerWidth : 800);
  React.useEffect(function () {
    var f = function () { _l[1](window.innerWidth); };
    window.addEventListener('resize', f);
    return function () { window.removeEventListener('resize', f); };
  }, []);
  return _l[0];
}

function TbBarraTopo(p) {
  return tbH('div', { className: 'tb-no-print', style: { position: 'sticky', top: 0, zIndex: 50, background: T.bg, borderBottom: tbBorda(), padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 } },
    tbH(TbBtn, { onClick: p.onVoltar, rot: 'Voltar' }, '←'),
    tbH('div', { style: { flex: 1, fontSize: 20, fontWeight: 900, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, p.titulo),
    p.direita || null);
}

// ── editor de folha / modelo ───────────────────────────────────────────────
function TbEditor(p) {
  var d = p.dados, modo = p.modo, estreito = p.larg < 1000;
  var _s = React.useState('editar'); var sep = _s[0], setSep = _s[1];
  var dirty = JSON.stringify(p.dados) !== p.orig;
  var larguraPrev = estreito ? Math.min(p.larg - 32, 760) : Math.min(560, Math.max(340, p.larg - 640));
  var dadosPrev = modo === 'd' ? d : { titulo: d.nome, data_doc: '', orientacao: d.orientacao, etiqueta: '', blocos: d.blocos };
  var estado = p.estadoDoc;
  var meta = tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
    modo === 'd'
      ? tbH('div', null,
        tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Título' }), tbH(TbInput, { valor: d.titulo, max: 200, rot: 'Título', placeholder: 'Ex.: Plano da semana', onMudar: function (v) { p.onDados({ titulo: v }); } })),
        tbH('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 } },
          tbH('div', { style: { flex: 1, minWidth: 150 } }, tbH(TbRotulo, { texto: 'Data da folha' }), tbH(TbInput, { tipo: 'date', valor: d.data_doc, rot: 'Data da folha', onMudar: function (v) { p.onDados({ data_doc: v }); } })),
          tbH('div', { style: { flex: 1, minWidth: 150 } }, tbH(TbRotulo, { texto: 'Imprimir até (opcional)' }), tbH(TbInput, { tipo: 'date', valor: d.imprimir_ate, rot: 'Imprimir até', onMudar: function (v) { p.onDados({ imprimir_ate: v }); } }))),
        tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Etiqueta' }),
          tbH(TbInput, { valor: d.etiqueta, max: 60, rot: 'Etiqueta', placeholder: 'Ex.: Trabalho', lista: 'tb-etiquetas', onMudar: function (v) { p.onDados({ etiqueta: v }); } }),
          tbH('datalist', { id: 'tb-etiquetas' }, p.etiquetas.map(function (e) { return tbH('option', { key: e, value: e }); }))))
      : tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Nome do modelo' }), tbH(TbInput, { valor: d.nome, max: 200, rot: 'Nome do modelo', placeholder: 'Ex.: Horário semanal', onMudar: function (v) { p.onDados({ nome: v }); } })),
    tbH(TbRotulo, { texto: 'Orientação da folha' }),
    tbH(TbSeg, { valor: d.orientacao, opcoes: [{ v: 'vertical', rot: 'Vertical' }, { v: 'horizontal', rot: 'Horizontal' }], onMudar: function (v) { p.onDados({ orientacao: v }); } }));
  var acoes = tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
    modo === 'd' ? tbH(TbBtn, { onClick: p.onImprimir }, '🖨 Imprimir') : null,
    modo === 'd' ? tbH(TbBtn, { onClick: p.onModelo }, '📑 Guardar como modelo') : null,
    tbH(TbBtn, { disabled: p.nova, onClick: p.onDuplicar, title: p.nova ? 'Guarda primeiro' : '' }, '⧉ Duplicar'),
    tbH(TbBtn, { tipo: 'perigo', onClick: p.onApagar }, p.nova ? '🗑 Descartar' : '🗑 Apagar'));
  var zona = modo === 'd' ? tbH(TbZonaEntrada, { compacta: true, onFicheiros: p.onFicheiros }) : null;
  var form = tbH('div', { style: { flex: 1, minWidth: 0, maxWidth: estreito ? 'none' : 680 } },
    modo === 'd' && estado === 'alterada' ? tbH('div', { style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Alterada depois de impressa — volta a contar como por imprimir.') : null,
    p.recuperado ? tbH('div', { style: { background: TB_ACENTO, color: TB_ACENTO_TXT, borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Rascunho recuperado deste aparelho. Ainda não está guardado na base.') : null,
    meta, acoes, zona,
    tbH(TbEditorBlocos, { blocos: d.blocos, onChange: function (b) { p.onDados({ blocos: b }); }, onRemover: p.onRemoverBloco, aoEditarImagem: p.onEditarImagem, aoColarTabela: p.onColarTabela,
      extras: modo === 'd' ? tbH(TbBotoesImagem, { onFicheiros: p.onFicheirosImagem, onColar: p.onColarImagem }) : null }));
  var previa = tbH('div', { style: { flexShrink: 0, width: larguraPrev, position: estreito ? 'static' : 'sticky', top: 70, alignSelf: 'flex-start' } },
    tbH('div', { style: { fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', marginBottom: 6 } }, 'Pré-visualização A4 ' + (d.orientacao === 'horizontal' ? 'horizontal' : 'vertical')),
    tbH(TbFolhaMini, { dados: dadosPrev, largura: larguraPrev }));
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: modo === 'd' ? (p.nova ? 'Nova folha' : 'Editar folha') : (p.nova ? 'Novo modelo' : 'Editar modelo'), onVoltar: p.onVoltar }),
    estreito ? tbH('div', { className: 'tb-no-print', style: { padding: '10px 12px 0' } }, tbH(TbSeg, { valor: sep, opcoes: [{ v: 'editar', rot: '✏️ Editar' }, { v: 'previa', rot: '👁 Pré-visualizar' }], onMudar: setSep })) : null,
    tbH('div', { style: { display: 'flex', gap: 16, padding: 12, alignItems: 'flex-start', justifyContent: 'center', paddingBottom: 110 } },
      (!estreito || sep === 'editar') ? form : null,
      (!estreito || sep === 'previa') ? previa : null),
    tbH('div', { className: 'tb-no-print', style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, background: T.bg, borderTop: tbBorda(), padding: '10px 12px', display: 'flex', gap: 10, alignItems: 'center' } },
      tbH('div', { style: { flex: 1, fontSize: 14, fontWeight: 800, color: dirty || p.nova ? T.orange : T.green } },
        p.nova ? 'Ainda não guardada' : dirty ? 'Alterações por guardar' : (p.guardadoEm ? 'Guardado às ' + tbPad(p.guardadoEm.getHours()) + ':' + tbPad(p.guardadoEm.getMinutes()) : 'Sem alterações')),
      tbH(TbBtn, { tipo: 'primario', disabled: !(dirty || p.nova) || !!p.ocupado, onClick: p.onGuardar, style: { minWidth: 140 } }, p.ocupado ? 'A guardar…' : '💾 Guardar')));
}

// ── cartão de folha, listas e ecrãs ────────────────────────────────────────
function TbEstadoChip(p) {
  var e = tbEstado(p.doc);
  if (e === 'impresso') return tbH(TbChip, { fundo: T.green, cor: '#fff' }, '✓ Impresso');
  if (e === 'alterada') return tbH(TbChip, { fundo: T.red, cor: '#fff' }, 'Alterada depois de impressa');
  return tbH(TbChip, { fundo: T.orange, cor: '#fff' }, 'Por imprimir');
}
function TbCartao(p) {
  var d = p.doc, w = tbSemanaIso(d.data_doc), a = p.acoes;
  var atrasada = d.imprimir_ate && tbPorImprimir(d) && d.imprimir_ate < tbHoje();
  return tbH('div', { 'data-doc': d.id, style: { display: 'flex', gap: 10, background: T.surface, border: tbBorda(), borderRadius: 14, padding: 10, marginBottom: 10 } },
    tbH('label', { style: { display: 'flex', alignItems: 'flex-start', paddingTop: 2 }, title: 'Marcar para a fila de impressão' },
      tbH('input', { type: 'checkbox', checked: !!p.marcada, onChange: function (e) { p.onMarcar(d.id, e.target.checked); }, 'aria-label': 'Marcar «' + (d.titulo || 'Sem título') + '» para imprimir', style: { width: 26, height: 26 } })),
    tbH('div', { onClick: function () { a.abrir(d); }, style: { cursor: 'pointer' } }, tbH(TbFolhaMini, { dados: tbDadosFolha(d), largura: 76, altura: 106, semAviso: true, semImagens: true })),
    tbH('div', { style: { flex: 1, minWidth: 0 } },
      tbH('div', { onClick: function () { a.abrir(d); }, style: { fontSize: 17, fontWeight: 900, cursor: 'pointer', wordBreak: 'break-word' } }, d.titulo || 'Sem título'),
      tbH('div', { style: { fontSize: 14, color: T.muted, fontWeight: 700, margin: '2px 0 6px' } }, tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + (w ? ' · KW ' + w.semana + '/' + w.ano : '')),
      tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 } },
        tbH(TbEstadoChip, { doc: d }),
        d.etiqueta ? tbH(TbChip, null, '🏷 ' + d.etiqueta) : null,
        d.imprimir_ate ? tbH(TbChip, atrasada ? { fundo: T.red, cor: '#fff' } : null, (atrasada ? 'Atrasada · ' : '') + 'imprimir até ' + tbFmtCurto(d.imprimir_ate)) : null),
      tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
        tbH(TbBtn, { pequeno: true, onClick: function () { a.abrir(d); } }, '✏️ Editar'),
        tbH(TbBtn, { pequeno: true, onClick: function () { a.imprimir([d.id]); } }, '🖨 Imprimir'),
        tbH(TbBtn, { pequeno: true, onClick: function () { a.duplicar(d); } }, '⧉ Duplicar'),
        tbH(TbBtn, { pequeno: true, onClick: function () { a.data(d); } }, '📅 Data'),
        tbH(TbBtn, { pequeno: true, tipo: 'perigo', onClick: function () { a.apagar(d); } }, '🗑 Apagar'))));
}
function TbLista(p) {
  if (!p.docs.length) return tbH('div', { style: { color: T.muted, fontWeight: 700, padding: '10px 2px' } }, p.vazio || 'Nada aqui.');
  return tbH('div', null, p.docs.map(function (d) { return tbH(TbCartao, { key: d.id, doc: d, marcada: !!p.sel[d.id], onMarcar: p.onMarcar, acoes: p.acoes }); }));
}
function TbSecao(p) { return tbH('div', { style: { margin: '18px 0 8px', fontSize: 14, fontWeight: 900, color: T.muted, textTransform: 'uppercase', letterSpacing: '.05em' } }, p.titulo); }

function TbHome(p) {
  var porImprimir = p.docs.filter(tbPorImprimir);
  var semana = tbSemanaIso(tbHoje());
  var estaSemana = p.docs.filter(function (d) { var w = tbSemanaIso(d.data_doc); return w && w.chave === semana.chave; }).sort(tbOrdemRecente);
  var recentes = p.docs.slice().sort(function (a, b) { return a.editado < b.editado ? 1 : -1; }).slice(0, 6);
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: '📊 Carvalho Tabelas', onVoltar: p.onSair }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH(TbBtn, { tipo: 'primario', onClick: p.onNova, style: { width: '100%', minHeight: 62, fontSize: 20, marginBottom: 10 } }, '＋ Nova folha em branco'),
      tbH('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 } },
        tbH(TbBtn, { onClick: p.onDeModelo, style: { flex: 1, minWidth: 160 } }, '📑 Novo a partir de modelo'),
        tbH(TbBtn, { onClick: p.onRepetir, style: { flex: 1, minWidth: 160 } }, '↻ Repetir última')),
      tbH(TbZonaEntrada, { onFicheiros: p.onFicheiros }),
      tbH('button', { type: 'button', onClick: p.onPorImprimir, style: { width: '100%', minHeight: 58, borderRadius: 14, border: '2px solid ' + (porImprimir.length ? T.red : T.green), background: porImprimir.length ? T.red : T.surface, color: porImprimir.length ? '#fff' : T.green, fontSize: 20, fontWeight: 900, fontFamily: 'inherit', cursor: 'pointer', marginBottom: 6 } },
        porImprimir.length ? '🖨 ' + porImprimir.length + ' por imprimir' : '✓ Nada por imprimir'),
      p.rascunhos.length ? tbH('div', null, tbH(TbSecao, { titulo: 'Rascunhos por guardar (' + p.rascunhos.length + ')' }),
        p.rascunhos.map(function (r) {
          var t = r.obj.modo === 'd' ? (r.obj.dados.titulo || 'Sem título') : ('Modelo: ' + (r.obj.dados.nome || 'sem nome'));
          return tbH('div', { key: r.chave, style: { display: 'flex', gap: 8, alignItems: 'center', background: T.surface, border: '2px dashed ' + T.orange, borderRadius: 12, padding: 10, marginBottom: 8 } },
            tbH('div', { style: { flex: 1, minWidth: 0, fontWeight: 800 } }, t, tbH('div', { style: { fontSize: 13, color: T.muted } }, 'guardado neste aparelho às ' + tbFmtHora(r.obj.quando) + (r.obj.nova ? ' · nunca foi guardado na base' : ''))),
            tbH(TbBtn, { pequeno: true, onClick: function () { p.onAbrirRascunho(r); } }, 'Abrir'),
            tbH(TbBtn, { pequeno: true, tipo: 'perigo', onClick: function () { p.onDescartarRascunho(r); } }, 'Descartar'));
        })) : null,
      tbH(TbSecao, { titulo: 'Esta semana · ' + tbRotuloSemana(semana) }),
      tbH(TbLista, { docs: estaSemana, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes, vazio: 'Ainda não há folhas com data nesta semana.' }),
      tbH(TbSecao, { titulo: 'Últimas editadas' }),
      tbH(TbLista, { docs: recentes, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes, vazio: 'Ainda não criaste nenhuma folha.' }),
      tbH('div', { style: { display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' } },
        tbH(TbBtn, { onClick: p.onArquivo, style: { flex: 1, minWidth: 150 } }, '🗂 Arquivo'),
        tbH(TbBtn, { onClick: p.onModelos, style: { flex: 1, minWidth: 150 } }, '📑 Modelos'))));
}
function TbPorImprimir(p) {
  var lista = p.docs.filter(tbPorImprimir).sort(function (a, b) { return a.data_doc < b.data_doc ? -1 : 1; });
  var ids = lista.map(function (d) { return d.id; });
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: 'Por imprimir (' + lista.length + ')', onVoltar: p.onVoltar }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      lista.length ? tbH('div', { style: { display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' } },
        tbH(TbBtn, { tipo: 'primario', onClick: function () { p.onImprimir(ids); } }, '🖨 Imprimir todas'),
        tbH(TbBtn, { onClick: function () { p.onMarcarTodas(ids, true); } }, 'Marcar todas'),
        tbH(TbBtn, { onClick: function () { p.onMarcarTodas(ids, false); } }, 'Desmarcar')) : null,
      tbH(TbLista, { docs: lista, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes, vazio: '✓ Não há folhas por imprimir.' })));
}
function TbGrupo(p) {
  return tbH('div', { style: { marginLeft: p.nivel * 10, marginBottom: 8 } },
    tbH('button', { type: 'button', onClick: p.onAlterna, 'aria-expanded': p.aberto, style: { width: '100%', textAlign: 'left', minHeight: 46, padding: '8px 12px', background: p.nivel === 0 ? TB_ACENTO : T.surface2, color: p.nivel === 0 ? TB_ACENTO_TXT : T.text, border: p.nivel === 0 ? '2px solid ' + TB_ACENTO : tbBorda(), borderRadius: 12, fontSize: p.nivel === 0 ? 20 : 16, fontWeight: 900, fontFamily: 'inherit', cursor: 'pointer' } },
      (p.aberto ? '▾ ' : '▸ ') + p.rotulo),
    p.aberto ? tbH('div', { style: { marginTop: 8 } }, p.children) : null);
}
function TbArquivo(p) {
  var _t = React.useState(''); var texto = _t[0], setTexto = _t[1];
  var _e = React.useState(''); var etq = _e[0], setEtq = _e[1];
  var _s = React.useState(false); var so = _s[0], setSo = _s[1];
  var _a = React.useState({}); var abertos = _a[0], setAbertos = _a[1];
  var filtrado = tbFiltra(p.docs, texto, etq, so);
  var grupos = tbAgrupar(filtrado);
  var filtroAtivo = !!(texto.trim() || etq || so);
  var aberto = function (k, padrao) { return abertos[k] !== undefined ? abertos[k] : (filtroAtivo || padrao); };
  var alterna = function (k, padrao) { var n = Object.assign({}, abertos); n[k] = !aberto(k, padrao); setAbertos(n); };
  var etiquetas = tbEtiquetas(p.docs);
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: '🗂 Arquivo', onVoltar: p.onVoltar }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
        tbH('div', { style: { flex: 2, minWidth: 200 } }, tbH(TbInput, { valor: texto, rot: 'Pesquisar por título', placeholder: '🔎 Pesquisar por título', onMudar: setTexto })),
        tbH('select', { value: etq, onChange: function (e) { setEtq(e.target.value); }, 'aria-label': 'Filtrar por etiqueta', style: Object.assign(tbEstiloInput(), { flex: 1, minWidth: 140, width: 'auto' }) },
          tbH('option', { value: '' }, 'Todas as etiquetas'),
          etiquetas.map(function (e) { return tbH('option', { key: e, value: e }, e); })),
        tbH('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 16, minHeight: 46 } },
          tbH('input', { type: 'checkbox', checked: so, onChange: function (e) { setSo(e.target.checked); }, style: { width: 24, height: 24 } }), 'Só por imprimir')),
      !grupos.length ? tbH('div', { style: { color: T.muted, fontWeight: 700 } }, p.docs.length ? 'Nenhuma folha corresponde ao filtro.' : 'Ainda não há folhas.') : null,
      grupos.map(function (A, ai) {
        var ka = 'a' + A.ano;
        return tbH(TbGrupo, { key: ka, nivel: 0, rotulo: A.ano, aberto: aberto(ka, ai === 0), onAlterna: function () { alterna(ka, ai === 0); } },
          A.meses.map(function (M, mi) {
            var km = 'm' + A.ano + '-' + M.mes;
            return tbH(TbGrupo, { key: km, nivel: 1, rotulo: TB_MESES[+M.mes - 1], aberto: aberto(km, ai === 0 && mi === 0), onAlterna: function () { alterna(km, ai === 0 && mi === 0); } },
              M.semanas.map(function (S, si) {
                var ks = 's' + km + '-' + S.chave;
                var padrao = ai === 0 && mi === 0 && si === 0;
                return tbH(TbGrupo, { key: ks, nivel: 2, rotulo: tbRotuloSemana(S.info) + ' (' + S.docs.length + ')', aberto: aberto(ks, padrao), onAlterna: function () { alterna(ks, padrao); } },
                  tbH(TbLista, { docs: S.docs, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes }));
              }));
          }));
      })));
}
function TbModelos(p) {
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: '📑 Modelos', onVoltar: p.onVoltar, direita: tbH(TbBtn, { tipo: 'primario', onClick: p.onNovo }, '＋ Novo') }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH('div', { style: { color: T.muted, fontWeight: 700, marginBottom: 10 } }, 'Escolhe «Usar» para criar uma folha nova a partir de um modelo.'),
      !p.modelos.length ? tbH('div', { style: { color: T.muted, fontWeight: 700 } }, 'Ainda não há modelos. Cria um aqui, ou numa folha com «Guardar como modelo».') : null,
      p.modelos.map(function (m) {
        return tbH('div', { key: m.id, style: { display: 'flex', gap: 10, background: T.surface, border: tbBorda(), borderRadius: 14, padding: 10, marginBottom: 10 } },
          tbH(TbFolhaMini, { dados: { titulo: m.nome, data_doc: '', orientacao: m.orientacao, etiqueta: '', blocos: tbNormBlocos(m.blocos) }, largura: 76, altura: 106, semAviso: true, semImagens: true }),
          tbH('div', { style: { flex: 1, minWidth: 0 } },
            tbH('div', { style: { fontSize: 17, fontWeight: 900, wordBreak: 'break-word' } }, m.nome),
            tbH('div', { style: { fontSize: 14, color: T.muted, fontWeight: 700, marginBottom: 8 } }, m.orientacao === 'horizontal' ? 'A4 horizontal' : 'A4 vertical'),
            tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
              tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.onUsar(m); } }, 'Usar'),
              tbH(TbBtn, { pequeno: true, onClick: function () { p.onEditar(m); } }, '✏️ Editar'),
              tbH(TbBtn, { pequeno: true, onClick: function () { p.onDuplicar(m); } }, '⧉ Duplicar'),
              tbH(TbBtn, { pequeno: true, tipo: 'perigo', onClick: function () { p.onApagar(m); } }, '🗑 Apagar'))));
      })));
}
function TbBarraSel(p) {
  if (!p.n) return null;
  return tbH('div', { className: 'tb-no-print', style: { position: 'fixed', left: 8, right: 8, bottom: 8, zIndex: 70, background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 14, padding: 10, display: 'flex', gap: 8, alignItems: 'center', boxShadow: '0 6px 24px rgba(0,0,0,.4)' } },
    tbH('div', { style: { flex: 1, fontWeight: 900 } }, p.n + (p.n === 1 ? ' folha marcada' : ' folhas marcadas')),
    tbH(TbBtn, { tipo: 'primario', onClick: p.onImprimir }, '🖨 Imprimir'),
    tbH(TbBtn, { onClick: p.onLimpar }, 'Limpar'));
}

// ── impressão: uma folha por página; a fila agrupa por orientação (um @page por trabalho de impressão) ──
function TbImpressao(p) {
  var verticais = p.docs.filter(function (d) { return d.orientacao !== 'horizontal'; });
  var horizontais = p.docs.filter(function (d) { return d.orientacao === 'horizontal'; });
  var grupos = [];
  if (verticais.length) grupos.push({ or: 'vertical', rot: 'Verticais', docs: verticais });
  if (horizontais.length) grupos.push({ or: 'horizontal', rot: 'Horizontais', docs: horizontais });
  var _g = React.useState(grupos.length === 1 ? 0 : -1); var gi = _g[0], setGi = _g[1];
  var _z = React.useState(1); var zoom = _z[0], setZoom = _z[1];
  var _q = React.useState(false); var perg = _q[0], setPerg = _q[1];
  var iniciou = React.useRef(false);
  var g = gi >= 0 && gi < grupos.length ? grupos[gi] : null;
  var pg = TB_PAGE[g ? g.or : 'vertical'];
  React.useEffect(function () {
    var ajusta = function () { setZoom(Math.min(1, (window.innerWidth - 16) / pg.w)); };
    ajusta();
    window.addEventListener('resize', ajusta);
    var depois = function () { if (iniciou.current) { iniciou.current = false; setPerg(true); } };
    window.addEventListener('afterprint', depois);
    return function () { window.removeEventListener('resize', ajusta); window.removeEventListener('afterprint', depois); };
  }, [pg.w]);
  React.useEffect(function () {
    var original = document.title;
    if (g && g.docs.length === 1) document.title = 'Tabelas_' + (g.docs[0].data_doc || '') + '_' + String(g.docs[0].titulo || 'folha').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40);
    return function () { document.title = original; };
  }, [gi]);
  var temImagens = !!g && g.docs.some(function (d) { return tbCaminhosImagens(tbNormBlocos(d.blocos)).length > 0; });
  var raiz = React.useRef(null);
  var _io = React.useState(function () { return !p.docs.some(function (d) { return tbCaminhosImagens(tbNormBlocos(d.blocos)).length > 0; }); }); var imgsOk = _io[0], setImgsOk = _io[1];
  var _ie = React.useState(false); var imgsErro = _ie[0], setImgsErro = _ie[1];
  // Só se pode imprimir quando todas as imagens já carregaram (senão saíam folhas em branco).
  React.useEffect(function () {
    if (!temImagens) { setImgsOk(true); return; }
    setImgsOk(false); setImgsErro(false);
    var t0 = Date.now();
    var iv = setInterval(function () {
      var el = raiz.current; if (!el) return;
      var pendentes = el.querySelectorAll('[data-img-pendente]').length;
      var pronto = !pendentes && Array.prototype.every.call(el.querySelectorAll('img'), function (i) { return i.complete && i.naturalWidth > 0; });
      if (pronto) { setImgsOk(true); clearInterval(iv); }
      else if (Date.now() - t0 > 30000) { setImgsErro(true); clearInterval(iv); }
    }, 200);
    return function () { clearInterval(iv); };
  }, [gi, temImagens]);
  var imprimir = function () { iniciou.current = true; window.print(); };
  if (!grupos.length) return tbH('div', null, tbH(TbBarraTopo, { titulo: 'Imprimir', onVoltar: p.onFechar }), tbH('div', { style: { padding: 16, fontWeight: 800 } }, 'Não há folhas para imprimir.'));
  if (!g) {
    return tbH('div', null,
      tbH(TbBarraTopo, { titulo: 'Fila de impressão', onVoltar: p.onFechar }),
      tbH('div', { style: { padding: 12, maxWidth: 560, margin: '0 auto' } },
        tbH('div', { style: { fontWeight: 700, marginBottom: 12, lineHeight: 1.4 } }, 'A impressora só aceita uma orientação de cada vez. Imprime um grupo, marca-o como impresso, e depois o outro.'),
        grupos.map(function (x, i) {
          var feitas = x.docs.every(function (d) { return tbEstado(d) === 'impresso'; });
          return tbH('div', { key: x.or, 'data-grupo': x.or, style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 10 } },
            tbH('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, x.rot + ' (' + x.docs.length + ')', feitas ? tbH(TbChip, { fundo: T.green, cor: '#fff', style: { marginLeft: 8 } }, '✓ impressas') : null),
            tbH('div', { style: { color: T.muted, fontWeight: 700, marginBottom: 8 } }, x.docs.map(function (d) { return d.titulo || 'Sem título'; }).join(' · ')),
            tbH(TbBtn, { tipo: 'primario', onClick: function () { setGi(i); } }, 'Abrir para imprimir'));
        })));
  }
  var todasImpressas = g.docs.every(function (d) { return tbEstado(d) === 'impresso'; });
  return tbH('div', { ref: raiz, className: 'tb-impr', style: { background: '#94a3b8', minHeight: '100vh' } },
    tbH('style', null, '@media print{@page{size:A4 ' + (g.or === 'horizontal' ? 'landscape' : 'portrait') + ';margin:0}html,body{margin:0 !important;padding:0 !important;background:#fff !important}.tb-no-print{display:none !important}.tb-impr{background:#fff !important;min-height:0 !important}.tb-folhas{zoom:1 !important;padding:0 !important}.tb-pag{margin:0 !important;box-shadow:none !important;page-break-after:always;break-after:page}.tb-pag:last-child{page-break-after:auto;break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'),
    tbH('div', { className: 'tb-no-print', style: { position: 'sticky', top: 0, zIndex: 50, background: '#1e293b', color: '#fff', padding: '10px 12px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
      tbH(TbBtn, { rot: 'Voltar', onClick: function () { if (grupos.length > 1) setGi(-1); else p.onFechar(); } }, '←'),
      tbH('div', { style: { fontWeight: 900, flex: 1, minWidth: 120 } }, 'Imprimir · ' + g.docs.length + (g.docs.length === 1 ? ' folha' : ' folhas') + ' · ' + g.or),
      imgsErro ? tbH('span', { role: 'alert', style: { color: '#fecaca', fontWeight: 800 } }, 'Não consegui carregar todas as imagens') : (!imgsOk ? tbH('span', { style: { fontWeight: 800 } }, 'A carregar imagens…') : null),
      tbH(TbBtn, { tipo: 'primario', disabled: !imgsOk, onClick: imprimir }, '🖨 Imprimir'),
      tbH(TbBtn, { disabled: todasImpressas, onClick: function () { setPerg(true); } }, todasImpressas ? '✓ Marcadas' : '✓ Marcar como impresso')),
    tbH('div', { className: 'tb-folhas', style: { zoom: zoom, padding: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 } },
      g.docs.map(function (d) { return tbH('div', { key: d.id, className: 'tb-pag', style: { width: pg.w, height: pg.h, boxShadow: '0 4px 16px rgba(0,0,0,.4)', flexShrink: 0, overflow: 'hidden' } }, tbH(TbFolha, { dados: tbDadosFolha(d), semAviso: false })); })),
    perg ? tbH(TbDialogo, { titulo: 'Marcar como impresso?', texto: g.docs.length === 1 ? 'A folha «' + (g.docs[0].titulo || 'Sem título') + '» foi impressa?' : 'Marcar as ' + g.docs.length + ' folhas ' + g.or + 's como impressas?',
      botoes: [{ rot: 'Sim, marcar como impresso', tipo: 'primario', fn: function () { setPerg(false); p.onMarcar(g.docs.map(function (d) { return d.id; })); } }, { rot: 'Ainda não', tipo: 'sec', fn: function () { setPerg(false); } }] }) : null);
}

// ── a app ──────────────────────────────────────────────────────────────────
function TabelasApp(props) {
  var profile = props.profile, onBack = props.onBack;
  var db = window.supabaseClient;
  var owner = (profile && profile.member_id) || 'patricio';
  var larg = tbUsaLargura();
  var _d = React.useState([]); var docs = _d[0], setDocs = _d[1];
  var _m = React.useState([]); var modelos = _m[0], setModelos = _m[1];
  var _c = React.useState('a-carregar'); var carga = _c[0], setCarga = _c[1];
  var _ec = React.useState(''); var erroCarga = _ec[0], setErroCarga = _ec[1];
  var _e = React.useState('home'); var ecra = _e[0], setEcra = _e[1];
  var _ed = React.useState(null); var editor = _ed[0], setEditor = _ed[1];
  var _s = React.useState({}); var sel = _s[0], setSel = _s[1];
  var _a = React.useState(null); var aviso = _a[0], setAviso = _a[1];
  var _mo = React.useState(null); var modal = _mo[0], setModal = _mo[1];
  var _oc = React.useState(''); var ocupado = _oc[0], setOcupado = _oc[1];
  var _ii = React.useState([]); var imprIds = _ii[0], setImprIds = _ii[1];
  var _io = React.useState('home'); var imprVolta = _io[0], setImprVolta = _io[1];
  var _rv = React.useState(0); var rascVer = _rv[0], setRascVer = _rv[1];
  var editorRef = React.useRef(null); editorRef.current = editor;
  var docsRef = React.useRef(docs); docsRef.current = docs;
  var cargaRef = React.useRef(carga); cargaRef.current = carga;
  var ocupadoRef = React.useRef(''); ocupadoRef.current = ocupado;
  var avisouRasc = React.useRef(false);
  var uid = (profile && profile.id) || '';
  var _u = React.useState({}); var urlsMap = _u[0], setUrlsMap = _u[1];
  var urlsRef = React.useRef(urlsMap); urlsRef.current = urlsMap;
  var _ie = React.useState(null); var imgEd = _ie[0], setImgEd = _ie[1];
  var _en = React.useState(null); var entrada = _en[0], setEntrada = _en[1];
  var entradaRef = React.useRef(null); entradaRef.current = entrada;

  var mostrar = function (tipo, texto) { setAviso({ tipo: tipo, texto: texto }); };

  var carregar = function () {
    if (!db) { setCarga('erro'); setErroCarga('Sem ligação à base de dados.'); return; }
    tbCarregar(db, owner).then(function (rs) {
      var a = rs[0], b = rs[1];
      if (a.erro || b.erro) {
        var t = tbTextoErro('carregar as folhas', a.erro || b.erro, false);
        if (cargaRef.current !== 'ok') { setCarga('erro'); setErroCarga(t); } else { mostrar('erro', t); }
        return;
      }
      setDocs(a.data || []); setModelos(b.data || []); setCarga('ok'); setErroCarga('');
      if ((a.data || []).length >= 1000) mostrar('info', 'Só estou a mostrar as 1000 folhas mais recentes.');
    });
  };
  React.useEffect(function () { carregar(); }, []);
  React.useEffect(function () { return window.csAoVoltarRede(function () { carregar(); }); }, []);
  React.useEffect(function () {
    if (!aviso || aviso.tipo === 'erro') return;
    var t = setTimeout(function () { setAviso(null); }, 4500);
    return function () { clearTimeout(t); };
  }, [aviso]);

  var chaveRasc = function (modo, id) { return TB_RASC + modo + '_' + id; };
  // Rascunho local: grava a cada alteração; apaga quando o editor volta a ser igual ao que está guardado.
  var dadosStr = editor ? JSON.stringify(editor.dados) : '';
  React.useEffect(function () {
    if (!editor) return;
    var chave = chaveRasc(editor.modo, editor.id);
    if (dadosStr === editor.orig) { tbRascApagar(chave); return; }
    var ok = tbRascGravar(chave, { v: 1, modo: editor.modo, id: editor.id, nova: editor.nova, base: editor.base, dados: editor.dados, quando: new Date().toISOString() });
    if (!ok && !avisouRasc.current) { avisouRasc.current = true; mostrar('erro', 'Não consegui guardar o rascunho neste aparelho. Guarda a folha já.'); }
  }, [dadosStr, editor && editor.orig, editor && editor.id]);
  var editorSujo = !!editor && dadosStr !== editor.orig;
  React.useEffect(function () {
    if (!editorSujo) return;
    var f = function (e) { e.preventDefault(); e.returnValue = ''; return ''; };
    window.addEventListener('beforeunload', f);
    return function () { window.removeEventListener('beforeunload', f); };
  }, [editorSujo]);

  // URLs assinados só das imagens que se estão a ver (editor ou impressão); as miniaturas nunca descarregam imagens.
  var ctxUrls = {}; Object.keys(urlsMap).forEach(function (k) { ctxUrls[k] = urlsMap[k].url; });
  var caminhosPrecisos = [];
  if (ecra === 'editor' && editor && editor.modo === 'd') caminhosPrecisos = tbCaminhosImagens(editor.dados.blocos);
  else if (ecra === 'impressao') imprIds.forEach(function (id) { docs.forEach(function (x) { if (x.id === id) caminhosPrecisos = caminhosPrecisos.concat(tbCaminhosImagens(tbNormBlocos(x.blocos))); }); });
  var chavePrecisos = caminhosPrecisos.join('|');
  React.useEffect(function () {
    if (!db || !caminhosPrecisos.length) return;
    var agora = Date.now();
    var falta = caminhosPrecisos.filter(function (c) { var u = urlsRef.current[c]; return !u || u.ate < agora + 300000; });
    if (!falta.length) return;
    var vivo = true;
    tbAssinar(db, falta).then(function (r) {
      if (!vivo) return;
      if (r.erro) { mostrar('erro', tbTextoErro('abrir as imagens', r.erro, false)); return; }
      if (falta.some(function (c) { return !r.data[c]; })) mostrar('erro', 'Não consegui abrir uma ou mais imagens (já não existem?).');
      setUrlsMap(function (prev) { var n = Object.assign({}, prev); Object.keys(r.data).forEach(function (k) { n[k] = { url: r.data[k], ate: Date.now() + TB_URL_SEGUNDOS * 1000 }; }); return n; });
    });
    return function () { vivo = false; };
  }, [chavePrecisos, ecra]);
  // Entrada de ficheiros: arrastar, escolher e Ctrl+V. No ecrã inicial e no editor da folha.
  var entradaAtiva = (ecra === 'home' || (ecra === 'editor' && !!editor && editor.modo === 'd')) && !modal && !imgEd && carga === 'ok';
  React.useEffect(function () {      // largar um ficheiro fora da zona nunca pode abrir o ficheiro no navegador
    var sobre = function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault(); };
    window.addEventListener('dragover', sobre); window.addEventListener('drop', sobre);
    return function () { window.removeEventListener('dragover', sobre); window.removeEventListener('drop', sobre); };
  }, []);
  React.useEffect(function () {
    if (!entradaAtiva) return;
    var contexto = ecra === 'editor' ? 'editor' : 'home';
    var f = function (e) {
      if (e.__tbTabela) return;                                       // já tratado como tabela colada numa célula
      var dt = e.clipboardData, fs = Array.prototype.slice.call((dt && dt.files) || []);
      if (!fs.length) return;
      var t = e.target, emCampo = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
      if (emCampo && tbClipboardTemTexto(dt)) return;                 // texto (ex.: células do Excel, que também trazem imagem) cola-se no campo
      e.preventDefault(); tratarFicheiros(fs, contexto);
    };
    var larga = function (e) {
      if (e.__tbTratado || !e.dataTransfer) return;
      var fs = Array.prototype.slice.call(e.dataTransfer.files || []);
      if (fs.length) { e.preventDefault(); tratarFicheiros(fs, contexto); }
    };
    document.addEventListener('paste', f); window.addEventListener('drop', larga);
    return function () { document.removeEventListener('paste', f); window.removeEventListener('drop', larga); };
  }, [entradaAtiva, ecra]);

  var trocaNaLista = function (setter, row) {
    setter(function (prev) {
      var achou = false;
      var n = prev.map(function (x) { if (x.id === row.id) { achou = true; return row; } return x; });
      return achou ? n : [row].concat(n);
    });
  };
  var tiraDaLista = function (setter, id) { setter(function (prev) { return prev.filter(function (x) { return x.id !== id; }); }); };

  var novoEditor = function (modo, id, nova, base, dadosServidor, dadosAtuais, origem, recuperado) {
    return { modo: modo, id: id, nova: nova, base: base, dados: dadosAtuais, orig: JSON.stringify(dadosServidor), guardadoEm: null, origem: origem || 'home', recuperado: !!recuperado };
  };
  var abrirNovaFolha = function (dados, origem, idFixo) {
    var d = tbNormDados('d', dados);
    setEditor(novoEditor('d', idFixo || tbNovoId(), true, null, d, d, origem)); setEcra('editor');
  };
  var abrirNovoModelo = function (dados, origem) {
    var d = tbNormDados('m', dados);
    setEditor(novoEditor('m', tbNovoId(), true, null, d, d, origem)); setEcra('editor');
  };
  // Abre uma folha ou um modelo existente; se houver rascunho diferente neste aparelho, pergunta.
  var abrirExistente = function (modo, row, origem) {
    var servidor = tbNormDados(modo, modo === 'd' ? tbDadosDoc(row) : tbDadosModelo(row));
    var chave = chaveRasc(modo, row.id), r = tbRascLer(chave);
    var abre = function (atuais, base, recup) { setModal(null); setEditor(novoEditor(modo, row.id, false, base, servidor, atuais, origem, recup)); setEcra('editor'); };
    if (r && r.dados && JSON.stringify(tbNormDados(modo, r.dados)) !== JSON.stringify(servidor)) {
      setModal({ titulo: 'Rascunho por guardar', texto: 'Há um rascunho deste aparelho (' + tbFmtHora(r.quando) + ') com alterações que não foram guardadas.', botoes: [
        { rot: 'Recuperar o rascunho', tipo: 'primario', fn: function () { abre(tbNormDados(modo, r.dados), r.base || row.editado, true); } },
        { rot: 'Descartar o rascunho', tipo: 'sec', fn: function () { tbRascApagar(chave); if (modo === 'd') limparImagens(tbDiff(tbCaminhosImagens(tbNormBlocos(r.dados.blocos)), tbCaminhosImagens(servidor.blocos))); abre(servidor, row.editado, false); } },
        { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
      return;
    }
    if (r) tbRascApagar(chave);
    abre(servidor, row.editado, false);
  };
  var abrirDoc = function (doc, origem) { abrirExistente('d', doc, origem || ecra); };
  var abrirRascunho = function (r) {
    var o = r.obj, lista = o.modo === 'd' ? docsRef.current : modelos;
    var existente = null; lista.forEach(function (x) { if (x.id === o.id) existente = x; });
    var dados = tbNormDados(o.modo, o.dados);
    if (existente) { setEditor(novoEditor(o.modo, o.id, false, o.base || existente.editado, tbNormDados(o.modo, o.modo === 'd' ? tbDadosDoc(existente) : tbDadosModelo(existente)), dados, 'home', true)); }
    else { setEditor(novoEditor(o.modo, o.id, true, null, dados, dados, 'home', true)); setEditor(function (e) { return Object.assign({}, e, { orig: '' }); }); }
    setEcra('editor');
  };
  var descartarRascunho = function (r) {
    setModal({ titulo: 'Descartar rascunho?', texto: 'O rascunho guardado neste aparelho vai ser apagado. Não dá para desfazer.', botoes: [
      { rot: 'Descartar', tipo: 'perigo', fn: function () {
        tbRascApagar(r.chave); setModal(null);
        if (r.obj.modo === 'd') {
          var ex = null; docsRef.current.forEach(function (x) { if (x.id === r.obj.id) ex = x; });
          limparImagens(tbDiff(tbCaminhosImagens(tbNormBlocos(r.obj.dados.blocos)), ex ? tbCaminhosImagens(tbNormBlocos(ex.blocos)) : []));
        }
        setRascVer(function (n) { return n + 1; });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };

  // Apaga do Storage imagens que já ninguém usa. Falhar aqui não impede nada: avisa e fica registado.
  var limparImagens = function (caminhos) {
    if (!caminhos.length || !db) return;
    tbRemoverImgs(db, caminhos).then(function (r) {
      if (r.erro) mostrar('info', 'Não consegui apagar ' + caminhos.length + (caminhos.length === 1 ? ' imagem' : ' imagens') + ' que já não se usa; fica no armazenamento.');
    });
  };
  // Imagens que já estão guardadas na base para esta folha (as outras só existem neste editor).
  var guardadasNoEditor = function (ed) {
    if (!ed || ed.nova || ed.modo !== 'd') return [];
    try { return tbCaminhosImagens(tbNormBlocos(JSON.parse(ed.orig).blocos)); } catch (e) { tbLog('ler o estado guardado', e); return []; }
  };
  var mudarDados = function (patch) {
    var ed = editorRef.current;
    if (ed && ed.modo === 'd' && patch.blocos) {
      // Imagem tirada da folha: se nunca foi guardada, apaga-se já; se já estava guardada, só depois de guardar.
      limparImagens(tbDiff(tbDiff(tbCaminhosImagens(ed.dados.blocos), tbCaminhosImagens(patch.blocos)), guardadasNoEditor(ed)));
    }
    setEditor(function (prev) { return prev ? Object.assign({}, prev, { dados: Object.assign({}, prev.dados, patch) }) : prev; });
  };
  var fecharEditor = function () {
    var o = (editorRef.current && editorRef.current.origem) || 'home';
    setEditor(null); setEcra(o === 'editor' || o === 'impressao' ? 'home' : o); setRascVer(function (n) { return n + 1; });
  };

  var conflitoNoGuardar = function (ed, servidor) {
    var recarregaDoServidor = function () {
      setModal(null);
      var s = tbNormDados(ed.modo, ed.modo === 'd' ? tbDadosDoc(servidor) : tbDadosModelo(servidor));
      trocaNaLista(ed.modo === 'd' ? setDocs : setModelos, servidor);
      if (ed.modo === 'd') limparImagens(tbDiff(tbCaminhosImagens(ed.dados.blocos), guardadasNoEditor(ed).concat(tbCaminhosImagens(s.blocos))));
      setEditor(function (prev) { return prev && prev.id === ed.id ? Object.assign({}, prev, { dados: s, orig: JSON.stringify(s), base: servidor.editado, recuperado: false }) : prev; });
    };
    if (!servidor) {
      setModal({ titulo: 'Apagada noutro aparelho', texto: 'Esta ' + (ed.modo === 'd' ? 'folha' : 'modelo') + ' foi apagada noutro aparelho. O que fazes ao que tens aqui?', botoes: [
        { rot: 'Guardar como nova', tipo: 'primario', fn: function () { setModal(null); guardar({ comoNova: true }); } },
        { rot: 'Descartar o que tenho aqui', tipo: 'perigo', fn: function () { setModal(null); tbRascApagar(chaveRasc(ed.modo, ed.id)); if (ed.modo === 'd') limparImagens(tbCaminhosImagens(ed.dados.blocos)); tiraDaLista(ed.modo === 'd' ? setDocs : setModelos, ed.id); fecharEditor(); } },
        { rot: 'Continuar a editar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
      return;
    }
    setModal({ titulo: 'Alterada noutro aparelho', texto: 'Esta ' + (ed.modo === 'd' ? 'folha' : 'modelo') + ' foi alterada noutro aparelho (' + tbFmtHora(servidor.editado) + ') depois de a abrires. Não gravei, para não apagar esse trabalho.', botoes: [
      { rot: 'Usar a versão do outro aparelho', tipo: 'primario', fn: recarregaDoServidor },
      { rot: 'Guardar a minha por cima', tipo: 'perigo', fn: function () { setModal(null); guardar({ base: servidor.editado, caminhosAntigos: ed.modo === 'd' ? tbCaminhosImagens(tbNormBlocos(servidor.blocos)) : [] }); } },
      { rot: 'Continuar a editar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };

  // Guarda o editor. Só depois de a base confirmar é que o ecrã passa a "guardado".
  var guardar = function (opcoes) {
    opcoes = opcoes || {};
    var ed = editorRef.current;
    if (!ed) return Promise.resolve(false);
    if (ocupadoRef.current) return Promise.resolve(false);
    var erroVal = ed.modo === 'd' ? tbValidaDoc(ed.dados) : tbValidaModelo(ed.dados);
    if (erroVal) { mostrar('erro', erroVal); return Promise.resolve(false); }
    if (!db) { mostrar('erro', 'Sem ligação à base de dados: NÃO foi guardado.'); return Promise.resolve(false); }
    var tabela = ed.modo === 'd' ? TB_DOCS : TB_MODS;
    var campos = ed.modo === 'd' ? tbCamposDoc(ed.dados) : tbCamposModelo(ed.dados);
    var dadosGuardados = ed.dados;
    var p;
    if (ed.nova || opcoes.comoNova) p = tbInserir(db, tabela, Object.assign({ id: ed.id, member_id: owner }, campos));
    else p = tbGuardar(db, tabela, ed.id, opcoes.base || ed.base, campos);
    setOcupado('A guardar…');
    return p.then(function (r) {
      setOcupado('');
      if (r.erro) { mostrar('erro', tbTextoErro('guardar', r.erro, true)); return false; }
      if (r.conflito) { conflitoNoGuardar(ed, r.servidor); return false; }
      var row = r.row;
      if (ed.modo === 'd') {
        // O que estava guardado e já não está na folha (imagem tirada ou substituída) apaga-se do Storage só agora que a base confirmou.
        var antes = (ed.nova || opcoes.comoNova) ? [] : guardadasNoEditor(ed);
        limparImagens(tbDiff(antes.concat(opcoes.caminhosAntigos || []), tbCaminhosImagens(dadosGuardados.blocos)));
      }
      trocaNaLista(ed.modo === 'd' ? setDocs : setModelos, row);
      setEditor(function (prev) { return prev && prev.id === ed.id ? Object.assign({}, prev, { nova: false, base: row.editado, orig: JSON.stringify(dadosGuardados), guardadoEm: new Date(), recuperado: false }) : prev; });
      return true;
    });
  };
  var voltarEditor = function () {
    var ed = editorRef.current; if (!ed) return;
    if (JSON.stringify(ed.dados) === ed.orig) { fecharEditor(); return; }
    setModal({ titulo: 'Alterações por guardar', texto: 'Se saíres sem guardar, o rascunho fica só neste aparelho (aparece no ecrã inicial).', botoes: [
      { rot: 'Guardar e sair', tipo: 'primario', fn: function () { setModal(null); guardar().then(function (ok) { if (ok) fecharEditor(); }); } },
      { rot: 'Sair sem guardar', tipo: 'sec', fn: function () { setModal(null); fecharEditor(); } },
      { rot: 'Continuar a editar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };

  // Apagar uma folha apaga primeiro as suas imagens; se isso falhar, a folha não se apaga (para não ficarem imagens órfãs).
  var apagarComImagens = function (modo, tabela, row) {
    var caminhos = modo === 'd' ? tbCaminhosImagens(tbNormBlocos(row.blocos)) : [];
    return tbRemoverImgs(db, caminhos).then(function (ri) {
      if (ri.erro) return { erro: { message: 'Não apaguei a folha porque não consegui apagar as suas imagens: ' + tbMsgErro(ri.erro) }, op: 'apagar imagens' };
      return tbApagar(db, tabela, row.id);
    });
  };
  var apagarItem = function (modo, row, depois) {
    var nome = modo === 'd' ? (row.titulo || 'Sem título') : row.nome;
    var tabela = modo === 'd' ? TB_DOCS : TB_MODS;
    setModal({ titulo: modo === 'd' ? 'Apagar folha?' : 'Apagar modelo?', texto: '«' + nome + '»' + (modo === 'd' ? ' de ' + tbFmt(row.data_doc) : '') + ' vai ser apagado. Não dá para desfazer.', botoes: [
      { rot: 'Apagar', tipo: 'perigo', fn: function () {
        setModal(null); setOcupado('A apagar…');
        apagarComImagens(modo, tabela, row).then(function (r) {
          setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('apagar', r.erro, true)); carregar(); return; }
          tiraDaLista(modo === 'd' ? setDocs : setModelos, row.id);
          tbRascApagar(chaveRasc(modo, row.id));
          setSel(function (s) { var n = Object.assign({}, s); delete n[row.id]; return n; });
          mostrar('ok', 'Apagado.');
          if (depois) depois();
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var apagarEditor = function () {
    var ed = editorRef.current; if (!ed) return;
    if (ed.nova) {
      setModal({ titulo: 'Descartar?', texto: 'Esta ' + (ed.modo === 'd' ? 'folha' : 'modelo') + ' ainda não foi guardada. O rascunho deste aparelho vai ser apagado.', botoes: [
        { rot: 'Descartar', tipo: 'perigo', fn: function () { setModal(null); tbRascApagar(chaveRasc(ed.modo, ed.id)); if (ed.modo === 'd') limparImagens(tbCaminhosImagens(ed.dados.blocos)); setEditor(function (e) { return e ? Object.assign({}, e, { orig: JSON.stringify(e.dados) }) : e; }); fecharEditor(); } },
        { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
      return;
    }
    var lista = ed.modo === 'd' ? docsRef.current : modelos, row = null;
    lista.forEach(function (x) { if (x.id === ed.id) row = x; });
    if (!row) { mostrar('erro', 'Não encontrei o registo na lista. Recarrega a app.'); return; }
    apagarItem(ed.modo, row, fecharEditor);
  };

  var duplicarDoc = function (doc) {
    var nova = tbSomaDias(doc.data_doc, 7);
    setModal({ titulo: 'Duplicar folha', texto: '«' + (doc.titulo || 'Sem título') + '» — escolhe a data da cópia (por omissão, uma semana depois).', campos: [{ k: 'data', rot: 'Data da cópia', tipo: 'date', valor: nova }], botoes: [
      { rot: 'Duplicar', tipo: 'primario', exigeValido: true, fn: function (v) {
        setModal(null); setOcupado('A duplicar…');
        var delta = doc.imprimir_ate ? tbDiasEntre(doc.data_doc, v.data) : 0;
        var novoId = tbNovoId();
        tbCopiarImagensDoc(db, uid, novoId, doc.blocos).then(function (c) {
          if (c.erro) { setOcupado(''); mostrar('erro', tbTextoErro('copiar as imagens', c.erro, true)); return; }
          var row = { id: novoId, member_id: owner, titulo: doc.titulo, data_doc: v.data, orientacao: doc.orientacao, etiqueta: doc.etiqueta, imprimir_ate: doc.imprimir_ate ? tbSomaDias(doc.imprimir_ate, delta) : null, blocos: c.blocos };
          return tbInserir(db, TB_DOCS, row).then(function (r) {
            setOcupado('');
            if (r.erro) { limparImagens(c.copiados); mostrar('erro', tbTextoErro('duplicar', r.erro, true)); return; }
            trocaNaLista(setDocs, r.row); mostrar('ok', 'Duplicada para ' + tbFmt(v.data) + '.');
          });
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var duplicarModelo = function (m) {
    setOcupado('A duplicar…');
    tbInserir(db, TB_MODS, { member_id: owner, nome: (m.nome + ' (cópia)').slice(0, 200), orientacao: m.orientacao, blocos: tbClonaBlocos(m.blocos, false) }).then(function (r) {
      setOcupado('');
      if (r.erro) { mostrar('erro', tbTextoErro('duplicar o modelo', r.erro, true)); return; }
      trocaNaLista(setModelos, r.row); mostrar('ok', 'Modelo duplicado.');
    });
  };
  var duplicarEditor = function () {
    var ed = editorRef.current; if (!ed || ed.nova) return;
    var lista = ed.modo === 'd' ? docsRef.current : modelos, row = null;
    lista.forEach(function (x) { if (x.id === ed.id) row = x; });
    if (!row) return;
    if (JSON.stringify(ed.dados) !== ed.orig) { mostrar('erro', 'Guarda primeiro as alterações; a cópia é feita a partir do que está guardado.'); return; }
    if (ed.modo === 'd') duplicarDoc(row); else duplicarModelo(row);
  };
  var mudarData = function (doc) {
    setModal({ titulo: 'Mudar data', texto: '«' + (doc.titulo || 'Sem título') + '» está em ' + tbFmt(doc.data_doc) + '. A folha muda de semana se a data mudar de semana.', campos: [{ k: 'data', rot: 'Nova data', tipo: 'date', valor: doc.data_doc }], botoes: [
      { rot: 'Mudar data', tipo: 'primario', exigeValido: true, fn: function (v) {
        setModal(null);
        if (v.data === doc.data_doc) return;
        setOcupado('A guardar…');
        tbGuardar(db, TB_DOCS, doc.id, doc.editado, { data_doc: v.data }).then(function (r) {
          setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('mudar a data', r.erro, true)); return; }
          if (r.conflito) { mostrar('erro', 'Esta folha foi alterada (ou apagada) noutro aparelho. Recarreguei a lista; repete a mudança.'); carregar(); return; }
          trocaNaLista(setDocs, r.row); mostrar('ok', 'Data mudada para ' + tbFmt(v.data) + '.');
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var guardarComoModelo = function () {
    var ed = editorRef.current; if (!ed || ed.modo !== 'd') return;
    var erroB = tbValidaBlocos(ed.dados.blocos); if (erroB) { mostrar('erro', erroB); return; }
    setModal({ titulo: 'Guardar como modelo', campos: [{ k: 'nome', rot: 'Nome do modelo', tipo: 'text', valor: ed.dados.titulo || '', max: 200, obrigatorio: true }, { k: 'manter', rot: 'Manter o conteúdo das linhas', tipo: 'checkbox', valor: false }], botoes: [
      { rot: 'Guardar modelo', tipo: 'primario', exigeValido: true, fn: function (v) {
        setModal(null); setOcupado('A guardar o modelo…');
        tbInserir(db, TB_MODS, { member_id: owner, nome: String(v.nome).trim().slice(0, 200), orientacao: ed.dados.orientacao, blocos: tbClonaBlocos(tbSemImagens(ed.dados.blocos), !v.manter) }).then(function (r) {
          setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('guardar o modelo', r.erro, true)); return; }
          trocaNaLista(setModelos, r.row); mostrar('ok', 'Modelo «' + r.row.nome + '» guardado.' + (tbCaminhosImagens(ed.dados.blocos).length ? ' (As imagens não entram nos modelos.)' : ''));
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var usarModelo = function (m) {
    abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: m.orientacao, etiqueta: '', imprimir_ate: '', blocos: tbClonaBlocos(m.blocos, false) }, 'modelos');
  };
  var repetirUltima = function () {
    var ultima = docsRef.current.slice().sort(tbOrdemRecente)[0];
    if (!ultima) { mostrar('info', 'Ainda não há nenhuma folha para repetir.'); return; }
    var novoId = tbNovoId();
    setOcupado('A preparar…');
    tbCopiarImagensDoc(db, uid, novoId, ultima.blocos).then(function (c) {
      setOcupado('');
      if (c.erro) { mostrar('erro', tbTextoErro('copiar as imagens', c.erro, true)); return; }
      abrirNovaFolha({ titulo: ultima.titulo, data_doc: tbSomaDias(ultima.data_doc, 7), orientacao: ultima.orientacao, etiqueta: ultima.etiqueta, imprimir_ate: ultima.imprimir_ate ? tbSomaDias(ultima.imprimir_ate, 7) : '', blocos: c.blocos }, 'home', novoId);
    });
  };

  // Pergunta como juntar a tabela colada ao bloco: substituir (com ou sem cabeçalhos) ou acrescentar. O nº de colunas ajusta-se sozinho.
  var colarTabela = function (blocoId, r) {
    if (r.erro) { mostrar('erro', r.erro); return; }
    var m = r.matriz, nl = m.length, nc = m[0].length;
    var aplica = function (modo, cab) {
      setModal(null);
      var ed = editorRef.current; if (!ed) return;
      mudarDados({ blocos: ed.dados.blocos.map(function (b) { return b.id === blocoId && b.tipo === 'tabela' ? tbAplicaColagem(b, m, modo, cab) : b; }) });
      mostrar('ok', modo === 'substituir' ? 'Tabela substituída.' : nl + (nl === 1 ? ' linha acrescentada.' : ' linhas acrescentadas.'));
    };
    setModal({ titulo: 'Colar do Excel / Word', texto: 'Encontrei uma tabela com ' + nl + (nl === 1 ? ' linha' : ' linhas') + ' e ' + nc + (nc === 1 ? ' coluna' : ' colunas') + '. O número de colunas ajusta-se sozinho. O que fazes?', botoes: [
      { rot: 'Substituir a tabela (1.ª linha = cabeçalhos)', tipo: 'primario', fn: function () { aplica('substituir', true); } },
      { rot: 'Substituir a tabela (tudo como linhas)', tipo: 'sec', fn: function () { aplica('substituir', false); } },
      { rot: 'Acrescentar no fim da tabela', tipo: 'sec', fn: function () { aplica('acrescentar', false); } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };

  // Acrescenta imagens à folha aberta: comprime, envia para o Storage e só depois cria o bloco (se falhar, nada fica na folha).
  var adicionarImagens = function (ficheiros) {
    var ed = editorRef.current;
    if (!ed || ed.modo !== 'd') return Promise.resolve(false);
    if (!db || !tbIdsOk(uid, ed.id)) { mostrar('erro', 'Não consegui identificar a sessão para enviar imagens.'); return Promise.resolve(false); }
    var seq = Promise.resolve(true);
    ficheiros.forEach(function (f) {
      seq = seq.then(function () {
        setOcupado('A preparar a imagem…');
        return tbComprimir(f).then(function (r) {
          var caminho = tbCaminhoImg(uid, ed.id);
          setOcupado('A enviar a imagem…');
          return tbEnviarImg(db, caminho, r.blob).then(function (u) {
            if (u.erro) { mostrar('erro', tbTextoErro('enviar a imagem', u.erro, true)); return false; }
            setEditor(function (prev) { return prev && prev.id === ed.id ? Object.assign({}, prev, { dados: Object.assign({}, prev.dados, { blocos: prev.dados.blocos.concat([tbNovoBlocoImagem(caminho, r.w, r.h)]) }) }) : prev; });
            return true;
          });
        }, function (e) { tbLog('preparar a imagem', e); mostrar('erro', 'Não consegui usar a imagem: ' + tbMsgErro(e)); return false; });
      });
    });
    return seq.then(function (ok) { setOcupado(''); return ok; });
  };
  var colarImagem = function () {
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') { mostrar('info', 'Este navegador não deixa ler a área de transferência por botão. Usa Ctrl+V (ou ⌘V) com a imagem copiada.'); return; }
    navigator.clipboard.read().then(function (itens) {
      var achado = null;
      itens.forEach(function (it) { it.types.forEach(function (t) { if (!achado && /^image\//.test(t)) achado = { it: it, t: t }; }); });
      if (!achado) { mostrar('info', 'Não há nenhuma imagem na área de transferência.'); return; }
      return achado.it.getType(achado.t).then(function (blob) { return adicionarImagens([blob]); });
    }).then(null, function (e) { tbLog('colar a imagem', e); mostrar('erro', 'Não consegui ler a área de transferência: ' + tbMsgErro(e) + '. Usa Ctrl+V.'); });
  };
  // Editar uma imagem parte da versão guardada (já tratada) e guarda uma versão nova; a antiga apaga-se quando a folha for guardada.
  var editarImagem = function (b) {
    setOcupado('A abrir a imagem…');
    tbBaixarImg(db, b.path).then(function (r) {
      setOcupado('');
      if (r.erro || !r.data) { mostrar('erro', tbTextoErro('abrir a imagem', r.erro || { message: 'sem dados' }, false)); return; }
      setImgEd({ blocoId: b.id, blob: r.data });
    });
  };
  var guardarImagemEditada = function (blob, w, h) {
    var ed = editorRef.current, alvo = imgEd;
    if (!ed || !alvo) return Promise.resolve(false);
    var caminho = tbCaminhoImg(uid, ed.id);
    return tbEnviarImg(db, caminho, blob).then(function (u) {
      if (u.erro) { mostrar('erro', tbTextoErro('enviar a imagem tratada', u.erro, true)); return false; }
      mudarDados({ blocos: ed.dados.blocos.map(function (b) { return b.id === alvo.blocoId ? Object.assign({}, b, { path: caminho, w: w, h: h }) : b; }) });
      setImgEd(null);
      return true;
    });
  };

  // ── Fase 2: entrada de ficheiros ──
  var atualizaEn = function (fn) { setEntrada(function (prev) { return prev ? fn(prev) : prev; }); };
  var mudaTabelas = function (fn) { atualizaEn(function (p) { return Object.assign({}, p, { leit: Object.assign({}, p.leit, { tabelas: fn(p.leit.tabelas) }) }); }); };
  var opcoesIniciais = function (L) { return { titulo: L.titulo || '', orientacao: null, modeloId: '', guardarModelo: false, nomeModelo: L.titulo || '' }; };
  var terminarEntrada = function (en) {
    setEntrada(null); entradaRef.current = null;
    if (en.destino === 'aberta' && editorRef.current) { setEcra('editor'); return; }
    if (en.criadas.length === 1) { abrirExistente('d', en.criadas[0], 'home'); return; }
    setEcra('home');
    if (en.criadas.length > 1) mostrar('ok', en.criadas.length + ' folhas criadas (por imprimir).');
  };
  var avancar = function () {
    var atual = entradaRef.current; if (!atual) return;
    if (atual.leit) tbRevogaLeitura(atual.leit);
    if (atual.i + 1 < atual.fila.length) {
      var prox = Object.assign({}, atual, { i: atual.i + 1, leit: null, fase: 'a-ler', progresso: '', erro: '' });
      entradaRef.current = prox; setEntrada(prox); lerAtual(prox); return;
    }
    terminarEntrada(atual);
  };
  var cancelarEntrada = function () {
    var en = entradaRef.current; if (!en) return;
    if (en.leit) tbRevogaLeitura(en.leit);
    setModal(null); setEntrada(null); entradaRef.current = null;
    setEcra(en.destino === 'aberta' && editorRef.current ? 'editor' : (en.criadas.length === 1 ? 'home' : 'home'));
  };
  var descartarAtual = function () {
    var en = entradaRef.current; if (!en) return;
    setModal({ titulo: 'Descartar a leitura?', texto: 'A leitura de «' + en.fila[en.i].name + '» e as correções que fizeste vão-se perder.', botoes: [
      { rot: 'Descartar', tipo: 'perigo', fn: function () { setModal(null); avancar(); } },
      { rot: 'Continuar a rever', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var lerAtual = function (en) {
    var f = en.fila[en.i];
    tbLerFicheiro(db, f, function (txt) { atualizaEn(function (p) { return p.token === en.token ? Object.assign({}, p, { progresso: txt }) : p; }); }).then(function (r) {
      var atual = entradaRef.current;
      if (!atual || atual.token !== en.token) { if (r.leitura) tbRevogaLeitura(r.leitura); if (r.erro && r.erro.leitura) tbRevogaLeitura(r.erro.leitura); return; }
      if (r.erro) { falhouLeitura(atual, r.erro); return; }
      atualizaEn(function (p) { return Object.assign({}, p, { leit: r.leitura, fase: r.leitura.fase, opcoes: opcoesIniciais(r.leitura) }); });
    });
  };
  var falhouLeitura = function (en, erro) {
    var L = erro.leitura;
    if (erro.tentarVisao && L && L.jpegs.length) {
      setModal({ titulo: 'Sem tabelas no PDF', texto: erro.mensagem + ' Posso tentar ler as páginas como imagem (visão).', botoes: [
        { rot: 'Ler como imagem', tipo: 'primario', fn: function () {
          setModal(null); atualizaEn(function (p) { return Object.assign({}, p, { fase: 'a-ler', progresso: 'A ler como imagem…' }); }); L.origem = 'visao';
          tbLerPorVisao(db, L, function (t) { atualizaEn(function (p) { return Object.assign({}, p, { progresso: t }); }); }).then(function (r) {
            if (r.erro) { falhouLeitura(entradaRef.current || en, Object.assign({}, r.erro, { leitura: L, tentarVisao: false })); return; }
            L.tabelas = r.tabelas; L.avisos = L.avisos.concat(r.avisos || []);
            atualizaEn(function (p) { return Object.assign({}, p, { leit: L, fase: 'revisao', opcoes: opcoesIniciais(L) }); });
          });
        } },
        { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); tbRevogaLeitura(L); avancar(); } }] });
      return;
    }
    if (erro.fallbackImagem && L && L.jpegs.length) {
      var ativa = erro.codigo === 'nao_ativa' || erro.codigo === 'sem_sem_chave' || erro.codigo === 'sem_chave';
      setModal({ titulo: ativa ? 'Leitura de prints ainda não ativa' : 'Não consegui ler o print', texto: (ativa ? 'A leitura automática de prints ainda não está ligada. ' : erro.mensagem.replace(/\.$/, '') + '. ') + 'Posso anexar o print como imagem.', botoes: [
        { rot: 'Anexar como imagem', tipo: 'primario', fn: function () { setModal(null); anexarSemLer(en, L); } },
        { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); tbRevogaLeitura(L); avancar(); } }] });
      return;
    }
    mostrar('erro', erro.mensagem); avancar();
  };
  var iniciarEntrada = function (files, destino) {
    var en = { fila: files, i: 0, destino: destino, leit: null, fase: 'a-ler', progresso: '', erro: '', token: tbNovoId(), criadas: [], opcoes: null };
    entradaRef.current = en; setEntrada(en); setEcra('entrada'); lerAtual(en);
  };
  var tratarFicheiros = function (fs, contexto) {
    var bons = [], maus = [];
    fs.forEach(function (f) { (tbTipoFicheiro(f) ? bons : maus).push(f); });
    if (maus.length) mostrar('erro', tbMsgNaoSuportado(maus.map(function (f) { return f.name || 'ficheiro'; })));
    if (!bons.length) return;
    var ed = editorRef.current;
    if (contexto === 'editor' && ed && ed.modo === 'd') {
      var soImagens = bons.every(function (f) { return tbTipoFicheiro(f) === 'imagem'; });
      setModal({ titulo: 'Ler ' + (bons.length === 1 ? 'o ficheiro' : bons.length + ' ficheiros'), texto: 'O que fazes com ' + (bons.length === 1 ? '«' + bons[0].name + '»' : 'estes ficheiros') + '?', botoes: [
        { rot: 'Ler e acrescentar à folha aberta', tipo: 'primario', fn: function () { setModal(null); iniciarEntrada(bons, 'aberta'); } },
        { rot: 'Ler e criar folha(s) nova(s)', tipo: 'sec', fn: function () { setModal(null); setEditor(null); mostrar('info', 'A folha aberta ficou nos rascunhos por guardar.'); iniciarEntrada(bons, 'novas'); } }]
        .concat(soImagens ? [{ rot: 'Só anexar como imagem (sem ler)', tipo: 'sec', fn: function () { setModal(null); adicionarImagens(bons); } }] : [])
        .concat([{ rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }]) });
      return;
    }
    iniciarEntrada(bons, 'novas');
  };
  // Cria a folha (ou acrescenta à aberta). Só passa a "criada" depois de a base confirmar; se falhar fica tudo na revisão.
  var criarFolha = function (en, spec) {
    var op = en.opcoes || {}, L = en.leit;
    if (en.destino === 'aberta') {
      var ed = editorRef.current;
      if (!ed) { mostrar('erro', 'A folha aberta já não está disponível.'); return; }
      setOcupado('A acrescentar…');
      tbEnviarAnexos(db, uid, ed.id, spec.anexos).then(function (a) {
        setOcupado('');
        if (a.erro) { mostrar('erro', tbTextoErro('anexar o print', a.erro, true)); return; }
        mudarDados({ blocos: ed.dados.blocos.concat(spec.blocos, a.blocos) });
        mostrar('ok', 'Acrescentado à folha aberta.'); avancar();
      });
      return;
    }
    var docId = tbNovoId();
    setOcupado('A criar a folha…');
    tbEnviarAnexos(db, uid, docId, spec.anexos).then(function (a) {
      if (a.erro) { setOcupado(''); mostrar('erro', tbTextoErro('anexar o print', a.erro, true)); return; }
      var campos = { id: docId, member_id: owner, titulo: String(spec.titulo || '').trim().slice(0, 200), data_doc: tbHoje(), orientacao: spec.orientacao, etiqueta: '', imprimir_ate: null, blocos: spec.blocos.concat(a.blocos) };
      var erroV = tbValidaDoc(campos);
      if (erroV) { limparImagens(a.caminhos); setOcupado(''); mostrar('erro', erroV); return; }
      tbInserir(db, TB_DOCS, campos).then(function (r) {
        if (r.erro) { limparImagens(a.caminhos); setOcupado(''); mostrar('erro', tbTextoErro('criar a folha', r.erro, true)); return; }
        trocaNaLista(setDocs, r.row);
        var depois = function () {
          setOcupado('');
          var atual = entradaRef.current; if (!atual) return;
          var novo = Object.assign({}, atual, { criadas: atual.criadas.concat([r.row]) }); entradaRef.current = novo; setEntrada(novo);
          mostrar('ok', 'Folha «' + (r.row.titulo || 'Sem título') + '» criada (por imprimir).'); avancar();
        };
        if (op.guardarModelo && !spec.modelo && String(op.nomeModelo || '').trim()) {
          tbInserir(db, TB_MODS, { member_id: owner, nome: String(op.nomeModelo).trim().slice(0, 200), orientacao: campos.orientacao, blocos: tbClonaBlocos(spec.blocos, true) }).then(function (m) {
            if (m.erro) mostrar('erro', 'A folha foi criada, mas não consegui guardar o modelo: ' + tbMsgErro(m.erro));
            else trocaNaLista(setModelos, m.row);
            depois();
          });
        } else depois();
      });
    });
  };
  var executarCriar = function (anexar) {
    var en = entradaRef.current; if (!en || !en.leit || ocupadoRef.current) return;
    var L = en.leit, op = en.opcoes, tabs = L.tabelas;
    if (!tabs.length) { mostrar('erro', 'Não há tabelas para criar.'); return; }
    var modelo = null; modelos.forEach(function (m) { if (m.id === op.modeloId) modelo = m; });
    criarFolha(en, { titulo: op.titulo || L.titulo, blocos: tbMontaBlocosFinais(tabs, modelo), anexos: anexar ? L.jpegs : [], modelo: modelo,
      orientacao: op.orientacao || (modelo ? modelo.orientacao : tbOrientacaoAuto(tabs)) });
  };
  var confirmarCriar = function () {
    var en = entradaRef.current; if (!en || !en.leit) return;
    var L = en.leit;
    if (L.origem === 'visao' && L.jpegs.length) {      // um print: deixa escolher entre manter anexado como referência ou removê-lo
      setModal({ titulo: 'E o print?', texto: 'Queres manter o print anexado à folha como referência, ou removê-lo?', botoes: [
        { rot: 'Manter o print anexado', tipo: 'primario', fn: function () { setModal(null); executarCriar(true); } },
        { rot: 'Remover o print', tipo: 'sec', fn: function () { setModal(null); executarCriar(false); } },
        { rot: 'Voltar à revisão', tipo: 'fantasma', fn: function () { setModal(null); } }] });
      return;
    }
    executarCriar(false);
  };
  var anexarSemLer = function (en, L) {
    if (en.destino === 'aberta') { adicionarImagens(L.jpegs.map(function (j) { return j.blob; })).then(function () { tbRevogaLeitura(L); avancar(); }); return; }
    criarFolha(en, { titulo: L.titulo, blocos: [], anexos: L.jpegs, modelo: null, orientacao: 'vertical' });
  };

  var marcar = function (id, v) { setSel(function (s) { var n = Object.assign({}, s); if (v) n[id] = true; else delete n[id]; return n; }); };
  var marcarTodas = function (ids, v) { setSel(function (s) { var n = Object.assign({}, s); ids.forEach(function (i) { if (v) n[i] = true; else delete n[i]; }); return n; }); };
  var abrirImpressao = function (ids, volta) { setImprIds(ids); setImprVolta(volta || ecra); setEcra('impressao'); };
  var imprimirEditor = function () {
    var ed = editorRef.current; if (!ed || ed.modo !== 'd') return;
    var sujo = JSON.stringify(ed.dados) !== ed.orig;
    if (ed.nova || sujo) { guardar().then(function (ok) { if (ok) abrirImpressao([ed.id], 'editor'); }); }
    else abrirImpressao([ed.id], 'editor');
  };
  var marcarImpresso = function (ids) {
    setOcupado('A marcar como impresso…');
    return tbMarcarImpresso(db, ids).then(function (r) {
      setOcupado('');
      if (r.erro) { mostrar('erro', tbTextoErro('marcar como impresso', r.erro, true)); return false; }
      var rows = r.data || [], mapa = {}; rows.forEach(function (x) { mapa[x.id] = x; });
      setDocs(function (prev) { return prev.map(function (x) { return mapa[x.id] || x; }); });
      if (rows.length < ids.length) { mostrar('erro', 'Só consegui marcar ' + rows.length + ' de ' + ids.length + ' folhas. Recarreguei a lista.'); carregar(); return false; }
      setSel(function (s) { var n = Object.assign({}, s); ids.forEach(function (i) { delete n[i]; }); return n; });
      mostrar('ok', rows.length === 1 ? 'Marcada como impressa.' : rows.length + ' folhas marcadas como impressas.');
      return true;
    });
  };
  var sairApp = function () {
    var n = docsRef.current.filter(tbPorImprimir).length;
    if (!n) { onBack(); return; }
    setModal({ titulo: 'Folhas por imprimir', texto: 'Tens ' + n + (n === 1 ? ' folha' : ' folhas') + ' por imprimir.', botoes: [
      { rot: 'Ver por imprimir', tipo: 'primario', fn: function () { setModal(null); setEcra('porimprimir'); } },
      { rot: 'Sair mesmo assim', tipo: 'sec', fn: function () { setModal(null); onBack(); } },
      { rot: 'Ficar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };

  var acoes = { abrir: function (d) { abrirDoc(d, ecra); }, imprimir: function (ids) { abrirImpressao(ids, ecra); }, duplicar: duplicarDoc, data: mudarData, apagar: function (d) { apagarItem('d', d, null); } };
  var nSel = Object.keys(sel).length;
  var selDocs = Object.keys(sel).filter(function (id) { return docs.some(function (d) { return d.id === id; }); });

  var conteudo;
  if (carga === 'a-carregar') {
    conteudo = tbH('div', { style: { padding: 24, fontWeight: 800, fontSize: 18 } }, 'A carregar…');
  } else if (carga === 'erro') {
    conteudo = tbH('div', null, tbH(TbBarraTopo, { titulo: '📊 Carvalho Tabelas', onVoltar: onBack }),
      tbH('div', { style: { padding: 16, maxWidth: 560, margin: '0 auto' } },
        tbH('div', { role: 'alert', style: { background: T.red, color: '#fff', borderRadius: 12, padding: 14, fontWeight: 800, marginBottom: 12 } }, erroCarga),
        tbH(TbBtn, { tipo: 'primario', onClick: function () { setCarga('a-carregar'); carregar(); } }, 'Tentar de novo')));
  } else if (ecra === 'entrada' && entrada) {
    conteudo = tbH(TbEntrada, { entrada: entrada, modelos: modelos, larg: larg, ocupado: !!ocupado,
      onCancelar: cancelarEntrada, onDescartar: descartarAtual,
      onFolha: function (i, patch) { atualizaEn(function (p) { return Object.assign({}, p, { leit: Object.assign({}, p.leit, { folhas: p.leit.folhas.map(function (f, k) { return k === i ? Object.assign({}, f, patch) : f; }) }) }); }); },
      onSepararZonas: function (v) { atualizaEn(function (p) { return Object.assign({}, p, { leit: Object.assign({}, p.leit, { separar: v }) }); }); },
      onContinuarSelecao: function () {
        var en = entradaRef.current, L = en.leit, r = tbTabelasDeFolhas(L.folhas, L.separar, L.origem);
        if (r.erro) { atualizaEn(function (p) { return Object.assign({}, p, { erro: r.erro }); }); return; }
        if (!r.tabelas.length) { atualizaEn(function (p) { return Object.assign({}, p, { erro: 'Escolhe pelo menos uma folha com dados.' }); }); return; }
        atualizaEn(function (p) { return Object.assign({}, p, { fase: 'revisao', erro: '', leit: Object.assign({}, p.leit, { tabelas: r.tabelas, fase: 'selecao-feita' }) }); });
      },
      onVoltarSelecao: function () {
        setModal({ titulo: 'Voltar à escolha da folha?', texto: 'As correções que fizeste às tabelas vão-se perder.', botoes: [
          { rot: 'Voltar', tipo: 'perigo', fn: function () { setModal(null); atualizaEn(function (p) { return Object.assign({}, p, { fase: 'selecao', leit: Object.assign({}, p.leit, { fase: 'selecao' }) }); }); } },
          { rot: 'Continuar a rever', tipo: 'fantasma', fn: function () { setModal(null); } }] });
      },
      onTabela: function (i, nb) { mudaTabelas(function (t) { return tbSubst(t, i, nb); }); },
      onRemoverTabela: function (i) { mudaTabelas(function (t) { return tbRemover(t, i); }); },
      onMoverTabela: function (i, d) { mudaTabelas(function (t) { return tbMover(t, i, d); }); },
      onJuntar: function (i) { mudaTabelas(function (t) { var n = t.slice(); n.splice(i - 1, 2, tbJuntar(t[i - 1], t[i])); return n; }); },
      onSepararTabela: function (i, ri) { mudaTabelas(function (t) { var n = t.slice(), r = tbSepararEm(t[i], ri); n.splice.apply(n, [i, 1].concat(r)); return n; }); },
      onOp: function (patch) { atualizaEn(function (p) { return Object.assign({}, p, { opcoes: Object.assign({}, p.opcoes, patch) }); }); },
      onAviso: function (t) { mostrar('erro', t); },
      onCriar: confirmarCriar });
  } else if (ecra === 'editor' && editor) {
    var rowAtual = null; docs.forEach(function (x) { if (editor && x.id === editor.id) rowAtual = x; });
    conteudo = tbH(TbEditor, { modo: editor.modo, dados: editor.dados, orig: editor.orig, nova: editor.nova, guardadoEm: editor.guardadoEm, recuperado: editor.recuperado, larg: larg, ocupado: !!ocupado,
      etiquetas: tbEtiquetas(docs), estadoDoc: rowAtual ? tbEstado(rowAtual) : 'por_imprimir',
      onDados: mudarDados, onRemoverBloco: function (i) { mudarDados({ blocos: tbRemover(editor.dados.blocos, i) }); },
      onFicheirosImagem: adicionarImagens, onColarImagem: colarImagem, onEditarImagem: editarImagem, onColarTabela: colarTabela, onFicheiros: function (fs) { tratarFicheiros(fs, 'editor'); },
      onGuardar: function () { guardar(); }, onVoltar: voltarEditor, onImprimir: imprimirEditor, onModelo: guardarComoModelo, onDuplicar: duplicarEditor, onApagar: apagarEditor });
  } else if (ecra === 'impressao') {
    var docsImpr = imprIds.map(function (id) { var r = null; docs.forEach(function (x) { if (x.id === id) r = x; }); return r; }).filter(Boolean).sort(function (a, b) { return a.data_doc < b.data_doc ? -1 : 1; });
    conteudo = tbH(TbImpressao, { docs: docsImpr, onFechar: function () { setEcra(imprVolta === 'impressao' ? 'home' : imprVolta); }, onMarcar: marcarImpresso });
  } else if (ecra === 'arquivo') {
    conteudo = tbH(TbArquivo, { docs: docs, sel: sel, onMarcar: marcar, acoes: acoes, onVoltar: function () { setEcra('home'); } });
  } else if (ecra === 'porimprimir') {
    conteudo = tbH(TbPorImprimir, { docs: docs, sel: sel, onMarcar: marcar, onMarcarTodas: marcarTodas, acoes: acoes, onImprimir: function (ids) { abrirImpressao(ids, 'porimprimir'); }, onVoltar: function () { setEcra('home'); } });
  } else if (ecra === 'modelos') {
    conteudo = tbH(TbModelos, { modelos: modelos, onVoltar: function () { setEcra('home'); }, onNovo: function () { abrirNovoModelo({ nome: '', orientacao: 'vertical', blocos: [tbNovoBlocoTabela()] }, 'modelos'); },
      onUsar: usarModelo, onEditar: function (m) { abrirExistente('m', m, 'modelos'); }, onDuplicar: duplicarModelo, onApagar: function (m) { apagarItem('m', m, null); } });
  } else {
    var rascunhos = tbRascListar().sort(function (a, b) { return a.obj.quando < b.obj.quando ? 1 : -1; });
    conteudo = tbH(TbHome, { docs: docs, sel: sel, onMarcar: marcar, acoes: acoes, rascunhos: rascunhos, onAbrirRascunho: abrirRascunho, onDescartarRascunho: descartarRascunho,
      onNova: function () { abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: 'vertical', etiqueta: '', imprimir_ate: '', blocos: [tbNovoBlocoTabela()] }, 'home'); },
      onFicheiros: function (fs) { tratarFicheiros(fs, 'home'); }, onDeModelo: function () { setEcra('modelos'); }, onRepetir: repetirUltima, onPorImprimir: function () { setEcra('porimprimir'); },
      onArquivo: function () { setEcra('arquivo'); }, onModelos: function () { setEcra('modelos'); }, onSair: sairApp });
  }
  var mostraBarraSel = nSel > 0 && (ecra === 'home' || ecra === 'arquivo' || ecra === 'porimprimir') && carga === 'ok';

  return tbH(TbUrlsCtx.Provider, { value: ctxUrls }, tbH('div', { className: 'tb-app', style: Object.assign({}, wrap, { paddingBottom: mostraBarraSel ? 90 : 0 }) },
    tbH(TbEstilos, null),
    tbH(TbAviso, { aviso: aviso, onFechar: function () { setAviso(null); } }),
    ocupado ? tbH('div', { className: 'tb-no-print', style: { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1900, background: TB_ACENTO, color: TB_ACENTO_TXT, textAlign: 'center', fontWeight: 900, padding: 6 } }, ocupado) : null,
    conteudo,
    mostraBarraSel ? tbH(TbBarraSel, { n: selDocs.length, onImprimir: function () { abrirImpressao(selDocs, ecra); }, onLimpar: function () { setSel({}); } }) : null,
    modal ? tbH(TbDialogo, { key: modal.titulo + (modal.texto || ''), titulo: modal.titulo, texto: modal.texto, campos: modal.campos, botoes: modal.botoes }) : null,
    imgEd ? tbH(TbEditorImagemModal, { blob: imgEd.blob, onCancelar: function () { setImgEd(null); }, onGuardar: guardarImagemEditada }) : null));
}

// Cartão no menu (só admin): acrescenta-se aqui para não mexer no src/02-theme.js. O render fica em src/10-shell.js.
(function () {
  if (typeof APPS_DATA !== 'undefined' && Array.isArray(APPS_DATA) && !APPS_DATA.some(function (a) { return a.id === 'tabelas'; })) {
    APPS_DATA.push({ id: 'tabelas', emoji: '📊', name: 'Carvalho Tabelas', desc: 'Folhas A4 de tabelas para imprimir', badge: null, color: TB_ACENTO, adminOnly: true });
  }
})();
