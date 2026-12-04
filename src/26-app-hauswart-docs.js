// ── HAUSWART · DOCUMENTOS ────────────────────────────────────────────
// Pasta de documentos do Hauswart (só admin): Modelos | Arquivo | Ficheiros. Abre-se a partir do botão
// «📁 Documentos» do ecrã Início da Hauswart (src/13-app-hauswart.js só tem o estado, o botão e o render de HwdApp).
// Totalmente separada do resto: NÃO toca em faturas, preços, trabalhos, materiais, arquivo de faturas, nem escreve em hauswart_data.
// Tabelas hwd_modelos, hwd_arquivo e hwd_ficheiros + bucket privado hauswart-docs (sql/46_hauswart_docs.sql).
//   Modelos  — textos de avisos (Ferien, etc.) com a linha de datas «{VON}» / «{BIS}»; usar = escolher as datas e imprimir uma folha A4.
//   Arquivo  — cópia EXATA de cada aviso impresso (texto final + datas). Não se edita; reimprime-se sempre a cópia guardada.
//   Ficheiros — PDF, Word (.doc/.docx) e fotos (galeria ou câmara) no bucket privado; só o caminho fica na tabela (até 10 MB).
// Regras: nunca .catch() direto numa query do Supabase (hwdExec usa .then(a, b) sobre o builder); toda a escrita verifica o resultado,
// faz console.error('[hwdocs] …') e mostra o erro no ecrã; o que se imprime é gravado no Arquivo ANTES de chamar window.print();
// nada de base64 nem de dados pessoais no código; autoComplete="off" em todos os campos.
// Única exportação: window.HwdApp. Tudo o resto fica dentro desta IIFE.
// ─────────────────────────────────────────────────────────────────────
(function () {
  try {

    var h = React.createElement;

    // ── Cores FIXAS (preto/cinzento; cor só para estados) ──
    var HD = {
      bg: '#000000', surface: '#141414', surface2: '#1f1f1f', field: '#0a0a0a',
      border: '#404040', borderStrong: '#737373',
      text: '#ffffff', muted: '#a3a3a3',
      ok: '#22c55e', okBg: '#052e16', okText: '#86efac',
      warn: '#f59e0b', warnBg: '#2b1a02', warnText: '#fcd34d',
      bad: '#ef4444', badBg: '#2a0a0a', badText: '#fecaca'
    };

    // <HWD-PURE> — lógica pura (testada em node; não usa React, DOM nem Supabase)
    var HWD_TIPOS = [
      { v: 'aviso', l: 'Aviso' },
      { v: 'ferien', l: 'Ferien' },
      { v: 'contrato', l: 'Contrato' },
      { v: 'outro', l: 'Outro' }
    ];
    var HWD_MAX = { titulo: 200, cabecalho: 500, texto_antes: 3000, linha_datas: 500, texto_depois: 3000 };
    var HWD_FOLHA = { w: 793, h: 1120, padX: 64, padY: 70 };    // A4 a 96 dpi (793,7 × 1122,5): um pouco menos, senão sai uma 2.ª página em branco
    var HWD_PH_DATA = 'TT.MM.JJJJ';

    function hwdTipoRotulo(v) {
      for (var i = 0; i < HWD_TIPOS.length; i++) if (HWD_TIPOS[i].v === v) return HWD_TIPOS[i].l;
      return 'Outro';
    }
    function hwdTipoValido(v) {
      for (var i = 0; i < HWD_TIPOS.length; i++) if (HWD_TIPOS[i].v === v) return true;
      return false;
    }
    function hwdPad(n) { return (n < 10 ? '0' : '') + n; }
    // AAAA-MM-DD estrito e existente (tudo em UTC: sem problemas de fuso nem de hora de verão)
    function hwdDataValida(s) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s == null ? '' : s));
      if (!m) return false;
      var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
    }
    function hwdFmtData(s) {
      if (!hwdDataValida(s)) return '';
      var p = String(s).split('-');
      return p[2] + '.' + p[1] + '.' + p[0];
    }
    // timestamp com fuso (impresso_em) → dd.mm.aaaa na hora local
    function hwdFmtTs(ts) {
      var d = new Date(ts);
      if (isNaN(d.getTime())) return '';
      return hwdPad(d.getDate()) + '.' + hwdPad(d.getMonth() + 1) + '.' + d.getFullYear();
    }
    // Troca os marcadores {VON} e {BIS} (todas as ocorrências) pelas datas já formatadas.
    function hwdTrocaDatas(linha, vonTxt, bisTxt) {
      return String(linha == null ? '' : linha).split('{VON}').join(vonTxt).split('{BIS}').join(bisTxt);
    }
    // As datas Von/Bis nunca têm valor por omissão: ambas obrigatórias, válidas, e Bis >= Von.
    function hwdValidaDatas(von, bis) {
      if (!von) return { ok: false, erro: 'Preenche a data Von (início).' };
      if (!bis) return { ok: false, erro: 'Preenche a data Bis (fim).' };
      if (!hwdDataValida(von)) return { ok: false, erro: 'A data Von não é válida.' };
      if (!hwdDataValida(bis)) return { ok: false, erro: 'A data Bis não é válida.' };
      if (bis < von) return { ok: false, erro: 'A data Bis tem de ser igual ou depois da data Von.' };
      return { ok: true, erro: '' };
    }
    function hwdNormModelo(m) {
      m = m || {};
      function t(v) { return String(v == null ? '' : v).replace(/\r\n?/g, '\n'); }
      return {
        titulo: t(m.titulo).trim(), tipo: hwdTipoValido(m.tipo) ? m.tipo : 'outro',
        cabecalho: t(m.cabecalho).trim(), texto_antes: t(m.texto_antes).trim(),
        linha_datas: t(m.linha_datas).trim(), texto_depois: t(m.texto_depois).trim()
      };
    }
    // { ok, erro, avisos[] } — avisos não impedem gravar
    function hwdValidaModelo(m) {
      var n = hwdNormModelo(m), avisos = [];
      if (!n.titulo) return { ok: false, erro: 'Escreve um título para o modelo.', avisos: avisos };
      var campos = [['titulo', 'O título'], ['cabecalho', 'O cabeçalho'], ['texto_antes', 'O texto antes'], ['linha_datas', 'A linha de datas'], ['texto_depois', 'O texto depois']];
      for (var i = 0; i < campos.length; i++) {
        if (n[campos[i][0]].length > HWD_MAX[campos[i][0]]) return { ok: false, erro: campos[i][1] + ' é demasiado comprido (máx. ' + HWD_MAX[campos[i][0]] + ' caracteres).', avisos: avisos };
      }
      if (!n.cabecalho && !n.texto_antes && !n.linha_datas && !n.texto_depois) return { ok: false, erro: 'O modelo está vazio: escreve pelo menos um texto.', avisos: avisos };
      if (n.linha_datas && n.linha_datas.indexOf('{VON}') < 0 && n.linha_datas.indexOf('{BIS}') < 0) avisos.push('A linha de datas não tem {VON} nem {BIS}: as datas escolhidas não vão aparecer na folha.');
      else if (n.linha_datas && (n.linha_datas.indexOf('{VON}') < 0 || n.linha_datas.indexOf('{BIS}') < 0)) avisos.push('A linha de datas só tem ' + (n.linha_datas.indexOf('{VON}') < 0 ? '{BIS}' : '{VON}') + '.');
      return { ok: true, erro: '', avisos: avisos };
    }
    function hwdSemAcentos(s) {
      var t = String(s == null ? '' : s).toLowerCase();
      return t.normalize ? t.normalize('NFD').replace(/[̀-ͯ]/g, '') : t;
    }
    // pesquisa por título/texto + filtro por tipo ('todos' = sem filtro). `campos` = nomes das propriedades a pesquisar.
    function hwdFiltra(lista, texto, tipo, campos) {
      var q = hwdSemAcentos(String(texto || '').trim());
      return (lista || []).filter(function (r) {
        if (tipo && tipo !== 'todos' && r.tipo !== tipo) return false;
        if (!q) return true;
        for (var i = 0; i < campos.length; i++) if (hwdSemAcentos(r[campos[i]]).indexOf(q) >= 0) return true;
        return false;
      });
    }
    // O que fica gravado e impresso: texto final, já com as datas (nunca se recalcula depois).
    function hwdConteudoFolha(modelo, von, bis) {
      var n = hwdNormModelo(modelo);
      return {
        titulo: n.titulo, tipo: n.tipo, cabecalho: n.cabecalho, texto_antes: n.texto_antes,
        linha: hwdTrocaDatas(n.linha_datas, hwdFmtData(von), hwdFmtData(bis)), texto_depois: n.texto_depois
      };
    }
    // Linha do hwd_arquivo a inserir (impresso_em vem do servidor). { erro } se as datas não servem.
    function hwdCopiaArquivo(modelo, von, bis) {
      var v = hwdValidaDatas(von, bis);
      if (!v.ok) return { erro: v.erro };
      var c = hwdConteudoFolha(modelo, von, bis);
      if (!c.titulo) return { erro: 'O modelo não tem título.' };
      return { row: { modelo_id: (modelo && modelo.id) || null, titulo: c.titulo, tipo: c.tipo, conteudo: c, data_de: von, data_ate: bis } };
    }
    function hwdLinhaArquivo(row) {
      var de = hwdFmtData(row && row.data_de), ate = hwdFmtData(row && row.data_ate), imp = hwdFmtTs(row && row.impresso_em);
      return (de && ate ? de + ' a ' + ate : 'sem datas') + (imp ? ' · impresso a ' + imp : '');
    }
    function hwdExemploFerien() {
      return { titulo: 'Ferien', tipo: 'ferien', cabecalho: 'FERIEN', texto_antes: 'Der Hauswart ist abwesend', linha_datas: 'vom {VON} bis {BIS}', texto_depois: 'Dringende Fälle:\n' };
    }
    // Tamanhos de letra da folha A4: letras grandes; encolhe (até 50 %) se o texto não couber.
    function hwdPickFs(txt, escalas, minimo) {
      var n = String(txt || '').length;
      for (var i = 0; i < escalas.length; i++) if (n <= escalas[i][0]) return escalas[i][1];
      return minimo;
    }
    function hwdLinhasTexto(txt, fs, larg) {
      if (!txt) return 0;
      var cpl = Math.max(4, Math.floor((HWD_FOLHA.w - 2 * HWD_FOLHA.padX) / (fs * larg)));
      var n = 0;
      String(txt).split('\n').forEach(function (l) { n += Math.max(1, Math.ceil(l.length / cpl)); });
      return n;
    }
    function hwdLayoutFolha(c) {
      c = c || {};
      var blocos = [
        { k: 'cab', txt: c.cabecalho, larg: 0.7, base: hwdPickFs(c.cabecalho, [[8, 150], [14, 100], [24, 70]], 52) },
        { k: 'antes', txt: c.texto_antes, larg: 0.56, base: hwdPickFs(c.texto_antes, [[40, 56], [100, 44]], 34) },
        { k: 'linha', txt: c.linha, larg: 0.62, base: hwdPickFs(c.linha, [[40, 64], [90, 48]], 38) },
        { k: 'depois', txt: c.texto_depois, larg: 0.56, base: hwdPickFs(c.texto_depois, [[60, 46], [200, 36]], 28) }
      ].filter(function (b) { return String(b.txt || '').trim(); });
      var gap = 40, disp = HWD_FOLHA.h - 2 * HWD_FOLHA.padY, fs = {}, cabe = false, f;
      for (f = 1; f >= 0.499; f -= 0.05) {
        var tot = gap * Math.max(0, blocos.length - 1);
        blocos.forEach(function (b) { var s = Math.round(b.base * f); tot += hwdLinhasTexto(b.txt, s, b.larg) * s * 1.25; });
        if (tot <= disp) { cabe = true; break; }
      }
      if (!cabe) f = 0.5;
      blocos.forEach(function (b) { fs[b.k] = Math.round(b.base * f); });
      return { fs: fs, cabe: cabe, gap: gap };
    }

    // ── Ficheiros (fase 2) ──
    var HWD_FICH_MAX = 10485760;                                  // 10 MB (igual ao limite do bucket)
    var HWD_FICH_MIMES = {
      pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
      doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    var HWD_FICH_ACEITA = '.pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    var HWD_IMG_COMPRIMIR_ACIMA = 1500000;                        // fotos maiores que isto são reduzidas
    var HWD_IMG_LADO = 2000;
    function hwdExt(nome) {
      var m = /\.([A-Za-z0-9]{1,6})$/.exec(String(nome || ''));
      return m ? m[1].toLowerCase() : '';
    }
    function hwdMimePermitido(mime) {
      for (var k in HWD_FICH_MIMES) if (Object.prototype.hasOwnProperty.call(HWD_FICH_MIMES, k) && HWD_FICH_MIMES[k] === mime) return true;
      return false;
    }
    // Alguns telemóveis dão `type` vazio: nesse caso usa-se a extensão. '' = tipo não permitido.
    function hwdMimeFicheiro(f) {
      var t = String((f && f.type) || '').toLowerCase();
      if (hwdMimePermitido(t)) return t;
      var porExt = HWD_FICH_MIMES[hwdExt(f && f.name)];
      if (porExt && (!t || t === 'application/octet-stream')) return porExt;
      return '';
    }
    function hwdTamanhoTxt(bytes) {
      var n = Number(bytes);
      if (!isFinite(n) || n < 0) return '';
      if (n < 1024) return n + ' B';
      if (n < 1048576) return (Math.round(n / 102.4) / 10).toFixed(1).replace('.', ',') + ' KB';
      return (Math.round(n / 104857.6) / 10).toFixed(1).replace('.', ',') + ' MB';
    }
    // { ok, erro, mime } — valida tamanho e tipo ANTES de enviar
    function hwdValidaFicheiro(f) {
      if (!f) return { ok: false, erro: 'Escolhe um ficheiro.', mime: '' };
      var mime = hwdMimeFicheiro(f);
      if (!mime) return { ok: false, erro: 'Tipo de ficheiro não permitido. Usa PDF, Word (.doc/.docx) ou foto (JPG/PNG).', mime: '' };
      if (!(f.size > 0)) return { ok: false, erro: 'O ficheiro está vazio.', mime: mime };
      if (f.size > HWD_FICH_MAX) return { ok: false, erro: 'O ficheiro tem mais de 10 MB (' + hwdTamanhoTxt(f.size) + '); o máximo é 10 MB.', mime: mime };
      return { ok: true, erro: '', mime: mime };
    }
    function hwdValidaFicha(f) {
      var titulo = String((f && f.titulo) || '').trim(), nota = String((f && f.nota) || '');
      if (!titulo) return { ok: false, erro: 'Escreve um título para o ficheiro.' };
      if (titulo.length > HWD_MAX.titulo) return { ok: false, erro: 'O título é demasiado comprido (máx. ' + HWD_MAX.titulo + ' caracteres).' };
      if (nota.length > 2000) return { ok: false, erro: 'A nota é demasiado comprida (máx. 2000 caracteres).' };
      if (!hwdTipoValido(f && f.tipo)) return { ok: false, erro: 'Escolhe o tipo.' };
      return { ok: true, erro: '' };
    }
    function hwdNomeSeguro(nome) {
      var ext = hwdExt(nome);
      var base = String(nome || '').replace(/\.[A-Za-z0-9]{1,6}$/, '');
      base = hwdSemAcentos(base).replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 60) || 'ficheiro';
      return base + (ext ? '.' + ext : '');
    }
    // Caminho no bucket: sempre novo (id próprio) — trocar o ficheiro nunca reaproveita o caminho antigo.
    function hwdCaminhoFicheiro(id, nome) { return 'ficheiros/' + id + '/' + hwdNomeSeguro(nome); }
    function hwdTituloDoNome(nome) {
      return String(nome || '').replace(/\.[A-Za-z0-9]{1,6}$/, '').replace(/[_-]+/g, ' ').trim().slice(0, HWD_MAX.titulo);
    }
    // PDF e fotos abrem no navegador; Word descarrega
    function hwdModoAbrir(mime) { return /^image\/|^application\/pdf$/.test(String(mime || '')) ? 'abrir' : 'descarregar'; }
    function hwdLadoReduzido(w, h, max) {
      if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 };
      var m = Math.max(w, h);
      if (m <= max) return { w: w, h: h };
      var f = max / m;
      return { w: Math.max(1, Math.round(w * f)), h: Math.max(1, Math.round(h * f)) };
    }
    function hwdDeveComprimir(f) {
      return !!f && /^image\/(jpeg|png)$/.test(hwdMimeFicheiro(f)) && f.size > HWD_IMG_COMPRIMIR_ACIMA;
    }
    // Linha de hwd_ficheiros a gravar (nunca leva dados do ficheiro, só o caminho)
    function hwdLinhaFicheiro(ficha, caminho, nomeOriginal, mime, tamanho) {
      var nota = String((ficha && ficha.nota) || '').trim();
      return { titulo: String(ficha.titulo).trim(), tipo: ficha.tipo, nota: nota || null, storage_path: caminho, nome_original: nomeOriginal || null, mime: mime || null, tamanho: tamanho };
    }

    // ── Modelos: quais ficam abertos (os outros ficam minimizados numa linha) ──
    function hwdTsMs(ts) {
      var t = new Date(ts).getTime();
      return isNaN(t) ? 0 : t;
    }
    // O modelo mais recente: último criado ou editado (atualizado_em; se faltar, criado_em). Empate: o primeiro da lista.
    function hwdModeloMaisRecenteId(rows) {
      var melhor = null, tmelhor = -1;
      (rows || []).forEach(function (r) {
        var t = hwdTsMs(r && (r.atualizado_em || r.criado_em));
        if (r && t > tmelhor) { melhor = r.id; tmelhor = t; }
      });
      return melhor;
    }
    function hwdAbertosIniciais(rows) {
      var id = hwdModeloMaisRecenteId(rows), o = {};
      if (id != null) o[id] = true;
      return o;
    }
    // tocar numa linha: abre se estava minimizada, minimiza se estava aberta (podem estar vários abertos)
    function hwdToggleAberto(abertos, id) {
      var o = Object.assign({}, abertos || {});
      if (o[id]) delete o[id]; else o[id] = true;
      return o;
    }
    // Pesquisar/filtrar só mostra ou esconde; a única exceção: se nenhum dos visíveis está aberto, abre o primeiro resultado.
    function hwdAbrirPrimeiroSeNenhum(abertos, visiveis) {
      var a = abertos || {};
      if (!visiveis || !visiveis.length) return a;
      for (var i = 0; i < visiveis.length; i++) if (a[visiveis[i].id]) return a;
      var o = Object.assign({}, a); o[visiveis[0].id] = true;
      return o;
    }
    // depois de criar ou editar, esse modelo passa a ser o aberto
    function hwdAposGuardar(id) {
      var o = {};
      if (id != null) o[id] = true;
      return o;
    }
    function hwdAposApagar(abertos, id) {
      var o = Object.assign({}, abertos || {});
      delete o[id];
      return o;
    }
    // </HWD-PURE>

    // ── Erros: console.error('[hwdocs] …') + aviso visível ──
    function hwdLog(op, err) { console.error('[hwdocs] ' + op + ':', err); }
    function hwdOffline(msg) {
      return (typeof navigator !== 'undefined' && navigator.onLine === false) || /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(String(msg || ''));
    }
    var HWD_ATUALIZAR = 'Base de dados por atualizar — correr sql/46_hauswart_docs.sql';
    function hwdTextoErro(op, err, escrita) {
      var code = err && err.code;
      var msg = (err && (err.message || err.msg)) || String(err);
      if (code === 'PGRST205' || code === '42P01' || /Could not find the table|bucket not found/i.test(msg)) return HWD_ATUALIZAR;
      if (hwdOffline(msg)) return escrita ? 'Não gravado — sem rede (' + op + '). Tenta outra vez quando houver ligação.' : 'Sem rede — não consegui ' + op + '.';
      return escrita ? 'Não gravado (' + op + ') — ' + (code ? '[' + code + '] ' : '') + msg : 'Falhou ao ' + op + ': ' + (code ? '[' + code + '] ' : '') + msg;
    }
    function hwdFalha(notify, r, escrita) {
      notify('error', hwdTextoErro(r.op, r.erro, escrita));
      // exceções (sem código do Supabase) também vão para o monitor global
      if (r.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', r.erro);
    }

    // ── Acesso à base (sempre .from(...)…then(fn, fn); o resultado é sempre verificado) ──
    function hwdDb() { return window.supabaseClient || null; }
    function hwdExec(op, builder) {
      return builder.then(function (res) {
        if (res && res.error) { hwdLog(op, res.error); return { erro: res.error, op: op }; }
        return { data: res ? res.data : null };
      }, function (e) { hwdLog(op + ' (exceção)', e); return { erro: e, op: op, excecao: true }; });
    }
    function hwdSemDb(op) { return Promise.resolve({ erro: { message: 'Sem ligação à base de dados.' }, op: op }); }
    function hwdInserir(tabela, row, op) {
      var db = hwdDb(); if (!db) return hwdSemDb(op);
      return hwdExec(op, db.from(tabela).insert(row).select('*')).then(function (r) {
        if (r.erro) return r;
        if (r.data && r.data.length === 1) return { row: r.data[0] };
        return { erro: { message: 'A base não devolveu a linha criada.' }, op: op };
      });
    }
    function hwdAtualizar(tabela, id, campos, op) {
      var db = hwdDb(); if (!db) return hwdSemDb(op);
      return hwdExec(op, db.from(tabela).update(campos).eq('id', id).select('*')).then(function (r) {
        if (r.erro) return r;
        if (r.data && r.data.length === 1) return { row: r.data[0] };
        return { erro: { message: 'A base não alterou nenhuma linha (talvez já tenha sido apagada noutro aparelho).' }, op: op };
      });
    }
    function hwdApagarLinha(tabela, id, op) {
      var db = hwdDb(); if (!db) return hwdSemDb(op);
      return hwdExec(op, db.from(tabela).delete().eq('id', id).select('id')).then(function (r) {
        if (r.erro) return r;
        if (r.data && r.data.length === 1) return { ok: true };
        return { erro: { message: 'A base não apagou nenhuma linha (talvez já tenha sido apagada noutro aparelho).' }, op: op };
      });
    }
    // ── Armazenamento (bucket privado hauswart-docs): sempre .then(a, b), resultado sempre verificado ──
    var HWD_BUCKET = 'hauswart-docs';
    var HWD_URL_SEGUNDOS = 3600;
    function hwdArmazem() {
      var db = hwdDb();
      return db && db.storage ? db.storage.from(HWD_BUCKET) : null;
    }
    function hwdSemArmazem(op) { return Promise.resolve({ erro: { message: 'Sem ligação ao armazenamento de ficheiros.' }, op: op }); }
    function hwdEnviar(caminho, blob, mime) {
      var a = hwdArmazem(); if (!a) return hwdSemArmazem('enviar o ficheiro');
      return hwdExec('enviar o ficheiro', a.upload(caminho, blob, { contentType: mime, upsert: false }));
    }
    function hwdRemoverFicheiro(caminho) {          // idempotente: apagar um caminho que já não existe não é erro
      var a = hwdArmazem(); if (!a) return hwdSemArmazem('apagar o ficheiro');
      return hwdExec('apagar o ficheiro', a.remove([caminho]));
    }
    function hwdAssinar(caminho, nomeDescarga) {
      var a = hwdArmazem(); if (!a) return hwdSemArmazem('abrir o ficheiro');
      var opcoes = nomeDescarga ? { download: nomeDescarga } : undefined;
      return hwdExec('abrir o ficheiro', a.createSignedUrl(caminho, HWD_URL_SEGUNDOS, opcoes)).then(function (r) {
        if (r.erro) return r;
        if (r.data && r.data.signedUrl) return { url: r.data.signedUrl };
        return { erro: { message: 'A base não devolveu o endereço do ficheiro.' }, op: 'abrir o ficheiro' };
      });
    }
    function hwdNovoId() {
      try { if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID(); } catch (e) { console.warn('[hwdocs] randomUUID indisponível:', e); }
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
    }
    // Fotos grandes: reduz o lado maior e grava em JPEG (como na app Tabelas). Se não der, devolve o original.
    function hwdComprimirImagem(file) {
      if (!hwdDeveComprimir(file) || typeof document === 'undefined') return Promise.resolve({ blob: file, nome: file.name, mime: hwdMimeFicheiro(file), comprimida: false });
      var carrega = typeof createImageBitmap === 'function'
        ? createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bm) { return { src: bm, w: bm.width, h: bm.height, bm: bm }; })
        : new Promise(function (resolve, reject) {
          var url = URL.createObjectURL(file), im = new Image();
          im.onload = function () { resolve({ src: im, w: im.naturalWidth, h: im.naturalHeight, url: url }); };
          im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Não consegui ler a imagem.')); };
          im.src = url;
        });
      return carrega.then(function (im) {
        var d = hwdLadoReduzido(im.w, im.h, HWD_IMG_LADO), cv = document.createElement('canvas');
        cv.width = d.w; cv.height = d.h;
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, d.w, d.h); cx.drawImage(im.src, 0, 0, d.w, d.h);
        if (im.bm && im.bm.close) im.bm.close();
        if (im.url) URL.revokeObjectURL(im.url);
        return new Promise(function (resolve) { cv.toBlob(function (b) { resolve(b); }, 'image/jpeg', 0.85); });
      }).then(function (blob) {
        if (!blob || blob.size >= file.size) return { blob: file, nome: file.name, mime: hwdMimeFicheiro(file), comprimida: false };
        return { blob: blob, nome: String(file.name || 'foto').replace(/\.[A-Za-z0-9]{1,6}$/, '') + '.jpg', mime: 'image/jpeg', comprimida: true };
      }, function (e) {
        console.error('[hwdocs] comprimir a imagem (envio o original):', e);
        return { blob: file, nome: file.name, mime: hwdMimeFicheiro(file), comprimida: false };
      });
    }
    // Criar: envia o ficheiro, depois grava a linha. Se a linha falhar, tenta desfazer o envio e diz o que ficou.
    function hwdCriarFicheiro(ficha, file) {
      var v = hwdValidaFicheiro(file); if (!v.ok) return Promise.resolve({ erro: { message: v.erro }, op: 'validar o ficheiro', validacao: true });
      var f = hwdValidaFicha(ficha); if (!f.ok) return Promise.resolve({ erro: { message: f.erro }, op: 'validar os dados', validacao: true });
      return hwdComprimirImagem(file).then(function (c) {
        if (c.blob.size > HWD_FICH_MAX) return { erro: { message: 'O ficheiro tem mais de 10 MB (' + hwdTamanhoTxt(c.blob.size) + '); o máximo é 10 MB.' }, op: 'validar o ficheiro', validacao: true };
        var caminho = hwdCaminhoFicheiro(hwdNovoId(), c.nome);
        return hwdEnviar(caminho, c.blob, c.mime).then(function (up) {
          if (up.erro) return up;
          return hwdInserir('hwd_ficheiros', hwdLinhaFicheiro(ficha, caminho, c.nome, c.mime, c.blob.size), 'gravar o ficheiro na lista').then(function (ins) {
            if (!ins.erro) return ins;
            return hwdRemoverFicheiro(caminho).then(function (rm) {
              if (rm.erro) { ins.sobra = caminho; console.error('[hwdocs] ficheiro enviado mas não consegui desfazer o envio:', caminho); }
              return ins;
            });
          });
        });
      });
    }
    // Editar: só dados, ou também trocar o ficheiro. O ficheiro antigo só se apaga DEPOIS de o novo estar gravado.
    function hwdAtualizarFicheiro(row, ficha, file) {
      var f = hwdValidaFicha(ficha); if (!f.ok) return Promise.resolve({ erro: { message: f.erro }, op: 'validar os dados', validacao: true });
      if (!file) {
        var nota = String(ficha.nota || '').trim();
        return hwdAtualizar('hwd_ficheiros', row.id, { titulo: String(ficha.titulo).trim(), tipo: ficha.tipo, nota: nota || null }, 'guardar os dados do ficheiro');
      }
      var v = hwdValidaFicheiro(file); if (!v.ok) return Promise.resolve({ erro: { message: v.erro }, op: 'validar o ficheiro', validacao: true });
      var antigo = row.storage_path;
      return hwdComprimirImagem(file).then(function (c) {
        if (c.blob.size > HWD_FICH_MAX) return { erro: { message: 'O ficheiro tem mais de 10 MB (' + hwdTamanhoTxt(c.blob.size) + '); o máximo é 10 MB.' }, op: 'validar o ficheiro', validacao: true };
        var novo = hwdCaminhoFicheiro(hwdNovoId(), c.nome);
        return hwdEnviar(novo, c.blob, c.mime).then(function (up) {
          if (up.erro) return up;
          var l = hwdLinhaFicheiro(ficha, novo, c.nome, c.mime, c.blob.size);
          return hwdAtualizar('hwd_ficheiros', row.id, { titulo: l.titulo, tipo: l.tipo, nota: l.nota, storage_path: l.storage_path, nome_original: l.nome_original, mime: l.mime, tamanho: l.tamanho }, 'guardar o ficheiro novo').then(function (r) {
            if (r.erro) {
              return hwdRemoverFicheiro(novo).then(function (rm) {   // a linha não mudou: desfaz o envio do novo
                if (rm.erro) { r.sobra = novo; console.error('[hwdocs] ficheiro novo enviado mas não consegui desfazê-lo:', novo); }
                return r;
              });
            }
            if (antigo === novo) return r;
            return hwdRemoverFicheiro(antigo).then(function (rm) {
              if (rm.erro) { r.antigoSobra = antigo; console.error('[hwdocs] ficheiro novo guardado; o antigo ficou no armazenamento:', antigo); }
              return r;
            });
          });
        });
      });
    }
    // Apagar: primeiro o ficheiro, depois a linha. Se o ficheiro falhar, a linha fica intacta. Se a linha falhar, repetir termina o trabalho
    // (apagar um ficheiro que já não existe não dá erro).
    function hwdApagarFicheiro(row) {
      return hwdRemoverFicheiro(row.storage_path).then(function (rm) {
        if (rm.erro) { rm.parte = 'ficheiro'; return rm; }
        return hwdApagarLinha('hwd_ficheiros', row.id, 'apagar a linha do ficheiro').then(function (r) {
          if (r.erro) r.parte = 'linha';
          return r;
        });
      });
    }
    function useHwdLista(tabela, coluna, asc) {
      var _r = React.useState(null), rows = _r[0], setRows = _r[1];
      var _e = React.useState(''), erro = _e[0], setErro = _e[1];
      var vivo = React.useRef(true);
      React.useEffect(function () { vivo.current = true; return function () { vivo.current = false; }; }, []);
      var carrega = React.useCallback(function () {
        var db = hwdDb();
        if (!db) { setErro('Sem ligação à base de dados.'); setRows([]); return Promise.resolve(); }
        return hwdExec('carregar ' + tabela, db.from(tabela).select('*').order(coluna, { ascending: asc }).limit(1000)).then(function (r) {
          if (!vivo.current) return;
          if (r.erro) {
            setErro(hwdTextoErro(r.op, r.erro, false)); setRows([]);
            if (r.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', r.erro);
            return;
          }
          setErro(''); setRows(r.data || []);
        });
      }, [tabela, coluna, asc]);
      React.useEffect(function () { carrega(); }, [carrega]);
      return { rows: rows, erro: erro, recarrega: carrega };
    }

    // ── Filtros lembrados (só preferência de vista; falha de localStorage é ignorada) ──
    function hwdLerPref(k, dflt) {
      try { var v = localStorage.getItem('hwd_f_' + k); return v == null ? dflt : v; } catch (e) { console.warn('[hwdocs] localStorage indisponível (não lembra os filtros):', e); return dflt; }
    }
    function hwdGravarPref(k, v) {
      try { localStorage.setItem('hwd_f_' + k, v); } catch (e) { console.warn('[hwdocs] localStorage indisponível (não lembra os filtros):', e); }
    }

    // ── Impressão: o @page vai para o <head> só durante a impressão ──
    function hwdImprimir() {
      var st = document.createElement('style');
      st.setAttribute('data-hwd-pagina', '1');
      st.textContent = '@page{size:A4 portrait;margin:0}';
      document.head.appendChild(st);
      var limpa = function () { window.removeEventListener('afterprint', limpa); if (st.parentNode) st.parentNode.removeChild(st); };
      window.addEventListener('afterprint', limpa);
      setTimeout(limpa, 120000);
      try { window.print(); return true; } catch (e) { console.error('[hwdocs] imprimir:', e); limpa(); return false; }
    }

    var HWD_CSS =
      '.hwd-app{background:#000;color:#fff;min-height:100vh;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
      '.hwd-app *{box-sizing:border-box}' +
      '.hwd-app input:focus,.hwd-app textarea:focus,.hwd-app select:focus,.hwd-app button:focus-visible{outline:3px solid #fff !important;outline-offset:1px}' +
      '.hwd-grid2{display:grid;gap:16px}' +
      '.hwd-grid2>*{min-width:0}' +
      '@media(min-width:900px){.hwd-grid2{grid-template-columns:1fr 1fr;align-items:start}}' +
      '@media print{' +
      '@page{size:A4 portrait;margin:0}' +
      'html,body{margin:0 !important;padding:0 !important;background:#fff !important}' +
      '.hwd-noprint{display:none !important}' +
      '.hwd-app{background:#fff !important;min-height:0 !important;padding:0 !important}' +
      '.hwd-wrap{padding:0 !important;max-width:none !important;margin:0 !important}' +
      '.hwd-escala-ext{width:auto !important;height:auto !important;overflow:visible !important;border:0 !important;border-radius:0 !important}' +
      '.hwd-escala{transform:none !important;width:' + HWD_FOLHA.w + 'px !important}' +
      '.hwd-folha{box-shadow:none !important;page-break-inside:avoid;break-inside:avoid;page-break-after:avoid}' +
      '*{-webkit-print-color-adjust:exact !important;print-color-adjust:exact !important}' +
      '}';

    // ── Componentes base ──
    function HdBtn(p) {
      var kinds = {
        primary: { background: '#ffffff', color: '#000000', border: '2px solid #ffffff' },
        danger: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad },
        warn: { background: HD.warn, color: '#000000', border: '2px solid ' + HD.warn },
        normal: { background: HD.surface2, color: HD.text, border: '2px solid ' + HD.borderStrong }
      };
      var k = kinds[p.kind || 'normal'];
      return h('button', {
        type: 'button', onClick: p.disabled ? undefined : p.onClick, disabled: !!p.disabled, 'aria-label': p.aria,
        style: Object.assign({ minHeight: 48, minWidth: p.small ? 48 : 0, padding: p.small ? '8px 12px' : '10px 18px', borderRadius: 12, fontSize: p.small ? 15 : 17, fontWeight: 800, cursor: p.disabled ? 'not-allowed' : 'pointer', opacity: p.disabled ? 0.45 : 1, width: p.full ? '100%' : 'auto' }, k, p.style || {})
      }, p.label);
    }
    function HdChip(p) {
      return h('span', { style: Object.assign({ display: 'inline-block', padding: '3px 10px', borderRadius: 999, fontSize: 13, fontWeight: 800, background: HD.surface2, color: HD.text, border: '1px solid ' + HD.borderStrong }, p.style || {}) }, p.children);
    }
    function HdCampo(p) {
      var est = { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + (p.erro ? HD.bad : HD.borderStrong), borderRadius: 10, padding: '10px 12px', fontSize: 17, fontFamily: 'inherit' };
      var el = p.area
        ? h('textarea', { value: p.value, rows: p.rows || 3, autoComplete: 'off', placeholder: p.placeholder || '', onChange: function (e) { p.onChange(e.target.value); }, style: Object.assign({ resize: 'vertical', lineHeight: 1.35 }, est) })
        : h('input', { type: 'text', value: p.value, autoComplete: 'off', placeholder: p.placeholder || '', onChange: function (e) { p.onChange(e.target.value); }, style: est });
      return h('div', { style: { marginBottom: 14 } },
        h('label', { style: { display: 'block', fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, p.label),
        el,
        p.dica ? h('div', { style: { fontSize: 13, color: HD.muted, marginTop: 4 } }, p.dica) : null);
    }
    function HdAviso(p) {
      if (!p.aviso) return null;
      var erro = p.aviso.tipo === 'error';
      return h('div', { className: 'hwd-noprint', role: erro ? 'alert' : 'status', style: { position: 'fixed', top: 8, left: 8, right: 8, zIndex: 3000, background: erro ? HD.bad : HD.ok, color: erro ? '#fff' : '#000', borderRadius: 12, padding: '12px 14px', fontSize: 16, fontWeight: 800, display: 'flex', gap: 10, alignItems: 'flex-start', boxShadow: '0 4px 18px rgba(0,0,0,.6)' } },
        h('div', { style: { flex: 1, whiteSpace: 'pre-wrap' } }, p.aviso.texto),
        h('button', { type: 'button', onClick: p.onFechar, 'aria-label': 'Fechar aviso', style: { background: 'rgba(0,0,0,.3)', color: 'inherit', border: 'none', borderRadius: 8, fontSize: 18, fontWeight: 900, minWidth: 44, minHeight: 44, cursor: 'pointer' } }, '×'));
    }
    function HdModal(p) {
      return h('div', { className: 'hwd-noprint', style: { position: 'fixed', inset: 0, zIndex: 2500, background: 'rgba(0,0,0,.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 } },
        h('div', { role: 'dialog', 'aria-modal': 'true', style: { background: HD.surface, color: HD.text, width: '100%', maxWidth: 440, borderRadius: 16, border: '2px solid ' + HD.borderStrong, padding: 18 } },
          h('div', { style: { fontSize: 20, fontWeight: 900, marginBottom: 8 } }, p.titulo),
          p.texto ? h('div', { style: { fontSize: 16, color: HD.muted, marginBottom: 14, whiteSpace: 'pre-wrap' } }, p.texto) : null,
          h('div', { style: { display: 'grid', gap: 10 } }, p.children)));
    }

    // ── Folha A4 (preto sobre branco, letras grandes, cabe numa folha) ──
    function HdFolha(p) {
      var c = p.c || {}, L = hwdLayoutFolha(c);
      var bloco = function (txt, fs, peso, extra) {
        if (!String(txt || '').trim()) return null;
        return h('div', { style: Object.assign({ fontSize: fs, fontWeight: peso, lineHeight: 1.25, width: '100%', wordBreak: 'break-word', whiteSpace: 'pre-wrap', marginTop: 0 }, extra || {}) }, txt);
      };
      var partes = [
        bloco(c.cabecalho, L.fs.cab, 900, { letterSpacing: '0.04em', lineHeight: 1.05 }),
        bloco(c.texto_antes, L.fs.antes, 700),
        bloco(c.linha, L.fs.linha, 900),
        bloco(c.texto_depois, L.fs.depois, 600)
      ].filter(Boolean);
      return h('div', { className: 'hwd-folha', style: { width: HWD_FOLHA.w, height: HWD_FOLHA.h, background: '#fff', color: '#000', padding: HWD_FOLHA.padY + 'px ' + HWD_FOLHA.padX + 'px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', gap: L.gap, overflow: 'hidden', fontFamily: 'Arial, Helvetica, sans-serif', boxShadow: '0 2px 14px rgba(0,0,0,.5)' } }, partes);
    }
    // Pré-visualização reduzida ao ecrã; no papel sai à escala 1:1. `imprimivel` = a folha que sai no papel (as outras escondem-se).
    function HdFolhaEscala(p) {
      var ref = React.useRef(null);
      var _w = React.useState(360), w = _w[0], setW = _w[1];
      React.useEffect(function () {
        var mede = function () { if (ref.current && ref.current.clientWidth) setW(ref.current.clientWidth); };
        mede();
        window.addEventListener('resize', mede);
        return function () { window.removeEventListener('resize', mede); };
      }, []);
      var s = Math.min(1, w / HWD_FOLHA.w);
      return h('div', { ref: ref, className: 'hwd-escala-ext' + (p.imprimivel ? '' : ' hwd-noprint'), style: { width: '100%', height: Math.round(HWD_FOLHA.h * s), overflow: 'hidden', borderRadius: 8, border: '2px solid ' + HD.borderStrong, background: '#fff' } },
        h('div', { className: 'hwd-escala', style: { width: HWD_FOLHA.w, transformOrigin: '0 0', transform: 'scale(' + s + ')' } }, h(HdFolha, { c: p.c })));
    }

    // ── Barra de topo ──
    function HdTopo(p) {
      return h('div', { className: 'hwd-noprint', style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 } },
        h(HdBtn, { label: '←', aria: 'Voltar', small: true, onClick: p.onVoltar }),
        h('div', { style: { fontSize: 22, fontWeight: 900, flex: 1, minWidth: 0 } }, p.titulo),
        p.extra || null);
    }

    // ── MODELOS ──
    function HdEditor(p) {
      var ini = hwdNormModelo(p.inicial || {});
      var _f = React.useState(function () { return { titulo: ini.titulo, tipo: ini.tipo, cabecalho: ini.cabecalho, texto_antes: ini.texto_antes, linha_datas: ini.linha_datas, texto_depois: ini.texto_depois }; });
      var f = _f[0], setF = _f[1];
      var _t = React.useState(false), tentou = _t[0], setTentou = _t[1];
      var _d = React.useState(false), dlg = _d[0], setDlg = _d[1];
      var upd = function (k, v) { setF(function (a) { var n = Object.assign({}, a); n[k] = v; return n; }); };
      var dirty = JSON.stringify(hwdNormModelo(f)) !== JSON.stringify(ini);
      var val = hwdValidaModelo(f);
      var prev = hwdConteudoFolha(f, '', '');
      prev.linha = hwdTrocaDatas(hwdNormModelo(f).linha_datas, HWD_PH_DATA, HWD_PH_DATA);
      var lay = hwdLayoutFolha(prev);
      var voltar = function () { if (dirty) setDlg(true); else p.onVoltar(); };
      var guardar = function () { setTentou(true); if (!val.ok) return; p.onGuardar(hwdNormModelo(f)); };
      return h('div', null,
        h(HdTopo, { titulo: p.editando ? 'Editar modelo' : 'Novo modelo', onVoltar: voltar }),
        h('div', { className: 'hwd-grid2' },
          h('div', { className: 'hwd-noprint' },
            h(HdCampo, { label: 'Título (só para ti)', value: f.titulo, onChange: function (v) { upd('titulo', v); }, placeholder: 'ex.: Ferien Verão', erro: tentou && !hwdNormModelo(f).titulo }),
            h('div', { style: { marginBottom: 14 } },
              h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Tipo'),
              h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, HWD_TIPOS.map(function (t) {
                var on = f.tipo === t.v;
                return h('button', { key: t.v, type: 'button', onClick: function () { upd('tipo', t.v); }, 'aria-pressed': on, style: { minHeight: 48, padding: '8px 16px', borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
              }))),
            h(HdCampo, { label: 'Cabeçalho (letras maiores)', value: f.cabecalho, onChange: function (v) { upd('cabecalho', v); }, placeholder: 'ex.: FERIEN' }),
            h(HdCampo, { label: 'Texto antes', value: f.texto_antes, onChange: function (v) { upd('texto_antes', v); }, area: true, rows: 2 }),
            h(HdCampo, { label: 'Linha de datas', value: f.linha_datas, onChange: function (v) { upd('linha_datas', v); }, placeholder: 'ex.: vom {VON} bis {BIS}', dica: 'Escreve {VON} e {BIS} onde devem entrar as datas; são trocadas quando imprimes.' }),
            h(HdCampo, { label: 'Texto depois', value: f.texto_depois, onChange: function (v) { upd('texto_depois', v); }, area: true, rows: 4, dica: 'Podes escrever o contacto para casos urgentes aqui.' }),
            tentou && !val.ok ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + val.erro) : null,
            val.avisos.map(function (a, i) { return h('div', { key: i, style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ ' + a); }),
            !lay.cabe ? h('div', { style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ O texto é muito comprido: pode não caber numa folha A4.') : null,
            h('div', { style: { display: 'grid', gap: 10 } },
              h(HdBtn, { label: p.guardando ? 'A guardar…' : '✓ Guardar', kind: 'primary', full: true, disabled: p.guardando, onClick: guardar }),
              h(HdBtn, { label: 'Cancelar', full: true, onClick: voltar }))),
          h('div', null,
            h('div', { className: 'hwd-noprint', style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Pré-visualização A4 (as datas aparecem como ' + HWD_PH_DATA + ')'),
            h(HdFolhaEscala, { c: prev, imprimivel: false }))),
        dlg ? h(HdModal, { titulo: 'Tens alterações por guardar', texto: 'Se saíres agora, o que escreveste perde-se.' },
          h(HdBtn, { label: '✓ Guardar', kind: 'primary', full: true, onClick: function () { setDlg(false); guardar(); } }),
          h(HdBtn, { label: 'Descartar', kind: 'danger', full: true, onClick: function () { setDlg(false); p.onVoltar(); } }),
          h(HdBtn, { label: 'Continuar a editar', full: true, onClick: function () { setDlg(false); } })) : null);
    }

    function HdUsar(p) {
      var m = p.modelo;
      var _v = React.useState(''), von = _v[0], setVon = _v[1];
      var _b = React.useState(''), bis = _b[0], setBis = _b[1];
      var _e = React.useState(''), erro = _e[0], setErro = _e[1];
      var _o = React.useState(false), ocupado = _o[0], setOcupado = _o[1];
      var trava = React.useRef(false);
      var val = hwdValidaDatas(von, bis);
      var conteudo = hwdConteudoFolha(m, von, bis);
      conteudo.linha = hwdTrocaDatas(hwdNormModelo(m).linha_datas, hwdFmtData(von) || HWD_PH_DATA, hwdFmtData(bis) || HWD_PH_DATA);
      var lay = hwdLayoutFolha(conteudo);
      var campoData = function (rotulo, valor, onChange, vazio) {
        var Pick = typeof HwDatePick === 'function' ? HwDatePick : null;
        return h('div', { style: { border: '3px solid ' + (vazio ? HD.warn : HD.ok), borderRadius: 14, padding: 10, background: vazio ? HD.warnBg : HD.okBg, marginBottom: 12 } },
          Pick
            ? h(Pick, { label: rotulo, value: valor, onChange: onChange })
            : h('div', null,
              h('label', { style: { display: 'block', fontSize: 14, fontWeight: 800, marginBottom: 6 } }, rotulo),
              h('input', { type: 'date', value: valor, autoComplete: 'off', onChange: function (e) { onChange(e.target.value); }, style: { width: '100%', minHeight: 48, fontSize: 18, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '8px 12px' } })));
      };
      var imprimir = function () {
        if (trava.current) return;
        var v = hwdValidaDatas(von, bis);
        if (!v.ok) { setErro(v.erro); p.notify('error', v.erro); return; }
        var cp = hwdCopiaArquivo(m, von, bis);
        if (cp.erro) { setErro(cp.erro); p.notify('error', cp.erro); return; }
        setErro(''); trava.current = true; setOcupado(true);
        // PRIMEIRO grava a cópia no Arquivo; só se gravar é que imprime.
        hwdInserir('hwd_arquivo', cp.row, 'guardar no Arquivo').then(function (r) {
          trava.current = false; setOcupado(false);
          if (r.erro) { hwdFalha(p.notify, r, true); setErro('Não foi guardado no Arquivo, por isso NÃO foi impresso.'); return; }
          p.notify('ok', 'Guardado no Arquivo. A abrir a impressão…');
          p.onImpresso();
          setTimeout(function () { hwdImprimir(); }, 150);
        });
      };
      return h('div', null,
        h(HdTopo, { titulo: 'Imprimir: ' + m.titulo, onVoltar: p.onVoltar }),
        h('div', { className: 'hwd-grid2' },
          h('div', { className: 'hwd-noprint' },
            h('div', { style: { fontSize: 15, color: HD.muted, marginBottom: 10 } }, 'Escolhe as datas de cada vez: não há data por omissão.'),
            campoData('Von (início)', von, function (v) { setVon(v); setErro(''); }, !von),
            campoData('Bis (fim)', bis, function (v) { setBis(v); setErro(''); }, !bis),
            (erro || (!val.ok && (von || bis))) ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + (erro || val.erro)) : null,
            !lay.cabe ? h('div', { style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ O texto é muito comprido: pode não caber numa folha A4.') : null,
            h('div', { style: { display: 'grid', gap: 10 } },
              h(HdBtn, { label: ocupado ? 'A guardar no Arquivo…' : '🖨️ Imprimir A4', kind: 'primary', full: true, disabled: !val.ok || ocupado, onClick: imprimir }),
              !val.ok ? h('div', { style: { fontSize: 14, color: HD.warnText, fontWeight: 700 } }, 'Só imprime com as duas datas preenchidas (Bis igual ou depois de Von).') : null,
              h(HdBtn, { label: 'Voltar aos modelos', full: true, onClick: p.onVoltar }))),
          h('div', null, h(HdFolhaEscala, { c: conteudo, imprimivel: true }))));
    }

    function HdModelos(p) {
      var L = useHwdLista('hwd_modelos', 'titulo', true);
      var _q = React.useState(function () { return hwdLerPref('modelos_q', ''); }), q = _q[0], setQ = _q[1];
      var _t = React.useState(function () { return hwdLerPref('modelos_tipo', 'todos'); }), tipo = _t[0], setTipo = _t[1];
      var _a = React.useState(null), apagar = _a[0], setApagar = _a[1];
      var _s = React.useState(false), ocupado = _s[0], setOcupado = _s[1];
      var setQ2 = function (v) { setQ(v); hwdGravarPref('modelos_q', v); };
      var setTipo2 = function (v) { setTipo(v); hwdGravarPref('modelos_tipo', v); };
      var abertos = p.abertos, setAbertos = p.setAbertos;
      var vis = hwdFiltra(L.rows || [], q, tipo, ['titulo', 'cabecalho', 'texto_antes', 'linha_datas', 'texto_depois']);
      // 1) ao abrir a lista só o modelo mais recente fica aberto (o estado vive na HwdApp: sobrevive a Usar/Editar e à troca de separador)
      React.useEffect(function () {
        if (L.rows !== null && abertos === null) setAbertos(hwdAbertosIniciais(L.rows));
      }, [L.rows]);
      // 2) pesquisar/filtrar não muda o estado; só se nenhum dos visíveis estiver aberto abre o primeiro resultado.
      //    (Não depende de `abertos`: tocar para minimizar o último aberto não o reabre.)
      React.useEffect(function () {
        if (L.rows === null || abertos === null) return;
        setAbertos(function (a) { return hwdAbrirPrimeiroSeNenhum(a, vis); });
      }, [L.rows, q, tipo, abertos === null]);
      if (L.rows === null) return h('div', { style: { padding: 20, color: HD.muted, fontSize: 17, fontWeight: 700 } }, 'A carregar…');
      var confirmaApagar = function () {
        var m = apagar; if (!m) return;
        setOcupado(true);
        hwdApagarLinha('hwd_modelos', m.id, 'apagar o modelo').then(function (r) {
          setOcupado(false); setApagar(null);
          if (r.erro) { hwdFalha(p.notify, r, true); return; }
          p.notify('ok', 'Modelo apagado. O Arquivo mantém-se.');
          setAbertos(function (a) { return hwdAposApagar(a, m.id); });
          L.recarrega();
        });
      };
      return h('div', null,
        L.erro ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + L.erro) : null,
        h('div', { style: { display: 'grid', gap: 10, marginBottom: 12 } },
          h(HdBtn, { label: '+ Novo modelo', kind: 'primary', full: true, onClick: function () { p.onEditar(null, null, L.recarrega); } }),
          h('input', { type: 'text', value: q, autoComplete: 'off', placeholder: '🔍 Pesquisar modelos', onChange: function (e) { setQ2(e.target.value); }, style: { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '10px 12px', fontSize: 17 } }),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, [{ v: 'todos', l: 'Todos' }].concat(HWD_TIPOS).map(function (t) {
            var on = tipo === t.v;
            return h('button', { key: t.v, type: 'button', onClick: function () { setTipo2(t.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          }))),
        L.rows.length === 0 && !L.erro ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '📝'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'Ainda não tens modelos'),
          h('div', { style: { fontSize: 15, color: HD.muted, marginBottom: 14 } }, 'Cria o primeiro modelo, ou começa com um exemplo de aviso de férias (Ferien) e muda o que quiseres.'),
          h(HdBtn, { label: 'Começar com exemplo Ferien', kind: 'warn', full: true, onClick: function () { p.onEditar(null, hwdExemploFerien(), L.recarrega); } })) : null,
        L.rows.length > 0 && vis.length === 0 ? h('div', { style: { color: HD.muted, fontSize: 16, padding: 12 } }, 'Nenhum modelo corresponde à pesquisa.') : null,
        vis.map(function (m) {
          var aberto = !!(abertos && abertos[m.id]);
          return h('div', { key: m.id, 'data-modelo': m.id, 'data-aberto': aberto ? '1' : '0', style: { background: HD.surface, border: '2px solid ' + (aberto ? HD.borderStrong : HD.border), borderRadius: 14, marginBottom: 10, overflow: 'hidden' } },
            h('button', { type: 'button', onClick: function () { setAbertos(function (a) { return hwdToggleAberto(a, m.id); }); }, 'aria-expanded': aberto, 'aria-label': (aberto ? 'Minimizar ' : 'Abrir ') + m.titulo,
              style: { width: '100%', minHeight: 56, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'transparent', color: HD.text, border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' } },
              h('span', { style: Object.assign({ flex: 1, minWidth: 0, fontSize: aberto ? 19 : 17, fontWeight: 900 }, aberto ? { wordBreak: 'break-word' } : { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }) }, m.titulo),
              h(HdChip, null, hwdTipoRotulo(m.tipo)),
              h('span', { 'aria-hidden': 'true', style: { fontSize: 22, fontWeight: 900, width: 24, textAlign: 'center', flexShrink: 0 } }, aberto ? '▾' : '▸')),
            aberto ? h('div', { style: { padding: '0 12px 12px' } },
              h('div', { style: { fontSize: 14, color: HD.muted, marginBottom: 10, wordBreak: 'break-word' } }, [m.cabecalho, m.linha_datas].filter(Boolean).join(' · ') || 'Sem texto'),
              h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
                h(HdBtn, { label: '🖨️ Usar', kind: 'primary', small: true, onClick: function () { p.onUsar(m); } }),
                h(HdBtn, { label: '✏️ Editar', small: true, onClick: function () { p.onEditar(m, null, L.recarrega); } }),
                h(HdBtn, { label: '🗑️ Apagar', kind: 'danger', small: true, onClick: function () { setApagar(m); } }))) : null);
        }),
        apagar ? h(HdModal, { titulo: 'Apagar este modelo?', texto: '«' + apagar.titulo + '» deixa de existir. Os avisos já impressos continuam no Arquivo.' },
          h(HdBtn, { label: ocupado ? 'A apagar…' : '🗑️ Apagar', kind: 'danger', full: true, disabled: ocupado, onClick: confirmaApagar }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setApagar(null); } })) : null);
    }

    // ── ARQUIVO ──
    function HdVerArquivo(p) {
      var r = p.row, c = r.conteudo || {};
      var feito = React.useRef(false);
      React.useEffect(function () {
        if (p.auto && !feito.current) { feito.current = true; setTimeout(function () { hwdImprimir(); }, 400); }
      }, []);
      return h('div', null,
        h(HdTopo, { titulo: r.titulo, onVoltar: p.onVoltar }),
        h('div', { className: 'hwd-noprint', style: { marginBottom: 12 } },
          h('div', { style: { fontSize: 15, color: HD.muted, marginBottom: 10 } }, hwdLinhaArquivo(r) + ' — cópia exata do que foi afixado (não se edita).'),
          h('div', { style: { display: 'grid', gap: 10, maxWidth: 420 } },
            h(HdBtn, { label: '🖨️ Reimprimir', kind: 'primary', full: true, onClick: function () { hwdImprimir(); } }),
            h(HdBtn, { label: 'Voltar ao Arquivo', full: true, onClick: p.onVoltar }))),
        h('div', { style: { maxWidth: 520 } }, h(HdFolhaEscala, { c: c, imprimivel: true })));
    }

    function HdArquivo(p) {
      var L = useHwdLista('hwd_arquivo', 'impresso_em', false);
      var _q = React.useState(function () { return hwdLerPref('arquivo_q', ''); }), q = _q[0], setQ = _q[1];
      var _t = React.useState(function () { return hwdLerPref('arquivo_tipo', 'todos'); }), tipo = _t[0], setTipo = _t[1];
      var _a = React.useState(null), apagar = _a[0], setApagar = _a[1];
      var _s = React.useState(false), ocupado = _s[0], setOcupado = _s[1];
      var setQ2 = function (v) { setQ(v); hwdGravarPref('arquivo_q', v); };
      var setTipo2 = function (v) { setTipo(v); hwdGravarPref('arquivo_tipo', v); };
      if (L.rows === null) return h('div', { style: { padding: 20, color: HD.muted, fontSize: 17, fontWeight: 700 } }, 'A carregar…');
      var lista = L.rows.map(function (r) { return Object.assign({}, r, { _txt: hwdLinhaArquivo(r) + ' ' + ((r.conteudo && [r.conteudo.cabecalho, r.conteudo.linha, r.conteudo.texto_antes, r.conteudo.texto_depois].join(' ')) || '') }); });
      var vis = hwdFiltra(lista, q, tipo, ['titulo', '_txt']);
      var confirmaApagar = function () {
        var r = apagar; if (!r) return;
        setOcupado(true);
        hwdApagarLinha('hwd_arquivo', r.id, 'apagar do Arquivo').then(function (x) {
          setOcupado(false); setApagar(null);
          if (x.erro) { hwdFalha(p.notify, x, true); return; }
          p.notify('ok', 'Apagado do Arquivo.');
          L.recarrega();
        });
      };
      return h('div', null,
        L.erro ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + L.erro) : null,
        h('div', { style: { display: 'grid', gap: 10, marginBottom: 12 } },
          h('input', { type: 'text', value: q, autoComplete: 'off', placeholder: '🔍 Pesquisar no Arquivo', onChange: function (e) { setQ2(e.target.value); }, style: { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '10px 12px', fontSize: 17 } }),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, [{ v: 'todos', l: 'Todos' }].concat(HWD_TIPOS).map(function (t) {
            var on = tipo === t.v;
            return h('button', { key: t.v, type: 'button', onClick: function () { setTipo2(t.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          }))),
        L.rows.length === 0 && !L.erro ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '🗂️'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'O Arquivo está vazio'),
          h('div', { style: { fontSize: 15, color: HD.muted } }, 'Cada aviso que imprimires a partir de um modelo fica aqui, com as datas.')) : null,
        L.rows.length > 0 && vis.length === 0 ? h('div', { style: { color: HD.muted, fontSize: 16, padding: 12 } }, 'Nada corresponde à pesquisa.') : null,
        vis.map(function (r) {
          return h('div', { key: r.id, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 12, marginBottom: 10 } },
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
              h('div', { style: { fontSize: 19, fontWeight: 900, flex: 1, minWidth: 0, wordBreak: 'break-word' } }, r.titulo),
              h(HdChip, null, hwdTipoRotulo(r.tipo))),
            h('div', { style: { fontSize: 15, fontWeight: 700, color: HD.text, marginBottom: 10 } }, hwdLinhaArquivo(r)),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(HdBtn, { label: '👁️ Ver', small: true, onClick: function () { p.onVer(r, false); } }),
              h(HdBtn, { label: '🖨️ Reimprimir', kind: 'primary', small: true, onClick: function () { p.onVer(r, true); } }),
              h(HdBtn, { label: '🗑️ Apagar', kind: 'danger', small: true, onClick: function () { setApagar(r); } })));
        }),
        apagar ? h(HdModal, { titulo: 'Apagar do Arquivo?', texto: '«' + apagar.titulo + '» (' + hwdLinhaArquivo(apagar) + ') é o registo do que foi afixado. Depois de apagado não se recupera.' },
          h(HdBtn, { label: ocupado ? 'A apagar…' : '🗑️ Apagar', kind: 'danger', full: true, disabled: ocupado, onClick: confirmaApagar }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setApagar(null); } })) : null);
    }

    // ── FICHEIROS ──
    function HdFichForm(p) {
      var ini = p.inicial || {};
      var _f = React.useState(function () { return { titulo: ini.titulo || '', tipo: hwdTipoValido(ini.tipo) ? ini.tipo : 'outro', nota: ini.nota || '' }; });
      var f = _f[0], setF = _f[1];
      var _x = React.useState(null), file = _x[0], setFile = _x[1];
      var _e = React.useState(''), erroFich = _e[0], setErroFich = _e[1];
      var _t = React.useState(false), tentou = _t[0], setTentou = _t[1];
      var _d = React.useState(false), dlg = _d[0], setDlg = _d[1];
      var refGal = React.useRef(null), refCam = React.useRef(null);
      var upd = function (k, v) { setF(function (a) { var n = Object.assign({}, a); n[k] = v; return n; }); };
      var dirty = !!file || f.titulo !== (ini.titulo || '') || f.tipo !== (hwdTipoValido(ini.tipo) ? ini.tipo : 'outro') || f.nota !== (ini.nota || '');
      var escolheu = function (e) {
        var x = e.target.files && e.target.files[0];
        e.target.value = '';                                   // permite escolher o mesmo ficheiro outra vez
        if (!x) return;
        var v = hwdValidaFicheiro(x);
        if (!v.ok) { setErroFich(v.erro); setFile(null); return; }
        setErroFich(''); setFile(x);
        if (!String(f.titulo).trim()) upd('titulo', hwdTituloDoNome(x.name));
      };
      var vf = hwdValidaFicha(f);
      var precisaFicheiro = !p.editando && !file;
      var voltar = function () { if (dirty) setDlg(true); else p.onVoltar(); };
      var guardar = function () {
        setTentou(true);
        if (!vf.ok) return;
        if (precisaFicheiro) { setErroFich('Escolhe um ficheiro (PDF, Word ou foto).'); return; }
        p.onGuardar({ titulo: f.titulo, tipo: f.tipo, nota: f.nota }, file);
      };
      return h('div', null,
        h(HdTopo, { titulo: p.editando ? 'Editar ficheiro' : 'Novo ficheiro', onVoltar: voltar }),
        h('div', { style: { maxWidth: 640 } },
          h('div', { style: { marginBottom: 14 } },
            h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, p.editando ? 'Ficheiro atual' : 'Ficheiro'),
            p.editando ? h('div', { style: { fontSize: 15, fontWeight: 700, marginBottom: 8, wordBreak: 'break-word' } }, (ini.nome_original || 'ficheiro') + (ini.tamanho != null ? ' · ' + hwdTamanhoTxt(ini.tamanho) : '')) : null,
            file ? h('div', { style: { background: HD.okBg, color: HD.okText, border: '2px solid ' + HD.ok, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 8, wordBreak: 'break-word' } },
              (p.editando ? 'Novo ficheiro: ' : 'Escolhido: ') + file.name + ' · ' + hwdTamanhoTxt(file.size) + (hwdDeveComprimir(file) ? ' (a foto vai ser reduzida)' : '')) : null,
            h('div', { style: { display: 'grid', gap: 10 } },
              h(HdBtn, { label: file ? '📄 Escolher outro ficheiro' : (p.editando ? '📄 Trocar o ficheiro' : '📄 Escolher ficheiro (PDF, Word, foto)'), full: true, disabled: p.guardando, onClick: function () { if (refGal.current) refGal.current.click(); } }),
              h(HdBtn, { label: '📷 Tirar foto', full: true, disabled: p.guardando, onClick: function () { if (refCam.current) refCam.current.click(); } })),
            h('input', { ref: refGal, type: 'file', accept: HWD_FICH_ACEITA, autoComplete: 'off', onChange: escolheu, style: { display: 'none' }, 'aria-label': 'Escolher ficheiro' }),
            h('input', { ref: refCam, type: 'file', accept: 'image/*', capture: 'environment', autoComplete: 'off', onChange: escolheu, style: { display: 'none' }, 'aria-label': 'Tirar foto' }),
            h('div', { style: { fontSize: 13, color: HD.muted, marginTop: 6 } }, 'PDF, Word (.doc/.docx) ou foto (JPG/PNG), até 10 MB.'),
            erroFich ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginTop: 8 } }, '⚠️ ' + erroFich) : null),
          h(HdCampo, { label: 'Título', value: f.titulo, onChange: function (v) { upd('titulo', v); }, placeholder: 'ex.: Contrato de limpeza', erro: tentou && !String(f.titulo).trim() }),
          h('div', { style: { marginBottom: 14 } },
            h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Tipo'),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, HWD_TIPOS.map(function (t) {
              var on = f.tipo === t.v;
              return h('button', { key: t.v, type: 'button', onClick: function () { upd('tipo', t.v); }, 'aria-pressed': on, style: { minHeight: 48, padding: '8px 16px', borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
            }))),
          h(HdCampo, { label: 'Nota (opcional)', value: f.nota, onChange: function (v) { upd('nota', v); }, area: true, rows: 3 }),
          tentou && !vf.ok ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + vf.erro) : null,
          h('div', { style: { display: 'grid', gap: 10 } },
            h(HdBtn, { label: p.guardando ? 'A enviar…' : '✓ Guardar', kind: 'primary', full: true, disabled: p.guardando, onClick: guardar }),
            h(HdBtn, { label: 'Cancelar', full: true, disabled: p.guardando, onClick: voltar }))),
        dlg ? h(HdModal, { titulo: 'Tens alterações por guardar', texto: 'Se saíres agora, o que escolheste ou escreveste perde-se.' },
          h(HdBtn, { label: '✓ Guardar', kind: 'primary', full: true, onClick: function () { setDlg(false); guardar(); } }),
          h(HdBtn, { label: 'Descartar', kind: 'danger', full: true, onClick: function () { setDlg(false); p.onVoltar(); } }),
          h(HdBtn, { label: 'Continuar a editar', full: true, onClick: function () { setDlg(false); } })) : null);
    }

    function HdFicheiros(p) {
      var L = useHwdLista('hwd_ficheiros', 'criado_em', false);
      var _q = React.useState(function () { return hwdLerPref('ficheiros_q', ''); }), q = _q[0], setQ = _q[1];
      var _t = React.useState(function () { return hwdLerPref('ficheiros_tipo', 'todos'); }), tipo = _t[0], setTipo = _t[1];
      var _a = React.useState(null), apagar = _a[0], setApagar = _a[1];
      var _s = React.useState(false), ocupado = _s[0], setOcupado = _s[1];
      var _o = React.useState(null), abrindo = _o[0], setAbrindo = _o[1];
      var _l = React.useState(null), link = _l[0], setLink = _l[1];
      var setQ2 = function (v) { setQ(v); hwdGravarPref('ficheiros_q', v); };
      var setTipo2 = function (v) { setTipo(v); hwdGravarPref('ficheiros_tipo', v); };
      if (L.rows === null) return h('div', { style: { padding: 20, color: HD.muted, fontSize: 17, fontWeight: 700 } }, 'A carregar…');
      var vis = hwdFiltra(L.rows, q, tipo, ['titulo', 'nota', 'nome_original']);
      var abrir = function (r) {
        var modo = hwdModoAbrir(r.mime), w = null;
        if (modo === 'abrir') {
          try { w = window.open('', '_blank'); } catch (e) { console.warn('[hwdocs] não consegui abrir um separador:', e); w = null; }
        }
        setAbrindo(r.id);
        hwdAssinar(r.storage_path, modo === 'descarregar' ? (r.nome_original || r.titulo) : null).then(function (x) {
          setAbrindo(null);
          if (x.erro) { if (w) { try { w.close(); } catch (e) { console.warn('[hwdocs] fechar separador:', e); } } hwdFalha(p.notify, x, false); return; }
          if (modo === 'descarregar') { window.location.href = x.url; p.notify('ok', 'A descarregar «' + (r.nome_original || r.titulo) + '»…'); return; }
          if (w) { try { w.opener = null; } catch (e) { console.warn('[hwdocs] opener:', e); } w.location.href = x.url; return; }
          setLink({ url: x.url, titulo: r.titulo });                 // pop-up bloqueado: mostra um botão para tocar
        });
      };
      var confirmaApagar = function () {
        var r = apagar; if (!r) return;
        setOcupado(true);
        hwdApagarFicheiro(r).then(function (x) {
          setOcupado(false);
          if (x.erro) {
            setApagar(null);
            var quem = x.parte === 'ficheiro'
              ? 'NÃO apagado: falhou a remoção do ficheiro no armazenamento; a linha continua na lista.\n'
              : 'O ficheiro já foi apagado, mas falhou remover a linha da lista. Volta a apagar para acabar.\n';
            p.notify('error', quem + hwdTextoErro(x.op, x.erro, true));
            if (x.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', x.erro);
            L.recarrega();
            return;
          }
          setApagar(null); p.notify('ok', 'Ficheiro apagado.'); L.recarrega();
        });
      };
      return h('div', null,
        L.erro ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + L.erro) : null,
        h('div', { style: { display: 'grid', gap: 10, marginBottom: 12 } },
          h(HdBtn, { label: '+ Novo ficheiro', kind: 'primary', full: true, onClick: function () { p.onEditar(null, L.recarrega); } }),
          h('input', { type: 'text', value: q, autoComplete: 'off', placeholder: '🔍 Pesquisar ficheiros', onChange: function (e) { setQ2(e.target.value); }, style: { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '10px 12px', fontSize: 17 } }),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, [{ v: 'todos', l: 'Todos' }].concat(HWD_TIPOS).map(function (t) {
            var on = tipo === t.v;
            return h('button', { key: t.v, type: 'button', onClick: function () { setTipo2(t.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          }))),
        L.rows.length === 0 && !L.erro ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '📎'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'Ainda não tens ficheiros'),
          h('div', { style: { fontSize: 15, color: HD.muted } }, 'Guarda aqui PDF, Word ou fotos relacionados com o Hauswart (contratos, avisos já feitos…).')) : null,
        L.rows.length > 0 && vis.length === 0 ? h('div', { style: { color: HD.muted, fontSize: 16, padding: 12 } }, 'Nenhum ficheiro corresponde à pesquisa.') : null,
        vis.map(function (r) {
          var doc = hwdModoAbrir(r.mime) === 'descarregar';
          return h('div', { key: r.id, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 12, marginBottom: 10 } },
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
              h('div', { style: { fontSize: 19, fontWeight: 900, flex: 1, minWidth: 0, wordBreak: 'break-word' } }, r.titulo),
              h(HdChip, null, hwdTipoRotulo(r.tipo))),
            r.nota ? h('div', { style: { fontSize: 15, color: HD.text, marginBottom: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, r.nota) : null,
            h('div', { style: { fontSize: 13, color: HD.muted, marginBottom: 10, wordBreak: 'break-word' } }, [r.nome_original, r.tamanho != null ? hwdTamanhoTxt(r.tamanho) : '', r.criado_em ? hwdFmtTs(r.criado_em) : ''].filter(Boolean).join(' · ')),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(HdBtn, { label: abrindo === r.id ? 'A abrir…' : (doc ? '⬇️ Descarregar' : '📂 Abrir'), kind: 'primary', small: true, disabled: abrindo === r.id, onClick: function () { abrir(r); } }),
              h(HdBtn, { label: '✏️ Editar', small: true, onClick: function () { p.onEditar(r, L.recarrega); } }),
              h(HdBtn, { label: '🗑️ Apagar', kind: 'danger', small: true, onClick: function () { setApagar(r); } })));
        }),
        apagar ? h(HdModal, { titulo: 'Apagar este ficheiro?', texto: '«' + apagar.titulo + '» é apagado do armazenamento e da lista. Não se recupera.' },
          h(HdBtn, { label: ocupado ? 'A apagar…' : '🗑️ Apagar', kind: 'danger', full: true, disabled: ocupado, onClick: confirmaApagar }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setApagar(null); } })) : null,
        link ? h(HdModal, { titulo: link.titulo, texto: 'O navegador bloqueou a abertura automática. Toca para abrir:' },
          h('a', { href: link.url, target: '_blank', rel: 'noopener noreferrer', onClick: function () { setLink(null); }, style: { display: 'block', textAlign: 'center', background: '#fff', color: '#000', borderRadius: 12, padding: '14px 18px', fontSize: 18, fontWeight: 900, textDecoration: 'none', minHeight: 48 } }, '📂 Abrir ficheiro'),
          h(HdBtn, { label: 'Fechar', full: true, onClick: function () { setLink(null); } })) : null);
    }

    // ── App ──
    function HwdApp(props) {
      var _t = React.useState('modelos'), tab = _t[0], setTab = _t[1];
      var _v = React.useState({ nome: 'lista' }), view = _v[0], setView = _v[1];
      var _n = React.useState(null), aviso = _n[0], setAviso = _n[1];
      var _g = React.useState(false), guardando = _g[0], setGuardando = _g[1];
      var _ab = React.useState(null), modelosAbertos = _ab[0], setModelosAbertos = _ab[1];   // null = ainda não inicializado; {id: true} = abertos
      var timer = React.useRef(null);
      var notify = React.useCallback(function (tipo, texto) {
        setAviso({ tipo: tipo, texto: texto });
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(function () { setAviso(null); }, tipo === 'error' ? 12000 : 4000);
      }, []);
      React.useEffect(function () { return function () { if (timer.current) clearTimeout(timer.current); }; }, []);
      var perfil = props.profile;
      if (perfil && perfil.is_admin === false) {
        return h('div', { className: 'hwd-app', style: { padding: 16 } }, h('div', { style: { fontSize: 18, fontWeight: 800 } }, 'Os documentos são só para o administrador.'),
          h('div', { style: { marginTop: 12 } }, h(HdBtn, { label: '← Voltar', onClick: props.onBack })));
      }
      var voltarLista = function () { setView({ nome: 'lista' }); };
      var guardarModelo = function (dados) {
        var edit = view.modelo, recarrega = view.recarrega;
        setGuardando(true);
        var op = edit ? hwdAtualizar('hwd_modelos', edit.id, dados, 'guardar o modelo') : hwdInserir('hwd_modelos', dados, 'criar o modelo');
        op.then(function (r) {
          setGuardando(false);
          if (r.erro) { hwdFalha(notify, r, true); return; }
          notify('ok', edit ? 'Modelo atualizado.' : 'Modelo criado.');
          setModelosAbertos(hwdAposGuardar(r.row && r.row.id));       // o modelo criado/editado passa a ser o aberto
          if (recarrega) recarrega();
          voltarLista();
        });
      };
      var guardarFicheiro = function (dados, file) {
        var edit = view.row, recarrega = view.recarrega;
        setGuardando(true);
        var op = edit ? hwdAtualizarFicheiro(edit, dados, file) : hwdCriarFicheiro(dados, file);
        op.then(function (r) {
          setGuardando(false);
          if (r.erro) {
            if (r.validacao) { notify('error', r.erro.message); return; }
            var extra = r.sobra ? '\nO ficheiro enviado ficou no armazenamento: ' + r.sobra : '';
            notify('error', hwdTextoErro(r.op, r.erro, true) + extra);
            if (r.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', r.erro);
            return;
          }
          notify(r.antigoSobra ? 'error' : 'ok', r.antigoSobra ? 'Guardado, mas o ficheiro antigo ficou no armazenamento: ' + r.antigoSobra : (edit ? 'Ficheiro atualizado.' : 'Ficheiro guardado.'));
          if (recarrega) recarrega();
          voltarLista();
        });
      };
      var corpo;
      if (view.nome === 'ficheiro') corpo = h(HdFichForm, { key: (view.row && view.row.id) || 'novo', inicial: view.row || {}, editando: !!view.row, guardando: guardando, onGuardar: guardarFicheiro, onVoltar: voltarLista });
      else if (view.nome === 'editor') corpo = h(HdEditor, { key: (view.modelo && view.modelo.id) || 'novo', inicial: view.modelo || view.exemplo || {}, editando: !!view.modelo, guardando: guardando, onGuardar: guardarModelo, onVoltar: voltarLista });
      else if (view.nome === 'usar') corpo = h(HdUsar, { key: view.modelo.id, modelo: view.modelo, notify: notify, onVoltar: voltarLista, onImpresso: function () { /* o Arquivo recarrega ao abrir */ } });
      else if (view.nome === 'ver') corpo = h(HdVerArquivo, { key: view.row.id, row: view.row, auto: view.auto, onVoltar: voltarLista });
      else {
        var tabs = [{ id: 'modelos', l: '📝 Modelos' }, { id: 'arquivo', l: '🗂️ Arquivo' }, { id: 'ficheiros', l: '📎 Ficheiros' }];
        corpo = h('div', null,
          h(HdTopo, { titulo: '📁 Documentos', onVoltar: props.onBack }),
          h('div', { className: 'hwd-noprint', role: 'tablist', style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 } }, tabs.map(function (t) {
            var on = tab === t.id;
            return h('button', { key: t.id, type: 'button', role: 'tab', 'aria-selected': on, onClick: function () { setTab(t.id); }, style: { minHeight: 52, padding: '8px 6px', borderRadius: 12, fontSize: 15, fontWeight: 900, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          })),
          tab === 'modelos' ? h(HdModelos, { notify: notify, abertos: modelosAbertos, setAbertos: setModelosAbertos, onUsar: function (m) { setView({ nome: 'usar', modelo: m }); }, onEditar: function (m, ex, recarrega) { setView({ nome: 'editor', modelo: m, exemplo: ex, recarrega: recarrega }); } }) : null,
          tab === 'arquivo' ? h(HdArquivo, { notify: notify, onVer: function (r, auto) { setView({ nome: 'ver', row: r, auto: auto }); } }) : null,
          tab === 'ficheiros' ? h(HdFicheiros, { notify: notify, onEditar: function (r, recarrega) { setView({ nome: 'ficheiro', row: r, recarrega: recarrega }); } }) : null);
      }
      return h('div', { className: 'hwd-app' },
        h('style', null, HWD_CSS),
        h(HdAviso, { aviso: aviso, onFechar: function () { setAviso(null); } }),
        h('div', { className: 'hwd-wrap', style: { maxWidth: 1100, margin: '0 auto', padding: 12 } }, corpo));
    }

    window.HwdApp = HwdApp;

  } catch (e) {
    console.error('[hwdocs] erro ao carregar', e);
  }
})();
