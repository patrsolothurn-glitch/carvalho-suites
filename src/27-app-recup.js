// ══════════════════════════════════════════════════════════════════
// RECUPERAÇÃO — acompanhamento de uma operação (admin only)
// Tabelas recup_* (RLS: só o dono) + bucket privado 'recup' no Storage.
// Sem dados pessoais no código: data da operação, pé e telefones são
// preenchidos na app (Definições / 1.ª abertura) e vivem na base de dados.
// Regras: nunca .catch()/.finally() direto numa query Supabase (thenable)
// — passa sempre por rcQ(), que devolve uma Promise a sério.
// Hooks só ao nível dos componentes deste ficheiro (nunca componentes
// definidos dentro de outros componentes: perderiam o foco ao escrever).
// ══════════════════════════════════════════════════════════════════

var RC_BUCKET = 'recup';
var RC_H = React.createElement;
var RC_MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
var RC_DIAS_SEM = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

var RC_FASES = [
  { id: 'prep', nome: 'Preparação', emoji: '📝' },
  { id: 'dia', nome: 'Dia da operação', emoji: '🏥' },
  { id: 's0_2', nome: 'Semanas 0–2', emoji: '🛌', ini: 1, fim: 14 },
  { id: 's2_6', nome: 'Semanas 2–6', emoji: '🩼', ini: 15, fim: 42 },
  { id: 's6', nome: 'Semana 6+ (pós raio-X)', emoji: '🦶', ini: 43, fim: 84 },
  { id: 'longa', nome: 'Recuperação longa', emoji: '🚶', ini: 85, fim: 365 }
];
var RC_CARGAS = [
  { id: 'sem apoio', emoji: '🚫', nome: 'Sem apoio', desc: 'Não pousar o pé' },
  { id: 'parcial', emoji: '⚖️', nome: 'Parcial', desc: 'Apoio ligeiro' },
  { id: 'total', emoji: '✅', nome: 'Total', desc: 'Apoio completo' }
];
var RC_SAPATOS = [
  { id: 'pós-op', emoji: '🩴', nome: 'Pós-op', desc: 'Sapato pós-operatório' },
  { id: 'largo', emoji: '👟', nome: 'Largo', desc: 'Sapato largo' },
  { id: 'normal', emoji: '👞', nome: 'Normal', desc: 'Sapato normal' }
];
var RC_TIPOS_CONSULTA = ['controlo', 'tirar pontos', 'raio-X', 'fisio', 'outro'];
var RC_ANGULOS = [{ id: 'cima', nome: 'Cima' }, { id: 'lado', nome: 'Lado' }, { id: 'frente', nome: 'Frente' }];

// Pré-preenchimento da 1.ª abertura (tudo editável e apagável): [título, prazo em dias antes]
var RC_SEED_CHECKLIST = [
  ['Tirar fotos do pé ANTES (cima, lado, frente)', 3],
  ['Perguntar ao médico que medicação habitual parar e quando', 14],
  ['Arztzeugnis/baixa para a Arnold AG', 7],
  ['Confirmar com a Krankenkasse', 14],
  ['Muletas e sapato pós-op (o hospital dá?)', 7],
  ['Proteção de banho para o pé + banco de duche', 7],
  ['Almofada para elevar o pé + cold packs', 5],
  ['Tirar tapetes / arrumar casa para muletas', 3],
  ['Comida congelada', 3],
  ['Transporte ida e volta do hospital', 7],
  ['Mala do hospital', 1],
  ['Jejum: confirmar horas', 1]
];
var RC_SEED_ALERTAS = [
  'Febre acima de 38 °C',
  'Vermelhidão ou calor a aumentar na ferida',
  'Pus ou líquido a sair da ferida',
  'Dor forte que não passa com a medicação',
  'Dor/inchaço/calor na barriga da perna (possível trombose)',
  'Falta de ar ou dor no peito → 144 IMEDIATAMENTE'
];

// ── Datas (sempre dia local, nunca toISOString/UTC) ──────────────
function rcPad(n) { return n < 10 ? '0' + n : String(n); }
function rcStr(d) { return d.getFullYear() + '-' + rcPad(d.getMonth() + 1) + '-' + rcPad(d.getDate()); }
function rcHoje() { return rcStr(new Date()); }
function rcUTC(s) {
  var p = String(s).slice(0, 10).split('-');
  return Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
}
function rcDiff(a, b) { return Math.round((rcUTC(b) - rcUTC(a)) / 86400000); } // b − a, em dias
function rcSoma(s, n) {
  var t = new Date(rcUTC(s) + n * 86400000);
  return t.getUTCFullYear() + '-' + rcPad(t.getUTCMonth() + 1) + '-' + rcPad(t.getUTCDate());
}
function rcFmt(s) {
  if (!s) return '';
  var p = String(s).slice(0, 10).split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}
function rcFmtCurta(s) {
  if (!s) return '';
  var p = String(s).slice(0, 10).split('-');
  return parseInt(p[2], 10) + ' ' + RC_MESES[parseInt(p[1], 10) - 1];
}
function rcDiaSem(s) { return RC_DIAS_SEM[new Date(rcUTC(s)).getUTCDay()]; }
function rcHoraDe(ts) {
  if (!ts) return '';
  var d = new Date(ts);
  return isNaN(d.getTime()) ? '' : rcPad(d.getHours()) + ':' + rcPad(d.getMinutes());
}
function rcInt(s) {
  if (s === '' || s === null || s === undefined) return null;
  var n = parseInt(s, 10);
  return isNaN(n) ? null : n;
}
function rcNum(s) {
  if (s === '' || s === null || s === undefined) return null;
  var n = parseFloat(String(s).replace(',', '.'));
  return isNaN(n) ? null : n;
}
// Telefone: aceita espaços, pontos, parênteses, hífenes e 0041…; devolve só + e dígitos.
function rcTelLimpo(n) {
  var t = String(n || '').replace(/[^0-9+]/g, '');
  if (t.indexOf('00') === 0) t = '+' + t.slice(2);
  return t;
}
function rcTelValido(n) { return rcTelLimpo(n).replace(/\D/g, '').length >= 9; }
function rcTel(n) {
  return 'tel:' + rcTelLimpo(n);
}

// ── Lógica pura (testável) ───────────────────────────────────────
// d = dias desde a operação (negativo = antes). Semana = ceil(d/7) para d ≥ 1.
function rcSemana(d) { return d <= 0 ? 0 : Math.ceil(d / 7); }
function rcInfo(dataOp, hoje) {
  if (!dataOp) return null;
  var d = rcDiff(dataOp, hoje);
  var f;
  if (d < 0) f = RC_FASES[0];
  else if (d === 0) f = RC_FASES[1];
  else if (d <= 14) f = RC_FASES[2];
  else if (d <= 42) f = RC_FASES[3];
  else if (d <= 84) f = RC_FASES[4];
  else f = RC_FASES[5];
  return { d: d, fase: f, semana: rcSemana(d) };
}
function rcContador(info) {
  if (!info) return '';
  if (info.d < 0) return info.d === -1 ? 'Falta 1 dia' : 'Faltam ' + (-info.d) + ' dias';
  if (info.d === 0) return 'Hoje é o dia!';
  return 'Dia ' + info.d + ' de recuperação · Semana ' + info.semana;
}
// Progresso da fase em % e texto. Preparação = checklist; "Dia da operação" = cheio.
function rcProgresso(info, feitas, total) {
  if (!info) return { pct: 0, txt: '' };
  var f = info.fase;
  if (f.id === 'prep') {
    return { pct: total > 0 ? Math.round(feitas * 100 / total) : 0, txt: feitas + ' de ' + total + ' tarefas feitas' };
  }
  if (f.id === 'dia') return { pct: 100, txt: 'Boa sorte!' };
  var tam = f.fim - f.ini + 1;
  var dentro = Math.min(Math.max(info.d - f.ini + 1, 0), tam);
  return { pct: Math.round(dentro * 100 / tam), txt: 'Dia ' + dentro + ' de ' + tam + ' desta fase' };
}
// Tomas previstas para um dia, a partir dos horários da medicação.
function rcSlotsDoDia(meds, data) {
  var out = [];
  (meds || []).forEach(function (m) {
    if (!m.ativa) return;
    if (m.data_inicio && data < m.data_inicio) return;
    if (m.data_fim && data > m.data_fim) return;
    var hs = (m.horarios || []).slice().sort();
    hs.forEach(function (h, i) {
      var n = m.data_inicio ? rcDiff(m.data_inicio, data) * hs.length + i + 1 : null;
      if (m.total_doses !== null && m.total_doses !== undefined && n !== null && n > m.total_doses) return;
      out.push({ med: m, data: data, horario: h, n: n, total: m.total_doses, key: m.id + '|' + data + '|' + h });
    });
  });
  out.sort(function (a, b) { return a.horario < b.horario ? -1 : (a.horario > b.horario ? 1 : 0); });
  return out;
}
function rcPrazoData(dataOp, item) {
  if (!dataOp || item.prazo_dias_antes === null || item.prazo_dias_antes === undefined) return null;
  return rcSoma(dataOp, -item.prazo_dias_antes);
}
// Grupos da checklist: Atrasadas / Esta semana / Mais tarde / Feitas
function rcGruposChecklist(itens, dataOp, hoje) {
  var g = { atrasadas: [], semana: [], depois: [], feitas: [] };
  itens.forEach(function (it) {
    if (it.feito) { g.feitas.push(it); return; }
    var prazo = rcPrazoData(dataOp, it);
    if (prazo === null) g.depois.push(it);
    else if (prazo < hoje) g.atrasadas.push(it);
    else if (prazo <= rcSoma(hoje, 7)) g.semana.push(it);
    else g.depois.push(it);
  });
  return g;
}
function rcProximaConsulta(consultas, hoje) {
  var l = consultas.filter(function (c) { return !c.feita && c.data >= hoje; });
  l.sort(function (a, b) {
    var ka = a.data + ' ' + (a.hora || ''), kb = b.data + ' ' + (b.hora || '');
    return ka < kb ? -1 : (ka > kb ? 1 : 0);
  });
  return l[0] || null;
}
function rcStockBaixo(meds) {
  return (meds || []).filter(function (m) { return m.ativa && m.stock !== null && m.stock !== undefined && m.stock <= 3; });
}

// ── Acesso a dados ───────────────────────────────────────────────
// Devolve uma Promise a sério (a query é só um thenable): erros viram rejeição.
function rcQ(query) {
  return query.then(function (res) {
    if (res && res.error) throw res.error;
    return res;
  });
}
function rcLerTudo(db, hoje) {
  var desde = rcSoma(hoje, -14); // tomas: só as últimas duas semanas (a contagem "N de T" é calculada)
  return Promise.all([
    rcQ(db.from('recup_config').select('*').limit(1)),
    rcQ(db.from('recup_checklist').select('*').order('ordem').order('created_at')),
    rcQ(db.from('recup_perguntas').select('*').order('created_at')),
    rcQ(db.from('recup_medicacao').select('*').order('created_at')),
    rcQ(db.from('recup_tomas').select('*').gte('data', desde)),
    rcQ(db.from('recup_diario').select('*').order('data', { ascending: false }).limit(400)),
    rcQ(db.from('recup_fotos').select('*').order('data', { ascending: false }).order('created_at', { ascending: false })),
    rcQ(db.from('recup_consultas').select('*').order('data').order('hora')),
    rcQ(db.from('recup_alertas').select('*').order('ordem').order('created_at')),
    rcQ(db.from('recup_contactos').select('*').order('ordem').order('created_at'))
  ]).then(function (r) {
    return {
      config: (r[0].data || [])[0] || null,
      checklist: r[1].data || [],
      perguntas: r[2].data || [],
      medicacao: r[3].data || [],
      tomas: r[4].data || [],
      diario: r[5].data || [],
      fotos: r[6].data || [],
      consultas: r[7].data || [],
      alertas: r[8].data || [],
      contactos: r[9].data || []
    };
  });
}
function rcCriarConfig(db, uid) {
  return db.from('recup_config').insert({ owner_id: uid }).then(function (res) {
    // 23505 = outro aparelho criou a linha ao mesmo tempo: serve na mesma
    if (res && res.error && res.error.code !== '23505') throw res.error;
    return true;
  });
}
// Pré-preenche checklist e sinais de alerta UMA vez. A marca seed_feito é
// "reservada" primeiro (update condicional), por isso dois aparelhos a abrir
// ao mesmo tempo não duplicam. Se a escrita falhar, a marca é desfeita.
function rcSemear(db, uid, dados) {
  var cfg = dados.config;
  return rcQ(db.from('recup_config').update({ seed_feito: true }).eq('id', cfg.id).eq('seed_feito', false).select('id')).then(function (res) {
    if (!res.data || res.data.length === 0) return false;
    var cl = RC_SEED_CHECKLIST.map(function (x, i) {
      return { owner_id: uid, titulo: x[0], prazo_dias_antes: x[1], feito: false, ordem: i + 1 };
    });
    var al = RC_SEED_ALERTAS.map(function (t, i) { return { owner_id: uid, texto: t, ordem: i + 1 }; });
    var p1 = dados.checklist.length === 0 ? rcQ(db.from('recup_checklist').insert(cl)) : Promise.resolve(null);
    return p1.then(function () {
      return dados.alertas.length === 0 ? rcQ(db.from('recup_alertas').insert(al)) : null;
    }).then(function () { return true; }).catch(function (e) {
      return db.from('recup_config').update({ seed_feito: false }).eq('id', cfg.id).then(function () { throw e; });
    });
  });
}
// Interruptor global (usado pelo menu e pelas Definições da suite)
// Estado para o menu da suite: { ativo, data_operacao } ou null (sem linha).
window.recupLerEstado = function () {
  var db = window.supabaseClient;
  if (!db) return Promise.resolve(null);
  return rcQ(db.from('recup_config').select('id, ativo, data_operacao').limit(1)).then(function (res) {
    var c = (res.data || [])[0];
    return c ? { ativo: c.ativo !== false, data_operacao: c.data_operacao || null } : null;
  });
};
// Dia de calendário na Suíça (muda à meia-noite de lá, não 24 h depois de agora)
function rcHojeSuica() {
  try {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(p)) return p;
  } catch (e) { console.error('[recup] data da Suíça:', e); }
  return rcHoje();
}
// Texto do cartão do hub ou null (desligada, sem data, ou a partir do dia seguinte)
function rcTextoHub(estado, hoje) {
  if (!estado || estado.ativo === false || !estado.data_operacao) return null;
  var d = rcDiff(hoje, estado.data_operacao); // dias que faltam
  if (d < 0) return null;
  if (d === 0) return '🦶 Hoje é o dia da operação. Boa sorte!';
  if (d === 1) return '🦶 Operação: é amanhã!';
  return '🦶 Operação: faltam ' + d + ' dias';
}
function RcCartaoHub(p) {
  var txt = rcTextoHub(p.estado, rcHojeSuica());
  if (!txt) return null;
  var d = rcDiff(rcHojeSuica(), p.estado.data_operacao);
  return RC_H('button', { type: 'button', onClick: p.onAbrir, style: { display: 'block', width: '100%', boxSizing: 'border-box', textAlign: 'left', background: 'linear-gradient(135deg,#7C3F12,#A0522D)', color: '#fff', border: '3px solid #4A2508', borderRadius: 18, padding: '16px 18px', marginBottom: 14, cursor: 'pointer', fontFamily: 'inherit' } },
    RC_H('div', { style: { fontSize: 22, fontWeight: 900, lineHeight: 1.2 } }, txt),
    d > 0 && RC_H('div', { style: { fontSize: 15, fontWeight: 800, marginTop: 4 } }, rcFmt(p.estado.data_operacao)));
}
window.recupGravarAtivo = function (uid, ativo) {
  var db = window.supabaseClient;
  if (!db) return Promise.reject(new Error('Sem ligação à base de dados.'));
  return rcQ(db.from('recup_config').select('id').limit(1)).then(function (res) {
    var c = (res.data || [])[0];
    if (c) return rcQ(db.from('recup_config').update({ ativo: ativo }).eq('id', c.id));
    return rcQ(db.from('recup_config').insert({ owner_id: uid, ativo: ativo }));
  }).then(function () { return ativo; });
};

