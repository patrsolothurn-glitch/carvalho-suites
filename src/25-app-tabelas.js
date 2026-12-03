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
var TB_PAD_T = 32;                     // tabelas: ~8,5 mm, margens pequenas e iguais para aproveitar o papel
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
        return { id: c && c.id ? String(c.id) : tbNovoId(), n: c && c.n != null ? String(c.n) : '', w: tbLarg(c && c.w), wp: (c && typeof c.wp === 'number' && c.wp > 0) ? Math.min(2000, c.wp) : 0, o: (c && c.o === true) ? true : ((c && c.o === false) ? false : null) };
      });
      if (!cols.length) cols = [tbNovaColuna('')];
      var rows = (Array.isArray(b.rows) ? b.rows : []).map(function (r) {
        var src = r && Array.isArray(r.c) ? r.c : [], c = [];
        for (var i = 0; i < cols.length; i++) c.push(src[i] != null ? String(src[i]) : '');
        return { id: r && r.id ? String(r.id) : tbNovoId(), c: c };
      });
      out.push({ id: b.id ? String(b.id) : tbNovoId(), tipo: 'tabela', origem: b.origem || 'manual', titulo: b.titulo ? String(b.titulo) : '', cols: cols, rows: rows, fs: (typeof b.fs === 'number' && b.fs > 0) ? Math.min(30, b.fs) : 0, um: !!b.um, ncortar: !!b.ncortar, nencher: !!b.nencher });
    } else if (b.tipo === 'texto') {
      out.push({ id: b.id ? String(b.id) : tbNovoId(), tipo: 'texto', origem: b.origem || 'manual', texto: b.texto != null ? String(b.texto) : '', tam: (b.tam === 'p' || b.tam === 'g') ? b.tam : 'm', neg: !!b.neg });
    } else if (b.tipo === 'grelha') {
      out.push(tbGrNorm(b));
    } else if (b.tipo === 'rico') {
      out.push(tbNormRico(b));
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
function tbTabLarg(b, ci, delta) { return Object.assign({}, b, { cols: tbSubst(b.cols, ci, Object.assign({}, b.cols[ci], { w: tbLarg(b.cols[ci].w + delta), wp: 0 })) }); }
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
    if (b.tipo === 'rico') n.html = tbRicoClona(b.html, limpar);
    if (b.tipo === 'grelha') {      // modelo "sem conteúdo": mantém a linha 1 (cabeçalhos), formatos, larguras e fórmulas; limpa os valores das outras linhas
      n.cells = {};
      Object.keys(b.cells).forEach(function (k) {
        var q = tbKeyCel(k), cel = JSON.parse(JSON.stringify(b.cells[k]));
        if (limpar && q.r > 0 && !(typeof cel.v === 'string' && cel.v.charAt(0) === '=')) delete cel.v;
        if (cel.v != null || cel.f || cel.s) n.cells[k] = cel;
      });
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
// «Lixo» (SQL 45): apagar passa a pôr apagado_em; a linha e as imagens ficam 30 dias e podem restaurar-se. Sem a coluna (SQL por correr) apaga-se como antes.
var TB_LIXO_DIAS = 30;
function tbTemLixo(row) { return !!row && Object.prototype.hasOwnProperty.call(row, 'apagado_em'); }
function tbDiasNoLixo(row) { var t = new Date(row.apagado_em).getTime(); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 86400000); }
function tbMoverParaLixo(db, tabela, id) {
  return tbExec('mover para o lixo', db.from(tabela).update({ apagado_em: new Date().toISOString() }).eq('id', id).select('id')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true };
    return { erro: { message: 'A base não moveu nenhuma linha (talvez já tenha sido apagada noutro aparelho).' } };
  });
}
function tbRestaurar(db, tabela, id) {
  return tbExec('restaurar do lixo', db.from(tabela).update({ apagado_em: null }).eq('id', id).select('id')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true };
    return { erro: { message: 'A base não restaurou nenhuma linha.' } };
  });
}
function tbApagar(db, tabela, id) {
  return tbExec('apagar', db.from(tabela).delete().eq('id', id).select('id')).then(function (r) {
    if (r.erro) return r;
    if (r.data && r.data.length === 1) return { ok: true };
    return { erro: { message: 'A base não apagou nenhuma linha (talvez já tenha sido apagada noutro aparelho).' } };
  });
}
function tbDesmarcarImpresso(db, ids) {     // «Desfazer» do aviso de arquivo: volta a «por imprimir» (o trigger limpa impresso_em)
  return tbExec('voltar a por imprimir', db.from(TB_DOCS).update({ estado_impressao: 'por_imprimir' }).in('id', ids).select('*'));
}
function tbRotuloPasta(blocos) { return tbTipoFolha(blocos) === 'calculo' ? 'Folhas de cálculo' : 'Documentos'; }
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
function tbCaminhosImagens(blocos) { var o = []; (blocos || []).forEach(function (b) { if (b && b.tipo === 'imagem' && b.path) o.push(b.path); else if (b && b.tipo === 'rico') tbRicoCaminhos(b.html).forEach(function (c) { o.push(c); }); }); return o; }
function tbSemImagens(blocos) { return (blocos || []).filter(function (b) { return !(b && b.tipo === 'imagem'); }).map(function (b) { return b && b.tipo === 'rico' ? Object.assign({}, b, { html: tbRicoLimpa(b.html, { semImagens: true }) }) : b; }); }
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
  var copia = function (de, aplicar) {
    seq = seq.then(function (r) {
      if (r.erro) return r;
      var para = tbCaminhoImg(uid, docId);
      return tbCopiarImg(db, de, para).then(function (c) {
        if (c.erro) return c;
        copiados.push(para); aplicar(para); return { ok: true };
      });
    });
  };
  lista.forEach(function (b, i) {
    if (b.tipo === 'imagem' && b.path) copia(b.path, function (para) { lista[i] = Object.assign({}, b, { path: para }); });
    else if (b.tipo === 'rico') {
      var mapa = {};
      tbRicoCaminhos(b.html).forEach(function (c) { copia(c, function (para) { mapa[c] = para; lista[i] = Object.assign({}, lista[i], { html: tbRicoTrocaCaminhos(b.html, function (x) { return mapa[x]; }) }); }); });
    }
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
  docx: { url: TB_CDN + 'docx@8.5.0/build/index.umd.js', sri: 'sha384-4xaIisuLEy2lo2HkB2C4rEf7v8jbTb2kuogX6TkuEt9feTWKBSFSOzsqNNbV+sKh', variavel: 'docx', glob: 'docx' },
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
    return tbLerBuffer(f).then(function (buf) { L.docxBuf = buf; return tbLerDocx(buf); }).then(function (r) {
      L.itens = r.itens; L.avisos = r.avisos;
      if (!r.tabelas.length) { L.soTexto = true; return { leitura: L }; }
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
function tbRevogaLeitura(L) { if (L) L.docxBuf = null; if (L && L.jpegs) L.jpegs.forEach(function (j) { try { URL.revokeObjectURL(j.url); } catch (e) { tbLog('libertar imagem', e); } }); }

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
  var orient = op.orientacao || (op.tipo === 'calculo' && p.destino === 'novas' ? tbOrientacaoCalc(tbGrDeTabelas(tabs)) : (modeloEsc ? modeloEsc.orientacao : tbOrientacaoAuto(tabs)));
  var painel = tbH('div', { style: { minWidth: 0 } },
    tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
      tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Título da folha' }), tbH(TbInput, { valor: op.titulo, max: 200, rot: 'Título da folha', onMudar: function (v) { p.onOp({ titulo: v }); } })),
      p.destino === 'novas' ? tbH('div', { style: { marginBottom: 10 } }, tbH(TbRotulo, { texto: 'Abrir como' }), tbH(TbSeg, { valor: op.tipo || 'documento', opcoes: [{ v: 'documento', rot: '📄 Documento' }, { v: 'calculo', rot: '📊 Folha de cálculo' }, { v: 'palavra', rot: '📝 Word' }], onMudar: function (v) { p.onOp({ tipo: v }); } }), op.tipo === 'calculo' ? tbH('div', { style: { fontSize: 13, color: T.muted, fontWeight: 700, marginTop: 4 } }, 'As tabelas ficam numa só grelha, com fórmulas e formatos. Uma folha de cálculo não guarda o print anexado.') : null) : null,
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

// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// FASE 3 — FOLHA DE CÁLCULO (tipo Excel). Uma folha 'calculo' tem um bloco 'grelha' com as células de forma ESPARSA
// (só as preenchidas ou com estilo). O tipo da folha deduz-se dos blocos (tbTipoFolha), por isso não há migração de SQL.
// Motor de fórmulas próprio (sem biblioteca): + - * / ^ & comparações, referências e intervalos, SOMA/SUM, MÉDIA/AVERAGE,
// MIN, MAX, CONTAR/COUNT, SE/IF e mais; nomes em português e inglês; números com vírgula decimal; erros mostrados na célula.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
var TB_GR_NL = 40, TB_GR_NC = 12, TB_GR_MAX_NL = 2000, TB_GR_MAX_NC = 60;
var TB_LARG_COL = 96, TB_ALT_LIN = 26;

function tbCelKey(r, c) { return tbColLetra(c) + (r + 1); }
function tbKeyCel(k) { var m = /^([A-Z]{1,3})(\d{1,6})$/.exec(k); return m ? { r: parseInt(m[2], 10) - 1, c: tbLetraCol(m[1]) } : null; }
function tbSemAcentosMaiusc(s) { return tbSemAcentos(s).toUpperCase(); }

// ── tokenizador: devolve {tokens} ou {erro} ──
// Modo: se a fórmula tem ";" é "português" (vírgula decimal, ";" separa argumentos). Sem ";" a vírgula separa argumentos dentro de
// uma função (=SUM(1,5)) e é decimal fora delas (=1,5*2).
function tbFxTokens(src) {
  var t = [], i = 0, n = src.length, pt = src.indexOf(';') !== -1, pilha = [];
  var ehFuncaoAberta = function () { return pilha.length > 0 && pilha[pilha.length - 1] === true; };
  while (i < n) {
    var c = src.charAt(i);
    if (/\s/.test(c)) { i++; continue; }
    if (src.substr(i, 5) === '#REF!') { t.push({ k: 'err', v: '#REF!', i: i, f: i + 5 }); i += 5; continue; }
    if (c === '"') {
      var j = i + 1, s = '';
      while (j < n) { if (src.charAt(j) === '"') { if (src.charAt(j + 1) === '"') { s += '"'; j += 2; continue; } break; } s += src.charAt(j++); }
      if (j >= n) return { erro: '#SINTAXE?' };
      t.push({ k: 'str', v: s, i: i, f: j + 1 }); i = j + 1; continue;
    }
    var prevValor = t.length > 0 && ['num', 'ref', 'str', ')', 'id'].indexOf(t[t.length - 1].k) !== -1;
    if (/\d/.test(c) || ((c === ',' || c === '.') && /\d/.test(src.charAt(i + 1)) && !prevValor && !(c === ',' && !pt && ehFuncaoAberta()))) {
      var k = i, txt = '';
      while (k < n && /\d/.test(src.charAt(k))) txt += src.charAt(k++);
      if (k < n && (src.charAt(k) === '.' || src.charAt(k) === ',') && /\d/.test(src.charAt(k + 1))) {
        var dec = src.charAt(k) === '.' || pt || !ehFuncaoAberta();
        if (dec) { txt += '.'; k++; while (k < n && /\d/.test(src.charAt(k))) txt += src.charAt(k++); }
      }
      if (k < n && /[eE]/.test(src.charAt(k)) && /[-+\d]/.test(src.charAt(k + 1) || '')) { var k2 = k + 1, ex = 'e'; if (/[-+]/.test(src.charAt(k2))) ex += src.charAt(k2++); if (/\d/.test(src.charAt(k2))) { while (k2 < n && /\d/.test(src.charAt(k2))) ex += src.charAt(k2++); txt += ex; k = k2; } }
      if (txt.charAt(0) === '.') txt = '0' + txt;
      t.push({ k: 'num', v: parseFloat(txt), i: i, f: k }); i = k; continue;
    }
    var m = /^\$?[A-Za-z]{1,3}\$?\d{1,6}(?![A-Za-z0-9_(.])/.exec(src.slice(i));
    if (m) {
      var mm = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})$/.exec(m[0]);
      t.push({ k: 'ref', c: tbLetraCol(mm[2].toUpperCase()), r: parseInt(mm[4], 10) - 1, ac: mm[1] === '$', ar: mm[3] === '$', i: i, f: i + m[0].length }); i += m[0].length; continue;
    }
    var id = /^[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*/.exec(src.slice(i));
    if (id) {
      var nome = id[0], f = i + nome.length;
      if (src.charAt(f) === '(') { t.push({ k: 'fn', v: nome, i: i, f: f }); i = f; continue; }
      t.push({ k: 'id', v: nome, i: i, f: f }); i = f; continue;
    }
    var dois = src.substr(i, 2);
    if (dois === '<>' || dois === '<=' || dois === '>=') { t.push({ k: 'op', v: dois, i: i, f: i + 2 }); i += 2; continue; }
    if ('+-*/^&=<>%:'.indexOf(c) !== -1) { t.push({ k: 'op', v: c, i: i, f: i + 1 }); i++; continue; }
    if (c === '(') { var ehFn = t.length > 0 && t[t.length - 1].k === 'fn'; pilha.push(ehFn); t.push({ k: '(', i: i, f: i + 1 }); i++; continue; }
    if (c === ')') { pilha.pop(); t.push({ k: ')', i: i, f: i + 1 }); i++; continue; }
    if (c === ';' || c === ',') { t.push({ k: 'sep', i: i, f: i + 1 }); i++; continue; }
    return { erro: '#SINTAXE?' };
  }
  return { tokens: t };
}

// ── parser (precedência: comparação < & < + - < * / < ^ < unário < %) ──
function tbFxParse(formula) {
  var tk = tbFxTokens(String(formula).replace(/^\s*=/, ''));
  if (tk.erro) return { erro: tk.erro };
  var t = tk.tokens, p = 0, prof = 0;
  var ver = function () { return t[p]; };
  var op = function (v) { var x = t[p]; return x && x.k === 'op' && (v === undefined || x.v === v) ? x : null; };
  var falha = function () { throw { sintaxe: true }; };
  var expr, comp, concat, soma, mult, pot, unario, pos, prim;
  expr = function () { return comp(); };
  comp = function () { var a = concat(); for (;;) { var x = ver(); if (x && x.k === 'op' && ['=', '<>', '<', '>', '<=', '>='].indexOf(x.v) !== -1) { p++; a = { t: 'bin', o: x.v, a: a, b: concat() }; } else return a; } };
  concat = function () { var a = soma(); while (op('&')) { p++; a = { t: 'bin', o: '&', a: a, b: soma() }; } return a; };
  soma = function () { var a = mult(); for (;;) { var x = ver(); if (x && x.k === 'op' && (x.v === '+' || x.v === '-')) { p++; a = { t: 'bin', o: x.v, a: a, b: mult() }; } else return a; } };
  mult = function () { var a = pot(); for (;;) { var x = ver(); if (x && x.k === 'op' && (x.v === '*' || x.v === '/')) { p++; a = { t: 'bin', o: x.v, a: a, b: pot() }; } else return a; } };
  pot = function () { var a = unario(); while (op('^')) { p++; a = { t: 'bin', o: '^', a: a, b: unario() }; } return a; };
  unario = function () { var x = ver(); if (x && x.k === 'op' && (x.v === '-' || x.v === '+')) { p++; var a = unario(); return x.v === '-' ? { t: 'un', a: a } : a; } return pos(); };
  pos = function () { var a = prim(); while (op('%')) { p++; a = { t: 'pct', a: a }; } return a; };
  prim = function () {
    var x = ver(); if (!x) falha();
    if (x.k === 'err') { p++; return { t: 'err', v: x.v }; }
    if (x.k === 'num') { p++; return { t: 'num', v: x.v }; }
    if (x.k === 'str') { p++; return { t: 'str', v: x.v }; }
    if (x.k === 'ref') {
      p++;
      if (op(':') && t[p + 1] && t[p + 1].k === 'ref') { var y = t[p + 1]; p += 2; return { t: 'rng', r0: Math.min(x.r, y.r), c0: Math.min(x.c, y.c), r1: Math.max(x.r, y.r), c1: Math.max(x.c, y.c) }; }
      return { t: 'ref', r: x.r, c: x.c };
    }
    if (x.k === 'id') {
      p++; var u = tbSemAcentosMaiusc(x.v);
      if (u === 'TRUE' || u === 'VERDADEIRO') return { t: 'bool', v: true };
      if (u === 'FALSE' || u === 'FALSO') return { t: 'bool', v: false };
      return { t: 'nome', v: x.v };
    }
    if (x.k === 'fn') {
      p += 2; var args = [];
      if (t[p] && t[p].k === ')') { p++; return { t: 'fn', n: x.v, a: args }; }
      for (;;) {
        if (t[p] && (t[p].k === 'sep' || t[p].k === ')')) args.push({ t: 'vazio' }); else args.push(expr());
        if (t[p] && t[p].k === 'sep') { p++; continue; }
        if (t[p] && t[p].k === ')') { p++; break; }
        falha();
      }
      return { t: 'fn', n: x.v, a: args };
    }
    if (x.k === '(') { p++; var e = expr(); if (!t[p] || t[p].k !== ')') falha(); p++; return e; }
    falha();
  };
  try { if (!t.length) return { erro: '#SINTAXE?' }; var ast = expr(); if (p < t.length) falha(); return { ast: ast }; }
  catch (e) { if (e && e.sintaxe) return { erro: '#SINTAXE?' }; throw e; }
}
var TbFxCache = {};
function tbFxParseCache(f) { var r = TbFxCache[f]; if (!r) { r = tbFxParse(f); var n = Object.keys(TbFxCache).length; if (n > 5000) TbFxCache = {}; TbFxCache[f] = r; } return r; }

// ── avaliação ──
function tbEhErro(v) { return v && typeof v === 'object' && !Array.isArray(v) && v.err; }
function tbFxNum(v) {
  if (tbEhErro(v)) return v;
  if (v == null || v === '') return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  var e = tbParseEntrada(String(v));
  return typeof e.v === 'number' ? e.v : { err: '#VALOR!' };
}
function tbFxTexto(v) { if (tbEhErro(v)) return v; if (v == null) return ''; if (typeof v === 'boolean') return v ? 'VERDADEIRO' : 'FALSO'; if (typeof v === 'number') return tbFmtValor(v, null); return String(v); }
function tbFxFlat(valores) { var out = []; valores.forEach(function (v) { if (Array.isArray(v)) v.forEach(function (x) { out.push(x); }); else out.push(v); }); return out; }
var TB_FX_FUNCOES = {
  SUM: 'SOMA', SOMA: 'SOMA', AVERAGE: 'MEDIA', MEDIA: 'MEDIA', MIN: 'MIN', MAX: 'MAX', COUNT: 'CONTAR', CONTAR: 'CONTAR', COUNTA: 'CONTARVAL', 'CONTAR.VAL': 'CONTARVAL',
  IF: 'SE', SE: 'SE', AND: 'E', E: 'E', OR: 'OU', OU: 'OU', NOT: 'NAO', NAO: 'NAO', ABS: 'ABS', ROUND: 'ARRED', ARRED: 'ARRED', CONCAT: 'CONCAT', CONCATENATE: 'CONCAT', CONCATENAR: 'CONCAT'
};
var TB_FX_PARA_INGLES = { SOMA: 'SUM', MEDIA: 'AVERAGE', MIN: 'MIN', MAX: 'MAX', CONTAR: 'COUNT', CONTARVAL: 'COUNTA', SE: 'IF', E: 'AND', OU: 'OR', NAO: 'NOT', ABS: 'ABS', ARRED: 'ROUND', CONCAT: 'CONCATENATE' };
function tbFxNomeFuncao(n) { return TB_FX_FUNCOES[tbSemAcentosMaiusc(n)] || null; }
function tbFxEval(n, ctx) {
  var ev = function (x) { return tbFxEval(x, ctx); };
  switch (n.t) {
    case 'num': case 'str': case 'bool': return n.v;
    case 'vazio': return null;
    case 'err': return { err: n.v };
    case 'nome': return { err: '#NOME?' };
    case 'ref': return ctx.celula(n.r, n.c);
    case 'rng': {
      if ((n.r1 - n.r0 + 1) * (n.c1 - n.c0 + 1) > 200000) return { err: '#VALOR!' };
      var out = []; for (var r = n.r0; r <= n.r1; r++) for (var c = n.c0; c <= n.c1; c++) out.push(ctx.celula(r, c)); return out;
    }
    case 'un': { var a = tbFxNum(ev(n.a)); return tbEhErro(a) ? a : -a; }
    case 'pct': { var p = tbFxNum(ev(n.a)); return tbEhErro(p) ? p : p / 100; }
    case 'bin': {
      var x = ev(n.a), y = ev(n.b);
      if (Array.isArray(x) || Array.isArray(y)) return { err: '#VALOR!' };
      if (tbEhErro(x)) return x; if (tbEhErro(y)) return y;
      if (n.o === '&') return tbFxTexto(x) + tbFxTexto(y);
      if (['=', '<>', '<', '>', '<=', '>='].indexOf(n.o) !== -1) {
        var ta = typeof x === 'string' ? 1 : typeof x === 'boolean' ? 2 : 0, tb = typeof y === 'string' ? 1 : typeof y === 'boolean' ? 2 : 0, cmp;
        if (x == null) x = (tb === 1 ? '' : 0); if (y == null) y = (ta === 1 ? '' : 0);
        ta = typeof x === 'string' ? 1 : typeof x === 'boolean' ? 2 : 0; tb = typeof y === 'string' ? 1 : typeof y === 'boolean' ? 2 : 0;
        if (ta !== tb) cmp = ta < tb ? -1 : 1;
        else if (ta === 1) { var s1 = x.toLowerCase(), s2 = y.toLowerCase(); cmp = s1 < s2 ? -1 : s1 > s2 ? 1 : 0; }
        else cmp = x < y ? -1 : x > y ? 1 : 0;
        return n.o === '=' ? cmp === 0 : n.o === '<>' ? cmp !== 0 : n.o === '<' ? cmp < 0 : n.o === '>' ? cmp > 0 : n.o === '<=' ? cmp <= 0 : cmp >= 0;
      }
      var u = tbFxNum(x), v = tbFxNum(y); if (tbEhErro(u)) return u; if (tbEhErro(v)) return v;
      if (n.o === '+') return u + v; if (n.o === '-') return u - v; if (n.o === '*') return u * v;
      if (n.o === '/') return v === 0 ? { err: '#DIV/0!' } : u / v;
      var pw = Math.pow(u, v); return isFinite(pw) ? pw : { err: '#NUM!' };
    }
    case 'fn': {
      var nome = tbFxNomeFuncao(n.n);
      if (!nome) return { err: '#NOME?' };
      if (nome === 'SE') {
        if (n.a.length < 2 || n.a.length > 3) return { err: '#SINTAXE?' };
        var cond = ev(n.a[0]); if (Array.isArray(cond)) return { err: '#VALOR!' }; if (tbEhErro(cond)) return cond;
        var verdade = typeof cond === 'string' ? (tbSemAcentosMaiusc(cond) === 'VERDADEIRO' || tbSemAcentosMaiusc(cond) === 'TRUE') : (typeof cond === 'boolean' ? cond : (typeof cond === 'number' ? cond !== 0 : false));
        if (typeof cond === 'string' && !verdade && !/^(FALSO|FALSE)$/i.test(cond)) return { err: '#VALOR!' };
        if (verdade) return ev(n.a[1]);
        return n.a.length === 3 ? ev(n.a[2]) : false;
      }
      var vals = n.a.map(ev);
      if (nome === 'E' || nome === 'OU') {
        var fl = tbFxFlat(vals).filter(function (z) { return z != null && z !== ''; }); var er = fl.filter(tbEhErro)[0]; if (er) return er;
        if (!fl.length) return { err: '#VALOR!' };
        var bs = fl.map(function (z) { return typeof z === 'boolean' ? z : (typeof z === 'number' ? z !== 0 : null); });
        if (bs.indexOf(null) !== -1) return { err: '#VALOR!' };
        return nome === 'E' ? bs.every(Boolean) : bs.some(Boolean);
      }
      if (nome === 'NAO') { if (vals.length !== 1 || Array.isArray(vals[0])) return { err: '#VALOR!' }; if (tbEhErro(vals[0])) return vals[0]; return !(typeof vals[0] === 'boolean' ? vals[0] : tbFxNum(vals[0]) !== 0); }
      if (nome === 'ABS') { if (vals.length !== 1 || Array.isArray(vals[0])) return { err: '#VALOR!' }; var ab = tbFxNum(vals[0]); return tbEhErro(ab) ? ab : Math.abs(ab); }
      if (nome === 'ARRED') {
        if (vals.length < 1 || vals.length > 2 || Array.isArray(vals[0])) return { err: '#VALOR!' };
        var q = tbFxNum(vals[0]), d = vals.length === 2 ? tbFxNum(vals[1]) : 0; if (tbEhErro(q)) return q; if (tbEhErro(d)) return d;
        var f = Math.pow(10, Math.round(d)); return Math.sign(q) * Math.round(Math.abs(q) * f + 1e-9) / f;
      }
      if (nome === 'CONCAT') { var tx = tbFxFlat(vals).map(tbFxTexto); var e2 = tx.filter(tbEhErro)[0]; return e2 || tx.join(''); }
      var todos = tbFxFlat(vals), erro = todos.filter(tbEhErro)[0]; if (erro) return erro;
      if (nome === 'CONTARVAL') return todos.filter(function (z) { return z != null && z !== ''; }).length;
      // SOMA/MÉDIA/MIN/MAX/CONTAR: dentro de intervalos só contam números; argumentos soltos são convertidos
      var nums = [];
      n.a.forEach(function (arg, i) {
        var v1 = vals[i];
        if (Array.isArray(v1)) v1.forEach(function (z) { if (typeof z === 'number') nums.push(z); });
        else if (arg.t === 'ref') { if (typeof v1 === 'number') nums.push(v1); }
        else if (v1 != null && v1 !== '') { var nv = tbFxNum(v1); if (!tbEhErro(nv)) nums.push(nv); else if (nome !== 'CONTAR') return nums.push(nv); }
      });
      var bad = nums.filter(tbEhErro)[0]; if (bad) return bad;
      if (nome === 'CONTAR') return nums.length;
      if (nome === 'SOMA') return nums.reduce(function (s, z) { return s + z; }, 0);
      if (nome === 'MEDIA') return nums.length ? nums.reduce(function (s, z) { return s + z; }, 0) / nums.length : { err: '#DIV/0!' };
      if (nome === 'MIN') return nums.length ? Math.min.apply(null, nums) : 0;
      if (nome === 'MAX') return nums.length ? Math.max.apply(null, nums) : 0;
      return { err: '#NOME?' };
    }
  }
  return { err: '#VALOR!' };
}
// Devolve uma função valorDe(r,c) com memória (cada fórmula calcula-se uma vez) e deteção de referências circulares.
function tbCalcular(cells) {
  var memo = {}, pilha = {};
  var valorDe = function (r, c) {
    if (r < 0 || c < 0) return { err: '#REF!' };
    var k = tbCelKey(r, c), cel = cells[k];
    if (!cel || cel.v == null) return null;
    if (typeof cel.v !== 'string' || cel.v.charAt(0) !== '=') return cel.v;
    if (Object.prototype.hasOwnProperty.call(memo, k)) return memo[k];
    if (pilha[k]) return { err: '#CIRC!' };
    pilha[k] = true;
    var v;
    try {
      var pr = tbFxParseCache(cel.v);
      v = pr.erro ? { err: pr.erro } : tbFxEval(pr.ast, { celula: valorDe });
      if (Array.isArray(v)) v = v.length ? v[0] : null;
      if (typeof v === 'number' && !isFinite(v)) v = { err: '#NUM!' };
    } catch (e) { tbLog('calcular ' + k, e); v = { err: '#ERRO!' }; }
    delete pilha[k]; memo[k] = v; return v;
  };
  return valorDe;
}

// ── números e datas: vírgula decimal, "." de milhares ──
function tbNumPt(v, dec, milhares) {
  var neg = v < 0, s = Math.abs(v).toFixed(dec), partes = s.split('.'), int = partes[0];
  if (milhares) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg && Number(s) !== 0 ? '-' : '') + int + (partes[1] ? ',' + partes[1] : '');
}
function tbSerialParaData(v) { var d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000); return tbPad(d.getUTCDate()) + '.' + tbPad(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
function tbDataParaSerial(a, m, d) { var x = Date.UTC(a, m - 1, d); var t = new Date(x); if (t.getUTCFullYear() !== a || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null; return Math.round((x - Date.UTC(1899, 11, 30)) / 86400000); }
// fmt: null (geral) | 'txt' | 'n0'..'n6' | 'chf' | 'p0'..'p4' | 'data'
function tbFmtValor(v, fmt) {
  if (v == null) return '';
  if (tbEhErro(v)) return v.err;
  if (typeof v === 'boolean') return v ? 'VERDADEIRO' : 'FALSO';
  if (typeof v === 'string') return v;
  if (typeof v !== 'number') return String(v);
  if (fmt === 'txt') return String(v).replace('.', ',');
  if (fmt === 'data') return tbSerialParaData(v);
  if (fmt === 'chf') return 'CHF ' + tbNumPt(v, 2, true);
  if (fmt && fmt.charAt(0) === 'n') return tbNumPt(v, parseInt(fmt.slice(1), 10) || 0, true);
  if (fmt && fmt.charAt(0) === 'p') return tbNumPt(v * 100, parseInt(fmt.slice(1), 10) || 0, true) + '%';
  return String(Math.round(v * 1e10) / 1e10).replace('.', ',');
}
// Texto escrito pelo utilizador → valor guardado: {v, fmt?}. Fórmulas ficam como texto "=...".
function tbParseEntrada(txt) {
  var s = String(txt == null ? '' : txt);
  if (s.trim() === '') return { v: null };
  if (s.charAt(0) === "'") return { v: s.slice(1) };
  if (s.charAt(0) === '=') return { v: s.trim() };
  var t = s.trim(), m;
  if ((m = /^(?:CHF\s*)?([-+]?\d{1,3}(?:\.\d{3})+(?:,\d+)?|[-+]?\d+(?:[.,]\d+)?)$/i.exec(t))) {
    var corpo = m[1], chf = /^CHF/i.test(t);
    var num = /^[-+]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(corpo) ? parseFloat(corpo.replace(/\./g, '').replace(',', '.')) : parseFloat(corpo.replace(',', '.'));
    if (isFinite(num)) return chf ? { v: num, fmt: 'chf' } : { v: num };
  }
  if ((m = /^([-+]?\d+(?:[.,]\d+)?)\s*%$/.exec(t))) { var casas = (m[1].split(/[.,]/)[1] || '').length; return { v: parseFloat(m[1].replace(',', '.')) / 100, fmt: 'p' + Math.min(4, casas) }; }
  if ((m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(t))) { var sd = tbDataParaSerial(+m[3], +m[2], +m[1]); if (sd != null) return { v: sd, fmt: 'data' }; }
  if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) { var sd2 = tbDataParaSerial(+m[1], +m[2], +m[3]); if (sd2 != null) return { v: sd2, fmt: 'data' }; }
  if (/^(VERDADEIRO|TRUE)$/i.test(t)) return { v: true };
  if (/^(FALSO|FALSE)$/i.test(t)) return { v: false };
  return { v: s };
}

// ── reescrever referências numa fórmula (copiar/preencher e inserir/apagar/mover linhas e colunas) ──
function tbFxReescreve(formula, fn) {   // fn(refToken) → texto novo para esse token; o resto da fórmula fica igual
  if (typeof formula !== 'string' || formula.charAt(0) !== '=') return formula;
  var tk = tbFxTokens(formula.slice(1));
  if (tk.erro) return formula;
  var src = formula.slice(1), out = '', ult = 0;
  tk.tokens.forEach(function (x) { if (x.k === 'ref') { out += src.slice(ult, x.i) + fn(x); ult = x.f; } });
  return '=' + out + src.slice(ult);
}
function tbRefTexto(c, r, ac, ar) { return (ac ? '$' : '') + tbColLetra(c) + (ar ? '$' : '') + (r + 1); }
function tbFxDesloca(formula, dr, dc) {
  return tbFxReescreve(formula, function (x) {
    var r = x.ar ? x.r : x.r + dr, c = x.ac ? x.c : x.c + dc;
    return (r < 0 || c < 0) ? '#REF!' : tbRefTexto(c, r, x.ac, x.ar);
  });
}
// mapa = {l: {pt, ini, fim}, c: {pt, ini, fim}}; cada função devolve o índice novo ou -1 (apagado). Intervalos: ini/fim ajustam as pontas.
function tbFxRemapeia(formula, mapa) {
  if (typeof formula !== 'string' || formula.charAt(0) !== '=') return formula;
  var tk = tbFxTokens(formula.slice(1)); if (tk.erro) return formula;
  var src = formula.slice(1), t = tk.tokens, out = '', ult = 0;
  for (var i = 0; i < t.length; i++) {
    var x = t[i]; if (x.k !== 'ref') continue;
    var y = t[i + 1] && t[i + 1].k === 'op' && t[i + 1].v === ':' && t[i + 2] && t[i + 2].k === 'ref' ? t[i + 2] : null;
    if (y) {
      var a0 = Math.min(x.r, y.r), a1 = Math.max(x.r, y.r), b0 = Math.min(x.c, y.c), b1 = Math.max(x.c, y.c);
      var rgL = mapa.l.rng ? mapa.l.rng(a0, a1) : [mapa.l.ini(a0), mapa.l.fim(a1)], rgC = mapa.c.rng ? mapa.c.rng(b0, b1) : [mapa.c.ini(b0), mapa.c.fim(b1)];
      var r0 = rgL[0], r1 = rgL[1], c0 = rgC[0], c1 = rgC[1];
      var ok = r0 >= 0 && r1 >= 0 && c0 >= 0 && c1 >= 0 && r1 >= r0 && c1 >= c0;
      out += src.slice(ult, x.i) + (ok ? tbRefTexto(c0, r0, x.ac, x.ar) + ':' + tbRefTexto(c1, r1, y.ac, y.ar) : '#REF!'); ult = y.f; i += 2; continue;
    }
    var rr = mapa.l.pt(x.r), cc = mapa.c.pt(x.c);
    out += src.slice(ult, x.i) + (rr < 0 || cc < 0 ? '#REF!' : tbRefTexto(cc, rr, x.ac, x.ar)); ult = x.f;
  }
  return '=' + out + src.slice(ult);
}
// Fórmula "como no Excel em inglês" para exportar: nomes de funções em inglês, "," a separar argumentos e "." decimal.
function tbFxParaIngles(formula) {
  var src = String(formula).replace(/^\s*=/, ''), tk = tbFxTokens(src); if (tk.erro) return null;
  var out = '', ult = 0;
  tk.tokens.forEach(function (x) {
    out += src.slice(ult, x.i); ult = x.f;
    if (x.k === 'fn') { var n = tbFxNomeFuncao(x.v); out += n ? TB_FX_PARA_INGLES[n] : x.v; }
    else if (x.k === 'sep') out += ',';
    else if (x.k === 'num') out += String(x.v);
    else if (x.k === 'str') out += '"' + x.v.replace(/"/g, '""') + '"';
    else if (x.k === 'id') { var u = tbSemAcentosMaiusc(x.v); out += u === 'VERDADEIRO' ? 'TRUE' : u === 'FALSO' ? 'FALSE' : x.v; }
    else out += src.slice(x.i, x.f);
  });
  return '=' + out + src.slice(ult);
}

// ── o bloco 'grelha' ──────────────────────────────────────────────────────────────────────────────
// { id, tipo:'grelha', origem, nl, nc, cells:{A1:{v, f, s:{b,i,c,bg,al,bd}}}, cw:{col:px}, rh:{lin:px}, merges:[[r0,c0,r1,c1]],
//   cong (congelar a 1.ª linha), repCab (repetir o cabeçalho ao imprimir), aj1 (ajustar a 1 página de largura), orMan (orientação escolhida à mão), filtro:{col:texto} }
var TB_GR_FMTS = /^(txt|n[0-6]|chf|p[0-4]|data)$/;
var TB_GR_CORES = /^#[0-9a-fA-F]{6}$/;
function tbGrNovo(nl, nc) { return { id: tbNovoId(), tipo: 'grelha', origem: 'manual', nl: nl || TB_GR_NL, nc: nc || TB_GR_NC, cells: {}, cw: {}, rh: {}, merges: [], cong: false, repCab: true, aj1: true, orMan: false, filtro: {} }; }
function tbGrNorm(b) {
  var cells = {}, nl = Math.max(1, Math.min(TB_GR_MAX_NL, tbInt(b.nl) || TB_GR_NL)), nc = Math.max(1, Math.min(TB_GR_MAX_NC, tbInt(b.nc) || TB_GR_NC));
  Object.keys(b.cells && typeof b.cells === 'object' ? b.cells : {}).forEach(function (k) {
    var p = tbKeyCel(k), x = b.cells[k]; if (!p || !x || typeof x !== 'object' || p.r >= TB_GR_MAX_NL || p.c >= TB_GR_MAX_NC) return;
    var cel = {};
    if (typeof x.v === 'number' || typeof x.v === 'boolean') cel.v = x.v; else if (typeof x.v === 'string') cel.v = x.v.slice(0, 5000);
    if (typeof x.f === 'string' && TB_GR_FMTS.test(x.f)) cel.f = x.f;
    if (x.s && typeof x.s === 'object') {
      var s = {};
      if (x.s.b) s.b = true; if (x.s.i) s.i = true;
      if (typeof x.s.c === 'string' && TB_GR_CORES.test(x.s.c)) s.c = x.s.c; if (typeof x.s.bg === 'string' && TB_GR_CORES.test(x.s.bg)) s.bg = x.s.bg;
      if (x.s.al === 'l' || x.s.al === 'c' || x.s.al === 'r') s.al = x.s.al; if (typeof x.s.bd === 'string' && /^[trbl]{1,4}$/.test(x.s.bd)) s.bd = x.s.bd;
      if (Object.keys(s).length) cel.s = s;
    }
    if (cel.v == null && !cel.s && !cel.f) return;
    cells[k] = cel; nl = Math.max(nl, p.r + 1); nc = Math.max(nc, p.c + 1);
  });
  var mapaNum = function (o, max) { var r = {}; Object.keys(o && typeof o === 'object' ? o : {}).forEach(function (k) { var v = tbInt(o[k]), i = tbInt(k); if (v >= 20 && v <= 900 && i >= 0 && i < max) r[i] = v; }); return r; };
  var merges = (Array.isArray(b.merges) ? b.merges : []).filter(function (m) { return Array.isArray(m) && m.length === 4 && m.every(function (x) { return Number.isInteger(x) && x >= 0; }) && m[2] >= m[0] && m[3] >= m[1] && (m[2] > m[0] || m[3] > m[1]) && m[2] < TB_GR_MAX_NL && m[3] < TB_GR_MAX_NC; });
  var nao = {}; Object.keys(b.nao && typeof b.nao === 'object' ? b.nao : {}).forEach(function (k) { if ((b.nao[k] === true || b.nao[k] === false) && tbInt(k) < TB_GR_MAX_NC) nao[tbInt(k)] = b.nao[k]; });      // colunas que não se imprimem
  var filtro = {}; Object.keys(b.filtro && typeof b.filtro === 'object' ? b.filtro : {}).forEach(function (k) { if (typeof b.filtro[k] === 'string' && b.filtro[k]) filtro[tbInt(k)] = b.filtro[k].slice(0, 100); });
  return { id: b.id ? String(b.id) : tbNovoId(), tipo: 'grelha', origem: b.origem || 'manual', nl: nl, nc: nc, cells: cells, cw: mapaNum(b.cw, TB_GR_MAX_NC), rh: mapaNum(b.rh, TB_GR_MAX_NL), merges: merges, um: !!b.um, ncortar: !!b.ncortar, nencher: !!b.nencher, escMan: (typeof b.escMan === 'number' && b.escMan > 0) ? Math.max(0.3, Math.min(2.5, b.escMan)) : 0, cong: !!b.cong, repCab: b.repCab !== false, aj1: b.aj1 !== false, orMan: !!b.orMan, filtro: filtro, nao: nao };
}
// extensão com conteúdo (maiores índices de linha/coluna usados)
function tbGrUsado(b) {
  var r = -1, c = -1; Object.keys(b.cells).forEach(function (k) { var p = tbKeyCel(k); if (p) { if (p.r > r) r = p.r; if (p.c > c) c = p.c; } });
  b.merges.forEach(function (m) { if (m[2] > r) r = m[2]; if (m[3] > c) c = m[3]; });
  return { r: r, c: c };
}
function tbGrLarg(b, c) { return b.cw[c] || TB_LARG_COL; }
function tbGrAlt(b, r) { return b.rh[r] || TB_ALT_LIN; }
function tbGrAjusta(b, r, c) {
  var nl = Math.min(TB_GR_MAX_NL, Math.max(b.nl, r + 1)), nc = Math.min(TB_GR_MAX_NC, Math.max(b.nc, c + 1));
  return nl === b.nl && nc === b.nc ? b : Object.assign({}, b, { nl: nl, nc: nc });
}
function tbGrPoe(b, r, c, cel) {
  if (r >= TB_GR_MAX_NL || c >= TB_GR_MAX_NC) return b;
  var cells = Object.assign({}, b.cells), k = tbCelKey(r, c);
  if (!cel || (cel.v == null && !cel.f && !(cel.s && Object.keys(cel.s).length))) delete cells[k]; else cells[k] = cel;
  return tbGrAjusta(Object.assign({}, b, { cells: cells }), r, c);
}
function tbGrFusao(b, r, c) {      // se (r,c) está dentro de uma união devolve-a, senão null
  for (var i = 0; i < b.merges.length; i++) { var m = b.merges[i]; if (r >= m[0] && r <= m[2] && c >= m[1] && c <= m[3]) return m; }
  return null;
}
// Texto escrito → célula. O formato automático (data, %, CHF) só se aplica se a célula ainda não tiver formato.
function tbGrEscreve(b, r, c, txt) {
  var f = tbGrFusao(b, r, c); if (f && (f[0] !== r || f[1] !== c)) { r = f[0]; c = f[1]; }
  var e = tbParseEntrada(txt), ant = b.cells[tbCelKey(r, c)] || {}, cel = Object.assign({}, ant);
  if (e.v == null) delete cel.v; else cel.v = e.v;
  if (e.fmt && !ant.f) cel.f = e.fmt;
  if (e.v == null && !ant.s) return tbGrPoe(b, r, c, null);
  return tbGrPoe(b, r, c, cel);
}
function tbGrRawEdicao(cel) {
  if (!cel || cel.v == null) return '';
  var v = cel.v;
  if (typeof v === 'boolean') return v ? 'VERDADEIRO' : 'FALSO';
  if (typeof v === 'number') { if (cel.f === 'data') return tbSerialParaData(v); if (cel.f && cel.f.charAt(0) === 'p') return String(Math.round(v * 1e6) / 1e4).replace('.', ',') + '%'; return String(v).replace('.', ','); }
  if (typeof v === 'string' && v.charAt(0) !== '=') { var e = tbParseEntrada(v); if (e.v !== v) return "'" + v; }
  return String(v);
}
function tbGrCelulasDe(b, sel) {
  var out = [], r1 = Math.min(sel.r1, b.nl - 1), c1 = Math.min(sel.c1, b.nc - 1);
  for (var r = sel.r0; r <= r1; r++) for (var c = sel.c0; c <= c1; c++) out.push([r, c]);
  return out;
}
function tbGrAplicaSel(b, sel, fn) {
  var cells = Object.assign({}, b.cells);
  tbGrCelulasDe(b, sel).forEach(function (rc) {
    var k = tbCelKey(rc[0], rc[1]), nova = fn(Object.assign({}, cells[k] || {}));
    if (!nova || (nova.v == null && !nova.f && !(nova.s && Object.keys(nova.s).length))) delete cells[k]; else cells[k] = nova;
  });
  return Object.assign({}, b, { cells: cells });
}
function tbGrTodosTem(b, sel, chave) { return tbGrCelulasDe(b, sel).every(function (rc) { var c = b.cells[tbCelKey(rc[0], rc[1])]; return c && c.s && c.s[chave]; }); }
function tbGrEstilo(b, sel, patch) {
  return tbGrAplicaSel(b, sel, function (cel) {
    var s = Object.assign({}, cel.s || {});
    Object.keys(patch).forEach(function (k) { if (patch[k] === null || patch[k] === false || patch[k] === '') delete s[k]; else s[k] = patch[k]; });
    if (Object.keys(s).length) cel.s = s; else delete cel.s; return cel;
  });
}
function tbGrFormato(b, sel, fmt) { return tbGrAplicaSel(b, sel, function (cel) { if (fmt) cel.f = fmt; else delete cel.f; return cel; }); }
function tbGrCasas(fmt, delta) {   // + / − casas decimais
  var m = /^([np])(\d)$/.exec(fmt || ''); if (fmt === 'chf') return 'n2'; if (!m) return delta > 0 ? 'n' + Math.min(6, delta - 1 + 1) : fmt;
  return m[1] + Math.max(0, Math.min(m[1] === 'p' ? 4 : 6, +m[2] + delta));
}
function tbGrLimpa(b, sel) { return tbGrAplicaSel(b, sel, function (cel) { delete cel.v; return cel; }); }
// ── estrutura: inserir, apagar e mover linhas/colunas (as fórmulas acompanham as células) ──
function tbMapaInsere(i) { var f = function (x) { return x >= i ? x + 1 : x; }; return { pt: f, ini: f, fim: f }; }
function tbMapaApaga(i) { return { pt: function (x) { return x === i ? -1 : (x > i ? x - 1 : x); }, ini: function (x) { return x > i ? x - 1 : x; }, fim: function (x) { return x >= i ? x - 1 : x; } }; }
function tbMapaDePt(f) {      // permutação: um intervalo passa a cobrir as imagens de TODAS as suas linhas
  return { pt: f, ini: f, fim: f, rng: function (a, z) { var lo = 1e9, hi = -1; for (var x = a; x <= z && x - a < 3000; x++) { var y = f(x); if (y < lo) lo = y; if (y > hi) hi = y; } return [lo, hi]; } };
}
function tbMapaTroca(i, j) { return tbMapaDePt(function (x) { return x === i ? j : x === j ? i : x; }); }
function tbGrRemapeia(b, eixo, mapa) {
  var id = function (x) { return x; }, outro = { pt: id, ini: id, fim: id }, mp = eixo === 'l' ? { l: mapa, c: outro } : { l: outro, c: mapa };
  var cells = {};
  Object.keys(b.cells).forEach(function (k) {
    var p = tbKeyCel(k), ni = mapa.pt(eixo === 'l' ? p.r : p.c); if (ni < 0) return;
    var cel = b.cells[k]; if (typeof cel.v === 'string' && cel.v.charAt(0) === '=') cel = Object.assign({}, cel, { v: tbFxRemapeia(cel.v, mp) });
    cells[eixo === 'l' ? tbCelKey(ni, p.c) : tbCelKey(p.r, ni)] = cel;
  });
  var rem = function (o) { var r = {}; Object.keys(o).forEach(function (k) { var n = mapa.pt(+k); if (n >= 0) r[n] = o[k]; }); return r; };
  var merges = [];
  b.merges.forEach(function (m) {
    var ext = eixo === 'l' ? [m[0], m[2]] : [m[1], m[3]], par = mapa.rng ? mapa.rng(ext[0], ext[1]) : [mapa.ini(ext[0]), mapa.fim(ext[1])], a = par[0], z = par[1];
    if (a < 0 || z < 0 || z < a) return;
    var n = eixo === 'l' ? [a, m[1], z, m[3]] : [m[0], a, m[2], z];
    if (n[2] > n[0] || n[3] > n[1]) merges.push(n);
  });
  return Object.assign({}, b, { cells: cells, merges: merges, cw: eixo === 'c' ? rem(b.cw) : b.cw, rh: eixo === 'l' ? rem(b.rh) : b.rh, filtro: eixo === 'c' ? rem(b.filtro) : b.filtro, nao: eixo === 'c' ? rem(b.nao || {}) : (b.nao || {}) });
}
function tbGrInsere(b, eixo, i) {
  if (eixo === 'l' ? b.nl >= TB_GR_MAX_NL : b.nc >= TB_GR_MAX_NC) return b;
  var n = tbGrRemapeia(b, eixo, tbMapaInsere(i)); return eixo === 'l' ? Object.assign({}, n, { nl: b.nl + 1 }) : Object.assign({}, n, { nc: b.nc + 1 });
}
function tbGrRemove(b, eixo, i) {
  if (eixo === 'l' ? b.nl <= 1 : b.nc <= 1) return b;
  var n = tbGrRemapeia(b, eixo, tbMapaApaga(i)); return eixo === 'l' ? Object.assign({}, n, { nl: b.nl - 1 }) : Object.assign({}, n, { nc: b.nc - 1 });
}
function tbGrMove(b, eixo, i, d) {
  var j = i + d, max = eixo === 'l' ? b.nl : b.nc; if (j < 0 || j >= max) return b;
  return tbGrRemapeia(b, eixo, tbMapaTroca(i, j));
}
// ── ordenar linhas [r0..r1] pela coluna c (números antes de texto; vazios no fim) ──
function tbGrOrdena(b, c, asc, r0, r1) {
  var calc = tbCalcular(b.cells), linhas = [];
  for (var r = r0; r <= r1; r++) linhas.push({ r: r, v: calc(r, c) });
  var peso = function (v) { return v == null || v === '' ? 3 : (typeof v === 'number' ? 0 : (typeof v === 'boolean' ? 1 : (tbEhErro(v) ? 2.5 : 2))); };
  linhas.sort(function (x, y) {
    var px = peso(x.v), py = peso(y.v); if (px === 3 || py === 3) return px === py ? x.r - y.r : px - py;
    if (px !== py) return asc ? px - py : py - px;
    var cmp = typeof x.v === 'number' ? x.v - y.v : String(x.v).toLowerCase() < String(y.v).toLowerCase() ? -1 : String(x.v).toLowerCase() > String(y.v).toLowerCase() ? 1 : 0;
    return cmp !== 0 ? (asc ? cmp : -cmp) : x.r - y.r;
  });
  var novoIndice = {}; linhas.forEach(function (x, i) { novoIndice[x.r] = r0 + i; });
  var f = function (x) { return novoIndice[x] != null ? novoIndice[x] : x; };
  return tbGrRemapeia(b, 'l', tbMapaDePt(f));
}
// ── preencher para baixo, unir e copiar/colar ──
function tbGrCelulaDeslocada(cel, dr, dc) {
  var n = Object.assign({}, cel);
  if (typeof n.v === 'string' && n.v.charAt(0) === '=') n.v = tbFxDesloca(n.v, dr, dc);
  return n;
}
function tbGrPreenche(b, sel) {
  if (sel.r1 <= sel.r0) return b;
  var n = b;
  for (var c = sel.c0; c <= Math.min(sel.c1, b.nc - 1); c++) {
    var src = b.cells[tbCelKey(sel.r0, c)];
    for (var r = sel.r0 + 1; r <= Math.min(sel.r1, b.nl - 1); r++) n = tbGrPoe(n, r, c, src ? tbGrCelulaDeslocada(src, r - sel.r0, 0) : null);
  }
  return n;
}
function tbGrUne(b, sel) {
  if (sel.r0 === sel.r1 && sel.c0 === sel.c1) return b;
  var merges = b.merges.filter(function (m) { return m[2] < sel.r0 || m[0] > sel.r1 || m[3] < sel.c0 || m[1] > sel.c1; });
  merges.push([sel.r0, sel.c0, sel.r1, sel.c1]);
  var cells = Object.assign({}, b.cells);
  for (var r = sel.r0; r <= sel.r1; r++) for (var c = sel.c0; c <= sel.c1; c++) if (r !== sel.r0 || c !== sel.c0) { var k = tbCelKey(r, c), x = cells[k]; if (x) { var y = Object.assign({}, x); delete y.v; if (y.s || y.f) cells[k] = y; else delete cells[k]; } }
  return Object.assign({}, b, { cells: cells, merges: merges });
}
function tbGrSepara(b, sel) { return Object.assign({}, b, { merges: b.merges.filter(function (m) { return m[2] < sel.r0 || m[0] > sel.r1 || m[3] < sel.c0 || m[1] > sel.c1; }) }); }
function tbGrCopia(b, sel) {
  var calc = tbCalcular(b.cells), cels = [], tsv = [];
  for (var r = sel.r0; r <= Math.min(sel.r1, b.nl - 1); r++) {
    var fila = [], linha = [];
    for (var c = sel.c0; c <= Math.min(sel.c1, b.nc - 1); c++) { var cel = b.cells[tbCelKey(r, c)]; fila.push(cel ? JSON.parse(JSON.stringify(cel)) : null); linha.push(tbFmtValor(calc(r, c), cel && cel.f).replace(/[\t\r\n]+/g, ' ')); }
    cels.push(fila); tsv.push(linha.join('\t'));
  }
  return { r0: sel.r0, c0: sel.c0, cels: cels, tsv: tsv.join('\n') };
}
function tbGrCola(b, r, c, clip) {      // as fórmulas colam-se com as referências relativas deslocadas
  var n = b, dr = r - clip.r0, dc = c - clip.c0;
  clip.cels.forEach(function (fila, i) { fila.forEach(function (cel, j) { if (r + i < TB_GR_MAX_NL && c + j < TB_GR_MAX_NC) n = tbGrPoe(n, r + i, c + j, cel ? tbGrCelulaDeslocada(cel, dr, dc) : null); }); });
  return n;
}
function tbGrColaTexto(b, r, c, matriz) {
  var n = b;
  matriz.forEach(function (fila, i) { fila.forEach(function (x, j) { if (r + i < TB_GR_MAX_NL && c + j < TB_GR_MAX_NC) n = tbGrEscreve(n, r + i, c + j, x); }); });
  return n;
}
// ── de e para outras formas de tabela ──
function tbGrDeMatriz(m) {
  var b = tbGrNovo(Math.max(TB_GR_NL, m.length), Math.max(TB_GR_NC, m.reduce(function (n, r) { return Math.max(n, r.length); }, 0)));
  m.slice(0, TB_GR_MAX_NL).forEach(function (fila, r) { fila.slice(0, TB_GR_MAX_NC).forEach(function (x, c) { b = tbGrEscreve(b, r, c, x); }); });
  return b;
}
// Tabelas (da revisão ou de um documento) empilhadas numa só grelha; a linha de cabeçalhos fica a negrito.
function tbGrMatrizDeTabelas(tabs) {
  var m = [], negrito = [];
  tabs.forEach(function (t, i) {
    if (i > 0) m.push([]);
    if (t.titulo) { m.push([t.titulo]); negrito.push(m.length - 1); }
    m.push(t.cols.map(function (c) { return c.n; })); negrito.push(m.length - 1);
    t.rows.forEach(function (r) { m.push(r.c.slice()); });
  });
  return { m: m, negrito: negrito };
}
function tbGrDeTabelas(tabs) {
  var x = tbGrMatrizDeTabelas(tabs), b = tbGrDeMatriz(x.m);
  x.negrito.forEach(function (r) { b = tbGrEstilo(b, { r0: r, c0: 0, r1: r, c1: b.nc - 1 }, { b: true }); });
  var cw = Object.assign({}, b.cw); tabs.forEach(function (t) { t.cols.forEach(function (c, i) { if (c.w) cw[i] = Math.max(cw[i] || 0, Math.min(400, 40 + c.w * 40)); }); });
  b = Object.assign({}, b, { cw: cw, origem: tabs.length && tabs[0].origem ? tabs[0].origem : 'manual' });
  return b;
}
function tbGrAcrescentaTabelas(b, tabs) {   // junta tabelas ao fim de uma grelha existente (duas linhas abaixo do último conteúdo)
  var x = tbGrMatrizDeTabelas(tabs), u = tbGrUsado(b), r0 = u.r < 0 ? 0 : u.r + 2, n = b;
  if (r0 + x.m.length > TB_GR_MAX_NL) return null;
  x.m.forEach(function (fila, i) { fila.slice(0, TB_GR_MAX_NC).forEach(function (v, j) { n = tbGrEscreve(n, r0 + i, j, v); }); });
  x.negrito.forEach(function (r) { n = tbGrEstilo(n, { r0: r0 + r, c0: 0, r1: r0 + r, c1: Math.max(0, n.nc - 1) }, { b: true }); });
  return n;
}
function tbGrParaTabela(b) {   // grelha → bloco 'tabela' (valores como se vêem)
  var calc = tbCalcular(b.cells), u = tbGrUsado(b), m = [];
  for (var r = 0; r <= u.r; r++) { var f = []; for (var c = 0; c <= u.c; c++) f.push(tbFmtValor(calc(r, c), (b.cells[tbCelKey(r, c)] || {}).f)); m.push(f); }
  var lim = tbLimpaMatriz(m); if (!lim.length) lim = [['']];
  var negrito = false; for (var c0 = 0; c0 <= u.c; c0++) { var x0 = b.cells[tbCelKey(0, c0)]; if (x0 && x0.s && x0.s.b) negrito = true; }
  return tbBlocoFinal(tbBlocoDeMatriz(lim, { origem: b.origem || 'manual', cabecalho: b.cong || negrito || tbDetetaCabecalho(lim) }));
}
function tbOrientacaoCalc(b) {   // muitas colunas → horizontal (a largura útil na vertical é ~715 px)
  var u = tbGrUsado(b), w = 0; for (var c = 0; c <= u.c; c++) w += tbGrLarg(b, c);
  return w > 715 ? 'horizontal' : 'vertical';
}
function tbTipoFolha(blocos) {   // deduz o tipo do conteúdo: não há coluna "tipo" na base
  var t = 'documento'; (blocos || []).forEach(function (b) { if (b && b.tipo === 'grelha') t = 'calculo'; });
  return t;
}
function tbIconeTipo(blocos) { return tbTipoFolha(blocos) === 'calculo' ? '📊' : '📄'; }
// Os três tipos que o utilizador vê (deduzidos dos blocos; importar de imagem/PDF/CSV não é um tipo: a folha fica num destes três).
function tbTipoTres(blocos) { var t = 'blocos'; (blocos || []).forEach(function (b) { if (b && b.tipo === 'grelha') t = 'calculo'; }); if (t !== 'calculo' && tbTemRico(blocos)) t = 'word'; return t; }
function tbRotuloTipo(blocos) { var t = tbTipoTres(blocos); return t === 'calculo' ? '📊 Folha de cálculo (Excel)' : t === 'word' ? '📝 Documento (Word)' : '▦ Blocos livres'; }
function tbNColunas(blocos) {   // nº de colunas do conteúdo (maior tabela/grelha); 0 se não houver
  var n = 0; (blocos || []).forEach(function (b) { if (!b) return; var c = b.tipo === 'grelha' ? tbGrUsado(b).c + 1 : (b.tipo === 'tabela' && b.cols ? b.cols.length : 0); if (c > n) n = c; });
  return n;
}
function tbFmtCriado(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? '' : tbPad(d.getDate()) + '.' + tbPad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + tbPad(d.getHours()) + ':' + tbPad(d.getMinutes()); }
// ── xlsx: importar (valores, fórmulas, formatos de número, larguras, alturas, uniões) e exportar ──
function tbFmtDeXlsx(X, z) {
  if (!z || z === 'General') return null;
  if (/%/.test(z)) { var m = /0\.(0+)/.exec(z); return 'p' + (m ? Math.min(4, m[1].length) : 0); }
  if (/chf/i.test(z)) return 'chf';
  var zz = String(z).replace(/([dmyDMY])\.(?=[dmyDMY])/g, '$1\\.');
  try { if (X.SSF.is_date(zz)) return 'data'; } catch (e) { tbLog('formato de data', e); }
  var d = /0\.(0+)/.exec(z); if (d) return 'n' + Math.min(6, d[1].length);
  if (/^[#,]*0$/.test(z) || /#,##0$/.test(z)) return 'n0';
  return null;
}
function tbGrDeFolhaXlsx(X, ws) {
  var b = tbGrNovo(); if (!ws || !ws['!ref']) return b;
  var rg = X.utils.decode_range(ws['!ref']), cells = {}, mr = 0, mc = 0;
  for (var r = 0; r <= Math.min(rg.e.r, TB_GR_MAX_NL - 1); r++) for (var c = 0; c <= Math.min(rg.e.c, TB_GR_MAX_NC - 1); c++) {
    var x = ws[X.utils.encode_cell({ r: r, c: c })]; if (!x) continue;
    var cel = {};
    if (x.f) cel.v = '=' + String(x.f);
    else if (x.t === 'n') cel.v = x.v; else if (x.t === 'b') cel.v = !!x.v; else if (x.t === 'd') { var d = new Date(x.v); cel.v = Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(1899, 11, 30)) / 86400000); }
    else if (x.t === 'e') cel.v = String(x.w || '#ERRO!'); else if (x.v != null) cel.v = String(x.v);
    var f = x.t === 'n' || x.f ? tbFmtDeXlsx(X, x.z) : null; if (f) cel.f = f;
    if (cel.v == null) continue;
    cells[tbCelKey(r, c)] = cel; mr = Math.max(mr, r); mc = Math.max(mc, c);
  }
  b.cells = cells; b.nl = Math.max(TB_GR_NL, mr + 5); b.nc = Math.max(TB_GR_NC, mc + 2);
  (ws['!cols'] || []).forEach(function (cl, i) { if (cl && i < TB_GR_MAX_NC) { var px = cl.wpx || (cl.wch ? Math.round(cl.wch * 7 + 5) : 0); if (px >= 20 && px <= 900 && Math.abs(px - TB_LARG_COL) > 2) b.cw[i] = px; } });
  (ws['!rows'] || []).forEach(function (rw, i) { if (rw && i < TB_GR_MAX_NL) { var px = rw.hpx || (rw.hpt ? Math.round(rw.hpt * 4 / 3) : 0); if (px >= 20 && px <= 900 && Math.abs(px - TB_ALT_LIN) > 2) b.rh[i] = px; } });
  (ws['!merges'] || []).forEach(function (m) { if (m.e.r < TB_GR_MAX_NL && m.e.c < TB_GR_MAX_NC && (m.e.r > m.s.r || m.e.c > m.s.c)) b.merges.push([m.s.r, m.s.c, m.e.r, m.e.c]); });
  return tbGrNorm(b);
}
var TB_XLSX_Z = { chf: '"CHF" #,##0.00', data: 'dd\\.mm\\.yyyy', n0: '#,##0', n1: '#,##0.0', n2: '#,##0.00', n3: '#,##0.000', n4: '#,##0.0000', n5: '#,##0.00000', n6: '#,##0.000000', p0: '0%', p1: '0.0%', p2: '0.00%', p3: '0.000%', p4: '0.0000%' };
function tbGrParaXlsx(X, b) {
  var calc = tbCalcular(b.cells), u = tbGrUsado(b), ws = {};
  Object.keys(b.cells).forEach(function (k) {
    var cel = b.cells[k], p = tbKeyCel(k), v = calc(p.r, p.c), x = {};
    if (v == null && !cel.v) return;
    if (tbEhErro(v)) { x.t = 'e'; x.v = 0x2A; x.w = v.err; }
    else if (typeof v === 'number') { x.t = 'n'; x.v = v; if (cel.f && TB_XLSX_Z[cel.f]) x.z = TB_XLSX_Z[cel.f]; }
    else if (typeof v === 'boolean') { x.t = 'b'; x.v = v; }
    else if (v == null) return; else { x.t = 's'; x.v = String(v); }
    if (typeof cel.v === 'string' && cel.v.charAt(0) === '=') { var f = tbFxParaIngles(cel.v); if (f) x.f = f.slice(1); }
    ws[X.utils.encode_cell({ r: p.r, c: p.c })] = x;
  });
  ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, u.r), c: Math.max(0, u.c) } });
  var cols = [], rows = [];
  for (var c = 0; c <= u.c; c++) cols.push({ wpx: tbGrLarg(b, c) });
  for (var r = 0; r <= u.r; r++) rows.push(b.rh[r] ? { hpx: b.rh[r] } : {});
  ws['!cols'] = cols; ws['!rows'] = rows;
  if (b.merges.length) ws['!merges'] = b.merges.map(function (m) { return { s: { r: m[0], c: m[1] }, e: { r: m[2], c: m[3] } }; });
  return ws;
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
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
// FASE 4 — DOCUMENTO TIPO WORD. Uma folha "Word" tem um bloco 'rico': { html, cab, rod, num }. O html guarda-se SEMPRE limpo
// (tbRicoLimpa: só etiquetas e estilos conhecidos, sem scripts, sem src, sem base64); as imagens vão como <img data-path="…">
// (o ficheiro está no bucket) e o endereço assinado só se põe na hora de mostrar. As folhas antigas (tabela/texto/imagem)
// continuam a abrir no editor de blocos, com um botão para as converter para o editor Word.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════
var TB_RICO_VAZIO = '<p><br></p>';
var TB_RICO_IMG_PATH = /^[0-9a-fA-F-]{8,40}\/[0-9a-fA-F-]{8,40}\/[0-9a-fA-F-]{8,40}\.jpg$/;
var TB_RICO_IGNORAR = { SCRIPT: 1, STYLE: 1, HEAD: 1, TITLE: 1, META: 1, LINK: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, SVG: 1, MATH: 1, FORM: 1, INPUT: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, NOSCRIPT: 1, TEMPLATE: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, APPLET: 1, BASE: 1 };
var TB_RICO_BLOCO = { P: 1, DIV: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, UL: 1, OL: 1, LI: 1, TABLE: 1, BLOCKQUOTE: 1, PRE: 1, HR: 1, TR: 1, TD: 1, TH: 1, CENTER: 1 };
var TB_RICO_MAX_NOS = 30000;
var TB_COR_NOMES = { black: '#000000', white: '#ffffff', red: '#ff0000', blue: '#0000ff', green: '#008000', yellow: '#ffff00', gray: '#808080', grey: '#808080', orange: '#ffa500', purple: '#800080', silver: '#c0c0c0' };
function tbHex2(n) { n = Math.max(0, Math.min(255, parseInt(n, 10) || 0)); return (n < 16 ? '0' : '') + n.toString(16); }
function tbCorHex(v) {
  v = String(v == null ? '' : v).trim().toLowerCase();
  var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(v);
  if (m) return m[1].length === 3 ? '#' + m[1].replace(/./g, function (x) { return x + x; }) : v;
  m = /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/.exec(v);
  if (m) { if (m[4] != null && parseFloat(m[4]) === 0) return ''; return '#' + tbHex2(m[1]) + tbHex2(m[2]) + tbHex2(m[3]); }
  return TB_COR_NOMES[v] || '';
}
var TB_TAM_NOMES = { 'xx-small': 9, 'x-small': 10, small: 13, medium: 16, large: 18, 'x-large': 24, 'xx-large': 32, 'xxx-large': 48 };
function tbPx(v, max) {
  var m = /^(-?\d+(?:\.\d+)?)(px|pt)?$/.exec(String(v).trim()); if (!m) return null;
  var n = parseFloat(m[1]) * (m[2] === 'pt' ? 4 / 3 : 1); if (!(n >= 0)) return null;
  return Math.min(max || 4000, Math.round(n * 10) / 10);
}
function tbRicoBordaValor(v) {
  v = String(v).trim().toLowerCase();
  if (v === 'none' || v === '0' || v === '0px' || v === 'hidden') return 'none';
  var m = /^(\d+(?:\.\d+)?)(px|pt)?\s+(solid|dashed|dotted|double|groove|ridge|inset|outset)\s+(.+)$/.exec(v);
  if (!m) return '';
  var w = parseFloat(m[1]) * (m[2] === 'pt' ? 4 / 3 : 1), cor = tbCorHex(m[4]);
  if (!(w > 0) || !cor) return w === 0 ? 'none' : '';
  return Math.max(1, Math.min(4, Math.round(w))) + 'px solid ' + cor;
}
// Lista branca de estilos: devolve o texto do atributo style já limpo ('' se nada serve).
function tbRicoEstilo(txt, tag) {
  var saida = {}, bloco = !!TB_RICO_BLOCO[tag] || tag === 'TABLE';
  String(txt || '').split(';').forEach(function (d) {
    var i = d.indexOf(':'); if (i < 0) return;
    var k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim().toLowerCase();
    if (!v || v.indexOf('url(') !== -1 || v.indexOf('expression') !== -1 || v.indexOf('\\') !== -1 || v.indexOf('@') !== -1) return;
    var c, n;
    if (k === 'color') { c = tbCorHex(v); if (c) saida.color = c; }
    else if (k === 'background-color' || (k === 'background' && tbCorHex(v))) { c = tbCorHex(v); if (c) saida['background-color'] = c; }
    else if (k === 'font-size') { n = TB_TAM_NOMES[v] || tbPx(v, 400); if (n) saida['font-size'] = Math.max(8, Math.min(72, Math.round(n))) + 'px'; }
    else if (k === 'font-weight') { if (/^(bold|bolder|[6-9]00)$/.test(v)) saida['font-weight'] = 'bold'; }
    else if (k === 'font-style') { if (v === 'italic' || v === 'oblique') saida['font-style'] = 'italic'; }
    else if (k === 'text-decoration' || k === 'text-decoration-line') {
      var u = v.indexOf('underline') !== -1, s = v.indexOf('line-through') !== -1;
      if (u || s) saida['text-decoration'] = (u ? 'underline' : '') + (u && s ? ' ' : '') + (s ? 'line-through' : '');
    }
    else if (k === 'text-align') { if (bloco) { if (v === 'start') v = 'left'; if (v === 'end') v = 'right'; if (/^(left|right|center|justify)$/.test(v)) saida['text-align'] = v; } }
    else if (k === 'margin-left') { if (bloco && tag !== 'TD' && tag !== 'TH' && tag !== 'TABLE') { n = tbPx(v, 400); if (n) saida['margin-left'] = Math.round(n) + 'px'; } }
    else if (k === 'width') {
      if (/^\d+(\.\d+)?%$/.test(v)) { n = parseFloat(v); if (n > 0 && n <= 100) saida.width = (Math.round(n * 100) / 100) + '%'; }
      else if (tag === 'COL' || tag === 'TD' || tag === 'TH' || tag === 'TABLE') { n = tbPx(v, 4000); if (n) saida.width = Math.round(n) + 'px'; }
    }
    else if (k === 'vertical-align') { if ((tag === 'TD' || tag === 'TH') && /^(top|middle|bottom)$/.test(v)) saida['vertical-align'] = v; }
    else if (k === 'list-style-type') { if (/^(disc|circle|square|decimal|lower-alpha|upper-alpha|lower-roman|upper-roman)$/.test(v)) saida['list-style-type'] = v; }
    else if (k === 'border' || k === 'border-top' || k === 'border-right' || k === 'border-bottom' || k === 'border-left') {
      if (tag === 'TD' || tag === 'TH' || tag === 'TABLE') { var bv = tbRicoBordaValor(v); if (bv) saida[k] = bv; }
    }
  });
  return Object.keys(saida).map(function (k) { return k + ':' + saida[k]; }).join(';');
}
function tbRicoInt(v, max) { var n = parseInt(v, 10); return isNaN(n) ? 0 : Math.max(0, Math.min(max, n)); }
function tbRicoEhBloco(el) { return el && el.nodeType === 1 && !!TB_RICO_BLOCO[el.tagName]; }
function tbRicoTemBloco(el) { for (var c = el.firstChild; c; c = c.nextSibling) { if (tbRicoEhBloco(c)) return true; } return false; }
function tbRicoCopiaCelula(src, novo) {
  var cs = tbRicoInt(src.getAttribute('colspan'), 60), rs = tbRicoInt(src.getAttribute('rowspan'), 200);
  if (cs > 1) novo.setAttribute('colspan', String(cs)); if (rs > 1) novo.setAttribute('rowspan', String(rs));
  var st = tbRicoEstilo(src.getAttribute('style'), novo.tagName);
  var bg = tbCorHex(src.getAttribute('bgcolor')); if (bg && st.indexOf('background-color') === -1) st += (st ? ';' : '') + 'background-color:' + bg;
  var al = String(src.getAttribute('align') || '').toLowerCase(); if (/^(left|right|center|justify)$/.test(al) && st.indexOf('text-align') === -1) st += (st ? ';' : '') + 'text-align:' + al;
  if (st) novo.setAttribute('style', st);
}
// Limpa HTML não fiável (colado, importado, lido da base) para o formato do editor. opc.urls: caminho → endereço (só para mostrar);
// opc.semImagens: tira as imagens (modelos).
function tbRicoLimpa(html, opc) {
  opc = opc || {};
  var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + String(html == null ? '' : html) + '</body></html>', 'text/html');
  var saida = doc.createElement('div'), nos = { n: 0 };
  var estiloDe = function (el, tag, extra) {
    var st = tbRicoEstilo(el.getAttribute && el.getAttribute('style'), tag);
    if (extra) st += (st && extra ? ';' : '') + extra;
    var al = el.getAttribute && String(el.getAttribute('align') || '').toLowerCase();
    if (al && TB_RICO_BLOCO[tag] && /^(left|right|center|justify)$/.test(al) && st.indexOf('text-align') === -1) st += (st ? ';' : '') + 'text-align:' + al;
    return st;
  };
  var poe = function (el, st) { if (st) el.setAttribute('style', st); return el; };
  var tabela = function (src, dest, prof) {
    var t = doc.createElement('table'), tb = doc.createElement('tbody'), cg = null;
    poe(t, estiloDe(src, 'TABLE'));
    var linhas = function (pai) {
      for (var c = pai.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 1) continue;
        var tg = c.tagName;
        if (tg === 'TR') {
          var tr = doc.createElement('tr');
          for (var x = c.firstChild; x; x = x.nextSibling) {
            if (x.nodeType !== 1 || (x.tagName !== 'TD' && x.tagName !== 'TH')) continue;
            if (++nos.n > TB_RICO_MAX_NOS) return;
            var td = doc.createElement(x.tagName.toLowerCase()); tbRicoCopiaCelula(x, td); percorre(x, td, prof + 1); if (!td.firstChild) td.appendChild(doc.createElement('br')); tr.appendChild(td);
          }
          if (tr.firstChild) tb.appendChild(tr);
        } else if (tg === 'THEAD' || tg === 'TBODY' || tg === 'TFOOT') linhas(c);
        else if (tg === 'COLGROUP' && !cg) {
          cg = doc.createElement('colgroup');
          for (var k = c.firstChild; k; k = k.nextSibling) if (k.nodeType === 1 && k.tagName === 'COL') { var col = doc.createElement('col'); poe(col, estiloDe(k, 'COL')); cg.appendChild(col); }
        }
      }
    };
    linhas(src);
    if (!tb.firstChild) return;
    if (cg && cg.firstChild) t.appendChild(cg);
    t.appendChild(tb); dest.appendChild(t);
  };
  var percorre = function (src, dest, prof) {
    if (prof > 40) return;
    for (var c = src.firstChild; c; c = c.nextSibling) {
      if (++nos.n > TB_RICO_MAX_NOS) return;
      if (c.nodeType === 3) { if (c.nodeValue) dest.appendChild(doc.createTextNode(c.nodeValue)); continue; }
      if (c.nodeType !== 1) continue;
      var tag = c.tagName, el;
      if (TB_RICO_IGNORAR[tag]) continue;
      if (tag === 'BR') { dest.appendChild(doc.createElement('br')); continue; }
      if (tag === 'HR') { if (/\btb-qp\b/.test(c.getAttribute('class') || '')) dest.appendChild(poe(doc.createElement('div'), '')).setAttribute('data-qp', '1'); continue; }
      if (tag === 'IMG') {
        var path = c.getAttribute('data-path');
        if (opc.semImagens || !path || !TB_RICO_IMG_PATH.test(path)) continue;
        el = doc.createElement('img'); el.setAttribute('data-path', path);
        var iw = tbRicoInt(c.getAttribute('data-w'), 20000), ih = tbRicoInt(c.getAttribute('data-h'), 20000);
        if (iw) el.setAttribute('data-w', String(iw)); if (ih) el.setAttribute('data-h', String(ih));
        var larg = /width:\s*(\d+(?:\.\d+)?)%/.exec(c.getAttribute('style') || '');
        el.setAttribute('style', 'width:' + (larg ? Math.max(5, Math.min(100, Math.round(parseFloat(larg[1])))) : 100) + '%' + (opc.vista && iw && ih ? ';aspect-ratio:' + iw + '/' + ih : ''));
        if (opc.urls) { if (opc.urls[path]) el.setAttribute('src', opc.urls[path]); else el.setAttribute('data-sem-url', '1'); }
        el.setAttribute('alt', ''); dest.appendChild(el); continue;
      }
      if (tag === 'DIV' && c.getAttribute('data-qp') === '1') { el = doc.createElement('div'); el.setAttribute('data-qp', '1'); dest.appendChild(el); continue; }
      if (tag === 'TABLE') { tabela(c, dest, prof); continue; }
      if (tag === 'B' || tag === 'STRONG') { el = doc.createElement('strong'); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(poe(el, estiloDe(c, 'STRONG'))); continue; }
      if (tag === 'I' || tag === 'EM' || tag === 'CITE') { el = doc.createElement('em'); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(poe(el, estiloDe(c, 'EM'))); continue; }
      if (tag === 'U' || tag === 'INS') { el = doc.createElement('u'); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(el); continue; }
      if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') { el = doc.createElement('s'); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(el); continue; }
      if (tag === 'SPAN' || tag === 'FONT' || tag === 'A' || tag === 'SUB' || tag === 'SUP' || tag === 'CODE' || tag === 'SMALL' || tag === 'MARK' || tag === 'LABEL') {
        var extra = '';
        if (tag === 'FONT') { var fc = tbCorHex(c.getAttribute('color')); if (fc) extra = 'color:' + fc; }
        if (tag === 'MARK') extra = 'background-color:#ffff00';
        var st = estiloDe(c, 'SPAN', extra);
        if (st) { el = poe(doc.createElement('span'), st); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(el); }
        else percorre(c, dest, prof + 1);
        continue;
      }
      if (tag === 'H1' || tag === 'H2' || tag === 'H3' || tag === 'H4' || tag === 'H5' || tag === 'H6') { el = doc.createElement(/^H[1-3]$/.test(tag) ? tag.toLowerCase() : 'h3'); percorre(c, el, prof + 1); dest.appendChild(poe(el, estiloDe(c, 'H1'))); continue; }
      if (tag === 'P') { el = doc.createElement('p'); percorre(c, el, prof + 1); dest.appendChild(poe(el, estiloDe(c, 'P'))); continue; }
      if (tag === 'UL' || tag === 'OL') { el = doc.createElement(tag.toLowerCase()); percorre(c, el, prof + 1); if (el.firstChild) dest.appendChild(poe(el, estiloDe(c, tag))); continue; }
      if (tag === 'LI') { el = doc.createElement('li'); percorre(c, el, prof + 1); dest.appendChild(poe(el, estiloDe(c, 'LI'))); continue; }
      if (tag === 'DIV' || tag === 'CENTER' || tag === 'BLOCKQUOTE' || tag === 'PRE' || tag === 'SECTION' || tag === 'ARTICLE' || tag === 'HEADER' || tag === 'FOOTER' || tag === 'MAIN' || tag === 'FIGURE' || tag === 'FIGCAPTION') {
        var ex = tag === 'CENTER' ? 'text-align:center' : '';
        if (tbRicoTemBloco(c)) percorre(c, dest, prof + 1);
        else { el = doc.createElement('p'); percorre(c, el, prof + 1); dest.appendChild(poe(el, estiloDe(c, 'P', ex))); }
        continue;
      }
      percorre(c, dest, prof + 1);       // etiqueta desconhecida: fica só o conteúdo
    }
  };
  percorre(doc.body, saida, 0);
  // Texto e elementos "em linha" soltos na raiz passam a parágrafos.
  var fim = doc.createElement('div'), p = null;
  var blocoRaiz = { P: 1, H1: 1, H2: 1, H3: 1, UL: 1, OL: 1, TABLE: 1 };
  for (var n = saida.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 1 && (blocoRaiz[n.tagName] || (n.tagName === 'DIV' && n.getAttribute('data-qp') === '1'))) { p = null; fim.appendChild(n.cloneNode(true)); }
    else if (n.nodeType === 1 && n.tagName === 'LI') { p = null; var ul = doc.createElement('ul'); ul.appendChild(n.cloneNode(true)); fim.appendChild(ul); }
    else { if (!p) { p = doc.createElement('p'); fim.appendChild(p); } p.appendChild(n.cloneNode(true)); }
  }
  Array.prototype.forEach.call(fim.querySelectorAll('p,h1,h2,h3,li,td,th'), function (x) { if (!x.firstChild) x.appendChild(doc.createElement('br')); });      // um bloco vazio precisa de <br> para ter altura e cursor
  if (!fim.firstChild) return TB_RICO_VAZIO;
  return fim.innerHTML;
}
function tbRicoTexto(html) {
  var d = new DOMParser().parseFromString('<!doctype html><html><body>' + String(html || '') + '</body></html>', 'text/html');
  return (d.body.textContent || '').replace(/\s+/g, ' ').trim();
}
function tbRicoCaminhos(html) { var o = [], r = /data-path="([^"]+)"/g, m; while ((m = r.exec(String(html || '')))) { if (o.indexOf(m[1]) === -1 && TB_RICO_IMG_PATH.test(m[1])) o.push(m[1]); } return o; }
function tbRicoTrocaCaminhos(html, fn) { return String(html || '').replace(/data-path="([^"]+)"/g, function (t, p) { var n = fn(p); return 'data-path="' + (n || p) + '"'; }); }
function tbNovoBlocoRico(html) { return { id: tbNovoId(), tipo: 'rico', origem: 'manual', html: html || TB_RICO_VAZIO, cab: '', rod: '', num: true }; }
function tbTemRico(blocos) { var r = false; (blocos || []).forEach(function (b) { if (b && b.tipo === 'rico') r = true; }); return r; }
function tbBlocoRico(blocos) { var r = null; (blocos || []).forEach(function (b) { if (!r && b && b.tipo === 'rico') r = b; }); return r; }
function tbNormRico(b) {
  return { id: b.id ? String(b.id) : tbNovoId(), tipo: 'rico', origem: b.origem || 'manual', html: b.html != null ? String(b.html) : TB_RICO_VAZIO, cab: b.cab != null ? String(b.cab).slice(0, 300) : '', rod: b.rod != null ? String(b.rod).slice(0, 300) : '', num: b.num !== false };
}
function tbEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function tbEscMultilinha(s) { return tbEsc(s).replace(/\r?\n/g, '<br>'); }
// Blocos antigos (tabela / texto / imagem / grelha) → html do editor Word.
function tbBlocosParaRicoHtml(blocos) {
  var out = [];
  (blocos || []).forEach(function (b0) {
    var b = b0;
    if (!b) return;
    if (b.tipo === 'grelha') b = tbGrParaTabela(b);
    if (b.tipo === 'tabela') {
      var soma = 0; b.cols.forEach(function (c) { soma += tbLarg(c.w); });
      var bd = 'border:1px solid #000000';
      if (b.titulo) out.push('<h3>' + tbEsc(b.titulo) + '</h3>');
      var h = '<table style="width:100%"><colgroup>' + b.cols.map(function (c) { return '<col style="width:' + (Math.round(tbLarg(c.w) / soma * 10000) / 100) + '%">'; }).join('') + '</colgroup><tbody>';
      h += '<tr>' + b.cols.map(function (c) { return '<th style="' + bd + ';background-color:#e5e7eb"><strong>' + (tbEscMultilinha(c.n) || '<br>') + '</strong></th>'; }).join('') + '</tr>';
      b.rows.forEach(function (r) { h += '<tr>' + r.c.map(function (x) { return '<td style="' + bd + '">' + (tbEscMultilinha(x) || '<br>') + '</td>'; }).join('') + '</tr>'; });
      out.push(h + '</tbody></table><p><br></p>');
    } else if (b.tipo === 'texto') {
      var linhas = String(b.texto || '');
      var inner = tbEscMultilinha(linhas) || '<br>';
      if (b.neg) inner = '<strong>' + inner + '</strong>';
      out.push(b.tam === 'g' ? '<h2>' + inner + '</h2>' : (b.tam === 'p' ? '<p><span style="font-size:11px">' + inner + '</span></p>' : '<p>' + inner + '</p>'));
    } else if (b.tipo === 'imagem' && b.path && TB_RICO_IMG_PATH.test(b.path)) {
      out.push('<p' + (b.centrar ? ' style="text-align:center"' : '') + '><img data-path="' + tbEsc(b.path) + '"' + (b.w ? ' data-w="' + b.w + '"' : '') + (b.h ? ' data-h="' + b.h + '"' : '') + ' style="width:' + tbLargImg(b.larg) + '%"></p>');
    }
  });
  return out.join('') || TB_RICO_VAZIO;
}
// Tabelas do documento Word → blocos 'tabela' (para abrir como folha de cálculo).
function tbRicoParaTabelas(html) {
  var d = new DOMParser().parseFromString('<!doctype html><html><body>' + String(html || '') + '</body></html>', 'text/html'), out = [];
  Array.prototype.forEach.call(d.body.querySelectorAll('table'), function (t) {
    var mx = tbMatrizDeTabelaEl(t); if (!mx.length) return;
    var ant = t.previousElementSibling, tit = ant && /^H[1-3]$/.test(ant.tagName) ? tbLimpaCelula(ant.textContent || '') : '';
    out.push(tbBlocoDeMatriz(mx, { origem: 'manual', titulo: tit, cabecalho: tbDetetaCabecalho(mx) }));
  });
  return out;
}
// Posição do cursor como "n.º de carateres desde o início" (para o anular/refazer).
function tbCaretOffset(raiz) {
  var sel = window.getSelection(); if (!sel || !sel.rangeCount || !raiz.contains(sel.anchorNode)) return null;
  var r = document.createRange(); r.selectNodeContents(raiz); r.setEnd(sel.anchorNode, sel.anchorOffset);
  return r.toString().length;
}
function tbCaretPor(raiz, off) {
  if (off == null) return;
  var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n, resto = off, alvo = null, pos = 0;
  while ((n = w.nextNode())) { var l = n.nodeValue.length; if (resto <= l) { alvo = n; pos = resto; break; } resto -= l; }
  var sel = window.getSelection(), r = document.createRange();
  try { if (alvo) { r.setStart(alvo, pos); } else { r.selectNodeContents(raiz); r.collapse(false); } r.collapse(true); sel.removeAllRanges(); sel.addRange(r); } catch (e) { tbLog('repor o cursor', e); }
}

// Modelo "sem conteúdo": sem imagens e com as células das tabelas vazias (menos a 1.ª linha); o resto do texto fica.
function tbRicoClona(html, limpar) {
  if (!limpar) return html;
  var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + tbRicoLimpa(html, { semImagens: true }) + '</body></html>', 'text/html');
  Array.prototype.forEach.call(doc.body.querySelectorAll('table'), function (t) { Array.prototype.forEach.call(t.rows, function (tr, i) { if (i === 0) return; Array.prototype.forEach.call(tr.cells, function (td) { td.innerHTML = '<br>'; }); }); });
  return tbRicoLimpa(doc.body.innerHTML);
}

// ── escolher colunas, ajustar à A4, letra ──
var TB_FS_PADRAO = 13;            // px (≈ 9,75 pt)
function tbPt(px) { return Math.round(px * 75) / 100; }
// Uma coluna sem NENHUM dado (só o cabeçalho) não se imprime por defeito (o = null = automático); o utilizador pode mostrá-la (o = false) ou escondê-la (o = true).
function tbColVaziaTab(b, i) { if (!b.rows.length) return false; for (var r = 0; r < b.rows.length; r++) if (String(b.rows[r].c[i] == null ? '' : b.rows[r].c[i]).trim() !== '') return false; return true; }
function tbColOculta(b, i) { var o = b.cols[i].o; return o === true || (o !== false && tbColVaziaTab(b, i)); }
function tbColsVis(b) { var v = b.cols.map(function (c, i) { return i; }).filter(function (i) { return !tbColOculta(b, i); }); return v.length ? v : [0]; }
function tbColsAuto(b) { return b.cols.map(function (c, i) { return i; }).filter(function (i) { return b.cols[i].o == null && tbColVaziaTab(b, i); }); }
function tbGrVazias(b) { var u = tbGrUsado(b), tem = {}, vz = {}; Object.keys(b.cells).forEach(function (k) { var q = tbKeyCel(k); if (q && q.r >= 1) { var v = b.cells[k].v; if (v != null && String(v).trim() !== '') tem[q.c] = true; } }); if (u.r >= 1) for (var c = 0; c <= u.c; c++) if (!tem[c]) vz[c] = true; return vz; }
function tbGrColOculta(b, c, vz) { var n = (b.nao || {})[c]; return n === true || (n !== false && !!vz[c]); }
function tbGrColsMostradas(b) { var u = tbGrUsado(b), vz = tbGrVazias(b), o = []; for (var c = 0; c <= Math.max(0, u.c); c++) if (!tbGrColOculta(b, c, vz)) o.push(c); return o.length ? o : [0]; }
function tbColPeso(c) { return c.wp > 0 ? c.wp : tbLarg(c.w); }
function tbTabLargPx(b, W) { var vis = tbColsVis(b), soma = 0; vis.forEach(function (i) { soma += tbColPeso(b.cols[i]); }); return vis.map(function (i) { return W * tbColPeso(b.cols[i]) / soma; }); }
// ── repartir a largura pelas colunas: dá espaço a quem tem texto comprido (menos quebras → linhas mais baixas) ──
function tbPrepM(M) { return M.map(function (r) { return r.map(function (t) { return String(t == null ? '' : t).split('\n').map(function (l) { return l.length; }); }); }); }
function tbAltM(LL, ws, cw, lh, pad, inteiro) {        // altura estimada da matriz com as larguras ws (px); inteiro=false: linhas fracionárias (para otimizar sem "degraus")
  var h = 0;
  for (var r = 0; r < LL.length; r++) {
    var m = 1;
    for (var c = 0; c < ws.length; c++) { var n = 0, ls = LL[r][c]; for (var k = 0; k < ls.length; k++) { var x = ls[k] * cw * 1.08 / Math.max(8, ws[c] - 12); n += inteiro ? Math.max(1, Math.ceil(x)) : Math.max(1, x); } if (n > m) m = n; }
    h += m * lh + pad;
  }
  return h;
}
function tbRepartirLargs(M, LL, Wb, cw, lh, pad, passos) {
  var nc = M[0].length, mw = [], i, soma = 0;
  for (i = 0; i < nc; i++) { var pal = 1; for (var r = 0; r < M.length; r++) String(M[r][i] == null ? '' : M[r][i]).split(/\s+/).forEach(function (w) { if (w.length > pal) pal = w.length; }); mw.push(Math.min(pal, 12) * cw * 1.08 + 14); soma += mw[i]; }
  if (soma >= Wb) return mw.map(function (x) { return x * Wb / soma; });
  var ws = mw.slice(), resto = Wb - soma, passo = Math.max(1.5, resto / (passos || 50));
  while (resto > 0.5) {
    var d = Math.min(passo, resto), melhor = 0, melhorAlt = 1e18;
    for (i = 0; i < nc; i++) { ws[i] += d; var a = tbAltM(LL, ws, cw, lh, pad, false); ws[i] -= d; if (a < melhorAlt - 1e-9) { melhorAlt = a; melhor = i; } }
    ws[melhor] += d; resto -= d;
  }
  return ws;
}
function tbMatrizVis(b) { var vis = tbColsVis(b); return [vis.map(function (i) { return b.cols[i].n || ''; })].concat(b.rows.map(function (r) { return vis.map(function (i) { return r.c[i] || ''; }); })); }
// Altura estimada da tabela com a repartição de larguras de b e a letra fs (px).
function tbTabAltura(b, fs, W) {
  var M = tbMatrizVis(b), LL = tbPrepM(M), ws = tbTabLargPx(b, W);
  return tbAltM(LL, ws, fs * 0.6, fs * 1.4, 9, true) + (b.titulo ? fs * 1.6 + 6 : 0);
}
function tbPagsMin(S, h0, Hp) { return Hp - h0 <= 1 ? 99 : Math.max(1, Math.ceil((S - h0) / (Hp - h0) - 1e-9)); }     // páginas para uma altura S, com o cabeçalho (h0) repetido em cada página
// 'uma' = "Tudo numa página": a maior letra com que cabe em largura E altura (só ilegível → várias páginas).
// 'ajustar': primeiro o MENOR nº de páginas com letra legível (≥ 7,5 pt), depois a MAIOR letra que cabe nesse nº de páginas.
function tbTabAjusta(b, pg, modo) {
  var W = pg.w - 2 * TB_PAD_T, Hp = pg.h - 2 * TB_PAD_T - 24 - 92, vis = tbColsVis(b), M = tbMatrizVis(b), LL = tbPrepM(M), LL0 = LL.slice(0, 1);
  var grande = M.length > 150, passoF = grande ? 2 : 0.5, cache = {};
  var avalia = function (f) {
    if (cache[f]) return cache[f];
    var cw = f * 0.6, lh = f * 1.4, ws = tbRepartirLargs(M, LL, W, cw, lh, 9, grande ? 20 : 50);
    var S = (tbAltM(LL, ws, cw, lh, 9, true) + (b.titulo ? f * 1.6 + 6 : 0)) * 1.03, h0 = tbAltM(LL0, ws, cw, lh, 9, true);
    return (cache[f] = { ws: ws, pags: tbPagsMin(S, h0, Hp) });
  };
  var minFs = 10.7, f, fs = 0, res = null, cabe = false;          // 10,7 px = 8 pt
  if (modo === 'uma') {
    for (f = 22; f >= minFs - 1e-9; f -= passoF) { var a = avalia(f); if (a.pags <= 1) { fs = f; res = a; cabe = true; break; } }
  }
  if (!fs) {
    var nMin = avalia(minFs).pags;
    for (f = 22; f >= minFs - 1e-9; f -= passoF) { var a2 = avalia(f); if (a2.pags <= nMin) { fs = f; res = a2; break; } }
    if (!fs) { fs = minFs; res = avalia(minFs); }
  }
  var cols = b.cols.slice(); vis.forEach(function (i, k) { cols[i] = Object.assign({}, b.cols[i], { wp: Math.round(res.ws[k] * 10) / 10 }); });
  return Object.assign({}, b, { cols: cols, fs: Math.round(fs * 2) / 2, um: modo === 'uma' && cabe, _cabe: cabe, _paginas: res.pags });
}
var TbFluxoCache = {};
function tbUsaFluxo(blocos) { return (blocos || []).some(function (b) { return b && b.tipo === 'tabela'; }); }       // tabelas imprimem-se como fluxo de páginas (largura toda, letra legível, linhas que passam de página)
function tbTemFs(blocos) { return (blocos || []).some(function (b) { return b && b.tipo === 'tabela' && b.fs > 0; }); }
// Folhas antigas com letra escolhida imprimem-se como fluxo de páginas (cabeçalho repetido); as outras ficam como sempre.
function tbDocParaFluxo(d) {
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], pts = [];
  var efetivo = function (b) {
    var e = b;
    if (!(b.fs > 0)) {              // letra automática: calcula-se agora, para a orientação atual (não se grava)
      var k = JSON.stringify([b.cols, b.rows, b.titulo, d.orientacao, !!b.um]);
      if (!TbFluxoCache[k]) { if (Object.keys(TbFluxoCache).length > 40) TbFluxoCache = {}; TbFluxoCache[k] = tbTabAjusta(b, pg, b.um ? 'uma' : 'ajustar'); }
      e = TbFluxoCache[k];
    }
    pts.push(tbPt(e.fs)); return e;
  };
  var w = tbSemanaIso(d.data_doc), cab = '<h2>' + tbEsc(d.titulo || ' ') + '</h2><p style="font-size:12px"><strong>' + tbEsc(w ? tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + ' · KW ' + w.semana + '/' + w.ano : '') + (d.etiqueta ? '  ·  ' + tbEsc(d.etiqueta) : '') + '</strong></p>';
  var html = cab + (d.blocos || []).map(function (b) { return b.tipo === 'tabela' ? tbTabelaParaRico(efetivo(b)) : tbBlocosParaRicoHtml([b]); }).join('');
  var tabs = (d.blocos || []).filter(function (b) { return b.tipo === 'tabela'; });
  return Object.assign({}, d, { blocos: [Object.assign(tbNovoBlocoRico(html), { id: 'fluxo', num: true, pad: TB_PAD_T, pt: pts.length ? Math.min.apply(null, pts) : 0, igual: tabs.some(function (b) { return b.ncortar; }), cortar: !tabs.some(function (b) { return b.ncortar; }), encher: !tabs.some(function (b) { return b.nencher; }) })] });
}
function tbTabelaParaRico(b) {
  var vis = tbColsVis(b), ws = tbTabLargPx(b, 100), fs = b.fs > 0 ? b.fs : TB_FS_PADRAO, bd = 'border:1px solid #000000';
  var h = b.titulo ? '<h3>' + tbEsc(b.titulo) + '</h3>' : '';
  h += '<table style="width:100%;font-size:' + fs + 'px"><colgroup>' + ws.map(function (w) { return '<col style="width:' + (Math.round(w * 100) / 100) + '%">'; }).join('') + '</colgroup><tbody>';
  h += '<tr>' + vis.map(function (i) { return '<th style="' + bd + ';background-color:#e5e7eb"><strong>' + (tbEscMultilinha(b.cols[i].n) || '<br>') + '</strong></th>'; }).join('') + '</tr>';
  b.rows.forEach(function (r) { h += '<tr>' + vis.map(function (i) { return '<td style="' + bd + '">' + (tbEscMultilinha(r.c[i]) || '<br>') + '</td>'; }).join('') + '</tr>'; });
  return h + '</tbody></table><p><br></p>';
}
function tbEscalaCalc(b, pgw, total) {
  var W = pgw - 2 * TB_PAD;
  if (b.escMan > 0) return b.escMan;
  return b.aj1 ? Math.min(1.6, W / Math.max(1, total)) : 1;
}

// ── tabelas dentro do editor (trabalham sobre o DOM; células unidas com colspan/rowspan) ──
function tbTabGrelha(tab) {
  var g = [], rows = tab.rows, nc = 0;
  for (var r = 0; r < rows.length; r++) {
    g[r] = g[r] || [];
    var c = 0;
    for (var i = 0; i < rows[r].cells.length; i++) {
      var td = rows[r].cells[i];
      while (g[r][c]) c++;
      var rs = Math.max(1, td.rowSpan || 1), cs = Math.max(1, td.colSpan || 1);
      for (var a = 0; a < rs && r + a < rows.length; a++) { g[r + a] = g[r + a] || []; for (var b = 0; b < cs; b++) g[r + a][c + b] = { td: td, r: r, c: c }; }
      c += cs;
    }
  }
  g.forEach(function (l) { nc = Math.max(nc, l.length); });
  return { g: g, nl: rows.length, nc: nc };
}
function tbTabPos(G, td) {
  for (var r = 0; r < G.g.length; r++) for (var c = 0; c < G.g[r].length; c++) { var e = G.g[r][c]; if (e && e.td === td) return { r: e.r, c: e.c }; }
  return null;
}
function tbEstiloMapa(el) {
  var m = {}, ks = [];
  String(el.getAttribute('style') || '').split(';').forEach(function (d) { var i = d.indexOf(':'); if (i < 0) return; var k = d.slice(0, i).trim(), v = d.slice(i + 1).trim(); if (k) { if (!(k in m)) ks.push(k); m[k] = v; } });
  return { m: m, ks: ks };
}
function tbEstiloPoe(el, k, v) {       // v === null apaga
  var e = tbEstiloMapa(el);
  if (v === null) { delete e.m[k]; e.ks = e.ks.filter(function (x) { return x !== k; }); } else { if (!(k in e.m)) e.ks.push(k); e.m[k] = v; }
  var s = e.ks.map(function (x) { return x + ':' + e.m[x]; }).join(';');
  if (s) el.setAttribute('style', s); else el.removeAttribute('style');
}
function tbCelNova(ref) {
  var td = document.createElement('td'), st = [];
  if (ref) String(ref.getAttribute('style') || '').split(';').forEach(function (d) { var k = d.split(':')[0].trim(); if (/^(border|vertical-align)/.test(k)) st.push(d.trim()); });
  if (st.length) td.setAttribute('style', st.join(';'));
  td.appendChild(document.createElement('br')); return td;
}
function tbTabLargs(tab, nc) {            // larguras das colunas em % (soma 100)
  var cg = tab.querySelector('colgroup'), ws = [], ok = !!cg && cg.children.length === nc;
  if (ok) for (var i = 0; i < nc; i++) { var w = cg.children[i].style && cg.children[i].style.width; if (!w || !/%$/.test(w)) { ok = false; break; } ws.push(parseFloat(w)); }
  if (!ok) { ws = []; for (var j = 0; j < nc; j++) ws.push(100 / Math.max(1, nc)); }
  return ws;
}
function tbTabEscreveLargs(tab, ws) {
  var soma = 0; ws.forEach(function (w) { soma += w; });
  var cg = tab.querySelector('colgroup');
  if (cg) cg.parentNode.removeChild(cg);
  cg = document.createElement('colgroup');
  ws.forEach(function (w) { var c = document.createElement('col'); c.setAttribute('style', 'width:' + (Math.round(w / soma * 10000) / 100) + '%'); cg.appendChild(c); });
  tab.insertBefore(cg, tab.firstChild);
}
function tbTabInsereLinha(tab, k) {          // antes da linha k (0..nl)
  var G = tbTabGrelha(tab), tr = document.createElement('tr'), vistos = [], refl = Math.max(0, Math.min(k, G.nl - 1));
  for (var c = 0; c < G.nc; c++) {
    var acima = k > 0 && G.g[k - 1] ? G.g[k - 1][c] : null, abaixo = k < G.nl && G.g[k] ? G.g[k][c] : null;
    if (acima && abaixo && acima.td === abaixo.td) { if (vistos.indexOf(acima.td) === -1) { vistos.push(acima.td); acima.td.rowSpan = (acima.td.rowSpan || 1) + 1; } continue; }
    tr.appendChild(tbCelNova(G.g[refl] && G.g[refl][c] ? G.g[refl][c].td : null));
  }
  var linhas = tab.rows, antes = k < linhas.length ? linhas[k] : null, pai = antes ? antes.parentNode : linhas[linhas.length - 1].parentNode;
  pai.insertBefore(tr, antes);
}
function tbTabInsereColuna(tab, k) {         // antes da coluna k (0..nc)
  var G = tbTabGrelha(tab), vistos = [], ws = tbTabLargs(tab, G.nc);
  for (var r = 0; r < G.nl; r++) {
    var esq = k > 0 && G.g[r] ? G.g[r][k - 1] : null, dir = k < G.nc && G.g[r] ? G.g[r][k] : null;
    if (esq && dir && esq.td === dir.td) { if (vistos.indexOf(esq.td) === -1) { vistos.push(esq.td); esq.td.colSpan = (esq.td.colSpan || 1) + 1; } continue; }
    var linha = tab.rows[r], antes = null;
    for (var i = 0; i < linha.cells.length; i++) { var pos = tbTabPos(G, linha.cells[i]); if (pos && pos.c >= k) { antes = linha.cells[i]; break; } }
    linha.insertBefore(tbCelNova(esq ? esq.td : (dir ? dir.td : null)), antes);
  }
  var nova = 100 / (G.nc + 1), esc = G.nc / (G.nc + 1);
  ws = ws.map(function (w) { return w * esc; }); ws.splice(k, 0, nova);
  tbTabEscreveLargs(tab, ws);
}
function tbTabApagaLinha(tab, r) {
  var G = tbTabGrelha(tab), tratados = [];
  if (G.nl <= 1) { if (tab.parentNode) tab.parentNode.removeChild(tab); return; }
  for (var c = 0; c < G.nc; c++) {
    var e = G.g[r] && G.g[r][c]; if (!e || tratados.indexOf(e.td) !== -1) continue; tratados.push(e.td);
    var rs = e.td.rowSpan || 1; if (rs <= 1) continue;
    if (e.r === r) {
      var prox = tab.rows[r + 1], antes = null;
      for (var i = 0; i < prox.cells.length; i++) { var pp = tbTabPos(G, prox.cells[i]); if (pp && pp.c > e.c) { antes = prox.cells[i]; break; } }
      e.td.rowSpan = rs - 1; if (rs - 1 === 1) e.td.removeAttribute('rowspan');
      prox.insertBefore(e.td, antes);
    } else { e.td.rowSpan = rs - 1; if (rs - 1 === 1) e.td.removeAttribute('rowspan'); }
  }
  var linha = tab.rows[r]; linha.parentNode.removeChild(linha);
}
function tbTabApagaColuna(tab, c) {
  var G = tbTabGrelha(tab), tratados = [], ws = tbTabLargs(tab, G.nc);
  if (G.nc <= 1) { if (tab.parentNode) tab.parentNode.removeChild(tab); return; }
  for (var r = 0; r < G.nl; r++) {
    var e = G.g[r] && G.g[r][c]; if (!e || tratados.indexOf(e.td) !== -1) continue; tratados.push(e.td);
    var cs = e.td.colSpan || 1;
    if (cs > 1) { e.td.colSpan = cs - 1; if (cs - 1 === 1) e.td.removeAttribute('colspan'); } else e.td.parentNode.removeChild(e.td);
  }
  ws.splice(c, 1); tbTabEscreveLargs(tab, ws);
}
function tbTabTemConteudo(td) { return (td.textContent || '').replace(/ /g, ' ').trim() !== '' || !!td.querySelector('img'); }
function tbTabUne(tab, r0, c0, r1, c1) {
  var G = tbTabGrelha(tab), mudou = true;
  while (mudou) {
    mudou = false;
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
      var e = G.g[r] && G.g[r][c]; if (!e) continue;
      var er1 = e.r + (e.td.rowSpan || 1) - 1, ec1 = e.c + (e.td.colSpan || 1) - 1;
      if (e.r < r0) { r0 = e.r; mudou = true; } if (e.c < c0) { c0 = e.c; mudou = true; } if (er1 > r1) { r1 = er1; mudou = true; } if (ec1 > c1) { c1 = ec1; mudou = true; }
    }
  }
  var alvo = G.g[r0][c0].td, vistos = [alvo];
  for (var rr = r0; rr <= r1; rr++) for (var cc = c0; cc <= c1; cc++) {
    var x = G.g[rr] && G.g[rr][cc]; if (!x || vistos.indexOf(x.td) !== -1) continue; vistos.push(x.td);
    if (tbTabTemConteudo(x.td)) {
      if (!tbTabTemConteudo(alvo)) while (alvo.firstChild) alvo.removeChild(alvo.firstChild); else alvo.appendChild(document.createElement('br'));
      while (x.td.firstChild) alvo.appendChild(x.td.firstChild);
    }
    x.td.parentNode.removeChild(x.td);
  }
  if (c1 > c0) alvo.colSpan = c1 - c0 + 1; else alvo.removeAttribute('colspan');
  if (r1 > r0) alvo.rowSpan = r1 - r0 + 1; else alvo.removeAttribute('rowspan');
  if (!alvo.firstChild) alvo.appendChild(document.createElement('br'));
  return { r0: r0, c0: c0, r1: r1, c1: c1 };
}
function tbTabSepara(tab, td) {
  var G = tbTabGrelha(tab), pos = tbTabPos(G, td); if (!pos) return;
  var rs = td.rowSpan || 1, cs = td.colSpan || 1; if (rs === 1 && cs === 1) return;
  td.removeAttribute('rowspan'); td.removeAttribute('colspan');
  for (var r = pos.r; r < pos.r + rs; r++) for (var c = pos.c; c < pos.c + cs; c++) {
    if (r === pos.r && c === pos.c) continue;
    var linha = tab.rows[r]; if (!linha) continue; var antes = null;
    for (var i = 0; i < linha.cells.length; i++) { var p = tbTabPos(G, linha.cells[i]); if (p && p.c > c && linha.cells[i] !== td) { antes = linha.cells[i]; break; } }
    linha.insertBefore(tbCelNova(td), antes);
  }
}
function tbTabCelulasDe(tab, f) {          // células (únicas) dentro do retângulo f = {r0,c0,r1,c1}
  var G = tbTabGrelha(tab), out = [];
  for (var r = f.r0; r <= f.r1; r++) for (var c = f.c0; c <= f.c1; c++) { var e = G.g[r] && G.g[r][c]; if (e && out.indexOf(e.td) === -1) out.push(e.td); }
  return out;
}
function tbTabBordos(tab, f, modo) {      // modo: todos | nenhum | contorno
  var G = tbTabGrelha(tab), todas = tbTabCelulasDe(tab, f), linha = '1px solid #000000', lados = ['border', 'border-top', 'border-right', 'border-bottom', 'border-left'];
  todas.forEach(function (td) {
    lados.forEach(function (k) { tbEstiloPoe(td, k, null); });
    if (modo === 'todos') tbEstiloPoe(td, 'border', linha);
    else if (modo === 'nenhum') tbEstiloPoe(td, 'border', 'none');
    else {
      var pos = tbTabPos(G, td), r1 = pos.r + (td.rowSpan || 1) - 1, c1 = pos.c + (td.colSpan || 1) - 1;
      tbEstiloPoe(td, 'border', 'none');
      if (pos.r === f.r0) tbEstiloPoe(td, 'border-top', linha);
      if (r1 === f.r1) tbEstiloPoe(td, 'border-bottom', linha);
      if (pos.c === f.c0) tbEstiloPoe(td, 'border-left', linha);
      if (c1 === f.c1) tbEstiloPoe(td, 'border-right', linha);
    }
  });
}
function tbTabNova(nl, nc) {
  var ws = [], i, j, h = '<table style="width:100%"><colgroup>';
  for (i = 0; i < nc; i++) h += '<col style="width:' + (Math.round(10000 / nc) / 100) + '%">';
  h += '</colgroup><tbody>';
  for (i = 0; i < nl; i++) { h += '<tr>'; for (j = 0; j < nc; j++) h += '<td style="border:1px solid #000000"><br></td>'; h += '</tr>'; }
  return h + '</tbody></table>';
}
function tbMoveLargura(tab, ci, delta) {    // aumenta/diminui a coluna ci (em % da tabela) à custa da vizinha
  var G = tbTabGrelha(tab), ws = tbTabLargs(tab, G.nc), j = ci + 1 < G.nc ? ci + 1 : ci - 1; if (j < 0) return;
  var a = ws[ci] + delta, b = ws[j] - delta;
  if (a < 4 || b < 4) return;
  ws[ci] = a; ws[j] = b; tbTabEscreveLargs(tab, ws);
}

// ── barra e botões do editor Word ──
function TbRBtn(p) {
  return tbH('button', { type: 'button', 'aria-label': p.rot, title: p.rot, disabled: p.disabled, 'aria-pressed': p.ativo ? true : undefined,
    onMouseDown: function (e) { e.preventDefault(); }, onClick: p.onClick,
    style: Object.assign({ minWidth: 34, minHeight: 34, padding: '2px 8px', borderRadius: 10, fontSize: 15, fontWeight: 800, fontFamily: 'inherit', cursor: p.disabled ? 'not-allowed' : 'pointer', opacity: p.disabled ? 0.45 : 1,
      background: p.ativo ? TB_ACENTO : T.surface2, color: p.ativo ? TB_ACENTO_TXT : T.text, border: p.ativo ? '2px solid ' + TB_ACENTO : tbBorda() }, p.style || {}) }, p.children);
}
function TbRSel(p) {
  return tbH('select', { 'aria-label': p.rot, title: p.rot, value: p.valor, onChange: function (e) { var v = e.target.value; p.onMudar(v); }, style: Object.assign(tbEstiloInput(), { width: 'auto', minHeight: 34, padding: '2px 6px', fontSize: 14 }) },
    p.opcoes.map(function (o) { return tbH('option', { key: o.v, value: o.v }, o.rot); }));
}
var TB_RICO_TAMANHOS = [10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48];
var TB_RICO_CSS =
  '.tb-rico,.tb-rico-c{font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.4;color:#000;word-break:break-word;overflow-wrap:anywhere}' +
  '.tb-rico p,.tb-rico-c p{margin:0 0 8px}.tb-rico h1,.tb-rico-c h1{font-size:26px;line-height:1.2;margin:0 0 10px}.tb-rico h2,.tb-rico-c h2{font-size:21px;line-height:1.2;margin:0 0 9px}.tb-rico h3,.tb-rico-c h3{font-size:17px;line-height:1.25;margin:0 0 8px}' +
  '.tb-rico ul,.tb-rico ol,.tb-rico-c ul,.tb-rico-c ol{margin:0 0 8px;padding-left:28px}' +
  '.tb-rico table,.tb-rico-c table{border-collapse:collapse;table-layout:fixed;width:100%;margin:0 0 10px}' +
  '.tb-rico td,.tb-rico th,.tb-rico-c td,.tb-rico-c th{padding:4px 6px;vertical-align:top;word-break:break-word;overflow-wrap:anywhere;text-align:left}.tb-rico th,.tb-rico-c th{font-weight:bold}' +
  '.tb-rico img,.tb-rico-c img{max-width:100%;height:auto;display:inline-block;vertical-align:bottom}' +
  '.tb-rico img:not([src]),.tb-rico-c img:not([src]){background:#eee;border:1px solid #bbb;min-height:24px;min-width:48px}' +
  '.tb-rico{outline:none;min-height:60vh}.tb-rico .tb-img-sel{outline:3px solid ' + TB_ACENTO + ';outline-offset:1px}' +
  '.tb-rico td.tb-cs,.tb-rico th.tb-cs{background-image:linear-gradient(rgba(6,182,212,.28),rgba(6,182,212,.28))}' +
  '.tb-rico.tb-faixa ::selection{background:transparent}' +
  '.tb-rico div[data-qp]{border-top:2px dashed #888;margin:10px 0;height:0;position:relative;user-select:none}.tb-rico div[data-qp]::after{content:"quebra de página";position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:#fff;color:#666;font-size:11px;padding:0 6px}' +
  '.tb-rico-c div[data-qp]{height:0;margin:0;border:0}' +
  '.tb-ex td,.tb-ex th{padding-top:calc(4px + var(--tb-x,0px)) !important;padding-bottom:calc(4px + var(--tb-x,0px)) !important}';
function TbRicoCabRod(p) {
  var b = p.bloco;
  return tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
    tbH('div', { style: { fontWeight: 900, marginBottom: 8 } }, 'Cabeçalho e rodapé (repetem-se em todas as páginas)'),
    tbH('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
      tbH('div', { style: { flex: 1, minWidth: 200 } }, tbH(TbRotulo, { texto: 'Cabeçalho' }), tbH(TbInput, { valor: b.cab, max: 300, rot: 'Cabeçalho', placeholder: 'Ex.: Nome da empresa', onMudar: function (v) { p.onMuda({ cab: v }); } })),
      tbH('div', { style: { flex: 1, minWidth: 200 } }, tbH(TbRotulo, { texto: 'Rodapé' }), tbH(TbInput, { valor: b.rod, max: 300, rot: 'Rodapé', placeholder: 'Ex.: Contacto', onMudar: function (v) { p.onMuda({ rod: v }); } }))),
    tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800, marginTop: 8 } },
      tbH('input', { type: 'checkbox', checked: b.num, onChange: function (e) { p.onMuda({ num: e.target.checked }); }, style: { width: 22, height: 22 }, 'aria-label': 'Numerar as páginas' }), 'Numerar as páginas (Página 1 de N)'));
}
// O editor em si: uma zona editável (contenteditable) com o seu próprio histórico (anular/refazer) e uma barra de ferramentas.
// É "não controlado": o html só é lido no arranque e quando alguém de fora o muda (importação, anexos, conversões).
function TbEditorRico(p) {
  var ref = React.useRef(null);
  var S = React.useRef(null);
  if (!S.current) S.current = { passado: [], futuro: [], atual: { html: tbRicoLimpa(p.html), caret: null }, t: null, emitido: p.html, tam: 14, sel: null, imgSel: null, ancora: null, faixa: null, resize: null };
  var st = S.current;
  var _e = React.useState({ neg: false, it: false, sub: false, ris: false, bloco: 'p', alin: 'left', ul: false, ol: false, tab: false, img: false, faixa: false, podeA: false, podeR: false });
  var est = _e[0], setEst = _e[1];
  var _n = React.useState({ nl: 3, nc: 3, aberto: false }); var nt = _n[0], setNt = _n[1];
  var urlsRef = React.useRef(p.urls); urlsRef.current = p.urls;
  var onChangeRef = React.useRef(p.onChange); onChangeRef.current = p.onChange;
  var foto = function () { return tbRicoLimpa(ref.current.innerHTML); };
  var prepara = function () {
    var el = ref.current; if (!el) return;
    Array.prototype.forEach.call(el.querySelectorAll('div[data-qp]'), function (d) { d.setAttribute('contenteditable', 'false'); });
    if (!el.firstChild) el.innerHTML = TB_RICO_VAZIO;
  };
  var aplica = function (html, caret) {
    var el = ref.current; if (!el) return;
    el.innerHTML = tbRicoLimpa(html, { urls: urlsRef.current }); prepara(); st.faixa = null; st.imgSel = null; if (caret != null) tbCaretPor(el, caret);
  };
  var atualizaEstado = function () {
    var el = ref.current; if (!el) return;
    var sel = window.getSelection(), dentro = sel && sel.rangeCount && el.contains(sel.anchorNode);
    if (!dentro && st.sel && el.contains(st.sel.commonAncestorContainer)) {        // o foco está na barra (lista, cor…): mantém o contexto de onde estava o cursor
      setEst(function (prev) { return Object.assign({}, prev, { img: !!st.imgSel, faixa: !!st.faixa, podeA: st.passado.length > 0 || st.t !== null, podeR: st.futuro.length > 0 }); });
      return;
    }
    var n = { neg: false, it: false, sub: false, ris: false, bloco: 'p', alin: 'left', ul: false, ol: false, tab: false, img: !!st.imgSel, faixa: !!st.faixa, podeA: st.passado.length > 0 || (st.t !== null), podeR: st.futuro.length > 0 };
    if (dentro) {
      try {
        n.neg = document.queryCommandState('bold'); n.it = document.queryCommandState('italic'); n.sub = document.queryCommandState('underline'); n.ris = document.queryCommandState('strikeThrough');
        n.ul = document.queryCommandState('insertUnorderedList'); n.ol = document.queryCommandState('insertOrderedList');
        n.alin = document.queryCommandState('justifyCenter') ? 'center' : document.queryCommandState('justifyRight') ? 'right' : document.queryCommandState('justifyFull') ? 'justify' : 'left';
        var b = String(document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, ''); n.bloco = /^h[1-3]$/.test(b) ? b : 'p';
      } catch (e) { tbLog('estado da formatação', e); }
      var a = sel.anchorNode; a = a && a.nodeType === 3 ? a.parentNode : a;
      n.tab = !!(a && a.closest && a.closest('td,th') && el.contains(a.closest('td,th')));
    }
    setEst(function (prev) { return JSON.stringify(prev) === JSON.stringify(n) ? prev : n; });
  };
  var snap = function () {
    if (st.t) { clearTimeout(st.t); st.t = null; }
    var el = ref.current; if (!el) return;
    var h = foto(); if (h === st.atual.html) return;
    st.passado.push(st.atual); if (st.passado.length > 150) st.passado.shift();
    st.atual = { html: h, caret: tbCaretOffset(el) }; st.futuro = []; st.emitido = h; onChangeRef.current(h);
  };
  var agenda = function () { if (st.t) clearTimeout(st.t); st.t = setTimeout(function () { st.t = null; snap(); atualizaEstado(); }, 450); };
  var anular = function () {
    snap(); if (!st.passado.length) return;
    st.futuro.push(st.atual); st.atual = st.passado.pop(); aplica(st.atual.html, st.atual.caret); st.emitido = st.atual.html; onChangeRef.current(st.atual.html); atualizaEstado();
  };
  var refazer = function () {
    snap(); if (!st.futuro.length) return;
    st.passado.push(st.atual); st.atual = st.futuro.pop(); aplica(st.atual.html, st.atual.caret); st.emitido = st.atual.html; onChangeRef.current(st.atual.html); atualizaEstado();
  };
  var corrigeMarcas = function () {          // execCommand('fontSize') deixa marcas (<font size=7> / xxx-large): trocam-se pelo tamanho pedido
    var el = ref.current; if (!el) return;
    Array.prototype.slice.call(el.querySelectorAll('font, span')).forEach(function (n) {
      if (n.tagName === 'FONT') {
        var s = document.createElement('span'); if (n.getAttribute('size') === '7') s.style.fontSize = st.tam + 'px';
        var cor = n.getAttribute('color'); if (cor) s.style.color = cor;
        while (n.firstChild) s.appendChild(n.firstChild); n.parentNode.replaceChild(s, n);
      } else if (n.style && n.style.fontSize === 'xxx-large') n.style.fontSize = st.tam + 'px';
    });
  };
  var restauraSel = function () {
    var el = ref.current; if (!el) return;
    var sel = window.getSelection();
    if (!(sel.rangeCount && el.contains(sel.anchorNode))) { el.focus(); if (st.sel) { try { sel.removeAllRanges(); sel.addRange(st.sel); } catch (e) { tbLog('repor a seleção', e); } } }
    else el.focus();
  };
  var exec = function (fn) {
    var el = ref.current; if (!el) return;
    restauraSel(); snap();
    try { document.execCommand('styleWithCSS', false, true); } catch (e) { tbLog('styleWithCSS', e); }
    fn(); corrigeMarcas(); snap(); atualizaEstado();
  };
  var cmd = function (nome, valor) { exec(function () { document.execCommand(nome, false, valor == null ? null : valor); }); };
  var blocoAtual = function () {          // filho direto do editor onde está o cursor
    var el = ref.current, sel = window.getSelection(), n = sel.rangeCount ? sel.anchorNode : null;
    if (!n || !el.contains(n)) return null;
    while (n && n.parentNode !== el) n = n.parentNode; return n;
  };
  var insereDepois = function (no) {
    var el = ref.current, b = blocoAtual();
    if (b) el.insertBefore(no, b.nextSibling); else el.appendChild(no);
    if (!no.nextSibling || no.nextSibling.nodeType !== 1) { var pz = document.createElement('p'); pz.appendChild(document.createElement('br')); el.insertBefore(pz, no.nextSibling); }
  };
  var poeCursor = function (no) { var sel = window.getSelection(), r = document.createRange(); try { r.selectNodeContents(no); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); } catch (e) { tbLog('cursor', e); } };
  var tamanho = function (px) { st.tam = px; exec(function () { document.execCommand('fontSize', false, '7'); }); };
  var quebra = function () { exec(function () { var d = document.createElement('div'); d.setAttribute('data-qp', '1'); d.setAttribute('contenteditable', 'false'); insereDepois(d); }); };
  var inserirTabela = function () {
    var nl = Math.max(1, Math.min(60, parseInt(nt.nl, 10) || 3)), nc = Math.max(1, Math.min(12, parseInt(nt.nc, 10) || 3));
    exec(function () {
      var w = document.createElement('div'); w.innerHTML = tbTabNova(nl, nc); var tab = w.firstChild; insereDepois(tab); poeCursor(tab.rows[0].cells[0]);
    });
    setNt(function (x) { return Object.assign({}, x, { aberto: false }); });
  };
  var celulaAtual = function () {
    var el = ref.current, sel = window.getSelection(), a = sel.rangeCount && el.contains(sel.anchorNode) ? sel.anchorNode : (st.sel ? st.sel.startContainer : null); a = a && a.nodeType === 3 ? a.parentNode : a;
    var td = a && a.closest ? a.closest('td,th') : null; return td && el.contains(td) ? td : null;
  };
  var limpaFaixa = function () { var el = ref.current; if (!el) return; Array.prototype.forEach.call(el.querySelectorAll('.tb-cs'), function (c) { c.classList.remove('tb-cs'); }); el.classList.remove('tb-faixa'); st.faixa = null; };
  var poeFaixa = function (tab, a, b) {
    var G = tbTabGrelha(tab), pa = tbTabPos(G, a), pb = tbTabPos(G, b); if (!pa || !pb) return;
    var f = { tab: tab, r0: Math.min(pa.r, pb.r), c0: Math.min(pa.c, pb.c), r1: Math.max(pa.r + (a.rowSpan || 1) - 1, pb.r + (b.rowSpan || 1) - 1), c1: Math.max(pa.c + (a.colSpan || 1) - 1, pb.c + (b.colSpan || 1) - 1) };
    Array.prototype.forEach.call(ref.current.querySelectorAll('.tb-cs'), function (c) { c.classList.remove('tb-cs'); });
    tbTabCelulasDe(tab, f).forEach(function (c) { c.classList.add('tb-cs'); });
    ref.current.classList.add('tb-faixa'); st.faixa = f; atualizaEstado();
  };
  var retangulo = function () {          // faixa escolhida, ou a célula onde está o cursor
    if (st.faixa) return st.faixa;
    var td = celulaAtual(); if (!td) return null; var tab = td.closest('table'), G = tbTabGrelha(tab), pos = tbTabPos(G, td); if (!pos) return null;
    return { tab: tab, r0: pos.r, c0: pos.c, r1: pos.r + (td.rowSpan || 1) - 1, c1: pos.c + (td.colSpan || 1) - 1 };
  };
  var cursorEm = function (tab, r, c) {
    if (!tab || !tab.parentNode || !ref.current || !ref.current.contains(tab)) return;
    var G = tbTabGrelha(tab); if (!G.nl) return;
    var e = G.g[Math.min(r, G.nl - 1)] && G.g[Math.min(r, G.nl - 1)][Math.min(c, G.nc - 1)];
    if (!e) e = G.g[0] && G.g[0][0]; if (e) poeCursor(e.td);
  };
  var opTabela = function (fn) {
    var td = celulaAtual(); var rect = retangulo(); if (!rect) return;
    exec(function () { fn(rect.tab, rect, td); }); limpaFaixa(); cursorEm(rect.tab, rect.r0, rect.c0); atualizaEstado();
  };
  var fundo = function (cor) { opTabela(function (tab, rect) { tbTabCelulasDe(tab, rect).forEach(function (td) { tbEstiloPoe(td, 'background-color', cor ? cor : null); }); }); };
  var bordos = function (modo) {
    opTabela(function (tab, rect) {
      var f = rect; if (!st.faixa) { var G = tbTabGrelha(tab); f = { r0: 0, c0: 0, r1: G.nl - 1, c1: G.nc - 1 }; }       // sem células escolhidas: a tabela toda
      tbTabBordos(tab, f, modo);
    });
  };
  var imgSelecionada = function () { return st.imgSel && ref.current && ref.current.contains(st.imgSel) ? st.imgSel : null; };
  var larguraImg = function (pct) { var im = imgSelecionada(); if (!im) return; exec(function () { tbEstiloPoe(im, 'width', pct + '%'); }); };
  var alinharImg = function (al) { var im = imgSelecionada(); if (!im) return; exec(function () { var pai = im.parentNode; if (pai && pai !== ref.current) tbEstiloPoe(pai, 'text-align', al); }); };
  var apagarImg = function () { var im = imgSelecionada(); if (!im) return; exec(function () { var pai = im.parentNode; im.parentNode.removeChild(im); st.imgSel = null; if (pai && pai !== ref.current && !pai.firstChild) pai.appendChild(document.createElement('br')); }); };
  var inserirImg = function (path, w, h) {
    var pct = Math.min(100, Math.max(15, Math.round((w || 700) / 7)));
    var html = tbRicoLimpa('<img data-path="' + tbEsc(path) + '" data-w="' + (w || 0) + '" data-h="' + (h || 0) + '" style="width:' + pct + '%">', { urls: urlsRef.current });
    var img = null; var tmp = document.createElement('div'); tmp.innerHTML = html; img = tmp.querySelector('img'); if (!img) return;
    var el = ref.current; restauraSel(); snap();
    var b = blocoAtual();
    var pEl = document.createElement('p'); pEl.appendChild(img);
    if (b && b.nodeType === 1 && b.tagName === 'P' && !tbTabTemConteudo(b)) { el.replaceChild(pEl, b); } else if (b && b.nodeType === 1 && b.tagName !== 'TABLE') el.insertBefore(pEl, b.nextSibling); else el.appendChild(pEl);
    if (!pEl.nextSibling) { var pz = document.createElement('p'); pz.appendChild(document.createElement('br')); el.appendChild(pz); }
    snap(); atualizaEstado();
  };
  var trocaImg = function (de, para, w, h) {
    var el = ref.current; if (!el) return false; snap();
    var achou = false;
    Array.prototype.forEach.call(el.querySelectorAll('img[data-path]'), function (im) { if (im.getAttribute('data-path') === de) { im.setAttribute('data-path', para); if (w) im.setAttribute('data-w', String(w)); if (h) im.setAttribute('data-h', String(h)); im.removeAttribute('src'); im.setAttribute('data-sem-url', '1'); achou = true; } });
    snap(); return achou;
  };
  var substituir = function (html, acrescentar) {
    var el = ref.current; snap();
    var novo = acrescentar ? foto() + tbRicoLimpa(html) : tbRicoLimpa(html);
    st.passado.push(st.atual); st.atual = { html: tbRicoLimpa(novo), caret: null }; st.futuro = [];
    aplica(st.atual.html, null); st.emitido = st.atual.html; onChangeRef.current(st.atual.html); atualizaEstado();
  };
  if (p.apiRef) p.apiRef.current = { inserirImg: inserirImg, trocaImg: trocaImg, substituir: substituir, html: function () { return ref.current ? foto() : st.atual.html; }, snap: snap, foco: function () { if (ref.current) ref.current.focus(); },
    imagemSelecionada: function () { var im = imgSelecionada(); return im ? im.getAttribute('data-path') : null; } };
  // arranque
  React.useLayoutEffect(function () { aplica(st.atual.html, null); return function () { if (st.t) clearTimeout(st.t); }; }, []);
  // alguém de fora mudou o html (ex.: acrescentar uma tabela lida): entra no histórico
  React.useEffect(function () {
    if (p.html !== st.emitido) { var limpo = tbRicoLimpa(p.html); st.passado.push(st.atual); st.atual = { html: limpo, caret: null }; st.futuro = []; st.emitido = p.html; aplica(limpo, null); atualizaEstado(); }
  }, [p.html]);
  // endereços das imagens que chegaram depois
  React.useEffect(function () {
    var el = ref.current; if (!el) return;
    Array.prototype.forEach.call(el.querySelectorAll('img[data-path]'), function (im) { var u = p.urls[im.getAttribute('data-path')]; if (u && im.getAttribute('src') !== u) { im.setAttribute('src', u); im.removeAttribute('data-sem-url'); } });
  }, [p.urls, p.html]);
  React.useEffect(function () {
    var f = function () {
      var el = ref.current, sel = window.getSelection(); if (!el || !sel.rangeCount) return;
      if (el.contains(sel.anchorNode)) { st.sel = sel.getRangeAt(0).cloneRange(); atualizaEstado(); }
    };
    document.addEventListener('selectionchange', f);
    return function () { document.removeEventListener('selectionchange', f); };
  }, []);
  var aoTeclar = function (e) {
    var ctrl = e.ctrlKey || e.metaKey, k = String(e.key || '').toLowerCase();
    if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); anular(); return; }
    if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); refazer(); return; }
    if (ctrl && k === 's') { e.preventDefault(); snap(); if (p.onGuardar) p.onGuardar(); return; }
    if (k === 'escape' && st.faixa) { limpaFaixa(); atualizaEstado(); return; }
    if (k === 'tab') {
      var td = celulaAtual();
      if (td) {
        e.preventDefault(); var tab = td.closest('table'), G = tbTabGrelha(tab), pos = tbTabPos(G, td); if (!pos) return;
        var alvo = null, r = pos.r, c = pos.c + (td.colSpan || 1);
        if (e.shiftKey) { c = pos.c - 1; if (c < 0) { r--; c = G.nc - 1; } if (r >= 0 && G.g[r][c]) alvo = G.g[r][c].td; }
        else { if (c >= G.nc) { r++; c = 0; } if (r >= G.nl) { exec(function () { tbTabInsereLinha(tab, G.nl); }); G = tbTabGrelha(tab); alvo = G.g[r] && G.g[r][0] ? G.g[r][0].td : null; } else if (G.g[r][c]) alvo = G.g[r][c].td; }
        if (alvo) poeCursor(alvo); return;
      }
      var s = window.getSelection(); var a = s.rangeCount ? s.anchorNode : null; a = a && a.nodeType === 3 ? a.parentNode : a;
      if (a && a.closest && a.closest('li') && ref.current.contains(a)) { e.preventDefault(); cmd(e.shiftKey ? 'outdent' : 'indent'); return; }
    }
    if (st.faixa && !ctrl && k.length === 1) { limpaFaixa(); }
  };
  var aoRato = function (e) {
    var el = ref.current, t = e.target;
    var im = t && t.tagName === 'IMG' ? t : null;
    if (st.imgSel && st.imgSel !== im) { st.imgSel.classList.remove('tb-img-sel'); st.imgSel = null; }
    if (im) { im.classList.add('tb-img-sel'); st.imgSel = im; var r = document.createRange(); r.selectNode(im); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
    var td = t && t.closest ? t.closest('td,th') : null;
    if (td && el.contains(td)) {
      var rect = td.getBoundingClientRect(), tab = td.closest('table');
      if (e.clientX >= rect.right - 6 && e.button === 0) {          // arrastar a margem direita da célula muda a largura da coluna
        var G = tbTabGrelha(tab), pos = tbTabPos(G, td);
        if (pos && pos.c + (td.colSpan || 1) < G.nc) { e.preventDefault(); st.resize = { tab: tab, ci: pos.c + (td.colSpan || 1) - 1, x: e.clientX, larg: tab.getBoundingClientRect().width }; return; }
      }
      if (e.shiftKey && st.ancora && st.ancora.closest('table') === tab) { e.preventDefault(); poeFaixa(tab, st.ancora, td); return; }
      st.ancora = td; if (st.faixa) { limpaFaixa(); }
    } else { st.ancora = null; if (st.faixa) limpaFaixa(); }
    atualizaEstado();
  };
  React.useEffect(function () {
    var mover = function (e) {
      if (st.resize) { var r = st.resize, d = (e.clientX - r.x) / r.larg * 100; if (Math.abs(d) >= 0.5) { tbMoveLargura(r.tab, r.ci, d); r.x = e.clientX; } return; }
      var el = ref.current; if (!el || e.buttons !== 1 || !st.ancora) return;
      var t = e.target && e.target.closest ? e.target.closest('td,th') : null;
      if (t && t !== st.ancora && el.contains(t) && t.closest('table') === st.ancora.closest('table')) poeFaixa(st.ancora.closest('table'), st.ancora, t);
    };
    var largar = function () { if (st.resize) { st.resize = null; snap(); atualizaEstado(); } };
    window.addEventListener('mousemove', mover); window.addEventListener('mouseup', largar);
    return function () { window.removeEventListener('mousemove', mover); window.removeEventListener('mouseup', largar); };
  }, []);
  var aoPassar = function (e) {
    var el = ref.current, td = e.target && e.target.closest ? e.target.closest('td,th') : null;
    if (st.resize) { el.style.cursor = 'col-resize'; return; }
    if (td && el.contains(td)) { var r = td.getBoundingClientRect(); el.style.cursor = e.clientX >= r.right - 6 ? 'col-resize' : ''; } else el.style.cursor = '';
  };
  var aoColar = function (e) {
    var dt = e.clipboardData; if (!dt) return;
    var fs = Array.prototype.slice.call(dt.files || []).filter(function (f) { return /^image\//.test(f.type); });
    var html = dt.getData('text/html'), txt = dt.getData('text/plain');
    if (fs.length && !html && !txt) { e.preventDefault(); e.nativeEvent.__tbTabela = true; if (p.onImagens) p.onImagens(fs); return; }
    if (fs.length && html && !/<table/i.test(html)) { e.preventDefault(); e.nativeEvent.__tbTabela = true; if (p.onImagens) p.onImagens(fs); return; }
    e.nativeEvent.__tbTabela = true;
    var limpo = html ? tbRicoLimpa(html.replace(/<!--[\s\S]*?-->/g, '')) : (txt ? txt.split(/\r?\n/).map(function (l) { return '<p>' + (tbEsc(l) || '<br>') + '</p>'; }).join('') : '');
    if (!limpo) return;
    e.preventDefault(); snap();
    try { document.execCommand('insertHTML', false, limpo); } catch (er) { tbLog('colar', er); }
    corrigeMarcas(); snap(); atualizaEstado();
  };
  var aoLargar = function (e) {
    var fs = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
    if (!fs.length) return;
    e.preventDefault(); e.nativeEvent.__tbTratado = true;
    var imgs = fs.filter(function (f) { return /^image\//.test(f.type); }), outros = fs.filter(function (f) { return !/^image\//.test(f.type); });
    if (imgs.length && p.onImagens) p.onImagens(imgs);
    if (outros.length && p.onFicheiros) p.onFicheiros(outros);
  };
  var cor = function (rot, valor, simbolo, aoMudar) {
    return tbH('label', { title: rot, style: { display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 34, padding: '0 6px', border: tbBorda(), borderRadius: 10, background: T.surface2, fontWeight: 900, cursor: 'pointer' } }, simbolo,
      tbH('input', { type: 'color', 'aria-label': rot, defaultValue: valor, onChange: function (e) { aoMudar(e.target.value); }, style: { width: 22, height: 22, border: 'none', padding: 0, background: 'none' } }));
  };
  var sep = tbH('span', { style: { width: 6 } });
  var linha = { display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 };
  var barra1 = tbH('div', { style: linha },
    tbH(TbRBtn, { rot: 'Anular (Ctrl+Z)', onClick: anular, disabled: !est.podeA }, '↶'), tbH(TbRBtn, { rot: 'Refazer (Ctrl+Y)', onClick: refazer, disabled: !est.podeR }, '↷'), sep,
    tbH(TbRSel, { rot: 'Estilo do parágrafo', valor: est.bloco, opcoes: [{ v: 'p', rot: 'Parágrafo' }, { v: 'h1', rot: 'Título 1' }, { v: 'h2', rot: 'Título 2' }, { v: 'h3', rot: 'Título 3' }], onMudar: function (v) { cmd('formatBlock', '<' + v + '>'); } }),
    tbH(TbRSel, { rot: 'Tamanho do texto', valor: '', opcoes: [{ v: '', rot: 'Tamanho' }].concat(TB_RICO_TAMANHOS.map(function (n) { return { v: String(n), rot: String(n) }; })), onMudar: function (v) { if (v) tamanho(parseInt(v, 10)); } }), sep,
    tbH(TbRBtn, { rot: 'Negrito (Ctrl+B)', ativo: est.neg, onClick: function () { cmd('bold'); }, style: { fontWeight: 900 } }, 'B'),
    tbH(TbRBtn, { rot: 'Itálico (Ctrl+I)', ativo: est.it, onClick: function () { cmd('italic'); }, style: { fontStyle: 'italic' } }, 'I'),
    tbH(TbRBtn, { rot: 'Sublinhado (Ctrl+U)', ativo: est.sub, onClick: function () { cmd('underline'); }, style: { textDecoration: 'underline' } }, 'S̲'),
    tbH(TbRBtn, { rot: 'Riscado', ativo: est.ris, onClick: function () { cmd('strikeThrough'); }, style: { textDecoration: 'line-through' } }, 'R'),
    cor('Cor do texto', '#000000', 'A', function (v) { cmd('foreColor', v); }), cor('Cor de destaque', '#ffff00', '▮', function (v) { cmd('hiliteColor', v); }), sep,
    tbH(TbRBtn, { rot: 'Alinhar à esquerda', ativo: est.alin === 'left', onClick: function () { cmd('justifyLeft'); } }, '⇤'), tbH(TbRBtn, { rot: 'Centrar', ativo: est.alin === 'center', onClick: function () { cmd('justifyCenter'); } }, '↔'),
    tbH(TbRBtn, { rot: 'Alinhar à direita', ativo: est.alin === 'right', onClick: function () { cmd('justifyRight'); } }, '⇥'), tbH(TbRBtn, { rot: 'Justificar', ativo: est.alin === 'justify', onClick: function () { cmd('justifyFull'); } }, '☰'), sep,
    tbH(TbRBtn, { rot: 'Lista com marcas', ativo: est.ul, onClick: function () { cmd('insertUnorderedList'); } }, '• Lista'), tbH(TbRBtn, { rot: 'Lista numerada', ativo: est.ol, onClick: function () { cmd('insertOrderedList'); } }, '1. Lista'),
    tbH(TbRBtn, { rot: 'Diminuir avanço', onClick: function () { cmd('outdent'); } }, '⇠'), tbH(TbRBtn, { rot: 'Aumentar avanço', onClick: function () { cmd('indent'); } }, '⇢'), sep,
    tbH(TbRBtn, { rot: 'Quebra de página', onClick: quebra }, '⤓ Página'),
    tbH(TbRBtn, { rot: 'Inserir tabela', ativo: nt.aberto, onClick: function () { setNt(function (x) { return Object.assign({}, x, { aberto: !x.aberto }); }); } }, '▦ Tabela'),
    p.extrasBarra || null);
  var painelTab = nt.aberto ? tbH('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6, padding: 8, background: T.surface2, borderRadius: 10 } },
    tbH('label', { style: { fontWeight: 800, fontSize: 14 } }, 'Linhas ', tbH('input', { type: 'text', inputMode: 'numeric', autoComplete: 'off', 'aria-label': 'Número de linhas', value: nt.nl, onChange: function (e) { setNt(function (x) { return Object.assign({}, x, { nl: e.target.value.replace(/\D/g, '').slice(0, 2) }); }); }, style: Object.assign(tbEstiloInput(), { width: 56, minHeight: 34, padding: '2px 6px' }) })),
    tbH('label', { style: { fontWeight: 800, fontSize: 14 } }, 'Colunas ', tbH('input', { type: 'text', inputMode: 'numeric', autoComplete: 'off', 'aria-label': 'Número de colunas', value: nt.nc, onChange: function (e) { setNt(function (x) { return Object.assign({}, x, { nc: e.target.value.replace(/\D/g, '').slice(0, 2) }); }); }, style: Object.assign(tbEstiloInput(), { width: 56, minHeight: 34, padding: '2px 6px' }) })),
    tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: inserirTabela }, 'Inserir')) : null;
  var posTab = function () { var td = celulaAtual(); if (!td) return null; var tab = td.closest('table'), G = tbTabGrelha(tab), pos = tbTabPos(G, td); return pos ? { td: td, tab: tab, G: G, pos: pos } : null; };
  var barraTab = est.tab ? tbH('div', { style: linha, 'data-barra': 'tabela' },
    tbH('span', { style: { fontWeight: 900, fontSize: 13, color: T.muted } }, 'TABELA'),
    tbH(TbRBtn, { rot: 'Inserir linha acima', onClick: function () { var q = posTab(); if (q) exec(function () { tbTabInsereLinha(q.tab, q.pos.r); }); } }, '＋Lin↑'),
    tbH(TbRBtn, { rot: 'Inserir linha abaixo', onClick: function () { var q = posTab(); if (q) exec(function () { tbTabInsereLinha(q.tab, q.pos.r + (q.td.rowSpan || 1)); }); } }, '＋Lin↓'),
    tbH(TbRBtn, { rot: 'Inserir coluna à esquerda', onClick: function () { var q = posTab(); if (q) exec(function () { tbTabInsereColuna(q.tab, q.pos.c); }); } }, '＋Col←'),
    tbH(TbRBtn, { rot: 'Inserir coluna à direita', onClick: function () { var q = posTab(); if (q) exec(function () { tbTabInsereColuna(q.tab, q.pos.c + (q.td.colSpan || 1)); }); } }, '＋Col→'),
    tbH(TbRBtn, { rot: 'Apagar linha', onClick: function () { var q = posTab(); if (q) { exec(function () { tbTabApagaLinha(q.tab, q.pos.r); }); limpaFaixa(); cursorEm(q.tab, q.pos.r, q.pos.c); atualizaEstado(); } } }, '✕Lin'),
    tbH(TbRBtn, { rot: 'Apagar coluna', onClick: function () { var q = posTab(); if (q) { exec(function () { tbTabApagaColuna(q.tab, q.pos.c); }); limpaFaixa(); cursorEm(q.tab, q.pos.r, q.pos.c); atualizaEstado(); } } }, '✕Col'),
    tbH(TbRBtn, { rot: 'Unir células (escolhe-as com Shift+clique ou arrastando)', onClick: function () { opTabela(function (tab, r) { tbTabUne(tab, r.r0, r.c0, r.r1, r.c1); }); } }, '⊞ Unir'),
    tbH(TbRBtn, { rot: 'Separar célula', onClick: function () { var q = posTab(); if (q) exec(function () { tbTabSepara(q.tab, q.td); }); } }, '⊟ Separar'),
    tbH(TbRBtn, { rot: 'Coluna mais estreita', onClick: function () { var q = posTab(); if (q) exec(function () { tbMoveLargura(q.tab, q.pos.c + (q.td.colSpan || 1) - 1, -4); }); } }, '◀ Col'),
    tbH(TbRBtn, { rot: 'Coluna mais larga', onClick: function () { var q = posTab(); if (q) exec(function () { tbMoveLargura(q.tab, q.pos.c + (q.td.colSpan || 1) - 1, 4); }); } }, 'Col ▶'),
    cor('Cor de fundo das células', '#e5e7eb', '▨', function (v) { fundo(v); }),
    tbH(TbRBtn, { rot: 'Sem cor de fundo', onClick: function () { fundo(null); } }, '▢'),
    tbH(TbRSel, { rot: 'Bordos', valor: '', opcoes: [{ v: '', rot: 'Bordos…' }, { v: 'todos', rot: 'Todos' }, { v: 'contorno', rot: 'Contorno' }, { v: 'nenhum', rot: 'Nenhum' }], onMudar: function (v) { if (v) bordos(v); } }),
    tbH(TbRBtn, { rot: 'Apagar tabela', onClick: function () { var q = posTab(); if (q) { exec(function () { q.tab.parentNode.removeChild(q.tab); if (!ref.current.firstChild) ref.current.innerHTML = TB_RICO_VAZIO; }); limpaFaixa(); } } }, '🗑 Tabela')) : null;
  var barraImg = est.img ? tbH('div', { style: linha, 'data-barra': 'imagem' },
    tbH('span', { style: { fontWeight: 900, fontSize: 13, color: T.muted } }, 'IMAGEM'),
    [25, 50, 75, 100].map(function (n) { return tbH(TbRBtn, { key: n, rot: 'Largura ' + n + '%', onClick: function () { larguraImg(n); } }, n + '%'); }),
    tbH(TbRBtn, { rot: 'Imagem à esquerda', onClick: function () { alinharImg('left'); } }, '⇤'), tbH(TbRBtn, { rot: 'Imagem ao centro', onClick: function () { alinharImg('center'); } }, '↔'), tbH(TbRBtn, { rot: 'Imagem à direita', onClick: function () { alinharImg('right'); } }, '⇥'),
    tbH(TbRBtn, { rot: 'Editar a imagem (cortar, rodar, brilho, preto e branco)', onClick: function () { var im = imgSelecionada(); if (im && p.onEditarImagem) { snap(); p.onEditarImagem(im.getAttribute('data-path')); } } }, '🎨 Editar'),
    tbH(TbRBtn, { rot: 'Remover a imagem', onClick: apagarImg }, '🗑 Imagem')) : null;
  return tbH('div', null,
    tbH('div', { className: 'tb-no-print', style: { position: 'sticky', top: 58, zIndex: 40, background: T.bg, padding: '6px 0 0', borderBottom: tbBorda(), marginBottom: 10, maxHeight: '42vh', overflowY: 'auto' } }, barra1, painelTab, barraTab, barraImg),
    tbH('div', { style: { overflowX: 'auto' } },
      tbH('div', { style: { background: '#fff', color: '#000', borderRadius: 6, boxShadow: '0 2px 12px rgba(0,0,0,.35)', padding: p.estreito ? 14 : TB_PAD, width: p.estreito ? '100%' : TB_PAGE.vertical.w, maxWidth: '100%', margin: '0 auto', boxSizing: 'border-box' } },
        tbH('div', { ref: ref, className: 'tb-rico', contentEditable: true, suppressContentEditableWarning: true, role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Texto do documento', spellCheck: true, lang: 'pt',
          onInput: function () { corrigeMarcas(); agenda(); atualizaEstado(); }, onKeyDown: aoTeclar, onMouseDown: aoRato, onMouseMove: aoPassar, onPaste: aoColar, onDrop: aoLargar, onBlur: function () { snap(); }, onKeyUp: atualizaEstado }))));
}

// ── páginas A4 de um documento Word: mede o conteúdo e parte por linhas/linhas de tabela/itens de lista, sem cortar texto ──
function tbRicoLinhas(el, base, k, out) {
  var r = document.createRange(); r.selectNodeContents(el);
  var tops = []; Array.prototype.forEach.call(r.getClientRects(), function (q) { if (q.height > 0 && q.width > 0) tops.push((q.top - base) / k); });
  tops.sort(function (a, b) { return a - b; });
  var ult = -1e9; tops.forEach(function (t) { if (t - ult > 6) { out.push(t); ult = t; } });
}
function tbRicoCortes(raiz, H, W, o) {
  o = o || {};
  // Se a pré-visualização está com "zoom" (ecrãs estreitos), as medidas vêm à escala: k = escala atual (a largura real é W).
  var r0 = raiz.getBoundingClientRect(), base = r0.top, k = (r0.width / W) || 1, total = r0.height / k;
  var rel = function (el) { return (el.getBoundingClientRect().top - base) / k; };
  var cands = [], forcados = [], titulos = [], tabelas = [];
  Array.prototype.forEach.call(raiz.children, function (ch) {
    if (ch.hasAttribute('data-qp')) { forcados.push(rel(ch)); return; }
    var top = rel(ch), tag = ch.tagName; cands.push(top);
    if (/^H[1-3]$/.test(tag)) titulos.push({ top: top, fim: top + ch.getBoundingClientRect().height / k });
    if (tag === 'TABLE') {
      Array.prototype.forEach.call(ch.rows, function (tr) { cands.push(rel(tr)); });
      if (ch.rows.length > 2) {         // linha de cabeçalho que se repete em cada página em que a tabela continua
        var t2 = ch.cloneNode(false), cg = ch.querySelector('colgroup'), tb2 = document.createElement('tbody'); if (cg) t2.appendChild(cg.cloneNode(true)); tb2.appendChild(ch.rows[0].cloneNode(true)); t2.appendChild(tb2);
        tabelas.push({ top: top, fim: top + ch.getBoundingClientRect().height / k, hh: ch.rows[0].getBoundingClientRect().height / k, html: t2.outerHTML });
      }
    }
    else if (tag === 'UL' || tag === 'OL') Array.prototype.forEach.call(ch.querySelectorAll('li'), function (li) { cands.push(rel(li)); tbRicoLinhas(li, base, k, cands); });
    else tbRicoLinhas(ch, base, k, cands);
  });
  // T = altura-alvo por página (só no modo "igual"): corta no candidato mais perto de ini+T, para as páginas ficarem equilibradas.
  var corre = function (T) {
    var cortes = [0], cabs = [null], ini = 0, guarda = 0;
    while (true) {
      var cab = null; tabelas.forEach(function (t) { if (t.top < ini - 0.5 && ini < t.fim - 0.5) cab = t; });
      var Hp = H - (cab ? cab.hh : 0);
      if (!(total - ini > Hp + 0.5 && guarda++ < 400)) break;
      var lim = ini + Hp, alvo = null, forcado = false;
      forcados.forEach(function (f) { if (f > ini + 0.5 && f <= lim + 0.5 && (alvo === null || f < alvo)) { alvo = f; forcado = true; } });
      if (alvo === null) {
        if (o.cortar) alvo = T ? Math.min(lim, ini + T) : lim;                       // "permitir cortar linhas": a página enche-se até ao fim
        else if (T) { var ideal = ini + T; cands.forEach(function (c) { if (c > ini + 1 && c <= lim + 0.5 && (alvo === null || Math.abs(c - ideal) < Math.abs(alvo - ideal))) alvo = c; }); }
        else { cands.forEach(function (c) { if (c > ini + 1 && c <= lim + 0.5 && (alvo === null || c > alvo)) alvo = c; }); }
      }
      if (alvo !== null && !forcado && !o.cortar) titulos.forEach(function (t) { if (Math.abs(t.fim - alvo) < 14 && t.top > ini + 1) alvo = t.top; });        // um título nunca fica sozinho no fim da página
      if (alvo === null) alvo = lim;
      cortes.push(alvo); ini = alvo;
      var cab2 = null; tabelas.forEach(function (t) { if (t.top < ini - 0.5 && ini < t.fim - 0.5) cab2 = t; }); cabs.push(cab2);
    }
    return { cortes: cortes, cabs: cabs };
  };
  var r = corre(0);
  if (o.igual && r.cortes.length > 1 && !forcados.length) {          // distribuir por igual: nunca uma última página só com uma linha
    var N = r.cortes.length, hh = tabelas.length ? tabelas[0].hh : 0, T0 = (total + (N - 1) * hh) / N;
    for (var tent = 0; tent < 8; tent++) { var r2 = corre(Math.min(H, T0 * (1 + tent * 0.04))); if (r2.cortes.length <= N) { r = r2; break; } }
  }
  return { cortes: r.cortes, total: total, cabs: r.cabs };
}
function TbPaginasRico(p) {
  var d = p.dados, b = tbBlocoRico(d.blocos), urls = React.useContext(TbUrlsCtx);
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  var PAD = b && b.pad > 0 ? b.pad : TB_PAD, cabH = b && b.cab ? 24 : 0, rodH = b && (b.rod || b.num) ? 24 : 0, W = pg.w - 2 * PAD, H = pg.h - 2 * PAD - cabH - rodH;
  var vista = React.useMemo(function () { return b ? tbRicoLimpa(b.html, { urls: urls, vista: true }) : ''; }, [b && b.html, urls]);
  var semUrl = vista.indexOf('data-sem-url') !== -1;
  var _m = React.useState(null); var m = _m[0], setM = _m[1];
  var ref = React.useRef(null), infoRef = React.useRef(null);
  React.useEffect(function () { if (p.onInfo && infoRef.current) p.onInfo(infoRef.current); });
  var opCort = { igual: !!(b && b.igual), cortar: !!(b && b.cortar) }, encher = !!(b && b.encher);
  var chave = vista + '|' + W + '|' + H + '|' + opCort.igual + opCort.cortar + encher;
  React.useEffect(function () {
    var t = ref.current; if (!t || semUrl) return;
    var vivo = true;
    var esperar = Array.prototype.filter.call(t.querySelectorAll('img'), function (im) { return !im.complete; }).map(function (im) { return new Promise(function (ok) { im.addEventListener('load', ok); im.addEventListener('error', ok); }); });
    var medir = function () {
      if (!vivo || !ref.current) return;
      var el = ref.current, ex = 0;
      el.style.setProperty('--tb-x', '0px');
      var r = tbRicoCortes(el, H, W, opCort);
      if (encher) {        // "Preencher a altura": reparte a sobra de cada página pelo espaço das linhas, sem mudar o número de páginas
        var N0 = r.cortes.length, linhasN = el.querySelectorAll('tr').length, hh = 0; Array.prototype.forEach.call(el.querySelectorAll('table'), function (tb) { if (tb.rows.length) hh = Math.max(hh, tb.rows[0].getBoundingClientRect().height); });
        var folga = N0 * H - r.total - (N0 > 1 ? (N0 - 1) * hh : 0);
        if (linhasN && folga > 2) {
          var e = Math.min(60, folga / linhasN * 0.96);
          for (var t2 = 0; t2 < 7 && e > 0.5; t2++) {
            el.style.setProperty('--tb-x', (e / 2) + 'px');
            var r3 = tbRicoCortes(el, H, W, opCort);
            if (r3.cortes.length <= N0) { r = r3; ex = e / 2; break; }
            e *= 0.85;
          }
          if (!ex) el.style.setProperty('--tb-x', '0px');
        }
      }
      setM({ chave: chave, r: r, ex: ex });
    };
    if (esperar.length) Promise.all(esperar).then(function () { requestAnimationFrame(medir); }); else medir();
    return function () { vivo = false; };
  }, [chave, semUrl]);
  if (!b) return null;
  var medidor = tbH('div', { key: 'medidor', 'aria-hidden': 'true', style: { position: 'absolute', left: -99999, top: 0, width: W, visibility: 'hidden' } },
    tbH('div', { ref: ref, className: 'tb-rico-c tb-ex', style: { width: W, display: 'flow-root' }, dangerouslySetInnerHTML: { __html: vista } }));
  if (!m || m.chave !== chave) return tbH('div', { 'data-img-pendente': '1', className: 'tb-no-print', style: { padding: 12, color: '#555' } }, medidor, 'A preparar as páginas…');
  var cortes = m.r.cortes, total = m.r.total, N = cortes.length, cabsT = m.r.cabs || [], exv = { '--tb-x': (m.ex || 0) + 'px' };
  infoRef.current = { paginas: N, pt: b.pt || 0 };
  var cinza = { fontSize: 11, color: '#444', fontFamily: 'Arial, Helvetica, sans-serif' };
  return tbH(React.Fragment, null, medidor, cortes.map(function (ini, i) {
    var fim = i + 1 < N ? cortes[i + 1] : Math.max(total, ini + 1), cabT = cabsT[i] || null, res = cabT ? cabT.hh : 0;
    return tbH('div', { key: 'p' + i, className: 'tb-pag', 'data-pagina': i + 1, style: { width: pg.w, height: pg.h, background: '#fff', color: '#000', position: 'relative', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,.4)', flexShrink: 0, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } },
      b.cab ? tbH('div', { 'data-cab': '1', style: Object.assign({ position: 'absolute', left: PAD, top: PAD - 4, width: W, height: 20, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }, cinza) }, b.cab) : null,
      cabT ? tbH('div', { 'data-cab-tabela': '1', className: 'tb-rico-c tb-ex', style: Object.assign({ position: 'absolute', left: PAD, top: PAD + cabH, width: W, height: res, overflow: 'hidden' }, exv), dangerouslySetInnerHTML: { __html: cabT.html } }) : null,
      tbH('div', { style: { position: 'absolute', left: PAD, top: PAD + cabH + res, width: W, height: Math.max(1, fim - ini), overflow: 'hidden' } },
        tbH('div', { className: 'tb-rico-c tb-ex', style: Object.assign({ position: 'absolute', left: 0, top: -ini, width: W, display: 'flow-root' }, exv), dangerouslySetInnerHTML: { __html: vista } })),
      rodH ? tbH('div', { 'data-rod': '1', style: Object.assign({ position: 'absolute', left: PAD, bottom: PAD - 4, width: W, height: 20, display: 'flex', justifyContent: 'space-between', gap: 10 }, cinza) },
        tbH('span', { style: { overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } }, b.rod || ''), b.num ? tbH('span', { style: { whiteSpace: 'nowrap' } }, 'Página ' + (i + 1) + ' de ' + N) : null) : null);
  }));
}
// Miniatura / pré-visualização (1.ª página, cortada): usada no arquivo e nos modelos.
function TbFolhaRico(p) {
  var d = p.dados, b = tbBlocoRico(d.blocos), urls = React.useContext(TbUrlsCtx);
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  var vista = React.useMemo(function () { return b ? tbRicoLimpa(b.html, { urls: p.semImagens ? {} : urls, vista: true, semImagens: !!p.semImagens }) : ''; }, [b && b.html, urls, p.semImagens]);
  return tbH('div', { className: 'tb-folha', style: { width: pg.w, height: pg.h, background: '#fff', color: '#000', position: 'relative', overflow: 'hidden', boxSizing: 'border-box', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } },
    b && b.cab ? tbH('div', { style: { position: 'absolute', left: TB_PAD, top: TB_PAD - 4, fontSize: 11, color: '#444', fontFamily: 'Arial, Helvetica, sans-serif' } }, b.cab) : null,
    tbH('div', { style: { position: 'absolute', left: TB_PAD, top: TB_PAD + (b && b.cab ? 24 : 0), width: pg.w - 2 * TB_PAD, bottom: TB_PAD, overflow: 'hidden' } },
      tbH('div', { className: 'tb-rico-c', dangerouslySetInnerHTML: { __html: vista } })));
}

// ── .docx: importar (mammoth) e exportar (docx) ──
var TB_DOCX_MAX_IMGS = 40;
function tbDocxParaHtml(buf) {
  return tbCarregarLib('mammoth').then(function (m) {
    return m.convertToHtml({ arrayBuffer: buf }, { styleMap: ['u => u', 'strike => s', "br[type='page'] => hr.tb-qp"],
      convertImage: m.images.imgElement(function (img) { return img.read('base64').then(function (b64) { return { src: 'data:' + img.contentType + ';base64,' + b64 }; }); }) });
  }).then(function (r) { return { html: r.value, avisos: (r.messages || []).filter(function (x) { return x.type === 'error'; }).map(function (x) { return x.message; }) }; });
}
function tbBlobDeDataUri(uri) {
  var m = /^data:(image\/(?:png|jpe?g|gif|webp|bmp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(uri); if (!m) return null;
  try { var bin = atob(m[2].replace(/\s+/g, '')), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: m[1].toLowerCase() }); } catch (e) { tbLog('ler a imagem do documento', e); return null; }
}
// As imagens do .docx vêm em base64: sobem para o Storage (comprimidas) e no html ficam só como data-path. Nunca vai base64 para a base.
function tbImagensDeHtml(db, uid, docId, html, cb) {
  var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + html + '</body></html>', 'text/html');
  var imgs = Array.prototype.slice.call(doc.body.querySelectorAll('img')), caminhos = [], falhas = 0, seq = Promise.resolve(), ok = db && tbIdsOk(uid, docId);
  var tira = function (im) { falhas++; if (im.parentNode) im.parentNode.removeChild(im); };
  imgs.forEach(function (im, i) {
    seq = seq.then(function () {
      var src = im.getAttribute('src') || ''; im.removeAttribute('src');
      var blob = ok && i < TB_DOCX_MAX_IMGS ? tbBlobDeDataUri(src) : null;
      if (!blob) { tira(im); return null; }
      if (cb) cb('A enviar a imagem ' + (i + 1) + ' de ' + imgs.length + '…');
      return tbComprimir(blob).then(function (r) {
        var caminho = tbCaminhoImg(uid, docId);
        return tbEnviarImg(db, caminho, r.blob).then(function (u) {
          if (u.erro) { tbLog('enviar a imagem do documento', u.erro); tira(im); return; }
          caminhos.push(caminho); im.setAttribute('data-path', caminho); im.setAttribute('data-w', String(r.w)); im.setAttribute('data-h', String(r.h));
          im.setAttribute('style', 'width:' + Math.min(100, Math.max(10, Math.round(r.w / 7))) + '%');
        });
      }, function (e) { tbLog('comprimir a imagem do documento', e); tira(im); });
    });
  });
  return seq.then(function () { return { html: tbRicoLimpa(doc.body.innerHTML), caminhos: caminhos, falhas: falhas }; });
}
function tbBordaDocx(D, v) {
  if (!v || v === 'none') return { style: D.BorderStyle.NONE, size: 0, color: 'auto' };
  var m = /^(\d+)px solid (#[0-9a-f]{6})$/.exec(v); if (!m) return { style: D.BorderStyle.NONE, size: 0, color: 'auto' };
  return { style: D.BorderStyle.SINGLE, size: Math.max(2, Math.round(parseInt(m[1], 10) * 6)), color: m[2].slice(1).toUpperCase() };
}
// html do editor → Blob .docx. D = biblioteca "docx"; o = { orientacao, cab, rod, num, titulo, imagens: { caminho: { dados, w, h } } }
function tbRicoParaDocx(D, html, o) {
  var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + tbRicoLimpa(html) + '</body></html>', 'text/html');
  var vertical = o.orientacao !== 'horizontal', larguraTw = vertical ? 10772 : 15704, larguraPx = Math.round(larguraTw / 15);
  var listas = [], nListas = 0;
  var cor = function (v) { var c = tbCorHex(v); return c ? c.slice(1).toUpperCase() : undefined; };
  var ALIN = { left: D.AlignmentType.LEFT, right: D.AlignmentType.RIGHT, center: D.AlignmentType.CENTER, justify: D.AlignmentType.JUSTIFIED };
  var runs = function (no, base, largPx) {
    var out = [];
    for (var c = no.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { var t = c.nodeValue.replace(/[\r\n\t ]+/g, ' '); if (t) out.push(new D.TextRun(Object.assign({ text: t }, base))); continue; }
      if (c.nodeType !== 1) continue;
      var tag = c.tagName;
      if (tag === 'BR') { out.push(new D.TextRun({ break: 1 })); continue; }
      if (tag === 'IMG') {
        var im = o.imagens[c.getAttribute('data-path')]; if (!im) continue;
        var pc = /width:(\d+(?:\.\d+)?)%/.exec(c.getAttribute('style') || ''), w = Math.max(16, Math.round(largPx * (pc ? parseFloat(pc[1]) : 100) / 100)), h = Math.max(16, Math.round(w * (im.h || 3) / (im.w || 4)));
        out.push(new D.ImageRun({ data: im.dados, transformation: { width: w, height: h } })); continue;
      }
      if (tag === 'UL' || tag === 'OL' || tag === 'TABLE' || tag === 'DIV') continue;
      var f = Object.assign({}, base), s = tbEstiloMapa(c).m;
      if (tag === 'STRONG') f.bold = true; if (tag === 'EM') f.italics = true; if (tag === 'U') f.underline = { type: D.UnderlineType.SINGLE }; if (tag === 'S') f.strike = true;
      if (s.color) f.color = cor(s.color);
      if (s['background-color']) f.shading = { type: D.ShadingType.CLEAR, fill: cor(s['background-color']), color: 'auto' };
      if (s['font-size']) f.size = Math.round(parseFloat(s['font-size']) * 1.5);
      if (s['font-weight'] === 'bold') f.bold = true; if (s['font-style'] === 'italic') f.italics = true;
      if (s['text-decoration']) { if (s['text-decoration'].indexOf('underline') !== -1) f.underline = { type: D.UnderlineType.SINGLE }; if (s['text-decoration'].indexOf('line-through') !== -1) f.strike = true; }
      out = out.concat(runs(c, f, largPx));
    }
    return out;
  };
  var baseRun = { font: 'Arial', size: 21 };
  var paragrafo = function (el, extra, base, largPx) {
    var s = tbEstiloMapa(el).m, filhos = runs(el, base, largPx);
    var opts = Object.assign({ children: filhos.length ? filhos : [new D.TextRun(Object.assign({ text: '' }, base))], spacing: { after: 120 } }, extra || {});
    if (s['text-align'] && ALIN[s['text-align']]) opts.alignment = ALIN[s['text-align']];
    if (s['margin-left']) opts.indent = Object.assign({}, opts.indent || {}, { left: Math.round(parseFloat(s['margin-left']) * 15) });
    return new D.Paragraph(opts);
  };
  var numRef = function (ordenada) {
    var ref = ordenada ? 'tb-ol-' + (++nListas) : 'tb-ul', jaTem = listas.some(function (x) { return x.reference === ref; });
    if (!jaTem) {
      var niveis = []; for (var i = 0; i < 4; i++) niveis.push({ level: i, format: ordenada ? D.LevelFormat.DECIMAL : D.LevelFormat.BULLET, text: ordenada ? '%' + (i + 1) + '.' : ['•', '◦', '▪', '•'][i], alignment: D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 + i * 360, hanging: 360 } } } });
      listas.push({ reference: ref, levels: niveis });
    }
    return ref;
  };
  var lista = function (el, nivel, largPx) {
    var out = [], ref = numRef(el.tagName === 'OL');
    for (var li = el.firstChild; li; li = li.nextSibling) {
      if (li.nodeType !== 1 || li.tagName !== 'LI') continue;
      out.push(paragrafo(li, { numbering: { reference: ref, level: Math.min(3, nivel) }, spacing: { after: 40 } }, baseRun, largPx));
      for (var n = li.firstChild; n; n = n.nextSibling) if (n.nodeType === 1 && (n.tagName === 'UL' || n.tagName === 'OL')) out = out.concat(lista(n, nivel + 1, largPx));
    }
    return out;
  };
  var blocos = function (no, largPx) {
    var out = [], pend = null;
    var fecha = function () { if (pend) { out.push(paragrafo(pend, null, baseRun, largPx)); pend = null; } };
    for (var c = no.firstChild; c; c = c.nextSibling) {
      var tag = c.nodeType === 1 ? c.tagName : '';
      if (c.nodeType === 1 && /^(P|H1|H2|H3|UL|OL|TABLE|DIV)$/.test(tag)) {
        fecha();
        if (tag === 'P') out.push(paragrafo(c, null, baseRun, largPx));
        else if (/^H[1-3]$/.test(tag)) { var n = +tag.charAt(1), px = [26, 21, 17][n - 1]; out.push(paragrafo(c, { heading: [D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3][n - 1], spacing: { before: 120, after: 120 } }, { font: 'Arial', size: Math.round(px * 1.5), bold: true, color: '000000' }, largPx)); }
        else if (tag === 'UL' || tag === 'OL') out = out.concat(lista(c, 0, largPx));
        else if (tag === 'TABLE') { out.push(tabela(c, largPx)); out.push(new D.Paragraph({ children: [], spacing: { after: 60 } })); }
        else if (tag === 'DIV' && c.getAttribute('data-qp') === '1') out.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      } else { if (!pend) pend = doc.createElement('p'); pend.appendChild(c.cloneNode(true)); }
    }
    fecha(); return out;
  };
  var tabela = function (tab, largPx) {
    var G = tbTabGrelha(tab), ws = tbTabLargs(tab, G.nc), larg = Math.round(largPx * 15);
    var colTw = ws.map(function (w) { return Math.max(200, Math.round(w / 100 * larg)); });
    var linhas = Array.prototype.map.call(tab.rows, function (tr) {
      var cels = Array.prototype.map.call(tr.cells, function (td) {
        var pos = tbTabPos(G, td) || { r: 0, c: 0 }, cs = td.colSpan || 1, rs = td.rowSpan || 1, tw = 0;
        for (var k = pos.c; k < pos.c + cs && k < colTw.length; k++) tw += colTw[k];
        var s = tbEstiloMapa(td).m, bd = function (k) { return tbBordaDocx(D, s[k] || s.border); };
        var filhos = blocos(td, Math.max(40, Math.round(tw / 15) - 14)); if (!filhos.length) filhos = [new D.Paragraph({ children: [] })];
        var opt = { children: filhos, width: { size: Math.max(200, tw), type: D.WidthType.DXA }, borders: { top: bd('border-top'), bottom: bd('border-bottom'), left: bd('border-left'), right: bd('border-right') } };
        if (cs > 1) opt.columnSpan = cs; if (rs > 1) opt.rowSpan = rs;
        if (s['background-color']) opt.shading = { type: D.ShadingType.CLEAR, fill: cor(s['background-color']), color: 'auto' };
        return new D.TableCell(opt);
      });
      return new D.TableRow({ children: cels });
    });
    return new D.Table({ rows: linhas, width: { size: larg, type: D.WidthType.DXA }, columnWidths: colTw });
  };
  var filhos = blocos(doc.body, larguraPx); if (!filhos.length) filhos = [new D.Paragraph({ children: [] })];
  var cab = o.cab ? { default: new D.Header({ children: [new D.Paragraph({ children: [new D.TextRun({ text: o.cab, size: 20, color: '444444', font: 'Arial' })] })] }) } : undefined;
  var rod = (o.rod || o.num) ? { default: new D.Footer({ children: [new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: larguraTw }],
    children: [new D.TextRun({ text: o.rod || '', size: 20, color: '444444', font: 'Arial' })].concat(o.num ? [new D.TextRun({ children: ['\t', 'Página ', D.PageNumber.CURRENT, ' de ', D.PageNumber.TOTAL_PAGES], size: 20, color: '444444', font: 'Arial' })] : []) })] }) } : undefined;
  var documento = new D.Document({ creator: 'Carvalho Tabelas', title: String(o.titulo || ''), styles: { default: { document: { run: baseRun } } }, numbering: { config: listas },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838, orientation: vertical ? D.PageOrientation.PORTRAIT : D.PageOrientation.LANDSCAPE }, margin: { top: 567, right: 567, bottom: 567, left: 567 } } }, headers: cab, footers: rod, children: filhos }] });
  return D.Packer.toBlob(documento);
}
// Vai buscar as imagens do documento ao Storage (para as pôr no .docx).
function tbImagensParaDocx(db, html) {
  var caminhos = tbRicoCaminhos(html), out = {}, seq = Promise.resolve();
  var tam = {}; var doc = new DOMParser().parseFromString('<!doctype html><html><body>' + html + '</body></html>', 'text/html');
  Array.prototype.forEach.call(doc.body.querySelectorAll('img[data-path]'), function (im) { tam[im.getAttribute('data-path')] = { w: tbInt(im.getAttribute('data-w')), h: tbInt(im.getAttribute('data-h')) }; });
  caminhos.forEach(function (c) {
    seq = seq.then(function () {
      return tbBaixarImg(db, c).then(function (r) {
        if (r.erro || !r.data) return;
        return tbLerBuffer(r.data).then(function (buf) { out[c] = { dados: new Uint8Array(buf), w: (tam[c] && tam[c].w) || 4, h: (tam[c] && tam[c].h) || 3 }; });
      });
    });
  });
  return seq.then(function () { return out; });
}

// ── o ecrã do documento Word ──
function TbRImagens(p) {
  var galeria = React.useRef(null), camara = React.useRef(null);
  var lido = function (e) { var fs = Array.prototype.slice.call(e.target.files || []); e.target.value = ''; if (fs.length) p.onFicheiros(fs); };
  return tbH('span', { style: { display: 'contents' } },
    tbH(TbRBtn, { rot: 'Inserir imagem da galeria', onClick: function () { galeria.current.click(); } }, '🖼 Imagem'),
    tbH(TbRBtn, { rot: 'Tirar fotografia', onClick: function () { camara.current.click(); } }, '📷'),
    tbH(TbRBtn, { rot: 'Colar imagem da área de transferência', onClick: p.onColar }, '📋'),
    tbH('input', { ref: galeria, type: 'file', accept: 'image/*', multiple: true, onChange: lido, 'aria-label': 'Escolher imagens da galeria', style: { display: 'none' } }),
    tbH('input', { ref: camara, type: 'file', accept: 'image/*', capture: 'environment', onChange: lido, 'aria-label': 'Tirar fotografia', style: { display: 'none' } }));
}
function TbEditorWord(p) {
  var d = p.dados, modo = p.modo, estreito = p.larg < 1000;
  var b = tbBlocoRico(d.blocos), urls = React.useContext(TbUrlsCtx);
  var _v = React.useState(false); var previa = _v[0], setPrevia = _v[1];
  var _gw = React.useState(false); var grandeW = _gw[0], setGrandeW = _gw[1];
  var fich = React.useRef(null);
  if (!b) return tbH('div', { style: { padding: 20 } }, 'Este documento não tem texto.');
  var mudaRico = function (patch) { p.onDados({ blocos: d.blocos.map(function (x) { return x.id === b.id ? Object.assign({}, x, patch) : x; }) }); };
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], larguraPrev = Math.min(estreito ? p.larg - 32 : 760, 900);
  var acoes = tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
    modo === 'd' ? tbH(TbBtn, { onClick: p.onImprimir }, '🖨 Imprimir') : null,
    modo === 'd' ? tbH(TbBtn, { onClick: p.onModelo }, '📑 Guardar como modelo') : null,
    tbH(TbBtn, { onClick: function () { fich.current.click(); } }, '📥 Importar .docx'), tbH(TbBtn, { onClick: p.onExportarDocx }, '📤 Exportar .docx'),
    tbH(TbBtn, { onClick: function () { setGrandeW(true); }, tipo: 'primario' }, '👁 Pré-visualizar páginas'),
    tbH(TbBtn, { onClick: function () { setGrandeW(true); } }, '⛶ Ver grande'),
    modo === 'd' ? tbH(TbBtn, { onClick: p.onConverterCalculo }, '📊 Tabelas → folha de cálculo') : null,
    tbH(TbBtn, { disabled: p.nova, onClick: p.onDuplicar, title: p.nova ? 'Guarda primeiro' : '' }, '⧉ Duplicar'),
    tbH(TbBtn, { tipo: 'perigo', onClick: p.onApagar }, p.nova ? '🗑 Descartar' : '🗑 Apagar'),
    tbH('input', { ref: fich, type: 'file', accept: '.docx', 'aria-label': 'Importar documento .docx', style: { display: 'none' }, onChange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) p.onImportarDocx(f); } }));
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: modo === 'd' ? (p.nova ? 'Novo documento' : 'Editar documento') : (p.nova ? 'Novo modelo (documento)' : 'Editar modelo (documento)'), onVoltar: p.onVoltar, direita: tbH(TbBtn, { pequeno: true, tipo: 'primario', rot: 'Ver como sai impresso', onClick: function () { setGrandeW(true); } }, '👁 Ver como sai impresso') }),
    tbH('div', { style: { padding: 12, paddingBottom: 110, maxWidth: 1000, margin: '0 auto' } },
      modo === 'd' && p.estadoDoc === 'alterada' ? tbH('div', { style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Alterada depois de impressa — volta a contar como por imprimir.') : null,
      p.recuperado ? tbH('div', { style: { background: TB_ACENTO, color: TB_ACENTO_TXT, borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Rascunho recuperado deste aparelho. Ainda não está guardado na base.') : null,
      tbH(TbMeta, { dados: d, modo: modo, etiquetas: p.etiquetas, onDados: p.onDados, onOrientacao: function (v) { p.onDados({ orientacao: v }); } }),
      acoes,
      tbH(TbRicoCabRod, { bloco: b, onMuda: mudaRico }),
      tbH(TbEditorRico, { key: 'ed', html: b.html, urls: urls, estreito: p.larg < 860, apiRef: p.ricoApi, onChange: function (h) { mudaRico({ html: h }); }, onGuardar: p.onGuardar,
        onImagens: p.onFicheirosImagem, onFicheiros: p.onFicheiros, onEditarImagem: p.onEditarImagemRico,
        extrasBarra: tbH(TbRImagens, { onFicheiros: p.onFicheirosImagem, onColar: p.onColarImagem }) }),
      previa ? tbH('div', { 'data-previa': '1', style: { marginTop: 16 } },
        tbH('div', { style: { fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', marginBottom: 6 } }, 'Pré-visualização de impressão · A4 ' + (d.orientacao === 'horizontal' ? 'horizontal' : 'vertical')),
        tbH(TbEscalado, { largura: pg.w, zoom: Math.min(1, larguraPrev / pg.w) }, tbH(TbPaginasRico, { dados: d }))) : null),
    grandeW ? tbH(TbVerGrande, { doc: d, onImprimir: modo === 'd' ? function () { setGrandeW(false); p.onImprimir(); } : null, onFechar: function () { setGrandeW(false); } }) : null,
    tbH(TbBarraGuardar, { dados: d, orig: p.orig, nova: p.nova, guardadoEm: p.guardadoEm, ocupado: p.ocupado, onGuardar: p.onGuardar }));
}

function TbEstilos() {
  return tbH('style', null,
    '.tb-app input:focus,.tb-app textarea:focus,.tb-app select:focus,.tb-app button:focus-visible{outline:3px solid ' + TB_ACENTO + ' !important;outline-offset:1px}' +
    '.tb-app *{box-sizing:border-box}' +
    '@media print{.tb-no-print{display:none !important}}' + TB_RICO_CSS);
}
function TbAviso(p) {
  if (!p.aviso) return null;
  var erro = p.aviso.tipo === 'erro';
  var fundo = erro ? T.red : (p.aviso.tipo === 'ok' ? T.green : TB_ACENTO);
  return tbH('div', { className: 'tb-no-print', role: erro ? 'alert' : 'status', style: { position: 'fixed', top: 8, left: 8, right: 8, zIndex: 2000, background: fundo, color: erro || p.aviso.tipo === 'ok' ? '#fff' : TB_ACENTO_TXT, borderRadius: 12, padding: '12px 14px', fontWeight: 800, fontSize: 15, display: 'flex', gap: 10, alignItems: 'flex-start', boxShadow: '0 6px 24px rgba(0,0,0,.4)', border: '2px solid rgba(255,255,255,.5)' } },
    tbH('div', { style: { flex: 1, whiteSpace: 'pre-wrap' } }, p.aviso.texto),
    p.aviso.acao ? tbH('button', { type: 'button', onClick: function () { p.onFechar(); p.aviso.acao.fn(); }, style: { background: '#fff', color: '#111', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 900, minHeight: 34, padding: '0 12px', cursor: 'pointer' } }, p.aviso.acao.rot) : null,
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
    var visT = tbColsVis(b), somaT = 0; visT.forEach(function (i) { somaT += tbColPeso(b.cols[i]); });
    var fsT = b.fs > 0 ? b.fs : TB_FS_PADRAO;
    var cel = { border: '1px solid #000', padding: '4px 6px', fontSize: fsT, lineHeight: 1.3, textAlign: 'left', verticalAlign: 'top', wordBreak: 'break-word', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' };
    return tbH('div', { style: { marginBottom: 14 } },
      b.titulo ? tbH('div', { style: { fontWeight: 800, fontSize: fsT + 1, marginBottom: 4 } }, b.titulo) : null,
      tbH('table', { style: { width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' } },
        tbH('colgroup', null, visT.map(function (i) { return tbH('col', { key: b.cols[i].id, style: { width: (tbColPeso(b.cols[i]) / somaT * 100) + '%' } }); })),
        tbH('thead', null, tbH('tr', null, visT.map(function (i) { return tbH('th', { key: b.cols[i].id, style: Object.assign({}, cel, { background: '#E5E7EB', fontWeight: 800 }) }, b.cols[i].n || ' '); }))),
        tbH('tbody', null, b.rows.map(function (r) { return tbH('tr', { key: r.id }, visT.map(function (i) { return tbH('td', { key: b.cols[i].id, style: Object.assign({}, cel, { height: 22 }) }, r.c[i] || ' '); })); }))));
  }
  if (b.tipo === 'texto') {
    return tbH('div', { style: { marginBottom: 14, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: b.tam === 'g' ? 20 : (b.tam === 'p' ? 11 : 14), fontWeight: b.neg ? 800 : 400, lineHeight: 1.35 } }, b.texto);
  }
  if (b.tipo === 'grelha') {
    var calcG = tbCalcular(b.cells), uG = tbGrUsado(b), linG = tbGrLinhasVisiveis(b, calcG, Math.min(uG.r, 79)), colG = [];
    colG = tbGrColsMostradas(b).filter(function (c) { return c <= 29; });
    if (!colG.length) colG.push(0);
    return tbH('div', { style: { marginBottom: 14, overflow: 'hidden' } }, tbH(TbGrelhaEstatica, { b: b, calc: calcG, linhas: linG, colunas: colG }));
  }
  if (b.tipo === 'rico') return tbH('div', { className: 'tb-rico-c', dangerouslySetInnerHTML: { __html: tbRicoLimpa(b.html, { urls: p.semImagens ? {} : urls, vista: true, semImagens: !!p.semImagens }) } });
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
  if (tbTemRico(d.blocos)) return tbH(TbFolhaRico, { dados: d, semImagens: p.semImagens });
  if (tbUsaFluxo(d.blocos)) return tbH(TbFolhaRico, { dados: tbDocParaFluxo(d), semImagens: p.semImagens });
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
// Miniatura da lista: a 1.ª PÁGINA inteira, centrada, com a proporção real (A4 vertical/horizontal) e no máximo 220 px de altura; é a MESMA função de
// páginas da pré-visualização e da impressão (TbPaginasDoc), por isso não pode divergir. Tocar abre a pré-visualização grande.
function TbMiniatura(p) {
  var ref = React.useRef(null), _w = React.useState(0), w = _w[0], setW = _w[1];
  var pg = TB_PAGE[p.doc.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], ALT = 220;
  React.useLayoutEffect(function () {
    var el = ref.current; if (!el) return;
    var ler = function () { var x = el.clientWidth; setW(function (a) { return Math.abs(a - x) > 0.5 ? x : a; }); };
    ler(); var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(ler) : null; if (ro) ro.observe(el);
    return function () { if (ro) ro.disconnect(); };
  }, []);
  var s = w ? Math.min((w - 12) / pg.w, ALT / pg.h) : 0, lw = Math.round(pg.w * s), lh = Math.round(pg.h * s);
  return tbH('button', { ref: ref, type: 'button', 'data-miniatura': '1', 'aria-label': 'Ver «' + (p.titulo || 'Sem título') + '» em grande', onClick: p.onVer,
    style: { display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', width: '100%', height: ALT, padding: 0, margin: 0, border: tbBorda(), borderRadius: 10, background: T.surface2, overflow: 'hidden', cursor: 'pointer' } },
    w ? tbH('div', { 'data-miniatura-folha': '1', style: { position: 'relative', width: lw, height: lh, background: '#fff', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.45)', pointerEvents: 'none', textAlign: 'left', flexShrink: 0 } },
      tbH('div', { style: { position: 'absolute', left: 0, top: 0, width: pg.w, height: pg.h, overflow: 'hidden', transform: 'scale(' + s + ')', transformOrigin: '0 0' } }, tbH(TbPaginasDoc, { doc: p.doc, semImagens: true }))) : null,
    tbH('span', { style: { position: 'absolute', right: 6, bottom: 6, background: 'rgba(15,23,42,.9)', color: '#fff', borderRadius: 8, padding: '2px 8px', fontSize: 13, fontWeight: 800 } }, '👁 Ver'));
}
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
  var _mu = React.useState(''); var msgUma = _mu[0], setMsgUma = _mu[1];
  var _mt2 = React.useState(false); var mostraTodasT = _mt2[0], setMostraTodasT = _mt2[1];
  var _mo2 = React.useState(false); var maisOp = _mo2[0], setMaisOp = _mo2[1];
  var amarelo = { background: '#FDE047', color: '#1a1a1a', borderColor: '#CA8A04' };      // célula duvidosa (leitura de print)
  var duvC = function (rid, cid) { return duv[rid] && duv[rid][cid] ? amarelo : {}; };
  // Ctrl+V de células do Excel / tabela do Word: pergunta se substitui ou acrescenta. Uma só célula cola-se normalmente.
  var pegar = function (e) {
    var r = tbLerClipboardTabela(e.clipboardData);
    if (!r) return;
    e.preventDefault(); e.nativeEvent.__tbTabela = true;
    p.aoColarTabela(r);
  };
  var pgT = TB_PAGE[p.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], visN = tbColsVis(b).length, autoVaz = tbColsAuto(b);
  var escT = []; b.cols.forEach(function (c, i) { if (c.o === false) escT.push(i); });
  if (escT.length >= b.cols.length) escT = [];
  var vis = function (i) { return mostraTodasT || escT.indexOf(i) === -1; };      // desmarcadas ficam escondidas aqui (não se apagam)
  var setOcul = function (i, o) { on(Object.assign({}, b, { cols: tbSubst(b.cols, i, Object.assign({}, b.cols[i], { o: o })) })); };
  var todasOcul = function (o) { on(Object.assign({}, b, { cols: b.cols.map(function (c) { return Object.assign({}, c, { o: o }); }) })); };
  var ajustarT = function (modo) { var r = tbTabAjusta(b, pgT, modo), cabe = r._cabe; delete r._cabe; delete r._paginas; on(r); setMsgUma(modo === 'uma' && !cabe ? 'Tudo numa página só com letra ilegível (menos de 8 pt): usei o menor número de páginas possível com letra legível. Oculta colunas ou muda para horizontal para caber numa só.' : ''); };
  var mudaFs = function (d) { var f = Math.max(6, Math.min(30, (b.fs > 0 ? b.fs : TB_FS_PADRAO) + d)); on(Object.assign({}, b, { fs: f })); };
  var fsAtual = b.fs > 0 ? b.fs : TB_FS_PADRAO, Wt = pgT.w - 2 * TB_PAD, Ht = pgT.h - 2 * TB_PAD - 70;
  var multiPag = b.fs > 0 && tbTabAltura(b, b.fs, Wt) > Ht;
  var fsH = b.fs > 0 && p.orientacao !== 'horizontal' && p.onOrientacao ? tbTabAjusta(b, TB_PAGE.horizontal).fs : 0, fsV = fsH ? tbTabAjusta(b, TB_PAGE.vertical).fs : 0;
  var larga = p.orientacao !== 'horizontal' && p.onOrientacao && (visN >= TB_COLUNAS_HORIZONTAL || (b.fs > 0 && tbPt(b.fs) < 8) || (fsH && fsH >= fsV * 1.2));
  var painelT = tbH('details', { 'data-colunas': '1', open: b.cols.some(function (c) { return c.o === true; }) || autoVaz.length > 0 || b.cols.length >= TB_COLUNAS_HORIZONTAL || b.fs > 0, style: { background: T.surface2, borderRadius: 10, padding: '8px 10px', marginBottom: 10 } },
    tbH('summary', { style: { fontWeight: 900, cursor: 'pointer' } }, '🖨 Colunas e impressão (' + visN + ' de ' + b.cols.length + ' colunas)' + (b.fs > 0 ? ' · letra ' + tbPt(b.fs) + ' pt' : '')),
    tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' } },
      tbH(TbBtn, { pequeno: true, onClick: function () { todasOcul(false); } }, 'Todas'), tbH(TbBtn, { pequeno: true, onClick: function () { todasOcul(true); } }, 'Nenhuma'),
      tbH(TbBtn, { pequeno: true, 'data-mais-opcoes': '1', onClick: function () { setMaisOp(!maisOp); } }, maisOp ? 'Menos opções ▴' : 'Mais opções ▾'),
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { ajustarT('ajustar'); }, title: 'Usa a largura toda da folha e a maior letra com o menor número de páginas' }, '↔ Ajustar à A4'),
      tbH(TbBtn, { pequeno: true, onClick: function () { ajustarT('uma'); }, title: 'A maior letra legível com que a tabela inteira cabe numa só página' }, '▣ Tudo numa página')),
    msgUma ? tbH('div', { role: 'status', style: { background: '#FDE047', color: '#1a1a1a', border: '2px solid #CA8A04', borderRadius: 10, padding: '6px 10px', fontWeight: 800, marginBottom: 6 } }, msgUma) : null,
    tbH('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 6 } }, b.cols.map(function (c, i) {
      return tbH('div', { key: c.id, style: { display: 'flex', gap: 4, alignItems: 'center' } },
        tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, fontSize: 14, flex: 1, minWidth: 0 } },
          tbH('input', { type: 'checkbox', checked: !tbColOculta(b, i), style: { width: 20, height: 20 }, 'aria-label': 'Mostrar a coluna ' + (c.n || (i + 1)), onChange: function (e) { setOcul(i, !e.target.checked); } }),
          tbH('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, (c.n || ('coluna ' + (i + 1))) + (c.o == null && tbColVaziaTab(b, i) ? ' (vazia)' : ''))),
        maisOp ? tbH(TbBtn, { pequeno: true, rot: 'Mover a coluna ' + (c.n || (i + 1)) + ' para a esquerda', disabled: i === 0, onClick: function () { on(tbTabMoverColuna(b, i, -1)); }, style: { minHeight: 28, padding: '0 6px' } }, '◀') : null,
        maisOp ? tbH(TbBtn, { pequeno: true, rot: 'Mover a coluna ' + (c.n || (i + 1)) + ' para a direita', disabled: i === b.cols.length - 1, onClick: function () { on(tbTabMoverColuna(b, i, 1)); }, style: { minHeight: 28, padding: '0 6px' } }, '▶') : null);
    })),
    autoVaz.length ? tbH('div', { 'data-colunas-vazias': '1', role: 'status', style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 10, padding: '6px 10px', margin: '8px 0', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('span', { style: { fontWeight: 800, flex: 1, minWidth: 180 } }, autoVaz.length + (autoVaz.length === 1 ? ' coluna vazia não se imprime' : ' colunas vazias não se imprimem') + ' (' + autoVaz.map(function (i) { return b.cols[i].n || ('coluna ' + (i + 1)); }).join(', ') + ').'),
      tbH(TbBtn, { pequeno: true, onClick: function () { on(Object.assign({}, b, { cols: b.cols.map(function (c, i) { return autoVaz.indexOf(i) !== -1 ? Object.assign({}, c, { o: false }) : c; }) })); } }, 'Imprimir também')) : null,
    tbH('div', { style: { fontSize: 13, color: T.muted, fontWeight: 700, marginTop: 6 } }, 'Ocultar não apaga: as colunas ficam guardadas e podem voltar. Se não escolheres nenhuma, imprime-se a primeira.'),
    tbH('div', { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 } },
      tbH('span', { style: { fontWeight: 800 } }, 'Letra: ' + tbPt(fsAtual) + ' pt' + (b.fs > 0 ? '' : ' (automática)')),
      tbH(TbBtn, { pequeno: true, rot: 'Letra mais pequena', onClick: function () { mudaFs(-1); } }, 'A−'), tbH(TbBtn, { pequeno: true, rot: 'Letra maior', onClick: function () { mudaFs(1); } }, 'A+'),
      b.fs > 0 ? tbH(TbBtn, { pequeno: true, onClick: function () { on(Object.assign({}, b, { fs: 0 })); } }, 'Letra automática') : null),
    b.fs > 0 && tbPt(b.fs) < 8 ? tbH('div', { role: 'status', style: { background: '#FDE047', color: '#1a1a1a', border: '2px solid #CA8A04', borderRadius: 10, padding: '6px 10px', fontWeight: 800, marginTop: 8 } }, 'Letra pequena (' + tbPt(b.fs) + ' pt): custa a ler. Oculta colunas' + (p.orientacao !== 'horizontal' ? ' ou muda para horizontal.' : '.')) : null,
    multiPag ? tbH('div', { style: { fontSize: 13, fontWeight: 800, marginTop: 6 } }, 'Com esta letra a tabela ocupa mais de uma página; o cabeçalho repete-se em cada página.') : null,
    larga ? tbH('div', { 'data-sugestao-horizontal': '1', style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 10, padding: '6px 10px', marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('span', { style: { fontWeight: 800, flex: 1, minWidth: 180 } }, 'Esta folha fica melhor em horizontal.' + (fsH ? ' (letra ' + tbPt(fsH) + ' pt em vez de ' + tbPt(fsV) + ' pt)' : '')),
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.onOrientacao('horizontal'); } }, 'Mudar para horizontal')) : null);
  return tbH(TbCaixaBloco, { titulo: '▦ Tabela', primeiro: p.primeiro, ultimo: p.ultimo, onMover: p.onMover, onRemover: p.onRemover },
    tbH('div', { style: { marginBottom: 10 } }, tbH(TbInput, { valor: b.titulo, max: 120, placeholder: 'Título da tabela (opcional)', onMudar: function (v) { on(Object.assign({}, b, { titulo: v })); } })),
    painelT,
    tbH('div', { style: { overflowX: 'auto', paddingBottom: 6 } },
      tbH('table', { style: { borderCollapse: 'separate', borderSpacing: 4 } },
        tbH('thead', null, tbH('tr', null,
          tbH('th', { style: { width: 44 } }),
          b.cols.map(function (c, ci) {
            if (!vis(ci)) return null;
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
              if (!vis(ci)) return null;
              return tbH('td', { key: b.cols[ci].id, style: { verticalAlign: 'top' } },
                tbH(TbTextarea, { valor: x, linhas: Math.max(1, String(x).split('\n').length), rot: 'Linha ' + (ri + 1) + ', ' + (b.cols[ci].n || 'coluna ' + (ci + 1)), onPegar: pegar, celula: true, style: Object.assign({ resize: 'none', overflow: 'hidden', minHeight: 44 }, duvC(r.id, b.cols[ci].id)), onMudar: function (v) { on(tbLimpaDuv(tbTabCel(b, ri, ci, v), r.id, b.cols[ci].id)); } }));
            }));
        })))),
    tbH('div', { style: { display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' } },
      tbH(TbBtn, { onClick: function () { on(tbTabAddLinha(b)); } }, '+ Linha'),
      tbH(TbBtn, { onClick: function () { on(tbTabAddColuna(b)); } }, '+ Coluna'),
      escT.length ? tbH(TbBtn, { onClick: function () { setMostraTodasT(!mostraTodasT); } }, mostraTodasT ? 'Esconder as desmarcadas' : 'Mostrar todas as colunas (' + escT.length + (escT.length === 1 ? ' escondida)' : ' escondidas)')) : null,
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
        onChange: function (nb) { p.onChange(tbSubst(blocos, i, nb)); }, orientacao: p.orientacao, onOrientacao: p.onOrientacao, aoEditarImagem: p.aoEditarImagem, aoColarTabela: function (r) { p.aoColarTabela(b.id, r); } };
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
    tbH('div', { style: { fontSize: 13, color: T.muted, fontWeight: 700, marginBottom: 8 } }, 'Um print só se pode cortar nas pontas (🎨 Editar imagem). Para escolher colunas, cola as células do Excel (Ctrl+V) numa tabela.'),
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

// ── Fase 3: interface da folha de cálculo ──────────────────────────────────────────────────────────
function tbGrOcultas(b, calc) {   // linhas escondidas pelo filtro (a linha 1 nunca se esconde)
  var cols = Object.keys(b.filtro), oc = {}; if (!cols.length) return oc;
  var u = tbGrUsado(b);
  for (var r = 1; r <= u.r; r++) {
    for (var i = 0; i < cols.length; i++) {
      var c = +cols[i], cel = b.cells[tbCelKey(r, c)], txt = tbSemAcentos(tbFmtValor(calc(r, c), cel && cel.f));
      if (txt.indexOf(tbSemAcentos(b.filtro[cols[i]])) === -1) { oc[r] = true; break; }
    }
  }
  return oc;
}
function tbGrLinhasVisiveis(b, calc, ultima) { var oc = tbGrOcultas(b, calc), out = []; for (var r = 0; r <= Math.max(0, ultima); r++) if (!oc[r]) out.push(r); return out; }
function tbGrEstiloCelula(b, cel, v, gl) {
  var s = (cel && cel.s) || {}, num = typeof v === 'number';
  var st = { textAlign: s.al === 'c' ? 'center' : s.al === 'r' ? 'right' : s.al === 'l' ? 'left' : (num ? 'right' : 'left'), fontWeight: s.b ? 800 : 400, fontStyle: s.i ? 'italic' : 'normal', color: tbEhErro(v) ? '#B91C1C' : (s.c || '#111'), background: s.bg || '#fff' };
  var lado = function (k, nome) { st[nome] = s.bd && s.bd.indexOf(k) !== -1 ? '2px solid #000' : (gl ? '1px solid ' + gl : '1px solid transparent'); };
  lado('t', 'borderTop'); lado('r', 'borderRight'); lado('b', 'borderBottom'); lado('l', 'borderLeft');
  return st;
}
// A grelha tal como se imprime (sem seleção nem controlos). linhas/colunas = índices a mostrar (uma página, ou a folha toda).
function TbGrelhaEstatica(p) {
  var b = p.b, calc = p.calc, total = 0; p.colunas.forEach(function (c) { total += tbGrLarg(b, c); });
  var noSub = function (lista, i) { return lista.indexOf(i) !== -1; };
  return tbH('table', { style: { borderCollapse: 'collapse', tableLayout: 'fixed', width: total, fontSize: 12, fontFamily: 'Arial, Helvetica, sans-serif' } },
    tbH('colgroup', null, p.colunas.map(function (c) { return tbH('col', { key: c, style: { width: tbGrLarg(b, c) } }); })),
    tbH('tbody', null, p.linhas.map(function (r) {
      return tbH('tr', { key: r, 'data-r': r, style: p.alturas && p.alturas[r] ? { height: p.alturas[r] } : (b.rh[r] ? { height: b.rh[r] } : { height: TB_ALT_LIN }) }, p.colunas.map(function (c) {
        var f = tbGrFusao(b, r, c), props = { key: c };
        if (f && (f[0] !== r || f[1] !== c) && noSub(p.linhas, f[0]) && noSub(p.colunas, f[1])) return null;
        var cel = b.cells[tbCelKey(r, c)], v = calc(r, c);
        if (f && f[0] === r && f[1] === c) { props.rowSpan = p.linhas.filter(function (x) { return x >= f[0] && x <= f[2]; }).length; props.colSpan = p.colunas.filter(function (x) { return x >= f[1] && x <= f[3]; }).length; }
        props.style = Object.assign(tbGrEstiloCelula(b, f && (f[0] !== r || f[1] !== c) ? null : cel, f && (f[0] !== r || f[1] !== c) ? null : v, p.gl === false ? '' : '#BBB'), { padding: '3px 5px', verticalAlign: 'top', whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflow: 'hidden', lineHeight: 1.25 });
        return tbH('td', props, f && (f[0] !== r || f[1] !== c) ? '' : tbFmtValor(v, cel && cel.f));
      }));
    })));
}
// Páginas A4 de uma folha de cálculo: mede as linhas (texto que quebra, células altas), parte por altura, repete o cabeçalho
// em cada página e, se "ajustar a 1 página de largura", reduz a escala; se não, parte também por colunas.
// Empacota linhas inteiras em páginas (sem cortar): hs = alturas, Hu = altura útil da página (já na escala).
function tbEmpacota(hs, tituloH, h0, Hu, cab) {
  var pags = [], cur = [], usado = tituloH;
  hs.forEach(function (h, i) {
    if (cur.length && usado + h > Hu) { pags.push(cur); cur = []; usado = 0; if (cab) { cur.push(0); usado += hs[0]; } }
    if (!(cab && i === 0 && cur.length)) { cur.push(i); usado += h; }
  });
  if (cur.length) pags.push(cur);
  return pags;
}
// Nº de páginas e escala. letra mínima legível ≈ 7 pt (escala 0,8 sobre a letra de 12 px); depois a maior escala que ainda cabe nesse nº de páginas.
function tbPlanoCalc(hs, o) {
  // o: { W, H, total, tituloH, cab, aj1, escMan, um, cortar }
  var somaH = 0; hs.forEach(function (h) { somaH += h; });
  var h0 = o.cab ? hs[0] : 0, sW = Math.min(1.6, o.W / Math.max(1, o.total)), sBaixo = Math.min(sW, 0.89);          // 0,89 × 12 px = 8 pt
  if (o.escMan > 0) return { esc: o.escMan, tile: o.total * o.escMan > o.W + 0.5, somaH: somaH, h0: h0 };
  if (!o.aj1) return { esc: 1, tile: o.total > o.W + 0.5, somaH: somaH, h0: h0 };
  var esc;
  if (o.cortar) {
    var N = o.um ? 1 : 1, S = somaH + o.tituloH, capBaixo = o.H / sBaixo;
    N = tbPagsMin(S, h0, capBaixo);
    if (o.um && N > 1) N = N;            // "tudo numa página" não cabe com letra legível: fica o nº mínimo de páginas
    esc = Math.min(sW, N * o.H / (S + (N - 1) * h0));
    return { esc: Math.max(esc, Math.min(sW, 0.3)), tile: false, somaH: somaH, h0: h0, n: N };
  }
  var nBaixo = tbEmpacota(hs, o.tituloH, h0, o.H / sBaixo, o.cab).length, lo = sBaixo, hi = sW;
  if (tbEmpacota(hs, o.tituloH, h0, o.H / hi, o.cab).length <= nBaixo) esc = hi;
  else { for (var it = 0; it < 16; it++) { var mid = (lo + hi) / 2; if (tbEmpacota(hs, o.tituloH, h0, o.H / mid, o.cab).length <= nBaixo) lo = mid; else hi = mid; } esc = lo; }
  return { esc: esc, tile: false, somaH: somaH, h0: h0, n: nBaixo };
}
// Larguras das colunas que enchem SEMPRE a largura útil: reparte-a pelo conteúdo (colunas de texto comprido ganham espaço → menos quebras → linhas baixas)
// e escolhe a maior escala que mantém o MENOR nº de páginas com letra ≥ 8 pt. Devolve { coluna: px } (na escala 1).
function tbAutoCw(b, calc, cols, linhas, pg) {
  var PAD = TB_PAD_T, W = pg.w - 2 * PAD, H = pg.h - 2 * PAD, cwC = 12 * 0.6, lh = 15, pad = 7, tit = 48;
  var M = linhas.map(function (r) { return cols.map(function (c) { var cel = b.cells[tbCelKey(r, c)]; return cel ? String(tbFmtValor(calc(r, c), cel.f) == null ? '' : tbFmtValor(calc(r, c), cel.f)) : ''; }); });
  if (!M.length || M.length * cols.length > 4000) return null;
  var LL = tbPrepM(M), LL0 = LL.slice(0, 1), cache = {};
  var aval = function (s) { var k = Math.round(s * 100); if (cache[k]) return cache[k]; var ws = tbRepartirLargs(M, LL, W / s, cwC, lh, pad, 40), S = tbAltM(LL, ws, cwC, lh, pad, true), h0 = tbAltM(LL0, ws, cwC, lh, pad, true); return (cache[k] = { ws: ws, pags: tbPagsMin((S + tit) * s, h0 * s, H) }); };
  var sMin = 0.89, nMin = aval(sMin).pags, melhor = aval(sMin);
  for (var s = 1.6; s >= sMin - 1e-9; s -= 0.04) { var a = aval(s); if (a.pags <= nMin) { melhor = a; break; } }
  var cw = {}; cols.forEach(function (c, k) { cw[c] = Math.round(melhor.ws[k] * 10) / 10; });
  return cw;
}
function TbPaginasCalculo(p) {
  var d = p.dados, b0 = null; d.blocos.forEach(function (x) { if (!b0 && x.tipo === 'grelha') b0 = x; });
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], PAD = TB_PAD_T;
  var _m = React.useState(null); var m = _m[0], setM = _m[1];
  var ref = React.useRef(null);
  var calc = React.useMemo(function () { return b0 ? tbCalcular(b0.cells) : null; }, [b0 && b0.cells]);
  var colsBase = b0 ? tbGrColsMostradas(b0) : [0], linhasBase = b0 ? tbGrLinhasVisiveis(b0, calc, tbGrUsado(b0).r) : [];
  var autoCw = React.useMemo(function () { return b0 && b0.aj1 && !(b0.escMan > 0) ? tbAutoCw(b0, calc, colsBase, linhasBase, pg) : null; }, [b0, calc, pg.w]);
  var b = b0 && autoCw ? Object.assign({}, b0, { cw: Object.assign({}, b0.cw, autoCw) }) : b0;
  var u = b ? tbGrUsado(b) : { r: -1, c: -1 }, linhas = b ? tbGrLinhasVisiveis(b, calc, u.r) : [], cols = b ? tbGrColsMostradas(b) : [0];
  var chave = b ? JSON.stringify([b.cells, b.cw, b.rh, b.merges, b.filtro, b.nao, pg.w, b.escMan, b.aj1, b.um, b.ncortar, b.nencher, b.repCab, cols]) : '';
  var infoRef = React.useRef(null);
  React.useEffect(function () { if (p.onInfo && infoRef.current) p.onInfo(infoRef.current); });
  React.useLayoutEffect(function () {
    var t = ref.current; if (!t) return;
    var k = (t.getBoundingClientRect().width / (t.offsetWidth || 1)) || 1;         // escala dos antepassados (a pré-visualização reduzida)
    var hs = Array.prototype.map.call(t.querySelectorAll('tr[data-r]'), function (tr) { return Math.ceil(tr.getBoundingClientRect().height / k * 100) / 100; });
    setM({ chave: chave, hs: hs });
  }, [chave]);
  if (!b) return null;
  var medidor = tbH('div', { key: 'medidor', ref: ref, 'aria-hidden': 'true', style: { position: 'absolute', left: -99999, top: 0, visibility: 'hidden' } }, tbH(TbGrelhaEstatica, { b: b, calc: calc, linhas: linhas, colunas: cols }));
  if (!m || m.chave !== chave) return tbH('div', { 'data-img-pendente': '1', className: 'tb-no-print', style: { padding: 12, color: '#555' } }, medidor, 'A preparar as páginas…');
  var W = pg.w - 2 * PAD, H = pg.h - 2 * PAD, total = 0; cols.forEach(function (c) { total += tbGrLarg(b, c); });
  var hs = linhas.map(function (r, i) { return m.hs[i] || TB_ALT_LIN; }), tituloH = 48, cab = !!(b.repCab && linhas.length > 1 && linhas[0] === 0), cortar = !b.ncortar, encher = !b.nencher;
  var plano = tbPlanoCalc(hs, { W: W, H: H, total: total, tituloH: tituloH, cab: cab, aj1: b.aj1, escMan: b.escMan, um: b.um, cortar: cortar });
  var esc = plano.esc, Hu = H / esc, h0 = plano.h0, somaH = plano.somaH, alturas = {}, paginas = [];
  var blocosCol = [], atual = [], wcol = 0, Wu = W / esc;
  if (!plano.tile) blocosCol = [cols]; else { cols.forEach(function (c) { var lw = tbGrLarg(b, c); if (atual.length && wcol + lw > Wu) { blocosCol.push(atual); atual = []; wcol = 0; } atual.push(c); wcol += lw; }); if (atual.length) blocosCol.push(atual); }
  var janelas = null;          // modo "cortar linhas": janelas [a, a+cap) sobre a tabela inteira
  if (cortar) {
    var Nj = 1, e = 0;
    while (Nj < 300 && (Nj * Hu - tituloH - (Nj - 1) * h0) < somaH - 0.5) Nj++;
    if (encher) { var folga = Nj * Hu - tituloH - (Nj - 1) * h0 - somaH; e = Math.min(40, Math.max(0, folga / (linhas.length + (Nj - 1) * (cab ? 1 : 0)))); }
    linhas.forEach(function (r, i) { alturas[r] = hs[i] + e; });
    var h0e = h0 + (cab ? e : 0), a = 0; janelas = [];
    for (var jn = 0; jn < Nj; jn++) { var head = jn === 0 ? tituloH : (cab ? h0e : 0), cap = Hu - head; janelas.push({ a: a, head: head, cap: cap }); a += cap; }
    plano.n = Nj;
  } else {
    var pags = tbEmpacota(hs, tituloH, h0, Hu, cab);
    if (pags.length > 1) {          // distribuir por igual: nunca uma última página só com uma linha
      var alvoH = (somaH + tituloH + (pags.length - 1) * h0) / pags.length, np = [], cur = [], us = tituloH;
      hs.forEach(function (h, i) {
        if (cab && i === 0 && cur.length) return;
        if (cur.length && np.length < pags.length - 1 && (us + h > Hu || Math.abs(us - alvoH) < Math.abs(us + h - alvoH))) { np.push(cur); cur = []; us = 0; if (cab) { cur.push(0); us += hs[0]; } }
        cur.push(i); us += h;
      });
      if (cur.length) np.push(cur);
      var ok = np.length <= pags.length && np.every(function (pl) { var t = 0; pl.forEach(function (i) { t += hs[i]; }); return t + (np.indexOf(pl) === 0 ? tituloH : 0) <= Hu + 0.5; });
      if (ok) pags = np;
    }
    paginas = pags.map(function (pl, k) {
      var usado = k === 0 ? tituloH : 0; pl.forEach(function (i) { usado += hs[i]; });
      var ex = encher && pl.length ? Math.min(40, Math.max(0, (Hu - usado) / pl.length)) : 0, rowsH = {};
      pl.forEach(function (i) { rowsH[linhas[i]] = hs[i] + ex; });
      return { rows: pl.map(function (i) { return linhas[i]; }), alturas: rowsH };
    });
    plano.n = paginas.length;
  }
  var nTotal = plano.n * blocosCol.length;
  infoRef.current = { paginas: nTotal, pt: tbPt(12 * esc), esc: esc };
  var sw = tbSemanaIso(d.data_doc), n = 0, out = [medidor];
  var tituloEl = tbH('div', { style: { height: tituloH, fontFamily: 'Arial, Helvetica, sans-serif' } },
    tbH('div', { style: { fontSize: 20, fontWeight: 900, lineHeight: 1.15 } }, d.titulo || ' '),
    tbH('div', { style: { fontSize: 12, fontWeight: 700, marginTop: 2 } }, sw ? tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + ' · KW ' + sw.semana + '/' + sw.ano : '', d.etiqueta ? '  ·  ' + d.etiqueta : ''));
  var caixa = function (conteudo) { return tbH('div', { style: { position: 'absolute', left: PAD, top: PAD, width: Math.ceil(W / esc), height: Math.ceil(H / esc), overflow: 'hidden', transform: esc !== 1 ? 'scale(' + esc + ')' : 'none', transformOrigin: 'top left' } }, conteudo); };
  var folha = function (chaveP, numero, conteudo) { return tbH('div', { key: chaveP, className: 'tb-pag', 'data-pagina': numero, style: { width: pg.w, height: pg.h, background: '#fff', color: '#000', position: 'relative', overflow: 'hidden', boxShadow: '0 4px 16px rgba(0,0,0,.4)', flexShrink: 0, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } }, caixa(conteudo)); };
  blocosCol.forEach(function (bc, ci) {
    if (cortar) {
      var tops = [], acc = 0; linhas.forEach(function (r, i) { tops.push(acc); acc += alturas[r]; });
      janelas.forEach(function (jw, pi) {
        n++;
        var ri0 = 0; for (var q = 0; q < linhas.length; q++) { if (tops[q] + alturas[linhas[q]] > jw.a + 0.5) { ri0 = q; break; } }
        var ri1 = ri0; for (var q2 = ri0; q2 < linhas.length; q2++) { if (tops[q2] < jw.a + jw.cap - 0.5) ri1 = q2; }
        var visiveis = linhas.slice(ri0, ri1 + 1);
        out.push(folha('p' + n, n, tbH(React.Fragment, null,
          pi === 0 && ci === 0 ? tituloEl : null,
          pi > 0 && cab ? tbH('div', { 'data-cab-tabela': '1', style: { position: 'absolute', left: 0, top: 0, width: '100%' } }, tbH(TbGrelhaEstatica, { b: b, calc: calc, linhas: [linhas[0]], colunas: bc, alturas: alturas })) : null,
          tbH('div', { style: { position: 'absolute', left: 0, top: jw.head, width: '100%', height: Math.max(1, jw.cap), overflow: 'hidden' } },
            tbH('div', { style: { position: 'absolute', left: 0, top: tops[ri0] - jw.a } }, tbH(TbGrelhaEstatica, { b: b, calc: calc, linhas: visiveis, colunas: bc, alturas: alturas }))))));
      });
    } else {
      paginas.forEach(function (pgn, pi) {
        n++;
        out.push(folha('p' + n, n, tbH('div', null, ci === 0 && pi === 0 ? tituloEl : null, tbH(TbGrelhaEstatica, { b: b, calc: calc, linhas: pgn.rows, colunas: bc, alturas: pgn.alturas }))));
      });
    }
  });
  return tbH(React.Fragment, null, out);
}
// Uma ou várias páginas por folha. As folhas de cálculo paginam-se; as outras são uma página (reduzida se for alta).
function TbPaginasDoc(p) {
  var d = tbDadosFolha(p.doc);
  if (p.semImagens) d = Object.assign({}, d, { blocos: tbSemImagens(d.blocos) });         // miniaturas: nunca descarregam imagens
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  if (tbTemRico(d.blocos)) return tbH(TbPaginasRico, { dados: d });
  if (tbUsaFluxo(d.blocos)) return tbH(TbPaginasRico, { dados: tbDocParaFluxo(d), onInfo: p.onInfo });
  if (tbTipoFolha(d.blocos) === 'calculo') return tbH(TbPaginasCalculo, { dados: d, onInfo: p.onInfo });
  return tbH('div', { className: 'tb-pag', style: { width: pg.w, height: pg.h, boxShadow: '0 4px 16px rgba(0,0,0,.4)', flexShrink: 0, overflow: 'hidden' } }, tbH(TbFolha, { dados: d, semAviso: false }));
}

function TbGrBtn(p) { return tbH(TbBtn, { pequeno: true, rot: p.rot, title: p.rot, tipo: p.ativo ? 'primario' : 'sec', onClick: p.onClick, disabled: p.disabled, style: Object.assign({ minWidth: 36, padding: '4px 8px' }, p.style || {}) }, p.children); }
function TbGrBarra(p) {
  var b = p.b, s = p.sel, sep = tbH('span', { style: { width: 6 } });
  var cel = b.cells[tbCelKey(s.ar, s.ac)] || {}, st = cel.s || {};
  var corInput = function (rot, valor, aoMudar, simbolo) {
    return tbH('label', { title: rot, style: { display: 'inline-flex', alignItems: 'center', gap: 2, minHeight: 34, padding: '0 6px', border: tbBorda(), borderRadius: 12, background: T.surface2, fontWeight: 900, cursor: 'pointer' } }, simbolo,
      tbH('input', { type: 'color', 'aria-label': rot, value: valor, onChange: function (e) { aoMudar(e.target.value); }, style: { width: 22, height: 22, border: 'none', padding: 0, background: 'none' } }));
  };
  var linha1 = tbH('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 } },
    tbH(TbGrBtn, { rot: 'Desfazer', onClick: p.onDesfazer, disabled: !p.podeDesfazer }, '↶'), tbH(TbGrBtn, { rot: 'Refazer', onClick: p.onRefazer, disabled: !p.podeRefazer }, '↷'), sep,
    tbH(TbGrBtn, { rot: 'Negrito', ativo: tbGrTodosTem(b, s, 'b'), onClick: function () { p.onEstilo({ b: !tbGrTodosTem(b, s, 'b') }); }, style: { fontWeight: 900 } }, 'B'),
    tbH(TbGrBtn, { rot: 'Itálico', ativo: tbGrTodosTem(b, s, 'i'), onClick: function () { p.onEstilo({ i: !tbGrTodosTem(b, s, 'i') }); }, style: { fontStyle: 'italic' } }, 'I'),
    corInput('Cor do texto', st.c || '#111111', function (v) { p.onEstilo({ c: v }); }, 'A'), corInput('Cor de fundo', st.bg || '#ffffff', function (v) { p.onEstilo({ bg: v }); }, '▮'),
    tbH(TbGrBtn, { rot: 'Alinhar à esquerda', ativo: st.al === 'l', onClick: function () { p.onEstilo({ al: 'l' }); } }, '⇤'), tbH(TbGrBtn, { rot: 'Centrar', ativo: st.al === 'c', onClick: function () { p.onEstilo({ al: 'c' }); } }, '↔'), tbH(TbGrBtn, { rot: 'Alinhar à direita', ativo: st.al === 'r', onClick: function () { p.onEstilo({ al: 'r' }); } }, '⇥'), sep,
    tbH('select', { 'aria-label': 'Bordas', value: '', onChange: function (e) { p.onBordas(e.target.value); e.target.value = ''; }, style: Object.assign(tbEstiloInput(), { width: 'auto', minHeight: 34, padding: '2px 6px' }) },
      tbH('option', { value: '' }, 'Bordas…'), tbH('option', { value: 'todas' }, 'Todas'), tbH('option', { value: 'contorno' }, 'Contorno'), tbH('option', { value: 'inferior' }, 'Inferior'), tbH('option', { value: 'nenhuma' }, 'Nenhuma')),
    tbH(TbGrBtn, { rot: 'Unir células', onClick: p.onUne }, '⊞'), tbH(TbGrBtn, { rot: 'Separar células', onClick: p.onSepara }, '⊟'), sep,
    tbH('select', { 'aria-label': 'Formato', value: cel.f || '', onChange: function (e) { p.onFormato(e.target.value); }, style: Object.assign(tbEstiloInput(), { width: 'auto', minHeight: 34, padding: '2px 6px' }) },
      tbH('option', { value: '' }, 'Geral'), tbH('option', { value: 'txt' }, 'Texto'), tbH('option', { value: 'n0' }, 'Número 0'), tbH('option', { value: 'n1' }, 'Número 0,0'), tbH('option', { value: 'n2' }, 'Número 0,00'), tbH('option', { value: 'chf' }, 'CHF'), tbH('option', { value: 'p0' }, 'Percentagem'), tbH('option', { value: 'p2' }, 'Percentagem 0,00'), tbH('option', { value: 'data' }, 'Data')),
    tbH(TbGrBtn, { rot: 'Menos casas decimais', onClick: function () { p.onFormato(tbGrCasas(cel.f, -1)); } }, '.0−'), tbH(TbGrBtn, { rot: 'Mais casas decimais', onClick: function () { p.onFormato(tbGrCasas(cel.f, 1)); } }, '.0+'));
  var linha2 = tbH('div', { style: { display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 } },
    tbH(TbGrBtn, { rot: 'Inserir linha acima', onClick: function () { p.onEstrutura('l', 'ins', s.r0); } }, '＋Lin↑'), tbH(TbGrBtn, { rot: 'Inserir linha abaixo', onClick: function () { p.onEstrutura('l', 'ins', s.r1 + 1); } }, '＋Lin↓'),
    tbH(TbGrBtn, { rot: 'Apagar linha', onClick: function () { p.onEstrutura('l', 'del', s.r0); } }, '✕Lin'), tbH(TbGrBtn, { rot: 'Mover linha para cima', onClick: function () { p.onEstrutura('l', 'mov', s.r0, -1); } }, '▲Lin'), tbH(TbGrBtn, { rot: 'Mover linha para baixo', onClick: function () { p.onEstrutura('l', 'mov', s.r0, 1); } }, '▼Lin'), sep,
    tbH(TbGrBtn, { rot: 'Inserir coluna à esquerda', onClick: function () { p.onEstrutura('c', 'ins', s.c0); } }, '＋Col←'), tbH(TbGrBtn, { rot: 'Inserir coluna à direita', onClick: function () { p.onEstrutura('c', 'ins', s.c1 + 1); } }, '＋Col→'),
    tbH(TbGrBtn, { rot: 'Apagar coluna', onClick: function () { p.onEstrutura('c', 'del', s.c0); } }, '✕Col'), tbH(TbGrBtn, { rot: 'Mover coluna para a esquerda', onClick: function () { p.onEstrutura('c', 'mov', s.c0, -1); } }, '◀Col'), tbH(TbGrBtn, { rot: 'Mover coluna para a direita', onClick: function () { p.onEstrutura('c', 'mov', s.c0, 1); } }, '▶Col'), sep,
    tbH(TbGrBtn, { rot: 'Congelar a primeira linha', ativo: b.cong, onClick: p.onCongelar }, '❄ 1.ª linha'),
    tbH(TbGrBtn, { rot: 'Ordenar de A a Z', onClick: function () { p.onOrdena(true); } }, 'A→Z'), tbH(TbGrBtn, { rot: 'Ordenar de Z a A', onClick: function () { p.onOrdena(false); } }, 'Z→A'),
    tbH(TbGrBtn, { rot: 'Preencher para baixo', onClick: p.onPreenche }, '⬇ Preencher'),
    tbH('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, fontSize: 13 } }, 'Filtro col. ' + tbColLetra(s.ac),
      tbH('input', { type: 'text', autoComplete: 'off', 'aria-label': 'Filtro da coluna ' + tbColLetra(s.ac), value: b.filtro[s.ac] || '', placeholder: 'contém…', onChange: function (e) { p.onFiltro(s.ac, e.target.value); }, style: Object.assign(tbEstiloInput(), { width: 110, minHeight: 34, padding: '2px 6px', fontSize: 14 }) })),
    tbH('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, fontSize: 13 } }, 'Larg.',
      tbH('input', { type: 'text', inputMode: 'decimal', autoComplete: 'off', 'aria-label': 'Largura da coluna ' + tbColLetra(s.ac), value: tbGrLarg(b, s.ac), onChange: function (e) { p.onTamanho('c', s.ac, e.target.value); }, style: Object.assign(tbEstiloInput(), { width: 60, minHeight: 34, padding: '2px 6px', fontSize: 14 }) })),
    tbH('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 800, fontSize: 13 } }, 'Alt.',
      tbH('input', { type: 'text', inputMode: 'decimal', autoComplete: 'off', 'aria-label': 'Altura da linha ' + (s.ar + 1), value: tbGrAlt(b, s.ar), onChange: function (e) { p.onTamanho('l', s.ar, e.target.value); }, style: Object.assign(tbEstiloInput(), { width: 60, minHeight: 34, padding: '2px 6px', fontSize: 14 }) })));
  return tbH('div', null, linha1, linha2);
}
function tbBordasDe(b, sel, modo) {
  return tbGrAplicaSel(b, sel, function (cel) { return cel; }) && (function () {
    var cells = Object.assign({}, b.cells);
    tbGrCelulasDe(b, sel).forEach(function (rc) {
      var r = rc[0], c = rc[1], k = tbCelKey(r, c), cel = Object.assign({}, cells[k] || {}), s = Object.assign({}, cel.s || {}), bd = '';
      if (modo === 'todas') bd = 'trbl'; else if (modo === 'inferior') bd = 'b';
      else if (modo === 'contorno') { if (r === sel.r0) bd += 't'; if (c === sel.c1) bd += 'r'; if (r === sel.r1) bd += 'b'; if (c === sel.c0) bd += 'l'; }
      var antigo = s.bd || ''; if (modo !== 'nenhuma' && modo !== 'inferior') { for (var i = 0; i < antigo.length; i++) if (bd.indexOf(antigo[i]) === -1) bd += antigo[i]; }
      if (modo === 'inferior') { bd = antigo.indexOf('b') === -1 ? antigo + 'b' : antigo; }
      if (bd) s.bd = bd; else delete s.bd;
      if (Object.keys(s).length) cel.s = s; else delete cel.s;
      if (cel.v == null && !cel.f && !cel.s) delete cells[k]; else cells[k] = cel;
    });
    return Object.assign({}, b, { cells: cells });
  })();
}
function TbGrelha(p) {
  var b = p.bloco;
  var calc = React.useMemo(function () { return tbCalcular(b.cells); }, [b.cells]);
  var _s = React.useState({ r0: 0, c0: 0, r1: 0, c1: 0, ar: 0, ac: 0 }); var sel = _s[0], setSel = _s[1];
  var _e = React.useState(null); var ed = _e[0], setEd = _e[1];
  var _a = React.useState(null); var arr = _a[0], setArr = _a[1];
  var _h = React.useState(0); var hv = _h[0], setHv = _h[1];       // só para repintar quando muda o histórico
  var histLocal = React.useRef({ passado: [], futuro: [] }), hist = p.hist || histLocal, clip = React.useRef(null), arrastando = React.useRef(false), raiz = React.useRef(null), inputCel = React.useRef(null);
  var _mt = React.useState(false); var mostraTodas = _mt[0], setMostraTodas = _mt[1];
  var ocRef = React.useRef({});
  var bRef = React.useRef(b); bRef.current = b;
  var selRef = React.useRef(sel); selRef.current = sel;
  var edRef = React.useRef(ed); edRef.current = ed;
  var arrRef = React.useRef(arr); arrRef.current = arr;
  var focar = function () { if (raiz.current) raiz.current.focus(); };
  var aplicar = function (nb) {
    if (!nb || nb === bRef.current) return;
    var h = hist.current; h.passado.push(bRef.current); if (h.passado.length > 100) h.passado.shift(); h.futuro = [];
    setHv(function (n) { return n + 1; }); p.onChange(nb);
  };
  var desfazer = function () { var h = hist.current; if (!h.passado.length) return; h.futuro.push(bRef.current); setHv(function (n) { return n + 1; }); p.onChange(h.passado.pop()); };
  var refazer = function () { var h = hist.current; if (!h.futuro.length) return; h.passado.push(bRef.current); setHv(function (n) { return n + 1; }); p.onChange(h.futuro.pop()); };
  var selecionar = function (r, c, estende) {
    var s = selRef.current, nb = bRef.current, ar = estende ? s.ar : r, ac = estende ? s.ac : c;
    r = Math.max(0, Math.min(nb.nl - 1, r)); c = Math.max(0, Math.min(nb.nc - 1, c));
    var r0 = Math.min(ar, r), r1 = Math.max(ar, r), c0 = Math.min(ac, c), c1 = Math.max(ac, c), mudou = true;
    while (mudou) { mudou = false; nb.merges.forEach(function (m) { if (m[0] <= r1 && m[2] >= r0 && m[1] <= c1 && m[3] >= c0) { if (m[0] < r0) { r0 = m[0]; mudou = true; } if (m[2] > r1) { r1 = m[2]; mudou = true; } if (m[1] < c0) { c0 = m[1]; mudou = true; } if (m[3] > c1) { c1 = m[3]; mudou = true; } } }); }
    var f = !estende ? tbGrFusao(nb, ar, ac) : null; if (f) { ar = f[0]; ac = f[1]; }
    setSel({ r0: r0, c0: c0, r1: r1, c1: c1, ar: ar, ac: ac });
  };
  var iniciaEdicao = function (r, c, txt, desde) {
    var nb = bRef.current, f = tbGrFusao(nb, r, c); if (f) { r = f[0]; c = f[1]; }
    setEd({ r: r, c: c, txt: txt != null ? txt : tbGrRawEdicao(nb.cells[tbCelKey(r, c)]), desde: desde || 'cel' });
  };
  var confirma = function (mover) {
    var e = edRef.current; if (!e) return;
    edRef.current = null; setEd(null);      // o ref limpa-se já: o blur do campo não pode confirmar uma 2.ª vez
    var nb0 = bRef.current;
    if (tbGrRawEdicao(nb0.cells[tbCelKey(e.r, e.c)]) !== e.txt) aplicar(tbGrEscreve(nb0, e.r, e.c, e.txt));      // sem alteração: nada no histórico
    if (mover === 'baixo') selecionar(e.r + 1, e.c, false); else if (mover === 'direita') { var cD = e.c + 1, oD = ocRef.current, ncD = bRef.current.nc; while (oD[cD] && cD < ncD - 1) cD++; selecionar(e.r, cD, false); } else selecionar(e.r, e.c, false);
    if (e.desde === 'cel') focar();
  };
  var cancela = function () { edRef.current = null; setEd(null); focar(); };
  React.useEffect(function () { if (ed && ed.desde === 'cel' && inputCel.current) { inputCel.current.focus(); var l = inputCel.current.value.length; try { inputCel.current.setSelectionRange(l, l); } catch (e) { tbLog('cursor da célula', e); } } }, [ed && ed.r, ed && ed.c, ed && ed.desde]);
  // redimensionar colunas/linhas arrastando a borda do cabeçalho
  React.useEffect(function () {
    if (!arr) return;
    var mover = function (e) { var a = arrRef.current; if (!a) return; var v = Math.max(20, Math.min(900, Math.round(a.v0 + (a.eixo === 'c' ? e.clientX : e.clientY) - a.x0))); setArr(Object.assign({}, a, { atual: v })); };
    var largar = function () { var a = arrRef.current; setArr(null); if (a && a.atual != null) { var nb = bRef.current, k = a.eixo === 'c' ? 'cw' : 'rh', o = Object.assign({}, nb[k]); o[a.i] = a.atual; var n = {}; n[k] = o; aplicar(Object.assign({}, nb, n)); } };
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', largar);
    return function () { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', largar); };
  }, [!!arr]);
  var oc = React.useMemo(function () { return tbGrOcultas(b, calc); }, [b.filtro, calc]);
  var larguraDe = function (c) { return arr && arr.eixo === 'c' && arr.i === c && arr.atual != null ? arr.atual : tbGrLarg(b, c); };
  var alturaDe = function (r) { return arr && arr.eixo === 'l' && arr.i === r && arr.atual != null ? arr.atual : tbGrAlt(b, r); };
  var pegaRef = function (r, c) { return tbColLetra(c) + (r + 1); };
  var noMouseDownCelula = function (e, r, c) {
    var e0 = edRef.current;
    if (e0 && e0.txt.charAt(0) === '=' && /(^=|[-+*\/^&(;,<>=:])\s*$/.test(e0.txt)) { e.preventDefault(); setEd(Object.assign({}, e0, { txt: e0.txt + pegaRef(r, c) })); return; }     // clicar numa célula insere a referência
    if (e0) confirma('nada');
    arrastando.current = true; selecionar(r, c, e.shiftKey);
    var parar = function () { arrastando.current = false; window.removeEventListener('mouseup', parar); }; window.addEventListener('mouseup', parar);
    focar();
  };
  var teclas = function (e) {
    if (edRef.current) return;
    var t = e.target.tagName; if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    var s = selRef.current, nb = bRef.current, k = e.key, cmd = e.ctrlKey || e.metaKey;
    var vc = function (c, dc) { var o = ocRef.current, n = nb.nc; while (dc && o[c] && c > 0 && c < n - 1) c += dc; return c; };
    var mov = function (dr, dc) { e.preventDefault(); if (e.shiftKey) { var fr = s.ar === s.r0 ? s.r1 : s.r0, fc = s.ac === s.c0 ? s.c1 : s.c0; selecionar(fr + dr, vc(fc + dc, dc), true); } else selecionar(s.ar + dr, vc(s.ac + dc, dc), false); };
    if (k === 'ArrowDown') return mov(1, 0); if (k === 'ArrowUp') return mov(-1, 0); if (k === 'ArrowRight') return mov(0, 1); if (k === 'ArrowLeft') return mov(0, -1);
    if (k === 'Tab') { e.preventDefault(); return selecionar(s.ar, vc(s.ac + (e.shiftKey ? -1 : 1), e.shiftKey ? -1 : 1), false); }
    if (k === 'Enter') { e.preventDefault(); return selecionar(s.ar + (e.shiftKey ? -1 : 1), s.ac, false); }
    if (k === 'F2') { e.preventDefault(); return iniciaEdicao(s.ar, s.ac, null, 'cel'); }
    if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return aplicar(tbGrLimpa(nb, s)); }
    if (cmd && (k === 'z' || k === 'Z')) { e.preventDefault(); return e.shiftKey ? refazer() : desfazer(); }
    if (cmd && (k === 'y' || k === 'Y')) { e.preventDefault(); return refazer(); }
    if (cmd && (k === 'b' || k === 'B')) { e.preventDefault(); return aplicar(tbGrEstilo(nb, s, { b: !tbGrTodosTem(nb, s, 'b') })); }
    if (cmd && (k === 'i' || k === 'I')) { e.preventDefault(); return aplicar(tbGrEstilo(nb, s, { i: !tbGrTodosTem(nb, s, 'i') })); }
    if (cmd && (k === 'd' || k === 'D')) { e.preventDefault(); return aplicar(tbGrPreenche(nb, s)); }
    if (cmd && (k === 'a' || k === 'A')) { e.preventDefault(); return setSel({ r0: 0, c0: 0, r1: nb.nl - 1, c1: nb.nc - 1, ar: 0, ac: 0 }); }
    if (!cmd && !e.altKey && k.length === 1) { e.preventDefault(); return iniciaEdicao(s.ar, s.ac, k, 'cel'); }
  };
  var copiar = function (e, cortar) {
    if (edRef.current) return;
    var t = e.target.tagName; if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    var s = selRef.current, c = tbGrCopia(bRef.current, s); clip.current = c; e.clipboardData.setData('text/plain', c.tsv); e.preventDefault();
    if (cortar) aplicar(tbGrLimpa(bRef.current, s));
  };
  var colar = function (e) {
    if (edRef.current) return;
    var t = e.target.tagName; if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    var dt = e.clipboardData, texto = (dt && dt.getData('text/plain')) || '', html = (dt && dt.getData('text/html')) || '', s = selRef.current, nb = bRef.current;
    e.preventDefault(); e.nativeEvent.__tbTabela = true;
    if (clip.current && texto.replace(/\r/g, '') === clip.current.tsv) { aplicar(tbGrCola(nb, s.r0, s.c0, clip.current)); return; }
    var m = null; try { m = tbMatrizDeHtml(html); } catch (er) { tbLog('colar HTML na grelha', er); m = null; }
    if (!m || !m.length) m = texto.indexOf('\t') !== -1 || texto.indexOf('\n') !== -1 ? tbMatrizDeTexto(texto.replace(/\r\n/g, '\n').replace(/\n$/, '')) : (texto ? [[texto]] : null);
    if (!m || !m.length) return;
    if (m.length > TB_GR_MAX_NL || m[0].length > TB_GR_MAX_NC) { p.onAviso('Demasiado grande para colar na grelha (máximo ' + TB_GR_MAX_NL + ' × ' + TB_GR_MAX_NC + ').'); return; }
    aplicar(tbGrColaTexto(nb, s.r0, s.c0, m));
  };
  var estruturar = function (eixo, acao, i, d) {
    var nb = bRef.current, n = nb;
    if (acao === 'ins') n = tbGrInsere(nb, eixo, i); else if (acao === 'del') n = tbGrRemove(nb, eixo, i); else if (acao === 'mov') n = tbGrMove(nb, eixo, i, d);
    aplicar(n);
    if (acao === 'mov') { var s = selRef.current; if (eixo === 'l') selecionar(Math.max(0, Math.min(n.nl - 1, i + d)), s.ac, false); else selecionar(s.ar, Math.max(0, Math.min(n.nc - 1, i + d)), false); }
  };
  var barra = tbH(TbGrBarra, { b: b, sel: sel, podeDesfazer: hist.current.passado.length > 0, podeRefazer: hist.current.futuro.length > 0,
    onDesfazer: desfazer, onRefazer: refazer, onEstilo: function (patch) { aplicar(tbGrEstilo(bRef.current, selRef.current, patch)); },
    onBordas: function (m) { if (m) aplicar(tbBordasDe(bRef.current, selRef.current, m)); }, onUne: function () { aplicar(tbGrUne(bRef.current, selRef.current)); }, onSepara: function () { aplicar(tbGrSepara(bRef.current, selRef.current)); },
    onFormato: function (f) { aplicar(tbGrFormato(bRef.current, selRef.current, f || null)); }, onEstrutura: estruturar,
    onCongelar: function () { aplicar(Object.assign({}, bRef.current, { cong: !bRef.current.cong })); },
    onOrdena: function (asc) { var nb = bRef.current, s = selRef.current, u = tbGrUsado(nb), r0 = nb.cong ? 1 : 0; if (u.r - r0 < 1) return; aplicar(tbGrOrdena(nb, s.ac, asc, r0, u.r)); },
    onPreenche: function () { aplicar(tbGrPreenche(bRef.current, selRef.current)); },
    onFiltro: function (c, v) { var nb = bRef.current, f = Object.assign({}, nb.filtro); if (v) f[c] = v; else delete f[c]; aplicar(Object.assign({}, nb, { filtro: f })); },
    onTamanho: function (eixo, i, v) { var n = parseInt(String(v).replace(/[^\d]/g, ''), 10), nb = bRef.current, o = Object.assign({}, eixo === 'c' ? nb.cw : nb.rh); if (!n) delete o[i]; else o[i] = Math.max(20, Math.min(900, n)); var x = {}; x[eixo === 'c' ? 'cw' : 'rh'] = o; aplicar(Object.assign({}, nb, x)); } });
  var celAtiva = b.cells[tbCelKey(sel.ar, sel.ac)];
  var barraFormula = tbH('div', { style: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 } },
    tbH('div', { 'aria-label': 'Célula ativa', style: { minWidth: 64, textAlign: 'center', fontWeight: 900, border: tbBorda(), borderRadius: 10, padding: '8px 6px', background: T.surface2 } }, tbColLetra(sel.ac) + (sel.ar + 1) + (sel.r1 > sel.r0 || sel.c1 > sel.c0 ? ':' + tbColLetra(sel.c1) + (sel.r1 + 1) : '')),
    tbH('span', { style: { fontWeight: 900, fontStyle: 'italic' } }, 'fx'),
    tbH('input', { type: 'text', autoComplete: 'off', spellCheck: false, 'aria-label': 'Barra de fórmulas', value: ed ? ed.txt : tbGrRawEdicao(celAtiva),
      onFocus: function () { if (!edRef.current) iniciaEdicao(selRef.current.ar, selRef.current.ac, null, 'barra'); },
      onChange: function (e) { var v = e.target.value; setEd(function (x) { return x ? Object.assign({}, x, { txt: v }) : { r: selRef.current.ar, c: selRef.current.ac, txt: v, desde: 'barra' }; }); },
      onKeyDown: function (e) { if (e.key === 'Enter') { e.preventDefault(); confirma('baixo'); e.target.blur(); focar(); } else if (e.key === 'Escape') { e.preventDefault(); setEd(null); e.target.blur(); focar(); } },
      style: Object.assign(tbEstiloInput(), { flex: 1, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' }) }));
  // Colunas desmarcadas em «Colunas a imprimir» ficam escondidas na grelha (não se apagam); uniões e «todas escondidas» nunca se escondem.
  var escondidas = {}, nEsc = 0; for (var ce = 0; ce < b.nc; ce++) if ((b.nao || {})[ce] === true && !b.merges.some(function (m) { return m[1] <= ce && m[3] >= ce; })) { escondidas[ce] = true; nEsc++; }
  if (nEsc >= b.nc) { escondidas = {}; nEsc = 0; }
  var ocC = mostraTodas ? {} : escondidas; ocRef.current = ocC;
  var u = tbGrUsado(b), TH = 26, larguraTabela = 40;
  for (var cw0 = 0; cw0 < b.nc; cw0++) if (!ocC[cw0]) larguraTabela += larguraDe(cw0);
  var cabCols = []; for (var c = 0; c < b.nc; c++) (function (c) {
    if (ocC[c]) return;
    var dentro = c >= sel.c0 && c <= sel.c1 && sel.r0 === 0 && sel.r1 === b.nl - 1;
    cabCols.push(tbH('th', { key: c, 'data-col': c, onMouseDown: function (e) { if (e.target.getAttribute && e.target.getAttribute('data-alca')) return; if (edRef.current) confirma('nada'); selecionar(0, c, false); setSel({ r0: 0, c0: c, r1: bRef.current.nl - 1, c1: c, ar: 0, ac: c }); focar(); },
      style: { position: 'sticky', top: 0, zIndex: 3, background: c >= sel.c0 && c <= sel.c1 ? '#BAE6FD' : '#E5E7EB', color: '#111', border: '1px solid #9CA3AF', height: TH, fontSize: 12, fontWeight: 800, cursor: 'pointer', userSelect: 'none' } }, tbColLetra(c),
      tbH('div', { 'data-alca': 'c', 'aria-label': 'Redimensionar a coluna ' + tbColLetra(c), onPointerDown: function (e) { e.preventDefault(); e.stopPropagation(); setArr({ eixo: 'c', i: c, v0: tbGrLarg(bRef.current, c), x0: e.clientX, atual: null }); }, style: { position: 'absolute', right: -4, top: 0, width: 9, height: '100%', cursor: 'col-resize', zIndex: 4 } })));
  })(c);
  var linhasTr = []; for (var r = 0; r < b.nl; r++) (function (r) {
    if (oc[r]) return;
    var tds = [tbH('th', { key: 'h', 'data-lin': r, onMouseDown: function () { if (edRef.current) confirma('nada'); setSel({ r0: r, c0: 0, r1: r, c1: bRef.current.nc - 1, ar: r, ac: 0 }); focar(); },
      style: { position: 'sticky', left: 0, zIndex: 2, background: r >= sel.r0 && r <= sel.r1 ? '#BAE6FD' : '#E5E7EB', color: '#111', border: '1px solid #9CA3AF', fontSize: 12, fontWeight: 800, width: 40, minWidth: 40, cursor: 'pointer', userSelect: 'none' } }, r + 1,
      tbH('div', { 'data-alca': 'l', 'aria-label': 'Redimensionar a linha ' + (r + 1), onPointerDown: function (e) { e.preventDefault(); e.stopPropagation(); setArr({ eixo: 'l', i: r, v0: tbGrAlt(bRef.current, r), x0: e.clientY, atual: null }); }, style: { position: 'absolute', left: 0, bottom: -4, height: 9, width: '100%', cursor: 'row-resize', zIndex: 4 } }))];
    for (var c = 0; c < b.nc; c++) (function (c) {
      if (ocC[c]) return;
      var f = tbGrFusao(b, r, c); if (f && (f[0] !== r || f[1] !== c)) return;
      var k = tbCelKey(r, c), cel = b.cells[k], v = calc(r, c), dentro = r >= sel.r0 && r <= sel.r1 && c >= sel.c0 && c <= sel.c1, ativa = r === sel.ar && c === sel.ac;
      var editando = ed && ed.desde === 'cel' && ed.r === r && ed.c === c;
      var st = Object.assign(tbGrEstiloCelula(b, cel, v, '#D4D4D8'), { padding: '0 5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: b.rh[r] ? 'pre-wrap' : 'nowrap', verticalAlign: 'top', fontSize: 13, height: alturaDe(r), cursor: 'cell', position: 'relative' });
      if (b.cong && r === 0) { st.position = 'sticky'; st.top = TH; st.zIndex = 1; }
      if (dentro) st.boxShadow = 'inset 0 0 0 9999px rgba(6,182,212,.18)';
      if (ativa) { st.outline = '2px solid ' + TB_ACENTO; st.outlineOffset = -2; }
      var props = { key: c, 'data-cel': k, onMouseDown: function (e) { noMouseDownCelula(e, r, c); }, onMouseEnter: function () { if (arrastando.current) selecionar(r, c, true); }, onDoubleClick: function () { iniciaEdicao(r, c, null, 'cel'); }, style: st };
      if (f) { props.rowSpan = f[2] - f[0] + 1; props.colSpan = f[3] - f[1] + 1; }
      tds.push(tbH('td', props, editando
        ? tbH('input', { ref: inputCel, type: 'text', autoComplete: 'off', spellCheck: false, 'aria-label': 'Editar a célula ' + k, value: ed.txt,
          onChange: function (e) { var v2 = e.target.value; setEd(function (x) { return x ? Object.assign({}, x, { txt: v2 }) : x; }); },
          onKeyDown: function (e) { if (e.key === 'Enter') { e.preventDefault(); confirma(e.shiftKey ? 'nada' : 'baixo'); } else if (e.key === 'Tab') { e.preventDefault(); confirma('direita'); } else if (e.key === 'Escape') { e.preventDefault(); cancela(); } e.stopPropagation(); },
          onBlur: function () { if (edRef.current && edRef.current.desde === 'cel') confirma('nada'); },
          style: { position: 'absolute', inset: 0, width: '100%', height: '100%', boxSizing: 'border-box', border: '2px solid ' + TB_ACENTO, padding: '0 4px', fontSize: 13, background: '#fff', color: '#000', outline: 'none', zIndex: 5 } })
        : tbFmtValor(v, cel && cel.f)));
    })(c);
    linhasTr.push(tbH('tr', { key: r, 'data-r': r }, tds));
  })(r);
  return tbH('div', { ref: raiz, className: 'tb-grelha', tabIndex: 0, onKeyDown: teclas, onCopy: function (e) { copiar(e, false); }, onCut: function (e) { copiar(e, true); }, onPaste: colar, style: { outline: 'none' } },
    barra, barraFormula,
    tbH('div', { style: { overflow: 'auto', maxHeight: '64vh', border: tbBorda(), borderRadius: 8, background: '#fff' } },
      tbH('table', { style: { borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', background: '#fff', width: larguraTabela } },
        tbH('colgroup', null, tbH('col', { style: { width: 40 } }), Array.apply(null, { length: b.nc }).map(function (_, c) { return ocC[c] ? null : tbH('col', { key: c, style: { width: larguraDe(c) } }); })),
        tbH('thead', null, tbH('tr', null, tbH('th', { style: { position: 'sticky', top: 0, left: 0, zIndex: 5, background: '#D1D5DB', border: '1px solid #9CA3AF', height: TH }, onMouseDown: function () { setSel({ r0: 0, c0: 0, r1: b.nl - 1, c1: b.nc - 1, ar: 0, ac: 0 }); focar(); } }), cabCols)),
        tbH('tbody', null, linhasTr))),
    tbH('div', { style: { display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' } },
      tbH(TbGrBtn, { rot: 'Adicionar 10 linhas', onClick: function () { var nb = bRef.current; aplicar(Object.assign({}, nb, { nl: Math.min(TB_GR_MAX_NL, nb.nl + 10) })); } }, '＋ 10 linhas'),
      nEsc ? tbH(TbGrBtn, { rot: mostraTodas ? 'Esconder as desmarcadas' : 'Mostrar todas as colunas (' + nEsc + (nEsc === 1 ? ' escondida)' : ' escondidas)'), onClick: function () { setMostraTodas(!mostraTodas); } }, mostraTodas ? 'Esconder as desmarcadas' : 'Mostrar todas as colunas (' + nEsc + (nEsc === 1 ? ' escondida)' : ' escondidas)')) : null,
      tbH(TbGrBtn, { rot: 'Adicionar 3 colunas', onClick: function () { var nb = bRef.current; aplicar(Object.assign({}, nb, { nc: Math.min(TB_GR_MAX_NC, nb.nc + 3) })); } }, '＋ 3 colunas'),
      tbH('span', { style: { color: T.muted, fontSize: 13, fontWeight: 700, alignSelf: 'center' } }, b.nl + ' linhas × ' + b.nc + ' colunas · F2 edita · Ctrl+Z desfaz · Ctrl+D preenche')));
}

function tbDescarrega(blob, nome) {
  var a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = String(nome).replace(/[\\/:*?"<>|]+/g, '_'); document.body.appendChild(a); a.click();
  setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
}
// Painel de metadados comum aos editores de folha de cálculo e de documento (título/nome, data, etiqueta, orientação).
function TbMeta(p) {
  var d = p.dados, modo = p.modo;
  return tbH('div', { style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 12, marginBottom: 12 } },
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
    tbH(TbRotulo, { texto: 'Orientação da folha' + (p.auto ? (p.autoAtiva ? ' (automática)' : ' (escolhida à mão)') : '') }),
    tbH(TbSeg, { valor: d.orientacao, opcoes: [{ v: 'vertical', rot: 'Vertical' }, { v: 'horizontal', rot: 'Horizontal' }], onMudar: p.onOrientacao }),
    p.extra || null);
}
// Se a pré-visualização rebentar por qualquer razão, mostra uma mensagem visível (e regista o erro) em vez de ficar em branco.
function TbLimite(props) { React.Component.call(this, props); this.state = { erro: null }; }
TbLimite.prototype = Object.create(React.Component.prototype);
TbLimite.prototype.constructor = TbLimite;
TbLimite.getDerivedStateFromError = function (e) { return { erro: e }; };
TbLimite.prototype.componentDidCatch = function (e) { console.error('[tabelas] pré-visualização:', e); };
TbLimite.prototype.render = function () {
  var e = this.state.erro, p = this.props;
  if (!e) return p.children;
  return tbH('div', { role: 'alert', style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1700, background: '#7f1d1d', color: '#fff', padding: 20, overflow: 'auto', font: 'inherit' } },
    tbH('div', { style: { fontSize: 20, fontWeight: 900, marginBottom: 8 } }, 'Não consegui abrir a pré-visualização'),
    tbH('div', { style: { fontWeight: 700, marginBottom: 14 } }, String(e && e.message ? e.message : e)),
    tbH('button', { type: 'button', onClick: p.onFechar, style: { minHeight: 46, padding: '8px 18px', borderRadius: 12, fontWeight: 800, fontSize: 16, border: '2px solid #fff', background: 'transparent', color: '#fff' } }, '✕ Fechar'));
};
// O ecrã grande vai para o <body> (portal): nenhum antepassado com transform/overflow o pode esconder ou cortar.
function TbPortal(p) {
  var alvo = typeof document !== 'undefined' ? document.body : null;
  if (!alvo || !ReactDOM || typeof ReactDOM.createPortal !== 'function') { console.error('[tabelas] sem portal para a pré-visualização'); return p.children; }
  return ReactDOM.createPortal(tbH('div', { className: 'tb-app tb-no-print-wrap' }, tbH(TbLimite, { onFechar: p.onFechar }, p.children)), alvo);
}
// Páginas à escala sem a propriedade CSS "zoom" (que mede mal e se comporta de forma diferente nos browsers móveis):
// transform: scale com a largura e a altura calculadas. largura = largura natural das páginas (px).
function TbEscalado(p) {
  var ref = React.useRef(null), _h = React.useState(0), h = _h[0], setH = _h[1];
  React.useLayoutEffect(function () {
    var el = ref.current; if (!el) return;
    var ler = function () { var x = el.offsetHeight; setH(function (a) { return Math.abs(a - x) > 0.5 ? x : a; }); };
    ler();
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(ler) : null; if (ro) ro.observe(el);
    return function () { if (ro) ro.disconnect(); };
  }, []);
  return tbH('div', Object.assign({ className: 'tb-esc', style: { width: p.largura * p.zoom, height: h * p.zoom, overflow: 'hidden', margin: p.centrar ? '0 auto' : 0 } }, p.attrs || {}),
    tbH('div', { ref: ref, style: { width: p.largura, transform: 'scale(' + p.zoom + ')', transformOrigin: '0 0', display: 'flex', flexDirection: 'column', gap: 14, alignItems: p.centrar ? 'center' : 'flex-start' } }, p.children));
}
// Conta as páginas que realmente estão no ecrã (as mesmas que saem na impressão).
function tbUsaContagemPaginas(raizRef, dep) {
  var _n = React.useState(0), n = _n[0], setN = _n[1];
  React.useEffect(function () {
    var ler = function () { var el = raizRef.current; if (el) { var c = el.querySelectorAll('.tb-pag').length; setN(function (a) { return a === c ? a : c; }); } };
    ler(); var iv = setInterval(ler, 300);
    return function () { clearInterval(iv); };
  }, [dep]);
  return n;
}
function tbRotuloPaginas(n, or) { return n + (n === 1 ? ' página' : ' páginas') + (or ? ' · ' + or : ''); }
// Pré-visualização em ecrã inteiro, com zoom: são as mesmas páginas que saem na impressão.
function TbVerGrande(p) { return tbH(TbPortal, { onFechar: p.onFechar }, tbH(TbVerGrandeInterno, p)); }
function TbVerGrandeInterno(p) {
  var pg = TB_PAGE[p.doc.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], larg = tbUsaLargura();
  var _z = React.useState(0); var z = _z[0], setZ = _z[1];
  var raiz = React.useRef(null), n = tbUsaContagemPaginas(raiz, p.doc);
  var zoom = z || Math.min(1.5, (larg - 16) / pg.w), zRef = React.useRef(zoom); zRef.current = zoom;
  var ajuste = React.useRef(null);
  React.useLayoutEffect(function () {                  // depois de mudar o zoom, mantém o ponto sob os dedos no mesmo sítio
    var a = ajuste.current, el = raiz.current; if (!a || !el) return;
    el.scrollLeft = (a.sl + a.cx) * a.f - a.cx; el.scrollTop = (a.st + a.cy) * a.f - a.cy; ajuste.current = null;
  });
  React.useEffect(function () {                        // pinça com dois dedos (zoom); um dedo desloca (scroll nativo)
    var el = raiz.current; if (!el) return;
    var ini = null, dist = function (t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); };
    var aoInicio = function (e) { if (e.touches.length === 2) ini = { d: dist(e.touches), z: zRef.current }; };
    var aoMover = function (e) {
      if (!ini || e.touches.length !== 2) return;
      e.preventDefault();
      var novo = Math.max(0.2, Math.min(3, ini.z * dist(e.touches) / ini.d)), r = el.getBoundingClientRect();
      ajuste.current = { f: novo / zRef.current, sl: el.scrollLeft, st: el.scrollTop, cx: (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left, cy: (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top };
      setZ(novo);
    };
    var aoFim = function (e) { if (e.touches.length < 2) ini = null; };
    el.addEventListener('touchstart', aoInicio, { passive: true }); el.addEventListener('touchmove', aoMover, { passive: false }); el.addEventListener('touchend', aoFim); el.addEventListener('touchcancel', aoFim);
    return function () { el.removeEventListener('touchstart', aoInicio); el.removeEventListener('touchmove', aoMover); el.removeEventListener('touchend', aoFim); el.removeEventListener('touchcancel', aoFim); };
  }, []);
  var rot = function (t, f, extra) { return tbH(TbBtn, Object.assign({ onClick: f, pequeno: true }, extra || {}), t); };
  return tbH('div', { ref: raiz, className: 'tb-no-print', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pré-visualização grande', style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 1700, background: '#94a3b8', overflow: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', touchAction: 'pan-x pan-y' } },
    tbH('div', { style: { position: 'sticky', top: 0, zIndex: 2, background: '#1e293b', color: '#fff', padding: '8px 10px', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' } },
      rot('✕ Fechar', p.onFechar, { tipo: 'primario' }),
      p.onImprimir ? rot('🖨 Imprimir', p.onImprimir, { tipo: 'primario' }) : null,
      rot('−', function () { setZ(Math.max(0.2, zoom * 0.8)); }, { rot: 'Menos zoom' }),
      tbH('span', { 'data-zoom': '1', style: { fontWeight: 900, minWidth: 44, textAlign: 'center' } }, Math.round(zoom * 100) + '%'),
      rot('+', function () { setZ(Math.min(3, zoom * 1.25)); }, { rot: 'Mais zoom' }),
      rot('↔ Ajustar à largura', function () { setZ(0); }),
      tbH('span', { 'data-paginas': '1', style: { fontWeight: 800, fontSize: 14, flexBasis: '100%' } }, n ? tbRotuloPaginas(n, p.doc.orientacao === 'horizontal' ? 'horizontal' : 'vertical') : 'A preparar…')),
    tbH('div', { style: { padding: 8, width: pg.w * zoom + 16 } }, tbH(TbEscalado, { largura: pg.w, zoom: zoom }, tbH(TbPaginasDoc, { doc: p.doc }))));
}
// Ecrã da folha no telemóvel (<700 px): a pré-visualização é o ecrã; barra fixa Imprimir / Colunas / Editar; «⋯» tem o resto.
// Só leitura: não grava nada por si; as colunas (painel de baixo) alteram os dados como no editor e gravam-se com «Guardar» (ou ao imprimir).
function TbFolhaMovel(p) {
  var d = p.dados, pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'];
  var _m = React.useState(false); var menu = _m[0], setMenu = _m[1];
  var _c = React.useState(false); var colunas = _c[0], setColunas = _c[1];
  var _g = React.useState(false); var grande = _g[0], setGrande = _g[1];
  var dirty = JSON.stringify(d) !== p.orig, zoom = Math.max(0.2, Math.min(1.2, (p.larg - 16) / pg.w));
  var w = tbSemanaIso(d.data_doc);
  var botao = function (rot, f, extra) { return tbH(TbBtn, Object.assign({ onClick: f, style: { flex: 1, minHeight: 52, fontSize: 16, padding: '0 6px' } }, extra || {}), rot); };
  var itens = (p.itens || []).filter(Boolean);
  return tbH('div', { 'data-folha-movel': '1' },
    tbH(TbBarraTopo, { titulo: d.titulo || 'Sem título', onVoltar: p.onVoltar, direita: tbH(TbBtn, { rot: 'Mais opções', 'data-menu-mais': '1', onClick: function () { setMenu(true); }, style: { minWidth: 48, minHeight: 48 } }, '⋯') }),
    tbH('div', { style: { padding: '8px 8px 150px' } },
      tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '0 4px 8px' } },
        tbH(TbTipoChip, { blocos: d.blocos }), p.estadoDoc === 'impresso' ? tbH(TbChip, { fundo: T.green, cor: '#fff' }, '✓ Impresso') : (p.estadoDoc === 'alterada' ? tbH(TbChip, { fundo: T.red, cor: '#fff' }, 'Alterada depois de impressa') : tbH(TbChip, { fundo: T.orange, cor: '#fff' }, 'Por imprimir')),
        tbH(TbChip, null, tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + (w ? ' · KW ' + w.semana : ''))),
      tbH('div', { 'data-previa-movel': '1', onClick: function () { setGrande(true); } },
        tbH(TbLimite, { onFechar: p.onVoltar }, tbH(TbEscalado, { largura: pg.w, zoom: zoom, centrar: true }, tbH(TbPaginasDoc, { doc: d }))))),
    tbH('div', { 'data-barra-movel': '1', className: 'tb-no-print', style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, background: T.bg, borderTop: tbBorda(), padding: '8px 8px 10px' } },
      dirty ? tbH('div', { style: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 } },
        tbH('div', { style: { flex: 1, fontSize: 14, fontWeight: 800, color: T.orange } }, 'Alterações por guardar'),
        tbH(TbBtn, { pequeno: true, tipo: 'primario', disabled: !!p.ocupado, onClick: p.onGuardar }, p.ocupado ? 'A guardar…' : '💾 Guardar')) : null,
      tbH('div', { style: { display: 'flex', gap: 8 } },
        botao('🖨 Imprimir', p.onImprimir, { tipo: 'primario' }),
        p.colunas ? botao('▦ Colunas', function () { setColunas(true); }) : null,
        botao('✏️ Editar', p.onEditar))),
    colunas && p.colunas ? tbH('div', { 'data-colunas-folha': '1', role: 'dialog', 'aria-label': 'Colunas', style: { position: 'fixed', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1600 } },
      tbH('div', { onClick: function () { setColunas(false); }, style: { position: 'absolute', inset: 0, background: 'rgba(0,0,0,.45)' } }),
      tbH('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '62vh', overflow: 'auto', background: T.surface, borderTop: '3px solid ' + TB_ACENTO, borderRadius: '16px 16px 0 0', padding: 12 } },
        tbH('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 } },
          tbH('div', { style: { flex: 1, fontSize: 18, fontWeight: 900 } }, 'Colunas a imprimir'),
          tbH(TbBtn, { tipo: 'primario', onClick: function () { setColunas(false); } }, 'Feito')),
        p.colunas)) : null,
    menu ? tbH('div', { 'data-menu-movel': '1', role: 'dialog', 'aria-label': 'Mais opções', style: { position: 'fixed', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1600 } },
      tbH('div', { onClick: function () { setMenu(false); }, style: { position: 'absolute', inset: 0, background: 'rgba(0,0,0,.45)' } }),
      tbH('div', { style: { position: 'absolute', right: 8, top: 8, left: 8, background: T.surface, border: tbBorda(), borderRadius: 14, padding: 8, display: 'flex', flexDirection: 'column', gap: 6 } },
        itens.map(function (it) { return tbH(TbBtn, { key: it.rot, tipo: it.tipo, onClick: function () { setMenu(false); it.fn(); }, style: { minHeight: 50, justifyContent: 'flex-start', textAlign: 'left' } }, it.rot); }),
        tbH(TbBtn, { tipo: 'fantasma', onClick: function () { setMenu(false); } }, 'Fechar'))) : null,
    grande ? tbH(TbVerGrande, { doc: d, onFechar: function () { setGrande(false); } }) : null);
}
function TbBarraGuardar(p) {
  var dirty = JSON.stringify(p.dados) !== p.orig;
  return tbH('div', { className: 'tb-no-print', style: { position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, background: T.bg, borderTop: tbBorda(), padding: '10px 12px', display: 'flex', gap: 10, alignItems: 'center' } },
    tbH('div', { style: { flex: 1, fontSize: 14, fontWeight: 800, color: dirty || p.nova ? T.orange : T.green } },
      p.nova ? 'Ainda não guardada' : dirty ? 'Alterações por guardar' : (p.guardadoEm ? 'Guardado às ' + tbPad(p.guardadoEm.getHours()) + ':' + tbPad(p.guardadoEm.getMinutes()) : 'Sem alterações')),
    tbH(TbBtn, { tipo: 'primario', disabled: !(dirty || p.nova) || !!p.ocupado, onClick: p.onGuardar, style: { minWidth: 140 } }, p.ocupado ? 'A guardar…' : '💾 Guardar'));
}
function TbEditorCalculo(p) {
  var d = p.dados, modo = p.modo, estreito = p.larg < 1000;
  var b = null; d.blocos.forEach(function (x) { if (!b && x.tipo === 'grelha') b = x; });
  var _v = React.useState(false); var previa = _v[0], setPrevia = _v[1];
  var _gc = React.useState(false); var grandeC = _gc[0], setGrandeC = _gc[1];
  var fich = React.useRef(null), hist = React.useRef({ passado: [], futuro: [] });       // histórico partilhado com a grelha (a importação também se desfaz)
  if (!b) return tbH('div', { style: { padding: 20 } }, 'Esta folha não tem grelha.');
  var mudaGrelha = function (nb) {
    var patch = { blocos: d.blocos.map(function (x) { return x.id === b.id ? nb : x; }) };
    if (!nb.orMan) { var o = tbOrientacaoCalc(nb); if (o !== d.orientacao) patch.orientacao = o; }       // muitas colunas → horizontal sozinho
    p.onDados(patch);
  };
  var importar = function (f) {
    var tipo = tbTipoFicheiro(f);
    if (tipo !== 'excel' && tipo !== 'csv') { p.onAviso('Escolhe um ficheiro .xlsx, .xls ou .csv para importar.'); return; }
    tbLerBuffer(f).then(function (buf) {
      if (tipo === 'csv') return [{ nome: 'CSV', fazer: function () { return tbGrDeMatriz(tbLerCsv(buf)[0].matriz); } }];
      return tbCarregarLib('xlsx').then(function (X) {
        var wb = tbProtegeProto(function () { return X.read(buf, { type: 'array', cellFormula: true, cellNF: true, cellStyles: true }); });      // cellStyles: sem isto o SheetJS não devolve larguras nem alturas
        return wb.SheetNames.map(function (n) { return { nome: n, fazer: function () { return tbGrDeFolhaXlsx(X, wb.Sheets[n]); } }; });
      });
    }).then(function (folhas) {
      var tem = tbGrUsado(b).r >= 0;
      var aplicaFolha = function (fo) { p.onModal(null); var nb; try { nb = fo.fazer(); } catch (e) { tbLog('importar a folha', e); p.onAviso('Não consegui importar «' + fo.nome + '»: ' + tbMsgErro(e)); return; } hist.current.passado.push(b); hist.current.futuro = []; mudaGrelha(Object.assign({}, nb, { id: b.id, cong: b.cong })); p.onAviso('Importado «' + f.name + '»' + (folhas.length > 1 ? ' (folha ' + fo.nome + ')' : '') + '.', 'ok'); };
      if (folhas.length === 1 && !tem) { aplicaFolha(folhas[0]); return; }
      p.onModal({ titulo: folhas.length > 1 ? 'Escolher a folha a importar' : 'Substituir o conteúdo?', texto: (tem ? 'O conteúdo atual desta folha de cálculo vai ser substituído (podes desfazer com Ctrl+Z). ' : '') + (folhas.length > 1 ? '«' + f.name + '» tem ' + folhas.length + ' folhas.' : ''),
        botoes: folhas.map(function (fo) { return { rot: folhas.length > 1 ? fo.nome : 'Importar «' + f.name + '»', tipo: 'primario', fn: function () { aplicaFolha(fo); } }; }).concat([{ rot: 'Cancelar', tipo: 'fantasma', fn: function () { p.onModal(null); } }]) });
    }).then(null, function (e) { tbLog('importar', e); p.onAviso('Não consegui importar «' + f.name + '»: ' + tbMsgErro(e)); });
  };
  var exportar = function () {
    tbCarregarLib('xlsx').then(function (X) {
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, tbGrParaXlsx(X, b), 'Folha1');
      var arr = X.write(wb, { bookType: 'xlsx', type: 'array' });
      tbDescarrega(new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), (d.titulo || 'folha-de-calculo') + '.xlsx');
      p.onAviso('Exportado para .xlsx (valores, fórmulas, formatos de número, larguras e uniões; as cores e o negrito não vão no .xlsx).', 'ok');
    }).then(null, function (e) { tbLog('exportar', e); p.onAviso('Não consegui exportar: ' + tbMsgErro(e)); });
  };
  var pg = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], larguraPrev = Math.min(estreito ? p.larg - 32 : 760, 900);
  var colsUsadas = []; for (var cu = 0; cu <= Math.max(0, tbGrUsado(b).c); cu++) colsUsadas.push(cu);
  var calcCols = React.useMemo(function () { return tbCalcular(b.cells); }, [b.cells]);
  var cabCol = function (c) { var cel = b.cells[tbCelKey(0, c)], t = cel ? String(tbFmtValor(calcCols(0, c), cel.f) || '') : ''; return tbColLetra(c) + (t ? ' · ' + t.slice(0, 22) : ''); };
  var poeNao = function (nao) { mudaGrelha(Object.assign({}, b, { nao: nao })); };
  var larguraAuto = function () {      // largura de cada coluna pelo conteúdo (para a impressão aproveitar a folha)
    hist.current.passado.push(b); hist.current.futuro = [];
    var cw = Object.assign({}, b.cw), u = tbGrUsado(b);
    colsUsadas.forEach(function (c) {
      var m = 0; for (var r = 0; r <= u.r; r++) { var cel = b.cells[tbCelKey(r, c)]; if (!cel) continue; var t = String(tbFmtValor(calcCols(r, c), cel.f) || ''); t.split(/\r?\n/).forEach(function (l) { m = Math.max(m, l.length); }); }
      cw[c] = Math.max(48, Math.min(240, Math.round(m * 6.6 + 16)));
    });
    mudaGrelha(Object.assign({}, b, { cw: cw }));
  };
  var vzG = tbGrVazias(b), visCols = tbGrColsMostradas(b), autoVazG = colsUsadas.filter(function (c) { return vzG[c] && (b.nao || {})[c] == null; });
  var totalVis = 0; visCols.forEach(function (c) { totalVis += tbGrLarg(b, c); });
  var pgC = TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'], escC = tbEscalaCalc(b, pgC.w, totalVis), ptC = tbPt(12 * escC);
  var ajustarA4 = function () { hist.current.passado.push(b); hist.current.futuro = []; var cw = Object.assign({}, b.cw), u = tbGrUsado(b); colsUsadas.forEach(function (c) { var m = 0; for (var r = 0; r <= u.r; r++) { var cel = b.cells[tbCelKey(r, c)]; if (!cel) continue; String(tbFmtValor(calcCols(r, c), cel.f) || '').split(/\r?\n/).forEach(function (l) { m = Math.max(m, l.length); }); } cw[c] = Math.max(48, Math.min(240, Math.round(m * 6.6 + 16))); }); mudaGrelha(Object.assign({}, b, { cw: cw, aj1: true, escMan: 0 })); };
  var mudaEsc = function (f) { mudaGrelha(Object.assign({}, b, { escMan: Math.max(0.3, Math.min(2.5, escC * f)) })); };
  var horizSug = d.orientacao !== 'horizontal' && (visCols.length >= TB_COLUNAS_HORIZONTAL || ptC < 8);
  var painelCols = tbH('details', { 'data-colunas': '1', open: colsUsadas.length >= TB_COLUNAS_HORIZONTAL, style: { flexBasis: '100%', background: T.surface2, borderRadius: 10, padding: '8px 10px' } },
    tbH('summary', { style: { fontWeight: 900, cursor: 'pointer' } }, '🖨 Colunas a imprimir (' + visCols.length + ' de ' + colsUsadas.length + ')'),
    tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' } },
      tbH(TbBtn, { pequeno: true, onClick: function () { var n = {}; colsUsadas.forEach(function (c) { n[c] = false; }); poeNao(n); } }, 'Todas'),
      tbH(TbBtn, { pequeno: true, onClick: function () { var n = {}; colsUsadas.forEach(function (c) { n[c] = true; }); poeNao(n); } }, 'Nenhuma'),
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: ajustarA4, title: 'Largura pelo conteúdo, folha toda e a maior letra que cabe' }, '↔ Ajustar à A4'),
      tbH(TbBtn, { pequeno: true, onClick: larguraAuto, title: 'Ajusta a largura de cada coluna ao que lá está' }, 'Largura pelo conteúdo')),
    tbH('div', { style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
      tbH('span', { style: { fontWeight: 800 } }, 'Letra impressa ≈ ' + ptC + ' pt' + (b.escMan > 0 ? '' : ' (auto)')),
      tbH(TbBtn, { pequeno: true, rot: 'Letra mais pequena', onClick: function () { mudaEsc(0.9); } }, 'A−'), tbH(TbBtn, { pequeno: true, rot: 'Letra maior', onClick: function () { mudaEsc(1.1); } }, 'A+'),
      b.escMan > 0 ? tbH(TbBtn, { pequeno: true, onClick: function () { mudaGrelha(Object.assign({}, b, { escMan: 0 })); } }, 'Automática') : null),
    autoVazG.length ? tbH('div', { 'data-colunas-vazias': '1', role: 'status', style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 10, padding: '6px 10px', marginBottom: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('span', { style: { fontWeight: 800, flex: 1, minWidth: 180 } }, autoVazG.length + (autoVazG.length === 1 ? ' coluna vazia não se imprime' : ' colunas vazias não se imprimem') + ' (' + autoVazG.map(function (c) { return tbColLetra(c); }).join(', ') + ').'),
      tbH(TbBtn, { pequeno: true, onClick: function () { var n = Object.assign({}, b.nao || {}); autoVazG.forEach(function (c) { n[c] = false; }); poeNao(n); } }, 'Imprimir também')) : null,
    ptC < 8 ? tbH('div', { role: 'status', style: { background: '#FDE047', color: '#1a1a1a', border: '2px solid #CA8A04', borderRadius: 10, padding: '6px 10px', fontWeight: 800, marginBottom: 6 } }, 'Letra pequena (' + ptC + ' pt, o mínimo é 8): custa a ler. Oculta colunas' + (d.orientacao !== 'horizontal' ? ' ou muda para horizontal.' : '.')) : null,
    horizSug ? tbH('div', { 'data-sugestao-horizontal': '1', style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 10, padding: '6px 10px', marginBottom: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('span', { style: { fontWeight: 800, flex: 1, minWidth: 180 } }, 'Esta folha fica melhor em horizontal. Mudar?'),
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.onDados({ orientacao: 'horizontal', blocos: d.blocos.map(function (x) { return x.id === b.id ? Object.assign({}, x, { orMan: true }) : x; }) }); } }, 'Mudar para horizontal')) : null,
    tbH('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 6 } }, colsUsadas.map(function (c) {
      return tbH('label', { key: c, style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, fontSize: 14 } },
        tbH('input', { type: 'checkbox', checked: !tbGrColOculta(b, c, vzG), style: { width: 20, height: 20 }, 'aria-label': 'Imprimir a coluna ' + cabCol(c),
          onChange: function (e) { var n = Object.assign({}, b.nao || {}); n[c] = !e.target.checked; poeNao(n); } }), cabCol(c) + (vzG[c] && (b.nao || {})[c] == null ? ' (vazia)' : ''));
    })));
  var opcoes = tbH('div', { style: { display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10 } }, painelCols,
    tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800 } }, tbH('input', { type: 'checkbox', checked: b.aj1, onChange: function (e) { mudaGrelha(Object.assign({}, b, { aj1: e.target.checked })); }, style: { width: 22, height: 22 }, 'aria-label': 'Ajustar a 1 página de largura' }), 'Ajustar a 1 página de largura'),
    tbH('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontWeight: 800 } }, tbH('input', { type: 'checkbox', checked: b.repCab, onChange: function (e) { mudaGrelha(Object.assign({}, b, { repCab: e.target.checked })); }, style: { width: 22, height: 22 }, 'aria-label': 'Repetir a linha de cabeçalho em cada página' }), 'Repetir a linha de cabeçalho em cada página'),
    b.orMan ? tbH(TbBtn, { pequeno: true, onClick: function () { mudaGrelha(Object.assign({}, b, { orMan: false })); } }, 'Orientação automática') : null);
  var acoes = tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 } },
    modo === 'd' ? tbH(TbBtn, { onClick: p.onImprimir }, '🖨 Imprimir') : null,
    modo === 'd' ? tbH(TbBtn, { onClick: p.onModelo }, '📑 Guardar como modelo') : null,
    tbH(TbBtn, { onClick: function () { fich.current.click(); } }, '📥 Importar .xlsx/.csv'), tbH(TbBtn, { onClick: exportar }, '📤 Exportar .xlsx'),
    tbH(TbBtn, { onClick: function () { setGrandeC(true); }, tipo: 'primario' }, '👁 Pré-visualizar impressão'),
    tbH(TbBtn, { onClick: function () { setGrandeC(true); } }, '⛶ Ver grande'),
    modo === 'd' ? tbH(TbBtn, { onClick: p.onConverter }, '📄 Converter em documento') : null,
    tbH(TbBtn, { disabled: p.nova, onClick: p.onDuplicar, title: p.nova ? 'Guarda primeiro' : '' }, '⧉ Duplicar'),
    tbH(TbBtn, { tipo: 'perigo', onClick: p.onApagar }, p.nova ? '🗑 Descartar' : '🗑 Apagar'),
    tbH('input', { ref: fich, type: 'file', accept: '.xlsx,.xls,.csv', 'aria-label': 'Importar ficheiro para a folha de cálculo', style: { display: 'none' }, onChange: function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) importar(f); } }));
  if (p.movelVer) {
    var painelMovel = tbH('div', { 'data-colunas': '1' },
      tbH('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 10 } }, colsUsadas.map(function (c) {
        return tbH('label', { key: c, style: { display: 'flex', gap: 12, alignItems: 'center', fontWeight: 700, fontSize: 16, minHeight: 44 } },
          tbH('input', { type: 'checkbox', checked: !tbGrColOculta(b, c, vzG), style: { width: 26, height: 26 }, 'aria-label': 'Imprimir a coluna ' + cabCol(c),
            onChange: function (e) { var n = Object.assign({}, b.nao || {}); n[c] = !e.target.checked; poeNao(n); } }), cabCol(c) + (vzG[c] && (b.nao || {})[c] == null ? ' (vazia)' : ''));
      })),
      tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
        tbH(TbBtn, { tipo: 'primario', onClick: ajustarA4 }, '↔ Ajustar à A4'),
        tbH('span', { style: { fontWeight: 800 } }, 'Letra ≈ ' + ptC + ' pt'),
        tbH(TbBtn, { rot: 'Letra mais pequena', onClick: function () { mudaEsc(0.9); } }, 'A−'), tbH(TbBtn, { rot: 'Letra maior', onClick: function () { mudaEsc(1.1); } }, 'A+')),
      ptC < 8 ? tbH('div', { role: 'status', style: { background: '#FDE047', color: '#1a1a1a', border: '2px solid #CA8A04', borderRadius: 10, padding: '6px 10px', fontWeight: 800, marginTop: 8 } }, 'Letra pequena (' + ptC + ' pt, o mínimo é 8): oculta colunas' + (d.orientacao !== 'horizontal' ? ' ou muda para horizontal.' : '.')) : null);
    return tbH(TbFolhaMovel, { dados: d, orig: p.orig, larg: p.larg, estadoDoc: p.estadoDoc, ocupado: p.ocupado, colunas: painelMovel,
      onVoltar: p.onVoltar, onImprimir: p.onImprimir, onEditar: p.onEditarMovel, onGuardar: p.onGuardar,
      itens: [{ rot: '📤 Exportar .xlsx', fn: exportar }, { rot: '📑 Guardar como modelo', fn: p.onModelo }, { rot: '⧉ Duplicar', fn: p.onDuplicar }, { rot: p.nova ? '🗑 Descartar' : '🗑 Apagar', tipo: 'perigo', fn: p.onApagar }] });
  }
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: (modo === 'd' ? (p.nova ? 'Nova folha de cálculo' : 'Editar folha de cálculo') : (p.nova ? 'Novo modelo (cálculo)' : 'Editar modelo (cálculo)')), onVoltar: p.onVoltar, direita: tbH(TbBtn, { pequeno: true, tipo: 'primario', rot: 'Ver como sai impresso', onClick: function () { setGrandeC(true); } }, '👁 Ver como sai impresso') }),
    tbH('div', { style: { padding: 12, paddingBottom: 110, maxWidth: 1400, margin: '0 auto' } },
      modo === 'd' && p.estadoDoc === 'alterada' ? tbH('div', { style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Alterada depois de impressa — volta a contar como por imprimir.') : null,
      p.recuperado ? tbH('div', { style: { background: TB_ACENTO, color: TB_ACENTO_TXT, borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Rascunho recuperado deste aparelho. Ainda não está guardado na base.') : null,
      tbH(TbMeta, { dados: d, modo: modo, etiquetas: p.etiquetas, onDados: p.onDados, auto: true, autoAtiva: !b.orMan, extra: opcoes, onOrientacao: function (v) { p.onDados({ orientacao: v, blocos: d.blocos.map(function (x) { return x.id === b.id ? Object.assign({}, x, { orMan: true }) : x; }) }); } }),
      acoes,
      tbH(TbGrelha, { key: b.id, bloco: b, hist: hist, onChange: mudaGrelha, onAviso: p.onAviso }),
      previa ? tbH('div', { 'data-previa': '1', style: { marginTop: 16 } },
        tbH('div', { style: { fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', marginBottom: 6 } }, 'Pré-visualização de impressão · A4 ' + (d.orientacao === 'horizontal' ? 'horizontal' : 'vertical')),
        tbH(TbEscalado, { largura: pg.w, zoom: Math.min(1, larguraPrev / pg.w) }, tbH(TbPaginasCalculo, { dados: d }))) : null),
    grandeC ? tbH(TbVerGrande, { doc: d, onImprimir: modo === 'd' ? function () { setGrandeC(false); p.onImprimir(); } : null, onFechar: function () { setGrandeC(false); } }) : null,
    tbH(TbBarraGuardar, { dados: d, orig: p.orig, nova: p.nova, guardadoEm: p.guardadoEm, ocupado: p.ocupado, onGuardar: p.onGuardar }));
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
  var _gr = React.useState(false); var grande = _gr[0], setGrande = _gr[1];
  var dirty = JSON.stringify(p.dados) !== p.orig;
  var larguraPrev = estreito ? Math.min(p.larg - 32, 760) : Math.min(560, Math.max(340, p.larg - 640));
  var dadosPrev = modo === 'd' ? d : { titulo: d.nome, data_doc: '', orientacao: d.orientacao, etiqueta: '', blocos: d.blocos };
  var estado = p.estadoDoc;
  var imgLarga = d.orientacao !== 'horizontal' && d.blocos.some(function (b) { return b.tipo === 'imagem' && b.w > b.h * 1.2; });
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
    modo === 'd' ? tbH(TbBtn, { onClick: p.onConverterCalculo }, '📊 Em folha de cálculo') : null,
    modo === 'd' ? tbH(TbBtn, { onClick: p.onConverterWord }, '📝 Para o editor Word') : null,
    tbH(TbBtn, { disabled: p.nova, onClick: p.onDuplicar, title: p.nova ? 'Guarda primeiro' : '' }, '⧉ Duplicar'),
    tbH(TbBtn, { tipo: 'perigo', onClick: p.onApagar }, p.nova ? '🗑 Descartar' : '🗑 Apagar'));
  var zona = modo === 'd' ? tbH(TbZonaEntrada, { compacta: true, onFicheiros: p.onFicheiros }) : null;
  var form = tbH('div', { style: { flex: 1, minWidth: 0, maxWidth: estreito ? 'none' : 680 } },
    modo === 'd' && estado === 'alterada' ? tbH('div', { style: { background: T.red, color: '#fff', borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Alterada depois de impressa — volta a contar como por imprimir.') : null,
    p.recuperado ? tbH('div', { style: { background: TB_ACENTO, color: TB_ACENTO_TXT, borderRadius: 10, padding: '8px 12px', fontWeight: 800, marginBottom: 12 } }, 'Rascunho recuperado deste aparelho. Ainda não está guardado na base.') : null,
    imgLarga ? tbH('div', { 'data-sugestao-horizontal': '1', style: { background: T.surface, border: '2px solid ' + TB_ACENTO, borderRadius: 10, padding: '8px 10px', marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
      tbH('span', { style: { fontWeight: 800, flex: 1, minWidth: 180 } }, 'Esta folha fica melhor em horizontal (a imagem é mais larga que alta). Mudar?'),
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.onDados({ orientacao: 'horizontal' }); } }, 'Mudar para horizontal')) : null,
    meta, acoes, zona,
    tbH(TbEditorBlocos, { blocos: d.blocos, orientacao: d.orientacao, onOrientacao: function (v) { p.onDados({ orientacao: v }); }, onChange: function (b) { p.onDados({ blocos: b }); }, onRemover: p.onRemoverBloco, aoEditarImagem: p.onEditarImagem, aoColarTabela: p.onColarTabela,
      extras: modo === 'd' ? tbH(TbBotoesImagem, { onFicheiros: p.onFicheirosImagem, onColar: p.onColarImagem }) : null }));
  var previa = tbH('div', { style: { flexShrink: 0, width: larguraPrev, position: estreito ? 'static' : 'sticky', top: 70, alignSelf: 'flex-start' } },
    tbH('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' } },
      tbH('div', { style: { fontSize: 13, fontWeight: 800, color: T.muted, textTransform: 'uppercase', flex: 1 } }, 'Pré-visualização A4 ' + (d.orientacao === 'horizontal' ? 'horizontal' : 'vertical')),
      tbH(TbBtn, { pequeno: true, onClick: function () { setGrande(true); } }, '⛶ Ver grande')),
    tbUsaFluxo(dadosPrev.blocos)
      ? tbH(TbEscalado, { attrs: { 'data-previa-fluxo': '1' }, largura: TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'].w, zoom: larguraPrev / TB_PAGE[d.orientacao === 'horizontal' ? 'horizontal' : 'vertical'].w }, tbH(TbPaginasDoc, { doc: dadosPrev }))
      : tbH(TbFolhaMini, { dados: dadosPrev, largura: larguraPrev }));
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: modo === 'd' ? (p.nova ? 'Nova folha' : 'Editar folha') : (p.nova ? 'Novo modelo' : 'Editar modelo'), onVoltar: p.onVoltar, direita: tbH(TbBtn, { pequeno: true, tipo: 'primario', rot: 'Ver como sai impresso', onClick: function () { setGrande(true); } }, '👁 Ver como sai impresso') }),
    estreito ? tbH('div', { className: 'tb-no-print', style: { padding: '10px 12px 0' } }, tbH(TbSeg, { valor: sep, opcoes: [{ v: 'editar', rot: '✏️ Editar' }, { v: 'previa', rot: '👁 Pré-visualizar' }], onMudar: setSep })) : null,
    tbH('div', { style: { display: 'flex', gap: 16, padding: 12, alignItems: 'flex-start', justifyContent: 'center', paddingBottom: 110 } },
      (!estreito || sep === 'editar') ? form : null,
      (!estreito || sep === 'previa') ? previa : null),
    grande ? tbH(TbVerGrande, { doc: dadosPrev, onImprimir: modo === 'd' ? function () { setGrande(false); p.onImprimir(); } : null, onFechar: function () { setGrande(false); } }) : null,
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
function TbTipoChip(p) { return tbH('span', { 'data-tipo-rotulo': tbTipoTres(p.blocos) }, tbH(TbChip, { fundo: T.surface2 }, tbRotuloTipo(p.blocos))); }
function TbCartao(p) {
  var d = p.doc, w = tbSemanaIso(d.data_doc), a = p.acoes;
  var atrasada = d.imprimir_ate && tbPorImprimir(d) && d.imprimir_ate < tbHoje();
  return tbH('div', { 'data-doc': d.id, 'data-tipo': tbTipoFolha(d.blocos), style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 10, marginBottom: 10 } },
    tbH('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 8 } },
      tbH('label', { style: { display: 'flex', alignItems: 'flex-start', paddingTop: 2 }, title: 'Marcar para a fila de impressão' },
        tbH('input', { type: 'checkbox', checked: !!p.marcada, onChange: function (e) { p.onMarcar(d.id, e.target.checked); }, 'aria-label': 'Marcar «' + (d.titulo || 'Sem título') + '» para imprimir', style: { width: 26, height: 26 } })),
      tbH('div', { style: { flex: 1, minWidth: 0 } },
        tbH('div', { onClick: function () { a.abrir(d); }, style: { fontSize: 17, fontWeight: 900, cursor: 'pointer', wordBreak: 'break-word' } }, tbIconeTipo(d.blocos) + ' ' + (d.titulo || 'Sem título')),
        tbH('div', { style: { fontSize: 14, color: T.muted, fontWeight: 700, marginTop: 2 } }, tbDiaSemana(d.data_doc) + ', ' + tbFmt(d.data_doc) + (w ? ' · KW ' + w.semana + '/' + w.ano : '')))),
    tbH(TbMiniatura, { doc: d, titulo: d.titulo, onVer: function () { a.ver(d); } }),
    tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '8px 0' } },
      tbH(TbTipoChip, { blocos: d.blocos }),
      tbH(TbEstadoChip, { doc: d }),
      d.etiqueta ? tbH(TbChip, null, '🏷 ' + d.etiqueta) : null,
      d.imprimir_ate ? tbH(TbChip, atrasada ? { fundo: T.red, cor: '#fff' } : null, (atrasada ? 'Atrasada · ' : '') + 'imprimir até ' + tbFmtCurto(d.imprimir_ate)) : null),
    tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
      tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { a.ver(d); } }, '👁 Ver'),
      tbH(TbBtn, { pequeno: true, onClick: function () { a.abrir(d); } }, '✏️ Editar'),
      tbH(TbBtn, { pequeno: true, onClick: function () { a.imprimir([d.id]); } }, '🖨 Imprimir'),
      tbH(TbBtn, { pequeno: true, onClick: function () { a.duplicar(d); } }, '⧉ Duplicar'),
      tbH(TbBtn, { pequeno: true, onClick: function () { a.data(d); } }, '📅 Data'),
      tbH(TbBtn, { pequeno: true, tipo: 'perigo', onClick: function () { a.apagar(d); } }, '🗑 Apagar')));
}
function TbLista(p) {
  if (!p.docs.length) return tbH('div', { style: { color: T.muted, fontWeight: 700, padding: '10px 2px' } }, p.vazio || 'Nada aqui.');
  return tbH('div', null, p.docs.map(function (d) { return tbH(TbCartao, { key: d.id, doc: d, marcada: !!p.sel[d.id], onMarcar: p.onMarcar, acoes: p.acoes }); }));
}
function TbSecao(p) { return tbH('div', { style: { margin: '18px 0 8px', fontSize: 14, fontWeight: 900, color: T.muted, textTransform: 'uppercase', letterSpacing: '.05em' } }, p.titulo); }

function TbHome(p) {
  var porImprimir = p.docs.filter(tbPorImprimir);
  var pendentes = porImprimir.slice().sort(tbOrdemRecente);          // «Impresso» sai do ecrã principal; «alterada depois de impressa» volta aqui
  var ultimaImpressa = p.docs.filter(function (d) { return d.estado_impressao === 'impresso'; }).sort(function (a, b) { return String(a.impresso_em) < String(b.impresso_em) ? 1 : -1; })[0] || null;
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: '📊 Carvalho Tabelas', onVoltar: p.onSair }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH(TbBtn, { tipo: 'primario', onClick: p.onNova, style: { width: '100%', minHeight: 62, fontSize: 20, marginBottom: 10 } }, '＋ Nova folha em branco'),
      tbH('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 } },
        tbH(TbBtn, { onClick: p.onDeModelo, style: { flex: 1, minWidth: 160 } }, '📑 Novo a partir de modelo'),
        tbH(TbBtn, { onClick: p.onRepetir, style: { flex: 1, minWidth: 160 } }, '↻ Repetir última')),
      tbH('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 } },
        tbH(TbBtn, { onClick: p.onNovoWord, style: { flex: 1, minWidth: 220 } }, '📝 Novo documento (tipo Word)'),
        tbH(TbBtn, { onClick: p.onNovoCalculo, style: { flex: 1, minWidth: 220 } }, '📊 Nova folha de cálculo (tipo Excel)')),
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
      pendentes.length ? tbH('div', null,
        tbH(TbSecao, { titulo: 'Por imprimir (' + pendentes.length + ')' }),
        tbH(TbLista, { docs: pendentes, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes })) : null,
      !pendentes.length ? (p.docs.length   // «Nada por imprimir» só aparece uma vez (na caixa de cima); aqui só a ligação ao Arquivo
        ? tbH('button', { type: 'button', 'data-ir-arquivo': '1', onClick: p.onArquivo, style: { background: 'none', border: 'none', color: TB_ACENTO, fontWeight: 800, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer', padding: '6px 2px', textDecoration: 'underline' } }, 'As folhas impressas estão no Arquivo →')
        : tbH('div', { style: { color: T.muted, fontWeight: 700, padding: '10px 2px' } }, 'Ainda não criaste nenhuma folha.')) : null,
      ultimaImpressa ? tbH('div', { 'data-ultima-impressa': ultimaImpressa.id, style: { background: T.surface, border: tbBorda(), borderRadius: 12, padding: 10, marginTop: 6 } },
        tbH('div', { 'data-ultima-abrir': '1', role: 'button', tabIndex: 0, onClick: function () { p.acoes.ver(ultimaImpressa); }, style: { cursor: 'pointer', fontWeight: 800, wordBreak: 'break-word' } }, 'Última impressa: ' + (ultimaImpressa.titulo || 'Sem título')),
        tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0' } },
          tbH(TbTipoChip, { blocos: ultimaImpressa.blocos }), tbH(TbEstadoChip, { doc: ultimaImpressa }),
          tbH(TbChip, null, tbFmt(ultimaImpressa.data_doc))),
        tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          tbH(TbBtn, { pequeno: true, onClick: function () { p.onRepetirDoc(ultimaImpressa); } }, '↻ Repetir'),
          tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.acoes.ver(ultimaImpressa); } }, '👁 Ver'),
          tbH(TbBtn, { pequeno: true, onClick: function () { p.acoes.abrir(ultimaImpressa); } }, '✏️ Abrir / Editar'))) : null,
      tbH('div', { style: { display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' } },
        tbH(TbBtn, { onClick: p.onArquivo, style: { flex: 1, minWidth: 150 } }, '🗂 Arquivo'),
        tbH(TbBtn, { onClick: p.onModelos, style: { flex: 1, minWidth: 150 } }, '📑 Modelos'),
        p.nLixo > 0 ? tbH(TbBtn, { onClick: p.onLixo, style: { flex: 1, minWidth: 150 } }, '🗑 Lixo (' + p.nLixo + ')') : null)));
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
      !filtrado.length ? tbH('div', { style: { color: T.muted, fontWeight: 700, marginBottom: 8 } }, p.docs.length ? 'Nenhuma folha corresponde ao filtro.' : 'Ainda não há folhas.') : null,
      [{ k: 'doc', rot: '📄 Documentos (tipo Word)', lista: filtrado.filter(function (d) { return tbTipoFolha(d.blocos) !== 'calculo'; }) }, { k: 'calc', rot: '📊 Folhas de cálculo (tipo Excel)', lista: filtrado.filter(function (d) { return tbTipoFolha(d.blocos) === 'calculo'; }) }].map(function (pasta) {
        var kp = 'p' + pasta.k, gr = tbAgrupar(pasta.lista);
        return tbH(TbGrupo, { key: kp, nivel: 0, rotulo: pasta.rot + ' (' + pasta.lista.length + ')', aberto: aberto(kp, true), onAlterna: function () { alterna(kp, true); } },
          !gr.length ? tbH('div', { style: { color: T.muted, fontWeight: 700, padding: '4px 8px' } }, 'Sem folhas.') : null,
          gr.map(function (A, ai) {
            var ka = kp + '-a' + A.ano;
            return tbH(TbGrupo, { key: ka, nivel: 1, rotulo: A.ano, aberto: aberto(ka, ai === 0), onAlterna: function () { alterna(ka, ai === 0); } },
              A.meses.map(function (M, mi) {
                var km = kp + '-m' + A.ano + '-' + M.mes;
                return tbH(TbGrupo, { key: km, nivel: 2, rotulo: TB_MESES[+M.mes - 1], aberto: aberto(km, ai === 0 && mi === 0), onAlterna: function () { alterna(km, ai === 0 && mi === 0); } },
                  M.semanas.map(function (S, si) {
                    var ks = 's' + km + '-' + S.chave, padrao = ai === 0 && mi === 0 && si === 0;
                    return tbH(TbGrupo, { key: ks, nivel: 3, rotulo: tbRotuloSemana(S.info) + ' (' + S.docs.length + ')', aberto: aberto(ks, padrao), onAlterna: function () { alterna(ks, padrao); } },
                      tbH(TbLista, { docs: S.docs, sel: p.sel, onMarcar: p.onMarcar, acoes: p.acoes }));
                  }));
              }));
          }));
      })));
}
// Lixo: folhas e modelos apagados nos últimos 30 dias (SQL 45). Restaurar devolve-os; «Apagar de vez» pede confirmação.
function TbLixo(p) {
  var linha = function (modo, r) {
    var dias = tbDiasNoLixo(r), restam = Math.max(0, TB_LIXO_DIAS - dias), nome = modo === 'd' ? (tbIconeTipo(r.blocos) + ' ' + (r.titulo || 'Sem título')) : ('📑 ' + r.nome);
    return tbH('div', { key: r.id, 'data-lixo': r.id, style: { background: T.surface, border: tbBorda(), borderRadius: 14, padding: 10, marginBottom: 10 } },
      tbH('div', { style: { fontSize: 17, fontWeight: 900, wordBreak: 'break-word' } }, nome),
      tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 } }, tbH(TbTipoChip, { blocos: r.blocos }), modo === 'd' ? tbH(TbEstadoChip, { doc: r }) : null),
      tbH('div', { style: { fontSize: 14, color: T.muted, fontWeight: 700, margin: '2px 0 8px' } }, (modo === 'd' ? tbFmt(r.data_doc) + ' · ' : '') + 'no Lixo há ' + dias + (dias === 1 ? ' dia' : ' dias') + (restam ? ' · ainda ' + restam + ' dias' : ' · já passou o prazo de ' + TB_LIXO_DIAS + ' dias')),
      tbH('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
        tbH(TbBtn, { tipo: 'primario', onClick: function () { p.onRestaurar(modo, r); } }, '↩ Restaurar'),
        tbH(TbBtn, { tipo: 'perigo', onClick: function () { p.onApagarDeVez(modo, r); } }, '🗑 Apagar de vez')));
  };
  var vazio = !p.lixo.docs.length && !p.lixo.modelos.length;
  return tbH('div', null,
    tbH(TbBarraTopo, { titulo: '🗑 Lixo', onVoltar: p.onVoltar }),
    tbH('div', { style: { padding: 12, maxWidth: 760, margin: '0 auto' } },
      tbH('div', { style: { color: T.muted, fontWeight: 700, marginBottom: 12 } }, 'O que apagas fica aqui ' + TB_LIXO_DIAS + ' dias. Nada se apaga de vez sem confirmação.'),
      vazio ? tbH('div', { style: { fontWeight: 800 } }, 'O Lixo está vazio.') : tbH(TbBtn, { tipo: 'perigo', onClick: p.onEsvaziar, style: { marginBottom: 12 } }, '🗑 Esvaziar o Lixo (' + (p.lixo.docs.length + p.lixo.modelos.length) + ')'),
      p.lixo.docs.map(function (r) { return linha('d', r); }),
      p.lixo.modelos.map(function (r) { return linha('m', r); })));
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
            tbH('div', { 'data-modelo-info': m.id, style: { display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0 8px' } },
              tbH(TbTipoChip, { blocos: m.blocos }),
              tbH(TbChip, null, m.orientacao === 'horizontal' ? 'A4 horizontal' : 'A4 vertical'),
              tbNColunas(m.blocos) ? tbH(TbChip, null, tbNColunas(m.blocos) + (tbNColunas(m.blocos) === 1 ? ' coluna' : ' colunas')) : null,
              m.criado ? tbH(TbChip, null, 'criado ' + tbFmtCriado(m.criado)) : null),
            tbH('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
              tbH(TbBtn, { pequeno: true, tipo: 'primario', onClick: function () { p.onUsar(m); } }, 'Usar'),
              tbH(TbBtn, { pequeno: true, onClick: function () { p.onVer(m); } }, '👁 Ver'),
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
  var iniciou = React.useRef(false), raiz = React.useRef(null), _inf = React.useState({}), infos = _inf[0], setInfos = _inf[1];
  var _rd = React.useState(function () { try { return localStorage.getItem('tb_rodar') === '1'; } catch (e) { return false; } }), rodar = _rd[0], setRodar = _rd[1];
  var poeRodar = function (v) { setRodar(v); try { localStorage.setItem('tb_rodar', v ? '1' : '0'); } catch (e) { console.error('[tabelas] guardar a opção de rodar:', e); } };
  var recebeInfo = function (id) { return function (i) { setInfos(function (a) { var o = a[id]; if (o && o.paginas === i.paginas && o.pt === i.pt) return a; var n = Object.assign({}, a); n[id] = i; return n; }); }; };
  var nPag = tbUsaContagemPaginas(raiz, gi);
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
  var temImagens = !!g && g.docs.length > 0;        // espera sempre pelas páginas medidas e pelas imagens
  var _io = React.useState(function () { return !p.docs.some(function (d) { return tbCaminhosImagens(tbNormBlocos(d.blocos)).length > 0 || tbTipoFolha(d.blocos) === 'calculo'; }); }); var imgsOk = _io[0], setImgsOk = _io[1];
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
  var imprimir = function () {
    iniciou.current = true;
    // O @page vai para o <head> só durante a impressão (e sai depois): é o que diz ao navegador/Android a orientação.
    var st = document.createElement('style'); st.setAttribute('data-tb-pagina', '1');
    st.textContent = '@page{size:A4 ' + (g.or === 'horizontal' && !rodar ? 'landscape' : 'portrait') + ';margin:0}';
    document.head.appendChild(st);
    var limpa = function () { window.removeEventListener('afterprint', limpa); if (st.parentNode) st.parentNode.removeChild(st); };
    window.addEventListener('afterprint', limpa); setTimeout(limpa, 120000);
    try { window.print(); } catch (e) { console.error('[tabelas] imprimir:', e); limpa(); }
  };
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
            tbH('div', { style: { marginBottom: 8 } }, x.docs.map(function (d) {
              return tbH('div', { key: d.id, 'data-fila-doc': d.id, style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 } },
                tbH('span', { style: { color: T.muted, fontWeight: 800 } }, d.titulo || 'Sem título'), tbH(TbTipoChip, { blocos: d.blocos }), tbH(TbEstadoChip, { doc: d }));
            })),
            tbH(TbBtn, { tipo: 'primario', onClick: function () { setGi(i); } }, 'Abrir para imprimir'));
        })));
  }
  var todasImpressas = g.docs.every(function (d) { return tbEstado(d) === 'impresso'; });
  return tbH('div', { ref: raiz, className: 'tb-impr' + (rodar && g.or === 'horizontal' ? ' tb-rodar' : ''), style: { background: '#94a3b8', minHeight: '100vh' } },
    tbH('style', null, '@media print{@page{size:A4 ' + (g.or === 'horizontal' && !rodar ? 'landscape' : 'portrait') + ';margin:0}html,body{margin:0 !important;padding:0 !important;background:#fff !important}.tb-no-print{display:none !important}.tb-impr{background:#fff !important;min-height:0 !important}.tb-folhas{padding:0 !important}.tb-esc{width:auto !important;height:auto !important;overflow:visible !important;margin:0 !important}.tb-esc>div{transform:none !important;width:auto !important;gap:0 !important;display:block !important}.tb-pag{margin:0 !important;box-shadow:none !important;page-break-after:always;break-after:page}.tb-pag:last-child{page-break-after:auto;break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'+
      // «Rodar para papel vertical»: para quando o sistema (p. ex. o Android) ignora o @page e imprime sempre em papel vertical: a folha horizontal vai rodada dentro da página, com o mesmo layout da pré-visualização.
      '@media print{.tb-rodar .tb-pag[style*="width: 1122px"]{margin:0 -329px 329px 0 !important;transform-origin:0 0 !important;transform:translate(793px,0) rotate(90deg) !important}}'),
    tbH('div', { className: 'tb-no-print', style: { position: 'sticky', top: 0, zIndex: 50, background: '#1e293b', color: '#fff', padding: '10px 12px', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
      tbH(TbBtn, { rot: 'Voltar', onClick: function () { if (grupos.length > 1) setGi(-1); else p.onFechar(); } }, '←'),
      tbH('div', { 'data-paginas': '1', style: { fontWeight: 900, flex: 1, minWidth: 120 } }, 'Imprimir · ' + (nPag ? tbRotuloPaginas(nPag) : 'a preparar…') + ' · ' + g.or + (function () { var m = 0, t = []; g.docs.forEach(function (d) { var i = infos[d.id]; if (i && i.pt) t.push(i.pt); }); if (t.length) m = Math.min.apply(null, t); return m ? ' · letra ' + m + ' pt' : ''; })()),
      imgsErro ? tbH('span', { role: 'alert', style: { color: '#fecaca', fontWeight: 800 } }, 'Não consegui carregar todas as imagens') : (!imgsOk ? tbH('span', { style: { fontWeight: 800 } }, 'A carregar imagens…') : null),
      g.or === 'horizontal' ? tbH('label', { title: 'Marca se o telemóvel/impressora insiste em papel vertical: a folha horizontal vai rodada dentro da página vertical', style: { display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 14 } }, tbH('input', { type: 'checkbox', checked: rodar, onChange: function (e) { poeRodar(e.target.checked); }, style: { width: 20, height: 20 }, 'aria-label': 'Rodar para papel vertical' }), '↻ Papel vertical') : null,
      tbH(TbBtn, { tipo: 'primario', disabled: !imgsOk, onClick: imprimir }, '🖨 Imprimir'),
      tbH(TbBtn, { disabled: todasImpressas, onClick: function () { setPerg(true); } }, todasImpressas ? '✓ Marcadas' : '✓ Marcar como impresso')),
    tbH('div', { className: 'tb-folhas', style: { padding: 8 } }, tbH(TbEscalado, { largura: pg.w, zoom: zoom, centrar: true }, g.docs.map(function (d) { return tbH(TbPaginasDoc, { key: d.id, doc: d, onInfo: recebeInfo(d.id) }); }))),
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
  var _lx = React.useState({ docs: [], modelos: [] }); var lixo = _lx[0], setLixo = _lx[1];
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
  var gravaModRef = React.useRef(false);
  var _vm = React.useState(''); var verModelo = _vm[0], setVerModelo = _vm[1];
  var uid = (profile && profile.id) || '';
  var _u = React.useState({}); var urlsMap = _u[0], setUrlsMap = _u[1];
  var urlsRef = React.useRef(urlsMap); urlsRef.current = urlsMap;
  var _ie = React.useState(null); var imgEd = _ie[0], setImgEd = _ie[1];
  var ricoApiRef = React.useRef(null), imgsSessaoRef = React.useRef({});
  var _vd = React.useState(''); var verDoc = _vd[0], setVerDoc = _vd[1];
  var _en = React.useState(null); var entrada = _en[0], setEntrada = _en[1];
  var entradaRef = React.useRef(null); entradaRef.current = entrada;

  var mostrar = function (tipo, texto, acao) { setAviso({ tipo: tipo, texto: texto, acao: acao || null }); };

  var falhaCarga = function (t) { if (cargaRef.current !== 'ok') { setCarga('erro'); setErroCarga(t); } else { mostrar('erro', t); } };
  // Lista vazia: confirma que é mesmo vazia. Sem sessão ou com outra conta a base devolve [] SEM erro, e a app dizia "ainda não criaste nenhuma folha".
  var verificaAcesso = function () {
    return db.auth.getSession().then(function (r) {
      var sessao = r && r.data && r.data.session;
      if (!r || r.error || !sessao || !sessao.user) return 'Sem sessão iniciada: não consigo ler as tuas folhas. Isto NÃO quer dizer que foram apagadas. Sai da app e volta a entrar.';
      return tbExec('confirmar a conta', db.from('profiles').select('member_id, is_admin').eq('id', sessao.user.id)).then(function (pr) {
        if (pr.erro) return tbTextoErro('confirmar a conta', pr.erro, false);
        var perfil = (pr.data || [])[0];
        if (!perfil || perfil.is_admin !== true) return 'Esta conta não tem permissão de administrador, por isso a lista aparece vazia. As folhas não foram apagadas. Entra com a conta de administrador.';
        if (perfil.member_id !== owner) return 'Esta conta pertence a «' + perfil.member_id + '», mas a app procura as folhas de «' + owner + '». As folhas não foram apagadas: entra com a conta certa.';
        return '';
      });
    }, function (e) { tbLog('verificar a sessão', e); return 'Não consegui verificar a sessão: ' + tbMsgErro(e); });
  };
  var carregar = function () {
    if (!db) { setCarga('erro'); setErroCarga('Sem ligação à base de dados.'); return; }
    tbCarregar(db, owner).then(function (rs) {
      var a = rs[0], b = rs[1];
      if (a.erro || b.erro) { falhaCarga(tbTextoErro('carregar as folhas', a.erro || b.erro, false)); return; }
      var concluir = function () {
        var ativo = function (r) { return !r.apagado_em; }, noLixo = function (r) { return !!r.apagado_em; };
        setDocs((a.data || []).filter(ativo)); setModelos((b.data || []).filter(ativo)); setLixo({ docs: (a.data || []).filter(noLixo), modelos: (b.data || []).filter(noLixo) });
        setCarga('ok'); setErroCarga('');
        if ((a.data || []).length >= 1000) mostrar('info', 'Só estou a mostrar as 1000 folhas mais recentes.');
      };
      if ((a.data || []).length || (b.data || []).length) { concluir(); return; }
      verificaAcesso().then(function (msg) { if (msg) { console.error('[tabelas] lista vazia por acesso: ' + msg); falhaCarga(msg); } else concluir(); });
    });
  };
  React.useEffect(function () { carregar(); }, []);
  React.useEffect(function () { return window.csAoVoltarRede(function () { carregar(); }); }, []);
  React.useEffect(function () {
    if (!aviso || aviso.tipo === 'erro') return;
    var t = setTimeout(function () { setAviso(null); }, aviso && aviso.acao ? 10000 : 4500);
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
  else if (verDoc) docs.forEach(function (x) { if (x.id === verDoc) caminhosPrecisos = tbCaminhosImagens(tbNormBlocos(x.blocos)); });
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
    return { modo: modo, id: id, nova: nova, base: base, dados: dadosAtuais, orig: JSON.stringify(dadosServidor), guardadoEm: null, origem: origem || 'home', recuperado: !!recuperado, editarMovel: !!nova || !!recuperado };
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
  var registaImgSessao = function (id, caminho) { var l = imgsSessaoRef.current[id] || (imgsSessaoRef.current[id] = []); if (l.indexOf(caminho) === -1) l.push(caminho); };
  var imgsSessao = function (id) { return imgsSessaoRef.current[id] || []; };
  var imgsDescartar = function (ed) { var em = tbCaminhosImagens(ed.dados.blocos); return em.concat(tbDiff(imgsSessao(ed.id), em)); };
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
    if (ed && ed.modo === 'd' && patch.blocos && !tbTemRico(ed.dados.blocos) && !tbTemRico(patch.blocos)) {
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
        { rot: 'Descartar o que tenho aqui', tipo: 'perigo', fn: function () { setModal(null); tbRascApagar(chaveRasc(ed.modo, ed.id)); if (ed.modo === 'd') limparImagens(imgsDescartar(ed)); tiraDaLista(ed.modo === 'd' ? setDocs : setModelos, ed.id); fecharEditor(); } },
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
        limparImagens(tbDiff(antes.concat(opcoes.caminhosAntigos || []).concat(imgsSessao(ed.id)), tbCaminhosImagens(dadosGuardados.blocos)));
        imgsSessaoRef.current[ed.id] = [];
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
    var tabela = modo === 'd' ? TB_DOCS : TB_MODS, comLixo = tbTemLixo(row);
    setModal({ titulo: modo === 'd' ? 'Apagar folha?' : 'Apagar modelo?', texto: '«' + nome + '»' + (modo === 'd' ? ' de ' + tbFmt(row.data_doc) : '') + (comLixo ? ' vai para o Lixo e fica lá ' + TB_LIXO_DIAS + ' dias; podes restaurá-' + (modo === 'd' ? 'a' : 'o') + '.' : ' vai ser apagado. Não dá para desfazer.'), botoes: [
      { rot: comLixo ? 'Mover para o Lixo' : 'Apagar', tipo: 'perigo', fn: function () {
        setModal(null); setOcupado('A apagar…');
        (comLixo ? tbMoverParaLixo(db, tabela, row.id) : apagarComImagens(modo, tabela, row)).then(function (r) {
          setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('apagar', r.erro, true)); carregar(); return; }
          tiraDaLista(modo === 'd' ? setDocs : setModelos, row.id);
          if (comLixo) setLixo(function (l) { var n = { docs: l.docs.slice(), modelos: l.modelos.slice() }, nr = Object.assign({}, row, { apagado_em: new Date().toISOString() }); (modo === 'd' ? n.docs : n.modelos).unshift(nr); return n; });
          tbRascApagar(chaveRasc(modo, row.id));
          setSel(function (s) { var n = Object.assign({}, s); delete n[row.id]; return n; });
          mostrar('ok', comLixo ? 'Movida para o Lixo · ' + TB_LIXO_DIAS + ' dias' : 'Apagado.', comLixo ? { rot: 'Desfazer', fn: function () { restaurarDoLixo(modo, row); } } : null);
          if (depois) depois();
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var restaurarDoLixo = function (modo, row) {
    setOcupado('A restaurar…');
    tbRestaurar(db, modo === 'd' ? TB_DOCS : TB_MODS, row.id).then(function (r) {
      setOcupado('');
      if (r.erro) { mostrar('erro', tbTextoErro('restaurar', r.erro, true)); return; }
      mostrar('ok', 'Restaurada.'); carregar();
    });
  };
  var apagarDeVez = function (modo, row) {
    var nome = modo === 'd' ? (row.titulo || 'Sem título') : row.nome, tabela = modo === 'd' ? TB_DOCS : TB_MODS;
    setModal({ titulo: 'Apagar de vez?', texto: '«' + nome + '» e as suas imagens vão ser apagadas definitivamente. Não dá para desfazer.', botoes: [
      { rot: 'Apagar de vez', tipo: 'perigo', fn: function () {
        setModal(null); setOcupado('A apagar…');
        apagarComImagens(modo, tabela, row).then(function (r) {
          setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('apagar de vez', r.erro, true)); carregar(); return; }
          setLixo(function (l) { return { docs: l.docs.filter(function (x) { return x.id !== row.id; }), modelos: l.modelos.filter(function (x) { return x.id !== row.id; }) }; });
          tbRascApagar(chaveRasc(modo, row.id)); mostrar('ok', 'Apagado de vez.');
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var esvaziarLixo = function () {
    var todos = lixo.docs.map(function (r) { return { modo: 'd', row: r }; }).concat(lixo.modelos.map(function (r) { return { modo: 'm', row: r }; }));
    if (!todos.length) return;
    setModal({ titulo: 'Esvaziar o Lixo?', texto: todos.length + (todos.length === 1 ? ' item vai' : ' itens vão') + ' ser apagados de vez, com as imagens. Não dá para desfazer.', botoes: [
      { rot: 'Esvaziar o Lixo', tipo: 'perigo', fn: function () {
        setModal(null); setOcupado('A esvaziar o Lixo…');
        var seq = Promise.resolve({ feitos: 0, erro: null });
        todos.forEach(function (x) {
          seq = seq.then(function (acc) {
            if (acc.erro) return acc;
            return apagarComImagens(x.modo, x.modo === 'd' ? TB_DOCS : TB_MODS, x.row).then(function (r) { return r.erro ? { feitos: acc.feitos, erro: r.erro } : { feitos: acc.feitos + 1, erro: null }; });
          });
        });
        seq.then(function (acc) {
          setOcupado('');
          if (acc.erro) mostrar('erro', tbTextoErro('esvaziar o Lixo', acc.erro, true) + (acc.feitos ? ' (apagados ' + acc.feitos + ' antes do erro)' : ''));
          else mostrar('ok', 'Lixo esvaziado.');
          carregar();
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var apagarEditor = function () {
    var ed = editorRef.current; if (!ed) return;
    if (ed.nova) {
      setModal({ titulo: 'Descartar?', texto: 'Esta ' + (ed.modo === 'd' ? 'folha' : 'modelo') + ' ainda não foi guardada. O rascunho deste aparelho vai ser apagado.', botoes: [
        { rot: 'Descartar', tipo: 'perigo', fn: function () { setModal(null); tbRascApagar(chaveRasc(ed.modo, ed.id)); if (ed.modo === 'd') limparImagens(imgsDescartar(ed)); setEditor(function (e) { return e ? Object.assign({}, e, { orig: JSON.stringify(e.dados) }) : e; }); fecharEditor(); } },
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
    if (ocupadoRef.current || gravaModRef.current) return;     // duplo toque: não cria dois modelos
    gravaModRef.current = true; setOcupado('A duplicar…');
    tbInserir(db, TB_MODS, { member_id: owner, nome: (m.nome + ' (cópia)').slice(0, 200), orientacao: m.orientacao, blocos: tbClonaBlocos(m.blocos, false) }).then(function (r) {
      gravaModRef.current = false; setOcupado('');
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
        if (ocupadoRef.current || gravaModRef.current) return;   // duplo toque em «Guardar modelo»: só grava uma vez
        gravaModRef.current = true; setModal(null); setOcupado('A guardar o modelo…');
        tbInserir(db, TB_MODS, { member_id: owner, nome: String(v.nome).trim().slice(0, 200), orientacao: ed.dados.orientacao, blocos: tbClonaBlocos(tbSemImagens(ed.dados.blocos), !v.manter) }).then(function (r) {
          gravaModRef.current = false; setOcupado('');
          if (r.erro) { mostrar('erro', tbTextoErro('guardar o modelo', r.erro, true)); return; }
          trocaNaLista(setModelos, r.row); mostrar('ok', 'Modelo «' + r.row.nome + '» guardado.' + (tbCaminhosImagens(ed.dados.blocos).length ? ' (As imagens não entram nos modelos.)' : ''));
        });
      } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var converterParaCalculo = function () {
    var ed = editorRef.current; if (!ed) return;
    var tabs = ed.dados.blocos.filter(function (b) { return b.tipo === 'tabela'; });
    if (!tabs.length) { mostrar('info', 'Esta folha não tem tabelas para converter.'); return; }
    setModal({ titulo: 'Converter em folha de cálculo?', texto: 'As tabelas passam para uma só grelha, com fórmulas e formatos. O texto e as imagens desta folha deixam de ficar nela. Podes sair sem guardar para desfazer.', botoes: [
      { rot: 'Converter', tipo: 'primario', fn: function () { setModal(null); var g = tbGrDeTabelas(tabs); mudarDados({ blocos: [g], orientacao: tbOrientacaoCalc(g) }); } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var converterParaDocumento = function () {
    var ed = editorRef.current; if (!ed) return;
    var g = null; ed.dados.blocos.forEach(function (b) { if (!g && b.tipo === 'grelha') g = b; });
    if (!g) return;
    setModal({ titulo: 'Converter em documento?', texto: 'A grelha passa a uma tabela de documento (valores como se veem; as fórmulas e os formatos de célula perdem-se). Podes sair sem guardar para desfazer.', botoes: [
      { rot: 'Converter', tipo: 'primario', fn: function () { setModal(null); mudarDados({ blocos: [tbGrParaTabela(g)] }); } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var usarModelo = function (m) {
    abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: m.orientacao, etiqueta: '', imprimir_ate: '', blocos: tbClonaBlocos(m.blocos, false) }, 'modelos');
  };
  var repetirUltima = function (docEscolhido) {
    var ultima = docEscolhido && docEscolhido.blocos ? docEscolhido : docsRef.current.slice().sort(tbOrdemRecente)[0];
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
            var atual = editorRef.current;
            if (atual && atual.id === ed.id && tbTemRico(atual.dados.blocos)) {
              registaImgSessao(ed.id, caminho);
              if (ricoApiRef.current) ricoApiRef.current.inserirImg(caminho, r.w, r.h);
              else { var rb0 = tbBlocoRico(atual.dados.blocos); mudarDados({ blocos: atual.dados.blocos.map(function (x) { return x.id === rb0.id ? Object.assign({}, x, { html: x.html + '<p><img data-path="' + tbEsc(caminho) + '" data-w="' + r.w + '" data-h="' + r.h + '" style="width:100%"></p>' }) : x; }) }); }
              return true;
            }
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
      setImgEd({ blocoId: b.id, blob: r.data, rico: !!b.rico, path: b.path });
    });
  };
  var guardarImagemEditada = function (blob, w, h) {
    var ed = editorRef.current, alvo = imgEd;
    if (!ed || !alvo) return Promise.resolve(false);
    var caminho = tbCaminhoImg(uid, ed.id);
    return tbEnviarImg(db, caminho, blob).then(function (u) {
      if (u.erro) { mostrar('erro', tbTextoErro('enviar a imagem tratada', u.erro, true)); return false; }
      if (alvo.rico) {
        registaImgSessao(ed.id, caminho);
        if (!ricoApiRef.current || !ricoApiRef.current.trocaImg(alvo.path, caminho, w, h)) { limparImagens([caminho]); mostrar('erro', 'A imagem já não está no documento.'); setImgEd(null); return false; }
        setImgEd(null); return true;
      }
      mudarDados({ blocos: ed.dados.blocos.map(function (b) { return b.id === alvo.blocoId ? Object.assign({}, b, { path: caminho, w: w, h: h }) : b; }) });
      setImgEd(null);
      return true;
    });
  };

  // ── Fase 2: entrada de ficheiros ──
  var atualizaEn = function (fn) { setEntrada(function (prev) { return prev ? fn(prev) : prev; }); };
  var mudaTabelas = function (fn) { atualizaEn(function (p) { return Object.assign({}, p, { leit: Object.assign({}, p.leit, { tabelas: fn(p.leit.tabelas) }) }); }); };
  var opcoesIniciais = function (L) { return { tipo: 'documento', titulo: L.titulo || '', orientacao: null, modeloId: '', guardarModelo: false, nomeModelo: L.titulo || '' }; };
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
      if (r.leitura.soTexto) {         // .docx sem tabelas: abre-se como documento Word
        var edT = editorRef.current;
        if (atual.destino === 'aberta' && !(edT && tbTemRico(edT.dados.blocos))) { tbRevogaLeitura(r.leitura); mostrar('erro', '«' + f.name + '» não tem tabelas. Arrasta-o para o ecrã inicial para o abrir como documento Word.'); avancar(); return; }
        atualizaEn(function (p) { return Object.assign({}, p, { leit: r.leitura, opcoes: opcoesIniciais(r.leitura) }); });
        criarPalavra(Object.assign({}, atual, { leit: r.leitura, opcoes: opcoesIniciais(r.leitura) }), r.leitura); return;
      }
      if (window.innerWidth < 700 && atual.destino === 'novas' && (r.leitura.tipo === 'excel' || r.leitura.tipo === 'csv') && r.leitura.fase === 'revisao' && r.leitura.tabelas.length) {
        // telemóvel: Excel/CSV vai direto para uma folha de cálculo nova (sem ecrã de revisão); abre na pré-visualização
        var en2 = Object.assign({}, atual, { leit: r.leitura, fase: 'revisao', opcoes: Object.assign(opcoesIniciais(r.leitura), { tipo: 'calculo' }) });
        entradaRef.current = en2; setEntrada(en2); executarCriar(false); return;
      }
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
    if (contexto === 'editor' && ed && ed.modo === 'd' && tbTemRico(ed.dados.blocos)) {
      if (bons.length === 1 && tbTipoFicheiro(bons[0]) === 'docx') { importarDocx(bons[0]); return; }
      if (bons.every(function (f) { return tbTipoFicheiro(f) === 'imagem'; })) { adicionarImagens(bons); return; }
    }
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
        if (tbTipoFolha(ed.dados.blocos) === 'calculo') {       // numa folha de cálculo as tabelas entram na grelha, por baixo do que lá está
          var grelhaA = null; ed.dados.blocos.forEach(function (x) { if (!grelhaA && x.tipo === 'grelha') grelhaA = x; });
          var nova = tbGrAcrescentaTabelas(grelhaA, spec.tabelas || []);
          if (!nova) { limparImagens(a.caminhos); mostrar('erro', 'Não cabe na folha de cálculo (máximo ' + TB_GR_MAX_NL + ' linhas).'); return; }
          mudarDados({ blocos: ed.dados.blocos.map(function (x) { return x === grelhaA ? nova : x; }) });
        } else if (tbTemRico(ed.dados.blocos)) {
          (a.caminhos || []).forEach(function (c) { registaImgSessao(ed.id, c); });
          var rbA = tbBlocoRico(ed.dados.blocos), extra = tbBlocosParaRicoHtml(spec.blocos.concat(a.blocos));
          mudarDados({ blocos: ed.dados.blocos.map(function (x) { return x.id === rbA.id ? Object.assign({}, x, { html: x.html + extra }) : x; }) });
        } else mudarDados({ blocos: ed.dados.blocos.concat(spec.blocos, a.blocos) });
        mostrar('ok', 'Acrescentado à folha aberta.'); avancar();
      });
      return;
    }
    var docId = tbNovoId();
    setOcupado('A criar a folha…');
    tbEnviarAnexos(db, uid, docId, spec.anexos).then(function (a) {
      if (a.erro) { setOcupado(''); mostrar('erro', tbTextoErro('anexar o print', a.erro, true)); return; }
      var campos = { id: docId, member_id: owner, titulo: String(spec.titulo || '').trim().slice(0, 200), data_doc: tbHoje(), orientacao: spec.orientacao, etiqueta: '', imprimir_ate: null, blocos: spec.palavra ? [tbNovoBlocoRico(tbBlocosParaRicoHtml(spec.blocos.concat(a.blocos)))] : spec.blocos.concat(a.blocos) };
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
    if (op.tipo === 'palavra' && en.destino === 'novas' && L.docxBuf) { criarPalavra(en, L); return; }
    if (op.tipo === 'calculo' && en.destino === 'novas') {
      var g = tbGrDeTabelas(tabs);
      criarFolha(en, { titulo: op.titulo || L.titulo, blocos: [g], anexos: [], modelo: null, tabelas: tabs, orientacao: op.orientacao || tbOrientacaoCalc(g) });
      return;
    }
    criarFolha(en, { titulo: op.titulo || L.titulo, blocos: tbMontaBlocosFinais(tabs, modelo), anexos: anexar ? L.jpegs : [], modelo: modelo, tabelas: tabs, palavra: op.tipo === 'palavra' && en.destino === 'novas',
      orientacao: op.orientacao || (modelo ? modelo.orientacao : tbOrientacaoAuto(tabs)) });
  };
  var confirmarCriar = function () {
    var en = entradaRef.current; if (!en || !en.leit) return;
    var L = en.leit;
    var edA = editorRef.current, calcAberta = en.destino === 'aberta' && edA && tbTipoFolha(edA.dados.blocos) === 'calculo';
    if (L.origem === 'visao' && L.jpegs.length && !calcAberta && !(en.opcoes.tipo === 'calculo' && en.destino === 'novas')) {      // um print: deixa escolher entre manter anexado como referência ou removê-lo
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

  // ── Fase 4: documento tipo Word ──
  var avisoImgs = function (n) { return n ? ' ' + n + (n === 1 ? ' imagem não foi importada.' : ' imagens não foram importadas (o armazenamento de imagens está pronto?).') : ''; };
  var converterParaWord = function () {
    var ed = editorRef.current; if (!ed) return;
    setModal({ titulo: 'Converter para o editor Word?', texto: 'As tabelas, o texto e as imagens passam para um documento onde podes formatar o texto à vontade (tamanhos, cores, listas, páginas). Podes sair sem guardar para desfazer.', botoes: [
      { rot: 'Converter', tipo: 'primario', fn: function () { setModal(null); mudarDados({ blocos: [tbNovoBlocoRico(tbBlocosParaRicoHtml(ed.dados.blocos))] }); } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var converterWordParaCalculo = function () {
    var ed = editorRef.current; if (!ed) return;
    var rb = tbBlocoRico(ed.dados.blocos), tabs = rb ? tbRicoParaTabelas(ricoApiRef.current ? ricoApiRef.current.html() : rb.html) : [];
    if (!tabs.length) { mostrar('info', 'Este documento não tem tabelas para passar a folha de cálculo.'); return; }
    setModal({ titulo: 'Passar as tabelas a folha de cálculo?', texto: 'As ' + tabs.length + (tabs.length === 1 ? ' tabela passa' : ' tabelas passam') + ' para uma só grelha, com fórmulas e formatos. O texto e as imagens do documento deixam de ficar nela. Podes sair sem guardar para desfazer.', botoes: [
      { rot: 'Converter', tipo: 'primario', fn: function () { setModal(null); var g = tbGrDeTabelas(tabs); mudarDados({ blocos: [g], orientacao: tbOrientacaoCalc(g) }); } },
      { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); } }] });
  };
  var importarDocx = function (f) {
    var ed = editorRef.current; if (!ed || !tbTemRico(ed.dados.blocos)) return;
    if (tbExtensao(f.name) !== 'docx') { mostrar('erro', 'Escolhe um ficheiro .docx.'); return; }
    if (f.size > TB_FICHEIRO_MAX) { mostrar('erro', '«' + f.name + '» é demasiado grande (máximo 25 MB).'); return; }
    setOcupado('A ler «' + f.name + '»…');
    tbLerBuffer(f).then(tbDocxParaHtml).then(function (r) { return tbImagensDeHtml(db, uid, ed.id, r.html, function (t) { setOcupado(t); }); }).then(function (res) {
      setOcupado(''); res.caminhos.forEach(function (c) { registaImgSessao(ed.id, c); });
      var api = ricoApiRef.current, atual = editorRef.current, rb = atual ? tbBlocoRico(atual.dados.blocos) : null;
      if (!api || !rb) { limparImagens(res.caminhos); return; }
      var aplica = function (acrescentar) { setModal(null); api.substituir(res.html, acrescentar); mostrar('ok', 'Importado «' + f.name + '».' + avisoImgs(res.falhas)); };
      var htmlAtual = api.html(), vazio = tbRicoTexto(htmlAtual) === '' && !/<(img|table)/.test(htmlAtual);
      if (vazio) { aplica(false); return; }
      setModal({ titulo: 'Importar «' + f.name + '»', texto: 'O documento já tem conteúdo. Podes acrescentar o importado ao fim ou substituir tudo (podes anular com Ctrl+Z).', botoes: [
        { rot: 'Acrescentar ao fim', tipo: 'primario', fn: function () { aplica(true); } },
        { rot: 'Substituir tudo', tipo: 'perigo', fn: function () { aplica(false); } },
        { rot: 'Cancelar', tipo: 'fantasma', fn: function () { setModal(null); limparImagens(res.caminhos); } }] });
    }).then(null, function (e) { setOcupado(''); tbLog('importar docx', e); mostrar('erro', 'Não consegui importar «' + f.name + '»: ' + tbMsgErro(e)); });
  };
  var exportarDocx = function () {
    var ed = editorRef.current; if (!ed) return;
    var rb = tbBlocoRico(ed.dados.blocos); if (!rb) return;
    var html = ricoApiRef.current ? ricoApiRef.current.html() : rb.html;
    setOcupado('A preparar o .docx…');
    Promise.all([tbCarregarLib('docx'), tbImagensParaDocx(db, html)]).then(function (x) {
      return tbRicoParaDocx(x[0], html, { orientacao: ed.dados.orientacao, cab: rb.cab, rod: rb.rod, num: rb.num, titulo: ed.dados.titulo, imagens: x[1] });
    }).then(function (blob) {
      setOcupado(''); tbDescarrega(blob, (ed.dados.titulo || 'documento') + '.docx'); mostrar('ok', 'Exportado para .docx (texto, formatação, listas, tabelas, imagens, cabeçalho e rodapé).');
    }).then(null, function (e) { setOcupado(''); tbLog('exportar docx', e); mostrar('erro', 'Não consegui exportar: ' + tbMsgErro(e)); });
  };
  // Um .docx lido (da zona de entrada) vira documento Word com todo o texto, imagens e tabelas; ou acrescenta-se ao Word aberto.
  var criarPalavra = function (en, L) {
    var op = en.opcoes || opcoesIniciais(L), ed = editorRef.current;
    var falha = function (e) { setOcupado(''); tbLog('abrir como Word', e); mostrar('erro', 'Não consegui abrir «' + L.nome + '» como documento: ' + tbMsgErro(e)); avancar(); };
    setOcupado('A ler «' + L.nome + '»…');
    if (en.destino === 'aberta') {
      if (!ed || !tbTemRico(ed.dados.blocos)) { setOcupado(''); mostrar('erro', 'Abre ou cria primeiro um documento Word.'); avancar(); return; }
      tbDocxParaHtml(L.docxBuf).then(function (r) { return tbImagensDeHtml(db, uid, ed.id, r.html, function (t) { setOcupado(t); }); }).then(function (res) {
        setOcupado(''); res.caminhos.forEach(function (c) { registaImgSessao(ed.id, c); });
        var cur = editorRef.current, rb = cur ? tbBlocoRico(cur.dados.blocos) : null;
        if (!rb) { limparImagens(res.caminhos); avancar(); return; }
        mudarDados({ blocos: cur.dados.blocos.map(function (x) { return x.id === rb.id ? Object.assign({}, x, { html: x.html + res.html }) : x; }) });
        mostrar('ok', 'Acrescentado ao documento aberto.' + avisoImgs(res.falhas)); avancar();
      }).then(null, falha);
      return;
    }
    var docId = tbNovoId();
    tbDocxParaHtml(L.docxBuf).then(function (r) { return tbImagensDeHtml(db, uid, docId, r.html, function (t) { setOcupado(t); }); }).then(function (res) {
      var bl = Object.assign(tbNovoBlocoRico(res.html), { origem: 'docx' });
      var campos = { id: docId, member_id: owner, titulo: String(op.titulo || L.titulo || '').trim().slice(0, 200), data_doc: tbHoje(), orientacao: op.orientacao || 'vertical', etiqueta: '', imprimir_ate: null, blocos: [bl] };
      var erroV = tbValidaDoc(campos);
      if (erroV) { limparImagens(res.caminhos); setOcupado(''); mostrar('erro', erroV); avancar(); return; }
      return tbInserir(db, TB_DOCS, campos).then(function (r2) {
        if (r2.erro) { limparImagens(res.caminhos); setOcupado(''); mostrar('erro', tbTextoErro('criar o documento', r2.erro, true)); avancar(); return; }
        setOcupado(''); trocaNaLista(setDocs, r2.row);
        var atual = entradaRef.current; if (!atual) return;
        var novo = Object.assign({}, atual, { criadas: atual.criadas.concat([r2.row]) }); entradaRef.current = novo; setEntrada(novo);
        mostrar('ok', 'Documento «' + (r2.row.titulo || 'Sem título') + '» criado (por imprimir).' + avisoImgs(res.falhas)); avancar();
      });
    }).then(null, falha);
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
  var desmarcarImpresso = function (ids) {
    setOcupado('A desfazer…');
    tbDesmarcarImpresso(db, ids).then(function (r) {
      setOcupado('');
      if (r.erro) { mostrar('erro', tbTextoErro('desfazer', r.erro, true)); return; }
      var mapa = {}; (r.data || []).forEach(function (x) { mapa[x.id] = x; });
      setDocs(function (prev) { return prev.map(function (x) { return mapa[x.id] || x; }); });
      mostrar('ok', 'Voltou a «Por imprimir».');
    });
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
      var w0 = rows.length === 1 ? tbSemanaIso(rows[0].data_doc) : null;
      mostrar('ok', rows.length === 1 ? 'Marcada como impressa. Arquivada em ' + tbRotuloPasta(rows[0].blocos) + (w0 ? ' · KW ' + w0.semana + '/' + w0.ano : '') : rows.length + ' folhas marcadas como impressas e arquivadas.', { rot: 'Desfazer', fn: function () { desmarcarImpresso(ids); } });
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

  var acoes = { ver: function (d) { setVerDoc(d.id); }, abrir: function (d) { abrirDoc(d, ecra); }, imprimir: function (ids) { abrirImpressao(ids, ecra); }, duplicar: duplicarDoc, data: mudarData, apagar: function (d) { apagarItem('d', d, null); } };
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
    var movelVer = larg < 700 && editor.modo === 'd' && !editor.editarMovel;       // telemóvel: pré-visualização primeiro (o PC não muda)
    var propsEditor = { movelVer: movelVer, onEditarMovel: function () { setEditor(function (prev) { return prev ? Object.assign({}, prev, { editarMovel: true }) : prev; }); }, modo: editor.modo, dados: editor.dados, orig: editor.orig, nova: editor.nova, guardadoEm: editor.guardadoEm, recuperado: editor.recuperado, larg: larg, ocupado: !!ocupado,
      etiquetas: tbEtiquetas(docs), estadoDoc: rowAtual ? tbEstado(rowAtual) : 'por_imprimir',
      onDados: mudarDados, onRemoverBloco: function (i) { mudarDados({ blocos: tbRemover(editor.dados.blocos, i) }); },
      onFicheirosImagem: adicionarImagens, onColarImagem: colarImagem, onEditarImagem: editarImagem, onColarTabela: colarTabela, onFicheiros: function (fs) { tratarFicheiros(fs, 'editor'); },
      onAviso: function (t, tipo) { mostrar(tipo || 'erro', t); }, onModal: function (m) { setModal(m); }, onConverter: converterParaDocumento, onConverterCalculo: tbTemRico(editor.dados.blocos) ? converterWordParaCalculo : converterParaCalculo, onConverterWord: converterParaWord,
      ricoApi: ricoApiRef, onImportarDocx: importarDocx, onExportarDocx: exportarDocx, onEditarImagemRico: function (path) { editarImagem({ id: null, path: path, rico: true }); },
      onGuardar: function () { guardar(); }, onVoltar: voltarEditor, onImprimir: imprimirEditor, onModelo: guardarComoModelo, onDuplicar: duplicarEditor, onApagar: apagarEditor };
    if (movelVer && tbTipoFolha(editor.dados.blocos) !== 'calculo') {
      conteudo = tbH(TbFolhaMovel, { dados: editor.dados, orig: editor.orig, larg: larg, estadoDoc: propsEditor.estadoDoc, ocupado: propsEditor.ocupado, colunas: null,
        onVoltar: voltarEditor, onImprimir: imprimirEditor, onEditar: propsEditor.onEditarMovel, onGuardar: function () { guardar(); },
        itens: [tbTemRico(editor.dados.blocos) ? { rot: '📤 Exportar .docx', fn: exportarDocx } : null, { rot: '📑 Guardar como modelo', fn: guardarComoModelo }, { rot: '⧉ Duplicar', fn: duplicarEditor }, { rot: '🗑 Apagar', tipo: 'perigo', fn: apagarEditor }] });
    } else conteudo = tbH(tbTemRico(editor.dados.blocos) ? TbEditorWord : (tbTipoFolha(editor.dados.blocos) === 'calculo' ? TbEditorCalculo : TbEditor), propsEditor);
  } else if (ecra === 'impressao') {
    var docsImpr = imprIds.map(function (id) { var r = null; docs.forEach(function (x) { if (x.id === id) r = x; }); return r; }).filter(Boolean).sort(function (a, b) { return a.data_doc < b.data_doc ? -1 : 1; });
    conteudo = tbH(TbImpressao, { docs: docsImpr, onFechar: function () { setEcra(imprVolta === 'impressao' ? 'home' : imprVolta); }, onMarcar: marcarImpresso });
  } else if (ecra === 'arquivo') {
    conteudo = tbH(TbArquivo, { docs: docs, sel: sel, onMarcar: marcar, acoes: acoes, onVoltar: function () { setEcra('home'); } });
  } else if (ecra === 'porimprimir') {
    conteudo = tbH(TbPorImprimir, { docs: docs, sel: sel, onMarcar: marcar, onMarcarTodas: marcarTodas, acoes: acoes, onImprimir: function (ids) { abrirImpressao(ids, 'porimprimir'); }, onVoltar: function () { setEcra('home'); } });
  } else if (ecra === 'lixo') {
    conteudo = tbH(TbLixo, { lixo: lixo, onEsvaziar: esvaziarLixo, onRestaurar: restaurarDoLixo, onApagarDeVez: apagarDeVez, onVoltar: function () { setEcra('home'); } });
  } else if (ecra === 'modelos') {
    conteudo = tbH(TbModelos, { modelos: modelos, onVoltar: function () { setEcra('home'); }, onNovo: function () { abrirNovoModelo({ nome: '', orientacao: 'vertical', blocos: [tbNovoBlocoTabela()] }, 'modelos'); },
      onUsar: usarModelo, onVer: function (m) { setVerModelo(m.id); }, onEditar: function (m) { abrirExistente('m', m, 'modelos'); }, onDuplicar: duplicarModelo, onApagar: function (m) { apagarItem('m', m, null); } });
  } else {
    var rascunhos = tbRascListar().sort(function (a, b) { return a.obj.quando < b.obj.quando ? 1 : -1; });
    conteudo = tbH(TbHome, { docs: docs, sel: sel, onMarcar: marcar, acoes: acoes, rascunhos: rascunhos, onAbrirRascunho: abrirRascunho, onDescartarRascunho: descartarRascunho,
      onNovoWord: function () { abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: 'vertical', etiqueta: '', imprimir_ate: '', blocos: [tbNovoBlocoRico()] }, 'home'); },
      onNovoCalculo: function () { abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: 'vertical', etiqueta: '', imprimir_ate: '', blocos: [tbGrNovo()] }, 'home'); },
      onNova: function () { abrirNovaFolha({ titulo: '', data_doc: tbHoje(), orientacao: 'vertical', etiqueta: '', imprimir_ate: '', blocos: [tbNovoBlocoTabela()] }, 'home'); },
      onFicheiros: function (fs) { tratarFicheiros(fs, 'home'); }, onDeModelo: function () { setEcra('modelos'); }, onRepetir: function () { repetirUltima(); }, onRepetirDoc: repetirUltima, onPorImprimir: function () { setEcra('porimprimir'); },
      onArquivo: function () { setEcra('arquivo'); }, onModelos: function () { setEcra('modelos'); }, nLixo: lixo.docs.length + lixo.modelos.length, onLixo: function () { setEcra('lixo'); }, onSair: sairApp });
  }
  var mostraBarraSel = nSel > 0 && (ecra === 'home' || ecra === 'arquivo' || ecra === 'porimprimir') && carga === 'ok';

  return tbH(TbUrlsCtx.Provider, { value: ctxUrls }, tbH('div', { className: 'tb-app', style: Object.assign({}, wrap, { paddingBottom: mostraBarraSel ? 90 : 0 }) },
    tbH(TbEstilos, null),
    tbH(TbAviso, { aviso: aviso, onFechar: function () { setAviso(null); } }),
    ocupado ? tbH('div', { className: 'tb-no-print', style: { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1900, background: TB_ACENTO, color: TB_ACENTO_TXT, textAlign: 'center', fontWeight: 900, padding: 6 } }, ocupado) : null,
    conteudo,
    mostraBarraSel ? tbH(TbBarraSel, { n: selDocs.length, onImprimir: function () { abrirImpressao(selDocs, ecra); }, onLimpar: function () { setSel({}); } }) : null,
    modal ? tbH(TbDialogo, { key: modal.titulo + (modal.texto || ''), titulo: modal.titulo, texto: modal.texto, campos: modal.campos, botoes: modal.botoes }) : null,
    verModelo ? (function () { var mv = null; modelos.forEach(function (x) { if (x.id === verModelo) mv = x; }); return mv ? tbH(TbVerGrande, { doc: { titulo: mv.nome, data_doc: '', orientacao: mv.orientacao, etiqueta: '', blocos: tbNormBlocos(mv.blocos) }, onFechar: function () { setVerModelo(''); } }) : null; })() : null,
    verDoc ? (function () { var rowV = null; docs.forEach(function (x) { if (x.id === verDoc) rowV = x; }); return rowV ? tbH(TbVerGrande, { doc: tbDadosFolha(rowV), onImprimir: function () { var id = verDoc; setVerDoc(''); abrirImpressao([id], ecra); }, onFechar: function () { setVerDoc(''); } }) : null; })() : null,
    imgEd ? tbH(TbEditorImagemModal, { blob: imgEd.blob, onCancelar: function () { setImgEd(null); }, onGuardar: guardarImagemEditada }) : null));
}

// Cartão no menu (só admin): acrescenta-se aqui para não mexer no src/02-theme.js. O render fica em src/10-shell.js.
(function () {
  if (typeof APPS_DATA !== 'undefined' && Array.isArray(APPS_DATA) && !APPS_DATA.some(function (a) { return a.id === 'tabelas'; })) {
    APPS_DATA.push({ id: 'tabelas', emoji: '📊', name: 'Carvalho Tabelas', desc: 'Folhas A4 de tabelas para imprimir', badge: null, color: TB_ACENTO, adminOnly: true });
  }
})();
