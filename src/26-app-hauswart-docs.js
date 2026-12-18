// ── HAUSWART · DOCUMENTOS ────────────────────────────────────────────
// Pasta de documentos do Hauswart (só admin): Modelos | Arquivo | Ficheiros. Abre-se a partir do botão
// «📁 Documentos» do ecrã Início da Hauswart (src/13-app-hauswart.js só tem o estado, o botão e o render de HwdApp).
// Totalmente separada do resto: NÃO toca em faturas, preços, trabalhos, materiais, arquivo de faturas, nem escreve em hauswart_data.
// Tabelas hwd_modelos, hwd_arquivo e hwd_ficheiros + bucket privado hauswart-docs (sql/46_hauswart_docs.sql).
//   Modelos  — textos de avisos (Ferien, etc.) com a linha de datas «{VON}» / «{BIS}»; usar = escolher as datas e imprimir uma folha A4.
//   Arquivo  — cópia EXATA de cada aviso impresso (texto final + datas). Não se edita; reimprime-se sempre a cópia guardada.
//   Ficheiros — PDF, Word (.doc/.docx) e fotos (galeria ou câmara) no bucket privado; só o caminho fica na tabela (até 10 MB).
//   Digitalizar — scanner de papéis: várias fotos → UM PDF gerado no telemóvel (JS puro, sem bibliotecas) e gravado como um Ficheiro.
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
    // `nome` (opcional) = nome no Arquivo; sem ele vale o título do modelo (como antes)
    function hwdCopiaArquivo(modelo, von, bis, nome) {
      var v = hwdValidaDatas(von, bis);
      if (!v.ok) return { erro: v.erro };
      var c = hwdConteudoFolha(modelo, von, bis);
      if (!c.titulo) return { erro: 'O modelo não tem título.' };
      var titulo = c.titulo;
      if (nome !== undefined && nome !== null) {
        var vn = hwdValidaNomeArquivo(nome);
        if (!vn.ok) return { erro: vn.erro };
        titulo = String(nome).trim();
      }
      return { row: { modelo_id: (modelo && modelo.id) || null, titulo: titulo, tipo: c.tipo, conteudo: c, data_de: von, data_ate: bis } };
    }
    // Estação do ano pela data de início (aaaa-mm-dd): dez/jan/fev = Inverno, mar-mai = Primavera, jun-ago = Verão, set-nov = Outono.
    // O ano é o da própria data (dezembro conta para o inverno desse ano). '' se a data não serve.
    function hwdEstacao(iso) {
      if (!hwdDataValida(iso)) return '';
      var mes = Number(String(iso).slice(5, 7)), ano = String(iso).slice(0, 4);
      var nome = (mes === 12 || mes <= 2) ? 'Inverno' : (mes <= 5 ? 'Primavera' : (mes <= 8 ? 'Verão' : 'Outono'));
      return nome + ' ' + ano;
    }
    // Nome sugerido no Arquivo: «título · Estação ano» (só o título enquanto não há data de início).
    function hwdNomeSugerido(modelo, von) {
      var t = String((modelo && modelo.titulo) || '').trim(), e = hwdEstacao(von);
      return e ? t + ' · ' + e : t;
    }
    // Nome final: o que o utilizador escreveu (null = não mexeu → sugestão). Vazio → só o título do modelo (a base não aceita título vazio).
    function hwdNomeFinal(escrito, modelo, von) {
      if (escrito === null || escrito === undefined) return hwdNomeSugerido(modelo, von);
      var n = String(escrito).trim();
      return n || String((modelo && modelo.titulo) || '').trim();
    }
    function hwdValidaNomeArquivo(n) {
      var t = String(n == null ? '' : n).trim();
      if (!t) return { ok: false, erro: 'Escreve um nome.' };
      if (t.length > HWD_MAX.titulo) return { ok: false, erro: 'O nome é demasiado comprido (máx. ' + HWD_MAX.titulo + ' caracteres).' };
      return { ok: true, erro: '' };
    }
    // Do mais recente para o mais antigo (impresso_em; nos ficheiros arquivados, criado_em) e separado por ano: [{ ano:'2026', itens:[…] }]; sem data fica no fim.
    function hwdAgrupaPorAno(lista) {
      var ms = function (r) { var v = r && (r.impresso_em || r.criado_em); if (v === null || v === undefined || v === '') return null; var t = new Date(v).getTime(); return isNaN(t) ? null : t; };
      var ord = (lista || []).slice().sort(function (a, b) {
        var x = ms(a), y = ms(b);
        if (x === null && y === null) return 0; if (x === null) return 1; if (y === null) return -1; return y - x;
      });
      var grupos = [], atual = null;
      ord.forEach(function (r) {
        var t = ms(r), ano = t === null ? 'Sem data' : String(new Date(t).getFullYear());
        if (!atual || atual.ano !== ano) { atual = { ano: ano, itens: [] }; grupos.push(atual); }
        atual.itens.push(r);
      });
      return grupos;
    }
    // Texto pesquisável de uma linha do Arquivo: nome, datas (dd.mm.aaaa e aaaa-mm-dd) e quando foi impresso
    function hwdTextoPesquisaArquivo(r) {
      return [r && r.titulo, hwdLinhaArquivo(r), r && r.data_de, r && r.data_ate, r && r.impresso_em ? String(r.impresso_em).slice(0, 10) : ''].join(' ');
    }
    function hwdLinhaArquivo(row) {
      var de = hwdFmtData(row && row.data_de), ate = hwdFmtData(row && row.data_ate), imp = hwdFmtTs(row && row.impresso_em);
      return (de && ate ? de + ' a ' + ate : 'sem datas') + (imp ? ' · impresso a ' + imp : '');
    }
    function hwdExemploFerien() {
      return { titulo: 'Ferien', tipo: 'ferien', cabecalho: 'FERIEN', texto_antes: 'Der Hauswart ist abwesend', linha_datas: 'vom {VON} bis {BIS}', texto_depois: 'Dringende Fälle:\n' };
    }
    // Tamanhos de letra da folha A4: letras grandes; encolhe (até 50 %) se o texto não couber.
    // ── Marcadores de floco de neve: {FLOCO} (preto) e {FLOCO:azul} (azul forte). Só preto e azul: qualquer outra cor sai a preto. ──
    var HWD_AZUL = '#1565C0';
    var HWD_FLOCO_RE = /\{\s*FLOCO\s*(?::\s*([^}\s]*)\s*)?\}/gi;
    function hwdCorFloco(nome) { return String(nome || '').toLowerCase() === 'azul' ? 'azul' : 'preto'; }
    // Divide o texto em itens por ordem: { k:'t', partes:[{s:'texto'}|{f:'azul'|'preto'}] } (texto com flocos no meio) ou
    // { k:'solo', cores:[…] } (linha só com marcadores: sai grande e centrada). { tem:false } se não houver marcadores (nada muda).
    function hwdParseFlocos(txt) {
      var t = String(txt == null ? '' : txt);
      HWD_FLOCO_RE.lastIndex = 0;
      if (!HWD_FLOCO_RE.test(t)) return { tem: false, itens: [] };
      var itens = [], atual = null;
      t.split('\n').forEach(function (linha) {
        var partes = [], cores = [], ult = 0, m, re = new RegExp(HWD_FLOCO_RE.source, 'gi');
        while ((m = re.exec(linha)) !== null) {
          if (m.index > ult) partes.push({ s: linha.slice(ult, m.index) });
          partes.push({ f: hwdCorFloco(m[1]) }); cores.push(hwdCorFloco(m[1]));
          ult = m.index + m[0].length;
        }
        if (ult < linha.length) partes.push({ s: linha.slice(ult) });
        var soTexto = partes.filter(function (x) { return x.s !== undefined; }).map(function (x) { return x.s; }).join('');
        if (cores.length && !soTexto.trim()) { itens.push({ k: 'solo', cores: cores }); atual = null; return; }
        if (!atual) { atual = { k: 't', partes: [] }; itens.push(atual); }
        else atual.partes.push({ s: '\n' });
        partes.forEach(function (x) { atual.partes.push(x); });
      });
      return { tem: true, itens: itens };
    }
    // Texto para medir o layout: cada floco no meio de uma frase conta como 2 letras largas; as linhas só de flocos saem (têm altura própria).
    function hwdTextoMedido(txt) {
      var P = hwdParseFlocos(txt);
      if (!P.tem) return String(txt == null ? '' : txt);
      return P.itens.filter(function (i) { return i.k === 't'; }).map(function (i) {
        return i.partes.map(function (x) { return x.f ? 'MM' : x.s; }).join('');
      }).join('\n');
    }
    function hwdSolosFlocos(txt) { return hwdParseFlocos(txt).itens.filter(function (i) { return i.k === 'solo'; }); }
    // Tamanho (px) de cada floco numa linha só de flocos: cerca de 2× a letra do cabeçalho (`ref`), mas nunca mais do que cabe em fila na largura.
    var HWD_FLOCO_GAP = 0.18, HWD_FLOCO_MIN = 44;
    function hwdTamFlocoSolo(n, ref, largura) {
      n = Math.max(1, n | 0);
      var cabeFila = Math.floor(largura / (n + HWD_FLOCO_GAP * (n - 1)));
      var t = Math.min(Math.round(2 * ref), cabeFila);
      return Math.max(t, Math.min(HWD_FLOCO_MIN, cabeFila));
    }
    // Desenho (viewBox -50..50): 6 braços com 2 pares de ramos cada, traço grosso para sair nítido a preto e branco.
    function hwdCaminhoFloco() {
      var d = [], k, a, c, sn, f = function (n) { return n.toFixed(2); };
      for (k = 0; k < 6; k++) {
        a = k * Math.PI / 3; c = Math.cos(a); sn = Math.sin(a);
        d.push('M0 0L' + f(c * 44) + ' ' + f(sn * 44));                         // braço
        [[26, 11], [37, 7]].forEach(function (r) {                              // ramos: a 26 e a 37 do centro, abertos para os dois lados
          [1, -1].forEach(function (lado) {
            var bx = c * r[0], by = sn * r[0], ex = c * (r[0] + r[1] * 0.8) - sn * lado * r[1], ey = sn * (r[0] + r[1] * 0.8) + c * lado * r[1];
            d.push('M' + f(bx) + ' ' + f(by) + 'L' + f(ex) + ' ' + f(ey));
          });
        });
      }
      return d.join('');
    }
    var HWD_FLOCO_D = hwdCaminhoFloco();
    function hwdPickFs(txt, escalas, minimo) {
      var n = String(txt || '').length;
      for (var i = 0; i < escalas.length; i++) if (n <= escalas[i][0]) return escalas[i][1];
      return minimo;
    }
    function hwdLinhasTexto(txt, fs, larg, folha) {
      if (!txt) return 0;
      folha = folha || HWD_FOLHA;
      var cpl = Math.max(4, Math.floor((folha.w - 2 * folha.padX) / (fs * larg)));
      var n = 0;
      String(txt).split('\n').forEach(function (l) { n += Math.max(1, Math.ceil(l.length / cpl)); });
      return n;
    }
    // Nenhuma palavra se parte a meio: se a palavra mais comprida de um bloco não couber na largura da folha,
    // reduz-se a letra (até HWD_FS_MIN) e só então, como último recurso, se deixa partir (c.quebra[k]).
    var HWD_FS_MIN = 22;                   // mínimo legível (≈ 16,5 pt em A4)
    // Largura (px) do texto numa letra de 100 px, estimativa sem DOM (o navegador usa hwdMedirCanvas, que mede de verdade).
    function hwdMedirHeuristica(txt, peso, esp) {
      var t = String(txt || ''), w = 0, i, ch;
      var forte = peso >= 800;
      for (i = 0; i < t.length; i++) {
        ch = t.charAt(i);
        w += (ch !== ch.toLowerCase() || /[0-9]/.test(ch)) ? (forte ? 74 : 70) : (forte ? 60 : 55);
        w += 100 * (esp || 0);
      }
      return w;
    }
    function hwdMaiorPalavra(txt) {
      var maior = '';
      String(txt == null ? '' : txt).split(/\s+/).forEach(function (w) { if (w.length > maior.length) maior = w; });
      return maior;
    }
    function hwdLayoutFolha(c, folha, medir) {
      c = c || {}; folha = folha || HWD_FOLHA; medir = medir || hwdMedirHeuristica;
      var med = { cab: hwdTextoMedido(c.cabecalho), antes: hwdTextoMedido(c.texto_antes), linha: hwdTextoMedido(c.linha), depois: hwdTextoMedido(c.texto_depois) };   // sem marcadores = o próprio texto
      var blocos = [
        { k: 'cab', txt: c.cabecalho, med: med.cab, solos: hwdSolosFlocos(c.cabecalho), larg: 0.7, peso: 900, esp: 0.04, base: hwdPickFs(med.cab, [[8, 150], [14, 100], [24, 70]], 52) },
        { k: 'antes', txt: c.texto_antes, med: med.antes, solos: hwdSolosFlocos(c.texto_antes), larg: 0.56, peso: 700, esp: 0, base: hwdPickFs(med.antes, [[40, 56], [100, 44]], 34) },
        { k: 'linha', txt: c.linha, med: med.linha, solos: hwdSolosFlocos(c.linha), larg: 0.62, peso: 900, esp: 0, base: hwdPickFs(med.linha, [[40, 64], [90, 48]], 38) },
        { k: 'depois', txt: c.texto_depois, med: med.depois, solos: hwdSolosFlocos(c.texto_depois), larg: 0.56, peso: 600, esp: 0, base: hwdPickFs(med.depois, [[60, 46], [200, 36]], 28) }
      ].filter(function (b) { return String(b.txt || '').trim(); });
      var largura = folha.w - 2 * folha.padX, quebra = {};
      blocos.forEach(function (b) {
        var palavra = hwdMaiorPalavra(b.med), w100 = palavra ? medir(palavra, b.peso, b.esp) : 0;
        var cabe = w100 > 0 ? Math.floor(largura * 0.98 * 100 / w100) : b.base;
        b.minimo = Math.min(b.base, HWD_FS_MIN);
        if (cabe >= b.base) return;
        if (cabe >= HWD_FS_MIN) { b.base = cabe; b.minimo = Math.min(b.minimo, cabe); return; }
        b.base = Math.min(b.base, HWD_FS_MIN); b.minimo = b.base; quebra[b.k] = true;   // nem no mínimo cabe: só então pode partir
      });
      var gap = 40, disp = folha.h - 2 * folha.padY, fs = {}, cabe = false, f;
      var tam = function (b, fator) { return Math.max(b.minimo, Math.round(b.base * fator)); };
      var cabB = blocos.filter(function (b) { return b.k === 'cab'; })[0];
      // letra de referência dos flocos grandes (a do cabeçalho; sem cabeçalho, uma letra média)
      var refSimDe = function (fator) { return cabB ? tam(cabB, fator) : Math.max(HWD_FS_MIN, Math.round(70 * fator)); };
      for (f = 1; f >= 0.499; f -= 0.05) {
        var tot = gap * Math.max(0, blocos.length - 1), rs = refSimDe(f);
        blocos.forEach(function (b) {
          var s = tam(b, f); tot += hwdLinhasTexto(b.med, s, b.larg, folha) * s * 1.25;
          b.solos.forEach(function (so) { tot += hwdTamFlocoSolo(so.cores.length, rs, largura); });     // altura dos flocos grandes
        });
        if (tot <= disp) { cabe = true; break; }
      }
      if (!cabe) f = 0.5;
      blocos.forEach(function (b) { fs[b.k] = tam(b, f); });
      return { fs: fs, cabe: cabe, gap: gap, quebra: quebra, refSim: refSimDe(f), largura: largura };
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
    // Origem pelo prefixo do caminho (sem coluna nova): 'arquivo/' = carregado no Arquivo, 'digitalizado/' = digitalizado no Arquivo,
    // 'ficheiros/' (ou outro) = separador Ficheiros. Os ficheiros antigos ficam em 'ficheiros/' e mantêm-se lá.
    function hwdCaminhoFicheiro(id, nome, prefixo) { return (prefixo === 'arquivo' || prefixo === 'digitalizado' ? prefixo : 'ficheiros') + '/' + id + '/' + hwdNomeSeguro(nome); }
    function hwdPrefixoDe(row) {
      var c = String((row && row.storage_path) || '');
      return c.indexOf('arquivo/') === 0 ? 'arquivo' : (c.indexOf('digitalizado/') === 0 ? 'digitalizado' : 'ficheiros');
    }
    function hwdEArquivado(row) { return !!row && hwdPrefixoDe(row) !== 'ficheiros'; }       // vive no separador Arquivo
    // 'impresso' (linha de hwd_arquivo) | 'digitalizado' | 'carregado' | '' (ficheiro do separador Ficheiros)
    function hwdOrigem(row) {
      if (!row) return '';
      if (row.storage_path === undefined && row.conteudo !== undefined) return 'impresso';
      var pf = hwdPrefixoDe(row);
      return pf === 'digitalizado' ? 'digitalizado' : (pf === 'arquivo' ? 'carregado' : '');
    }
    var HWD_ORIGENS = [{ v: 'todos', l: 'Todos', i: '' }, { v: 'impresso', l: 'Impressos', i: '🖨️' }, { v: 'digitalizado', l: 'Digitalizados', i: '📷' }, { v: 'carregado', l: 'Carregados', i: '📎' }];
    function hwdIconeOrigem(o) { for (var i = 0; i < HWD_ORIGENS.length; i++) if (HWD_ORIGENS[i].v === o) return HWD_ORIGENS[i].i; return '📎'; }
    function hwdContaOrigens(lista) {
      var c = { todos: 0, impresso: 0, digitalizado: 0, carregado: 0 };
      (lista || []).forEach(function (r) { c.todos++; if (c[r._o] !== undefined) c[r._o]++; });
      return c;
    }
    function hwdFiltraOrigem(lista, origem) {
      return (lista || []).filter(function (r) { return !origem || origem === 'todos' || r._o === origem; });
    }
    // Ficheiros largados: valida cada um (tipo, tamanho). { validos:[File], erros:[texto] } — a ordem de chegada mantém-se.
    function hwdPreparaSoltos(lista) {
      var validos = [], erros = [];
      Array.prototype.slice.call(lista || []).forEach(function (f) {
        var v = hwdValidaFicheiro(f);
        if (v.ok) validos.push(f); else erros.push('«' + ((f && f.name) || 'ficheiro') + '»: ' + v.erro);
      });
      return { validos: validos, erros: erros };
    }
    // O arrasto só interessa se trouxer ficheiros (texto/links arrastados não ativam a caixa).
    function hwdArrastoTemFicheiros(dt) {
      if (!dt) return false;
      var t = dt.types; if (!t) return false;
      for (var i = 0; i < t.length; i++) if (t[i] === 'Files') return true;
      return false;
    }
    function hwdMsDe(ts) { var t = new Date(ts).getTime(); return isNaN(t) ? 0 : t; }
    // Arquivo = avisos impressos + ficheiros arquivados, do mais recente para o mais antigo.
    function hwdArquivoJunto(avisos, ficheiros) {
      var a = (avisos || []).map(function (r) { return Object.assign({}, r, { _k: 'aviso', _o: 'impresso', _ts: hwdMsDe(r.impresso_em) }); });
      var f = (ficheiros || []).filter(hwdEArquivado).map(function (r) { return Object.assign({}, r, { _k: 'ficheiro', _o: hwdOrigem(r), _ts: hwdMsDe(r.criado_em) }); });
      return a.concat(f).sort(function (x, y) { return y._ts - x._ts; });
    }
    function hwdLinhaFicheiroArquivado(r) {
      return [r.nome_original, r.tamanho != null ? hwdTamanhoTxt(r.tamanho) : '', r.criado_em ? (hwdOrigem(r) === 'digitalizado' ? 'digitalizado a ' : 'carregado a ') + hwdFmtTs(r.criado_em) : ''].filter(Boolean).join(' · ');
    }
    // Que pré-visualização dar: 'pdf' | 'imagem' | 'docx' | 'doc' (Word antigo, sem suporte) | ''
    function hwdTipoPreview(mime) {
      var m = String(mime || '').toLowerCase();
      if (m === 'application/pdf') return 'pdf';
      if (/^image\/(jpeg|png)$/.test(m)) return 'imagem';
      if (m === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
      if (m === 'application/msword') return 'doc';
      return '';
    }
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

    // ── Scanner (Digitalizar → PDF): lista de páginas, filtros de imagem e gerador de PDF em JS puro ──
    var HWD_SCAN_MAX = 20;                 // páginas por documento
    var HWD_SCAN_LADO = 1800;              // lado maior de cada página em memória (a foto original larga-se logo)
    var HWD_SCAN_MINI = 520;               // lado maior das miniaturas
    var HWD_SCAN_FILTROS = [{ v: 'cor', l: 'Cor' }, { v: 'cinza', l: 'Cinza' }, { v: 'doc', l: 'Documento' }];
    var HWD_SCAN_PASSOS = [[0.72, 1], [0.6, 0.85], [0.5, 0.7], [0.4, 0.6]];   // [qualidade JPEG, escala] por ordem
    var HWD_PDF_LIMITE = 10400000;         // um pouco abaixo dos 10 MB do bucket
    function hwdScanTituloPadrao(d) {
      d = d || new Date();
      return 'Digitalização ' + hwdPad(d.getDate()) + '.' + hwdPad(d.getMonth() + 1) + '.' + d.getFullYear();
    }
    function hwdScanNomeFicheiro(titulo) {
      var base = String(titulo == null ? '' : titulo).trim() || 'Digitalização';
      return hwdNomeSeguro(base + '.pdf');
    }
    function hwdScanAdicionar(paginas, novas, max) {
      max = max || HWD_SCAN_MAX;
      var livre = Math.max(0, max - paginas.length);
      return { paginas: paginas.concat(novas.slice(0, livre)), ignoradas: Math.max(0, novas.length - livre) };
    }
    function hwdScanMover(paginas, i, dir) {
      var j = i + dir;
      if (i < 0 || j < 0 || i >= paginas.length || j >= paginas.length) return paginas;
      var c = paginas.slice(), t = c[i]; c[i] = c[j]; c[j] = t;
      return c;
    }
    function hwdScanRodar(paginas, i) {
      if (i < 0 || i >= paginas.length) return paginas;
      var c = paginas.slice(); c[i] = Object.assign({}, c[i], { rot: ((c[i].rot || 0) + 90) % 360 });
      return c;
    }
    function hwdScanFiltroUma(paginas, i, f) {
      if (i < 0 || i >= paginas.length) return paginas;
      var c = paginas.slice(); c[i] = Object.assign({}, c[i], { filtro: f });
      return c;
    }
    function hwdScanFiltroTodas(paginas, f) {
      return paginas.map(function (p) { return Object.assign({}, p, { filtro: f }); });
    }
    function hwdScanApagar(paginas, i) {
      if (i < 0 || i >= paginas.length) return { paginas: paginas, apagada: null, indice: -1 };
      return { paginas: paginas.slice(0, i).concat(paginas.slice(i + 1)), apagada: paginas[i], indice: i };
    }
    function hwdScanDesfazer(paginas, apagada, indice) {
      if (!apagada || paginas.length >= HWD_SCAN_MAX) return paginas;
      var k = Math.max(0, Math.min(indice, paginas.length));
      return paginas.slice(0, k).concat([apagada], paginas.slice(k));
    }
    // dimensões da página depois de rodar
    function hwdScanDimensoes(p) {
      var r = (p.rot || 0) % 180 === 90;
      return { w: r ? p.bh : p.bw, h: r ? p.bw : p.bh };
    }
    // Filtro Cinza: luminância
    function hwdFiltroCinza(d) {
      for (var i = 0; i < d.length; i += 4) {
        var g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        d[i] = d[i + 1] = d[i + 2] = g;
      }
    }
    // Filtro Documento (preto e branco): cinzento → correção do fundo local (tira sombras e luz desigual) →
    // esticar os níveis pelos percentis 2 %/98 % → curva suave (texto escuro, fundo branco, bordos suaves). d = RGBA.
    function hwdFiltroDocumento(d, w, h) {
      var n = w * h, gray = new Uint8Array(n), i, x, y;
      for (i = 0; i < n; i++) gray[i] = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
      // 1) fundo local: percentil 85 de cada bloco (o papel é a maioria dos pixels), suavizado
      var B = Math.max(8, Math.round(Math.min(w, h) / 32)), bw = Math.ceil(w / B), bh = Math.ceil(h / B), bg = new Float32Array(bw * bh), by, bx;
      for (by = 0; by < bh; by++) {
        for (bx = 0; bx < bw; bx++) {
          var cnt = new Uint32Array(256), tot = 0, x0 = bx * B, y0 = by * B, x1 = Math.min(w, x0 + B), y1 = Math.min(h, y0 + B);
          for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) { cnt[gray[y * w + x]]++; tot++; }
          var alvo = tot * 0.85, acc = 0, v = 0;
          for (v = 0; v < 256; v++) { acc += cnt[v]; if (acc >= alvo) break; }
          bg[by * bw + bx] = Math.min(255, v);
        }
      }
      for (var passo = 0; passo < 2; passo++) {
        var tmp = new Float32Array(bg.length);
        for (by = 0; by < bh; by++) for (bx = 0; bx < bw; bx++) {
          var s = 0, c = 0;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
            var yy = by + dy, xx = bx + dx;
            if (yy >= 0 && yy < bh && xx >= 0 && xx < bw) { s += bg[yy * bw + xx]; c++; }
          }
          tmp[by * bw + bx] = s / c;
        }
        bg = tmp;
      }
      var norm = new Uint8Array(n), hist = new Uint32Array(256);
      for (y = 0; y < h; y++) {
        var fy = Math.max(0, Math.min(bh - 1, (y + 0.5) / B - 0.5)), y0i = Math.floor(fy), y1i = Math.min(bh - 1, y0i + 1), ty = fy - y0i;
        for (x = 0; x < w; x++) {
          var fx = Math.max(0, Math.min(bw - 1, (x + 0.5) / B - 0.5)), x0i = Math.floor(fx), x1i = Math.min(bw - 1, x0i + 1), tx = fx - x0i;
          var b = (bg[y0i * bw + x0i] * (1 - tx) + bg[y0i * bw + x1i] * tx) * (1 - ty) + (bg[y1i * bw + x0i] * (1 - tx) + bg[y1i * bw + x1i] * tx) * ty;
          var val = Math.min(255, Math.round(gray[y * w + x] * 255 / Math.max(b, 40)));
          norm[y * w + x] = val; hist[val]++;
        }
      }
      // 2) percentis 2 % e 98 %
      var a2 = n * 0.02, a98 = n * 0.98, ac = 0, lo = 0, hi = 255;
      for (i = 0; i < 256; i++) { ac += hist[i]; if (ac >= a2) { lo = i; break; } }
      ac = 0;
      for (i = 0; i < 256; i++) { ac += hist[i]; if (ac >= a98) { hi = i; break; } }
      if (hi - lo < 50) lo = Math.max(0, hi - 50);          // página quase uniforme: não amplificar ruído
      var range = Math.max(1, hi - lo);
      // 3) curva suave (smoothstep entre 25 % e 65 % do intervalo)
      var lut = new Uint8Array(256);
      for (i = 0; i < 256; i++) {
        var t = Math.max(0, Math.min(1, (i - lo) / range)), u = Math.max(0, Math.min(1, (t - 0.25) / 0.4));
        lut[i] = Math.round(255 * u * u * (3 - 2 * u));
      }
      for (i = 0; i < n; i++) { var o = lut[norm[i]]; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = o; }
    }
    function hwdAplicaFiltro(d, w, h, filtro) {
      if (filtro === 'cinza') hwdFiltroCinza(d);
      else if (filtro === 'doc') hwdFiltroDocumento(d, w, h);
    }
    // ── Gerador de PDF mínimo (sem bibliotecas): cada página = uma imagem JPEG (DCTDecode) numa página A4 ──
    function hwdAscii(s) {
      var b = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255;
      return b;
    }
    function hwdPdfNum(n) { return (Math.round(n * 100) / 100).toFixed(2); }
    // A4 (595×842 pt) vertical ou horizontal conforme a proporção da imagem; imagem ajustada com margem de 18 pt
    function hwdPdfGeometria(w, h) {
      var hor = w > h, W = hor ? 842 : 595, H = hor ? 595 : 842, m = 18, s = Math.min((W - 2 * m) / w, (H - 2 * m) / h);
      var dw = w * s, dh = h * s;
      return { W: W, H: H, dw: dw, dh: dh, x: (W - dw) / 2, y: (H - dh) / 2 };
    }
    // paginas: [{ jpeg: Uint8Array, w, h }] → Uint8Array com o PDF. Lança Error se os dados não servirem.
    function hwdPdfConstruir(paginas) {
      if (!paginas || !paginas.length) throw new Error('PDF sem páginas.');
      var partes = [], offs = [], len = 0, n = paginas.length, total = 2 + 3 * n, i;
      var pr = function (x) { var u = typeof x === 'string' ? hwdAscii(x) : x; partes.push(u); len += u.length; };
      var obj = function (num, corpo) { offs[num] = len; pr(num + ' 0 obj\n' + corpo + '\nendobj\n'); };
      pr('%PDF-1.4\n'); pr(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
      var kids = [];
      for (i = 0; i < n; i++) kids.push((3 + 3 * i) + ' 0 R');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
      for (i = 0; i < n; i++) {
        var p = paginas[i], jp = p && p.jpeg;
        if (!jp || jp.length < 4 || jp[0] !== 0xFF || jp[1] !== 0xD8) throw new Error('A página ' + (i + 1) + ' não tem uma imagem JPEG válida.');
        if (!(p.w > 0 && p.h > 0) || p.w !== Math.floor(p.w) || p.h !== Math.floor(p.h)) throw new Error('A página ' + (i + 1) + ' tem dimensões inválidas.');
        var g = hwdPdfGeometria(p.w, p.h), base = 3 + 3 * i;
        var conteudo = 'q ' + hwdPdfNum(g.dw) + ' 0 0 ' + hwdPdfNum(g.dh) + ' ' + hwdPdfNum(g.x) + ' ' + hwdPdfNum(g.y) + ' cm\n/Im0 Do\nQ\n';
        obj(base, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + g.W + ' ' + g.H + '] /Resources << /XObject << /Im0 ' + (base + 2) + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + (base + 1) + ' 0 R >>');
        obj(base + 1, '<< /Length ' + conteudo.length + ' >>\nstream\n' + conteudo + 'endstream');
        offs[base + 2] = len;
        pr((base + 2) + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jp.length + ' >>\nstream\n');
        pr(jp);
        pr('\nendstream\nendobj\n');
      }
      var xref = len, pad10 = function (v) { var s = String(v); while (s.length < 10) s = '0' + s; return s; };
      pr('xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n');
      for (i = 1; i <= total; i++) pr(pad10(offs[i]) + ' 00000 n \n');
      pr('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      var out = new Uint8Array(len), pos = 0;
      for (i = 0; i < partes.length; i++) { out.set(partes[i], pos); pos += partes[i].length; }
      return out;
    }
    // Gera o PDF; se passar do limite, baixa a qualidade/resolução por passos. render(pagina, qualidade, escala) → Promise<{jpeg,w,h}>.
    // Devolve { bytes, passo } ou { erro } (mensagem clara a pedir para tirar páginas).
    function hwdScanGerarPdf(paginas, render, limite, progresso) {
      limite = limite || HWD_PDF_LIMITE;
      var passo = 0;
      var tenta = function () {
        var p = HWD_SCAN_PASSOS[passo], out = [], i = 0;
        var seguinte = function () {
          if (i >= paginas.length) {
            var bytes = hwdPdfConstruir(out);
            if (bytes.length <= limite) return Promise.resolve({ bytes: bytes, passo: passo, qualidade: p[0], escala: p[1] });
            passo++;
            if (passo >= HWD_SCAN_PASSOS.length) return Promise.resolve({ erro: 'O PDF ficou com ' + hwdTamanhoTxt(bytes.length) + ', acima do máximo de 10 MB, mesmo com a qualidade reduzida. Tira algumas páginas e tenta outra vez.', tamanho: bytes.length });
            return tenta();
          }
          if (progresso) progresso(i + 1, paginas.length, passo);
          return render(paginas[i], p[0], p[1]).then(function (r) { out.push(r); i++; return seguinte(); });
        };
        return seguinte();
      };
      return tenta();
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
    function hwdCriarFicheiro(ficha, file, destino) {
      var v = hwdValidaFicheiro(file); if (!v.ok) return Promise.resolve({ erro: { message: v.erro }, op: 'validar o ficheiro', validacao: true });
      var f = hwdValidaFicha(ficha); if (!f.ok) return Promise.resolve({ erro: { message: f.erro }, op: 'validar os dados', validacao: true });
      return hwdComprimirImagem(file).then(function (c) {
        if (c.blob.size > HWD_FICH_MAX) return { erro: { message: 'O ficheiro tem mais de 10 MB (' + hwdTamanhoTxt(c.blob.size) + '); o máximo é 10 MB.' }, op: 'validar o ficheiro', validacao: true };
        var caminho = hwdCaminhoFicheiro(hwdNovoId(), c.nome, destino);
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
        var novo = hwdCaminhoFicheiro(hwdNovoId(), c.nome, hwdPrefixoDe(row));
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
    // ── Scanner: fotos reduzidas em canvas, sempre em memória (nada em localStorage) ──
    function hwdScanBlobBytes(blob) {
      if (blob.arrayBuffer) return blob.arrayBuffer().then(function (b) { return new Uint8Array(b); });
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () { resolve(new Uint8Array(fr.result)); };
        fr.onerror = function () { reject(fr.error || new Error('Não consegui ler a imagem.')); };
        fr.readAsArrayBuffer(blob);
      });
    }
    // Descodifica uma foto/blob. `libertar()` larga o bitmap e o ObjectURL.
    function hwdScanDecodificar(blob) {
      if (typeof createImageBitmap === 'function') {
        return createImageBitmap(blob, { imageOrientation: 'from-image' }).then(function (bm) {
          return { src: bm, w: bm.width, h: bm.height, libertar: function () { if (bm.close) bm.close(); } };
        });
      }
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(blob), im = new Image();
        im.onload = function () { resolve({ src: im, w: im.naturalWidth, h: im.naturalHeight, libertar: function () { URL.revokeObjectURL(url); im.src = ''; } }); };
        im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Não consegui ler a imagem (formato não suportado?).')); };
        im.src = url;
      });
    }
    function hwdScanCanvasParaBlob(cv, qualidade) {
      return new Promise(function (resolve, reject) {
        cv.toBlob(function (b) {
          cv.width = 0; cv.height = 0;                                  // liberta a memória do canvas
          if (b) resolve(b); else reject(new Error('Não consegui gerar a imagem.'));
        }, 'image/jpeg', qualidade);
      });
    }
    // Foto escolhida → JPEG com o lado maior ≤ 1800 px; o original larga-se logo (fotos de 12 MP não ficam em memória).
    function hwdScanReduzir(file) {
      return hwdScanDecodificar(file).then(function (im) {
        var d = hwdLadoReduzido(im.w, im.h, HWD_SCAN_LADO), cv = document.createElement('canvas');
        cv.width = d.w; cv.height = d.h;
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, d.w, d.h); cx.drawImage(im.src, 0, 0, d.w, d.h);
        im.libertar();
        return hwdScanCanvasParaBlob(cv, 0.9).then(function (blob) { return { blob: blob, w: d.w, h: d.h }; });
      });
    }
    // Página → canvas (rodada e com o filtro aplicado a partir da imagem reduzida: nunca estraga o original em memória)
    function hwdScanDesenhar(pag, lado) {
      return hwdScanDecodificar(pag.base).then(function (im) {
        var rot = (pag.rot || 0) % 360, troca = rot % 180 === 90, rw = troca ? im.h : im.w, rh = troca ? im.w : im.h;
        var s = Math.min(1, lado / Math.max(rw, rh)), cw = Math.max(1, Math.round(rw * s)), ch = Math.max(1, Math.round(rh * s));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch);
        cx.translate(cw / 2, ch / 2); cx.rotate(rot * Math.PI / 180);
        cx.drawImage(im.src, -(im.w * s) / 2, -(im.h * s) / 2, im.w * s, im.h * s);
        im.libertar();
        if (pag.filtro === 'cinza' || pag.filtro === 'doc') {
          var id = cx.getImageData(0, 0, cw, ch);
          hwdAplicaFiltro(id.data, cw, ch, pag.filtro);
          cx.setTransform(1, 0, 0, 1, 0, 0); cx.putImageData(id, 0, 0);
        }
        return cv;
      });
    }
    function hwdScanMiniatura(pag) {
      return hwdScanDesenhar(pag, HWD_SCAN_MINI).then(function (cv) {
        return hwdScanCanvasParaBlob(cv, 0.8);
      }).then(function (b) { return URL.createObjectURL(b); });
    }
    // render() para hwdScanGerarPdf: JPEG da página à qualidade/escala pedidas
    function hwdScanRenderPdf(pag, qualidade, escala) {
      return hwdScanDesenhar(pag, Math.round(HWD_SCAN_LADO * escala)).then(function (cv) {
        var w = cv.width, h = cv.height;
        return hwdScanCanvasParaBlob(cv, qualidade).then(function (b) {
          return hwdScanBlobBytes(b).then(function (bytes) { return { jpeg: bytes, w: w, h: h }; });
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
      '.hwd-fgrid{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}' +
      '.hwd-pvbox{height:360px}' +
      '.hwd-pvbox.hwd-g{height:70vh;min-height:360px}' +
      '.hwd-pvvazio{display:none}' +
      '@media(min-width:900px){' +
      '.hwd-fgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"a b" "c b";grid-template-rows:auto 1fr;align-items:start}' +
      '.hwd-fa{grid-area:a}.hwd-fc{grid-area:c}.hwd-fb{grid-area:b;position:sticky;top:8px}' +
      '.hwd-pvbox{height:calc(100vh - 170px);min-height:420px}' +
      '.hwd-pvbox.hwd-g{height:calc(100vh - 250px);min-height:420px}' +
      '.hwd-pvvazio{display:flex}' +
      '}' +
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
        h('div', { role: 'dialog', 'aria-modal': 'true', style: { background: HD.surface, color: HD.text, width: '100%', maxWidth: 440, maxHeight: '92vh', overflowY: 'auto', borderRadius: 16, border: '2px solid ' + HD.borderStrong, padding: 18 } },
          h('div', { style: { fontSize: 20, fontWeight: 900, marginBottom: 8 } }, p.titulo),
          p.texto ? h('div', { style: { fontSize: 16, color: HD.muted, marginBottom: 14, whiteSpace: 'pre-wrap' } }, p.texto) : null,
          h('div', { style: { display: 'grid', gap: 10 } }, p.children)));
    }

    // Medir o texto com o tipo de letra real da folha (canvas 2D); se falhar, estimativa.
    var hwdCtxMedir = null;
    function hwdMedirCanvas(txt, peso, esp) {
      try {
        if (!hwdCtxMedir) hwdCtxMedir = document.createElement('canvas').getContext('2d');
        hwdCtxMedir.font = peso + ' 100px Arial, Helvetica, sans-serif';
        return hwdCtxMedir.measureText(String(txt)).width + String(txt).length * 100 * (esp || 0);
      } catch (e) {
        console.warn('[hwdocs] medir o texto (uso uma estimativa):', e);
        return hwdMedirHeuristica(txt, peso, esp);
      }
    }
    function hwdLayoutNavegador(c) { return hwdLayoutFolha(c, HWD_FOLHA, hwdMedirCanvas); }

    // ── Folha A4 (preto sobre branco, letras grandes, cabe numa folha) ──
    // Floco de neve em SVG vetorial (nítido a imprimir). `cor` = 'azul' | 'preto'; sem outras cores. Em preto e branco o azul sai cinzento escuro.
    // print-color-adjust: exact garante que o azul sai MESMO na impressão (o navegador não o troca por cinzento por poupar tinta).
    function HdFloco(p) {
      var cor = p.cor === 'azul' ? HWD_AZUL : '#000000';
      return h('svg', { viewBox: '-50 -50 100 100', width: p.tam, height: p.tam, role: 'img', 'aria-label': 'Floco de neve', 'data-floco': p.cor === 'azul' ? 'azul' : 'preto', style: Object.assign({ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }, p.estilo) },
        h('path', { d: HWD_FLOCO_D, fill: 'none', stroke: cor, strokeWidth: 7, strokeLinecap: 'round', strokeLinejoin: 'round' }));
    }
    function HdFolha(p) {
      var c = p.c || {}, L = hwdLayoutNavegador(c);
      var bloco = function (txt, fs, peso, k, extra) {
        if (!String(txt || '').trim()) return null;
        var P = hwdParseFlocos(txt);
        if (P.tem) {
          // com marcadores: linhas só de flocos = fila grande centrada; flocos no meio do texto = do tamanho da letra
          var nos = P.itens.map(function (it, i) {
            if (it.k === 'solo') {
              var t = hwdTamFlocoSolo(it.cores.length, L.refSim, L.largura);
              return h('div', { key: i, 'data-floco-solo': it.cores.length, style: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: Math.round(t * HWD_FLOCO_GAP), width: '100%', lineHeight: 0, height: t } },
                it.cores.map(function (cor, j) { return h(HdFloco, { key: j, cor: cor, tam: t, estilo: { display: 'block', flexShrink: 0 } }); }));
            }
            return h('div', { key: i, style: { whiteSpace: 'pre-wrap' } }, it.partes.map(function (x, j) {
              return x.f ? h(HdFloco, { key: j, cor: x.f, tam: fs, estilo: { display: 'inline-block', width: '1em', height: '1em', verticalAlign: '-0.14em' } }) : x.s;
            }));
          });
          return h('div', { 'data-bloco': k, style: Object.assign({ fontSize: fs, fontWeight: peso, lineHeight: 1.25, width: '100%', wordBreak: 'normal', overflowWrap: L.quebra[k] ? 'anywhere' : 'normal', hyphens: 'manual', marginTop: 0 }, extra || {}) }, nos);
        }
        // palavras inteiras: só parte uma palavra (overflow-wrap) se nem no tamanho mínimo ela couber
        return h('div', { 'data-bloco': k, style: Object.assign({ fontSize: fs, fontWeight: peso, lineHeight: 1.25, width: '100%', wordBreak: 'normal', overflowWrap: L.quebra[k] ? 'anywhere' : 'normal', hyphens: 'manual', whiteSpace: 'pre-wrap', marginTop: 0 }, extra || {}) }, txt);
      };
      var partes = [
        bloco(c.cabecalho, L.fs.cab, 900, 'cab', { letterSpacing: '0.04em', lineHeight: 1.05 }),
        bloco(c.texto_antes, L.fs.antes, 700, 'antes'),
        bloco(c.linha, L.fs.linha, 900, 'linha'),
        bloco(c.texto_depois, L.fs.depois, 600, 'depois')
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
      var lay = hwdLayoutNavegador(prev);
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
            h('div', { 'data-dica-floco': '1', style: { fontSize: 13, color: HD.muted, marginTop: -6, marginBottom: 14 } }, 'Podes escrever {FLOCO} (preto) ou {FLOCO:azul} para pôr um floco de neve'),
            tentou && !val.ok ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + val.erro) : null,
            val.avisos.map(function (a, i) { return h('div', { key: i, style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ ' + a); }),
            !lay.cabe ? h('div', { style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ O texto é muito comprido: pode não caber numa folha A4.') : null,
            Object.keys(lay.quebra).length ? h('div', { style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ Há uma palavra tão comprida que, mesmo com a letra pequena, não cabe na largura da folha: vai ser partida.') : null,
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
      var _nm = React.useState(null), nomeEsc = _nm[0], setNomeEsc = _nm[1];     // null = ainda não mexeu: acompanha a sugestão
      var trava = React.useRef(false);
      var sugerido = hwdNomeSugerido(m, von);
      var nomeCampo = nomeEsc === null ? sugerido : nomeEsc;
      var val = hwdValidaDatas(von, bis);
      var conteudo = hwdConteudoFolha(m, von, bis);
      conteudo.linha = hwdTrocaDatas(hwdNormModelo(m).linha_datas, hwdFmtData(von) || HWD_PH_DATA, hwdFmtData(bis) || HWD_PH_DATA);
      var lay = hwdLayoutNavegador(conteudo);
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
        var cp = hwdCopiaArquivo(m, von, bis, hwdNomeFinal(nomeEsc, m, von));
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
            Object.keys(lay.quebra).length ? h('div', { style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 700, marginBottom: 10 } }, '⚠️ Há uma palavra tão comprida que, mesmo com a letra pequena, não cabe na largura da folha: vai ser partida.') : null,
            h(HdCampo, { label: 'Nome no Arquivo (opcional)', value: nomeCampo, onChange: function (v) { setNomeEsc(v); }, placeholder: m.titulo, dica: 'Serve para distinguir avisos com o mesmo título. Se o apagares, fica só «' + m.titulo + '».' }),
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
      var LF = useHwdLista('hwd_ficheiros', 'criado_em', false);      // os ficheiros arquivados (caminho 'arquivo/…') aparecem junto dos avisos
      var recarregaTudo = React.useCallback(function () { return Promise.all([L.recarrega(), LF.recarrega()]); }, [L.recarrega, LF.recarrega]);
      var ac = useHwdFichAcoes(p.notify, recarregaTudo);
      var _q = React.useState(function () { return hwdLerPref('arquivo_q', ''); }), q = _q[0], setQ = _q[1];
      var _t = React.useState(function () { return hwdLerPref('arquivo_tipo', 'todos'); }), tipo = _t[0], setTipo = _t[1];
      var _a = React.useState(null), apagar = _a[0], setApagar = _a[1];
      var _s = React.useState(false), ocupado = _s[0], setOcupado = _s[1];
      var _rn = React.useState(null), renomear = _rn[0], setRenomear = _rn[1];       // { row, nome, erro }
      var _og = React.useState(function () { return hwdLerPref('arquivo_origem', 'todos'); }), origem = _og[0], setOrigem = _og[1];
      var setOrigem2 = function (v) { setOrigem(v); hwdGravarPref('arquivo_origem', v); };
      var setQ2 = function (v) { setQ(v); hwdGravarPref('arquivo_q', v); };
      var setTipo2 = function (v) { setTipo(v); hwdGravarPref('arquivo_tipo', v); };
      if (L.rows === null || LF.rows === null) return h('div', { style: { padding: 20, color: HD.muted, fontSize: 17, fontWeight: 700 } }, 'A carregar…');
      var lista = hwdArquivoJunto(L.rows, LF.rows).map(function (r) {
        return Object.assign({}, r, { _txt: r._k === 'ficheiro' ? [hwdLinhaFicheiroArquivado(r), r.nota, 'ficheiro'].join(' ') : hwdTextoPesquisaArquivo(r) + ' ' + ((r.conteudo && [r.conteudo.cabecalho, r.conteudo.linha, r.conteudo.texto_antes, r.conteudo.texto_depois].join(' ')) || '') });
      });
      var base = hwdFiltra(lista, q, tipo, ['titulo', '_txt']);          // pesquisa e tipo combinam com a origem
      var contas = hwdContaOrigens(base);
      var vis = hwdFiltraOrigem(base, origem);
      // Renomear: só muda o titulo; o conteúdo impresso não se toca
      var guardaNome = function () {
        var rn = renomear; if (!rn) return;
        var v = hwdValidaNomeArquivo(rn.nome);
        if (!v.ok) { setRenomear(Object.assign({}, rn, { erro: v.erro })); return; }
        setOcupado(true);
        hwdAtualizar('hwd_arquivo', rn.row.id, { titulo: String(rn.nome).trim() }, 'renomear no Arquivo').then(function (x) {
          setOcupado(false);
          if (x.erro) { hwdFalha(p.notify, x, true); setRenomear(Object.assign({}, rn, { erro: 'Não foi guardado: ' + hwdTextoErro(x.op, x.erro, true) })); return; }
          setRenomear(null); p.notify('ok', 'Nome atualizado.'); L.recarrega();
        });
      };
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
      var erroLista = L.erro || LF.erro;
      return h(HdZonaDrop, { destino: 'arquivo', onSoltar: function (fs, d) { p.onSoltar(fs, d, recarregaTudo); } },
        erroLista ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + erroLista) : null,
        h('div', { style: { display: 'grid', gap: 10, marginBottom: 12 } },
          h(HdBtn, { label: '📷 Digitalizar', kind: 'warn', full: true, onClick: function () { p.onDigitalizar(recarregaTudo); } }),
          h('input', { type: 'text', value: q, autoComplete: 'off', placeholder: '🔍 Pesquisar no Arquivo', onChange: function (e) { setQ2(e.target.value); }, style: { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '10px 12px', fontSize: 17 } }),
          h('div', { 'data-origens': '1', style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, HWD_ORIGENS.map(function (o) {
            var on = origem === o.v;
            return h('button', { key: o.v, type: 'button', 'data-origem-filtro': o.v, onClick: function () { setOrigem2(o.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 12, fontSize: 15, fontWeight: 900, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, (o.i ? o.i + ' ' : '') + o.l + ' · ' + contas[o.v]);
          })),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, [{ v: 'todos', l: 'Todos' }].concat(HWD_TIPOS).map(function (t) {
            var on = tipo === t.v;
            return h('button', { key: t.v, type: 'button', onClick: function () { setTipo2(t.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          }))),
        lista.length === 0 && !erroLista ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '🗂️'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'O Arquivo está vazio'),
          h('div', { style: { fontSize: 15, color: HD.muted } }, 'Cada aviso que imprimires a partir de um modelo fica aqui, com as datas. Também podes digitalizar com o botão acima, ou arrastar para aqui um PDF, Word ou foto.')) : null,
        lista.length > 0 && vis.length === 0 ? h('div', { style: { color: HD.muted, fontSize: 16, padding: 12 } }, 'Nada corresponde à pesquisa.') : null,
        hwdAgrupaPorAno(vis).map(function (g) {
          return h('div', { key: 'ano-' + g.ano, 'data-ano': g.ano },
            h('h2', { style: { fontSize: 22, fontWeight: 900, margin: '18px 0 10px', paddingBottom: 6, borderBottom: '3px solid ' + HD.borderStrong, color: HD.text } }, g.ano),
            g.itens.map(function (r) {
          if (r._k === 'ficheiro') {
            return h('div', { key: 'f' + r.id, 'data-arq': 'ficheiro', 'data-origem': r._o, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 12, marginBottom: 10 } },
              h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
                h('div', { style: { fontSize: 19, fontWeight: 900, flex: 1, minWidth: 0, wordBreak: 'break-word' } }, hwdIconeOrigem(r._o) + ' ' + r.titulo),
                h(HdChip, null, hwdTipoRotulo(r.tipo))),
              r.nota ? h('div', { style: { fontSize: 15, color: HD.text, marginBottom: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, r.nota) : null,
              h('div', { style: { fontSize: 14, fontWeight: 700, color: HD.muted, marginBottom: 10, wordBreak: 'break-word' } }, hwdLinhaFicheiroArquivado(r)),
              h(HdFichBotoes, { r: r, ac: ac, onVer: p.onVerFicheiro, onEditar: function (x) { p.onEditar(x, recarregaTudo); } }));
          }
          return h('div', { key: r.id, 'data-arq': 'aviso', 'data-origem': 'impresso', 'data-id': r.id, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 12, marginBottom: 10 } },
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
              h('div', { style: { fontSize: 19, fontWeight: 900, flex: 1, minWidth: 0, wordBreak: 'break-word' } }, hwdIconeOrigem('impresso') + ' ' + r.titulo),
              h(HdChip, null, hwdTipoRotulo(r.tipo))),
            h('div', { style: { fontSize: 15, fontWeight: 700, color: HD.text, marginBottom: 10 } }, hwdLinhaArquivo(r)),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
              h(HdBtn, { label: '👁️ Ver', small: true, onClick: function () { p.onVer(r, false); } }),
              h(HdBtn, { label: '✏️ Editar', small: true, onClick: function () { setRenomear({ row: r, nome: r.titulo || '', erro: '' }); } }),
              h(HdBtn, { label: '🖨️ Reimprimir', kind: 'primary', small: true, onClick: function () { p.onVer(r, true); } }),
              h(HdBtn, { label: '🗑️ Apagar', kind: 'danger', small: true, onClick: function () { setApagar(r); } })));
            }));
        }),
        renomear ? h(HdModal, { titulo: 'Mudar o nome no Arquivo', texto: 'Só muda o nome. O que foi impresso (texto e datas) não se altera.' },
          h(HdCampo, { label: 'Nome', value: renomear.nome, onChange: function (v) { setRenomear(Object.assign({}, renomear, { nome: v, erro: '' })); }, erro: !!renomear.erro }),
          renomear.erro ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + renomear.erro) : null,
          h(HdBtn, { label: ocupado ? 'A guardar…' : '✓ Guardar nome', kind: 'primary', full: true, disabled: ocupado, onClick: guardaNome }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setRenomear(null); } })) : null,
        apagar ? h(HdModal, { titulo: 'Apagar do Arquivo?', texto: '«' + apagar.titulo + '» (' + hwdLinhaArquivo(apagar) + ') é o registo do que foi afixado. Depois de apagado não se recupera.' },
          h(HdBtn, { label: ocupado ? 'A apagar…' : '🗑️ Apagar', kind: 'danger', full: true, disabled: ocupado, onClick: confirmaApagar }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setApagar(null); } })) : null,
        ac.modais);
    }

    // ── Arrastar ficheiros para dentro da app (Ficheiros e Arquivo) ──
    // dragover/drop fazem SEMPRE preventDefault: o Chrome nunca abre o ficheiro fora da app.
    function HdZonaDrop(p) {
      var _a = React.useState(false), ativo = _a[0], setAtivo = _a[1];
      var cont = React.useRef(0);
      var temF = function (e) { return hwdArrastoTemFicheiros(e.dataTransfer); };
      return h('div', {
        'data-dropzone': p.destino, style: { position: 'relative', minHeight: '60vh' },
        onDragEnter: function (e) { e.preventDefault(); if (!temF(e)) return; cont.current++; setAtivo(true); },
        onDragOver: function (e) { e.preventDefault(); if (temF(e)) { try { e.dataTransfer.dropEffect = 'copy'; } catch (x) { console.warn('[hwdocs] dropEffect:', x); } } },
        onDragLeave: function (e) { e.preventDefault(); if (!temF(e)) return; cont.current = Math.max(0, cont.current - 1); if (cont.current === 0) setAtivo(false); },
        onDrop: function (e) {
          e.preventDefault(); cont.current = 0; setAtivo(false);
          var fs = e.dataTransfer && e.dataTransfer.files;
          if (fs && fs.length) p.onSoltar(Array.prototype.slice.call(fs), p.destino);
        }
      }, p.children,
        ativo ? h('div', { 'data-dropbox': '1', role: 'status', style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 20, pointerEvents: 'none', background: 'rgba(0,0,0,0.88)', border: '4px dashed #fff', borderRadius: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 20, minHeight: 200 } },
          h('div', { style: { fontSize: 44, marginBottom: 8 } }, '📥'),
          h('div', { style: { fontSize: 24, fontWeight: 900 } }, 'Larga aqui para guardar'),
          h('div', { style: { fontSize: 15, color: HD.muted, marginTop: 6 } }, p.destino === 'arquivo' ? 'PDF, Word ou foto — fica no Arquivo' : 'PDF, Word ou foto — fica em Ficheiros')) : null);
    }

    // Abrir/ver e apagar um ficheiro (partilhado entre Ficheiros e Arquivo)
    function useHwdFichAcoes(notify, recarrega) {
      var _a = React.useState(null), apagar = _a[0], setApagar = _a[1];
      var _s = React.useState(false), ocupado = _s[0], setOcupado = _s[1];
      var _o = React.useState(null), abrindo = _o[0], setAbrindo = _o[1];
      var _l = React.useState(null), link = _l[0], setLink = _l[1];
      var abrir = function (r) {
        var modo = hwdModoAbrir(r.mime), w = null;
        if (modo === 'abrir') {
          try { w = window.open('', '_blank'); } catch (e) { console.warn('[hwdocs] não consegui abrir um separador:', e); w = null; }
        }
        setAbrindo(r.id);
        hwdAssinar(r.storage_path, modo === 'descarregar' ? (r.nome_original || r.titulo) : null).then(function (x) {
          setAbrindo(null);
          if (x.erro) { if (w) { try { w.close(); } catch (e) { console.warn('[hwdocs] fechar separador:', e); } } hwdFalha(notify, x, false); return; }
          if (modo === 'descarregar') { window.location.href = x.url; notify('ok', 'A descarregar «' + (r.nome_original || r.titulo) + '»…'); return; }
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
            notify('error', quem + hwdTextoErro(x.op, x.erro, true));
            if (x.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', x.erro);
            recarrega();
            return;
          }
          setApagar(null); notify('ok', 'Ficheiro apagado.'); recarrega();
        });
      };
      var descarregar = function (r) {
        setAbrindo(r.id);
        hwdAssinar(r.storage_path, r.nome_original || r.titulo).then(function (x) {
          setAbrindo(null);
          if (x.erro) { hwdFalha(notify, x, false); return; }
          window.location.href = x.url; notify('ok', 'A descarregar «' + (r.nome_original || r.titulo) + '»…');
        });
      };
      var modais = [
        apagar ? h(HdModal, { key: 'apagar', titulo: 'Apagar este ficheiro?', texto: '«' + apagar.titulo + '» é apagado do armazenamento e da lista. Não se recupera.' },
          h(HdBtn, { label: ocupado ? 'A apagar…' : '🗑️ Apagar', kind: 'danger', full: true, disabled: ocupado, onClick: confirmaApagar }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: ocupado, onClick: function () { setApagar(null); } })) : null,
        link ? h(HdModal, { key: 'link', titulo: link.titulo, texto: 'O navegador bloqueou a abertura automática. Toca para abrir:' },
          h('a', { href: link.url, target: '_blank', rel: 'noopener noreferrer', onClick: function () { setLink(null); }, style: { display: 'block', textAlign: 'center', background: '#fff', color: '#000', borderRadius: 12, padding: '14px 18px', fontSize: 18, fontWeight: 900, textDecoration: 'none', minHeight: 48 } }, '📂 Abrir ficheiro'),
          h(HdBtn, { label: 'Fechar', full: true, onClick: function () { setLink(null); } })) : null
      ];
      return { abrir: abrir, descarregar: descarregar, abrindo: abrindo, pedirApagar: setApagar, modais: modais };
    }
    function HdFichBotoes(p) {
      var r = p.r;
      return h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
        h(HdBtn, { label: '👁️ Ver', kind: 'primary', small: true, onClick: function () { p.onVer(r); } }),
        h(HdBtn, { label: '✏️ Editar', small: true, onClick: function () { p.onEditar(r); } }),
        h(HdBtn, { label: '🗑️ Apagar', kind: 'danger', small: true, onClick: function () { p.ac.pedirApagar(r); } }));
    }

    // ── Pré-visualização de ficheiros (PDF, foto, Word) ──
    // A biblioteca de Word só é descarregada quando é preciso (versões fixas, com verificação de integridade). Só lê o ficheiro neste
    // navegador: não envia nada para fora. Se não carregar, mostra «sem pré-visualização» e tudo o resto continua a funcionar.
    var HWD_LIB_JSZIP = { url: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', integrity: 'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG', pronta: function () { return !!window.JSZip; } };
    var HWD_LIB_DOCX = { url: 'https://cdn.jsdelivr.net/npm/docx-preview@0.3.7/dist/docx-preview.min.js', integrity: 'sha384-Fw+ZM2MtvxCe867uRzZY5GtGP+gs0NLvrlJS768RZWuKhOHMN4Fln3i3gMt1NSyQ', pronta: function () { return !!(window.docx && typeof window.docx.renderAsync === 'function'); } };
    var hwdDocxPromessa = null;
    // A app define `exports` e `module` globais (shell), o que faz as bibliotecas UMD exportarem para aí em vez de window. Por isso o código
    // descarrega-se com fetch (verificação de integridade) e corre dentro de uma função onde exports/module/define não existem.
    function hwdCarregarScript(lib) {
      if (lib.pronta()) return Promise.resolve();
      var ctl = typeof AbortController === 'function' ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
      return fetch(lib.url, { integrity: lib.integrity, mode: 'cors', credentials: 'omit', signal: ctl ? ctl.signal : undefined }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' ao carregar ' + lib.url);
        return r.text();
      }).then(function (codigo) {
        clearTimeout(tm);
        var el = document.createElement('script');
        el.text = '(function (exports, module, define) {\n' + codigo + '\n}).call(window);';
        document.head.appendChild(el);
        document.head.removeChild(el);
        if (!lib.pronta()) throw new Error('A biblioteca carregou mas não ficou disponível: ' + lib.url);
      }, function (e) { clearTimeout(tm); throw e; });
    }
    function hwdCarregarDocx() {
      if (!hwdDocxPromessa) {
        hwdDocxPromessa = hwdCarregarScript(HWD_LIB_JSZIP).then(function () { return hwdCarregarScript(HWD_LIB_DOCX); }).then(function () { return window.docx; }, function (e) { hwdDocxPromessa = null; throw e; });
      }
      return hwdDocxPromessa;
    }
    // Word → HTML dentro de `host` (só no navegador); devolve { w, h } do conteúdo no tamanho natural
    function hwdRenderDocx(blob, host) {
      return hwdCarregarDocx().then(function (docx) {
        host.innerHTML = '';
        return docx.renderAsync(blob, host, null, { className: 'docx', inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: true });
      });
    }
    function HdPreview(p) {
      // p.file (Blob/File local) ou p.url (endereço já assinado) + p.mime; p.alto = versão grande
      var tipoP = hwdTipoPreview(p.mime);
      var _u = React.useState(''), url = _u[0], setUrl = _u[1];
      var _w = React.useState(tipoP === 'docx' ? 'prep' : ''), estW = _w[0], setEstW = _w[1];       // 'prep' | 'ok' | 'erro'
      var _z = React.useState(false), grande = _z[0], setGrande = _z[1];
      var hostRef = React.useRef(null), boxRef = React.useRef(null), sizerRef = React.useRef(null);
      // URL temporário do ficheiro local (libertado ao trocar de ficheiro ou fechar)
      React.useEffect(function () {
        if (!p.file) { setUrl(p.url || ''); return undefined; }
        if (typeof URL === 'undefined' || !URL.createObjectURL) { setUrl(''); return undefined; }
        var u = '';
        try { u = URL.createObjectURL(p.file); } catch (e) { console.error('[hwdocs] pré-visualização indisponível:', e); setUrl(''); return undefined; }
        setUrl(u);
        return function () { try { URL.revokeObjectURL(u); } catch (e) { console.error('[hwdocs] revogar URL:', e); } };
      }, [p.file, p.url]);
      var ajusta = function () {
        var box = boxRef.current, sz = sizerRef.current, host = hostRef.current;
        if (!box || !sz || !host) return;
        box.style.transform = 'none';
        var natW = box.offsetWidth, natH = box.offsetHeight, disp = host.clientWidth;
        var f = natW > 0 && disp > 0 ? Math.min(1, disp / natW) : 1;
        box.style.transform = f < 1 ? 'scale(' + f + ')' : 'none';
        sz.style.height = Math.ceil(natH * f) + 'px';
      };
      // Word (.docx): lê o ficheiro no navegador e desenha-o (nunca bloqueia o Guardar: corre à parte)
      React.useEffect(function () {
        if (tipoP !== 'docx') return undefined;
        var vivo = true;
        setEstW('prep');
        var origem = p.file ? Promise.resolve(p.file) : (p.url ? fetch(p.url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }) : null);
        if (!origem) return undefined;
        origem.then(function (blob) {
          if (!vivo) return null;
          return hwdRenderDocx(blob, boxRef.current);
        }).then(function () {
          if (!vivo) return;
          setEstW('ok');
          setTimeout(ajusta, 0); setTimeout(ajusta, 300);
        }, function (e) {
          console.error('[hwdocs] pré-visualização do Word:', e);
          if (vivo) setEstW('erro');
        });
        var onRs = function () { ajusta(); };
        window.addEventListener('resize', onRs);
        return function () { vivo = false; window.removeEventListener('resize', onRs); if (boxRef.current) boxRef.current.innerHTML = ''; };
      }, [p.file, p.url, tipoP]);
      var caixa = { background: '#111', border: '2px solid ' + HD.borderStrong, borderRadius: 10, overflow: 'hidden', width: '100%' };
      var corpo;
      if (tipoP === 'pdf') {
        corpo = url ? h('div', null,
          h('div', { className: 'hwd-pvbox' + (p.alto ? ' hwd-g' : ''), style: caixa }, h('iframe', { src: url, title: 'Pré-visualização do PDF', style: { width: '100%', height: '100%', border: 0, background: '#fff', display: 'block' } })),
          h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', style: { display: 'block', marginTop: 8, color: HD.text, fontWeight: 800, fontSize: 15, minHeight: 44, lineHeight: '44px' } }, '🔎 Ver o PDF em ecrã inteiro')) : null;
      } else if (tipoP === 'imagem') {
        corpo = url ? h('div', null,
          h('div', { className: 'hwd-pvbox' + (p.alto ? ' hwd-g' : ''), style: Object.assign({}, caixa, { display: 'flex', alignItems: 'center', justifyContent: 'center' }) },
            h('img', { src: url, alt: 'Pré-visualização da foto', 'data-img-inteira': '1', style: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' } })),
          h(HdBtn, { label: '🔍 Ver a imagem inteira em ecrã grande', full: true, onClick: function () { setGrande(true); } }),
          grande ? h('div', { role: 'dialog', 'aria-label': 'Imagem inteira', style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 3000, background: '#000', display: 'flex', flexDirection: 'column' } },
            h('div', { style: { padding: 8 } }, h(HdBtn, { label: '✕ Fechar', full: true, onClick: function () { setGrande(false); } })),
            h('div', { style: { flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8 } },
              h('img', { src: url, alt: 'Imagem inteira', style: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' } }))) : null) : null;
      } else if (tipoP === 'docx') {
        corpo = h('div', null,
          estW === 'prep' ? h('div', { role: 'status', style: { color: HD.muted, fontWeight: 800, padding: '8px 0' } }, 'A preparar a pré-visualização…') : null,
          estW === 'erro' ? h('div', { role: 'status', 'data-word-sem': '1', style: { background: HD.surface2, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: 12, color: HD.text, fontWeight: 700 } }, '📝 Documento Word — sem pré-visualização. Confirma o nome e o tamanho; podes gravar na mesma.') : null,
          h('div', { ref: hostRef, className: 'hwd-pvbox' + (p.alto ? ' hwd-g' : ''), style: Object.assign({}, caixa, { overflowY: 'auto', overflowX: 'hidden', display: estW === 'ok' ? 'block' : 'none' }) },
            h('div', { ref: sizerRef, style: { width: '100%', overflow: 'hidden' } },
              h('div', { ref: boxRef, 'data-docx-box': '1', style: { width: 'max-content', transformOrigin: '0 0' } }))),
          estW === 'ok' ? h('div', { style: { fontSize: 13, color: HD.muted, marginTop: 6 } }, 'Pré-visualização aproximada: o Word pode ter pequenas diferenças.') : null);
      } else if (tipoP === 'doc') {
        corpo = h('div', { 'data-word-sem': '1', style: { background: HD.surface2, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: 12, color: HD.text, fontWeight: 700 } }, '📝 Documento Word antigo (.doc) — sem pré-visualização. Confirma o nome e o tamanho; podes gravar na mesma.');
      } else {
        corpo = h('div', { style: { color: HD.muted } }, 'Sem pré-visualização para este tipo de ficheiro.');
      }
      return h('div', { className: 'hwd-pv', 'data-preview': p.mime || '?' },
        h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Pré-visualização'),
        corpo);
    }
    // Pré-visualização de um ficheiro já guardado: pede o endereço assinado e mostra
    function HdPreviewGuardado(p) {
      var r = p.row;
      var _s = React.useState(null), sig = _s[0], setSig = _s[1];
      React.useEffect(function () {
        var vivo = true; setSig(null);
        hwdAssinar(r.storage_path, null).then(function (x) { if (vivo) setSig(x); });
        return function () { vivo = false; };
      }, [r.storage_path]);
      if (!sig) return h('div', { style: { color: HD.muted, fontWeight: 800, padding: '8px 0' } }, 'A preparar a pré-visualização…');
      if (sig.erro) { hwdLog('pré-visualização', sig.erro); return h('div', { role: 'status', style: { background: HD.surface2, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: 12, fontWeight: 700 } }, 'Não consegui preparar a pré-visualização (' + hwdTextoErro(sig.op || 'abrir o ficheiro', sig.erro, false) + ').'); }
      return h(HdPreview, { url: sig.url, mime: r.mime, alto: p.alto });
    }
    // Ver um ficheiro guardado (PDF, foto, Word) dentro da app
    function HdVerFicheiro(p) {
      var r = p.row;
      var ac = useHwdFichAcoes(p.notify, function () { return Promise.resolve(); });
      var tipoP = hwdTipoPreview(r.mime);
      return h('div', null,
        h(HdTopo, { titulo: r.titulo, onVoltar: p.onVoltar }),
        h('div', { style: { marginBottom: 12 } },
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } }, h(HdChip, null, hwdTipoRotulo(r.tipo)),
            h('div', { style: { fontSize: 14, color: HD.muted, wordBreak: 'break-word' } }, [r.nome_original, r.tamanho != null ? hwdTamanhoTxt(r.tamanho) : '', r.criado_em ? hwdFmtTs(r.criado_em) : ''].filter(Boolean).join(' · '))),
          r.nota ? h('div', { style: { fontSize: 15, marginBottom: 8, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, r.nota) : null,
          h('div', { style: { display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' } },
            tipoP === 'pdf' || tipoP === 'imagem' ? h(HdBtn, { label: ac.abrindo === r.id ? 'A abrir…' : '📂 Abrir noutro separador', small: true, disabled: ac.abrindo === r.id, onClick: function () { ac.abrir(r); } }) : null,
            h(HdBtn, { label: '⬇️ Descarregar', small: true, disabled: ac.abrindo === r.id, onClick: function () { ac.descarregar(r); } }),
            h(HdBtn, { label: '✏️ Editar', small: true, onClick: function () { p.onEditar(r); } }),
            h(HdBtn, { label: '← Voltar', small: true, onClick: p.onVoltar }))),
        h(HdPreviewGuardado, { row: r, alto: true }),
        ac.modais);
    }

    // ── FICHEIROS ──
    function HdFichForm(p) {
      var ini = p.inicial || {};
      var _f = React.useState(function () { return { titulo: ini.titulo || (p.ficheiroInicial ? hwdTituloDoNome(p.ficheiroInicial.name) : ''), tipo: hwdTipoValido(ini.tipo) ? ini.tipo : 'outro', nota: ini.nota || '' }; });
      var f = _f[0], setF = _f[1];
      var _x = React.useState(p.ficheiroInicial || null), file = _x[0], setFile = _x[1];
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
        h('div', { className: 'hwd-fgrid' },
          h('div', { className: 'hwd-fa' },
          p.seq ? h('div', { 'data-seq': '1', style: { display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', background: HD.surface2, border: '2px solid ' + HD.borderStrong, borderRadius: 12, padding: 10, marginBottom: 14 } },
            h('div', { style: { fontSize: 18, fontWeight: 900 } }, p.seq.n + ' de ' + p.seq.total),
            h(HdBtn, { label: 'Saltar este', small: true, disabled: p.guardando, onClick: p.onSaltar })) : null,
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
          ),
          h('div', { className: 'hwd-fb' },
            file ? h(HdPreview, { file: file, mime: hwdMimeFicheiro(file) })
              : (p.editando && ini.storage_path ? h(HdPreviewGuardado, { row: ini })
                : h('div', { className: 'hwd-pvvazio', style: { border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, minHeight: 240, alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: HD.muted, fontWeight: 700, fontSize: 16 } }, 'Escolhe um ficheiro para ver aqui como fica.'))),
          h('div', { className: 'hwd-fc' },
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
            h(HdBtn, { label: 'Cancelar', full: true, disabled: p.guardando, onClick: voltar })))),
        dlg ? h(HdModal, { titulo: 'Tens alterações por guardar', texto: 'Se saíres agora, o que escolheste ou escreveste perde-se.' },
          h(HdBtn, { label: '✓ Guardar', kind: 'primary', full: true, onClick: function () { setDlg(false); guardar(); } }),
          h(HdBtn, { label: 'Descartar', kind: 'danger', full: true, onClick: function () { setDlg(false); p.onVoltar(); } }),
          h(HdBtn, { label: 'Continuar a editar', full: true, onClick: function () { setDlg(false); } })) : null);
    }

    function HdFicheiros(p) {
      var L = useHwdLista('hwd_ficheiros', 'criado_em', false);
      var _q = React.useState(function () { return hwdLerPref('ficheiros_q', ''); }), q = _q[0], setQ = _q[1];
      var _t = React.useState(function () { return hwdLerPref('ficheiros_tipo', 'todos'); }), tipo = _t[0], setTipo = _t[1];
      var ac = useHwdFichAcoes(p.notify, L.recarrega);
      var setQ2 = function (v) { setQ(v); hwdGravarPref('ficheiros_q', v); };
      var setTipo2 = function (v) { setTipo(v); hwdGravarPref('ficheiros_tipo', v); };
      if (L.rows === null) return h('div', { style: { padding: 20, color: HD.muted, fontSize: 17, fontWeight: 700 } }, 'A carregar…');
      var rows = L.rows.filter(function (r) { return !hwdEArquivado(r); });        // os arquivados vivem no separador Arquivo
      var vis = hwdFiltra(rows, q, tipo, ['titulo', 'nota', 'nome_original']);
      return h(HdZonaDrop, { destino: 'ficheiros', onSoltar: function (fs, d) { p.onSoltar(fs, d, L.recarrega); } },
        L.erro ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + L.erro) : null,
        h('div', { style: { display: 'grid', gap: 10, marginBottom: 12 } },
          h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
            h(HdBtn, { label: '+ Novo ficheiro', kind: 'primary', full: true, onClick: function () { p.onEditar(null, L.recarrega); } }),
            h(HdBtn, { label: '📷 Digitalizar', kind: 'warn', full: true, onClick: function () { p.onDigitalizar(L.recarrega); } })),
          h('input', { type: 'text', value: q, autoComplete: 'off', placeholder: '🔍 Pesquisar ficheiros', onChange: function (e) { setQ2(e.target.value); }, style: { width: '100%', minHeight: 48, background: HD.field, color: HD.text, border: '2px solid ' + HD.borderStrong, borderRadius: 10, padding: '10px 12px', fontSize: 17 } }),
          h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, [{ v: 'todos', l: 'Todos' }].concat(HWD_TIPOS).map(function (t) {
            var on = tipo === t.v;
            return h('button', { key: t.v, type: 'button', onClick: function () { setTipo2(t.v); }, 'aria-pressed': on, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
          }))),
        rows.length === 0 && !L.erro ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '📎'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'Ainda não tens ficheiros'),
          h('div', { style: { fontSize: 15, color: HD.muted } }, 'Guarda aqui PDF, Word ou fotos relacionados com o Hauswart (contratos, avisos já feitos…).')) : null,
        rows.length > 0 && vis.length === 0 ? h('div', { style: { color: HD.muted, fontSize: 16, padding: 12 } }, 'Nenhum ficheiro corresponde à pesquisa.') : null,
        vis.map(function (r) {
          return h('div', { key: r.id, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 12, marginBottom: 10 } },
            h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 } },
              h('div', { style: { fontSize: 19, fontWeight: 900, flex: 1, minWidth: 0, wordBreak: 'break-word' } }, r.titulo),
              h(HdChip, null, hwdTipoRotulo(r.tipo))),
            r.nota ? h('div', { style: { fontSize: 15, color: HD.text, marginBottom: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }, r.nota) : null,
            h('div', { style: { fontSize: 13, color: HD.muted, marginBottom: 10, wordBreak: 'break-word' } }, [r.nome_original, r.tamanho != null ? hwdTamanhoTxt(r.tamanho) : '', r.criado_em ? hwdFmtTs(r.criado_em) : ''].filter(Boolean).join(' · ')),
            h(HdFichBotoes, { r: r, ac: ac, onVer: p.onVer, onEditar: function (x) { p.onEditar(x, L.recarrega); } }));
        }),
        ac.modais);
    }

    // ── SCANNER (Digitalizar → PDF) ──
    function HdScanner(p) {
      var _p = React.useState([]), paginas = _p[0], setPaginas = _p[1];
      var _o = React.useState(''), ocupado = _o[0], setOcupado = _o[1];
      var _a = React.useState(null), apagada = _a[0], setApagada = _a[1];
      var _m = React.useState(''), msg = _m[0], setMsg = _m[1];
      var _g = React.useState('cor'), gf = _g[0], setGf = _g[1];
      var _s = React.useState(false), painel = _s[0], setPainel = _s[1];
      var _f = React.useState(function () { return { titulo: hwdScanTituloPadrao(), tipo: 'outro', nota: '' }; }), f = _f[0], setF = _f[1];
      var _e = React.useState(''), erroG = _e[0], setErroG = _e[1];
      var _d = React.useState(false), dlgSair = _d[0], setDlgSair = _d[1];
      var ref = React.useRef([]), vivo = React.useRef(true), fila = React.useRef(Promise.resolve()), pdfRef = React.useRef(null), apagRef = React.useRef(null);
      var refCam = React.useRef(null), refGal = React.useRef(null);
      var revoga = function (url) { if (url) { try { URL.revokeObjectURL(url); } catch (e) { console.warn('[hwdocs] revogar URL:', e); } } };
      React.useEffect(function () {
        vivo.current = true;
        return function () {
          vivo.current = false;
          ref.current.forEach(function (x) { revoga(x.thumbUrl); });
          if (apagRef.current) revoga(apagRef.current.pag.thumbUrl);
        };
      }, []);
      var aplicar = function (nova) { ref.current = nova; setPaginas(nova); pdfRef.current = null; };   // qualquer alteração invalida o PDF já gerado
      var enfileira = function (fn) {
        fila.current = fila.current.then(fn).then(null, function (e) { console.error('[hwdocs] miniatura:', e); });
        return fila.current;
      };
      var refreshMini = function (id) {
        enfileira(function () {
          var pag = ref.current.filter(function (x) { return x.id === id; })[0];
          if (!pag || !vivo.current) return null;
          return hwdScanMiniatura(pag).then(function (url) {
            var atual = ref.current.filter(function (x) { return x.id === id; })[0];
            if (!vivo.current || !atual) { revoga(url); return; }
            if (atual.rot !== pag.rot || atual.filtro !== pag.filtro) { revoga(url); refreshMini(id); return; }
            var velho = atual.thumbUrl;
            ref.current = ref.current.map(function (x) { return x.id === id ? Object.assign({}, x, { thumbUrl: url }) : x; });
            setPaginas(ref.current);
            if (velho) setTimeout(function () { revoga(velho); }, 200);
          });
        });
      };
      var limpaApagada = function () { if (apagRef.current) { revoga(apagRef.current.pag.thumbUrl); apagRef.current = null; } setApagada(null); };
      var adicionar = function (lista) {
        var arr = Array.prototype.slice.call(lista || []);
        if (!arr.length) return;
        var livre = HWD_SCAN_MAX - ref.current.length;
        if (livre <= 0) { setMsg('Limite de ' + HWD_SCAN_MAX + ' páginas atingido. Apaga uma página para poderes adicionar outra.'); return; }
        var usar = arr.slice(0, livre), ign = arr.length - usar.length, falhas = [], seq = Promise.resolve();
        setMsg('');
        usar.forEach(function (fx, k) {
          seq = seq.then(function () {
            if (!vivo.current) return null;
            setOcupado('A processar foto ' + (k + 1) + ' de ' + usar.length + '…');
            return hwdScanReduzir(fx).then(function (r) {
              if (!vivo.current) return;
              var pag = { id: hwdNovoId(), base: r.blob, bw: r.w, bh: r.h, rot: 0, filtro: gf, thumbUrl: '' };
              aplicar(hwdScanAdicionar(ref.current, [pag]).paginas);
              refreshMini(pag.id);
            }, function (e) { console.error('[hwdocs] ler a foto «' + (fx && fx.name) + '»:', e); falhas.push((fx && fx.name) || 'foto'); });
          });
        });
        seq.then(function () {
          if (!vivo.current) return;
          setOcupado('');
          var m = [];
          if (falhas.length) m.push('Não consegui ler: ' + falhas.join(', ') + '. Usa fotos JPG ou PNG.');
          if (ign > 0) m.push('Limite de ' + HWD_SCAN_MAX + ' páginas: ignorei ' + ign + ' foto' + (ign > 1 ? 's' : '') + '.');
          else if (ref.current.length >= HWD_SCAN_MAX) m.push('Chegaste ao limite de ' + HWD_SCAN_MAX + ' páginas.');
          setMsg(m.join(' '));
        });
      };
      var escolheu = function (e) {
        var lista = Array.prototype.slice.call(e.target.files || []);     // copiar ANTES de limpar o valor
        e.target.value = '';
        adicionar(lista);
      };
      var mover = function (i, dir) { aplicar(hwdScanMover(ref.current, i, dir)); };
      var rodar = function (i) { var id = ref.current[i].id; aplicar(hwdScanRodar(ref.current, i)); refreshMini(id); };
      var filtroUma = function (i, v) { var id = ref.current[i].id; aplicar(hwdScanFiltroUma(ref.current, i, v)); refreshMini(id); };
      var filtroTodas = function (v) { setGf(v); aplicar(hwdScanFiltroTodas(ref.current, v)); ref.current.forEach(function (x) { refreshMini(x.id); }); };
      var apagar = function (i) {
        limpaApagada();
        var r = hwdScanApagar(ref.current, i);
        if (!r.apagada) return;
        apagRef.current = { pag: r.apagada, indice: r.indice }; setApagada({ indice: r.indice });
        aplicar(r.paginas);
      };
      var desfazer = function () {
        var a = apagRef.current; if (!a) return;
        aplicar(hwdScanDesfazer(ref.current, a.pag, a.indice));
        apagRef.current = null; setApagada(null);
        if (!a.pag.thumbUrl) refreshMini(a.pag.id);
      };
      var sair = function () {
        ref.current.forEach(function (x) { revoga(x.thumbUrl); });
        ref.current = []; limpaApagada(); p.onVoltar();
      };
      var voltar = function () { if (ocupado) return; if (ref.current.length) setDlgSair(true); else sair(); };
      var guardar = function () {
        var ficha = { titulo: f.titulo, tipo: f.tipo, nota: f.nota };
        var vf = hwdValidaFicha(ficha);
        if (!vf.ok) { setErroG(vf.erro); return; }
        if (!ref.current.length) { setErroG('Adiciona pelo menos uma página.'); return; }
        setErroG(''); setOcupado('A gerar o PDF…');
        var nome = hwdScanNomeFicheiro(f.titulo);
        var obter = pdfRef.current
          ? Promise.resolve({ bytes: pdfRef.current })
          : hwdScanGerarPdf(ref.current, hwdScanRenderPdf, HWD_PDF_LIMITE, function (i, n, passo) {
            if (vivo.current) setOcupado('A gerar o PDF… página ' + i + ' de ' + n + (passo ? ' (qualidade reduzida para caber em 10 MB)' : ''));
          }).then(function (g) { if (g.erro) return { erro: g.erro }; pdfRef.current = g.bytes; return { bytes: g.bytes }; });
        obter.then(function (o) {
          if (!vivo.current) return null;
          if (o.erro) { setOcupado(''); setErroG(o.erro); return null; }
          setOcupado('A enviar o PDF…');
          // MESMO caminho de gravar ficheiro da fase 2: envia → grava a linha → se a linha falhar, desfaz o envio
          return hwdCriarFicheiro(ficha, new File([o.bytes], nome, { type: 'application/pdf' }), p.destino).then(function (r) {
            if (!vivo.current) return;
            setOcupado('');
            if (r.erro) {
              var texto = r.validacao ? r.erro.message : hwdTextoErro(r.op, r.erro, true) + (r.sobra ? '\nO ficheiro enviado ficou no armazenamento: ' + r.sobra : '');
              setErroG(texto + (r.validacao ? '' : '\nAs páginas continuam aqui: podes tentar outra vez.'));
              if (!r.validacao) p.notify('error', texto);
              if (r.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', r.erro);
              return;
            }
            p.notify('ok', p.destino === 'digitalizado' ? 'PDF guardado no Arquivo (Digitalizados).' : 'PDF guardado em Ficheiros.');
            ref.current.forEach(function (x) { revoga(x.thumbUrl); });
            ref.current = []; limpaApagada();
            p.onGuardado();
          });
        }, function (e) {
          console.error('[hwdocs] gerar o PDF:', e);
          if (!vivo.current) return;
          setOcupado(''); setErroG('Não consegui gerar o PDF: ' + ((e && e.message) || e) + '\nAs páginas continuam aqui: podes tentar outra vez.');
          if (typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', e);
        });
      };
      var cheio = paginas.length >= HWD_SCAN_MAX, bloq = !!ocupado;
      var chipsFiltro = function (atual, onPick, pre) {
        return h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, HWD_SCAN_FILTROS.map(function (x) {
          var on = atual === x.v;
          return h('button', { key: x.v, type: 'button', disabled: bloq, onClick: function () { onPick(x.v); }, 'aria-pressed': on, 'aria-label': (pre || '') + x.l, style: { minHeight: 44, padding: '6px 14px', borderRadius: 999, fontSize: 15, fontWeight: 800, cursor: bloq ? 'not-allowed' : 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong), opacity: bloq ? 0.6 : 1 } }, x.l);
        }));
      };
      return h('div', null,
        h(HdTopo, { titulo: '📷 Digitalizar', onVoltar: voltar }),
        ocupado ? h('div', { role: 'status', style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 12, padding: 12, fontWeight: 900, marginBottom: 12 } }, '⏳ ' + ocupado) : null,
        msg ? h('div', { role: 'alert', style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 12, padding: 12, fontWeight: 800, marginBottom: 12 } }, '⚠️ ' + msg) : null,
        h('div', { style: { fontSize: 16, fontWeight: 900, marginBottom: 8 } }, 'Páginas: ' + paginas.length + ' de ' + HWD_SCAN_MAX),
        h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 } },
          h(HdBtn, { label: '📷 Tirar foto', kind: 'primary', disabled: bloq || cheio, onClick: function () { if (refCam.current) refCam.current.click(); } }),
          h(HdBtn, { label: '🖼️ Galeria', disabled: bloq || cheio, onClick: function () { if (refGal.current) refGal.current.click(); } })),
        h('input', { ref: refCam, type: 'file', accept: 'image/*', capture: 'environment', autoComplete: 'off', onChange: escolheu, style: { display: 'none' }, 'aria-label': 'Tirar foto' }),
        h('input', { ref: refGal, type: 'file', accept: 'image/*', multiple: true, autoComplete: 'off', onChange: escolheu, style: { display: 'none' }, 'aria-label': 'Escolher da galeria' }),
        apagada ? h('div', { role: 'status', style: { display: 'flex', alignItems: 'center', gap: 10, background: HD.surface2, border: '2px solid ' + HD.borderStrong, borderRadius: 12, padding: '8px 10px', marginBottom: 12 } },
          h('div', { style: { flex: 1, fontWeight: 800 } }, 'Página apagada'),
          h(HdBtn, { label: '↩️ Desfazer', small: true, disabled: bloq || cheio, onClick: desfazer })) : null,
        paginas.length === 0 && !ocupado ? h('div', { style: { background: HD.surface, border: '2px dashed ' + HD.borderStrong, borderRadius: 14, padding: 20, textAlign: 'center' } },
          h('div', { style: { fontSize: 36, marginBottom: 8 } }, '📄'),
          h('div', { style: { fontSize: 18, fontWeight: 900, marginBottom: 6 } }, 'Ainda não há páginas'),
          h('div', { style: { fontSize: 15, color: HD.muted } }, 'Tira uma foto a cada folha ou escolhe várias da galeria. No fim guardas tudo num só PDF.')) : null,
        paginas.length > 0 ? h('div', { style: { marginBottom: 12 } },
          h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Filtro para todas as páginas'),
          chipsFiltro(gf, filtroTodas, 'Todas: ')) : null,
        paginas.map(function (pg, i) {
          return h('div', { key: pg.id, 'data-pagina': i + 1, style: { background: HD.surface, border: '2px solid ' + HD.border, borderRadius: 14, padding: 10, marginBottom: 12 } },
            h('div', { style: { fontSize: 16, fontWeight: 900, marginBottom: 8 } }, 'Página ' + (i + 1)),
            h('div', { style: { background: '#1f1f1f', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 180, overflow: 'hidden', marginBottom: 10 } },
              pg.thumbUrl ? h('img', { src: pg.thumbUrl, alt: 'Página ' + (i + 1), style: { maxWidth: '100%', maxHeight: 420, width: 'auto', height: 'auto', objectFit: 'contain', display: 'block', background: '#fff' } }) : h('div', { style: { color: HD.muted, fontWeight: 800 } }, 'A preparar…')),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } },
              h(HdBtn, { label: '↑', aria: 'Subir a página ' + (i + 1), small: true, disabled: bloq || i === 0, onClick: function () { mover(i, -1); } }),
              h(HdBtn, { label: '↓', aria: 'Descer a página ' + (i + 1), small: true, disabled: bloq || i === paginas.length - 1, onClick: function () { mover(i, 1); } }),
              h(HdBtn, { label: '⟳ Rodar', aria: 'Rodar a página ' + (i + 1), small: true, disabled: bloq, onClick: function () { rodar(i); } }),
              h(HdBtn, { label: '🗑️', aria: 'Apagar a página ' + (i + 1), kind: 'danger', small: true, disabled: bloq, onClick: function () { apagar(i); } })),
            chipsFiltro(pg.filtro, function (v) { filtroUma(i, v); }, 'Página ' + (i + 1) + ': '));
        }),
        paginas.length > 0 ? h('div', { style: { display: 'grid', gap: 10, marginTop: 6 } },
          h(HdBtn, { label: '💾 Guardar PDF', kind: 'primary', full: true, disabled: bloq, onClick: function () { setErroG(''); setPainel(true); } }),
          h(HdBtn, { label: 'Cancelar', full: true, disabled: bloq, onClick: voltar })) : null,
        painel ? h(HdModal, { titulo: 'Guardar PDF', texto: paginas.length + ' página' + (paginas.length > 1 ? 's' : '') + ' num só PDF.' },
          h(HdCampo, { label: 'Título', value: f.titulo, onChange: function (v) { setF(function (a) { return Object.assign({}, a, { titulo: v }); }); } }),
          h('div', null,
            h('div', { style: { fontSize: 14, fontWeight: 800, color: HD.muted, marginBottom: 6 } }, 'Tipo'),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 } }, HWD_TIPOS.map(function (t) {
              var on = f.tipo === t.v;
              return h('button', { key: t.v, type: 'button', onClick: function () { setF(function (a) { return Object.assign({}, a, { tipo: t.v }); }); }, 'aria-pressed': on, style: { minHeight: 48, padding: '8px 16px', borderRadius: 12, fontSize: 16, fontWeight: 800, cursor: 'pointer', background: on ? '#fff' : HD.surface2, color: on ? '#000' : HD.text, border: '2px solid ' + (on ? '#fff' : HD.borderStrong) } }, t.l);
            }))),
          h(HdCampo, { label: 'Nota (opcional)', value: f.nota, onChange: function (v) { setF(function (a) { return Object.assign({}, a, { nota: v }); }); }, area: true, rows: 2 }),
          ocupado ? h('div', { role: 'status', style: { background: HD.warnBg, color: HD.warnText, border: '2px solid ' + HD.warn, borderRadius: 10, padding: 10, fontWeight: 800 } }, '⏳ ' + ocupado) : null,
          erroG ? h('div', { role: 'alert', style: { background: HD.badBg, color: HD.badText, border: '2px solid ' + HD.bad, borderRadius: 10, padding: 10, fontWeight: 800, whiteSpace: 'pre-wrap' } }, '⚠️ ' + erroG) : null,
          h(HdBtn, { label: bloq ? 'A guardar…' : (erroG ? '↻ Tentar outra vez' : '✓ Guardar'), kind: 'primary', full: true, disabled: bloq, onClick: guardar }),
          h(HdBtn, { label: 'Voltar às páginas', full: true, disabled: bloq, onClick: function () { setPainel(false); } })) : null,
        dlgSair ? h(HdModal, { titulo: 'Perder ' + paginas.length + ' página' + (paginas.length > 1 ? 's' : '') + '?', texto: 'As páginas ainda não foram guardadas. Se saíres agora perdem-se.' },
          h(HdBtn, { label: 'Perder páginas', kind: 'danger', full: true, onClick: function () { setDlgSair(false); sair(); } }),
          h(HdBtn, { label: 'Continuar a digitalizar', kind: 'primary', full: true, onClick: function () { setDlgSair(false); } })) : null);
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
      // Largar um ficheiro fora da zona não faz nada — e o navegador nunca o abre por cima da app.
      React.useEffect(function () {
        var bloqueia = function (e) { if (hwdArrastoTemFicheiros(e.dataTransfer)) e.preventDefault(); };
        window.addEventListener('dragover', bloqueia); window.addEventListener('drop', bloqueia);
        return function () { window.removeEventListener('dragover', bloqueia); window.removeEventListener('drop', bloqueia); };
      }, []);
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
      // Largar ficheiros: valida todos; os inválidos dão aviso claro, os válidos entram no formulário um a um.
      var soltar = function (files, destino, recarrega) {
        var r = hwdPreparaSoltos(files);
        if (r.erros.length) notify('error', (r.validos.length ? 'Não aceitei ' + r.erros.length + ' de ' + files.length + ' ficheiros:\n' : '') + r.erros.join('\n'));
        if (!r.validos.length) return;
        setView({ nome: 'ficheiro', row: null, fila: { files: r.validos, i: 0 }, destino: destino, recarrega: recarrega });
      };
      // Seguinte da fila (depois de guardar ou saltar); no fim volta à lista
      var seguinte = function (recarrega) {
        var fila = view.fila;
        if (fila && fila.i + 1 < fila.files.length) { setView({ nome: 'ficheiro', row: null, fila: { files: fila.files, i: fila.i + 1 }, destino: view.destino, recarrega: recarrega }); return; }
        voltarLista();
      };
      var guardarFicheiro = function (dados, file) {
        var edit = view.row, recarrega = view.recarrega;
        setGuardando(true);
        var op = edit ? hwdAtualizarFicheiro(edit, dados, file) : hwdCriarFicheiro(dados, file, view.destino);
        op.then(function (r) {
          setGuardando(false);
          if (r.erro) {
            if (r.validacao) { notify('error', r.erro.message); return; }
            var extra = r.sobra ? '\nO ficheiro enviado ficou no armazenamento: ' + r.sobra : '';
            notify('error', hwdTextoErro(r.op, r.erro, true) + extra);
            if (r.excecao && typeof window.mostrarErro === 'function') window.mostrarErro('Hauswart Documentos', r.erro);
            return;
          }
          notify(r.antigoSobra ? 'error' : 'ok', r.antigoSobra ? 'Guardado, mas o ficheiro antigo ficou no armazenamento: ' + r.antigoSobra : (edit ? 'Ficheiro atualizado.' : (view.destino === 'arquivo' ? 'Ficheiro arquivado.' : 'Ficheiro guardado.')));
          if (recarrega) recarrega();
          seguinte(recarrega);
        });
      };
      var corpo;
      if (view.nome === 'scanner') corpo = h(HdScanner, { key: 'scanner', destino: view.destino, notify: notify, onVoltar: voltarLista, onGuardado: function () { if (view.recarrega) view.recarrega(); voltarLista(); } });
      else if (view.nome === 'ficheiro') corpo = h(HdFichForm, { key: (view.row && view.row.id) || ('novo' + (view.fila ? '-' + view.fila.i : '')), inicial: view.row || {}, editando: !!view.row, guardando: guardando, onGuardar: guardarFicheiro, onVoltar: voltarLista,
        ficheiroInicial: view.fila ? view.fila.files[view.fila.i] : null,
        seq: view.fila && view.fila.files.length > 1 ? { n: view.fila.i + 1, total: view.fila.files.length } : null,
        onSaltar: function () { seguinte(view.recarrega); } });
      else if (view.nome === 'verficheiro') corpo = h(HdVerFicheiro, { key: 'v' + view.row.id, row: view.row, notify: notify, onVoltar: voltarLista, onEditar: function (r) { setView({ nome: 'ficheiro', row: r, recarrega: null }); } });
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
          tab === 'arquivo' ? h(HdArquivo, { notify: notify, onSoltar: function (fs, d, rec) { soltar(fs, d, rec); }, onVerFicheiro: function (r) { setView({ nome: 'verficheiro', row: r }); }, onDigitalizar: function (recarrega) { setView({ nome: 'scanner', recarrega: recarrega, destino: 'digitalizado' }); }, onEditar: function (r, recarrega) { setView({ nome: 'ficheiro', row: r, recarrega: recarrega }); }, onVer: function (r, auto) { setView({ nome: 'ver', row: r, auto: auto }); } }) : null,
          tab === 'ficheiros' ? h(HdFicheiros, { notify: notify, onVer: function (r) { setView({ nome: 'verficheiro', row: r }); }, onSoltar: function (fs, d, rec) { soltar(fs, d, rec); }, onDigitalizar: function (recarrega) { setView({ nome: 'scanner', recarrega: recarrega }); }, onEditar: function (r, recarrega) { setView({ nome: 'ficheiro', row: r, recarrega: recarrega }); } }) : null);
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