// Converte SEMPRE para JPEG (HEIC/PNG/WebP incluídos: o navegador descodifica e o canvas volta a codificar),
// com no máx. maxLado px no lado maior e abaixo de maxBytes (o bucket só aceita image/jpeg até 3 MB).
// Se ficar grande, baixa a qualidade e depois o tamanho. Nunca base64 na base de dados.
function rcComprimir(file, maxLado, maxBytes) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
      if (!w0 || !h0) { reject(new Error('Não consegui ler a foto.')); return; }
      var tentativas = [[maxLado, 0.82], [maxLado, 0.7], [Math.round(maxLado * 0.8), 0.6], [Math.round(maxLado * 0.6), 0.5]];
      function passo(i) {
        var lado = tentativas[i][0], q = tentativas[i][1];
        var esc = Math.min(1, lado / Math.max(w0, h0));
        var w = Math.max(1, Math.round(w0 * esc)), h = Math.max(1, Math.round(h0 * esc));
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var g = canvas.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); // PNG com transparência não fica preto
        g.drawImage(img, 0, 0, w, h);
        canvas.toBlob(function (blob) {
          if (!blob || blob.type !== 'image/jpeg') { reject(new Error('Falha ao converter a foto para JPEG.')); return; }
          if (blob.size <= maxBytes) { resolve(blob); return; }
          if (i + 1 < tentativas.length) { passo(i + 1); return; }
          reject(new Error('A foto continua grande demais depois de reduzida.'));
        }, 'image/jpeg', q);
      }
      passo(0);
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Não consegui ler a foto (formato não suportado neste aparelho).')); };
    img.src = url;
  });
}

// ── Peças de interface ───────────────────────────────────────────
function rcInp() {
  return { width: '100%', padding: '13px 14px', borderRadius: 12, border: '2px solid ' + T.border, background: T.surface2, color: T.text, fontSize: 16, boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit' };
}
function RcBtn(p) {
  var t = p.tipo || 'neutro';
  var base = { border: 'none', borderRadius: 14, padding: p.grande ? '18px 16px' : '12px 16px', fontSize: p.grande ? 18 : 15, fontWeight: 900, cursor: p.disabled ? 'default' : 'pointer', width: p.larga ? '100%' : undefined, opacity: p.disabled ? 0.55 : 1, boxSizing: 'border-box', fontFamily: 'inherit' };
  if (t === 'ouro') { base.background = 'linear-gradient(135deg,' + T.gold + ',' + T.goldL + ')'; base.color = T.bg; }
  else if (t === 'vermelho') { base.background = '#DC2626'; base.color = '#fff'; }
  else if (t === 'verde') { base.background = '#16A34A'; base.color = '#fff'; }
  else if (t === 'contorno') { base.background = 'none'; base.border = '2px solid ' + T.border; base.color = T.text; }
  else if (t === 'perigo') { base.background = 'none'; base.border = '2px solid rgba(239,68,68,0.55)'; base.color = '#EF4444'; }
  else { base.background = T.surface2; base.color = T.text; base.border = '2px solid ' + T.border; }
  return RC_H('button', { type: 'button', onClick: p.onClick, disabled: p.disabled, style: Object.assign(base, p.style || {}) }, p.children);
}
function RcCampo(p) {
  return RC_H('div', { style: { marginBottom: 14 } },
    RC_H('div', { style: { fontSize: 12, fontWeight: 800, color: T.muted, marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' } }, p.label),
    p.children,
    p.dica && RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 5 } }, p.dica)
  );
}
function RcTexto(p) {
  return RC_H(RcCampo, { label: p.label, dica: p.dica },
    RC_H(p.multi ? 'textarea' : 'input', {
      autoComplete: 'off', value: p.value, rows: p.multi ? 3 : undefined,
      type: p.multi ? undefined : (p.type || 'text'), inputMode: p.inputMode,
      placeholder: p.placeholder || '', style: rcInp(),
      onChange: function (e) { p.onChange(e.target.value); }
    })
  );
}
function RcFolha(p) {
  return RC_H('div', { style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.72)', zIndex: 500, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' } },
    RC_H('div', { style: { background: T.surface, color: T.text, width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', borderRadius: '22px 22px 0 0', border: '2px solid ' + T.goldBrd, padding: '18px 16px 28px', boxSizing: 'border-box' } },
      RC_H('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 10 } },
        RC_H('div', { style: { fontWeight: 900, fontSize: 19 } }, p.titulo),
        RC_H('button', { type: 'button', onClick: p.onClose, 'aria-label': 'Fechar', style: { background: T.surface2, border: '2px solid ' + T.border, color: T.text, borderRadius: 12, width: 42, height: 42, fontSize: 18, cursor: 'pointer', flexShrink: 0 } }, '✕')
      ),
      p.children
    )
  );
}
function RcConfirmar(p) {
  return RC_H('div', { style: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.78)', zIndex: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22 } },
    RC_H('div', { style: { background: T.surface, color: T.text, border: '2px solid ' + T.goldBrd, borderRadius: 20, padding: 22, maxWidth: 360, width: '100%' } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 18, marginBottom: 8 } }, p.titulo),
      RC_H('div', { style: { color: T.muted, fontSize: 14, lineHeight: 1.5, marginBottom: 18 } }, p.texto),
      RC_H('div', { style: { display: 'flex', gap: 10 } },
        RC_H(RcBtn, { tipo: 'contorno', onClick: p.onNao, style: { flex: 1 }, disabled: p.busy }, 'Cancelar'),
        RC_H(RcBtn, { tipo: p.tipo || 'vermelho', onClick: p.onSim, style: { flex: 1 }, disabled: p.busy }, p.busy ? 'A guardar…' : (p.rotulo || 'Apagar'))
      )
    )
  );
}
function RcCartao(p) {
  return RC_H('div', { onClick: p.onClick, style: Object.assign({ background: T.surface, border: '2px solid ' + (p.borda || T.goldBrd), borderRadius: 18, padding: 16, marginBottom: 14, color: T.text, boxSizing: 'border-box' }, p.style || {}) }, p.children);
}
function RcTitulo(p) {
  return RC_H('div', { style: { fontSize: 13, fontWeight: 900, color: T.gold, letterSpacing: '0.07em', textTransform: 'uppercase', margin: '4px 2px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 } },
    RC_H('span', null, p.children), p.direita || null);
}
function RcVazio(p) {
  return RC_H('div', { style: { textAlign: 'center', color: T.muted, padding: '26px 12px', fontSize: 14, lineHeight: 1.5 } },
    RC_H('div', { style: { fontSize: 38, marginBottom: 8 } }, p.emoji || '📭'), p.children);
}
function RcSeletor(p) { // botões grandes de escolha única
  return RC_H('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + (p.colunas || p.opcoes.length) + ',1fr)', gap: 8 } },
    p.opcoes.map(function (o) {
      var sel = p.value === o.id;
      return RC_H('button', {
        key: o.id, type: 'button', onClick: function () { p.onChange(sel && p.limpavel ? null : o.id); },
        style: { padding: '13px 6px', borderRadius: 14, border: '3px solid ' + (sel ? T.gold : T.border), background: sel ? T.goldDim : T.surface2, color: T.text, fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }
      }, o.emoji ? RC_H('div', { style: { fontSize: 22, marginBottom: 2 } }, o.emoji) : null, o.nome);
    })
  );
}
function RcCheck(p) {
  return RC_H('button', { type: 'button', onClick: function () { p.onChange(!p.value); }, style: { display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', color: T.text, fontSize: 15, fontWeight: 700, cursor: 'pointer', padding: '6px 0', fontFamily: 'inherit' } },
    RC_H('span', { style: { width: 28, height: 28, borderRadius: 8, border: '3px solid ' + (p.value ? '#16A34A' : T.border), background: p.value ? '#16A34A' : 'none', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 } }, p.value ? '✓' : ''),
    p.children);
}

// ── Linha de toma (Hoje e Medicação) ─────────────────────────────
function RcTomaLinha(p) {
  var s = p.slot, c = p.ctx;
  var toma = c.tomaMap[s.key];
  var tomado = !!(toma && toma.tomado);
  var ocup = !!c.ocupado[s.key];
  var m = s.med;
  var rotulo = s.total !== null && s.total !== undefined && s.n !== null ? 'Injeção ' + s.n + ' de ' + s.total : null;
  return RC_H('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid ' + T.border } },
    RC_H('div', { style: { fontWeight: 900, fontSize: 18, minWidth: 58, color: tomado ? '#16A34A' : T.text } }, s.horario),
    RC_H('div', { style: { flex: 1, minWidth: 0 } },
      RC_H('div', { style: { fontWeight: 800, fontSize: 16 } }, m.nome),
      RC_H('div', { style: { fontSize: 13, color: T.muted } }, [m.dose, rotulo].filter(Boolean).join(' · ')),
      tomado && toma.hora_real && RC_H('div', { style: { fontSize: 12, color: '#16A34A', fontWeight: 700 } }, '✓ Tomado às ' + rcHoraDe(toma.hora_real))
    ),
    tomado
      ? RC_H(RcBtn, { tipo: 'contorno', disabled: ocup, onClick: function () { c.marcarToma(s, false); }, style: { padding: '10px 12px', fontSize: 13 } }, 'Desfazer')
      : RC_H(RcBtn, { tipo: 'verde', disabled: ocup, onClick: function () { c.marcarToma(s, true); }, style: { padding: '14px 18px', fontSize: 16 } }, ocup ? '…' : 'Tomado')
  );
}

// ══════════════════════════════════════════════════════════════════
// Ecrã HOJE
// ══════════════════════════════════════════════════════════════════
function RcEstadoModal(p) { // editar carga ou sapato (+ data do próximo sapato)
  var c = p.ctx, cfg = c.cfg;
  var ehCarga = p.modo === 'carga';
  var s1 = React.useState(ehCarga ? (cfg.carga_atual || null) : (cfg.sapato_atual || null)); var val = s1[0], setVal = s1[1];
  var s2 = React.useState(cfg.proximo_sapato_data || ''); var prox = s2[0], setProx = s2[1];
  var s3 = React.useState(false); var busy = s3[0], setBusy = s3[1];
  function guardar() {
    setBusy(true);
    var upd = ehCarga ? { carga_atual: val } : { sapato_atual: val, proximo_sapato_data: prox || null };
    c.gravar(c.db.from('recup_config').update(upd).eq('id', cfg.id), ehCarga ? 'guardar a carga' : 'guardar o sapato').then(function (ok) {
      setBusy(false);
      if (ok) p.onClose();
    });
  }
  return RC_H(RcFolha, { titulo: ehCarga ? 'Carga atual' : 'Sapato atual', onClose: p.onClose },
    RC_H(RcSeletor, { opcoes: ehCarga ? RC_CARGAS : RC_SAPATOS, value: val, onChange: setVal }),
    val && RC_H('div', { style: { fontSize: 13, color: T.muted, margin: '10px 2px 0' } }, (ehCarga ? RC_CARGAS : RC_SAPATOS).filter(function (o) { return o.id === val; })[0].desc),
    !ehCarga && RC_H('div', { style: { marginTop: 16 } },
      RC_H(RcCampo, { label: 'Data do próximo sapato (opcional)' },
        RC_H('input', { type: 'date', autoComplete: 'off', value: prox, onChange: function (e) { setProx(e.target.value); }, style: rcInp() }))),
    RC_H('div', { style: { marginTop: 18 } },
      RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !val, onClick: guardar }, busy ? 'A guardar…' : 'Guardar'))
  );
}

function RcHoje(p) {
  var c = p.ctx, d = c.dados, cfg = c.cfg, info = c.info;
  var s1 = React.useState(null); var modal = s1[0], setModal = s1[1];
  var feitas = d.checklist.filter(function (i) { return i.feito; }).length;
  var prog = rcProgresso(info, feitas, d.checklist.length);
  var slots = rcSlotsDoDia(d.medicacao, c.hoje);
  var baixo = rcStockBaixo(d.medicacao);
  var prox = rcProximaConsulta(d.consultas, c.hoje);
  var carga = RC_CARGAS.filter(function (o) { return o.id === cfg.carga_atual; })[0];
  var sapato = RC_SAPATOS.filter(function (o) { return o.id === cfg.sapato_atual; })[0];
  var diarioHoje = d.diario.filter(function (x) { return x.data === c.hoje; })[0];
  var urgentes = [];
  if (info.d <= 0) {
    var g = rcGruposChecklist(d.checklist, cfg.data_operacao, c.hoje);
    urgentes = g.atrasadas.concat(g.semana);
  }
  function cartaoEstado(modo, tit, o, extra) {
    return RC_H('button', { type: 'button', onClick: function () { setModal(modo); }, style: { background: T.surface, border: '2px solid ' + T.goldBrd, borderRadius: 18, padding: '16px 12px', color: T.text, textAlign: 'center', cursor: 'pointer', fontFamily: 'inherit' } },
      RC_H('div', { style: { fontSize: 11, fontWeight: 900, color: T.muted, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 } }, tit),
      RC_H('div', { style: { fontSize: 34 } }, o ? o.emoji : '❔'),
      RC_H('div', { style: { fontSize: 19, fontWeight: 900, marginTop: 2 } }, o ? o.nome : 'Definir'),
      extra ? RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 4 } }, extra) : null,
      RC_H('div', { style: { fontSize: 11, color: T.gold, fontWeight: 800, marginTop: 6 } }, '✏️ tocar para editar'));
  }
  var extraSapato = cfg.proximo_sapato_data ? 'Próximo: ' + rcFmtCurta(cfg.proximo_sapato_data) + (rcDiff(c.hoje, cfg.proximo_sapato_data) > 0 ? ' (em ' + rcDiff(c.hoje, cfg.proximo_sapato_data) + ' d)' : '') : null;

  return RC_H('div', null,
    RC_H(RcCartao, { borda: T.gold, style: { textAlign: 'center', padding: '22px 14px' } },
      RC_H('div', { style: { fontSize: 38, fontWeight: 900, lineHeight: 1.15 } }, rcContador(info)),
      RC_H('div', { style: { color: T.muted, fontSize: 13, marginTop: 6 } }, rcDiaSem(c.hoje) + ', ' + rcFmt(c.hoje))
    ),
    RC_H(RcCartao, null,
      RC_H('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } },
        RC_H('span', { style: { fontSize: 28 } }, info.fase.emoji),
        RC_H('div', null,
          RC_H('div', { style: { fontSize: 11, fontWeight: 900, color: T.muted, letterSpacing: '0.08em' } }, 'FASE ATUAL'),
          RC_H('div', { style: { fontSize: 19, fontWeight: 900 } }, info.fase.nome))),
      RC_H('div', { style: { height: 16, borderRadius: 10, background: T.surface2, border: '1px solid ' + T.border, overflow: 'hidden' } },
        RC_H('div', { style: { width: prog.pct + '%', height: '100%', background: 'linear-gradient(90deg,' + T.gold + ',' + T.goldL + ')' } })),
      RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 6, fontWeight: 700 } }, prog.pct + '% · ' + prog.txt)
    ),
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 } },
      cartaoEstado('carga', 'Carga', carga, carga ? carga.desc : null),
      cartaoEstado('sapato', 'Sapato', sapato, extraSapato)),

    RC_H(RcTitulo, { direita: RC_H('button', { type: 'button', onClick: function () { c.ir('medicacao'); }, style: { background: 'none', border: 'none', color: T.gold, fontWeight: 800, fontSize: 13, cursor: 'pointer' } }, 'Ver tudo ›') }, '💊 Medicação de hoje'),
    RC_H(RcCartao, { style: { paddingTop: 6, paddingBottom: 6 } },
      baixo.map(function (m) {
        return RC_H('div', { key: 'b' + m.id, role: 'alert', style: { background: 'rgba(239,68,68,0.14)', border: '2px solid #EF4444', borderRadius: 12, padding: '10px 12px', margin: '8px 0', fontWeight: 800, fontSize: 14 } }, '⚠️ Stock baixo: ' + m.nome + ' (' + m.stock + ' restantes)');
      }),
      slots.length === 0
        ? RC_H('div', { style: { color: T.muted, fontSize: 14, padding: '14px 4px' } }, d.medicacao.length === 0 ? 'Ainda sem medicação. Adiciona em Medicação.' : 'Sem tomas previstas para hoje.')
        : slots.map(function (s) { return RC_H(RcTomaLinha, { key: s.key, slot: s, ctx: c }); })
    ),

    RC_H(RcTitulo, { direita: RC_H('button', { type: 'button', onClick: function () { c.ir('consultas'); }, style: { background: 'none', border: 'none', color: T.gold, fontWeight: 800, fontSize: 13, cursor: 'pointer' } }, 'Ver tudo ›') }, '🩺 Próxima consulta'),
    RC_H(RcCartao, null,
      prox
        ? RC_H('div', null,
          RC_H('div', { style: { fontSize: 20, fontWeight: 900 } }, rcDiaSem(prox.data) + ', ' + rcFmt(prox.data) + (prox.hora ? ' às ' + prox.hora : '')),
          RC_H('div', { style: { fontSize: 14, color: T.muted, marginTop: 4 } }, [prox.tipo, prox.local].filter(Boolean).join(' · ') + ' · ' + (rcDiff(c.hoje, prox.data) === 0 ? 'hoje' : (rcDiff(c.hoje, prox.data) === 1 ? 'amanhã' : 'em ' + rcDiff(c.hoje, prox.data) + ' dias'))))
        : RC_H('div', { style: { color: T.muted, fontSize: 14 } }, 'Sem consultas marcadas.')
    ),

    urgentes.length > 0 && RC_H('div', null,
      RC_H(RcTitulo, { direita: RC_H('button', { type: 'button', onClick: function () { c.ir('checklist'); }, style: { background: 'none', border: 'none', color: T.gold, fontWeight: 800, fontSize: 13, cursor: 'pointer' } }, 'Checklist ›') }, '✅ Tarefas a chegar'),
      RC_H(RcCartao, { style: { paddingTop: 6, paddingBottom: 6 } },
        urgentes.slice(0, 6).map(function (it) {
          var prazo = rcPrazoData(cfg.data_operacao, it);
          var atras = prazo !== null && prazo < c.hoje;
          return RC_H('div', { key: it.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid ' + T.border } },
            RC_H('button', { type: 'button', 'aria-label': 'Marcar como feita', onClick: function () { c.alternarChecklist(it); }, style: { width: 34, height: 34, borderRadius: 10, border: '3px solid ' + T.border, background: 'none', cursor: 'pointer', flexShrink: 0 } }),
            RC_H('div', { style: { flex: 1, fontWeight: 700, fontSize: 15 } }, it.titulo),
            RC_H('span', { style: { fontSize: 11, fontWeight: 900, color: '#fff', background: atras ? '#DC2626' : T.orange, borderRadius: 10, padding: '3px 8px', whiteSpace: 'nowrap' } }, atras ? 'atrasada' : 'até ' + rcFmtCurta(prazo)));
        }),
        urgentes.length > 6 && RC_H('div', { style: { color: T.muted, fontSize: 12, padding: '8px 0' } }, '+ ' + (urgentes.length - 6) + ' mais na checklist')
      )
    ),

    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, style: { marginBottom: 12 }, onClick: function () { c.abrirDiario(c.hoje); } }, diarioHoje ? '📝 Como estou hoje (já registado — editar)' : '📝 Como estou hoje'),
    RC_H(RcBtn, { tipo: 'vermelho', grande: true, larga: true, onClick: function () { c.ir('alertas'); } }, '🚨 Sinais de alerta'),

    modal && RC_H(RcEstadoModal, { modo: modal, ctx: c, onClose: function () { setModal(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// CHECKLIST
// ══════════════════════════════════════════════════════════════════
function RcChecklistForm(p) {
  var c = p.ctx, it = p.item;
  var s1 = React.useState(it ? it.titulo : ''); var titulo = s1[0], setTitulo = s1[1];
  var s2 = React.useState(it && it.prazo_dias_antes !== null && it.prazo_dias_antes !== undefined ? String(it.prazo_dias_antes) : ''); var prazo = s2[0], setPrazo = s2[1];
  var s3 = React.useState(it ? (it.nota || '') : ''); var nota = s3[0], setNota = s3[1];
  var s4 = React.useState(false); var busy = s4[0], setBusy = s4[1];
  var s5 = React.useState(false); var confApagar = s5[0], setConfApagar = s5[1];
  function guardar() {
    if (!titulo.trim()) return;
    setBusy(true);
    var pl = { titulo: titulo.trim(), prazo_dias_antes: rcInt(prazo), nota: nota.trim() || null };
    var q;
    if (it) q = c.db.from('recup_checklist').update(pl).eq('id', it.id);
    else {
      var maxOrd = c.dados.checklist.reduce(function (m, x) { return Math.max(m, x.ordem || 0); }, 0);
      q = c.db.from('recup_checklist').insert(Object.assign({ owner_id: c.userId, feito: false, ordem: maxOrd + 1 }, pl));
    }
    c.gravar(q, 'guardar a tarefa').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_checklist').delete().eq('id', it.id), 'apagar a tarefa').then(function (ok) { setBusy(false); if (ok) { setConfApagar(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: it ? 'Editar tarefa' : 'Nova tarefa', onClose: p.onClose },
    RC_H(RcTexto, { label: 'Tarefa', value: titulo, onChange: setTitulo, placeholder: 'Ex: Comprar muletas' }),
    RC_H(RcTexto, { label: 'Prazo (dias antes da operação)', value: prazo, onChange: setPrazo, type: 'number', inputMode: 'numeric', placeholder: 'vazio = sem prazo', dica: '7 = uma semana antes. Deixa vazio para não ter prazo.' }),
    RC_H(RcTexto, { label: 'Nota', value: nota, onChange: setNota, multi: true }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !titulo.trim(), onClick: guardar }, busy ? 'A guardar…' : (it ? 'Guardar alterações' : 'Adicionar')),
    it && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConfApagar(true); } }, '🗑️ Apagar tarefa'),
    confApagar && RC_H(RcConfirmar, { titulo: 'Apagar esta tarefa?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConfApagar(false); }, onSim: apagar })
  );
}
function RcChecklist(p) {
  var c = p.ctx, cfg = c.cfg;
  var s1 = React.useState(null); var form = s1[0], setForm = s1[1]; // null | 'novo' | item
  var g = rcGruposChecklist(c.dados.checklist, cfg.data_operacao, c.hoje);
  function linha(it, cor) {
    var prazo = rcPrazoData(cfg.data_operacao, it);
    return RC_H('div', { key: it.id, style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 0', borderTop: '1px solid ' + T.border } },
      RC_H('button', { type: 'button', 'aria-label': it.feito ? 'Desmarcar' : 'Marcar como feita', onClick: function () { c.alternarChecklist(it); }, style: { width: 38, height: 38, borderRadius: 11, border: '3px solid ' + (it.feito ? '#16A34A' : T.border), background: it.feito ? '#16A34A' : 'none', color: '#fff', fontSize: 20, cursor: 'pointer', flexShrink: 0 } }, it.feito ? '✓' : ''),
      RC_H('div', { style: { flex: 1, minWidth: 0 } },
        RC_H('div', { style: { fontWeight: 700, fontSize: 15, textDecoration: it.feito ? 'line-through' : 'none', opacity: it.feito ? 0.6 : 1 } }, it.titulo),
        RC_H('div', { style: { fontSize: 12, color: cor || T.muted, fontWeight: 700 } }, prazo ? 'até ' + rcFmt(prazo) + ' (D-' + it.prazo_dias_antes + ')' : 'sem prazo'),
        it.nota && RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 2 } }, it.nota)),
      RC_H('button', { type: 'button', 'aria-label': 'Editar', onClick: function () { setForm(it); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '8px 10px', cursor: 'pointer', fontSize: 15 } }, '✏️'));
  }
  function grupo(tit, lista, cor) {
    if (lista.length === 0) return null;
    return RC_H('div', { key: tit },
      RC_H(RcTitulo, null, tit + ' (' + lista.length + ')'),
      RC_H(RcCartao, { borda: cor || T.goldBrd, style: { paddingTop: 2, paddingBottom: 2 } }, lista.map(function (it) { return linha(it, cor); })));
  }
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 22 } }, 'Checklist'),
      RC_H(RcBtn, { tipo: 'ouro', onClick: function () { setForm('novo'); } }, '+ Nova')),
    c.dados.checklist.length === 0 && RC_H(RcVazio, { emoji: '✅' }, 'Sem tarefas. Toca em “+ Nova”.'),
    grupo('Atrasadas', g.atrasadas, '#DC2626'),
    grupo('Esta semana', g.semana, T.orange),
    grupo('Mais tarde', g.depois),
    grupo('Feitas', g.feitas, '#16A34A'),
    form && RC_H(RcChecklistForm, { ctx: c, item: form === 'novo' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// MEDICAÇÃO
// ══════════════════════════════════════════════════════════════════
function RcMedForm(p) {
  var c = p.ctx, m = p.med;
  var s1 = React.useState(m ? m.nome : ''); var nome = s1[0], setNome = s1[1];
  var s2 = React.useState(m ? (m.dose || '') : ''); var dose = s2[0], setDose = s2[1];
  var s3 = React.useState(m ? (m.horarios || []).slice().sort() : []); var horarios = s3[0], setHorarios = s3[1];
  var s4 = React.useState(''); var novaHora = s4[0], setNovaHora = s4[1];
  var s5 = React.useState(m ? (m.data_inicio || '') : c.hoje); var ini = s5[0], setIni = s5[1];
  var s6 = React.useState(m ? (m.data_fim || '') : ''); var fim = s6[0], setFim = s6[1];
  var s7 = React.useState(m && m.total_doses !== null && m.total_doses !== undefined ? String(m.total_doses) : ''); var total = s7[0], setTotal = s7[1];
  var s8 = React.useState(m && m.stock !== null && m.stock !== undefined ? String(m.stock) : ''); var stock = s8[0], setStock = s8[1];
  var s9 = React.useState(m ? (m.nota || '') : ''); var nota = s9[0], setNota = s9[1];
  var s10 = React.useState(m ? m.ativa !== false : true); var ativa = s10[0], setAtiva = s10[1];
  var s11 = React.useState(false); var busy = s11[0], setBusy = s11[1];
  var s12 = React.useState(false); var confApagar = s12[0], setConfApagar = s12[1];
  function addHora() {
    if (!novaHora || horarios.indexOf(novaHora) !== -1) return;
    setHorarios(horarios.concat([novaHora]).sort());
    setNovaHora('');
  }
  function guardar() {
    if (!nome.trim()) return;
    setBusy(true);
    var pl = { nome: nome.trim(), dose: dose.trim() || null, horarios: horarios, data_inicio: ini || null, data_fim: fim || null, total_doses: rcInt(total), stock: rcInt(stock), nota: nota.trim() || null, ativa: ativa };
    var q = m ? c.db.from('recup_medicacao').update(pl).eq('id', m.id) : c.db.from('recup_medicacao').insert(Object.assign({ owner_id: c.userId }, pl));
    c.gravar(q, 'guardar a medicação').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_medicacao').delete().eq('id', m.id), 'apagar a medicação').then(function (ok) { setBusy(false); if (ok) { setConfApagar(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: m ? 'Editar medicação' : 'Nova medicação', onClose: p.onClose },
    RC_H(RcTexto, { label: 'Nome', value: nome, onChange: setNome, placeholder: 'Ex: Paracetamol' }),
    RC_H(RcTexto, { label: 'Dose', value: dose, onChange: setDose, placeholder: 'Ex: 1 comprimido / 40 mg' }),
    RC_H(RcCampo, { label: 'Horários das tomas', dica: horarios.length === 0 ? 'Sem horários não aparecem tomas.' : null },
      RC_H('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 } },
        horarios.map(function (h) {
          return RC_H('button', { key: h, type: 'button', onClick: function () { setHorarios(horarios.filter(function (x) { return x !== h; })); }, style: { background: T.goldDim, border: '2px solid ' + T.gold, color: T.text, borderRadius: 20, padding: '8px 14px', fontWeight: 900, fontSize: 15, cursor: 'pointer' } }, h + ' ✕');
        })),
      RC_H('div', { style: { display: 'flex', gap: 8 } },
        RC_H('input', { type: 'time', autoComplete: 'off', value: novaHora, onChange: function (e) { setNovaHora(e.target.value); }, style: Object.assign(rcInp(), { flex: 1 }) }),
        RC_H(RcBtn, { tipo: 'neutro', onClick: addHora, disabled: !novaHora }, '+ Hora'))),
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
      RC_H(RcCampo, { label: 'Início' }, RC_H('input', { type: 'date', autoComplete: 'off', value: ini, onChange: function (e) { setIni(e.target.value); }, style: rcInp() })),
      RC_H(RcCampo, { label: 'Fim' }, RC_H('input', { type: 'date', autoComplete: 'off', value: fim, onChange: function (e) { setFim(e.target.value); }, style: rcInp() }))),
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 } },
      RC_H(RcTexto, { label: 'Total de doses', value: total, onChange: setTotal, type: 'number', inputMode: 'numeric', placeholder: 'só injeções', dica: 'Mostra “Injeção N de T”.' }),
      RC_H(RcTexto, { label: 'Stock', value: stock, onChange: setStock, type: 'number', inputMode: 'numeric', placeholder: 'unidades', dica: 'Desce a cada toma. Aviso com 3 ou menos.' })),
    RC_H(RcTexto, { label: 'Nota', value: nota, onChange: setNota, multi: true }),
    RC_H('div', { style: { marginBottom: 14 } }, RC_H(RcCheck, { value: ativa, onChange: setAtiva }, 'Medicação ativa')),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !nome.trim(), onClick: guardar }, busy ? 'A guardar…' : (m ? 'Guardar alterações' : 'Adicionar')),
    m && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConfApagar(true); } }, '🗑️ Apagar medicação'),
    confApagar && RC_H(RcConfirmar, { titulo: 'Apagar esta medicação?', texto: 'Apaga também o registo de tomas desta medicação. Não pode ser desfeito.', busy: busy, onNao: function () { setConfApagar(false); }, onSim: apagar })
  );
}
function RcMedicacao(p) {
  var c = p.ctx, d = c.dados;
  var s1 = React.useState(c.hoje); var dia = s1[0], setDia = s1[1];
  var s2 = React.useState(null); var form = s2[0], setForm = s2[1];
  var minDia = rcSoma(c.hoje, -14), maxDia = rcSoma(c.hoje, 1);
  var slots = rcSlotsDoDia(d.medicacao, dia);
  var baixo = rcStockBaixo(d.medicacao);
  var rotuloDia = dia === c.hoje ? 'Hoje' : (dia === rcSoma(c.hoje, -1) ? 'Ontem' : (dia === maxDia ? 'Amanhã' : rcDiaSem(dia)));
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 22 } }, 'Medicação'),
      RC_H(RcBtn, { tipo: 'ouro', onClick: function () { setForm('nova'); } }, '+ Nova')),
    baixo.map(function (m) {
      return RC_H('div', { key: m.id, role: 'alert', style: { background: 'rgba(239,68,68,0.14)', border: '2px solid #EF4444', borderRadius: 12, padding: '10px 12px', marginBottom: 10, fontWeight: 800, fontSize: 14 } }, '⚠️ Stock baixo: ' + m.nome + ' (' + m.stock + ' restantes)');
    }),
    RC_H(RcCartao, { style: { paddingTop: 10, paddingBottom: 6 } },
      RC_H('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 } },
        RC_H(RcBtn, { tipo: 'neutro', disabled: dia <= minDia, onClick: function () { setDia(rcSoma(dia, -1)); } }, '‹'),
        RC_H('div', { style: { textAlign: 'center' } },
          RC_H('div', { style: { fontWeight: 900, fontSize: 18 } }, rotuloDia),
          RC_H('div', { style: { fontSize: 12, color: T.muted } }, rcFmt(dia))),
        RC_H(RcBtn, { tipo: 'neutro', disabled: dia >= maxDia, onClick: function () { setDia(rcSoma(dia, 1)); } }, '›')),
      slots.length === 0
        ? RC_H('div', { style: { color: T.muted, fontSize: 14, padding: '14px 4px' } }, 'Sem tomas previstas neste dia.')
        : slots.map(function (s) { return RC_H(RcTomaLinha, { key: s.key, slot: s, ctx: c }); })),
    RC_H(RcTitulo, null, 'Todas as medicações'),
    d.medicacao.length === 0 && RC_H(RcVazio, { emoji: '💊' }, 'Ainda sem medicação. Toca em “+ Nova”.'),
    d.medicacao.map(function (m) {
      var periodo = (m.data_inicio ? rcFmtCurta(m.data_inicio) : '…') + ' → ' + (m.data_fim ? rcFmtCurta(m.data_fim) : 'sem fim');
      return RC_H(RcCartao, { key: m.id, style: { opacity: m.ativa ? 1 : 0.6 } },
        RC_H('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
          RC_H('div', { style: { flex: 1, minWidth: 0 } },
            RC_H('div', { style: { fontWeight: 900, fontSize: 17 } }, m.nome + (m.ativa ? '' : ' (inativa)')),
            RC_H('div', { style: { fontSize: 13, color: T.muted, marginTop: 2 } }, [m.dose, (m.horarios || []).slice().sort().join(' · ')].filter(Boolean).join(' · ')),
            RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 2 } }, periodo + (m.total_doses !== null && m.total_doses !== undefined ? ' · ' + m.total_doses + ' doses' : '') + (m.stock !== null && m.stock !== undefined ? ' · stock ' + m.stock : '')),
            m.nota && RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 4 } }, m.nota)),
          RC_H('button', { type: 'button', 'aria-label': 'Editar', onClick: function () { setForm(m); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '9px 11px', cursor: 'pointer', fontSize: 16 } }, '✏️')));
    }),
    form && RC_H(RcMedForm, { ctx: c, med: form === 'nova' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// DIÁRIO
// ══════════════════════════════════════════════════════════════════
function rcCorEscala(frac) { // 0 = verde, 1 = vermelho
  return frac <= 0.34 ? '#16A34A' : (frac <= 0.67 ? '#EAB308' : '#DC2626');
}
function RcEscala(p) { // botões grandes para escolher um valor
  var vals = [];
  for (var i = p.min; i <= p.max; i++) vals.push(i);
  var cols = vals.length > 6 ? 6 : vals.length;
  return RC_H('div', { style: { marginBottom: 16 } },
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 } },
      RC_H('div', { style: { fontSize: 13, fontWeight: 900, color: T.text } }, p.label),
      p.legenda && RC_H('div', { style: { fontSize: 11, color: T.muted } }, p.legenda)),
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(' + cols + ',1fr)', gap: 7 } },
      vals.map(function (v) {
        var sel = p.value === v;
        var frac = p.inverso ? 1 - (v - p.min) / (p.max - p.min) : (v - p.min) / (p.max - p.min);
        var cor = rcCorEscala(frac);
        return RC_H('button', { key: v, type: 'button', onClick: function () { p.onChange(sel ? null : v); }, style: { minHeight: 50, borderRadius: 13, border: '3px solid ' + (sel ? cor : T.border), background: sel ? cor : T.surface2, color: sel ? '#fff' : T.text, fontWeight: 900, fontSize: p.rotulos ? 13 : 20, cursor: 'pointer', fontFamily: 'inherit', padding: 2 } },
          p.rotulos ? p.rotulos[v - p.min] : v);
      })));
}
function RcDiarioForm(p) {
  var c = p.ctx, e = p.existente;
  function ini(k) { return e && e[k] !== null && e[k] !== undefined ? e[k] : null; }
  var s1 = React.useState(ini('dor_manha')); var dm = s1[0], setDm = s1[1];
  var s2 = React.useState(ini('dor_tarde')); var dt = s2[0], setDt = s2[1];
  var s3 = React.useState(ini('dor_noite')); var dn = s3[0], setDn = s3[1];
  var s4 = React.useState(ini('inchaco')); var inch = s4[0], setInch = s4[1];
  var s5 = React.useState(ini('sono')); var sono = s5[0], setSono = s5[1];
  var s6 = React.useState(ini('energia')); var en = s6[0], setEn = s6[1];
  var s7 = React.useState(ini('humor')); var hum = s7[0], setHum = s7[1];
  var s8 = React.useState(e && e.horas_pe_elevado !== null && e.horas_pe_elevado !== undefined ? Number(e.horas_pe_elevado) : 0); var horas = s8[0], setHoras = s8[1];
  var s9 = React.useState(e ? (e.nota || '') : ''); var nota = s9[0], setNota = s9[1];
  var s10 = React.useState(false); var busy = s10[0], setBusy = s10[1];
  var s11 = React.useState(false); var confApagar = s11[0], setConfApagar = s11[1];
  function guardar() {
    setBusy(true);
    var pl = { owner_id: c.userId, data: p.data, dor_manha: dm, dor_tarde: dt, dor_noite: dn, inchaco: inch, sono: sono, energia: en, humor: hum, horas_pe_elevado: horas, nota: nota.trim() || null };
    c.gravar(c.db.from('recup_diario').upsert(pl, { onConflict: 'owner_id,data' }), 'guardar o diário').then(function (ok) { setBusy(false); if (ok && p.onGuardado) p.onGuardado(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_diario').delete().eq('id', e.id), 'apagar o registo do diário').then(function (ok) { setBusy(false); if (ok) { setConfApagar(false); if (p.onGuardado) p.onGuardado(); } });
  }
  return RC_H('div', null,
    RC_H(RcEscala, { label: '🌅 Dor de manhã', legenda: '0 = nenhuma · 10 = máxima', min: 0, max: 10, value: dm, onChange: setDm }),
    RC_H(RcEscala, { label: '☀️ Dor à tarde', min: 0, max: 10, value: dt, onChange: setDt }),
    RC_H(RcEscala, { label: '🌙 Dor à noite', min: 0, max: 10, value: dn, onChange: setDn }),
    RC_H(RcEscala, { label: '🦶 Inchaço', min: 0, max: 3, value: inch, onChange: setInch, rotulos: ['Nenhum', 'Pouco', 'Médio', 'Muito'] }),
    RC_H(RcEscala, { label: '😴 Sono', legenda: '1 = mau · 5 = ótimo', min: 1, max: 5, value: sono, onChange: setSono, inverso: true }),
    RC_H(RcEscala, { label: '⚡ Energia', legenda: '1 = nenhuma · 5 = muita', min: 1, max: 5, value: en, onChange: setEn, inverso: true }),
    RC_H(RcEscala, { label: '🙂 Humor', min: 1, max: 5, value: hum, onChange: setHum, inverso: true, rotulos: ['😞', '😕', '😐', '🙂', '😄'] }),
    RC_H(RcCampo, { label: '🛋️ Horas com o pé elevado' },
      RC_H('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
        RC_H(RcBtn, { tipo: 'neutro', grande: true, disabled: horas <= 0, onClick: function () { setHoras(Math.max(0, horas - 0.5)); }, style: { width: 64 } }, '−'),
        RC_H('div', { style: { flex: 1, textAlign: 'center', fontWeight: 900, fontSize: 28 } }, String(horas).replace('.', ',') + ' h'),
        RC_H(RcBtn, { tipo: 'neutro', grande: true, disabled: horas >= 24, onClick: function () { setHoras(Math.min(24, horas + 0.5)); }, style: { width: 64 } }, '+'))),
    RC_H(RcTexto, { label: 'Nota (opcional)', value: nota, onChange: setNota, multi: true, placeholder: 'Ex: dormi com o pé elevado, dor ao levantar' }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy, onClick: guardar }, busy ? 'A guardar…' : (e ? '💾 Guardar alterações' : '💾 Guardar')),
    e && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConfApagar(true); } }, '🗑️ Apagar este registo'),
    confApagar && RC_H(RcConfirmar, { titulo: 'Apagar o registo de ' + rcFmt(p.data) + '?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConfApagar(false); }, onSim: apagar })
  );
}
function RcDiario(p) {
  var c = p.ctx, d = c.dados;
  var data = c.diarioData;
  var existente = d.diario.filter(function (x) { return x.data === data; })[0] || null;
  var chave = data + '|' + (existente ? existente.updated_at : 'novo');
  // histórico por semana (da recuperação)
  var grupos = [], idx = {};
  d.diario.forEach(function (x) {
    var dd = rcDiff(c.cfg.data_operacao, x.data);
    var w = dd < 0 ? 0 : Math.max(1, rcSemana(dd));
    var nome = w === 0 ? 'Antes da operação' : 'Semana ' + w;
    if (idx[nome] === undefined) { idx[nome] = grupos.length; grupos.push({ nome: nome, itens: [] }); }
    grupos[idx[nome]].itens.push(x);
  });
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 } },
      RC_H(RcBtn, { tipo: 'neutro', onClick: function () { c.setDiarioData(rcSoma(data, -1)); } }, '‹'),
      RC_H('div', { style: { textAlign: 'center' } },
        RC_H('div', { style: { fontWeight: 900, fontSize: 21 } }, data === c.hoje ? 'Como estou hoje' : rcDiaSem(data)),
        RC_H('div', { style: { fontSize: 12, color: T.muted } }, rcFmt(data) + (existente ? ' · já registado' : ''))),
      RC_H(RcBtn, { tipo: 'neutro', disabled: data >= c.hoje, onClick: function () { c.setDiarioData(rcSoma(data, 1)); } }, '›')),
    RC_H(RcDiarioForm, { key: chave, ctx: c, data: data, existente: existente, onGuardado: function () { if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0); } }),
    RC_H('div', { style: { height: 20 } }),
    RC_H(RcTitulo, null, 'Histórico'),
    d.diario.length === 0 && RC_H(RcVazio, { emoji: '📝' }, 'Ainda sem registos.'),
    grupos.map(function (g) {
      return RC_H('div', { key: g.nome },
        RC_H('div', { style: { fontSize: 13, fontWeight: 900, color: T.muted, margin: '10px 2px 6px' } }, g.nome),
        RC_H(RcCartao, { style: { padding: '2px 14px' } },
          g.itens.map(function (x) {
            var dores = [x.dor_manha, x.dor_tarde, x.dor_noite].map(function (v) { return v === null || v === undefined ? '–' : v; }).join(' / ');
            return RC_H('button', { key: x.id, type: 'button', onClick: function () { c.setDiarioData(x.data); if (window.scrollTo) window.scrollTo(0, 0); }, style: { display: 'flex', width: '100%', alignItems: 'center', gap: 10, background: 'none', border: 'none', borderTop: '1px solid ' + T.border, padding: '12px 0', color: T.text, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' } },
              RC_H('div', { style: { minWidth: 62 } },
                RC_H('div', { style: { fontWeight: 900, fontSize: 15 } }, rcFmtCurta(x.data)),
                RC_H('div', { style: { fontSize: 11, color: T.muted } }, rcDiaSem(x.data).slice(0, 3))),
              RC_H('div', { style: { flex: 1, fontSize: 13 } },
                RC_H('div', { style: { fontWeight: 800 } }, 'Dor ' + dores),
                RC_H('div', { style: { color: T.muted, fontSize: 12 } }, ['inchaço ' + (x.inchaco === null || x.inchaco === undefined ? '–' : x.inchaco), x.horas_pe_elevado !== null && x.horas_pe_elevado !== undefined ? Number(x.horas_pe_elevado) + ' h elevado' : null].filter(Boolean).join(' · '))),
              RC_H('span', { style: { color: T.gold, fontWeight: 900 } }, '✏️'));
          })));
    })
  );
}

// ══════════════════════════════════════════════════════════════════
// FOTOS
// ══════════════════════════════════════════════════════════════════
function RcFotoNova(p) {
  var c = p.ctx;
  var s1 = React.useState(null); var file = s1[0], setFile = s1[1];
  var s2 = React.useState(''); var previa = s2[0], setPrevia = s2[1];
  var s3 = React.useState(c.info && c.info.d < 0 ? 'antes' : 'depois'); var tipo = s3[0], setTipo = s3[1];
  var s4 = React.useState('cima'); var angulo = s4[0], setAngulo = s4[1];
  var s5 = React.useState(c.hoje); var data = s5[0], setData = s5[1];
  var s6 = React.useState(''); var nota = s6[0], setNota = s6[1];
  var s7 = React.useState(false); var busy = s7[0], setBusy = s7[1];
  React.useEffect(function () {
    if (!file) { setPrevia(''); return undefined; }
    var u = URL.createObjectURL(file);
    setPrevia(u);
    return function () { URL.revokeObjectURL(u); };
  }, [file]);
  function escolher(e) {
    var f = e.target.files && e.target.files[0];
    if (f) setFile(f);
    e.target.value = '';
  }
  function guardar() {
    if (!file || !data) return;
    setBusy(true);
    var path = c.userId + '/' + data + '/' + tipo + '-' + angulo + '-' + Date.now() + '.jpg';
    var subiu = false;
    rcComprimir(file, 1200, 2900000).then(function (blob) {
      return c.db.storage.from(RC_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    }).then(function (res) {
      if (res && res.error) throw res.error;
      subiu = true;
      return rcQ(c.db.from('recup_fotos').insert({ owner_id: c.userId, data: data, tipo: tipo, angulo: angulo, path: path, nota: nota.trim() || null }));
    }).then(function () {
      return c.recarregar();
    }).then(function () {
      setBusy(false); p.onClose();
    }).catch(function (e) {
      c.falha('guardar a foto')(e);
      setBusy(false);
      if (subiu) { // a linha falhou: não deixar o ficheiro órfão
        c.db.storage.from(RC_BUCKET).remove([path]).then(function (r2) {
          if (r2 && r2.error) console.error('[recup] limpar ficheiro órfão:', r2.error);
        });
      }
    });
  }
  var inputOculto = { display: 'none' };
  return RC_H(RcFolha, { titulo: 'Nova foto', onClose: p.onClose },
    previa
      ? RC_H('img', { src: previa, alt: 'Pré-visualização', style: { width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 14, background: T.surface2, marginBottom: 12 } })
      : null,
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 } },
      RC_H('label', { style: { display: 'block' } },
        RC_H('input', { type: 'file', autoComplete: 'off', accept: 'image/*', capture: 'environment', style: inputOculto, onChange: escolher }),
        RC_H('div', { style: { textAlign: 'center', background: T.surface2, border: '2px solid ' + T.gold, borderRadius: 14, padding: '16px 8px', fontWeight: 900, cursor: 'pointer' } }, '📷 Tirar foto')),
      RC_H('label', { style: { display: 'block' } },
        RC_H('input', { type: 'file', autoComplete: 'off', accept: 'image/*', style: inputOculto, onChange: escolher }),
        RC_H('div', { style: { textAlign: 'center', background: T.surface2, border: '2px solid ' + T.border, borderRadius: 14, padding: '16px 8px', fontWeight: 900, cursor: 'pointer' } }, '🖼️ Da galeria'))),
    RC_H(RcFotoCampos, { tipo: tipo, setTipo: setTipo, angulo: angulo, setAngulo: setAngulo, data: data, setData: setData, nota: nota, setNota: setNota }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !file || !data, onClick: guardar }, busy ? 'A enviar…' : 'Guardar foto')
  );
}
function RcFotoCampos(p) {
  return RC_H('div', null,
    RC_H(RcCampo, { label: 'Tipo' }, RC_H(RcSeletor, { opcoes: [{ id: 'antes', nome: 'Antes' }, { id: 'depois', nome: 'Depois' }], value: p.tipo, onChange: p.setTipo })),
    RC_H(RcCampo, { label: 'Ângulo' }, RC_H(RcSeletor, { opcoes: RC_ANGULOS, value: p.angulo, onChange: p.setAngulo })),
    RC_H(RcCampo, { label: 'Data' }, RC_H('input', { type: 'date', autoComplete: 'off', value: p.data, onChange: function (e) { p.setData(e.target.value); }, style: rcInp() })),
    RC_H(RcTexto, { label: 'Nota', value: p.nota, onChange: p.setNota, multi: true }));
}
function RcFotoVer(p) { // ver / editar / apagar uma foto
  var c = p.ctx, f = p.foto;
  var s1 = React.useState(false); var editar = s1[0], setEditar = s1[1];
  var s2 = React.useState(f.tipo); var tipo = s2[0], setTipo = s2[1];
  var s3 = React.useState(f.angulo); var angulo = s3[0], setAngulo = s3[1];
  var s4 = React.useState(f.data); var data = s4[0], setData = s4[1];
  var s5 = React.useState(f.nota || ''); var nota = s5[0], setNota = s5[1];
  var s6 = React.useState(false); var busy = s6[0], setBusy = s6[1];
  var s7 = React.useState(false); var conf = s7[0], setConf = s7[1];
  function guardar() {
    if (!data) return;
    setBusy(true);
    c.gravar(c.db.from('recup_fotos').update({ tipo: tipo, angulo: angulo, data: data, nota: nota.trim() || null }).eq('id', f.id), 'guardar a foto').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    // 1.º a linha, depois o ficheiro: se o ficheiro falhar fica só um ficheiro solto (invisível)
    c.gravar(c.db.from('recup_fotos').delete().eq('id', f.id), 'apagar a foto').then(function (ok) {
      if (!ok) { setBusy(false); return; }
      c.db.storage.from(RC_BUCKET).remove([f.path]).then(function (res) {
        if (res && res.error) c.falha('apagar o ficheiro da foto')(res.error);
        setBusy(false); setConf(false); p.onClose();
      }).catch(function (e) { c.falha('apagar o ficheiro da foto')(e); setBusy(false); setConf(false); p.onClose(); });
    });
  }
  return RC_H(RcFolha, { titulo: (f.tipo === 'antes' ? 'Antes' : 'Depois') + ' · ' + f.angulo + ' · ' + rcFmt(f.data), onClose: p.onClose },
    p.url ? RC_H('img', { src: p.url, alt: 'Foto', style: { width: '100%', borderRadius: 14, marginBottom: 12, background: T.surface2 } }) : RC_H(RcVazio, { emoji: '⏳' }, 'A carregar a foto…'),
    f.nota && !editar && RC_H('div', { style: { color: T.muted, fontSize: 14, marginBottom: 12 } }, f.nota),
    !editar && RC_H('div', { style: { display: 'flex', gap: 10 } },
      RC_H(RcBtn, { tipo: 'neutro', style: { flex: 1 }, onClick: function () { setEditar(true); } }, '✏️ Editar'),
      RC_H(RcBtn, { tipo: 'perigo', style: { flex: 1 }, onClick: function () { setConf(true); } }, '🗑️ Apagar')),
    editar && RC_H('div', null,
      RC_H(RcFotoCampos, { tipo: tipo, setTipo: setTipo, angulo: angulo, setAngulo: setAngulo, data: data, setData: setData, nota: nota, setNota: setNota }),
      RC_H('div', { style: { display: 'flex', gap: 10 } },
        RC_H(RcBtn, { tipo: 'contorno', style: { flex: 1 }, onClick: function () { setEditar(false); } }, 'Cancelar'),
        RC_H(RcBtn, { tipo: 'ouro', style: { flex: 2 }, disabled: busy || !data, onClick: guardar }, busy ? 'A guardar…' : 'Guardar'))),
    conf && RC_H(RcConfirmar, { titulo: 'Apagar esta foto?', texto: 'A foto é apagada para sempre.', busy: busy, onNao: function () { setConf(false); }, onSim: apagar })
  );
}
function RcFotos(p) {
  var c = p.ctx, fotos = c.dados.fotos;
  var s1 = React.useState({}); var urls = s1[0], setUrls = s1[1];
  var s2 = React.useState(false); var nova = s2[0], setNova = s2[1];
  var s3 = React.useState(null); var verId = s3[0], setVerId = s3[1];
  var chave = fotos.map(function (f) { return f.path; }).join('|');
  function assinar() {
    var paths = fotos.map(function (f) { return f.path; });
    if (paths.length === 0) { setUrls({}); return; }
    c.db.storage.from(RC_BUCKET).createSignedUrls(paths, 3600).then(function (res) {
      if (res && res.error) throw res.error;
      var m = {};
      (res.data || []).forEach(function (x) { if (x && x.signedUrl) m[x.path] = x.signedUrl; });
      setUrls(m);
    }).catch(c.falha('carregar as fotos'));
  }
  React.useEffect(assinar, [chave]);
  React.useEffect(function () { // as ligações assinadas duram 1 h: renovar a cada 50 min
    var t = setInterval(assinar, 50 * 60 * 1000);
    return function () { clearInterval(t); };
  }, [chave]);
  var ver = verId ? fotos.filter(function (f) { return f.id === verId; })[0] : null;
  // antes (a mais recente 'antes') vs. mais recente ('depois'), por ângulo
  function maisRecente(tipo, ang) {
    var l = fotos.filter(function (f) { return f.tipo === tipo && f.angulo === ang; });
    return l[0] || null; // já vêm ordenadas por data desc
  }
  var comparacoes = RC_ANGULOS.map(function (a) { return { ang: a, antes: maisRecente('antes', a.id), depois: maisRecente('depois', a.id) }; })
    .filter(function (x) { return x.antes && x.depois; });
  var porData = [], idx = {};
  fotos.forEach(function (f) {
    if (idx[f.data] === undefined) { idx[f.data] = porData.length; porData.push({ data: f.data, itens: [] }); }
    porData[idx[f.data]].itens.push(f);
  });
  function miniatura(f, alto) {
    var u = urls[f.path];
    return RC_H('button', { key: f.id, type: 'button', onClick: function () { setVerId(f.id); }, style: { position: 'relative', padding: 0, border: '2px solid ' + T.border, borderRadius: 12, overflow: 'hidden', background: T.surface2, cursor: 'pointer', height: alto || 110, width: '100%' } },
      u ? RC_H('img', { src: u, alt: f.angulo, loading: 'lazy', onError: assinar, style: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' } }) : RC_H('div', { style: { color: T.muted, fontSize: 12 } }, '…'),
      RC_H('span', { style: { position: 'absolute', left: 5, bottom: 5, background: f.tipo === 'antes' ? '#2563EB' : '#16A34A', color: '#fff', fontSize: 10, fontWeight: 900, borderRadius: 8, padding: '2px 7px' } }, (f.tipo === 'antes' ? 'ANTES' : 'DEPOIS') + ' · ' + f.angulo));
  }
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 22 } }, 'Fotos'),
      RC_H(RcBtn, { tipo: 'ouro', onClick: function () { setNova(true); } }, '📷 Nova foto')),
    fotos.length === 0 && RC_H(RcVazio, { emoji: '📷' }, 'Sem fotos. Tira as fotos “antes” (cima, lado, frente) para comparar mais tarde.'),
    comparacoes.length > 0 && RC_H('div', null,
      RC_H(RcTitulo, null, 'Antes vs. mais recente'),
      comparacoes.map(function (x) {
        return RC_H(RcCartao, { key: x.ang.id },
          RC_H('div', { style: { fontWeight: 900, marginBottom: 8 } }, x.ang.nome),
          RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 } },
            RC_H('div', null, miniatura(x.antes, 170), RC_H('div', { style: { fontSize: 11, color: T.muted, textAlign: 'center', marginTop: 4 } }, rcFmt(x.antes.data))),
            RC_H('div', null, miniatura(x.depois, 170), RC_H('div', { style: { fontSize: 11, color: T.muted, textAlign: 'center', marginTop: 4 } }, rcFmt(x.depois.data)))));
      })),
    porData.length > 0 && RC_H(RcTitulo, null, 'Galeria'),
    porData.map(function (g) {
      return RC_H('div', { key: g.data, style: { marginBottom: 14 } },
        RC_H('div', { style: { fontSize: 13, fontWeight: 900, color: T.muted, margin: '0 2px 6px' } }, rcDiaSem(g.data) + ' · ' + rcFmt(g.data)),
        RC_H('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 } }, g.itens.map(function (f) { return miniatura(f); })));
    }),
    nova && RC_H(RcFotoNova, { ctx: c, onClose: function () { setNova(false); } }),
    ver && RC_H(RcFotoVer, { key: ver.id + '|' + ver.updated_at, ctx: c, foto: ver, url: urls[ver.path], onClose: function () { setVerId(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// CONSULTAS
// ══════════════════════════════════════════════════════════════════
function RcConsultaForm(p) {
  var c = p.ctx, k = p.consulta;
  var s1 = React.useState(k ? k.data : c.hoje); var data = s1[0], setData = s1[1];
  var s2 = React.useState(k ? (k.hora || '') : ''); var hora = s2[0], setHora = s2[1];
  var s3 = React.useState(k ? (k.tipo || 'controlo') : 'controlo'); var tipo = s3[0], setTipo = s3[1];
  var s4 = React.useState(k ? (k.local || '') : ''); var local = s4[0], setLocal = s4[1];
  var s5 = React.useState(k ? (k.nota || '') : ''); var nota = s5[0], setNota = s5[1];
  var s6 = React.useState(k ? !!k.feita : false); var feita = s6[0], setFeita = s6[1];
  var s7 = React.useState(false); var busy = s7[0], setBusy = s7[1];
  var s8 = React.useState(false); var conf = s8[0], setConf = s8[1];
  function guardar() {
    if (!data) return;
    setBusy(true);
    var pl = { data: data, hora: hora || null, tipo: tipo, local: local.trim() || null, nota: nota.trim() || null, feita: feita };
    var q = k ? c.db.from('recup_consultas').update(pl).eq('id', k.id) : c.db.from('recup_consultas').insert(Object.assign({ owner_id: c.userId }, pl));
    c.gravar(q, 'guardar a consulta').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_consultas').delete().eq('id', k.id), 'apagar a consulta').then(function (ok) { setBusy(false); if (ok) { setConf(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: k ? 'Editar consulta' : 'Nova consulta', onClose: p.onClose },
    RC_H('div', { style: { display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 10 } },
      RC_H(RcCampo, { label: 'Data' }, RC_H('input', { type: 'date', autoComplete: 'off', value: data, onChange: function (e) { setData(e.target.value); }, style: rcInp() })),
      RC_H(RcCampo, { label: 'Hora' }, RC_H('input', { type: 'time', autoComplete: 'off', value: hora, onChange: function (e) { setHora(e.target.value); }, style: rcInp() }))),
    RC_H(RcCampo, { label: 'Tipo' },
      RC_H('select', { value: tipo, onChange: function (e) { setTipo(e.target.value); }, style: rcInp() },
        RC_TIPOS_CONSULTA.map(function (t) { return RC_H('option', { key: t, value: t }, t); }))),
    RC_H(RcTexto, { label: 'Local', value: local, onChange: setLocal, placeholder: 'Ex: consultório / hospital' }),
    RC_H(RcTexto, { label: 'Nota', value: nota, onChange: setNota, multi: true }),
    RC_H('div', { style: { marginBottom: 14 } }, RC_H(RcCheck, { value: feita, onChange: setFeita }, 'Consulta feita')),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !data, onClick: guardar }, busy ? 'A guardar…' : (k ? 'Guardar alterações' : 'Adicionar')),
    k && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConf(true); } }, '🗑️ Apagar consulta'),
    conf && RC_H(RcConfirmar, { titulo: 'Apagar esta consulta?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConf(false); }, onSim: apagar })
  );
}
function RcConsultas(p) {
  var c = p.ctx;
  var s1 = React.useState(null); var form = s1[0], setForm = s1[1];
  function porData(a, b) {
    var ka = a.data + ' ' + (a.hora || ''), kb = b.data + ' ' + (b.hora || '');
    return ka < kb ? -1 : (ka > kb ? 1 : 0);
  }
  var proximas = c.dados.consultas.filter(function (k) { return !k.feita && k.data >= c.hoje; }).sort(porData);
  var outras = c.dados.consultas.filter(function (k) { return k.feita || k.data < c.hoje; }).sort(porData).reverse();
  function cartao(k, passada) {
    var dias = rcDiff(c.hoje, k.data);
    return RC_H(RcCartao, { key: k.id, borda: passada ? T.border : T.gold, style: { opacity: k.feita ? 0.7 : 1 } },
      RC_H('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
        RC_H('div', { style: { flex: 1, minWidth: 0 } },
          RC_H('div', { style: { fontWeight: 900, fontSize: 17 } }, rcDiaSem(k.data) + ', ' + rcFmt(k.data) + (k.hora ? ' às ' + k.hora : '')),
          RC_H('div', { style: { fontSize: 14, color: T.muted, marginTop: 2 } }, [k.tipo, k.local].filter(Boolean).join(' · ')),
          RC_H('div', { style: { fontSize: 12, fontWeight: 800, marginTop: 4, color: k.feita ? '#16A34A' : (dias < 0 ? '#DC2626' : T.gold) } }, k.feita ? '✓ Feita' : (dias === 0 ? 'Hoje' : (dias > 0 ? (dias === 1 ? 'Amanhã' : 'Em ' + dias + ' dias') : 'Passou há ' + (-dias) + ' dias (por marcar como feita)'))),
          k.nota && RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 4 } }, k.nota)),
        RC_H('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
          RC_H('button', { type: 'button', 'aria-label': 'Editar', onClick: function () { setForm(k); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '9px 11px', cursor: 'pointer', fontSize: 16 } }, '✏️'),
          !k.feita && RC_H('button', { type: 'button', 'aria-label': 'Marcar como feita', onClick: function () { c.gravar(c.db.from('recup_consultas').update({ feita: true }).eq('id', k.id), 'marcar a consulta como feita'); }, style: { background: '#16A34A', border: 'none', color: '#fff', borderRadius: 10, padding: '9px 11px', cursor: 'pointer', fontSize: 16, fontWeight: 900 } }, '✓'))));
  }
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 22 } }, 'Consultas'),
      RC_H(RcBtn, { tipo: 'ouro', onClick: function () { setForm('nova'); } }, '+ Nova')),
    c.dados.consultas.length === 0 && RC_H(RcVazio, { emoji: '🩺' }, 'Sem consultas. Toca em “+ Nova”.'),
    proximas.length > 0 && RC_H(RcTitulo, null, 'Próximas'),
    proximas.map(function (k) { return cartao(k, false); }),
    outras.length > 0 && RC_H(RcTitulo, null, 'Passadas / feitas'),
    outras.map(function (k) { return cartao(k, true); }),
    form && RC_H(RcConsultaForm, { ctx: c, consulta: form === 'nova' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// PERGUNTAS AO MÉDICO
// ══════════════════════════════════════════════════════════════════
function RcPerguntaForm(p) {
  var c = p.ctx, q0 = p.pergunta;
  var s1 = React.useState(q0 ? q0.texto : ''); var texto = s1[0], setTexto = s1[1];
  var s2 = React.useState(q0 ? !!q0.respondida : false); var resp = s2[0], setResp = s2[1];
  var s3 = React.useState(q0 ? (q0.resposta || '') : ''); var resposta = s3[0], setResposta = s3[1];
  var s4 = React.useState(false); var busy = s4[0], setBusy = s4[1];
  var s5 = React.useState(false); var conf = s5[0], setConf = s5[1];
  function guardar() {
    if (!texto.trim()) return;
    setBusy(true);
    var pl = { texto: texto.trim(), respondida: resp, resposta: resposta.trim() || null };
    var q = q0 ? c.db.from('recup_perguntas').update(pl).eq('id', q0.id) : c.db.from('recup_perguntas').insert(Object.assign({ owner_id: c.userId }, pl));
    c.gravar(q, 'guardar a pergunta').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_perguntas').delete().eq('id', q0.id), 'apagar a pergunta').then(function (ok) { setBusy(false); if (ok) { setConf(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: q0 ? 'Editar pergunta' : 'Nova pergunta', onClose: p.onClose },
    RC_H(RcTexto, { label: 'Pergunta', value: texto, onChange: setTexto, multi: true, placeholder: 'Ex: Quando posso conduzir?' }),
    RC_H('div', { style: { marginBottom: 14 } }, RC_H(RcCheck, { value: resp, onChange: setResp }, 'Já foi respondida')),
    RC_H(RcTexto, { label: 'Resposta do médico', value: resposta, onChange: setResposta, multi: true }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !texto.trim(), onClick: guardar }, busy ? 'A guardar…' : (q0 ? 'Guardar alterações' : 'Adicionar')),
    q0 && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConf(true); } }, '🗑️ Apagar pergunta'),
    conf && RC_H(RcConfirmar, { titulo: 'Apagar esta pergunta?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConf(false); }, onSim: apagar })
  );
}
function RcPerguntas(p) {
  var c = p.ctx;
  var s1 = React.useState(null); var form = s1[0], setForm = s1[1];
  var pend = c.dados.perguntas.filter(function (q) { return !q.respondida; });
  var feitas = c.dados.perguntas.filter(function (q) { return q.respondida; });
  function cartao(q) {
    return RC_H(RcCartao, { key: q.id, borda: q.respondida ? T.border : T.gold },
      RC_H('div', { style: { display: 'flex', gap: 10, alignItems: 'flex-start' } },
        RC_H('button', { type: 'button', 'aria-label': q.respondida ? 'Marcar como por responder' : 'Marcar como respondida', onClick: function () { c.gravar(c.db.from('recup_perguntas').update({ respondida: !q.respondida }).eq('id', q.id), 'atualizar a pergunta'); }, style: { width: 38, height: 38, borderRadius: 11, border: '3px solid ' + (q.respondida ? '#16A34A' : T.border), background: q.respondida ? '#16A34A' : 'none', color: '#fff', fontSize: 20, cursor: 'pointer', flexShrink: 0 } }, q.respondida ? '✓' : ''),
        RC_H('div', { style: { flex: 1, minWidth: 0 } },
          RC_H('div', { style: { fontWeight: 800, fontSize: 16 } }, q.texto),
          q.resposta && RC_H('div', { style: { marginTop: 8, padding: '8px 10px', background: T.surface2, borderRadius: 10, fontSize: 14, borderLeft: '4px solid #16A34A' } }, q.resposta)),
        RC_H('button', { type: 'button', 'aria-label': 'Editar', onClick: function () { setForm(q); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '9px 11px', cursor: 'pointer', fontSize: 16 } }, '✏️')));
  }
  return RC_H('div', null,
    RC_H('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 22 } }, 'Perguntas ao médico'),
      RC_H(RcBtn, { tipo: 'ouro', onClick: function () { setForm('nova'); } }, '+ Nova')),
    c.dados.perguntas.length === 0 && RC_H(RcVazio, { emoji: '❓' }, 'Escreve aqui o que quiseres perguntar na próxima consulta.'),
    pend.length > 0 && RC_H(RcTitulo, null, 'Por responder (' + pend.length + ')'),
    pend.map(cartao),
    feitas.length > 0 && RC_H(RcTitulo, null, 'Respondidas'),
    feitas.map(cartao),
    form && RC_H(RcPerguntaForm, { ctx: c, pergunta: form === 'nova' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// CONTACTOS DE EMERGÊNCIA (dados só na base de dados)
// ══════════════════════════════════════════════════════════════════
function RcContactoForm(p) {
  var c = p.ctx, k = p.contacto;
  var s1 = React.useState(k ? k.relacao : ''); var relacao = s1[0], setRelacao = s1[1];
  var s2 = React.useState(k ? (k.nome || '') : ''); var nome = s2[0], setNome = s2[1];
  var s3 = React.useState(k ? k.telefone : ''); var tel = s3[0], setTel = s3[1];
  var s4 = React.useState(false); var busy = s4[0], setBusy = s4[1];
  var s5 = React.useState(false); var conf = s5[0], setConf = s5[1];
  var telOk = rcTelValido(tel);
  var valido = !!relacao.trim() && telOk;
  function guardar() {
    if (!valido) return;
    setBusy(true);
    var campos = { relacao: relacao.trim(), nome: nome.trim() || null, telefone: tel.trim() };
    var q;
    if (k) q = c.db.from('recup_contactos').update(campos).eq('id', k.id);
    else {
      var maxOrd = c.dados.contactos.reduce(function (m, x) { return Math.max(m, x.ordem || 0); }, 0);
      campos.owner_id = c.userId; campos.ordem = maxOrd + 1;
      q = c.db.from('recup_contactos').insert(campos);
    }
    c.gravar(q, 'guardar o contacto').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_contactos').delete().eq('id', k.id), 'apagar o contacto').then(function (ok) { setBusy(false); if (ok) { setConf(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: k ? 'Editar contacto' : 'Novo contacto', onClose: p.onClose },
    RC_H(RcTexto, { label: 'Relação (obrigatório)', value: relacao, onChange: setRelacao, placeholder: 'Ex: Esposa, Filho, Irmã' }),
    RC_H(RcTexto, { label: 'Nome', value: nome, onChange: setNome }),
    RC_H(RcTexto, { label: 'Telefone (obrigatório)', value: tel, onChange: setTel, type: 'tel', inputMode: 'tel', placeholder: '+41 …' }),
    tel.trim() && !telOk && RC_H('div', { role: 'alert', style: { color: '#EF4444', fontSize: 13, fontWeight: 700, margin: '-6px 0 12px' } }, 'O telefone precisa de pelo menos 9 dígitos.'),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !valido, onClick: guardar }, busy ? 'A guardar…' : (k ? 'Guardar alterações' : 'Adicionar')),
    k && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConf(true); } }, '🗑️ Apagar contacto'),
    conf && RC_H(RcConfirmar, { titulo: 'Apagar este contacto?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConf(false); }, onSim: apagar })
  );
}

function RcContactos(p) {
  var c = p.ctx;
  var s1 = React.useState(null); var form = s1[0], setForm = s1[1];
  var s2 = React.useState(false); var movendo = s2[0], setMovendo = s2[1];
  var lista = c.dados.contactos.slice().sort(function (a, b) {
    return ((a.ordem || 0) - (b.ordem || 0)) || (String(a.created_at || '') < String(b.created_at || '') ? -1 : 1);
  });
  function mover(i, d) {
    var j = i + d;
    if (j < 0 || j >= lista.length || movendo) return;
    var nova = lista.slice(); var t = nova[i]; nova[i] = nova[j]; nova[j] = t;
    setMovendo(true);
    Promise.all(nova.map(function (x, n) {
      return x.ordem === n + 1 ? null : rcQ(c.db.from('recup_contactos').update({ ordem: n + 1 }).eq('id', x.id));
    })).then(function () { return c.recarregar(); }).then(function () { setMovendo(false); }).catch(function (e) { c.falha('mudar a ordem dos contactos')(e); setMovendo(false); });
  }
  var seta = { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '6px 10px', cursor: 'pointer', fontSize: 14, color: T.text };
  return RC_H('div', null,
    RC_H(RcTitulo, { direita: RC_H(RcBtn, { tipo: 'neutro', onClick: function () { setForm('novo'); }, style: { padding: '8px 12px', fontSize: 13 } }, '+ Novo') }, 'Contactos de emergência'),
    lista.length === 0 && RC_H(RcVazio, { emoji: '📞' }, 'Sem contactos. Toca em “+ Novo”.'),
    lista.map(function (k, i) {
      return RC_H('div', { key: k.id, style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
        RC_H('a', { href: rcTel(k.telefone), style: { flex: 1, minWidth: 0, textAlign: 'center', padding: '18px 8px', borderRadius: 14, background: '#16A34A', color: '#fff', fontWeight: 900, fontSize: 18, textDecoration: 'none', overflowWrap: 'anywhere' } }, '📞 ' + k.relacao + (k.nome ? ' · ' + k.nome : '')),
        lista.length > 1 && RC_H('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
          RC_H('button', { type: 'button', 'aria-label': 'Subir', disabled: i === 0 || movendo, onClick: function () { mover(i, -1); }, style: Object.assign({}, seta, { opacity: i === 0 ? 0.35 : 1 }) }, '↑'),
          RC_H('button', { type: 'button', 'aria-label': 'Descer', disabled: i === lista.length - 1 || movendo, onClick: function () { mover(i, 1); }, style: Object.assign({}, seta, { opacity: i === lista.length - 1 ? 0.35 : 1 }) }, '↓')),
        RC_H('button', { type: 'button', 'aria-label': 'Editar contacto', onClick: function () { setForm(k); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '12px 12px', cursor: 'pointer', fontSize: 16 } }, '✏️'));
    }),
    form && RC_H(RcContactoForm, { ctx: c, contacto: form === 'novo' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// SINAIS DE ALERTA
// ══════════════════════════════════════════════════════════════════
function RcAlertaForm(p) {
  var c = p.ctx, a = p.alerta;
  var s1 = React.useState(a ? a.texto : ''); var texto = s1[0], setTexto = s1[1];
  var s2 = React.useState(false); var busy = s2[0], setBusy = s2[1];
  var s3 = React.useState(false); var conf = s3[0], setConf = s3[1];
  function guardar() {
    if (!texto.trim()) return;
    setBusy(true);
    var q;
    if (a) q = c.db.from('recup_alertas').update({ texto: texto.trim() }).eq('id', a.id);
    else {
      var maxOrd = c.dados.alertas.reduce(function (m, x) { return Math.max(m, x.ordem || 0); }, 0);
      q = c.db.from('recup_alertas').insert({ owner_id: c.userId, texto: texto.trim(), ordem: maxOrd + 1 });
    }
    c.gravar(q, 'guardar o sinal de alerta').then(function (ok) { setBusy(false); if (ok) p.onClose(); });
  }
  function apagar() {
    setBusy(true);
    c.gravar(c.db.from('recup_alertas').delete().eq('id', a.id), 'apagar o sinal de alerta').then(function (ok) { setBusy(false); if (ok) { setConf(false); p.onClose(); } });
  }
  return RC_H(RcFolha, { titulo: a ? 'Editar sinal' : 'Novo sinal', onClose: p.onClose },
    RC_H(RcTexto, { label: 'Sinal de alerta', value: texto, onChange: setTexto, multi: true }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !texto.trim(), onClick: guardar }, busy ? 'A guardar…' : (a ? 'Guardar alterações' : 'Adicionar')),
    a && RC_H(RcBtn, { tipo: 'perigo', larga: true, style: { marginTop: 10 }, onClick: function () { setConf(true); } }, '🗑️ Apagar sinal'),
    conf && RC_H(RcConfirmar, { titulo: 'Apagar este sinal?', texto: 'Esta ação não pode ser desfeita.', busy: busy, onNao: function () { setConf(false); }, onSim: apagar })
  );
}
function RcAlertas(p) {
  var c = p.ctx, cfg = c.cfg;
  var s1 = React.useState(null); var form = s1[0], setForm = s1[1];
  function botaoTel(rot, num, vazioDica) {
    if (!num) return RC_H('div', { style: { flex: 1, textAlign: 'center', padding: '14px 8px', borderRadius: 14, border: '2px dashed ' + T.border, color: T.muted, fontSize: 12, fontWeight: 700 } }, rot + ': ' + vazioDica);
    return RC_H('a', { href: rcTel(num), style: { flex: 1, textAlign: 'center', padding: '16px 8px', borderRadius: 14, background: '#16A34A', color: '#fff', fontWeight: 900, fontSize: 16, textDecoration: 'none' } }, '📞 ' + rot);
  }
  return RC_H('div', null,
    RC_H('div', { style: { background: 'rgba(234,179,8,0.16)', border: '2px solid #EAB308', borderRadius: 14, padding: '12px 14px', marginBottom: 14, fontWeight: 800, fontSize: 14, lineHeight: 1.4 } }, '⚠️ Confirma estes sinais com o teu médico.'),
    RC_H('div', { style: { display: 'flex', gap: 10, marginBottom: 10 } },
      botaoTel('Hospital', cfg.telefone_hospital, 'define em Definições'),
      botaoTel('Médico', cfg.telefone_medico, 'define em Definições')),
    RC_H('a', { href: 'tel:144', style: { display: 'block', textAlign: 'center', padding: '20px 10px', borderRadius: 16, background: '#DC2626', color: '#fff', fontWeight: 900, fontSize: 24, textDecoration: 'none', marginBottom: 16 } }, '🚑 Ligar 144'),
    RC_H(RcContactos, { ctx: c }),
    RC_H(RcTitulo, { direita: RC_H(RcBtn, { tipo: 'neutro', onClick: function () { setForm('novo'); }, style: { padding: '8px 12px', fontSize: 13 } }, '+ Novo') }, 'Sinais de alerta'),
    c.dados.alertas.length === 0 && RC_H(RcVazio, { emoji: '🚨' }, 'Sem sinais na lista. Toca em “+ Novo”.'),
    c.dados.alertas.map(function (a) {
      var urgente = a.texto.indexOf('144') !== -1;
      return RC_H('div', { key: a.id, style: { display: 'flex', alignItems: 'center', gap: 10, background: urgente ? 'rgba(220,38,38,0.16)' : T.surface, border: '2px solid ' + (urgente ? '#DC2626' : T.goldBrd), borderRadius: 14, padding: '13px 12px', marginBottom: 10 } },
        RC_H('div', { style: { flex: 1, fontWeight: urgente ? 900 : 700, fontSize: 16, lineHeight: 1.35 } }, (urgente ? '🚨 ' : '• ') + a.texto),
        RC_H('button', { type: 'button', 'aria-label': 'Editar', onClick: function () { setForm(a); }, style: { background: 'none', border: '2px solid ' + T.border, borderRadius: 10, padding: '8px 10px', cursor: 'pointer', fontSize: 15 } }, '✏️'));
    }),
    form && RC_H(RcAlertaForm, { ctx: c, alerta: form === 'novo' ? null : form, onClose: function () { setForm(null); } })
  );
}

// ══════════════════════════════════════════════════════════════════
// DEFINIÇÕES DA APP (+ configuração na 1.ª abertura)
// ══════════════════════════════════════════════════════════════════
function RcDefinicoes(p) {
  var c = p.ctx, cfg = c.cfg, primeira = !!p.primeira;
  var s1 = React.useState(cfg.data_operacao || ''); var dataOp = s1[0], setDataOp = s1[1];
  var s2 = React.useState(cfg.pe || ''); var pe = s2[0], setPe = s2[1];
  var s3 = React.useState(cfg.telefone_hospital || ''); var telH = s3[0], setTelH = s3[1];
  var s4 = React.useState(cfg.telefone_medico || ''); var telM = s4[0], setTelM = s4[1];
  var s5 = React.useState(false); var busy = s5[0], setBusy = s5[1];
  var s6 = React.useState(false); var confDesl = s6[0], setConfDesl = s6[1];
  var valido = !!dataOp && !!pe;
  function guardar() {
    if (!valido) return;
    setBusy(true);
    c.gravar(c.db.from('recup_config').update({ data_operacao: dataOp, pe: pe, telefone_hospital: telH.trim() || null, telefone_medico: telM.trim() || null }).eq('id', cfg.id), 'guardar as definições').then(function (ok) { setBusy(false); if (ok && !primeira) c.ir('hoje'); });
  }
  function desligar() {
    setBusy(true);
    c.desligar().then(function (ok) { setBusy(false); if (!ok) setConfDesl(false); });
  }
  return RC_H('div', null,
    RC_H('div', { style: { fontWeight: 900, fontSize: 22, marginBottom: 6 } }, primeira ? 'Vamos configurar' : 'Definições'),
    primeira && RC_H('div', { style: { color: T.muted, fontSize: 14, marginBottom: 16, lineHeight: 1.5 } }, 'Indica a data da operação e o pé. A app calcula tudo a partir daqui. Podes mudar quando quiseres em Definições.'),
    RC_H(RcCampo, { label: 'Data da operação' }, RC_H('input', { type: 'date', autoComplete: 'off', value: dataOp, onChange: function (e) { setDataOp(e.target.value); }, style: rcInp() })),
    RC_H(RcCampo, { label: 'Pé operado' }, RC_H(RcSeletor, { opcoes: [{ id: 'esquerdo', nome: 'Esquerdo', emoji: '🦶' }, { id: 'direito', nome: 'Direito', emoji: '🦶' }], value: pe, onChange: setPe })),
    RC_H(RcTexto, { label: 'Telefone do hospital', value: telH, onChange: setTelH, type: 'tel', inputMode: 'tel', placeholder: '+41 …' }),
    RC_H(RcTexto, { label: 'Telefone do médico', value: telM, onChange: setTelM, type: 'tel', inputMode: 'tel', placeholder: '+41 …' }),
    RC_H(RcBtn, { tipo: 'ouro', grande: true, larga: true, disabled: busy || !valido, onClick: guardar }, busy ? 'A guardar…' : 'Guardar'),
    !primeira && RC_H('div', { style: { marginTop: 30, paddingTop: 20, borderTop: '2px solid ' + T.border } },
      RC_H('div', { style: { fontWeight: 900, fontSize: 16, marginBottom: 6 } }, 'Desligar a app'),
      RC_H('div', { style: { color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 12 } }, 'Não apaga nada: os dados ficam guardados e a app só desaparece do menu. Pára também os lembretes. Para voltar a ligar: Definições da suite → “Recuperação: Ligada/Desligada”.'),
      RC_H(RcBtn, { tipo: 'perigo', grande: true, larga: true, onClick: function () { setConfDesl(true); } }, '✅ Já estou bom — desligar app')),
    confDesl && RC_H(RcConfirmar, { titulo: 'Desligar a app Recuperação?', texto: 'Os teus dados ficam guardados. A app desaparece do menu e os lembretes param. Só o admin a pode voltar a ligar, nas Definições da suite.', rotulo: 'Desligar', busy: busy, onNao: function () { setConfDesl(false); }, onSim: desligar })
  );
}

// ══════════════════════════════════════════════════════════════════
// Interruptor nas Definições da SUITE (só admin) — usado por 10-shell.js
// ══════════════════════════════════════════════════════════════════
function RcInterruptorSuite(p) {
  var s1 = React.useState(false); var busy = s1[0], setBusy = s1[1];
  var s2 = React.useState(''); var erro = s2[0], setErro = s2[1];
  var ativo = p.ativo;
  function alternar() {
    if (ativo === null || ativo === undefined || busy) return;
    setBusy(true); setErro('');
    window.recupGravarAtivo(p.userId, !ativo).then(function (novo) {
      setBusy(false);
      p.onChange(novo); // só depois de a escrita ser confirmada
    }).catch(function (e) {
      console.error('[recup] ligar/desligar a app:', e);
      if (typeof window.mostrarErro === 'function') window.mostrarErro('Recuperação — ligar/desligar', e);
      setBusy(false);
      setErro('Não foi possível mudar. Tenta outra vez.');
    });
  }
  return RC_H(Card, { style: { padding: 16, marginBottom: 14 } },
    RC_H('div', { style: { display: 'flex', alignItems: 'center', gap: 12 } },
      RC_H('div', { style: { flex: 1 } },
        RC_H('div', { style: { fontWeight: 900, fontSize: 15 } }, '🟫 Recuperação: ' + (ativo === null || ativo === undefined ? '…' : (ativo ? 'Ligada' : 'Desligada'))),
        RC_H('div', { style: { fontSize: 12, color: T.muted, marginTop: 2 } }, 'Desligada = escondida do menu e sem lembretes. Os dados não se apagam.')),
      RC_H('button', { type: 'button', role: 'switch', 'aria-checked': !!ativo, 'aria-label': 'Recuperação ligada', disabled: busy || ativo === null || ativo === undefined, onClick: alternar, style: { width: 62, height: 36, borderRadius: 20, border: 'none', background: ativo ? '#16A34A' : T.border, position: 'relative', cursor: 'pointer', flexShrink: 0, opacity: busy ? 0.6 : 1 } },
        RC_H('span', { style: { position: 'absolute', top: 4, left: ativo ? 30 : 4, width: 28, height: 28, borderRadius: 14, background: '#fff', transition: 'left .15s' } }))),
    erro && RC_H('div', { role: 'alert', style: { color: T.red, fontWeight: 800, fontSize: 13, marginTop: 10 } }, '⚠️ ' + erro)
  );
}

// ══════════════════════════════════════════════════════════════════
// APP PRINCIPAL
// ══════════════════════════════════════════════════════════════════
function RecupApp(props) {
  var onBack = props.onBack, profile = props.profile;
  var db = window.supabaseClient;
  var userId = profile && profile.id;
  var s1 = React.useState(null); var dados = s1[0], setDados = s1[1];
  var s2 = React.useState(true); var loading = s2[0], setLoading = s2[1];
  var s3 = React.useState(''); var loadErr = s3[0], setLoadErr = s3[1];
  var s4 = React.useState(''); var aviso = s4[0], setAviso = s4[1];
  var s5 = React.useState('hoje'); var ecra = s5[0], setEcra = s5[1];
  var s6 = React.useState(rcHoje()); var diarioData = s6[0], setDiarioData = s6[1];
  var s7 = React.useState({}); var ocupado = s7[0], setOcupado = s7[1];
  var hoje = rcHoje();

  function falha(onde) {
    return function (e) {
      console.error('[recup] ' + onde + ':', e);
      try { if (typeof window.mostrarErro === 'function') window.mostrarErro('Recuperação — ' + onde, e); }
      catch (e2) { console.error('[recup] mostrarErro:', e2); }
      setAviso('Não foi possível ' + onde + '. Tenta outra vez.');
    };
  }
  function recarregar() {
    return rcLerTudo(db, rcHoje()).then(function (r) { setDados(r); return r; });
  }
  // Leitura inicial: cria a configuração e pré-preenche na 1.ª abertura.
  function arrancar() {
    if (!db || !userId) { setLoading(false); setLoadErr('Sem ligação à base de dados.'); return Promise.resolve(); }
    setLoading(true); setLoadErr('');
    return rcLerTudo(db, rcHoje()).then(function (r) {
      if (r.config) return r;
      return rcCriarConfig(db, userId).then(function () { return rcLerTudo(db, rcHoje()); });
    }).then(function (r) {
      if (r.config && !r.config.seed_feito) {
        return rcSemear(db, userId, r).then(function () { return rcLerTudo(db, rcHoje()); });
      }
      return r;
    }).then(function (r) {
      setDados(r); setLoading(false);
    }).catch(function (e) {
      console.error('[recup] carregar:', e);
      if (typeof window.mostrarErro === 'function') window.mostrarErro('Recuperação — carregar', e);
      setLoadErr('Não foi possível carregar. Se é a primeira vez, confirma que o SQL da app já foi corrido.');
      setLoading(false);
    });
  }
  React.useEffect(function () { arrancar(); }, []);
  var cfgHub = dados && dados.config ? dados.config : null;
  React.useEffect(function () { // mantém o cartão do menu da suite em dia (ex.: nova data da operação)
    if (cfgHub && props.onEstado) props.onEstado({ ativo: cfgHub.ativo !== false, data_operacao: cfgHub.data_operacao || null });
  }, [cfgHub ? cfgHub.data_operacao : null, cfgHub ? cfgHub.ativo : null]);
  React.useEffect(function () {
    return window.csAoVoltarRede(function () { if (dados) recarregar().catch(falha('recarregar os dados')); else arrancar(); });
  }, [!!dados]);
  React.useEffect(function () { // ao voltar à app (novo dia, outro aparelho): atualizar
    function vis() { if (document.visibilityState === 'visible' && dados) recarregar().catch(falha('recarregar os dados')); }
    document.addEventListener('visibilitychange', vis);
    return function () { document.removeEventListener('visibilitychange', vis); };
  }, [!!dados]);

  // Escreve e só depois recarrega: nada de estado local otimista.
  function gravar(query, onde) {
    return rcQ(query).then(function () { return recarregar(); }).then(function () {
      setAviso(''); return true;
    }).catch(function (e) { falha(onde)(e); return false; });
  }
  function alternarChecklist(it) {
    gravar(db.from('recup_checklist').update({ feito: !it.feito }).eq('id', it.id), 'atualizar a tarefa');
  }
  function marcarToma(slot, tomado) {
    var m = slot.med;
    var antes = (dados.tomas || []).filter(function (t) { return t.medicacao_id === m.id && t.data === slot.data && t.horario === slot.horario; })[0];
    var jaTomado = !!(antes && antes.tomado);
    if (jaTomado === tomado) return;
    var oc = {}; oc[slot.key] = true;
    setOcupado(function (o) { return Object.assign({}, o, oc); });
    var pl = { owner_id: userId, medicacao_id: m.id, data: slot.data, horario: slot.horario, tomado: tomado, hora_real: tomado ? new Date().toISOString() : null };
    rcQ(db.from('recup_tomas').upsert(pl, { onConflict: 'medicacao_id,data,horario' })).then(function () {
      // o stock desce com cada toma (e volta a subir ao desfazer)
      if (m.stock !== null && m.stock !== undefined && (tomado ? m.stock > 0 : true)) {
        return rcQ(db.from('recup_medicacao').update({ stock: tomado ? m.stock - 1 : m.stock + 1 }).eq('id', m.id));
      }
      return null;
    }).then(function () { return recarregar(); }).then(function () {
      setAviso('');
    }).catch(falha('registar a toma')).then(function () {
      setOcupado(function (o) { var n = Object.assign({}, o); delete n[slot.key]; return n; });
    });
  }
  function desligar() {
    return rcQ(db.from('recup_config').update({ ativo: false }).eq('id', dados.config.id)).then(function () {
      if (props.onEstado) props.onEstado({ ativo: false, data_operacao: dados.config.data_operacao || null });
      onBack();
      return true;
    }).catch(function (e) { falha('desligar a app')(e); return false; });
  }
  function ir(e) { setEcra(e); if (window.scrollTo) window.scrollTo(0, 0); }
  function abrirDiario(data) { setDiarioData(data); ir('diario'); }

  var wrapSt = { minHeight: '100vh', background: T.bg, color: T.text, fontFamily: "'Inter',system-ui,sans-serif", paddingBottom: 100 };
  var cab = RC_H('div', { style: { background: T.surface, borderBottom: '2px solid ' + T.goldBrd, padding: '11px 14px', display: 'flex', alignItems: 'center', gap: 10, position: 'sticky', top: 0, zIndex: 200 } },
    RC_H('button', { type: 'button', onClick: onBack, 'aria-label': 'Voltar', style: { background: 'none', border: 'none', color: T.gold, fontSize: 30, cursor: 'pointer', lineHeight: 1, padding: '0 6px 0 0' } }, '‹'),
    RC_H('div', { style: { flex: 1, fontWeight: 900, fontSize: 18 } }, '🟫 Recuperação'),
    RC_H('button', { type: 'button', onClick: function () { ir('alertas'); }, style: { background: '#DC2626', color: '#fff', border: 'none', borderRadius: 12, padding: '10px 13px', fontWeight: 900, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' } }, '🚨 Alerta'));

  if (loading) return RC_H('div', { style: wrapSt }, cab, RC_H('div', { style: { textAlign: 'center', padding: 50, color: T.muted } }, 'A carregar…'));
  if (loadErr || !dados) {
    return RC_H('div', { style: wrapSt }, cab,
      RC_H('div', { role: 'alert', style: { padding: '40px 20px', textAlign: 'center', color: T.red, fontWeight: 800 } },
        RC_H('div', { style: { marginBottom: 14 } }, '⚠️ ' + (loadErr || 'Sem dados.')),
        RC_H(RcBtn, { tipo: 'contorno', onClick: function () { arrancar(); } }, 'Tentar outra vez')),
      RC_H('div', { style: { textAlign: 'center', marginTop: 8 } },
        RC_H('a', { href: 'tel:144', style: { color: '#DC2626', fontWeight: 900, fontSize: 18 } }, '🚑 Emergência: 144')));
  }

  var cfg = dados.config;
  if (cfg && cfg.ativo === false) {
    return RC_H('div', { style: wrapSt }, cab,
      RC_H('div', { style: { padding: '40px 20px', textAlign: 'center' } },
        RC_H('div', { style: { fontSize: 44, marginBottom: 10 } }, '⏸️'),
        RC_H('div', { style: { fontWeight: 900, fontSize: 18, marginBottom: 8 } }, 'A app está desligada'),
        RC_H('div', { style: { color: T.muted, fontSize: 14 } }, 'Liga-a em Definições da suite → “Recuperação: Ligada/Desligada”.')));
  }
  var info = rcInfo(cfg.data_operacao, hoje);
  var tomaMap = {};
  dados.tomas.forEach(function (t) { tomaMap[t.medicacao_id + '|' + t.data + '|' + t.horario] = t; });
  var ctx = { db: db, userId: userId, dados: dados, cfg: cfg, hoje: hoje, info: info, ir: ir, gravar: gravar, falha: falha, recarregar: recarregar, alternarChecklist: alternarChecklist, marcarToma: marcarToma, tomaMap: tomaMap, ocupado: ocupado, diarioData: diarioData, setDiarioData: setDiarioData, abrirDiario: abrirDiario, desligar: desligar };

  var precisaConfig = !cfg.data_operacao || !cfg.pe;
  var corpo;
  if (precisaConfig && ecra !== 'alertas') corpo = RC_H(RcDefinicoes, { ctx: ctx, primeira: true });
  else if (ecra === 'checklist') corpo = RC_H(RcChecklist, { ctx: ctx });
  else if (ecra === 'medicacao') corpo = RC_H(RcMedicacao, { ctx: ctx });
  else if (ecra === 'diario') corpo = RC_H(RcDiario, { ctx: ctx });
  else if (ecra === 'fotos') corpo = RC_H(RcFotos, { ctx: ctx });
  else if (ecra === 'consultas') corpo = RC_H(RcConsultas, { ctx: ctx });
  else if (ecra === 'perguntas') corpo = RC_H(RcPerguntas, { ctx: ctx });
  else if (ecra === 'alertas') corpo = RC_H(RcAlertas, { ctx: ctx });
  else if (ecra === 'definicoes') corpo = RC_H(RcDefinicoes, { key: cfg.updated_at, ctx: ctx });
  else if (ecra === 'mais') {
    var itens = [['fotos', '📷', 'Fotos'], ['consultas', '🩺', 'Consultas'], ['perguntas', '❓', 'Perguntas ao médico'], ['alertas', '🚨', 'Sinais de alerta'], ['definicoes', '⚙️', 'Definições da app']];
    corpo = RC_H('div', null,
      RC_H('div', { style: { fontWeight: 900, fontSize: 22, marginBottom: 12 } }, 'Mais'),
      itens.map(function (x) {
        return RC_H('button', { key: x[0], type: 'button', onClick: function () { ir(x[0]); }, style: { display: 'flex', alignItems: 'center', gap: 14, width: '100%', background: T.surface, border: '2px solid ' + T.goldBrd, borderRadius: 16, padding: '18px 16px', marginBottom: 10, color: T.text, fontWeight: 900, fontSize: 17, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' } },
          RC_H('span', { style: { fontSize: 26 } }, x[1]), x[2]);
      }));
  } else corpo = RC_H(RcHoje, { ctx: ctx });

  var abas = [['hoje', '📅', 'Hoje'], ['checklist', '✅', 'Checklist'], ['medicacao', '💊', 'Medicação'], ['diario', '📝', 'Diário'], ['mais', '⋯', 'Mais']];
  var abaAtiva = ['fotos', 'consultas', 'perguntas', 'alertas', 'definicoes'].indexOf(ecra) !== -1 ? 'mais' : ecra;
  var nav = RC_H('div', { style: { position: 'fixed', bottom: 0, left: 0, right: 0, background: T.surface, borderTop: '2px solid ' + T.goldBrd, padding: '8px 4px 16px', display: 'flex', justifyContent: 'space-around', zIndex: 300 } },
    abas.map(function (a) {
      var on = abaAtiva === a[0];
      return RC_H('button', { key: a[0], type: 'button', onClick: function () { ir(a[0]); }, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, background: on ? T.goldDim : 'none', border: 'none', borderRadius: 12, padding: '6px 10px', cursor: 'pointer', minWidth: 58, fontFamily: 'inherit' } },
        RC_H('span', { style: { fontSize: 22, color: on ? T.gold : T.muted } }, a[1]),
        RC_H('span', { style: { fontSize: 11, fontWeight: 800, color: on ? T.gold : T.muted } }, a[2]));
    }));

  return RC_H('div', { style: wrapSt },
    cab,
    aviso && RC_H('div', { role: 'alert', style: { background: '#DC2626', color: '#fff', padding: '12px 14px', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 10 } },
      RC_H('span', { style: { flex: 1 } }, '⚠️ ' + aviso),
      RC_H('button', { type: 'button', onClick: function () { setAviso(''); }, 'aria-label': 'Fechar aviso', style: { background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', fontSize: 16 } }, '✕')),
    RC_H('div', { style: { padding: 16, maxWidth: 560, margin: '0 auto' } }, corpo),
    nav
  );
}
