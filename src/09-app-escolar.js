var DISC_CORES = ['#7C3AED', '#2563EB', '#DC2626', '#D97706', '#16A34A', '#DB2777', '#0891B2', '#65A30D', '#9333EA', '#EA580C'];

// Horários Suíços - Lektionen Grenchen
// Slots Grenchen — 45 min por lição
var SWISS_SLOTS_LUCAS = [{
  id: 1,
  hi: '07:30',
  hf: '08:15'
}, {
  id: 2,
  hi: '08:20',
  hf: '09:05'
}, {
  id: 3,
  hi: '09:10',
  hf: '09:55'
}, {
  id: 4,
  hi: '10:15',
  hf: '11:00'
}, {
  id: 5,
  hi: '11:05',
  hf: '11:50'
}, {
  id: 6,
  hi: '11:55',
  hf: '12:40'
}, {
  id: 'a',
  hi: '12:40',
  hf: '13:30',
  almoco: true
},
// almoço — pode ter aulas
{
  id: 7,
  hi: '13:30',
  hf: '14:15',
  tarde: true
}, {
  id: 8,
  hi: '14:20',
  hf: '15:05',
  tarde: true
}, {
  id: 9,
  hi: '15:20',
  hf: '16:05',
  tarde: true
}, {
  id: 10,
  hi: '16:10',
  hf: '16:55',
  tarde: true
}];
var SWISS_SLOTS_LIAM = [{
  id: 1,
  hi: '08:10',
  hf: '08:55'
}, {
  id: 2,
  hi: '09:00',
  hf: '09:45'
}, {
  id: 3,
  hi: '09:50',
  hf: '10:35'
}, {
  id: 4,
  hi: '10:40',
  hf: '11:25'
}, {
  id: 5,
  hi: '11:25',
  hf: '11:45'
},
// última manhã
{
  id: 'a',
  hi: '11:45',
  hf: '13:45',
  almoco: true
}, {
  id: 6,
  hi: '13:45',
  hf: '14:30',
  tarde: true
}, {
  id: 7,
  hi: '14:35',
  hf: '15:20',
  tarde: true
}, {
  id: 8,
  hi: '15:25',
  hf: '16:10',
  tarde: true
}];
// Slots Klasse 3a (Primarschule Selzach, Schulhaus III) — Sonne & Regenbogen
// Inclui Morgenkreis curto (07:40-08:07) e horários reais do Stundenplan 26/27
var SWISS_SLOTS_LIAM_3A = [{
  id: 0,
  hi: '07:40',
  hf: '08:07'
}, {
  id: 1,
  hi: '08:10',
  hf: '08:55'
}, {
  id: 2,
  hi: '09:00',
  hf: '09:45'
}, {
  id: 3,
  hi: '10:10',
  hf: '10:55'
}, {
  id: 4,
  hi: '11:00',
  hf: '11:45'
}, {
  id: 'a',
  hi: '11:45',
  hf: '13:45',
  almoco: true
}, {
  id: 5,
  hi: '13:45',
  hf: '14:30',
  tarde: true
}, {
  id: 6,
  hi: '14:35',
  hf: '15:20',
  tarde: true
}, {
  id: 7,
  hi: '15:35',
  hf: '16:20',
  tarde: true
}];
var SWISS_SLOTS = SWISS_SLOTS_LUCAS; // default

var ALUNOS_DEF = {
  lucas: {
    nome: 'Lucas',
    emoji: '👦',
    cor: '#F97316',
    klasse: 'SEK P 1p',
    cidade: 'Grenchen',
    responsavel: {
      nome: '',
      sala: '',
      tel: '',
      email: ''
    },
    disciplinas: [{
      id: 1,
      abr: 'D',
      nome: 'Deutsch',
      prof: '',
      tel: '',
      emoji: '📝',
      cor: '#2563EB'
    }, {
      id: 2,
      abr: 'M',
      nome: 'Mathematik',
      prof: '',
      tel: '',
      emoji: '📐',
      cor: '#DC2626'
    }, {
      id: 3,
      abr: 'F',
      nome: 'Französisch',
      prof: '',
      tel: '',
      emoji: '🗼',
      cor: '#9333EA'
    }, {
      id: 4,
      abr: 'Inf',
      nome: 'Informatik',
      prof: '',
      tel: '',
      emoji: '💻',
      cor: '#0891B2'
    }, {
      id: 5,
      abr: 'E',
      nome: 'Englisch',
      prof: '',
      tel: '',
      emoji: '🌍',
      cor: '#7C3AED'
    }, {
      id: 6,
      abr: 'Gs',
      nome: 'Geschichte',
      prof: '',
      tel: '',
      emoji: '🏛',
      cor: '#92400E'
    }, {
      id: 7,
      abr: 'Mu',
      nome: 'Musik',
      prof: '',
      tel: '',
      emoji: '🎵',
      cor: '#DB2777'
    }, {
      id: 8,
      abr: 'Schw',
      nome: 'Schwimmen',
      prof: '',
      tel: '',
      emoji: '🏊',
      cor: '#0EA5E9'
    }, {
      id: 9,
      abr: 'Gg',
      nome: 'Geografie',
      prof: '',
      tel: '',
      emoji: '🗺',
      cor: '#65A30D'
    }, {
      id: 10,
      abr: 'BG',
      nome: 'Bildnerisches Gestalten',
      prof: '',
      tel: '',
      emoji: '🎨',
      cor: '#EA580C'
    }, {
      id: 11,
      abr: 'Ch',
      nome: 'Chemie',
      prof: '',
      tel: '',
      emoji: '⚗️',
      cor: '#0891B2'
    }, {
      id: 12,
      abr: 'Rök',
      nome: 'Religion ökumenisch',
      prof: '',
      tel: '',
      emoji: '⛪',
      cor: '#DB2777'
    }, {
      id: 13,
      abr: 'Tu',
      nome: 'Turnen',
      prof: '',
      tel: '',
      emoji: '⚽',
      cor: '#16A34A'
    }, {
      id: 14,
      abr: 'Bio',
      nome: 'Biologie',
      prof: '',
      tel: '',
      emoji: '🌿',
      cor: '#16A34A'
    }, {
      id: 15,
      abr: 'LT',
      nome: 'Lerntechnik',
      prof: '',
      tel: '',
      emoji: '🧠',
      cor: '#F59E0B'
    }, {
      id: 16,
      abr: 'TT',
      nome: 'Tastaturschreiben',
      prof: '',
      tel: '',
      emoji: '⌨️',
      cor: '#64748B'
    }, {
      id: 18,
      abr: 'TG',
      nome: 'Textiles und Technisches Gestalten',
      prof: '',
      tel: '',
      emoji: '🧵',
      cor: '#D97706'
    }, {
      id: 19,
      abr: 'W+T',
      nome: 'Wissenschaft und Technik',
      prof: '',
      tel: '',
      emoji: '🔬',
      cor: '#0D9488'
    }],
    slots: SWISS_SLOTS_LUCAS,
    horario: {
      0: [{
        discId: 1,
        hi: '07:30',
        hf: '09:05',
        sala: '3-01',
        livre: false
      }, {
        discId: 2,
        hi: '09:10',
        hf: '11:00',
        sala: '2-02',
        livre: false
      }, {
        discId: 3,
        hi: '11:05',
        hf: '11:50',
        sala: '3-01',
        livre: false
      }, {
        discId: 4,
        hi: '13:30',
        hf: '14:15',
        sala: '4-35',
        livre: false
      }, {
        discId: 5,
        hi: '14:20',
        hf: '15:05',
        sala: '1-13',
        livre: false
      }, {
        discId: 6,
        hi: '15:20',
        hf: '16:05',
        sala: '3-01',
        livre: false
      }, {
        discId: 7,
        hi: '16:10',
        hf: '16:55',
        sala: '1-Aula',
        livre: false
      }],
      1: [{
        discId: 8,
        hi: '07:30',
        hf: '08:15',
        sala: 'SSH',
        livre: false
      }, {
        discId: 3,
        hi: '08:20',
        hf: '09:05',
        sala: '3-01',
        livre: false
      }, {
        discId: 9,
        hi: '09:10',
        hf: '09:55',
        sala: '3-01',
        livre: false
      }, {
        discId: 18,
        hi: '10:15',
        hf: '11:50',
        sala: '4-37',
        livre: false
      }, {
        discId: 10,
        hi: '13:30',
        hf: '15:05',
        sala: '3-32',
        livre: false
      }, {
        discId: 11,
        hi: '15:20',
        hf: '16:05',
        sala: '3-21',
        livre: false
      }, {
        discId: 7,
        hi: '16:10',
        hf: '16:55',
        sala: '1-Aula',
        livre: false
      }],
      2: [{
        discId: 1,
        hi: '07:30',
        hf: '08:15',
        sala: '3-01',
        livre: false
      }, {
        discId: 2,
        hi: '08:20',
        hf: '09:55',
        sala: '2-02',
        livre: false
      }, {
        discId: 19,
        hi: '10:15',
        hf: '11:50',
        sala: '2-02',
        livre: false
      }],
      3: [{
        discId: 3,
        hi: '07:30',
        hf: '08:15',
        sala: '3-01',
        livre: false
      }, {
        discId: 5,
        hi: '08:20',
        hf: '09:55',
        sala: '1-13',
        livre: false
      }, {
        discId: 12,
        hi: '10:15',
        hf: '11:00',
        sala: '1-13',
        livre: false
      }, {
        discId: 2,
        hi: '13:30',
        hf: '14:15',
        sala: '2-02',
        livre: false
      }, {
        discId: 13,
        hi: '14:20',
        hf: '15:05',
        sala: 'DTN',
        livre: false
      }, {
        discId: 14,
        hi: '15:20',
        hf: '16:05',
        sala: '2-02',
        livre: false
      }, {
        discId: 15,
        hi: '16:10',
        hf: '16:55',
        sala: '4-27',
        livre: false
      }],
      4: [{
        discId: 9,
        hi: '07:30',
        hf: '08:15',
        sala: '3-01',
        livre: false
      }, {
        discId: 6,
        hi: '08:20',
        hf: '09:05',
        sala: '3-01',
        livre: false
      }, {
        discId: 19,
        hi: '09:10',
        hf: '09:55',
        sala: '2-02',
        livre: false
      }, {
        discId: 13,
        hi: '10:15',
        hf: '11:00',
        sala: 'DTN',
        livre: false
      }, {
        discId: 1,
        hi: '11:05',
        hf: '11:50',
        sala: '3-01',
        livre: false
      }, {
        discId: 16,
        hi: '11:55',
        hf: '12:40',
        sala: '4-35',
        livre: false
      }]
    },
    notas: {},
    tpc: [],
    eventos: []
  },
  liam: {
    nome: 'Liam',
    emoji: '👦',
    cor: '#22C55E',
    klasse: 'Prim 3a',
    cidade: 'Selzach',
    responsavel: {
      nome: '',
      sala: '',
      tel: '',
      email: ''
    },
    disciplinas: [{
      id: 101,
      abr: 'U',
      nome: 'Unterricht',
      prof: '',
      tel: '',
      emoji: '📚',
      cor: '#2563EB'
    }, {
      id: 102,
      abr: 'TTG',
      nome: 'Textiles & Technisches Gestalten',
      prof: '',
      tel: '',
      emoji: '✂️',
      cor: '#F97316'
    }, {
      id: 103,
      abr: 'BS',
      nome: 'Bewegung & Sport',
      prof: '',
      tel: '',
      emoji: '⚽',
      cor: '#16A34A'
    }, {
      id: 104,
      abr: 'Rel',
      nome: 'Religion',
      prof: '',
      tel: '',
      emoji: '⛪',
      cor: '#DB2777'
    }],
    slots: SWISS_SLOTS_LIAM_3A,
    horario: {
      0: [
        { discId: 101, hi: '07:40', hf: '08:07', sala: 'S.III', livre: false },
        { discId: 101, hi: '08:10', hf: '08:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '09:00', hf: '09:45', sala: 'S.III', livre: false },
        { discId: 103, hi: '10:10', hf: '10:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '11:00', hf: '11:45', sala: 'S.III', livre: false },
        { discId: 101, hi: '13:45', hf: '14:30', sala: 'S.III', livre: false },
        { discId: 101, hi: '14:35', hf: '15:20', sala: 'S.III', livre: false }
      ],
      1: [
        { discId: 101, hi: '07:40', hf: '08:07', sala: 'S.III', livre: false },
        { discId: 101, hi: '08:10', hf: '08:55', sala: 'S.III', livre: false },
        { discId: 102, hi: '09:00', hf: '09:45', sala: 'S.III', livre: false },
        { discId: 102, hi: '10:10', hf: '10:55', sala: 'S.III', livre: false },
        { discId: 102, hi: '11:00', hf: '11:45', sala: 'S.III', livre: false }
      ],
      2: [
        { discId: 101, hi: '07:40', hf: '08:07', sala: 'S.III', livre: false },
        { discId: 101, hi: '08:10', hf: '08:55', sala: 'S.III', livre: false },
        { discId: 103, hi: '09:00', hf: '09:45', sala: 'S.III', livre: false },
        { discId: 101, hi: '10:10', hf: '10:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '11:00', hf: '11:45', sala: 'S.III', livre: false }
      ],
      3: [
        { discId: 101, hi: '07:40', hf: '08:07', sala: 'S.III', livre: false },
        { discId: 104, hi: '08:10', hf: '08:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '09:00', hf: '09:45', sala: 'S.III', livre: false },
        { discId: 103, hi: '10:10', hf: '10:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '11:00', hf: '11:45', sala: 'S.III', livre: false },
        { discId: 101, hi: '13:45', hf: '14:30', sala: 'S.III', livre: false },
        { discId: 101, hi: '14:35', hf: '15:20', sala: 'S.III', livre: false }
      ],
      4: [
        { discId: 101, hi: '07:40', hf: '08:07', sala: 'S.III', livre: false },
        { discId: 101, hi: '08:10', hf: '08:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '09:00', hf: '09:45', sala: 'S.III', livre: false },
        { discId: 101, hi: '10:10', hf: '10:55', sala: 'S.III', livre: false },
        { discId: 101, hi: '11:00', hf: '11:45', sala: 'S.III', livre: false },
        { discId: 101, hi: '13:45', hf: '14:30', sala: 'S.III', livre: false },
        { discId: 101, hi: '14:35', hf: '15:20', sala: 'S.III', livre: false }
      ]
    },
    notas: {},
    tpc: [],
    eventos: []
  }
};
var E = {
  bg: '#09090E',
  surface: '#131319',
  surface2: '#1C1C26',
  purple: '#7C3AED',
  purpleL: '#9F67FF',
  text: '#F0EEE8',
  muted: '#7A7A90',
  border: 'rgba(124,58,237,0.2)',
  green: '#16A34A',
  red: '#DC2626',
  gold: '#C9A847',
  orange: '#F97316'
};
// Grelha dos botões "+ Adicionar aula" / "+ Gerir disciplinas" /
// "Responsável de turma": 1 coluna no telemóvel, 3 colunas a partir de
// 480px. Os cartões (quando abertos) ocupam sempre a largura toda.
var ESC_BTNS_GRID_CSS = '.esc-btns-grid{display:grid;grid-template-columns:1fr;gap:8px}' +
  '@media(min-width:480px){.esc-btns-grid{grid-template-columns:1fr 1fr 1fr}}';
// Cartões dos dois alunos (acesso total): até 700px empilham, cada um com a largura toda
// (senão o e-mail e a observação do responsável ficam espremidos a ~124px), e o selo
// "Online" passa para uma linha própria, à direita. Acima de 700px nada muda.
var ESC_CARTOES_CSS = '@media(max-width:700px){' +
  '.esc-cartoes-2{flex-direction:column !important}' +
  '.esc-cartoes-2>.esc-cartao{flex:0 0 auto !important}' +
  '.esc-cartoes-2>.esc-online{align-self:flex-end !important}}';
var ECard = function ECard(_ref32) {
  var children = _ref32.children,
    _ref32$style = _ref32.style,
    style = _ref32$style === void 0 ? {} : _ref32$style;
  return /*#__PURE__*/React.createElement("div", {
    style: _objectSpread({
      background: E.surface,
      borderRadius: 16,
      border: "1px solid ".concat(E.border)
    }, style)
  }, children);
};
var EventoRow = function EventoRow(_ref33) {
  var evento = _ref33.evento,
    isPast = _ref33.isPast,
    onEdit = _ref33.onEdit,
    onDelete = _ref33.onDelete;
  var alunosLabel = evento.alunos.length === 2 ? 'Lucas & Liam' : evento.alunos[0] === 'lucas' ? 'Lucas' : 'Liam';
  var periodo = evento.dataFim && evento.dataFim !== evento.dataInicio ? "".concat(evento.dataInicio, " → ").concat(evento.dataFim) : evento.dataInicio;
  return /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '12px 14px',
      marginBottom: 8,
      opacity: isPast ? 0.5 : 1,
      borderLeft: "3px solid ".concat(E.gold)
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'flex-start', gap: 10 }
  }, /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 20 }
  }, "📢"), /*#__PURE__*/React.createElement("div", {
    style: { flex: 1 }
  }, /*#__PURE__*/React.createElement("p", {
    style: { fontWeight: 700, fontSize: 14, color: E.text, textDecoration: isPast ? 'line-through' : 'none' }
  }, evento.nome), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 11, marginTop: 1 }
  }, periodo, " \xB7 ", alunosLabel), evento.nota && /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 11, marginTop: 2, fontStyle: 'italic' }
  }, evento.nota)), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 4 }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onEdit,
    style: { background: 'none', border: 'none', color: E.muted, fontSize: 15, cursor: 'pointer', padding: '0 4px' }
  }, "✏️"), /*#__PURE__*/React.createElement("button", {
    onClick: onDelete,
    style: { background: 'none', border: 'none', color: '#EF4444', fontSize: 15, cursor: 'pointer', padding: '0 4px' }
  }, "🗑️"))));
};
// Grelha de ícones (emoji) e cores do editor "✏️" (ícone/cor) do cartão do
// aluno. Personalização por aluno: escolar_perfil.emoji/cor, NULL = usa o
// valor de ALUNOS_DEF (ver gravarIconCor/salvarIconCor em EscolarApp). Sem
// dados pessoais — só emoji e código hex.
var ESCOLAR_EMOJI_GRID = ['👦', '👧', '🧒', '👶', '🧑', '😀', '🎒', '📚', '✏️', '🔬', '🎨', '🧮', '⚽', '🏀', '🎾', '🏈', '🏐', '🚴', '🐶', '🐱', '🦁', '🐸', '🦄', '🐻'];
var ESCOLAR_COR_GRID = ['#F97316', '#22C55E', '#3B82F6', '#EC4899', '#A855F7', '#EAB308', '#06B6D4', '#EF4444', '#84CC16', '#F43F5E'];
// O código concatena al.cor + "20"/"30"/"55", por isso tem de ser sempre
// hex de 6 dígitos — nunca aceitar nomes de cor, rgb(...) ou hex de 3 dígitos.
var ESCOLAR_COR_RE = /^#[0-9A-Fa-f]{6}$/;
// "Válido" = 1 a 8 caracteres, sem letras/dígitos latinos — aceita emoji
// (inclui sequências multi-codepoint dentro do limite), rejeita texto normal.
function escolarEmojiValido(s) {
  var v = (s == null ? '' : String(s)).trim();
  return v.length > 0 && v.length <= 8 && !/[A-Za-z0-9]/.test(v);
}
// ── Datas flexíveis de TPC/Teste ──
// Guardadas em escolar_tpc.data (texto): dia exato AAAA-MM-DD, semana ISO
// AAAA-Wss (a "KW" suíça), mês AAAA-MM, semestre AAAA-S1 / AAAA-S2 (AAAA = ano
// em que começa o ano letivo: S1 = ago–jan, S2 = fev–jul), ano AAAA (só para
// valores antigos), ou '' (sem data). Só o dia exato vai para o calendário
// da Família (family_events.event_date precisa de um dia).
var ESC_MESES_PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
var ESC_MESES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function escolarISO(d) {
  return d.toISOString().slice(0, 10);
}
// Segunda-feira da semana ISO w do ano y (a semana 1 é a que tem o dia 4 de janeiro).
function escolarMondayOfIsoWeek(y, w) {
  var jan4 = new Date(Date.UTC(y, 0, 4));
  var dow = jan4.getUTCDay() || 7;
  return new Date(Date.UTC(y, 0, 4 - (dow - 1) + (w - 1) * 7));
}
function escolarIsoWeekOf(d) {
  var t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  var dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow); // quinta-feira da semana decide o ano
  var y = t.getUTCFullYear();
  var w = Math.ceil(((t - new Date(Date.UTC(y, 0, 1))) / 86400000 + 1) / 7);
  return { y: y, w: w };
}
function escolarWeekKey(y, w) {
  return y + '-W' + (w < 10 ? '0' : '') + w;
}
function escolarPrec(s) {
  var v = String(s == null ? '' : s);
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'dia';
  if (/^\d{4}-W\d{2}$/.test(v)) return 'semana';
  if (/^\d{4}-\d{2}$/.test(v)) return 'mes';
  if (/^\d{4}-S[12]$/.test(v)) return 'semestre';
  if (/^\d{4}$/.test(v)) return 'ano';
  return 'sem';
}
function escolarDataValida(prec, v) {
  v = String(v == null ? '' : v);
  if (prec === 'sem') return v === '';
  if (escolarPrec(v) !== prec) return false;
  var y = parseInt(v.slice(0, 4), 10);
  if (y < 2000 || y > 2100) return false;
  if (prec === 'dia') {
    var d = new Date(v + 'T00:00:00Z');
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }
  if (prec === 'mes') {
    var m = parseInt(v.slice(5, 7), 10);
    return m >= 1 && m <= 12;
  }
  if (prec === 'semana') {
    var w = parseInt(v.slice(6, 8), 10);
    if (w < 1 || w > 53) return false;
    var iw = escolarIsoWeekOf(escolarMondayOfIsoWeek(y, w));
    return iw.y === y && iw.w === w;
  }
  return true; // semestre e ano: o formato já chega
}
function escolarFmtData(s) {
  var v = String(s == null ? '' : s);
  var pr = escolarPrec(v);
  if (pr === 'mes') return ESC_MESES_PT[parseInt(v.slice(5, 7), 10) - 1] + ' ' + v.slice(0, 4);
  if (pr === 'semana') {
    var seg = escolarMondayOfIsoWeek(parseInt(v.slice(0, 4), 10), parseInt(v.slice(6, 8), 10));
    var dom = new Date(seg.getTime() + 6 * 86400000);
    var intervalo = seg.getUTCMonth() === dom.getUTCMonth()
      ? seg.getUTCDate() + '–' + dom.getUTCDate() + ' ' + ESC_MESES_CURTO[dom.getUTCMonth()]
      : seg.getUTCDate() + ' ' + ESC_MESES_CURTO[seg.getUTCMonth()] + ' – ' + dom.getUTCDate() + ' ' + ESC_MESES_CURTO[dom.getUTCMonth()];
    return 'KW ' + parseInt(v.slice(6, 8), 10) + ' · ' + intervalo + ' ' + dom.getUTCFullYear();
  }
  if (pr === 'semestre') {
    var ano = parseInt(v.slice(0, 4), 10);
    return (v.slice(6) === '1' ? '1.º' : '2.º') + ' semestre ' + ano + '/' + String(ano + 1).slice(2);
  }
  if (pr === 'sem') return v === '' ? 'Sem data' : v;
  return v;
}
// Último dia do período (AAAA-MM-DD) ou '' se não houver data.
function escolarFim(s) {
  var v = String(s == null ? '' : s);
  var pr = escolarPrec(v);
  if (pr === 'dia') return v;
  if (pr === 'semana') return escolarISO(new Date(escolarMondayOfIsoWeek(parseInt(v.slice(0, 4), 10), parseInt(v.slice(6, 8), 10)).getTime() + 6 * 86400000));
  if (pr === 'mes') return escolarISO(new Date(Date.UTC(parseInt(v.slice(0, 4), 10), parseInt(v.slice(5, 7), 10), 0)));
  if (pr === 'semestre') return (parseInt(v.slice(0, 4), 10) + 1) + (v.slice(6) === '1' ? '-01-31' : '-07-31');
  if (pr === 'ano') return v + '-12-31';
  return '';
}
// Ordenação pelo fim do período: dia exato, depois semana, mês, semestre e
// ano que acabam nesse dia; "sem data" no fim.
// Agrupa itens concluídos por mês (mais recente primeiro). Sem data fica num grupo à parte, no fim.
function escolarGruposConcluidos(lista) {
  var mapa = {};
  lista.forEach(function (t) {
    var fim = escolarFim(t.data);
    var key = fim ? fim.slice(0, 7) : 'sem';
    (mapa[key] || (mapa[key] = [])).push(t);
  });
  var keys = Object.keys(mapa).filter(function (k) { return k !== 'sem'; }).sort().reverse();
  if (mapa.sem) keys.push('sem');
  return keys.map(function (k) {
    var itens = mapa[k].slice().sort(function (a, b) {
      return escolarSortKey(b.data).localeCompare(escolarSortKey(a.data));
    });
    return {
      key: k,
      label: k === 'sem' ? 'Sem data' : ESC_MESES_PT[parseInt(k.slice(5, 7), 10) - 1] + ' ' + k.slice(0, 4),
      itens: itens
    };
  });
}
function escolarSortKey(s) {
  var fim = escolarFim(s);
  if (!fim) return '9999-99-99~9';
  var sufixo = { dia: '', semana: '~1', mes: '~2', semestre: '~3', ano: '~4' }[escolarPrec(s)] || '';
  return fim + sufixo;
}
// "Já passou" só quando o período inteiro acabou.
function escolarJaPassou(s, hojeISO) {
  var fim = escolarFim(s);
  return !!fim && fim < hojeISO;
}
// Semestre da escola (1 = ago–jan, 2 = fev–jul) a que a data pertence; null se não der para saber.
function escolarSemestreNum(s) {
  var v = String(s == null ? '' : s);
  var pr = escolarPrec(v);
  if (pr === 'semestre') return v.slice(6) === '1' ? 1 : 2;
  var rep = '';
  if (pr === 'dia') rep = v;
  else if (pr === 'mes') rep = v + '-15';
  else if (pr === 'semana') rep = escolarISO(new Date(escolarMondayOfIsoWeek(parseInt(v.slice(0, 4), 10), parseInt(v.slice(6, 8), 10)).getTime() + 3 * 86400000));
  if (!rep) return null;
  var m = parseInt(rep.slice(5, 7), 10);
  return m >= 8 || m === 1 ? 1 : 2;
}
// Seletor Dia / Semana / Mês / Semestre / Sem data + o campo certo. Ao nível do
// módulo (não dentro de EscolarApp) para os campos não perderem o foco a escrever.
var EscolarDataFlex = function EscolarDataFlex(_ref) {
  var prec = _ref.prec,
    setPrec = _ref.setPrec,
    value = _ref.value,
    setValue = _ref.setValue,
    idBase = _ref.idBase;
  var converter = function converter(v, p) {
    v = String(v || '');
    if (p === 'sem') return '';
    var pr = escolarPrec(v);
    if (p === 'dia') return pr === 'dia' ? v : '';
    var r = '';
    if (pr === 'dia') r = v;
    else if (pr === 'mes' && p !== 'semana') r = v + '-15';
    else if (pr === 'semana') r = escolarISO(new Date(escolarMondayOfIsoWeek(parseInt(v.slice(0, 4), 10), parseInt(v.slice(6, 8), 10)).getTime() + 3 * 86400000));
    if (!r) return '';
    var y = parseInt(r.slice(0, 4), 10),
      m = parseInt(r.slice(5, 7), 10);
    if (p === 'mes') return r.slice(0, 7);
    if (p === 'ano') return r.slice(0, 4);
    if (p === 'semana') {
      var iw = escolarIsoWeekOf(new Date(r + 'T00:00:00Z'));
      return escolarWeekKey(iw.y, iw.w);
    }
    if (p === 'semestre') return m >= 8 ? y + '-S1' : m === 1 ? y - 1 + '-S1' : y - 1 + '-S2';
    return '';
  };
  var opcoes = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['semestre', 'Semestre']];
  if (prec === 'ano') opcoes.push(['ano', 'Ano']); // só para valores antigos
  opcoes.push(['sem', 'Sem data']);
  var inputStyle = {
    width: '100%',
    background: E.surface2,
    border: "1px solid ".concat(E.border),
    borderRadius: 9,
    padding: '9px 11px',
    color: E.text,
    fontSize: 16,
    outline: 'none',
    marginBottom: 12,
    boxSizing: 'border-box'
  };
  var agora = new Date();
  var hoje = new Date(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()));
  // Lista de semanas: da semana passada até ~10 meses; mantém o valor atual se estiver fora.
  var semanas = [];
  if (prec === 'semana') {
    var seg0 = escolarMondayOfIsoWeek(escolarIsoWeekOf(hoje).y, escolarIsoWeekOf(hoje).w);
    for (var i = -1; i < 44; i++) {
      var iw0 = escolarIsoWeekOf(new Date(seg0.getTime() + i * 7 * 86400000));
      semanas.push(escolarWeekKey(iw0.y, iw0.w));
    }
    if (value && semanas.indexOf(value) === -1) semanas.unshift(value);
  }
  // Lista de semestres: o atual e os 5 seguintes.
  var semestres = [];
  if (prec === 'semestre') {
    var mh = hoje.getUTCMonth() + 1,
      yh = hoje.getUTCFullYear();
    var ya = mh >= 8 ? yh : yh - 1,
      sa = mh >= 8 || mh === 1 ? 1 : 2;
    if (mh === 1) ya = yh - 1;
    for (var k = 0; k < 6; k++) {
      semestres.push(ya + '-S' + sa);
      if (sa === 1) sa = 2;
      else {
        sa = 1;
        ya += 1;
      }
    }
    if (value && semestres.indexOf(value) === -1) semestres.unshift(value);
  }
  var listaSelect = function listaSelect(lista, placeholder) {
    return /*#__PURE__*/React.createElement("select", {
      value: value || '',
      onChange: function onChange(e) { setValue(e.target.value); },
      id: idBase,
      style: inputStyle
    }, /*#__PURE__*/React.createElement("option", { value: "" }, placeholder), lista.map(function (v) {
      return /*#__PURE__*/React.createElement("option", { key: v, value: v }, escolarFmtData(v));
    }));
  };
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }
  }, opcoes.map(function (o) {
    var ativo = prec === o[0];
    return /*#__PURE__*/React.createElement("button", {
      key: o[0],
      type: "button",
      onClick: function onClick() {
        setPrec(o[0]);
        setValue(converter(value, o[0]));
      },
      style: {
        flex: '1 1 auto',
        background: ativo ? "".concat(E.purple, "18") : E.surface2,
        border: "1px solid ".concat(ativo ? E.purple : E.border),
        borderRadius: 8,
        padding: '7px 8px',
        color: ativo ? E.purple : E.muted,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, o[1]);
  })), prec === 'dia' && /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: value || '',
    onChange: function onChange(e) { setValue(e.target.value); },
    id: idBase,
    autoComplete: "off",
    style: inputStyle
  }), prec === 'semana' && listaSelect(semanas, 'Escolhe a semana (KW)…'), prec === 'mes' && /*#__PURE__*/React.createElement("input", {
    type: "month",
    value: value || '',
    onChange: function onChange(e) { setValue(e.target.value); },
    id: idBase,
    autoComplete: "off",
    style: inputStyle
  }), prec === 'semestre' && listaSelect(semestres, 'Escolhe o semestre…'), prec === 'ano' && /*#__PURE__*/React.createElement("input", {
    type: "text",
    inputMode: "numeric",
    maxLength: 4,
    placeholder: "Ex: 2027",
    value: value || '',
    onChange: function onChange(e) { setValue(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); },
    id: idBase,
    autoComplete: "off",
    style: inputStyle
  }), prec === 'sem' && /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 11, marginBottom: 12 }
  }, "Fica sem data, no fim da lista."));
};
function EscolarApp(_ref31) {
  var onBack = _ref31.onBack,
    _ref31$sharedDias = _ref31.sharedDias,
    sharedDias = _ref31$sharedDias === void 0 ? [] : _ref31$sharedDias,
    _ref31$addSharedDia = _ref31.addSharedDia,
    addSharedDia = _ref31$addSharedDia === void 0 ? function () {} : _ref31$addSharedDia,
    _ref31$activeUser = _ref31.activeUser,
    activeUser = _ref31$activeUser === void 0 ? 'patricio' : _ref31$activeUser;
  // Na app Vida Escolar, "isAdmin" significa acesso total: ver chips de ambos
  // os filhos (Lucas + Liam) e editar klasse de cada um. Ambos os pais
  // (Patricio + Cristina) têm este acesso. Lucas vê só Lucas; Liam vê só Liam.
  var isAdmin = activeUser === 'patricio' || activeUser === 'cristina';
  var defaultAluno = activeUser === 'liam' ? 'liam' : 'lucas';
  var _useState139 = (0, _react.useState)(defaultAluno),
    _useState140 = _slicedToArray(_useState139, 2),
    alunoKey = _useState140[0],
    setAlunoKey = _useState140[1];
  var _useState141 = (0, _react.useState)('horario'),
    _useState142 = _slicedToArray(_useState141, 2),
    tab = _useState142[0],
    setTab = _useState142[1];
  var _useState143 = (0, _react.useState)('semana'),
    _useState144 = _slicedToArray(_useState143, 2),
    horView = _useState144[0],
    setHorView = _useState144[1]; // 'semana' | 'dia'
  var _useState145 = (0, _react.useState)(function () {
      var d = new Date().getDay();
      return d === 0 ? 4 : d - 1 > 4 ? 0 : d - 1;
    }),
    _useState146 = _slicedToArray(_useState145, 2),
    dayIdx = _useState146[0],
    setDayIdx = _useState146[1];
  var _useState147 = (0, _react.useState)(1),
    _useState148 = _slicedToArray(_useState147, 2),
    semestre = _useState148[0],
    setSemestre = _useState148[1];
  var _useState149 = (0, _react.useState)(false),
    _useState150 = _slicedToArray(_useState149, 2),
    showAddDisc = _useState150[0],
    setShowAddDisc = _useState150[1];
  // Aba Notas: "mostrar disciplinas escondidas" é só estado em memória
  // (não se grava). A flag permanente vive em escolar_disciplinas.oculta_notas.
  var _useStateOcultasNotas = (0, _react.useState)(false),
    _useStateOcultasNotas2 = _slicedToArray(_useStateOcultasNotas, 2),
    mostrarOcultasNotas = _useStateOcultasNotas2[0],
    setMostrarOcultasNotas = _useStateOcultasNotas2[1];
  // ids de disciplinas com um update de oculta_notas em curso (ignora toques repetidos)
  var ocultaNotasPendRef = (0, _react.useRef)({});
  var _useState151= (0, _react.useState)(null),
    _useState152 = _slicedToArray(_useState151, 2),
    editDiscId = _useState152[0],
    setEditDiscId = _useState152[1]; // id da disciplina a editar
  var _useState153 = (0, _react.useState)(null),
    _useState154 = _slicedToArray(_useState153, 2),
    showAddNota = _useState154[0],
    setShowAddNota = _useState154[1];
  var _useState155 = (0, _react.useState)(false),
    _useState156 = _slicedToArray(_useState155, 2),
    showAddTPC = _useState156[0],
    setShowAddTPC = _useState156[1];
  var _useState157 = (0, _react.useState)(null),
    _useState158 = _slicedToArray(_useState157, 2),
    editAula = _useState158[0],
    setEditAula = _useState158[1];
  // chave "aluno-dia-i" do slot à espera que o utilizador escolha uma
  // disciplina antes de "🔔 Pôr aula" poder marcar livre:false (ver botão
  // mais abaixo) — nunca alterna às cegas um slot sem disc_id válido.
  var _useState177 = (0, _react.useState)(null),
    _useState178 = _slicedToArray(_useState177, 2),
    escolherDiscAula = _useState178[0],
    setEscolherDiscAula = _useState178[1];
  var _useState159 = (0, _react.useState)(false),
    _useState160 = _slicedToArray(_useState159, 2),
    editKlasse = _useState160[0],
    setEditKlasse = _useState160[1];
  var _useState161 = (0, _react.useState)(null),
    _useState162 = _slicedToArray(_useState161, 2),
    editKlasseKey = _useState162[0],
    setEditKlasseKey = _useState162[1];
  var _useState163 = (0, _react.useState)(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    _useState164 = _slicedToArray(_useState163, 2),
    calMonth = _useState164[0],
    setCalMonth = _useState164[1];
  var _useState165 = (0, _react.useState)(new Date().getDate()),
    _useState166 = _slicedToArray(_useState165, 2),
    selDay = _useState166[0],
    setSelDay = _useState166[1];
  var _useState167 = (0, _react.useState)(''),
    _useState168 = _slicedToArray(_useState167, 2),
    novaNotaVal = _useState168[0],
    setNovaNotaVal = _useState168[1];
  var _useState169 = (0, _react.useState)({
      nome: '',
      prof: '',
      tel: '',
      emoji: '📚',
      cor: '#7C3AED'
    }),
    _useState170 = _slicedToArray(_useState169, 2),
    novaDisc = _useState170[0],
    setNovaDisc = _useState170[1];
  var _useState171 = (0, _react.useState)({
      discId: 1,
      titulo: '',
      data: '',
      feito: false,
      tipo: 'tpc'
    }),
    _useState172 = _slicedToArray(_useState171, 2),
    novaTPC = _useState172[0],
    setNovaTPC = _useState172[1];
  var _useStateNovaTpcPrec = (0, _react.useState)('dia'),
    _useStateNovaTpcPrec2 = _slicedToArray(_useStateNovaTpcPrec, 2),
    novaTpcPrec = _useStateNovaTpcPrec2[0],
    setNovaTpcPrec = _useStateNovaTpcPrec2[1];
  var _useStateShowAddEvento = (0, _react.useState)(false),
    _useStateShowAddEvento2 = _slicedToArray(_useStateShowAddEvento, 2),
    showAddEvento = _useStateShowAddEvento2[0],
    setShowAddEvento = _useStateShowAddEvento2[1];
  var _useStateEditEventoId = (0, _react.useState)(null),
    _useStateEditEventoId2 = _slicedToArray(_useStateEditEventoId, 2),
    editEventoId = _useStateEditEventoId2[0],
    setEditEventoId = _useStateEditEventoId2[1];
  var _useStateNovoEvento = (0, _react.useState)({
      nome: '',
      dataInicio: '',
      dataFim: '',
      lucas: true,
      liam: true,
      nota: ''
    }),
    _useStateNovoEvento2 = _slicedToArray(_useStateNovoEvento, 2),
    novoEvento = _useStateNovoEvento2[0],
    setNovoEvento = _useStateNovoEvento2[1];
  var _useStateEventoErr = (0, _react.useState)(''),
    _useStateEventoErr2 = _slicedToArray(_useStateEventoErr, 2),
    eventoErr = _useStateEventoErr2[0],
    setEventoErr = _useStateEventoErr2[1];
  var _useState173 = (0, _react.useState)([]),
    _useState174 = _slicedToArray(_useState173, 2),
    escolarToasts = _useState174[0],
    setEscolarToasts = _useState174[1];
  var _useStateAddAula = (0, _react.useState)(false),
    _useStateAddAula2 = _slicedToArray(_useStateAddAula, 2),
    showAddAula = _useStateAddAula2[0],
    setShowAddAula = _useStateAddAula2[1];
  var _useStateNovaAula = (0, _react.useState)({
      discId: 1,
      hi: '',
      hf: '',
      sala: '',
      livre: false
    }),
    _useStateNovaAula2 = _slicedToArray(_useStateNovaAula, 2),
    novaAula = _useStateNovaAula2[0],
    setNovaAula = _useStateNovaAula2[1];
  var _useStateEditTpc = (0, _react.useState)(null),
    _useStateEditTpc2 = _slicedToArray(_useStateEditTpc, 2),
    editTpcId = _useStateEditTpc2[0],
    setEditTpcId = _useStateEditTpc2[1];
  var _useStateEditTpcTitulo = (0, _react.useState)(''),
    _useStateEditTpcTitulo2 = _slicedToArray(_useStateEditTpcTitulo, 2),
    editTpcTitulo = _useStateEditTpcTitulo2[0],
    setEditTpcTitulo = _useStateEditTpcTitulo2[1];
  var _useStateEditTpcData = (0, _react.useState)(''),
    _useStateEditTpcData2 = _slicedToArray(_useStateEditTpcData, 2),
    editTpcData = _useStateEditTpcData2[0],
    setEditTpcData = _useStateEditTpcData2[1];
  var _useStateEditTpcPrec = (0, _react.useState)('dia'),
    _useStateEditTpcPrec2 = _slicedToArray(_useStateEditTpcPrec, 2),
    editTpcPrec = _useStateEditTpcPrec2[0],
    setEditTpcPrec = _useStateEditTpcPrec2[1];
  // Concluídos agrupados por mês: só o mês atual abre por defeito.
  var _useStateConcAbertos = (0, _react.useState)({}),
    _useStateConcAbertos2 = _slicedToArray(_useStateConcAbertos, 2),
    concluidosAbertos = _useStateConcAbertos2[0],
    setConcluidosAbertos = _useStateConcAbertos2[1];
  var _useStateNotaInputs = (0, _react.useState)({}),
    _useStateNotaInputs2 = _slicedToArray(_useStateNotaInputs, 2),
    notaInputs = _useStateNotaInputs2[0],
    setNotaInputs = _useStateNotaInputs2[1];
  var _useStateEditNota = (0, _react.useState)(null),
    _useStateEditNota2 = _slicedToArray(_useStateEditNota, 2),
    editNotaKey = _useStateEditNota2[0],
    setEditNotaKey = _useStateEditNota2[1];
  // Aba "Testes e coisas importantes": secção "Passados" começa recolhida —
  // só em memória, nunca gravado (não é um dado do aluno, é só UI local).
  var _useStateTestesPassadosAbertos = (0, _react.useState)(false),
    _useStateTestesPassadosAbertos2 = _slicedToArray(_useStateTestesPassadosAbertos, 2),
    testesPassadosAbertos = _useStateTestesPassadosAbertos2[0],
    setTestesPassadosAbertos = _useStateTestesPassadosAbertos2[1];
  var _useStateEditNotaVal = (0, _react.useState)(''),
    _useStateEditNotaVal2 = _slicedToArray(_useStateEditNotaVal, 2),
    editNotaVal = _useStateEditNotaVal2[0],
    setEditNotaVal = _useStateEditNotaVal2[1];
  // Painel "Responsável de turma": respEditor diz qual aluno está a ser
  // editado e por qual ponto de entrada ('chip' = ✏️ do cartão do aluno,
  // 'grid' = botão na grelha do horário) — os dois abrem o mesmo painel/estado,
  // nunca duas instâncias ao mesmo tempo. respForm é sempre controlado
  // (value/onChange), nunca defaultValue+getElementById.
  var _useStateRespEditor = (0, _react.useState)(null),
    _useStateRespEditor2 = _slicedToArray(_useStateRespEditor, 2),
    respEditor = _useStateRespEditor2[0],
    setRespEditor = _useStateRespEditor2[1];
  var _useStateRespForm = (0, _react.useState)({
      klasse: '',
      nome: '',
      tel: '',
      email: '',
      obs: ''
    }),
    _useStateRespForm2 = _slicedToArray(_useStateRespForm, 2),
    respForm = _useStateRespForm2[0],
    setRespForm = _useStateRespForm2[1];
  // Painel "Ícone & cor" do cartão do aluno (✏️ sobre o avatar) — mesmo
  // isAdmin que já controla a edição de turma/responsável. iconEditKey diz
  // qual aluno está a ser editado; iconCorForm é sempre controlado
  // (value/onChange), nunca defaultValue+getElementById.
  var _useStateIconEdit = (0, _react.useState)(null),
    _useStateIconEdit2 = _slicedToArray(_useStateIconEdit, 2),
    iconEditKey = _useStateIconEdit2[0],
    setIconEditKey = _useStateIconEdit2[1];
  var _useStateIconForm = (0, _react.useState)({ emoji: '', cor: '' }),
    _useStateIconForm2 = _slicedToArray(_useStateIconForm, 2),
    iconCorForm = _useStateIconForm2[0],
    setIconCorForm = _useStateIconForm2[1];
  // Turma/Cidade do painel único do aluno — controlados (value/onChange), carregados de
  // alunosData ao abrir o painel (abrirResponsavel). Vazio = "sem valor", nunca um
  // valor de exemplo. guardandoPainel(+Ref) trava o duplo clique no Guardar.
  var _useStateTurmaForm = (0, _react.useState)({ klasse: '', cidade: '' }),
    _useStateTurmaForm2 = _slicedToArray(_useStateTurmaForm, 2),
    turmaForm = _useStateTurmaForm2[0],
    setTurmaForm = _useStateTurmaForm2[1];
  var _useStateGuardandoPainel = (0, _react.useState)(false),
    _useStateGuardandoPainel2 = _slicedToArray(_useStateGuardandoPainel, 2),
    guardandoPainel = _useStateGuardandoPainel2[0],
    setGuardandoPainel = _useStateGuardandoPainel2[1];
  var guardandoPainelRef = (0, _react.useRef)(false);
  // Editor "Nome da turma" do selo do cabeçalho: input controlado (klasseHdr) e trava
  // própria de duplo clique. klasseHdr é recarregado de alunosData ao abrir o editor e
  // ao mudar de aluno (efeito abaixo), nunca de um valor por omissão.
  var _useStateKlasseHdr = (0, _react.useState)(''),
    _useStateKlasseHdr2 = _slicedToArray(_useStateKlasseHdr, 2),
    klasseHdr = _useStateKlasseHdr2[0],
    setKlasseHdr = _useStateKlasseHdr2[1];
  var _useStateGuardandoKlasse = (0, _react.useState)(false),
    _useStateGuardandoKlasse2 = _slicedToArray(_useStateGuardandoKlasse, 2),
    guardandoKlasse = _useStateGuardandoKlasse2[0],
    setGuardandoKlasse = _useStateGuardandoKlasse2[1];
  var guardandoKlasseRef = (0, _react.useRef)(false);
  // Ref único que junta TODOS os formulários de adicionar/editar desta app
  // (disciplina, nota, TPC, aula, turma). Enquanto qualquer um estiver
  // aberto, o reload automático (visibilitychange) fica bloqueado — evita
  // perder o que a pessoa está a escrever em QUALQUER campo da app, não só
  // num formulário específico.
  var algumFormularioAbertoRef = (0, _react.useRef)(false);
  algumFormularioAbertoRef.current = !!(
    showAddDisc || editDiscId !== null ||
    showAddNota !== null ||
    showAddTPC || editTpcId !== null ||
    editAula !== null || showAddAula ||
    editKlasse || editKlasseKey !== null ||
    editNotaKey !== null ||
    respEditor !== null ||
    iconEditKey !== null
  );
  var addEscolarToast = function addEscolarToast(msg) {
    var sub = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : '';
    var id = Date.now() + Math.random();
    setEscolarToasts(function (p) {
      return [].concat(_toConsumableArray(p), [{
        id: id,
        msg: msg,
        sub: sub
      }]);
    });
    setTimeout(function () {
      return setEscolarToasts(function (p) {
        return p.filter(function (t) {
          return t.id !== id;
        });
      });
    }, 4000);
  };
  var fmtDataEscolar = function fmtDataEscolar(iso) {
    var p = String(iso || '').split('-');
    if (p.length === 3) return p[2] + '.' + p[1] + '.' + p[0];
    return iso ? escolarFmtData(iso) : 'sem data';
  };
  // Aviso A: push imediato só para o Patricio quando um teste é criado,
  // editado ou apagado. Nunca bloqueia a gravação — é sempre o último
  // passo, disparado depois de escolar_tpc/family_events já terem sido
  // gravados (ver pontos de chamada).
  var sendEscolarPushToPatricio = function sendEscolarPushToPatricio(title, body) {
    if (!window.supabaseClient) return;
    getEligibleProfileIds('escolar', 'patricio').then(function (ids) {
      if (!ids.length) return;
      return window.supabaseClient.functions.invoke('send-push', {
        body: { title: title, body: body, profileIds: ids }
      }).then(function (res) {
        if (res && res.error) {
          console.error('[escolar] send-push falhou:', res.error);
          addEscolarToast('⚠️ Falha ao enviar notificação: ' + title);
        }
      });
    }).catch(function (err) {
      console.error('[escolar] erro ao enviar push:', err);
      addEscolarToast('⚠️ Falha ao enviar notificação: ' + title);
    });
  };
  // ── Sincronização Vida Escolar → Família (family_events): TESTES e TPC ──
  // Sentido único: esta app escreve em family_events, a Família nunca
  // escreve de volta aqui. source='escolar', source_id = id do tpc.
  // Teste = laranja, TPC = roxo. Só com dia exato; TPC feito sai do calendário.
  var COR_EVENTO_ESCOLAR = { teste: '#F97316', tpc: '#A855F7' };
  var montarLinhaEventoEscolar = function montarLinhaEventoEscolar(t, nomeDisc, nomeAluno, chaveAluno) {
    var ehTeste = t.tipo === 'teste';
    return {
      title: (ehTeste ? '📚 Teste: ' : '📝 TPC: ') + nomeDisc + (t.titulo ? ' — ' + t.titulo : ''),
      emoji: ehTeste ? '📚' : '📝',
      event_date: t.data,
      event_time: null,
      description: nomeAluno + (ehTeste ? ' tem teste' : ' tem TPC'),
      color: ehTeste ? COR_EVENTO_ESCOLAR.teste : COR_EVENTO_ESCOLAR.tpc,
      categoria: 'escola',
      participant_ids: [chaveAluno],
      member_id: null,
      source: 'escolar',
      source_id: t.id,
      created_by: nomeAluno,
      // Feito (TPC ou teste) fica no calendário, riscado e a azul (mesmo estado "feito" da Família).
      arquivado: !!t.feito
    };
  };
  var eventoEscolarDeveExistir = function eventoEscolarDeveExistir(t) {
    return escolarPrec(t.data) === 'dia';
  };
  // Cria/atualiza/remove o evento da Família conforme o estado atual do item.
  var sincEventoEscolar = function sincEventoEscolar(t) {
    if (!window.supabaseClient) return;
    if (!eventoEscolarDeveExistir(t)) {
      apagarEventoTeste(t.id);
      return;
    }
    var disc = aluno.disciplinas.find(function (d) { return d.id === t.discId; });
    var nomeDisc = (disc && disc.nome) || 'Escola';
    var linha = montarLinhaEventoEscolar(t, nomeDisc, aluno.nome, alunoKey);
    window.supabaseClient.from('family_events').update({
      title: linha.title,
      event_date: linha.event_date,
      emoji: linha.emoji,
      color: linha.color,
      description: linha.description,
      arquivado: linha.arquivado
    }).eq('source', 'escolar').eq('source_id', t.id).select('id').then(function (updRes) {
      if (updRes && updRes.error) {
        console.error('[escolar→familia] falha ao atualizar evento:', updRes.error);
        window.mostrarErro('Vida Escolar', updRes.error);
        return;
      }
      if (updRes && updRes.data && updRes.data.length > 0) return;
      window.supabaseClient.from('family_events').insert(linha).then(function (insRes) {
        if (insRes && insRes.error) {
          console.error('[escolar→familia] falha ao criar evento em family_events:', insRes.error);
          window.mostrarErro('Vida Escolar', insRes.error);
        }
      }).catch(function (err) {
        console.error('[escolar→familia] falha ao criar evento em family_events:', err);
        window.mostrarErro('Vida Escolar', err);
      });
    }).catch(function (err) {
      console.error('[escolar→familia] falha ao atualizar evento:', err);
      window.mostrarErro('Vida Escolar', err);
    });
  };
  // tpc → teste: sincroniza o evento (laranja) e avisa o Patricio.
  var criarEventoTesteSeNaoExistir = function criarEventoTesteSeNaoExistir(t) {
    if (!window.supabaseClient) return;
    var disc = aluno.disciplinas.find(function (d) { return d.id === t.discId; });
    var nomeDisc = (disc && disc.nome) || 'Escola';
    var pushTitle = '📚 Novo teste: ' + aluno.nome + ' — ' + nomeDisc + ' — ' + fmtDataEscolar(t.data);
    sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { tipo: 'teste' }));
    sendEscolarPushToPatricio(pushTitle, t.titulo || 'Novo teste registado');
  };
  // teste → tpc, ou apagar um teste: remove a linha de family_events.
  var apagarEventoTeste = function apagarEventoTeste(tpcId) {
    if (!window.supabaseClient) return;
    window.supabaseClient.from('family_events').delete().eq('source', 'escolar').eq('source_id', tpcId).then(function (res) {
      if (res && res.error) {
        console.error('[escolar→familia] falha ao apagar evento do teste:', res.error);
        window.mostrarErro('Vida Escolar', res.error);
      }
    }).catch(function (err) {
      console.error('[escolar→familia] falha ao apagar evento do teste:', err);
      window.mostrarErro('Vida Escolar', err);
    });
  };
  // Check TPC on load
  (0, _react.useEffect)(function () {
    var today = '2026-06-15';
    var tomorrow = '2026-06-16';
    var urgentes = aluno.tpc.filter(function (t) {
      return !t.feito && (t.data === today || t.data === tomorrow);
    });
    urgentes.forEach(function (t) {
      var d = getDisc(t.discId);
      addEscolarToast(t.data === today ? "\u26A0\uFE0F TPC para hoje! ".concat(d.nome) : "\uD83D\uDD14 TPC amanh\xE3! ".concat(d.nome), t.titulo);
    });
  }, [alunoKey]);

  // Per-student state
  var _useState175 = (0, _react.useState)(ALUNOS_DEF),
    _useState176 = _slicedToArray(_useState175, 2),
    alunosData = _useState176[0],
    setAlunosData = _useState176[1];
  var aluno = alunosData[alunoKey];
  // Persistido em window (tal como _saveTimers/_saveLatest/_saveDomains
  // abaixo) — um simples "var = {}" era reinicializado a cada render, o
  // que tornava a marca "gravação em curso" invisível para closures de
  // useEffect (com deps []) criadas num render anterior, como o guard do
  // reload em segundo plano precisa de ler de forma fiável (ver tarefa 4).
  var _escolarSaveInFlight = window._escolarSaveInFlight || (window._escolarSaveInFlight = {});
  var _escolarSavePending = window._escolarSavePending || (window._escolarSavePending = {});
  var _escolarSavePendingDomains = window._escolarSavePendingDomains || (window._escolarSavePendingDomains = {});
  // Verdadeiro só depois de a leitura inicial de escolar_perfil (loadEscolarData)
  // terminar sem erro pelo menos uma vez nesta sessão. gravarPerfil usa isto
  // para nunca escrever resp_* a partir de um estado em memória que ainda não
  // foi confirmado contra a base — evita apagar um responsável real com um
  // valor vazio só porque a leitura inicial ainda não chegou ou falhou.
  var _escolarPerfilLoadOk = window._escolarPerfilLoadOk || (window._escolarPerfilLoadOk = { ok: false });
  // domains: lista de quais secoes gravar ('disciplinas','horario','notas','tpc','perfil').
  // Se omitido, grava tudo (usado apenas na semeadura inicial a partir de ALUNOS_DEF).
  // Isto evita que uma edicao pequena (ex: marcar um TPC) reescreva o horario
  // inteiro com uma copia local desatualizada e apague correcoes feitas noutro
  // dispositivo — cada accao agora so toca na tabela que realmente mudou.
  var doSaveAlunoSnapshot = function doSaveAlunoSnapshot(key, data, domains) {
    if (!window.supabaseClient) return Promise.resolve();
    var sb = window.supabaseClient;
    var doms = domains || ['disciplinas', 'horario', 'notas', 'tpc', 'perfil'];
    var inc = function inc(d) { return doms.indexOf(d) !== -1; };
    if (doms.length === 0) console.warn('[escolar] saveAlunoSnapshot chamado sem dominio — nada vai ser gravado');
    // Helper: log erro se o INSERT devolver { error }
    var logIns = function logIns(tbl) {
      return function (r) {
        if (r && r.error) console.warn('[escolar] INSERT ' + tbl + ' falhou:', r.error.message || r.error);
      };
    };
    var isBadDiscId = function isBadDiscId(v) {
      return v === null || v === undefined || Number.isNaN(v);
    };
    // Gravação sequenciada em 3 fases, para a futura FK disc_id ->
    // escolar_disciplinas(id) nunca apanhar uma disciplina ainda não
    // inserida: 1) disciplinas sozinha; só se não falhar, 2) horario/tpc/
    // notas em paralelo entre si; só depois, 3) eventos/perfil em paralelo
    // entre si (não referenciam disc_id, não dependem da ordem).
    var gravarDisciplinas = function gravarDisciplinas() {
      var rows = (data.disciplinas || []).map(function (d) {
        return {
          id: d.id,
          aluno: key,
          abr: d.abr || '',
          nome: d.nome || '',
          prof: d.prof || '',
          tel: d.tel || '',
          emoji: d.emoji || '',
          cor: d.cor || ''
        };
      });
      // Guarda nova: se a nova lista deixar de fora uma disciplina ainda
      // usada no horário (aulas não livres), no TPC ou nas notas em memória,
      // abortar sem apagar nada — evita repetir o incidente do Liam 17/09
      // (disciplinas apagadas com aulas ainda a apontar para elas).
      var idsNovos = {};
      rows.forEach(function (r) { idsNovos[r.id] = true; });
      var idsUsados = {};
      Object.keys(data.horario || {}).forEach(function (dia) {
        (data.horario[dia] || []).forEach(function (slot) {
          if (!slot.livre && !isBadDiscId(slot.discId)) idsUsados[slot.discId] = true;
        });
      });
      (data.tpc || []).forEach(function (t) { if (!isBadDiscId(t.discId)) idsUsados[t.discId] = true; });
      Object.keys(data.notas || {}).forEach(function (discId) { idsUsados[Number(discId)] = true; });
      var idsEmFalta = Object.keys(idsUsados).map(Number).filter(function (id) { return !idsNovos[id]; });
      if (idsEmFalta.length > 0) {
        return sb.from('escolar_disciplinas').select('id,nome').eq('aluno', key).in('id', idsEmFalta).then(function (nomesRes) {
          var nomes = ((nomesRes && nomesRes.data) || []).map(function (d) { return d.nome || ('#' + d.id); });
          if (!nomes.length) nomes = idsEmFalta.map(function (id) { return '#' + id; });
          console.error('[escolar] disciplinas: gravação cancelada, ainda em uso no horário/TPC/notas: ' + nomes.join(', '));
          window.mostrarErro('Vida Escolar', { message: 'Não é possível remover ' + nomes.join(', ') + ' — ainda está a ser usada no horário, TPC ou notas. Os dados no servidor ficaram intactos.' });
          return false;
        }).catch(function (e) {
          console.error('[escolar] disciplinas: erro ao verificar uso antes de apagar:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      // Atualização cirúrgica (NUNCA apagar tudo): 1) ler os ids atuais do aluno no servidor; 2) upsert das linhas novas
      // (onConflict 'id' — ids únicos entre alunos: Lucas 1..19, Liam 101+, novos = Date.now()); 3) só depois apagar SÓ os ids
      // que existem no servidor e já não estão na lista nova. As FK têm ON DELETE CASCADE (notas) e SET NULL (horário, TPC):
      // apagar e reinserir tudo apagava as notas do aluno e punha disc_id a NULL em todo o horário/TPC.
      // Se o upsert falhar, não se apaga nada. Sem removidos, não há DELETE.
      var atualizarCirurgico = function atualizarCirurgico() {
        return sb.from('escolar_disciplinas').select('id').eq('aluno', key).then(function (selRes) {
          if (selRes && selRes.error) {
            console.warn('[escolar] SELECT disciplinas falhou — a não gravar (preservar dados existentes):', selRes.error.message);
            window.mostrarErro('Vida Escolar', selRes.error);
            return false;
          }
          var idsServidor = ((selRes && selRes.data) || []).map(function (r) { return r.id; });
          var removidos = idsServidor.filter(function (id) { return !idsNovos[id]; });
          var upsertar = rows.length > 0
            ? sb.from('escolar_disciplinas').upsert(rows, { onConflict: 'id' }).then(function (upRes) {
                logIns('disciplinas')(upRes);
                if (upRes && upRes.error) {
                  window.mostrarErro('Vida Escolar', upRes.error);
                  return false;
                }
                return true;
              })
            : Promise.resolve(true);
          return upsertar.then(function (ok) {
            if (!ok) return false; // upsert falhou: nada é apagado
            if (removidos.length === 0) return true;
            return sb.from('escolar_disciplinas').delete().eq('aluno', key).in('id', removidos).then(function (delRes) {
              if (delRes && delRes.error) {
                console.warn('[escolar] DELETE dos removidos falhou:', delRes.error.message);
                window.mostrarErro('Vida Escolar', delRes.error);
                return false;
              }
              return true;
            });
          });
        }).catch(function (e) {
          console.warn('[escolar] erro disciplinas:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      };
      if (rows.length === 0) {
        return sb.from('escolar_disciplinas').select('id', { count: 'exact', head: true }).eq('aluno', key).then(function (cntRes) {
          // Fail-closed: sem contagem confirmada (erro ou count desconhecido) NÃO se grava nada.
          if (!cntRes || cntRes.error || typeof cntRes.count !== 'number') {
            console.warn('[escolar] disciplinas: gravacao cancelada, nao foi possivel confirmar a contagem no servidor:', (cntRes && cntRes.error && cntRes.error.message) || 'contagem desconhecida');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de disciplinas cancelada: não foi possível confirmar quantos registos existem no servidor. Os dados no servidor ficaram intactos.' });
            return false;
          }
          var n = cntRes.count;
          if (n >= 2) {
            console.warn('[escolar] disciplinas: gravacao cancelada, ' + n + ' registos ficariam perdidos');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de disciplinas cancelada: ' + n + ' registos seriam apagados sem substituto. Os dados no servidor ficaram intactos.' });
            return false;
          }
          return atualizarCirurgico();
        }).catch(function (e) {
          console.warn('[escolar] erro contagem disciplinas:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      return atualizarCirurgico();
    };
    var gravarHorario = function gravarHorario() {
      var rows = [];
      Object.keys(data.horario || {}).forEach(function (dia) {
        (data.horario[dia] || []).forEach(function (slot) {
          rows.push({
            aluno: key,
            dia: Number(dia),
            disc_id: slot.discId,
            hi: slot.hi || '',
            hf: slot.hf || '',
            sala: slot.sala || '',
            livre: !!slot.livre
          });
        });
      });
      // Guarda A reforçada: além de null/undefined/NaN, um disc_id que já não
      // existe na lista de disciplinas em memória também é inválido — foi
      // isto que causou os incidentes Lucas 11/09 (disc_id a NULL) e Liam
      // 17/09 (31 aulas a apontar para ids de disciplinas apagadas, o
      // horário inteiro apareceu "Livre"). Aulas livre=true não contam.
      var idsDisciplinasAtuais = {};
      (data.disciplinas || []).forEach(function (d) { idsDisciplinasAtuais[d.id] = true; });
      var semDisciplina = rows.filter(function (r) { return !r.livre && (isBadDiscId(r.disc_id) || !idsDisciplinasAtuais[r.disc_id]); });
      if (semDisciplina.length > 0) {
        // A guarda cancela a gravação do horário INTEIRO — sem dizer QUAL
        // aula está em falta o utilizador fica bloqueado sem saber onde.
        var diasSemanaGuarda = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
        var listaAulasSemDisc = semDisciplina.map(function (r) { return (diasSemanaGuarda[r.dia] || ('dia ' + r.dia)) + ' ' + (r.hi || '?'); }).join(', ');
        console.error('[escolar] horario: gravação cancelada, ' + semDisciplina.length + ' aula(s) com disc_id inválido ou que já não existe nas disciplinas atuais: ' + listaAulasSemDisc);
        window.mostrarErro('Vida Escolar', { message: 'Gravação de horário cancelada: ' + semDisciplina.length + ' aula(s) apontam para uma disciplina inválida ou já apagada (' + listaAulasSemDisc + '). Os dados no servidor ficaram intactos.' });
        return Promise.resolve(false);
      }
      var apagarEInserir = function apagarEInserir() {
        return sb.from('escolar_horario').delete().eq('aluno', key).then(function (delRes) {
          if (delRes && delRes.error) {
            console.warn('[escolar] DELETE horario falhou — NAO inserindo:', delRes.error.message);
            window.mostrarErro('Vida Escolar', delRes.error);
            return false;
          }
          if (rows.length > 0) {
            return sb.from('escolar_horario').insert(rows).then(function (insRes) {
              logIns('horario')(insRes);
              if (insRes && insRes.error) {
                window.mostrarErro('Vida Escolar', insRes.error);
                return false;
              }
              return true;
            });
          }
          return true;
        }).catch(function (e) {
          console.warn('[escolar] erro horario:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      };
      if (rows.length === 0) {
        return sb.from('escolar_horario').select('id', { count: 'exact', head: true }).eq('aluno', key).then(function (cntRes) {
          // Fail-closed: sem contagem confirmada (erro ou count desconhecido) NÃO se grava nada.
          if (!cntRes || cntRes.error || typeof cntRes.count !== 'number') {
            console.warn('[escolar] horario: gravacao cancelada, nao foi possivel confirmar a contagem no servidor:', (cntRes && cntRes.error && cntRes.error.message) || 'contagem desconhecida');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de horário cancelada: não foi possível confirmar quantos registos existem no servidor. Os dados no servidor ficaram intactos.' });
            return false;
          }
          var n = cntRes.count;
          if (n >= 2) {
            console.warn('[escolar] horario: gravacao cancelada, ' + n + ' registos ficariam perdidos');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de horário cancelada: ' + n + ' registos seriam apagados sem substituto. Os dados no servidor ficaram intactos.' });
            return false;
          }
          return apagarEInserir();
        }).catch(function (e) {
          console.warn('[escolar] erro contagem horario:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      return apagarEInserir();
    };
    var gravarNotas = function gravarNotas() {
      var rows = [];
      Object.keys(data.notas || {}).forEach(function (discId) {
        Object.keys(data.notas[discId] || {}).forEach(function (sem) {
          (data.notas[discId][sem] || []).forEach(function (valor) {
            rows.push({
              aluno: key,
              disc_id: Number(discId),
              semestre: Number(sem),
              valor: valor
            });
          });
        });
      });
      var semDisciplina = rows.filter(function (r) { return isBadDiscId(r.disc_id); });
      if (semDisciplina.length > 0) {
        console.warn('[escolar] notas: gravacao cancelada, ' + semDisciplina.length + ' notas sem disciplina');
        window.mostrarErro('Vida Escolar', { message: 'Gravação de notas cancelada: ' + semDisciplina.length + ' registos sem disciplina. Os dados no servidor ficaram intactos.' });
        return Promise.resolve(false);
      }
      var apagarEInserir = function apagarEInserir() {
        return sb.from('escolar_notas').delete().eq('aluno', key).then(function (delRes) {
          if (delRes && delRes.error) {
            console.warn('[escolar] DELETE notas falhou:', delRes.error.message);
            window.mostrarErro('Vida Escolar', delRes.error);
            return false;
          }
          if (rows.length > 0) {
            return sb.from('escolar_notas').insert(rows).then(function (insRes) {
              logIns('notas')(insRes);
              if (insRes && insRes.error) {
                window.mostrarErro('Vida Escolar', insRes.error);
                return false;
              }
              return true;
            });
          }
          return true;
        }).catch(function (e) {
          console.warn('[escolar] erro notas:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      };
      if (rows.length === 0) {
        return sb.from('escolar_notas').select('id', { count: 'exact', head: true }).eq('aluno', key).then(function (cntRes) {
          var n = (cntRes && cntRes.count) || 0;
          if (n >= 2) {
            console.warn('[escolar] notas: gravacao cancelada, ' + n + ' registos ficariam perdidos');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de notas cancelada: ' + n + ' registos seriam apagados sem substituto. Os dados no servidor ficaram intactos.' });
            return false;
          }
          return apagarEInserir();
        }).catch(function (e) {
          console.warn('[escolar] erro contagem notas:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      return apagarEInserir();
    };
    var gravarTpc = function gravarTpc() {
      var rows = (data.tpc || []).map(function (t) {
        return {
          id: t.id,
          aluno: key,
          disc_id: t.discId,
          titulo: t.titulo || '',
          data: t.data || '',
          feito: !!t.feito,
          tipo: t.tipo || 'tpc'
        };
      });
      // Guarda A reforçada (ver nota igual no bloco 'horario' acima): também
      // rejeita disc_id que já não existe nas disciplinas em memória.
      var idsDisciplinasAtuaisTpc = {};
      (data.disciplinas || []).forEach(function (d) { idsDisciplinasAtuaisTpc[d.id] = true; });
      var semDisciplina = rows.filter(function (r) { return isBadDiscId(r.disc_id) || !idsDisciplinasAtuaisTpc[r.disc_id]; });
      if (semDisciplina.length > 0) {
        console.error('[escolar] tpc: gravação cancelada, ' + semDisciplina.length + ' registo(s) com disc_id inválido ou que já não existe nas disciplinas atuais');
        window.mostrarErro('Vida Escolar', { message: 'Gravação de tpc cancelada: ' + semDisciplina.length + ' registo(s) apontam para uma disciplina inválida ou já apagada. Os dados no servidor ficaram intactos.' });
        return Promise.resolve(false);
      }
      var apagarEInserir = function apagarEInserir() {
        return sb.from('escolar_tpc').delete().eq('aluno', key).then(function (delRes) {
          if (delRes && delRes.error) {
            console.warn('[escolar] DELETE tpc falhou:', delRes.error.message);
            window.mostrarErro('Vida Escolar', delRes.error);
            return false;
          }
          if (rows.length > 0) {
            return sb.from('escolar_tpc').insert(rows).then(function (insRes) {
              logIns('tpc')(insRes);
              if (insRes && insRes.error) {
                window.mostrarErro('Vida Escolar', insRes.error);
                return false;
              }
              return true;
            });
          }
          return true;
        }).catch(function (e) {
          console.warn('[escolar] erro tpc:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      };
      if (rows.length === 0) {
        return sb.from('escolar_tpc').select('id', { count: 'exact', head: true }).eq('aluno', key).then(function (cntRes) {
          // Fail-closed: sem contagem confirmada (erro ou count desconhecido) NÃO se grava nada.
          if (!cntRes || cntRes.error || typeof cntRes.count !== 'number') {
            console.warn('[escolar] tpc: gravacao cancelada, nao foi possivel confirmar a contagem no servidor:', (cntRes && cntRes.error && cntRes.error.message) || 'contagem desconhecida');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de tpc cancelada: não foi possível confirmar quantos registos existem no servidor. Os dados no servidor ficaram intactos.' });
            return false;
          }
          var n = cntRes.count;
          if (n >= 2) {
            console.warn('[escolar] tpc: gravacao cancelada, ' + n + ' registos ficariam perdidos');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de tpc cancelada: ' + n + ' registos seriam apagados sem substituto. Os dados no servidor ficaram intactos.' });
            return false;
          }
          return apagarEInserir();
        }).catch(function (e) {
          console.warn('[escolar] erro contagem tpc:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      return apagarEInserir();
    };
    var gravarEventos = function gravarEventos() {
      var rows = (data.eventos || []).map(function (ev) {
        return {
          id: ev.id,
          aluno: key,
          nome: ev.nome || '',
          data_inicio: ev.dataInicio || '',
          data_fim: ev.dataFim || null,
          nota: ev.nota || ''
        };
      });
      var apagarEInserir = function apagarEInserir() {
        return sb.from('escolar_eventos').delete().eq('aluno', key).then(function (delRes) {
          if (delRes && delRes.error) {
            console.warn('[escolar] DELETE eventos falhou — NAO inserindo (preservar dados existentes):', delRes.error.message);
            window.mostrarErro('Vida Escolar', delRes.error);
            return false;
          }
          if (rows.length > 0) {
            return sb.from('escolar_eventos').insert(rows).then(function (insRes) {
              logIns('eventos')(insRes);
              if (insRes && insRes.error) {
                window.mostrarErro('Vida Escolar', insRes.error);
                return false;
              }
              return true;
            });
          }
          return true;
        }).catch(function (e) {
          console.warn('[escolar] erro eventos:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      };
      if (rows.length === 0) {
        return sb.from('escolar_eventos').select('id', { count: 'exact', head: true }).eq('aluno', key).then(function (cntRes) {
          // Fail-closed: sem contagem confirmada (erro ou count desconhecido) NÃO se grava nada.
          if (!cntRes || cntRes.error || typeof cntRes.count !== 'number') {
            console.warn('[escolar] eventos: gravacao cancelada, nao foi possivel confirmar a contagem no servidor:', (cntRes && cntRes.error && cntRes.error.message) || 'contagem desconhecida');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de eventos cancelada: não foi possível confirmar quantos registos existem no servidor. Os dados no servidor ficaram intactos.' });
            return false;
          }
          var n = cntRes.count;
          if (n >= 2) {
            console.warn('[escolar] eventos: gravacao cancelada, ' + n + ' registos ficariam perdidos');
            window.mostrarErro('Vida Escolar', { message: 'Gravação de eventos cancelada: ' + n + ' registos seriam apagados sem substituto. Os dados no servidor ficaram intactos.' });
            return false;
          }
          return apagarEInserir();
        }).catch(function (e) {
          console.warn('[escolar] erro contagem eventos:', e);
          window.mostrarErro('Vida Escolar', e);
          return false;
        });
      }
      return apagarEInserir();
    };
    var gravarPerfil = function gravarPerfil() {
      var row = { aluno: key, klasse: data.klasse || '', cidade: data.cidade || '' };
      // Só escreve resp_* quando a leitura inicial de escolar_perfil já
      // confirmou, nesta sessão, que o estado em memória vem da base — caso
      // contrário o upsert não leva estas colunas, e o que já está gravado
      // no servidor fica intacto (upsert só toca nas colunas que lhe dão).
      if (_escolarPerfilLoadOk.ok) {
        var resp = data.responsavel || {};
        row.resp_nome = resp.nome || '';
        row.resp_sala = resp.sala || '';
        row.resp_tel = resp.tel || '';
        row.resp_email = resp.email || '';
      }
      return sb.from('escolar_perfil').upsert(row, { onConflict: 'aluno' }).then(function (res) {
        logIns('perfil')(res);
        if (res && res.error) {
          window.mostrarErro('Vida Escolar', res.error);
          return false;
        }
        return true;
      }).catch(function (e) {
        console.warn('[escolar] erro perfil:', e);
        window.mostrarErro('Vida Escolar', e);
        return false;
      });
    };
    var stage1 = inc('disciplinas') ? gravarDisciplinas() : Promise.resolve(true);
    return stage1.then(function (discOk) {
      // passo 1 falhou — já mostrou o erro; não arriscar horario/tpc/notas
      // com uma FK a apontar para uma disciplina que pode não estar gravada.
      // Rejeitar (não só "return") é essencial: saveAlunoSnapshot só chama
      // onDone(err) no .catch() — sem isto, "apagar disciplina" acharia que
      // a gravação teve sucesso e limparia os testes do calendário da
      // Família mesmo com a disciplina por apagar no servidor.
      if (discOk === false) return Promise.reject(new Error('Gravação de disciplinas falhou ou foi cancelada.'));
      var stage2 = [];
      var stage2Nomes = [];
      if (inc('horario')) { stage2.push(gravarHorario()); stage2Nomes.push('horario'); }
      if (inc('tpc')) { stage2.push(gravarTpc()); stage2Nomes.push('tpc'); }
      if (inc('notas')) { stage2.push(gravarNotas()); stage2Nomes.push('notas'); }
      return Promise.all(stage2).then(function (resultados2) {
        // Mesma razão do stage1 acima: se horario/tpc/notas falharem, tem
        // de rejeitar — senão eventos/perfil corriam à mesma e onDone(null)
        // seria chamado como se tudo tivesse corrido bem.
        var falhas2 = stage2Nomes.filter(function (_nome, i) { return resultados2[i] === false; });
        if (falhas2.length > 0) return Promise.reject(new Error('Gravação de ' + falhas2.join(', ') + ' falhou ou foi cancelada.'));
        var stage3 = [];
        var stage3Nomes = [];
        if (inc('eventos')) { stage3.push(gravarEventos()); stage3Nomes.push('eventos'); }
        if (inc('perfil')) { stage3.push(gravarPerfil()); stage3Nomes.push('perfil'); }
        return Promise.all(stage3).then(function (resultados3) {
          var falhas3 = stage3Nomes.filter(function (_nome, i) { return resultados3[i] === false; });
          if (falhas3.length > 0) return Promise.reject(new Error('Gravação de ' + falhas3.join(', ') + ' falhou ou foi cancelada.'));
        });
      });
    });
  };
  // Upsert por aluno (chave 'aluno') que grava SÓ as colunas passadas em
  // "fields" — nunca apaga a linha para a reinserir. Cada chamador passa
  // só as colunas que o seu próprio editor possui (ex: {klasse,cidade} no
  // editor da turma, {resp_nome,resp_tel,...} no editor do responsável),
  // para nunca pisar com dados velhos/em memória as colunas que não está
  // a editar. (Antes disto, apagava a linha toda e reinseria — o mesmo
  // padrão que já causou perda de dados nesta app noutras tabelas.)
  var savePerfilOnly = function savePerfilOnly(key, fields) {
    if (!window.supabaseClient) return;
    var sb = window.supabaseClient;
    var row = _objectSpread({ aluno: key }, fields);
    sb.from('escolar_perfil').upsert(row, { onConflict: 'aluno' }).then(function (res) {
      if (res && res.error) {
        console.error('[escolar] upsert perfil falhou:', res.error.message);
        addEscolarToast('Não foi possível guardar os dados da turma.');
      }
    }).catch(function (e) {
      console.error('[escolar] erro perfil:', e);
      addEscolarToast('Não foi possível guardar os dados da turma.');
    });
  };
  // Abre/fecha o editor "Ícone & cor" (✏️ sobre o avatar do cartão) — mesmo
  // isAdmin que já controla a edição de turma/responsável. Fecha os outros
  // painéis do cartão para não haver dois abertos ao mesmo tempo no mesmo k.
  var abrirIconCor = function abrirIconCor(key) {
    var al = alunosData[key] || {};
    setIconCorForm({ emoji: al.emoji || '', cor: al.cor || '' });
    setEditKlasseKey(null);
    fecharResponsavel();
    setIconEditKey(key);
  };
  var fecharIconCor = function fecharIconCor() {
    setIconEditKey(null);
  };
  // Upsert próprio, só {aluno, emoji, cor} (onConflict:'aluno') — NUNCA
  // passa por gravarPerfil/savePerfilOnly, para nunca acrescentar emoji/cor
  // às colunas que essas funções já gravam. Atualização otimista do estado
  // local só depois de a leitura inicial confirmar (_escolarPerfilLoadOk.ok),
  // como o resto do perfil; se a gravação devolver erro ou lançar, reverte
  // o estado local para o valor anterior e mostra um aviso (nunca delete+insert).
  var gravarIconCor = function gravarIconCor(key, dbVals, localVals) {
    if (!window.supabaseClient) return;
    var sb = window.supabaseClient;
    var atualAntes = alunosData[key] || {};
    var anterior = { emoji: atualAntes.emoji, cor: atualAntes.cor };
    var aplicarLocal = function aplicarLocal(vals) {
      setAlunosData(function (p) {
        var atual = p[key] || {};
        return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, key, _objectSpread(_objectSpread({}, atual), vals)));
      });
    };
    if (_escolarPerfilLoadOk.ok) aplicarLocal(localVals);
    sb.from('escolar_perfil').upsert(_objectSpread({ aluno: key }, dbVals), { onConflict: 'aluno' }).then(function (res) {
      if (res && res.error) {
        console.error('[escolar] upsert icone/cor falhou:', res.error.message);
        if (_escolarPerfilLoadOk.ok) aplicarLocal(anterior);
        addEscolarToast('Não foi possível guardar o ícone/cor.');
      }
    }).catch(function (e) {
      console.error('[escolar] erro icone/cor:', e);
      if (_escolarPerfilLoadOk.ok) aplicarLocal(anterior);
      addEscolarToast('Não foi possível guardar o ícone/cor.');
    });
  };
  // Guarda o ícone/cor escolhidos no editor — valida ambos antes de gravar
  // (emoji sem texto, cor hex de 6 dígitos; o código concatena al.cor+"20"
  // etc., por isso nunca aceitar outro formato).
  var salvarIconCor = function salvarIconCor(key) {
    var emoji = (iconCorForm.emoji || '').trim();
    var cor = (iconCorForm.cor || '').trim();
    if (!escolarEmojiValido(emoji)) {
      addEscolarToast('Escolhe um ícone (emoji) válido.');
      return;
    }
    if (!ESCOLAR_COR_RE.test(cor)) {
      addEscolarToast('A cor tem de ser um código hex de 6 dígitos (ex: #22C55E).');
      return;
    }
    gravarIconCor(key, { emoji: emoji, cor: cor }, { emoji: emoji, cor: cor });
    setIconEditKey(null);
  };
  // "Repor padrão" = apagar a personalização: grava NULL em emoji/cor e o
  // estado local volta aos valores de ALUNOS_DEF desse aluno.
  var reporIconCorPadrao = function reporIconCorPadrao(key) {
    var def = ALUNOS_DEF[key] || {};
    gravarIconCor(key, { emoji: null, cor: null }, { emoji: def.emoji, cor: def.cor });
    setIconEditKey(null);
  };
  // Campo controlado (value/onChange) do painel "Responsável de turma" —
  // nunca defaultValue+getElementById, para nunca ler o DOM a destempo.
  var respCampo = function respCampo(label, value, onChange, placeholder, type) {
    return /*#__PURE__*/React.createElement("div", {
      style: { marginBottom: 6 }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 8,
        fontWeight: 700,
        marginBottom: 3,
        textTransform: 'uppercase'
      }
    }, label), /*#__PURE__*/React.createElement("input", {
      value: value,
      onChange: function onChange_(e) {
        return onChange(e.target.value);
      },
      autoComplete: "off",
      placeholder: placeholder || '',
      type: type || 'text',
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.purple),
        borderRadius: 8,
        padding: '7px 9px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        boxSizing: 'border-box'
      }
    }));
  };
  // Botões Apagar/Cancelar/Guardar do painel "Responsável de turma" —
  // partilhados pelos dois pontos de entrada (chip e grelha do horário).
  var respBotoes = function respBotoes() {
    return /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', gap: 6, marginTop: 8 }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: apagarResponsavel,
      style: {
        flex: 1,
        background: 'rgba(220,38,38,0.1)',
        border: '1px solid rgba(220,38,38,0.3)',
        borderRadius: 8,
        padding: '8px',
        color: E.red,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, "🗑 Apagar"), /*#__PURE__*/React.createElement("button", {
      onClick: fecharResponsavel,
      style: {
        flex: 1,
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 8,
        padding: '8px',
        color: E.muted,
        fontSize: 12,
        cursor: 'pointer'
      }
    }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
      onClick: salvarResponsavel,
      style: {
        flex: 2,
        background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
        border: 'none',
        borderRadius: 8,
        padding: '8px',
        color: '#fff',
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, "✓ Guardar"));
  };
  // Abre o painel "Responsável de turma" para "key", vindo de um dos dois
  // pontos de entrada ("chip" = ✏️ do cartão do aluno, "grid" = botão na
  // grelha do horário) — carrega o formulário controlado a partir do que
  // já está em alunosData (nunca de defaultValue/DOM).
  var abrirResponsavel = function abrirResponsavel(key, origem) {
    var al = alunosData[key] || {};
    var resp = al.responsavel || {};
    setRespForm({
      klasse: al.klasse || '',
      nome: resp.nome || '',
      tel: resp.tel || '',
      email: resp.email || '',
      obs: resp.obs || ''
    });
    setTurmaForm({ klasse: al.klasse || '', cidade: al.cidade || '' });
    setRespEditor({ key: key, origem: origem });
  };
  var fecharResponsavel = function fecharResponsavel() {
    setRespEditor(null);
  };
  // Grava o responsável de turma — upsert próprio (savePerfilOnly), nunca
  // passa pelo saveAlunoSnapshot. Só o ponto de entrada "grid" edita
  // Klasse aqui (no "chip" a Klasse já se edita ao lado, no editor
  // existente, para não haver dois campos de Klasse a dar informação
  // diferente no mesmo cartão). resp_sala NÃO faz parte deste painel (a sala
  // já existe por aula) — nunca é gravada aqui, nem alterada no estado local,
  // para não apagar a que já está na base (ex.: a sala do Lucas). Só o
  // apagarResponsavel a limpa, de propósito, ao apagar o responsável todo.
  var salvarResponsavel = function salvarResponsavel() {
    if (!respEditor) return;
    var key = respEditor.key;
    var origem = respEditor.origem;
    var klasse = respForm.klasse.trim();
    var nome = respForm.nome.trim();
    var tel = respForm.tel.trim();
    var email = respForm.email.trim();
    var obs = respForm.obs.trim();
    setAlunosData(function (p) {
      var atual = p[key] || {};
      var respAtual = atual.responsavel || {};
      return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, key, _objectSpread(_objectSpread({}, atual), {}, {
        klasse: origem === 'grid' ? klasse : atual.klasse,
        responsavel: _objectSpread(_objectSpread({}, respAtual), {}, {
          nome: nome,
          tel: tel,
          email: email,
          obs: obs
        })
      })));
    });
    var fields = { resp_nome: nome, resp_tel: tel, resp_email: email, resp_obs: obs };
    if (origem === 'grid') fields.klasse = klasse;
    savePerfilOnly(key, fields);
    addEscolarToast('Responsável de turma guardado.');
    setRespEditor(null);
  };
  // Apaga só o responsável (nome/sala/telefone/email/observação) — nunca
  // toca em aluno/klasse/cidade, nunca apaga a linha da escolar_perfil.
  var apagarResponsavel = function apagarResponsavel() {
    if (!respEditor) return;
    var key = respEditor.key;
    setAlunosData(function (p) {
      var atual = p[key] || {};
      var respAtual = atual.responsavel || {};
      return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, key, _objectSpread(_objectSpread({}, atual), {}, {
        responsavel: _objectSpread(_objectSpread({}, respAtual), {}, {
          nome: '',
          sala: '',
          tel: '',
          email: '',
          obs: ''
        })
      })));
    });
    savePerfilOnly(key, { resp_nome: '', resp_sala: '', resp_tel: '', resp_email: '', resp_obs: '' });
    addEscolarToast('Responsável de turma apagado.');
    setRespEditor(null);
  };
  // Painel único do aluno (✏️ do cartão): um só Guardar para Turma/Cidade +
  // Responsável + Ícone/cor — upsert em escolar_perfil (onConflict 'aluno'), nunca
  // apaga a linha para a reinserir e nunca passa por saveAlunoSnapshot.
  // Grava SÓ as colunas que o utilizador ALTEROU, comparando cada campo com o valor
  // GUARDADO em alunosData (nunca com o que o ecrã mostra por omissão). NULL e ''
  // contam ambos como "vazio": trocar um pelo outro não é alteração. Apagar o texto
  // de propósito (valor guardado -> vazio) É uma alteração e grava ''. resp_sala
  // NUNCA é gravada aqui (o painel não a edita). Nunca grava se a leitura do perfil
  // ainda não confirmou (_escolarPerfilLoadOk.ok). Nada mudou -> nenhum pedido, só
  // fecha. O estado local só muda DEPOIS do sucesso; em erro o painel fica aberto
  // com o que o utilizador escreveu.
  var guardarPainelAluno = function guardarPainelAluno() {
    var key = editKlasseKey;
    if (!key) return;
    if (guardandoPainelRef.current) return;
    if (!window.supabaseClient) {
      addEscolarToast('Sem ligação ao servidor — não foi guardado.');
      return;
    }
    if (!_escolarPerfilLoadOk.ok) {
      addEscolarToast('Dados do aluno ainda não carregaram, tenta de novo.');
      return;
    }
    var sb = window.supabaseClient;
    var al = alunosData[key] || {};
    var resp = al.responsavel || {};
    var row = { aluno: key };
    var localPatch = {};
    var respPatch = {};
    // [coluna na base, valor novo (trim), valor guardado, onde aplicar no estado local]
    var campos = [
      ['klasse', (turmaForm.klasse || '').trim(), al.klasse || '', function (v) { localPatch.klasse = v; }],
      ['cidade', (turmaForm.cidade || '').trim(), al.cidade || '', function (v) { localPatch.cidade = v; }],
      ['resp_nome', (respForm.nome || '').trim(), resp.nome || '', function (v) { respPatch.nome = v; }],
      ['resp_tel', (respForm.tel || '').trim(), resp.tel || '', function (v) { respPatch.tel = v; }],
      ['resp_email', (respForm.email || '').trim(), resp.email || '', function (v) { respPatch.email = v; }],
      ['resp_obs', (respForm.obs || '').trim(), resp.obs || '', function (v) { respPatch.obs = v; }],
      ['emoji', (iconCorForm.emoji || '').trim(), al.emoji || '', function (v) { localPatch.emoji = v; }],
      ['cor', (iconCorForm.cor || '').trim(), al.cor || '', function (v) { localPatch.cor = v; }]
    ];
    var mudadas = campos.filter(function (c) { return c[1] !== c[2]; });
    // Validar só o que mudou (ícone/cor ficam como estão se ninguém lhes mexeu).
    for (var i = 0; i < mudadas.length; i++) {
      if (mudadas[i][0] === 'emoji' && !escolarEmojiValido(mudadas[i][1])) {
        addEscolarToast('Escolhe um ícone (emoji) válido.');
        return;
      }
      if (mudadas[i][0] === 'cor' && !ESCOLAR_COR_RE.test(mudadas[i][1])) {
        addEscolarToast('A cor tem de ser um código hex de 6 dígitos (ex: #22C55E).');
        return;
      }
    }
    if (mudadas.length === 0) {
      // Nada mudou: nenhum pedido ao servidor, só fecha o painel.
      cancelarPainelAluno();
      return;
    }
    mudadas.forEach(function (c) {
      row[c[0]] = c[1];
      c[3](c[1]);
    });
    if (Object.keys(respPatch).length > 0) {
      localPatch.responsavel = _objectSpread(_objectSpread({}, resp), respPatch);
    }
    guardandoPainelRef.current = true;
    setGuardandoPainel(true);
    sb.from('escolar_perfil').upsert(row, { onConflict: 'aluno' }).then(function (res) {
      guardandoPainelRef.current = false;
      setGuardandoPainel(false);
      if (res && res.error) {
        console.error('[escolar] upsert painel do aluno falhou:', res.error.message);
        window.mostrarErro('Vida Escolar', res.error);
        addEscolarToast('Não foi possível guardar. Tenta outra vez.');
        return;
      }
      setAlunosData(function (p) {
        var atual = p[key] || {};
        return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, key, _objectSpread(_objectSpread({}, atual), localPatch)));
      });
      addEscolarToast('Dados do aluno guardados.');
      setEditKlasseKey(null);
      fecharResponsavel();
      setIconEditKey(null);
    }).catch(function (e) {
      guardandoPainelRef.current = false;
      setGuardandoPainel(false);
      console.error('[escolar] erro a guardar painel do aluno:', e);
      window.mostrarErro('Vida Escolar', e);
      addEscolarToast('Não foi possível guardar. Tenta outra vez.');
    });
  };
  var cancelarPainelAluno = function cancelarPainelAluno() {
    setEditKlasseKey(null);
    fecharResponsavel();
    setIconEditKey(null);
  };
  // Guardar do editor "Nome da turma" (selo do cabeçalho). Mesma regra do painel único:
  // compara com o valor GUARDADO em alunosData (NULL e '' são ambos "vazio"); se nada
  // mudou não faz pedido; só grava a coluna klasse; nunca grava um valor por omissão;
  // não grava se o perfil ainda não carregou; apagar o texto de propósito É uma
  // alteração. O estado local só muda depois do sucesso; em erro o editor fica aberto.
  var guardarKlasseCabecalho = function guardarKlasseCabecalho() {
    var key = alunoKey;
    if (!key) return;
    if (guardandoKlasseRef.current) return;
    if (!window.supabaseClient) {
      addEscolarToast('Sem ligação ao servidor — não foi guardado.');
      return;
    }
    if (!_escolarPerfilLoadOk.ok) {
      addEscolarToast('Dados do aluno ainda não carregaram, tenta de novo.');
      return;
    }
    var val = (klasseHdr || '').trim();
    if (val === ((alunosData[key] || {}).klasse || '')) {
      // Nada mudou: nenhum pedido ao servidor, só fecha o editor.
      setEditKlasse(false);
      return;
    }
    guardandoKlasseRef.current = true;
    setGuardandoKlasse(true);
    window.supabaseClient.from('escolar_perfil').upsert({ aluno: key, klasse: val }, { onConflict: 'aluno' }).then(function (res) {
      guardandoKlasseRef.current = false;
      setGuardandoKlasse(false);
      if (res && res.error) {
        console.error('[escolar] upsert turma (cabeçalho) falhou:', res.error.message);
        window.mostrarErro('Vida Escolar', res.error);
        addEscolarToast('Não foi possível guardar a turma. Tenta outra vez.');
        return;
      }
      setAlunosData(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, key, _objectSpread(_objectSpread({}, p[key] || {}), {}, { klasse: val })));
      });
      setEditKlasse(false);
    }).catch(function (e) {
      guardandoKlasseRef.current = false;
      setGuardandoKlasse(false);
      console.error('[escolar] erro a guardar turma (cabeçalho):', e);
      window.mostrarErro('Vida Escolar', e);
      addEscolarToast('Não foi possível guardar a turma. Tenta outra vez.');
    });
  };
  // onDone(err) opcional: chamado quando ESTA gravação específica ficou
  // persistida (err=null) ou falhou (err definido) — mesmo que, entretanto,
  // tenha sido absorvida por uma gravação seguinte por já haver uma em
  // curso para a mesma chave (ver _escolarSavePending acima). Usado pelo
  // apagar disciplina para só limpar os testes em family_events depois de
  // o snapshot (disciplinas/horario/tpc/notas) ter sido gravado com sucesso.
  var _escolarSaveCallbacks = window._escolarSaveCallbacks || (window._escolarSaveCallbacks = {});
  var saveAlunoSnapshot = function saveAlunoSnapshot(key, data, domains, onDone) {
    if (!window.supabaseClient) {
      if (onDone) onDone(new Error('Sem ligação à base de dados.'));
      return;
    }
    if (_escolarSaveInFlight[key]) {
      _escolarSavePending[key] = data;
      // null/undefined em domains (ou já em fila) significa "gravar tudo";
      // uma vez que a fila passe a "tudo" tem de ficar assim até ser
      // gravada — nunca voltar a ser uma lista parcial por causa de uma
      // chamada seguinte com domínios específicos.
      if (!domains || _escolarSavePendingDomains[key] === null) {
        _escolarSavePendingDomains[key] = null;
      } else {
        var pendDoms = _escolarSavePendingDomains[key] || [];
        domains.forEach(function (d) {
          if (pendDoms.indexOf(d) === -1) pendDoms.push(d);
        });
        _escolarSavePendingDomains[key] = pendDoms;
      }
      if (onDone) {
        var pendCbs = _escolarSaveCallbacks[key] || [];
        pendCbs.push(onDone);
        _escolarSaveCallbacks[key] = pendCbs;
      }
      return;
    }
    _escolarSaveInFlight[key] = true;
    var callbacksDesteEnvio = (_escolarSaveCallbacks[key] || []).concat(onDone ? [onDone] : []);
    _escolarSaveCallbacks[key] = [];
    doSaveAlunoSnapshot(key, data, domains).then(function () {
      _escolarSaveInFlight[key] = false;
      callbacksDesteEnvio.forEach(function (cb) { cb(null); });
      var next = _escolarSavePending[key];
      var nextDoms = _escolarSavePendingDomains[key];
      if (next) {
        _escolarSavePending[key] = null;
        // undefined, não null: null fica reservado só para "a fila pediu
        // gravar tudo" (ramo !domains acima) — limpar com null faria a
        // próxima chamada em fila, ao ver _escolarSavePendingDomains[key]
        // === null, achar erradamente que já era "tudo" e ficar assim
        // para sempre, mesmo pedindo só um domínio específico.
        _escolarSavePendingDomains[key] = undefined;
        saveAlunoSnapshot(key, next, nextDoms);
      }
    }).catch(function (e) {
      _escolarSaveInFlight[key] = false;
      callbacksDesteEnvio.forEach(function (cb) { cb(e || new Error('Falha ao gravar.')); });
      // Se entretanto ficaram dados em fila (editados enquanto esta gravação
      // decorria), não podem ficar presos — são os mais recentes, por isso
      // grava-los agora repõe tudo, incluindo os domínios que acabaram de
      // falhar (ainda não persistidos). Sem fila, não repete sozinho: evitar
      // um ciclo de tentativas quando a rede está em baixo. Se a gravação
      // que falhou ou a fila pediam null (gravar tudo), a nova tentativa
      // também tem de ser null — nunca perder esse "tudo" ao unir com [].
      var next = _escolarSavePending[key];
      var nextDoms = _escolarSavePendingDomains[key];
      if (next) {
        _escolarSavePending[key] = null;
        // undefined, não null — mesma razão do .then() acima.
        _escolarSavePendingDomains[key] = undefined;
        var domsUniao;
        if (!domains || !nextDoms) {
          domsUniao = null;
        } else {
          domsUniao = domains.slice();
          nextDoms.forEach(function (d) {
            if (domsUniao.indexOf(d) === -1) domsUniao.push(d);
          });
        }
        saveAlunoSnapshot(key, next, domsUniao);
      }
    });
  };
  // Debounce do save ao Supabase: cada keystroke num input (sala, professor, etc.)
  // chamava saveAlunoSnapshot imediatamente, que faz DELETE + 30 INSERTs.
  // Em mobile com rede lenta isto travava o teclado "letra a letra".
  // Agora atualizamos o state local na hora, mas só sincronizamos com o
  // Supabase 800 ms após a última edição. O save final no unmount é tratado
  // pelo flush abaixo.
  var _saveTimers = window._escolarSaveTimers || (window._escolarSaveTimers = {});
  var _saveLatest  = window._escolarSaveLatest || (window._escolarSaveLatest = {});
  var _saveDomains = window._escolarSaveDomains || (window._escolarSaveDomains = {});
  var flushSaveAluno = function flushSaveAluno(key) {
    if (_saveTimers[key]) {
      clearTimeout(_saveTimers[key]);
      _saveTimers[key] = null;
    }
    if (_saveLatest[key]) {
      var data = _saveLatest[key];
      var doms = _saveDomains[key];
      _saveLatest[key] = null;
      _saveDomains[key] = null;
      saveAlunoSnapshot(key, data, doms);
    }
  };
  // domain identifica qual tabela esta edicao realmente afeta ('horario',
  // 'disciplinas', 'notas' ou 'tpc'), ou uma lista dessas quando uma única
  // ação tem de gravar mais que uma tabela na mesma operação (ex: apagar
  // uma disciplina ainda em uso, que também limpa horário/tpc/notas). So
  // essas tabelas sao regravadas — assim uma edicao num TPC, por exemplo,
  // nunca pode reescrever o horario com uma copia local desatualizada.
  var setAluno = function setAluno(fn, domain) {
    return setAlunosData(function (p) {
      var newData = fn(p[alunoKey]);
      _saveLatest[alunoKey] = newData;
      var doms = _saveDomains[alunoKey] || [];
      var domainList = Array.isArray(domain) ? domain : (domain ? [domain] : []);
      domainList.forEach(function (dm) {
        if (doms.indexOf(dm) === -1) doms = doms.concat([dm]);
      });
      _saveDomains[alunoKey] = doms;
      if (_saveTimers[alunoKey]) clearTimeout(_saveTimers[alunoKey]);
      _saveTimers[alunoKey] = setTimeout(function () {
        _saveTimers[alunoKey] = null;
        var d = _saveLatest[alunoKey];
        var domsToSave = _saveDomains[alunoKey];
        _saveLatest[alunoKey] = null;
        _saveDomains[alunoKey] = null;
        if (d) saveAlunoSnapshot(alunoKey, d, domsToSave);
      }, 800);
      return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, alunoKey, newData));
    });
  };
  // Igual a setAluno, mas para uma chave explícita — necessário para os
  // Eventos escolares, que podem ter de gravar no snapshot de um aluno
  // que não é o que está a ser visto no ecrã (ex: evento para Lucas & Liam).
  var setAlunoPorChave = function setAlunoPorChave(targetKey, fn, domain) {
    return setAlunosData(function (p) {
      var newData = fn(p[targetKey]);
      _saveLatest[targetKey] = newData;
      var doms = _saveDomains[targetKey] || [];
      if (domain && doms.indexOf(domain) === -1) doms = doms.concat([domain]);
      _saveDomains[targetKey] = doms;
      if (_saveTimers[targetKey]) clearTimeout(_saveTimers[targetKey]);
      _saveTimers[targetKey] = setTimeout(function () {
        _saveTimers[targetKey] = null;
        var d = _saveLatest[targetKey];
        var domsToSave = _saveDomains[targetKey];
        _saveLatest[targetKey] = null;
        _saveDomains[targetKey] = null;
        if (d) saveAlunoSnapshot(targetKey, d, domsToSave);
      }, 800);
      return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, targetKey, newData));
    });
  };
  // ── Sincronização Vida Escolar → Família (family_events) para EVENTOS
  // ESCOLARES (aba 📢). Sentido único, igual aos testes: esta app escreve
  // em family_events, a Família nunca escreve de volta aqui.
  // source='escolar_evento', source_id = id do evento (o mesmo Date.now()
  // usado nos dois alunos quando o evento é para os dois).
  // Apaga sempre as linhas antigas deste source_id primeiro — cobre tanto
  // criar (nada a apagar) como editar (datas/alunos podem ter mudado) sem
  // nunca duplicar — e só volta a inserir se sobrar pelo menos um aluno
  // marcado. Um dia por linha, no mesmo formato do addEvent multi-dia do
  // 07-app-familia.js (data_inicio..data_fim vira uma linha por dia, todas
  // com o mesmo conteúdo). Nunca grava photo_url.
  var sincronizarEventoFamilia = function sincronizarEventoFamilia(eventoId, form, targetKeys) {
    if (!window.supabaseClient) return;
    window.supabaseClient.from('family_events').delete().eq('source', 'escolar_evento').eq('source_id', eventoId).then(function (delRes) {
      if (delRes && delRes.error) {
        console.error('[escolar→familia] falha ao limpar evento antigo:', delRes.error);
        window.mostrarErro('Vida Escolar', delRes.error);
        return;
      }
      if (!targetKeys.length) return; // nenhum aluno marcado: só apagar mesmo
      var nome = (form.nome || '').trim();
      var dataInicio = form.dataInicio;
      var dataFim = form.dataFim && form.dataFim >= dataInicio ? form.dataFim : dataInicio;
      var cur = new Date(dataInicio + 'T12:00:00');
      var fim = new Date(dataFim + 'T12:00:00');
      var datas = [];
      while (cur <= fim) {
        datas.push(cur.toISOString().slice(0, 10));
        cur.setDate(cur.getDate() + 1);
      }
      var rows = datas.map(function (d) {
        return {
          title: nome,
          emoji: '📢',
          event_date: d,
          event_time: null,
          description: (form.nota || '').trim() || null,
          color: '#A855F7',
          categoria: 'escola',
          participant_ids: targetKeys,
          member_id: null,
          source: 'escolar_evento',
          source_id: eventoId,
          created_by: 'Vida Escolar'
        };
      });
      window.supabaseClient.from('family_events').insert(rows).then(function (insRes) {
        if (insRes && insRes.error) {
          console.error('[escolar→familia] falha ao criar evento em family_events:', insRes.error);
          window.mostrarErro('Vida Escolar', insRes.error);
        }
      }).catch(function (err) {
        console.error('[escolar→familia] falha ao criar evento em family_events:', err);
        window.mostrarErro('Vida Escolar', err);
      });
    }).catch(function (err) {
      console.error('[escolar→familia] falha ao limpar evento antigo:', err);
      window.mostrarErro('Vida Escolar', err);
    });
  };
  var apagarEventoFamilia = function apagarEventoFamilia(eventoId) {
    if (!window.supabaseClient) return;
    window.supabaseClient.from('family_events').delete().eq('source', 'escolar_evento').eq('source_id', eventoId).then(function (res) {
      if (res && res.error) {
        console.error('[escolar→familia] falha ao apagar evento em family_events:', res.error);
        window.mostrarErro('Vida Escolar', res.error);
      }
    }).catch(function (err) {
      console.error('[escolar→familia] falha ao apagar evento em family_events:', err);
      window.mostrarErro('Vida Escolar', err);
    });
  };
  var saveEvento = function saveEvento(eventoId, form) {
    var payload = {
      id: eventoId,
      nome: (form.nome || '').trim(),
      dataInicio: form.dataInicio,
      dataFim: form.dataFim || '',
      nota: (form.nota || '').trim()
    };
    var targetKeys = [];
    if (form.lucas) targetKeys.push('lucas');
    if (form.liam) targetKeys.push('liam');
    ['lucas', 'liam'].forEach(function (k) {
      var shouldHave = targetKeys.indexOf(k) !== -1;
      setAlunoPorChave(k, function (al) {
        var semEste = (al.eventos || []).filter(function (ev) { return ev.id !== eventoId; });
        return _objectSpread(_objectSpread({}, al), {}, {
          eventos: shouldHave ? [].concat(_toConsumableArray(semEste), [payload]) : semEste
        });
      }, 'eventos');
    });
    sincronizarEventoFamilia(eventoId, form, targetKeys);
  };
  var deleteEvento = function deleteEvento(eventoId) {
    ['lucas', 'liam'].forEach(function (k) {
      setAlunoPorChave(k, function (al) {
        return _objectSpread(_objectSpread({}, al), {}, {
          eventos: (al.eventos || []).filter(function (ev) { return ev.id !== eventoId; })
        });
      }, 'eventos');
    });
    apagarEventoFamilia(eventoId);
  };
  var openEditEvento = function openEditEvento(ev) {
    setNovoEvento({
      nome: ev.nome,
      dataInicio: ev.dataInicio,
      dataFim: ev.dataFim || '',
      lucas: ev.alunos.indexOf('lucas') !== -1,
      liam: ev.alunos.indexOf('liam') !== -1,
      nota: ev.nota || ''
    });
    setEditEventoId(ev.id);
    setEventoErr('');
    setShowAddEvento(true);
    setTab('eventos');
  };
  var confirmDeleteEvento = function confirmDeleteEvento(ev) {
    if (!window.confirm("Apagar o evento \"".concat(ev.nome, "\"?"))) return;
    deleteEvento(ev.id);
  };
  // Esconder/mostrar uma disciplina na aba Notas (permanente). Update direto
  // e específico a UMA coluna de UMA linha — NUNCA passa por setAluno,
  // saveAlunoSnapshot nem gravarDisciplinas (o gravarDisciplinas não inclui
  // oculta_notas nas linhas do upsert, por isso não a toca). Estado local
  // atualizado já; se a gravação falhar, avisa e reverte.
  var definirOcultaNotas = function definirOcultaNotas(discId, valor) {
    var key = alunoKey;
    if (ocultaNotasPendRef.current[discId]) return;
    var aplicar = function aplicar(v) {
      setAlunosData(function (p) {
        var al = p[key];
        if (!al) return p;
        var novo = _objectSpread({}, p);
        novo[key] = _objectSpread(_objectSpread({}, al), {}, {
          disciplinas: (al.disciplinas || []).map(function (d) {
            return d.id === discId ? _objectSpread(_objectSpread({}, d), {}, { ocultaNotas: v }) : d;
          })
        });
        return novo;
      });
    };
    var falhou = function falhou(err) {
      delete ocultaNotasPendRef.current[discId];
      console.error('[escolar] oculta_notas: gravação falhou, estado revertido:', err && err.message || err);
      aplicar(!valor);
      addEscolarToast('Não foi possível ' + (valor ? 'esconder' : 'mostrar') + ' a disciplina. Tenta outra vez.');
    };
    if (!window.supabaseClient) {
      console.error('[escolar] oculta_notas: sem ligação à base de dados');
      addEscolarToast('Sem ligação à base de dados. Tenta outra vez.');
      return;
    }
    ocultaNotasPendRef.current[discId] = true;
    aplicar(valor);
    window.supabaseClient.from('escolar_disciplinas').update({ oculta_notas: valor }).eq('id', discId).eq('aluno', key).select('id').then(function (res) {
      if (res && res.error) return falhou(res.error);
      // 0 linhas alteradas (ex.: bloqueado por RLS) não dá erro — tratar como falha.
      if (!res || !res.data || res.data.length === 0) return falhou(new Error('nenhuma linha alterada'));
      delete ocultaNotasPendRef.current[discId];
    }, function (e) {
      falhou(e);
    });
  };
  var loadEscolarData = function loadEscolarData() {
    if (!window.supabaseClient) {
      // Pode acontecer se o CDN do supabase-js ainda nao carregou
      // quando a app monta. Tenta de novo em 500 ms (max 6 tentativas).
      var tries = (window._escolarLoadTries = (window._escolarLoadTries || 0) + 1);
      if (tries <= 6) setTimeout(loadEscolarData, 500);
      else console.warn('[escolar] supabaseClient indisponivel apos 6 retries; a usar fallback ALUNOS_DEF');
      return;
    }
    window._escolarLoadTries = 0;
    var sb = window.supabaseClient;
    // O flag só vale para ESTE carregamento: começa a false e só passa a true
    // quando o perfil foi aplicado ao estado, ou quando a consulta ao perfil
    // correu sem erro e não há nenhuma linha (nada por aplicar).
    _escolarPerfilLoadOk.ok = false;
    Promise.all([sb.from('escolar_disciplinas').select('*'), sb.from('escolar_horario').select('*'), sb.from('escolar_notas').select('*'), sb.from('escolar_tpc').select('*'), sb.from('escolar_perfil').select('*'), sb.from('escolar_eventos').select('*')]).then(function (resArr) {
      var discRes = resArr[0],
        horRes = resArr[1],
        notasRes = resArr[2],
        tpcRes = resArr[3],
        perfilRes = resArr[4],
        eventosRes = resArr[5];
      // Diagnostico: se alguma query devolveu erro, regista no console
      // para podermos perceber porque alguns dispositivos caem no fallback.
      [['disciplinas', discRes], ['horario', horRes], ['notas', notasRes], ['tpc', tpcRes], ['perfil', perfilRes], ['eventos', eventosRes]].forEach(function (p) {
        if (p[1] && p[1].error) console.warn('[escolar] erro a ler ' + p[0] + ':', p[1].error.message || p[1].error);
      });
      var perfilConsultaOk = !!(perfilRes && !perfilRes.error);
      var anyData = discRes.data && discRes.data.length > 0 || horRes.data && horRes.data.length > 0 || tpcRes.data && tpcRes.data.length > 0;
      if (!anyData) {
        // Já não repomos os dados de exemplo (ALUNOS_DEF) automaticamente.
        // Isto causou perda de dados reais quando uma tabela ficava vazia
        // por engano (ex: um DELETE a mais) — a app reescrevia por cima
        // com os dados de exemplo antigos, sem avisar ninguém.
        // Agora, se as tabelas estiverem mesmo vazias, ficamos com o que
        // já está em memória e avisamos na consola, sem inserir nada.
        console.warn('[escolar] escolar_disciplinas/escolar_horario/escolar_tpc vieram vazios — NAO reponho dados de exemplo automaticamente.');
        // O perfil NÃO é aplicado neste ramo: só se confirma o flag se a consulta
        // correu bem e não existe nenhuma linha de perfil (nada ficou por aplicar).
        if (perfilConsultaOk && (perfilRes.data || []).length === 0) _escolarPerfilLoadOk.ok = true;
        return;
      }
      // Uma vez por sessão: garante que TPC/testes com dia exato já existentes
      // têm o seu evento (com a cor certa) na Família. Idempotente.
      if (!window._escolarReconciliou && window.supabaseClient && tpcRes && !tpcRes.error) {
        window._escolarReconciliou = true;
        try {
          var hojeRec = escolarISO(new Date());
          var elegiveis = (tpcRes.data || []).filter(function (r) {
            var t = { tipo: r.tipo === 'teste' ? 'teste' : 'tpc', data: r.data || '', feito: !!r.feito };
            if (!eventoEscolarDeveExistir(t)) return false;
            return t.tipo === 'teste' || t.data >= hojeRec;
          });
          if (elegiveis.length > 0) {
            window.supabaseClient.from('family_events').select('id, source_id, color, arquivado').eq('source', 'escolar').in('source_id', elegiveis.map(function (r) { return r.id; })).then(function (evRes) {
              if (evRes && evRes.error) {
                console.error('[escolar→familia] reconciliação: falha ao ler eventos:', evRes.error);
                return;
              }
              var porId = {};
              ((evRes && evRes.data) || []).forEach(function (e) { porId[e.source_id] = e; });
              elegiveis.forEach(function (r) {
                var disc = (discRes.data || []).find(function (d) { return d.id === r.disc_id && d.aluno === r.aluno; });
                var nomeAluno = (alunosData[r.aluno] && alunosData[r.aluno].nome) || r.aluno;
                var t = { id: r.id, tipo: r.tipo === 'teste' ? 'teste' : 'tpc', data: r.data, titulo: r.titulo || '', feito: !!r.feito };
                var linha = montarLinhaEventoEscolar(t, (disc && disc.nome) || 'Escola', nomeAluno, r.aluno);
                var ex = porId[r.id];
                if (!ex) {
                  window.supabaseClient.from('family_events').insert(linha).then(function (insRes) {
                    if (insRes && insRes.error) console.error('[escolar→familia] reconciliação: falha ao criar evento:', insRes.error);
                  }).catch(function (err) { console.error('[escolar→familia] reconciliação: falha ao criar evento:', err); });
                } else if (ex.color !== linha.color || !!ex.arquivado !== linha.arquivado) {
                  window.supabaseClient.from('family_events').update({ title: linha.title, emoji: linha.emoji, color: linha.color, description: linha.description, arquivado: linha.arquivado }).eq('id', ex.id).then(function (updRes) {
                    if (updRes && updRes.error) console.error('[escolar→familia] reconciliação: falha ao atualizar cor:', updRes.error);
                  }).catch(function (err) { console.error('[escolar→familia] reconciliação: falha ao atualizar cor:', err); });
                }
              });
            }).catch(function (err) { console.error('[escolar→familia] reconciliação falhou:', err); });
          }
        } catch (errRec) {
          console.error('[escolar→familia] reconciliação falhou:', errRec);
        }
      }
      setAlunosData(function (prev) {
        var next = _objectSpread({}, prev);
        Object.keys(next).forEach(function (key) {
          var discRows = (discRes.data || []).filter(function (r) {
            return r.aluno === key;
          });
          var horRows = (horRes.data || []).filter(function (r) {
            return r.aluno === key;
          });
          var notasRows = (notasRes.data || []).filter(function (r) {
            return r.aluno === key;
          });
          var tpcRows = (tpcRes.data || []).filter(function (r) {
            return r.aluno === key;
          });
          var eventosRows = (eventosRes.data || []).filter(function (r) {
            return r.aluno === key;
          });
          var updated = _objectSpread({}, next[key]);
          if (discRows.length > 0) {
            updated.disciplinas = discRows.map(function (r) {
              return {
                id: r.id,
                abr: r.abr || '',
                nome: r.nome || '',
                prof: r.prof || '',
                tel: r.tel || '',
                emoji: r.emoji || '',
                cor: r.cor || '',
                // Só visual (aba Notas). Coluna ausente ou null = false.
                // NÃO é gravada pelo gravarDisciplinas (ver definirOcultaNotas).
                ocultaNotas: r.oculta_notas === true
              };
            });
          }
          if (horRows.length > 0) {
            var horario = {};
            horRows.forEach(function (r) {
              if (!horario[r.dia]) horario[r.dia] = [];
              horario[r.dia].push({
                discId: r.disc_id,
                hi: r.hi || '',
                hf: r.hf || '',
                sala: r.sala || '',
                livre: !!r.livre
              });
            });
            updated.horario = horario;
          }
          if (notasRows.length > 0) {
            var notas = {};
            notasRows.forEach(function (r) {
              if (!notas[r.disc_id]) notas[r.disc_id] = {};
              if (!notas[r.disc_id][r.semestre]) notas[r.disc_id][r.semestre] = [];
              notas[r.disc_id][r.semestre].push(Number(r.valor));
            });
            updated.notas = notas;
          }
          if (tpcRows.length > 0) {
            updated.tpc = tpcRows.map(function (r) {
              return {
                id: r.id,
                discId: r.disc_id,
                titulo: r.titulo || '',
                data: r.data || '',
                feito: !!r.feito,
                tipo: r.tipo || 'tpc'
              };
            });
          }
          if (eventosRows.length > 0) {
            updated.eventos = eventosRows.map(function (r) {
              return {
                id: r.id,
                nome: r.nome || '',
                dataInicio: r.data_inicio || '',
                dataFim: r.data_fim || '',
                nota: r.nota || ''
              };
            });
          }
          var perfilRow = (perfilRes.data || []).find(function (r) {
            return r.aluno === key;
          });
          if (perfilRow) {
            if (perfilRow.klasse) updated.klasse = perfilRow.klasse;
            if (perfilRow.cidade) updated.cidade = perfilRow.cidade;
            // Ícone/cor personalizados: colunas podem não existir ainda
            // (perfilRow.emoji/cor undefined) — nesse caso mantém o padrão
            // de ALUNOS_DEF já presente em updated. Só sobrepõe quando AMBOS
            // são válidos (sempre gravados em par por gravarIconCor) — nunca
            // um emoji válido com uma cor corrompida, ou vice-versa.
            if (typeof perfilRow.emoji === 'string' && escolarEmojiValido(perfilRow.emoji) &&
              typeof perfilRow.cor === 'string' && ESCOLAR_COR_RE.test(perfilRow.cor)) {
              updated.emoji = perfilRow.emoji.trim();
              updated.cor = perfilRow.cor;
            }
            // "Tocado" = pelo menos uma coluna resp_* não é NULL na base —
            // inclui um '' explícito (apagar legítimo). Só quando as 5
            // colunas estão a NULL (nunca ninguém gravou o responsável
            // deste aluno, ex: só a Klasse foi editada) é que se mantém o
            // responsavel do seed (ALUNOS_DEF) em vez de o apagar sem
            // querer — era isto que fazia o Liam não mostrar nada.
            var respTocado = perfilRow.resp_nome != null || perfilRow.resp_sala != null ||
              perfilRow.resp_tel != null || perfilRow.resp_email != null || perfilRow.resp_obs != null;
            if (respTocado) updated.responsavel = {
              nome: perfilRow.resp_nome || '',
              sala: perfilRow.resp_sala || '',
              tel: perfilRow.resp_tel || '',
              email: perfilRow.resp_email || '',
              obs: perfilRow.resp_obs || ''
            };
          }
          next[key] = updated;
          // (Removida a auto-reposição de ALUNOS_DEF para o Lucas: uma leitura falhada ou parcial contava como "vazio" e a app
          // gravava os dados de exemplo por cima dos dados reais. Nunca se escreve na base a partir de uma leitura.)
        });
        return next;
      });
      // Perfil aplicado ao estado (setAlunosData acima) — só agora o flag fica true.
      if (perfilConsultaOk) _escolarPerfilLoadOk.ok = true;
    }).catch(function (err) {
      console.warn('[escolar] loadEscolarData falhou:', err && err.message || err);
    });
  };
  // Recarrega em segundo plano só quando não há nada a gravar em curso —
  // nem um timer de debounce pendente (_saveTimers, 800ms após a última
  // edição) nem um pedido já enviado ao Supabase (_escolarSaveInFlight).
  // Recarregar por cima disso já causou o incidente do Liam 17/09: os dados
  // frescos do servidor (ainda sem a gravação em curso) substituíam a cópia
  // local, e a gravação pendente acabava por gravar por cima com dados
  // desatualizados. Em vez de desistir, volta a tentar até ficar livre.
  // Guarda o id do próprio setTimeout em window para poder cancelar uma
  // tentativa anterior antes de agendar outra — sem isto, cada chamada a
  // visibilitychange/csAoVoltarRede enquanto a app está em segundo plano
  // (ex: o telemóvel acorda o ecrã várias vezes) empilhava um novo ciclo de
  // retries por cima dos que já estavam a correr.
  var recarregarQuandoLivre = function recarregarQuandoLivre(tentativa) {
    tentativa = tentativa || 0;
    if (window._escolarRecarregarTimer) {
      clearTimeout(window._escolarRecarregarTimer);
      window._escolarRecarregarTimer = null;
    }
    var hasPendingTimer = Object.keys(_saveTimers).some(function (k) { return _saveTimers[k]; });
    var hasSaveInFlight = Object.keys(_escolarSaveInFlight).some(function (k) { return _escolarSaveInFlight[k]; });
    if (hasPendingTimer || hasSaveInFlight) {
      if (tentativa >= 30) {
        console.warn('[escolar] recarregarQuandoLivre: desisti ao fim de 30 tentativas, ainda há uma gravação em curso');
        return;
      }
      window._escolarRecarregarTimer = setTimeout(function () { recarregarQuandoLivre(tentativa + 1); }, 1000);
      return;
    }
    loadEscolarData();
  };
  (0, _react.useEffect)(function () {
    loadEscolarData();
  }, []);
  // Ao abrir o editor do aluno (✏️ do cartão: Turma/Responsável/Ícone), a
  // página faz scroll até ao topo do painel — fica visível de imediato.
  (0, _react.useEffect)(function () {
    if (!editKlasseKey) return;
    var el = document.getElementById('escolar-editor-aluno');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [editKlasseKey]);
  (0, _react.useEffect)(function () {
    if (!editKlasse) return;
    setKlasseHdr((alunosData[alunoKey] || {}).klasse || '');
  }, [alunoKey, editKlasse]);
  (0, _react.useEffect)(function () {
    return window.csAoVoltarRede(function () { recarregarQuandoLivre(); });
  }, []);
  // Refetch quando a app volta a ficar visivel apos background.
  // Em mobile a aba pode ficar suspensa horas — sem isto, dados editados
  // noutro telemovel nao aparecem ate forcar hard refresh.
  (0, _react.useEffect)(function () {
    var onVisible = function onVisible() {
      if (document.visibilityState !== 'visible') return;
      // Não recarregar enquanto o formulário de novo TPC (ou qualquer outro
      // formulário desta app) está aberto — evita perder o que a pessoa
      // está a escrever. A gravação em curso (_saveTimers/_escolarSaveInFlight)
      // é tratada por recarregarQuandoLivre, que tenta outra vez até ficar livre.
      if (algumFormularioAbertoRef.current) return;
      recarregarQuandoLivre();
    };
    document.addEventListener('visibilitychange', onVisible);
    return function () { document.removeEventListener('visibilitychange', onVisible); };
  }, []);
  // Garante que edições pendentes (debounced) são guardadas se o user
  // fecha a app ou minimiza o browser antes do timer de 800 ms disparar.
  (0, _react.useEffect)(function () {
    var onHide = function onHide() {
      Object.keys(_saveTimers).forEach(function (k) {
        flushSaveAluno(k);
      });
    };
    window.addEventListener('beforeunload', onHide);
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') onHide();
    });
    return function () {
      window.removeEventListener('beforeunload', onHide);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);
  var dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
  var getDia = function getDia(i) {
    var d = new Date(2026, 5, 15);
    d.setDate(d.getDate() + i);
    return d.getDate();
  };
  var getDisc = function getDisc(id) {
    return aluno.disciplinas.find(function (d) {
      return d.id === id;
    }) || {
      nome: 'Livre',
      emoji: '⏸',
      cor: '#444',
      prof: '',
      tel: ''
    };
  };
  // Devolve o valor exato (número, não string arredondada) — arredondar
  // aqui cedo fazia a média geral (calcMediaGeral) fazer contas em cima
  // de médias por disciplina já cortadas a 1 casa, em vez das notas reais.
  var media = function media(discId, sem) {
    var ns = (aluno.notas[discId] || {})[sem] || [];
    if (!ns.length) return null;
    return ns.reduce(function (s, n) {
      return s + n;
    }, 0) / ns.length;
  };
  // Nota individual: até 2 casas, sem zeros à direita (5.75, 5, 5.5 — nunca 5.00).
  var fmtNota = function fmtNota(n) {
    if (n === null || n === undefined || isNaN(n)) return '';
    return parseFloat(Number(n).toFixed(2)).toString();
  };
  // SEK P Grenchen (Lucas): média mínima 4.0 e 19 pontos nas 5 notas mais
  // baixas. O Liam está na primária de Selzach, onde esta regra não existe.
  var temRegraSekP = alunoKey === 'lucas';
  // Arredonda à meia nota (resto <0,25 -> inteiro; 0,25-0,74 -> x,5; >=0,75
  // -> inteiro seguinte) — usado SÓ no cartão "5 tiefste Noten"/"min. 19P"
  // da aba Gráficos, nunca em calcMediaGeral nem no resto da app. Limpa
  // primeiro o ruído de vírgula flutuante (ex. 4.2499999999999996 vindo de
  // uma média por divisão), para não cair do lado errado de um limite
  // exato como 4.25 ou 4.75 só por causa desse ruído.
  var arredondarMeioPonto = function arredondarMeioPonto(x) {
    var limpo = Math.round(x * 1e6) / 1e6;
    return Math.round(limpo * 2) / 2;
  };
  var calcMediaGeral = function calcMediaGeral(sem) {
    var todas = aluno.disciplinas.map(function (d) {
      return {
        nome: d.nome,
        abr: d.abr || '',
        cor: d.cor,
        m: parseFloat(media(d.id, sem))
      };
    }).filter(function (d) {
      return !isNaN(d.m);
    });
    if (!todas.length) return null;
    // Durchschnitt = média de todas
    var durchschnitt = todas.reduce(function (s, d) {
      return s + d.m;
    }, 0) / todas.length;
    // 5 tiefste Noten = soma das 5 mais baixas (mínimo 19 pontos)
    var cincoMaisBaixas = _toConsumableArray(todas).sort(function (a, b) {
      return a.m - b.m;
    }).slice(0, 5);
    var somaCinco = cincoMaisBaixas.reduce(function (s, d) {
      return s + d.m;
    }, 0);
    var passaDurchschnitt = durchschnitt >= 4.0;
    var passaCinco = somaCinco >= 19;
    return {
      durchschnitt: durchschnitt.toFixed(2),
      somaCinco: somaCinco.toFixed(1),
      cincoMaisBaixas: cincoMaisBaixas,
      passaDurchschnitt: passaDurchschnitt,
      passaCinco: passaCinco,
      passa: passaDurchschnitt && passaCinco,
      todas: todas
    };
  };
  var notaColor = function notaColor(n) {
    if (!n) return '#666';
    var v = parseFloat(n);
    return v >= 5 ? '#16A34A' : v >= 4 ? '#D97706' : '#DC2626';
  };
  var tpcPendentes = aluno.tpc.filter(function (t) {
    return !t.feito;
  }).length;
  var testesPendentes = aluno.tpc.filter(function (t) {
    return t.tipo === 'teste' && !t.feito;
  }).length;
  var eventosCount = (aluno.eventos || []).length;
  // Eventos escolares (Projektwoche, Kantonallehrertag, etc.) — vivem no
  // snapshot de cada aluno (tal como tpc/notas/horario), mas um evento
  // marcado para "ambos" aparece nos dois. Aqui juntamo-los numa lista só,
  // sem duplicar, para a aba Eventos e para o calendário.
  var todosEventos = (function () {
    var map = {};
    ['lucas', 'liam'].forEach(function (k) {
      (alunosData[k].eventos || []).forEach(function (ev) {
        if (!map[ev.id]) map[ev.id] = _objectSpread(_objectSpread({}, ev), {}, { alunos: [] });
        map[ev.id].alunos.push(k);
      });
    });
    return Object.keys(map).map(function (id) {
      return map[id];
    }).sort(function (a, b) {
      return (a.dataInicio || '').localeCompare(b.dataInicio || '');
    });
  })();
  var eventosDoAluno = todosEventos.filter(function (ev) {
    return (ev.alunos || []).indexOf(alunoKey) !== -1;
  });
  // Calendar helpers
  var yr = calMonth.getFullYear(),
    mo = calMonth.getMonth();
  var daysInMo = new Date(yr, mo + 1, 0).getDate();
  var firstDow = (new Date(yr, mo, 1).getDay() + 6) % 7;
  var getDayTPC = function getDayTPC(d) {
    var dStr = "".concat(yr, "-").concat(String(mo + 1).padStart(2, '0'), "-").concat(String(d).padStart(2, '0'));
    return aluno.tpc.filter(function (t) {
      return t.data === dStr;
    });
  };
  var getDayShared = function getDayShared(d) {
    var dStr = "".concat(yr, "-").concat(String(mo + 1).padStart(2, '0'), "-").concat(String(d).padStart(2, '0'));
    return sharedDias.filter(function (s) {
      return s.date === dStr;
    });
  };
  var getDayEventos = function getDayEventos(d) {
    var dStr = "".concat(yr, "-").concat(String(mo + 1).padStart(2, '0'), "-").concat(String(d).padStart(2, '0'));
    return eventosDoAluno.filter(function (ev) {
      var fim = ev.dataFim || ev.dataInicio;
      return ev.dataInicio && dStr >= ev.dataInicio && dStr <= fim;
    });
  };
  // Botão da grelha "+ Adicionar aula" / "+ Gerir disciplinas" /
  // "Responsável de turma" — fundo escuro, borda subtil, ícone em cima e
  // texto por baixo, realce na cor da app quando ativo.
  var btnGridEl = function btnGridEl(icon, label, ativo, onClick) {
    return /*#__PURE__*/React.createElement("button", {
      onClick: onClick,
      style: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        width: '100%',
        boxSizing: 'border-box',
        background: ativo ? "".concat(E.purple, "22") : E.surface2,
        border: "1px solid ".concat(ativo ? E.purple : E.border),
        borderRadius: 13,
        padding: '12px 8px',
        color: ativo ? E.purpleL : E.text,
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: { fontSize: 19 }
    }, icon), label);
  };
  // Editor do aluno (✏️ do cartão) aberto: esconde a lista de testes/aulas
  // (os blocos "tab === ...") enquanto estiver aberto — nunca por cima, só escondida.
  var editorAlunoAberto = isAdmin && editKlasseKey !== null;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      minHeight: '100vh',
      background: E.bg,
      fontFamily: "'Inter',system-ui,sans-serif",
      color: E.text,
      overflowX: 'hidden',
      paddingBottom: 90
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: E.surface,
      borderBottom: "1px solid ".concat(E.border),
      padding: '10px 14px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 200
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      minWidth: 0,
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: onBack,
    style: {
      background: 'none',
      border: 'none',
      color: E.purple,
      fontSize: 30,
      cursor: 'pointer',
      padding: 0,
      lineHeight: 1,
      width: 40,
      height: 40,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, "\u2039"), /*#__PURE__*/React.createElement("span", {
    style: {
      fontWeight: 900,
      fontSize: 16,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, "\uD83D\uDCDA Vida Escolar")), /*#__PURE__*/React.createElement("div", {
    style: {
      background: "".concat(E.gold, "22"),
      border: "1px solid ".concat(E.gold, "44"),
      borderRadius: 8,
      padding: '4px 10px',
      cursor: 'pointer',
      position: 'relative',
      flexShrink: 0
    },
    onClick: function onClick() {
      return setEditKlasse(function (v) {
        return !v;
      });
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 800,
      color: E.gold
    }
  }, aluno.klasse || 'Turma por definir', " \u270E"), editKlasse && /*#__PURE__*/React.createElement("div", {
    onClick: function onClick(e) {
      return e.stopPropagation();
    },
    style: {
      position: 'absolute',
      top: '110%',
      right: 0,
      background: E.surface,
      border: "1px solid ".concat(E.purple),
      borderRadius: 12,
      padding: 10,
      zIndex: 300,
      minWidth: 200,
      boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 9,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 6
    }
  }, "Nome da turma"), /*#__PURE__*/React.createElement("input", {
    value: klasseHdr,
    onChange: function onChange(e) {
      return setKlasseHdr(e.target.value);
    },
    autoComplete: "off",
    placeholder: "Ex: SEK B, Pri 5, 3b...",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.purple),
      borderRadius: 8,
      padding: '8px 10px',
      color: E.text,
      fontSize: 14,
      outline: 'none',
      boxSizing: 'border-box',
      marginBottom: 8
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 5,
      flexWrap: 'wrap',
      marginBottom: 8
    }
  }, ['SEK P', 'SEK A', 'SEK B', 'SEK C', 'Pri 5', 'Pri 6', 'Real'].map(function (k) {
    return /*#__PURE__*/React.createElement("button", {
      key: k,
      onClick: function onClick() {
        return setKlasseHdr(k);
      },
      style: {
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 6,
        padding: '4px 8px',
        color: E.muted,
        fontSize: 11,
        cursor: 'pointer'
      }
    }, k);
  })), /*#__PURE__*/React.createElement("button", {
    onClick: guardarKlasseCabecalho,
    disabled: guardandoKlasse,
    style: {
      width: '100%',
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 8,
      padding: '8px',
      color: '#fff',
      fontSize: 13,
      fontWeight: 800,
      cursor: guardandoKlasse ? 'default' : 'pointer',
      opacity: guardandoKlasse ? 0.6 : 1
    }
  }, guardandoKlasse ? "A guardar\u2026" : "\u2713 Guardar")))), /*#__PURE__*/React.createElement("div", {
    className: isAdmin ? 'esc-cartoes-2' : undefined,
    style: {
      padding: '10px 14px',
      display: 'flex',
      gap: 10,
      alignItems: 'stretch',
      overflow: 'visible'
    }
  }, isAdmin && /*#__PURE__*/React.createElement("style", null, ESC_CARTOES_CSS), (isAdmin ? ['lucas', 'liam'] : [alunoKey]).map(function (k) {
    var al = alunosData[k];
    var isSel = alunoKey === k;
    return /*#__PURE__*/React.createElement("div", {
      key: k,
      className: 'esc-cartao',
      style: {
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: '8px 14px',
        background: isSel ? "".concat(al.cor, "20") : E.surface,
        border: "2px solid ".concat(isSel ? al.cor : E.border),
        borderRadius: 14,
        flex: 1,
        minWidth: 0,
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("div", {
      onClick: function onClick() {
        return setAlunoKey(k);
      },
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        minWidth: 0,
        cursor: 'pointer'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 32,
        height: 32,
        borderRadius: 10,
        background: "".concat(al.cor, "30"),
        border: "2px solid ".concat(al.cor, "55"),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18
      }
    }, al.emoji)), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'left',
        flex: 1,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 800,
        fontSize: 13,
        color: isSel ? al.cor : E.text,
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        lineHeight: 1.15
      }
    }, al.nome), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 10,
        color: E.muted,
        fontStyle: al.klasse || al.cidade ? 'normal' : 'italic',
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        lineHeight: 1.2
      }
    }, [al.klasse, al.cidade].filter(Boolean).join(' \xB7 ') || 'Turma por definir')), isSel && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 7,
        height: 7,
        borderRadius: '50%',
        background: E.green,
        flexShrink: 0
      }
    })), isSel ? (al.responsavel && al.responsavel.nome ? /*#__PURE__*/React.createElement("div", {
      style: {
        marginTop: 1,
        width: '100%',
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9.5,
        color: E.muted,
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        lineHeight: 1.3
      }
    }, "\uD83C\uDFEB ", /*#__PURE__*/React.createElement("b", {
      style: { color: E.text, fontWeight: 800 }
    }, al.responsavel.nome)), (al.responsavel.tel || al.responsavel.email || (al.responsavel.obs || '').trim()) && /*#__PURE__*/React.createElement("p", {
      // Linha do telefone / e-mail / observação: flex com quebra — se a observação
      // (resp_obs) não couber ao lado do e-mail passa para a linha de baixo, sem cortar.
      style: {
        fontSize: 9.5,
        color: E.purpleL,
        lineHeight: 1.3,
        marginTop: 1,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 6,
        rowGap: 1,
        minWidth: 0
      }
    }, (al.responsavel.tel || al.responsavel.email) && /*#__PURE__*/React.createElement("span", {
      // Telefone + e-mail ficam juntos, como antes (o e-mail corta com reticencias se faltar espaco).
      style: { display: 'flex', alignItems: 'center', columnGap: 6, minWidth: 0, flex: '0 1 auto', marginRight: (al.responsavel.obs || '').trim() ? 6 : 0 }
    }, al.responsavel.tel && /*#__PURE__*/React.createElement("a", {
      href: "tel:".concat(al.responsavel.tel),
      onClick: function onClick(e) { return e.stopPropagation(); },
      style: { color: E.purpleL, textDecoration: 'none', flexShrink: 0 }
    }, "\uD83D\uDCDE ", al.responsavel.tel), al.responsavel.email && /*#__PURE__*/React.createElement("a", {
      href: "mailto:".concat(al.responsavel.email),
      onClick: function onClick(e) { return e.stopPropagation(); },
      style: {
        color: E.purpleL,
        textDecoration: 'none',
        flex: 1,
        minWidth: 0,
        display: 'block',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        fontSize: 9
      }
    }, "\u2709\uFE0F ", al.responsavel.email)), (al.responsavel.obs || '').trim() && /*#__PURE__*/React.createElement("span", {
      // Observa\u00E7\u00E3o do respons\u00E1vel (resp_obs): s\u00F3 com texto real; mais discreta que o e-mail.
      style: {
        fontSize: 9,
        color: E.muted,
        flex: '0 1 auto',
        minWidth: 0,
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        wordBreak: 'break-word'
      }
    }, "\uD83D\uDCDD ", al.responsavel.obs.trim()))) : isAdmin && /*#__PURE__*/React.createElement("p", {
      onClick: function onClick(e) {
        e.stopPropagation();
        if (!_escolarPerfilLoadOk.ok) {
          addEscolarToast('Dados do aluno ainda não carregaram, tenta de novo.');
          return;
        }
        setEditKlasseKey(k);
        setAlunoKey(k);
        abrirResponsavel(k, 'chip');
        setIconCorForm({ emoji: al.emoji || '', cor: al.cor || '' });
        setIconEditKey(k);
      },
      style: {
        fontSize: 9.5,
        color: E.purple,
        cursor: 'pointer',
        marginTop: 1,
        fontWeight: 700
      }
    }, "+ Respons\u00E1vel")) : (al.responsavel && al.responsavel.nome && /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9.5,
        color: E.muted,
        whiteSpace: 'normal',
        overflowWrap: 'break-word',
        lineHeight: 1.3,
        marginTop: 1
      }
    }, "\uD83D\uDC69\u200D\uD83C\uDFEB ", al.responsavel.nome)), isAdmin && /*#__PURE__*/React.createElement("button", {
      onClick: function onClick(e) {
        e.stopPropagation();
        var abrir = editKlasseKey !== k;
        if (abrir && !_escolarPerfilLoadOk.ok) {
          addEscolarToast('Dados do aluno ainda não carregaram, tenta de novo.');
          return;
        }
        setEditKlasseKey(abrir ? k : null);
        setAlunoKey(k);
        if (abrir) {
          abrirResponsavel(k, 'chip');
          setIconCorForm({ emoji: al.emoji || '', cor: al.cor || '' });
          setIconEditKey(k);
        } else {
          fecharResponsavel();
          setIconEditKey(null);
        }
      },
      'aria-label': 'Editar ' + al.nome,
      style: {
        position: 'absolute',
        top: 6,
        right: 8,
        width: 22,
        height: 22,
        borderRadius: '50%',
        background: E.surface,
        border: "1px solid ".concat(E.purple, "88"),
        color: E.purple,
        fontSize: 10,
        lineHeight: '20px',
        padding: 0,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 5
      }
    }, "\u270F\uFE0F"));
  }), /*#__PURE__*/React.createElement("div", {
    className: 'esc-online',
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5,
      background: 'rgba(22,163,74,0.1)',
      border: '1px solid rgba(22,163,74,0.3)',
      borderRadius: 10,
      padding: '5px 10px',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 6,
      height: 6,
      background: E.green,
      borderRadius: '50%'
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      color: E.green,
      fontWeight: 700
    }
  }, "Online"))), editorAlunoAberto && /*#__PURE__*/React.createElement("div", {
    id: 'escolar-editor-aluno',
    style: {
      margin: '0 14px 12px',
      background: E.surface,
      border: "1px solid ".concat(E.purple),
      borderRadius: 14,
      padding: 12
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 9,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 6
    }
  }, "Escola \xB7 ", (alunosData[editKlasseKey] || {}).nome), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      marginBottom: 6
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 8,
      fontWeight: 700,
      marginBottom: 3
    }
  }, "TURMA"), /*#__PURE__*/React.createElement("input", {
    value: turmaForm.klasse,
    onChange: function onChange(e) {
      var v = e.target.value;
      return setTurmaForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { klasse: v }); });
    },
    autoComplete: "off",
    placeholder: "Ex: SEK B",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.purple),
      borderRadius: 8,
      padding: '7px 9px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 8,
      fontWeight: 700,
      marginBottom: 3
    }
  }, "CIDADE"), /*#__PURE__*/React.createElement("input", {
    value: turmaForm.cidade,
    onChange: function onChange(e) {
      var v = e.target.value;
      return setTurmaForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { cidade: v }); });
    },
    autoComplete: "off",
    placeholder: "Ex: Selzach",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.purple),
      borderRadius: 8,
      padding: '7px 9px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 3,
      flexWrap: 'wrap',
      marginBottom: 4
    }
  }, ['SEK P', 'SEK A', 'SEK B', 'SEK C', 'Pri 5', 'Pri 6'].map(function (p) {
    return /*#__PURE__*/React.createElement("button", {
      key: p,
      onClick: function onClick() {
        return setTurmaForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { klasse: p }); });
      },
      style: {
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 6,
        padding: '2px 6px',
        color: E.muted,
        fontSize: 9,
        cursor: 'pointer'
      }
    }, p);
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 3,
      flexWrap: 'wrap',
      marginBottom: 8
    }
  }, ['Grenchen', 'Selzach', 'Bettlach', 'Solothurn', 'Biel'].map(function (c) {
    return /*#__PURE__*/React.createElement("button", {
      key: c,
      onClick: function onClick() {
        return setTurmaForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { cidade: c }); });
      },
      style: {
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 6,
        padding: '2px 6px',
        color: E.muted,
        fontSize: 9,
        cursor: 'pointer'
      }
    }, c);
  })), respEditor && respEditor.key === editKlasseKey && respEditor.origem === 'chip' && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      paddingTop: 10,
      borderTop: "1px solid ".concat(E.border)
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 9,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 6
    }
  }, "Responsável de turma"), respCampo('Nome do responsável', respForm.nome, function (v) {
    return setRespForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { nome: v }); });
  }, 'Ex: Maria Exemplo'), respCampo('Telefone', respForm.tel, function (v) {
    return setRespForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { tel: v }); });
  }, 'Ex: 032 000 00 00', 'tel'), respCampo('Email', respForm.email, function (v) {
    return setRespForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { email: v }); });
  }, 'nome@escola.ch', 'email'), respCampo('Observação', respForm.obs, function (v) {
    return setRespForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { obs: v }); });
  }, 'Ex: só recebe SMS'), /*#__PURE__*/React.createElement("button", {
    onClick: apagarResponsavel,
    style: {
      marginTop: 2,
      background: 'rgba(220,38,38,0.1)',
      border: '1px solid rgba(220,38,38,0.3)',
      borderRadius: 8,
      padding: '6px 10px',
      color: E.red,
      fontSize: 11,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "🗑 Apagar responsável")), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 10,
      paddingTop: 10,
      borderTop: "1px solid ".concat(E.border)
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 9,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 6
    }
  }, "Ícone · ", (alunosData[editKlasseKey] || {}).nome), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 36,
      height: 36,
      borderRadius: 10,
      background: ESCOLAR_COR_RE.test(iconCorForm.cor) ? "".concat(iconCorForm.cor, "30") : E.surface2,
      border: "2px solid ".concat(ESCOLAR_COR_RE.test(iconCorForm.cor) ? "".concat(iconCorForm.cor, "55") : E.border),
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 20 }
  }, iconCorForm.emoji || (alunosData[editKlasseKey] || {}).emoji)), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10 }
  }, "Pré-visualização")), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 8, fontWeight: 700, marginBottom: 3 }
  }, "ESCOLHE UM ÍCONE"), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }
  }, ESCOLAR_EMOJI_GRID.map(function (em) {
    return /*#__PURE__*/React.createElement("button", {
      key: em,
      onClick: function onClick() {
        return setIconCorForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { emoji: em }); });
      },
      style: {
        width: 32,
        height: 32,
        borderRadius: 8,
        background: iconCorForm.emoji === em ? "".concat(E.purple, "33") : E.surface2,
        border: "2px solid ".concat(iconCorForm.emoji === em ? E.purple : E.border),
        fontSize: 16,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0
      }
    }, em);
  })), /*#__PURE__*/React.createElement("input", {
    value: iconCorForm.emoji,
    onChange: function onChange(e) {
      return setIconCorForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { emoji: e.target.value }); });
    },
    maxLength: 8,
    autoComplete: "off",
    placeholder: "ou escreve um émoji",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.purple),
      borderRadius: 8,
      padding: '7px 9px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box',
      marginBottom: 8
    }
  }), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 8, fontWeight: 700, marginBottom: 3 }
  }, "ESCOLHE UMA COR"), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }
  }, ESCOLAR_COR_GRID.map(function (c) {
    return /*#__PURE__*/React.createElement("button", {
      key: c,
      onClick: function onClick() {
        return setIconCorForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { cor: c }); });
      },
      'aria-label': c,
      style: {
        width: 28,
        height: 28,
        borderRadius: 8,
        background: c,
        border: iconCorForm.cor.toLowerCase() === c.toLowerCase() ? "2px solid ".concat(E.text) : '2px solid transparent',
        cursor: 'pointer',
        padding: 0
      }
    });
  })), /*#__PURE__*/React.createElement("input", {
    value: iconCorForm.cor,
    onChange: function onChange(e) {
      return setIconCorForm(function (f) { return _objectSpread(_objectSpread({}, f), {}, { cor: e.target.value }); });
    },
    maxLength: 7,
    autoComplete: "off",
    placeholder: "#RRGGBB",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.purple),
      borderRadius: 8,
      padding: '7px 9px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box',
      marginBottom: 8,
      fontFamily: 'monospace'
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return reporIconCorPadrao(editKlasseKey);
    },
    style: {
      marginTop: 2,
      background: 'rgba(220,38,38,0.1)',
      border: '1px solid rgba(220,38,38,0.3)',
      borderRadius: 8,
      padding: '6px 10px',
      color: E.red,
      fontSize: 11,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "↺ Repor padrão")), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'sticky',
      bottom: 0,
      marginTop: 12,
      paddingTop: 10,
      paddingBottom: 2,
      background: E.surface,
      borderTop: "1px solid ".concat(E.border),
      display: 'flex',
      gap: 6
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: cancelarPainelAluno,
    disabled: guardandoPainel,
    style: {
      flex: 1,
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 8,
      padding: '10px',
      color: E.muted,
      fontSize: 13,
      cursor: guardandoPainel ? 'default' : 'pointer',
      opacity: guardandoPainel ? 0.6 : 1
    }
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: guardarPainelAluno,
    disabled: guardandoPainel,
    style: {
      flex: 2,
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 8,
      padding: '10px',
      color: '#fff',
      fontSize: 13,
      fontWeight: 800,
      cursor: guardandoPainel ? 'default' : 'pointer',
      opacity: guardandoPainel ? 0.6 : 1
    }
  }, guardandoPainel ? "A guardar…" : "✓ Guardar"))), /*#__PURE__*/React.createElement("div", {
    style: {
      margin: '0 14px 12px',
      background: E.surface,
      borderRadius: 14,
      padding: 3,
      border: "1px solid ".concat(E.border),
      display: 'flex'
    }
  }, [{
    v: 'horario',
    l: '📅'
  }, {
    v: 'cal',
    l: '🗓'
  }, {
    v: 'eventos',
    l: "\uD83D\uDCE2".concat(eventosCount > 0 ? " ".concat(eventosCount) : '')
  }, {
    v: 'tpc',
    l: "\uD83D\uDCCB".concat(tpcPendentes > 0 ? " ".concat(tpcPendentes) : '')
  }, {
    v: 'importante',
    l: "\uD83D\uDCCC".concat(testesPendentes > 0 ? " ".concat(testesPendentes) : '')
  }, {
    v: 'notas',
    l: '📊'
  }, {
    v: 'graficos',
    l: '📈'
  }].map(function (t) {
    return /*#__PURE__*/React.createElement("button", {
      key: t.v,
      onClick: function onClick() {
        return setTab(t.v);
      },
      style: {
        flex: 1,
        background: tab === t.v ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : 'none',
        border: 'none',
        borderRadius: 11,
        padding: '8px 4px',
        color: tab === t.v ? '#fff' : E.muted,
        fontSize: 16,
        fontWeight: 800,
        cursor: 'pointer',
        position: 'relative'
      }
    }, t.l);
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'fixed',
      top: 130,
      left: 14,
      right: 14,
      zIndex: 999,
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
      pointerEvents: 'none'
    }
  }, escolarToasts.map(function (t) {
    return /*#__PURE__*/React.createElement("div", {
      key: t.id,
      style: {
        background: '#1A0A2E',
        border: "2px solid ".concat(E.purple),
        borderRadius: 14,
        padding: '10px 14px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        pointerEvents: 'auto'
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 800,
        fontSize: 13,
        color: '#fff'
      }
    }, t.msg), t.sub && /*#__PURE__*/React.createElement("p", {
      style: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 11,
        marginTop: 2
      }
    }, t.sub));
  })), !editorAlunoAberto && tab === 'horario' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 6,
      marginBottom: 12
    }
  }, [{
    v: 'semana',
    l: '📅 Semana'
  }, {
    v: 'dia',
    l: '🗓 Dia a dia'
  }].map(function (t) {
    return /*#__PURE__*/React.createElement("button", {
      key: t.v,
      onClick: function onClick() {
        return setHorView(t.v);
      },
      style: {
        flex: 1,
        background: horView === t.v ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : "".concat(E.surface),
        border: "1px solid ".concat(horView === t.v ? E.purple : E.border),
        borderRadius: 12,
        padding: '9px',
        color: horView === t.v ? '#fff' : E.muted,
        fontSize: 13,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, t.l);
  })), horView === 'semana' && function () {
    var dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
    var baseSlots = aluno.slots || SWISS_SLOTS;
    var overlaps = function overlaps(a, b) {
      return a.hi < b.hf && a.hf > b.hi;
    };
    var hasAnyBand = function hasAnyBand(band) {
      return [0, 1, 2, 3, 4].some(function (di) {
        return (aluno.horario[di] || []).some(function (a) {
          return overlaps(a, band);
        });
      });
    };
    var rowHeights = baseSlots.map(function (band) {
      var any = hasAnyBand(band);
      if (band.almoco) return any ? 54 : 24;
      return any ? 54 : 28;
    });
    var getCell = function getCell(di, bandIdx) {
      var band = baseSlots[bandIdx];
      var arrDia = aluno.horario[di] || [];
      var lesson = arrDia.find(function (a) {
        return overlaps(a, band);
      });
      if (!lesson) return null;
      var startedEarlier = baseSlots.slice(0, bandIdx).some(function (b) {
        return overlaps(lesson, b);
      });
      if (startedEarlier) return {
        continuation: true
      };
      var span = 0;
      for (var k = bandIdx; k < baseSlots.length; k++) {
        if (overlaps(lesson, baseSlots[k])) span++;else break;
      }
      return {
        continuation: false,
        lesson: lesson,
        span: Math.max(1, span),
        aulaIdx: arrDia.indexOf(lesson)
      };
    };
    return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
      style: {
        background: E.surface,
        borderRadius: 16,
        border: "1px solid ".concat(E.border),
        overflow: 'hidden',
        marginBottom: 12
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '46px repeat(5,1fr)',
        background: E.surface2,
        borderBottom: "1px solid ".concat(E.border)
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '8px 4px',
        textAlign: 'center'
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        color: E.muted,
        fontWeight: 700
      }
    }, "Hora")), dias.map(function (d, i) {
      return /*#__PURE__*/React.createElement("button", {
        key: d,
        onClick: function onClick() {
          setHorView('dia');
          setDayIdx(i);
        },
        style: {
          padding: '8px 2px',
          textAlign: 'center',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          borderLeft: "1px solid ".concat(E.border)
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 10,
          fontWeight: 800,
          color: E.purple
        }
      }, d));
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'grid',
        gridTemplateColumns: '46px repeat(5,1fr)',
        gridTemplateRows: rowHeights.map(function (h) {
          return h + 'px';
        }).join(' ')
      }
    }, baseSlots.map(function (band, bandIdx) {
      var isTardeStart = !!band.tarde && bandIdx > 0 && !baseSlots[bandIdx - 1].tarde;
      var rowNum = bandIdx + 1;
      var rh = rowHeights[bandIdx];
      var timeCell = /*#__PURE__*/React.createElement("div", {
        key: 'time-' + bandIdx,
        style: {
          gridRow: rowNum,
          gridColumn: 1,
          padding: '2px',
          background: band.almoco ? 'rgba(100,100,100,0.06)' : E.surface2,
          borderRight: "1px solid ".concat(E.border),
          borderTop: isTardeStart ? "2px dashed ".concat(E.purple, "55") : "1px solid ".concat(E.border),
          display: 'flex',
          flexDirection: rh < 36 ? 'row' : 'column',
          gap: rh < 36 ? 3 : 0,
          justifyContent: 'center',
          alignItems: 'center'
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 8,
          fontWeight: 800,
          color: band.almoco ? E.muted : E.purple,
          lineHeight: 1.2
        }
      }, band.almoco ? '🍽' : band.hi), rh >= 36 && !band.almoco && /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 7,
          color: E.muted
        }
      }, "\u2192", band.hf));
      var dayCells = [0, 1, 2, 3, 4].map(function (di) {
        var info = getCell(di, bandIdx);
        if (info && info.continuation) return null;
        var onClick = function onClick() {
          setHorView('dia');
          setDayIdx(di);
          if (info && info.lesson) {
            setShowAddAula(false);
            setEditAula("".concat(alunoKey, "-").concat(di, "-").concat(info.aulaIdx));
          } else {
            var _aluno$disciplinas$2;
            setEditAula(null);
            setNovaAula({
              discId: ((_aluno$disciplinas$2 = aluno.disciplinas[0]) === null || _aluno$disciplinas$2 === void 0 ? void 0 : _aluno$disciplinas$2.id) || 1,
              hi: band.hi,
              hf: band.hf,
              sala: '',
              livre: false
            });
            setShowAddAula(true);
          }
        };
        var cellStyle = {
          gridRow: info ? "".concat(rowNum, " / span ").concat(info.span) : rowNum,
          gridColumn: di + 2,
          borderLeft: "1px solid ".concat(E.border),
          borderTop: isTardeStart ? "2px dashed ".concat(E.purple, "33") : 'none',
          padding: 2,
          cursor: 'pointer',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          background: band.almoco && !info ? 'rgba(80,80,80,0.04)' : 'transparent'
        };
        if (!info) {
          return /*#__PURE__*/React.createElement("div", {
            key: di,
            onClick: onClick,
            style: cellStyle
          }, band.almoco ? /*#__PURE__*/React.createElement("p", {
            style: {
              fontSize: 7,
              color: 'rgba(150,150,150,0.5)',
              fontWeight: 600,
              textAlign: 'center'
            }
          }, "Almo\xE7o") : /*#__PURE__*/React.createElement("p", {
            style: {
              fontSize: 10,
              textAlign: 'center',
              color: 'rgba(150,150,150,0.25)'
            }
          }, "\uFF0B"));
        }
        var disc = getDisc(info.lesson.discId);
        // Ver nota igual na vista "dia" acima: aula marcada (livre=false)
        // sem disciplina válida nunca pode ter o aspeto de hora livre.
        var semDisciplina = !info.lesson.livre && !aluno.disciplinas.some(function (d) {
          return d.id === info.lesson.discId;
        });
        return /*#__PURE__*/React.createElement("div", {
          key: di,
          onClick: onClick,
          style: cellStyle
        }, /*#__PURE__*/React.createElement("div", {
          style: {
            borderRadius: 6,
            background: semDisciplina ? '#DC2626' : disc.cor,
            boxShadow: "0 2px 8px ".concat(semDisciplina ? '#DC2626' : disc.cor, "66"),
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '4px 6px',
            height: '100%',
            boxSizing: 'border-box'
          }
        }, /*#__PURE__*/React.createElement("p", {
          style: {
            fontSize: semDisciplina ? 7 : 11,
            fontWeight: 900,
            color: '#fff',
            lineHeight: 1.15,
            textShadow: '0 1px 3px rgba(0,0,0,0.5)'
          }
        }, semDisciplina ? '⚠ SEM DISCIPLINA' : disc.abr || disc.nome.slice(0, 3)), /*#__PURE__*/React.createElement("p", {
          style: {
            fontSize: 8,
            color: 'rgba(255,255,255,0.8)',
            lineHeight: 1.1,
            marginTop: 1
          }
        }, "S.", info.lesson.sala)));
      }).filter(Boolean);
      return /*#__PURE__*/React.createElement(React.Fragment, {
        key: 'band-' + bandIdx
      }, timeCell, dayCells);
    }))), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        textAlign: 'center',
        marginBottom: 10
      }
    }, "Toca numa aula para editar \xB7 toca num espa\xE7o vazio para adicionar"));
  }(), horView === 'dia' &&
 /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 5,
      marginBottom: 12
    }
  }, ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map(function (d, i) {
    var isSel = i === dayIdx;
    var nAulas = (aluno.horario[i] || []).length;
    return /*#__PURE__*/React.createElement("button", {
      key: d,
      onClick: function onClick() {
        return setDayIdx(i);
      },
      style: {
        flex: 1,
        background: isSel ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : E.surface,
        border: "1px solid ".concat(isSel ? E.purple : E.border),
        borderRadius: 13,
        padding: '8px 3px',
        cursor: 'pointer'
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        fontWeight: 700,
        color: isSel ? '#fff' : E.muted
      }
    }, d), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 15,
        fontWeight: 900,
        color: isSel ? '#fff' : E.text,
        marginTop: 1
      }
    }, new Date(2026, 5, 15 + i).getDate()), nAulas > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 5,
        height: 5,
        background: isSel ? 'rgba(255,255,255,0.6)' : E.purple,
        borderRadius: '50%',
        margin: '2px auto 0'
      }
    }));
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.8px',
      marginBottom: 10
    }
  }, (aluno.horario[dayIdx] || []).length, " aulas"), (aluno.horario[dayIdx] || []).map(function (aula, i) {
    var disc = getDisc(aula.discId);
    var isEdit = editAula === "".concat(alunoKey, "-").concat(dayIdx, "-").concat(i);
    var estaAEscolherDisc = escolherDiscAula === "".concat(alunoKey, "-").concat(dayIdx, "-").concat(i);
    // Aula marcada (livre=false) mas sem disciplina válida: a base de dados
    // já não permite este estado (check livre is true or disc_id is not
    // null), mas dados antigos/em memória ainda podem chegar aqui — nunca
    // pode ter o mesmo aspeto de uma hora livre (ver getDisc acima).
    var semDisciplina = !aula.livre && !aluno.disciplinas.some(function (d) {
      return d.id === aula.discId;
    });
    return /*#__PURE__*/React.createElement(ECard, {
      key: i,
      style: {
        marginBottom: 9,
        borderLeft: "4px solid ".concat(semDisciplina ? '#DC2626' : aula.livre ? '#444' : disc.cor),
        overflow: 'hidden'
      }
    }, /*#__PURE__*/React.createElement("div", {
      onClick: function onClick() {
        return setEditAula(isEdit ? null : "".concat(alunoKey, "-").concat(dayIdx, "-").concat(i));
      },
      style: {
        padding: '12px 14px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 44,
        height: 44,
        borderRadius: 13,
        background: "".concat(semDisciplina ? '#DC2626' : aula.livre ? '#333' : disc.cor, "22"),
        border: "1px solid ".concat(semDisciplina ? '#DC2626' : aula.livre ? '#444' : disc.cor, "44"),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 22
      }
    }, semDisciplina ? '⚠' : aula.livre ? '⏸' : disc.emoji)), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 800,
        fontSize: 14,
        color: semDisciplina ? '#DC2626' : aula.livre ? E.muted : E.text
      }
    }, semDisciplina ? '⚠ SEM DISCIPLINA' : aula.livre ? 'Hora livre' : disc.nome), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 11,
        marginTop: 2
      }
    }, "\uD83D\uDD50 ", aula.hi, "\u2013", aula.hf, " \xB7 \uD83C\uDFEB Sala ", aula.sala), !aula.livre && disc.prof && /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        marginTop: 1
      }
    }, "\uD83D\uDC64 ", disc.prof, disc.tel ? " \xB7 ".concat(disc.tel.includes('@') ? '📧' : '📞', " ").concat(disc.tel) : '')), /*#__PURE__*/React.createElement("span", {
      style: {
        color: E.purple,
        fontSize: 16
      }
    }, isEdit ? '⌄' : '›')), isEdit && /*#__PURE__*/React.createElement("div", {
      style: {
        borderTop: "1px solid ".concat(E.border),
        padding: '10px 14px'
      }
    }, !aula.livre && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8,
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 3
      }
    }, "In\xEDcio"), /*#__PURE__*/React.createElement("input", {
      type: "time",
      defaultValue: aula.hi,
      key: "hi-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i, "-").concat(aula.hi),
      onBlur: function onBlur(e) {
        var newVal = e.target.value;
        if (newVal === aula.hi) return;
        setAluno(function (al) {
          var h = _objectSpread({}, al.horario);
          var d = _toConsumableArray(h[dayIdx]);
          d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
            hi: newVal
          });
          return _objectSpread(_objectSpread({}, al), {}, {
            horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
          });
        }, 'horario');
      },
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '7px 8px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        boxSizing: 'border-box'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 3
      }
    }, "Fim"), /*#__PURE__*/React.createElement("input", {
      type: "time",
      defaultValue: aula.hf,
      key: "hf-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i, "-").concat(aula.hf),
      onBlur: function onBlur(e) {
        var newVal = e.target.value;
        if (newVal === aula.hf) return;
        setAluno(function (al) {
          var h = _objectSpread({}, al.horario);
          var d = _toConsumableArray(h[dayIdx]);
          d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
            hf: newVal
          });
          return _objectSpread(_objectSpread({}, al), {}, {
            horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
          });
        }, 'horario');
      },
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '7px 8px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        boxSizing: 'border-box'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 3
      }
    }, "Sala"), /*#__PURE__*/React.createElement("input", {
      defaultValue: aula.sala || '',
      key: "sala-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i, "-").concat(aula.hi),
      autoComplete: "off",
      onBlur: function onBlur(e) {
        var newVal = e.target.value;
        if (newVal === aula.sala) return;
        setAluno(function (al) {
          var h = _objectSpread({}, al.horario);
          var d = _toConsumableArray(h[dayIdx]);
          d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
            sala: newVal
          });
          return _objectSpread(_objectSpread({}, al), {}, {
            horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
          });
        }, 'horario');
      },
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '7px 8px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        boxSizing: 'border-box'
      }
    }))), (!aula.livre || estaAEscolherDisc) && /*#__PURE__*/React.createElement("div", {
      style: {
        marginBottom: 8
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: estaAEscolherDisc ? '#DC2626' : E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 4
      }
    }, estaAEscolherDisc ? 'Escolhe a disciplina para marcar esta hora' : 'Disciplina'), /*#__PURE__*/React.createElement("select", {
      value: estaAEscolherDisc ? '' : aula.discId,
      onChange: function onChange(e) {
        if (!e.target.value) return;
        var novoId = parseInt(e.target.value);
        setAluno(function (al) {
          var h = _objectSpread({}, al.horario);
          var d = _toConsumableArray(h[dayIdx]);
          d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
            discId: novoId,
            livre: false
          });
          return _objectSpread(_objectSpread({}, al), {}, {
            horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
          });
        }, 'horario');
        return setEscolherDiscAula(null);
      },
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(estaAEscolherDisc ? '#DC2626' : E.border),
        borderRadius: 9,
        padding: '8px 10px',
        color: E.text,
        fontSize: 13,
        outline: 'none'
      }
    }, estaAEscolherDisc && /*#__PURE__*/React.createElement("option", {
      value: "",
      disabled: true
    }, "Escolhe uma disciplina…"), aluno.disciplinas.map(function (d) {
      return /*#__PURE__*/React.createElement("option", {
        key: d.id,
        value: d.id
      }, d.emoji, " ", d.nome);
    }))), !aula.livre && /*#__PURE__*/React.createElement("div", {
      style: {
        background: E.surface2,
        borderRadius: 10,
        padding: '10px',
        marginBottom: 8,
        border: "1px solid ".concat(disc.cor, "33")
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: disc.cor,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 6
      }
    }, "\uD83D\uDC64 ", disc.nome, " \u2014 Contacto"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 9,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 2
      }
    }, "Professor"), /*#__PURE__*/React.createElement("input", {
      defaultValue: disc.prof || '',
      id: "prof-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i),
      autoComplete: "off",
      placeholder: "Herr/Frau...",
      style: {
        width: '100%',
        background: E.surface,
        border: "1px solid ".concat(E.border),
        borderRadius: 8,
        padding: '6px 9px',
        color: E.text,
        fontSize: 12,
        outline: 'none',
        boxSizing: 'border-box'
      }
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 9,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 2
      }
    }, "Tel / Email"), /*#__PURE__*/React.createElement("input", {
      defaultValue: disc.tel || '',
      id: "tel-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i),
      autoComplete: "off",
      placeholder: "032... ou @...",
      style: {
        width: '100%',
        background: E.surface,
        border: "1px solid ".concat(E.border),
        borderRadius: 8,
        padding: '6px 9px',
        color: E.text,
        fontSize: 12,
        outline: 'none',
        boxSizing: 'border-box'
      }
    }))), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var elProf = document.getElementById("prof-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i));
        var elTel = document.getElementById("tel-".concat(alunoKey, "-").concat(dayIdx, "-").concat(i));
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            disciplinas: al.disciplinas.map(function (d) {
              return d.id === aula.discId ? _objectSpread(_objectSpread({}, d), {}, {
                prof: elProf ? elProf.value : d.prof,
                tel: elTel ? elTel.value : d.tel
              }) : d;
            })
          });
        }, 'disciplinas');
        setEditAula(null);
      },
      style: {
        width: '100%',
        background: "".concat(disc.cor, "22"),
        border: "1px solid ".concat(disc.cor, "44"),
        borderRadius: 8,
        padding: '6px',
        color: disc.cor,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, "\u2713 Guardar professor")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        if (!aula.livre) {
          // aula -> livre: sem restrições, continua exatamente como estava.
          return setAluno(function (al) {
            var h = _objectSpread({}, al.horario);
            var d = _toConsumableArray(h[dayIdx]);
            d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
              livre: true
            });
            return _objectSpread(_objectSpread({}, al), {}, {
              horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
            });
          }, 'horario');
        }
        // livre -> aula: nunca alternar às cegas — o servidor recusa
        // livre:false com disc_id nulo (incidentes Lucas 11/09 e 28/09).
        var discIdAtual = aula.discId;
        var discValido = discIdAtual !== null && discIdAtual !== undefined && !Number.isNaN(discIdAtual) && aluno.disciplinas.some(function (d) {
          return d.id === discIdAtual;
        });
        if (discValido) {
          return setAluno(function (al) {
            var h = _objectSpread({}, al.horario);
            var d = _toConsumableArray(h[dayIdx]);
            d[i] = _objectSpread(_objectSpread({}, d[i]), {}, {
              livre: false
            });
            return _objectSpread(_objectSpread({}, al), {}, {
              horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
            });
          }, 'horario');
        }
        if (!aluno.disciplinas.length) {
          return window.mostrarErro('Vida Escolar', {
            message: 'Este aluno ainda não tem nenhuma disciplina — cria uma disciplina primeiro.'
          });
        }
        return setEscolherDiscAula("".concat(alunoKey, "-").concat(dayIdx, "-").concat(i));
      },
      style: {
        flex: 1,
        background: aula.livre ? "".concat(E.purple, "22") : 'rgba(68,68,68,0.15)',
        border: "1px solid ".concat(aula.livre ? E.purple : '#444'),
        borderRadius: 10,
        padding: '8px',
        color: aula.livre ? E.purple : E.muted,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, aula.livre ? '🔔 Pôr aula' : '⏸ Livre'), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setAluno(function (al) {
          var h = _objectSpread({}, al.horario);
          var d = _toConsumableArray(h[dayIdx]);
          d.splice(i, 1);
          return _objectSpread(_objectSpread({}, al), {}, {
            horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
          });
        }, 'horario');
      },
      style: {
        background: 'rgba(220,38,38,0.1)',
        border: '1px solid rgba(220,38,38,0.2)',
        borderRadius: 10,
        padding: '8px 10px',
        color: '#DC2626',
        fontSize: 12,
        cursor: 'pointer',
        fontWeight: 700
      }
    }, "\uD83D\uDDD1"))));
  }), /*#__PURE__*/React.createElement("style", null, ESC_BTNS_GRID_CSS), /*#__PURE__*/React.createElement("div", {
    className: "esc-btns-grid",
    style: {
      marginTop: 4,
      marginBottom: 10
    }
  }, btnGridEl('\uD83D\uDDD3\uFE0F', showAddAula ? 'Fechar' : 'Adicionar aula', showAddAula, function () {
    return setShowAddAula(function (v) {
      return !v;
    });
  }), showAddAula && /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px',
      marginBottom: 10,
      border: "1px solid ".concat(E.purple),
      gridColumn: '1 / -1'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.purple,
      fontWeight: 800,
      fontSize: 13,
      marginBottom: 10
    }
  }, "Nova aula \u2014 ", dias[dayIdx]), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 3
    }
  }, "In\xEDcio"), /*#__PURE__*/React.createElement("input", {
    type: "time",
    defaultValue: novaAula.hi,
    id: "novaaula-hi",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '7px 8px',
      color: E.text,
      fontSize: 16,
      outline: 'none',
      boxSizing: 'border-box'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 3
    }
  }, "Fim"), /*#__PURE__*/React.createElement("input", {
    type: "time",
    defaultValue: novaAula.hf,
    id: "novaaula-hf",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '7px 8px',
      color: E.text,
      fontSize: 16,
      outline: 'none',
      boxSizing: 'border-box'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 3
    }
  }, "Sala"), /*#__PURE__*/React.createElement("input", {
    defaultValue: novaAula.sala || '',
    id: "novaaula-sala",
    autoComplete: "off",
    placeholder: "Ex: 213",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '7px 8px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      boxSizing: 'border-box'
    }
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 4
    }
  }, "Disciplina"), /*#__PURE__*/React.createElement("select", {
    value: novaAula.livre ? 'livre' : novaAula.discId,
    onChange: function onChange(e) {
      var v = e.target.value;
      return setNovaAula(function (p) {
        return v === 'livre' ? _objectSpread(_objectSpread({}, p), {}, {
          livre: true
        }) : _objectSpread(_objectSpread({}, p), {}, {
          livre: false,
          discId: parseInt(v)
        });
      });
    },
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '8px 10px',
      color: E.text,
      fontSize: 13,
      outline: 'none'
    }
  }, /*#__PURE__*/React.createElement("option", {
    value: "livre"
  }, "\u23F8 Hora livre"), aluno.disciplinas.map(function (d) {
    return /*#__PURE__*/React.createElement("option", {
      key: d.id,
      value: d.id
    }, d.emoji, " ", d.nome);
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      setShowAddAula(false);
    },
    style: {
      flex: 1,
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 10,
      padding: '10px',
      color: E.muted,
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      var get = function get(k) {
        var el = document.getElementById('novaaula-' + k);
        return el ? el.value : '';
      };
      var hi = get('hi');
      var hf = get('hf');
      var sala = get('sala');
      if (!hi || !hf) return;
      setAluno(function (al) {
        var h = _objectSpread({}, al.horario);
        var d = _toConsumableArray(h[dayIdx] || []);
        d.push(_objectSpread(_objectSpread({}, novaAula), {}, {
          hi: hi,
          hf: hf,
          sala: sala
        }));
        d.sort(function (a, b) {
          return a.hi.localeCompare(b.hi);
        });
        return _objectSpread(_objectSpread({}, al), {}, {
          horario: _objectSpread(_objectSpread({}, h), {}, _defineProperty({}, dayIdx, d))
        });
      }, 'horario');
      ['hi', 'hf', 'sala'].forEach(function (k) {
        var el = document.getElementById('novaaula-' + k);
        if (el) el.value = '';
      });
      setNovaAula({
        discId: aluno.disciplinas[0] && aluno.disciplinas[0].id || 1,
        hi: '',
        hf: '',
        sala: '',
        livre: false
      });
      setShowAddAula(false);
    },
    style: {
      flex: 2,
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 10,
      padding: '10px',
      color: '#fff',
      fontSize: 13,
      fontWeight: 800,
      cursor: 'pointer'
    }
  }, "\u2713 Guardar"))), btnGridEl('\uD83D\uDCD8', showAddDisc ? 'Fechar' : 'Gerir disciplinas', showAddDisc, function () {
    return setShowAddDisc(function (v) {
      return !v;
    });
  }), showAddDisc && /*#__PURE__*/React.createElement(ECard, {
    style: {
      marginTop: 10,
      padding: '14px',
      gridColumn: '1 / -1',
      border: "1px solid ".concat(E.purple)
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.purple,
      fontWeight: 800,
      fontSize: 12,
      marginBottom: 8
    }
  }, "Disciplinas existentes"), aluno.disciplinas.map(function (d) {
    var isEd = editDiscId === d.id;
    return /*#__PURE__*/React.createElement("div", {
      key: d.id,
      style: {
        marginBottom: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 10px',
        background: E.surface2,
        borderRadius: 10,
        border: isEd ? "1px solid ".concat(d.cor) : "1px solid transparent"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: d.cor,
        flexShrink: 0
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14
      }
    }, d.emoji), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontSize: 12,
        fontWeight: 700,
        color: E.text
      }
    }, d.nome), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 10,
        color: E.muted
      }
    }, d.abr), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setEditDiscId(isEd ? null : d.id);
      },
      style: {
        background: isEd ? "".concat(d.cor, "22") : 'none',
        border: "1px solid ".concat(isEd ? d.cor : E.border),
        borderRadius: 7,
        padding: '4px 8px',
        color: isEd ? d.cor : E.muted,
        fontSize: 11,
        cursor: 'pointer'
      }
    }, isEd ? '✕' : '✏️')), isEd && /*#__PURE__*/React.createElement("div", {
      style: {
        background: E.surface,
        border: "1px solid ".concat(d.cor, "44"),
        borderRadius: 10,
        padding: '10px',
        marginTop: 4
      }
    }, [{
      l: 'Nome',
      k: 'nome',
      ph: 'Ex: Physik'
    }, {
      l: 'Abrev.',
      k: 'abr',
      ph: 'Ex: Ph'
    }, {
      l: 'Professor',
      k: 'prof',
      ph: 'Herr Müller'
    }, {
      l: 'Tel/Email',
      k: 'tel',
      ph: '032...'
    }].map(function (f) {
      return /*#__PURE__*/React.createElement("div", {
        key: f.k,
        style: {
          marginBottom: 6
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          color: E.muted,
          fontSize: 9,
          fontWeight: 700,
          textTransform: 'uppercase',
          marginBottom: 2
        }
      }, f.l), /*#__PURE__*/React.createElement("input", {
        defaultValue: d[f.k] || '',
        id: "disc-".concat(d.id, "-").concat(f.k),
        autoComplete: "off",
        placeholder: f.ph,
        style: {
          width: '100%',
          background: E.surface2,
          border: "1px solid ".concat(E.border),
          borderRadius: 8,
          padding: '6px 9px',
          color: E.text,
          fontSize: 12,
          outline: 'none',
          boxSizing: 'border-box'
        }
      }));
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 5,
        marginBottom: 8,
        flexWrap: 'wrap'
      }
    }, ['📝', '📐', '⚽', '🌍', '🌿', '⚗️', '🏛', '🗺', '🔧', '🎨', '🎵', '💻', '🏺', '📚', '🔬', '🎭', '✏️', '🧪'].map(function (e) {
      return /*#__PURE__*/React.createElement("button", {
        key: e,
        onClick: function onClick() {
          return setAluno(function (al) {
            return _objectSpread(_objectSpread({}, al), {}, {
              disciplinas: al.disciplinas.map(function (x) {
                return x.id === d.id ? _objectSpread(_objectSpread({}, x), {}, {
                  emoji: e
                }) : x;
              })
            });
          }, 'disciplinas');
        },
        style: {
          background: d.emoji === e ? "".concat(d.cor, "22") : 'transparent',
          border: "1px solid ".concat(d.emoji === e ? d.cor : 'transparent'),
          borderRadius: 6,
          padding: '3px',
          fontSize: 16,
          cursor: 'pointer'
        }
      }, e);
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 5,
        marginBottom: 8,
        flexWrap: 'wrap'
      }
    }, DISC_CORES.map(function (c) {
      return /*#__PURE__*/React.createElement("div", {
        key: c,
        onClick: function onClick() {
          return setAluno(function (al) {
            return _objectSpread(_objectSpread({}, al), {}, {
              disciplinas: al.disciplinas.map(function (x) {
                return x.id === d.id ? _objectSpread(_objectSpread({}, x), {}, {
                  cor: c
                }) : x;
              })
            });
          }, 'disciplinas');
        },
        style: {
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: c,
          cursor: 'pointer',
          border: d.cor === c ? '3px solid #fff' : '3px solid transparent'
        }
      });
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var get = function get(k) {
          var _document$getElementB1;
          return ((_document$getElementB1 = document.getElementById("disc-".concat(d.id, "-").concat(k))) === null || _document$getElementB1 === void 0 ? void 0 : _document$getElementB1.value) || '';
        };
        var getEl = function (k) { return document.getElementById("disc-".concat(d.id, "-").concat(k)); };
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            disciplinas: al.disciplinas.map(function (x) {
              return x.id === d.id ? _objectSpread(_objectSpread({}, x), {}, {
                nome: get('nome') || x.nome,
                abr: get('abr') || x.abr,
                prof: (function () { var e = getEl('prof'); return e ? e.value : x.prof; })(),
                tel: (function () { var e = getEl('tel'); return e ? e.value : x.tel; })()
              }) : x;
            })
          });
        }, 'disciplinas');
        setEditDiscId(null);
      },
      style: {
        flex: 2,
        background: "linear-gradient(135deg,".concat(d.cor, ",").concat(d.cor, "cc)"),
        border: 'none',
        borderRadius: 9,
        padding: '8px',
        color: '#fff',
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, "\u2713 Guardar"), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var discId = d.id;
        var aulasUsando = [];
        Object.keys(aluno.horario || {}).forEach(function (dia) {
          (aluno.horario[dia] || []).forEach(function (slot) {
            if (!slot.livre && slot.discId === discId) aulasUsando.push(slot);
          });
        });
        var tpcUsando = (aluno.tpc || []).filter(function (t) { return t.discId === discId; });
        var notasDaDisc = (aluno.notas && aluno.notas[discId]) || null;
        var numNotas = notasDaDisc ? Object.keys(notasDaDisc).reduce(function (acc, sem) { return acc + (notasDaDisc[sem] || []).length; }, 0) : 0;
        if (aulasUsando.length || tpcUsando.length || numNotas) {
          var partes = [];
          if (aulasUsando.length) partes.push(aulasUsando.length + (aulasUsando.length === 1 ? ' aula' : ' aulas'));
          if (tpcUsando.length) partes.push(tpcUsando.length + ' TPC');
          if (numNotas) partes.push(numNotas + (numNotas === 1 ? ' nota' : ' notas'));
          var frase = partes.length > 1 ? partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1] : partes[0];
          if (!window.confirm(frase + ' usam esta disciplina \u2014 apagar?')) return;
        }
        var domainsParaGravar = ['disciplinas'];
        if (aulasUsando.length) domainsParaGravar.push('horario');
        if (tpcUsando.length) domainsParaGravar.push('tpc');
        if (numNotas) domainsParaGravar.push('notas');
        // Testes (tipo==='teste') desta disciplina têm uma linha em
        // family_events (ver criarEventoTesteSeNaoExistir/apagarEventoTeste
        // acima) — se não forem limpos pelo mesmo caminho do 🗑 do TPC
        // (apagarEventoTeste), ficam órfãos no calendário da Família.
        var testesParaApagar = tpcUsando.map(function (t) { return t.id; });
        var novoAluno = (function () {
          var al = aluno;
          var novoHorario = {};
          Object.keys(al.horario || {}).forEach(function (dia) {
            novoHorario[dia] = (al.horario[dia] || []).map(function (slot) {
              return (!slot.livre && slot.discId === discId) ? _objectSpread(_objectSpread({}, slot), {}, { livre: true, discId: null }) : slot;
            });
          });
          var novasNotas = _objectSpread({}, al.notas || {});
          delete novasNotas[discId];
          return _objectSpread(_objectSpread({}, al), {}, {
            disciplinas: al.disciplinas.filter(function (x) {
              return x.id !== discId;
            }),
            horario: novoHorario,
            tpc: (al.tpc || []).filter(function (t) { return t.discId !== discId; }),
            notas: novasNotas
          });
        })();
        // Flush de uma edição pendente (debounce de 800ms) primeiro, para
        // não gravar por cima dela nem correr em paralelo com esta — depois
        // atualiza o state já com a disciplina removida e grava de imediato
        // (sem debounce, ação deliberada) só depois de o flush já ter
        // pedido a sua própria gravação.
        flushSaveAluno(alunoKey);
        setAlunosData(function (p) {
          return _objectSpread(_objectSpread({}, p), {}, _defineProperty({}, alunoKey, novoAluno));
        });
        saveAlunoSnapshot(alunoKey, novoAluno, domainsParaGravar, function (err) {
          if (err) {
            console.error('[escolar] apagar disciplina: gravação falhou, testes NÃO removidos do calendário da Família:', err);
            return; // gravação falhou — não apagar nada no calendário
          }
          testesParaApagar.forEach(function (tpcId) { apagarEventoTeste(tpcId); });
        });
        setEditDiscId(null);
      },
      style: {
        background: 'rgba(220,38,38,0.1)',
        border: '1px solid rgba(220,38,38,0.2)',
        borderRadius: 9,
        padding: '8px 10px',
        color: '#DC2626',
        fontSize: 12,
        cursor: 'pointer'
      }
    }, "\uD83D\uDDD1"))));
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 1,
      background: E.border,
      margin: '10px 0'
    }
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.purple,
      fontWeight: 800,
      fontSize: 12,
      marginBottom: 8
    }
  }, "Adicionar nova"), [{
    l: 'Nome',
    k: 'nome',
    ph: 'Ex: Physik'
  }, {
    l: 'Professor',
    k: 'prof',
    ph: 'Ex: Herr Müller'
  }, {
    l: 'Tel. / Email',
    k: 'tel',
    ph: '032... ou prof@schule.ch'
  }].map(function (f) {
    return /*#__PURE__*/React.createElement("div", {
      key: f.k,
      style: {
        marginBottom: 7
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 3
      }
    }, f.l), /*#__PURE__*/React.createElement("input", {
      defaultValue: novaDisc[f.k] || '',
      id: "novadisc-".concat(f.k),
      autoComplete: "off",
      placeholder: f.ph,
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '8px 11px',
        color: E.text,
        fontSize: 16,
        outline: 'none',
        boxSizing: 'border-box'
      }
    }));
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 5,
      marginBottom: 10,
      flexWrap: 'wrap'
    }
  }, DISC_CORES.map(function (c) {
    return /*#__PURE__*/React.createElement("div", {
      key: c,
      onClick: function onClick() {
        return setNovaDisc(function (p) {
          return _objectSpread(_objectSpread({}, p), {}, {
            cor: c
          });
        });
      },
      style: {
        width: 26,
        height: 26,
        borderRadius: '50%',
        background: c,
        cursor: 'pointer',
        border: novaDisc.cor === c ? '3px solid #fff' : '3px solid transparent'
      }
    });
  })), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      var get = function get(k) {
        var el = document.getElementById('novadisc-' + k);
        return el ? el.value : '';
      };
      var nome = get('nome').trim();
      if (!nome) return;
      var prof = get('prof');
      var tel = get('tel');
      var id = Date.now();
      setAluno(function (al) {
        return _objectSpread(_objectSpread({}, al), {}, {
          disciplinas: [].concat(_toConsumableArray(al.disciplinas), [{
            id: id,
            nome: nome,
            prof: prof,
            tel: tel,
            abr: nome.slice(0, 3),
            emoji: novaDisc.emoji || '📚',
            cor: novaDisc.cor || '#7C3AED'
          }])
        });
      }, 'disciplinas');
      ['nome', 'prof', 'tel'].forEach(function (k) {
        var el = document.getElementById('novadisc-' + k);
        if (el) el.value = '';
      });
      setNovaDisc({
        nome: '',
        prof: '',
        tel: '',
        emoji: '📚',
        cor: '#7C3AED'
      });
    },
    style: {
      width: '100%',
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 11,
      padding: '10px',
      color: '#fff',
      fontSize: 13,
      fontWeight: 800,
      cursor: 'pointer'
    }
  }, "✓ Adicionar disciplina")), btnGridEl('🏫', 'Responsável de turma', !!(respEditor && respEditor.key === alunoKey && respEditor.origem === 'grid'), function () {
    if (respEditor && respEditor.key === alunoKey && respEditor.origem === 'grid') {
      fecharResponsavel();
    } else {
      abrirResponsavel(alunoKey, 'grid');
    }
  }), respEditor && respEditor.key === alunoKey && respEditor.origem === 'grid' && /*#__PURE__*/React.createElement(ECard, {
    style: {
      marginTop: 10,
      padding: '14px',
      border: "1px solid ".concat(E.purple),
      gridColumn: '1 / -1'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.purple,
      fontWeight: 800,
      fontSize: 12,
      marginBottom: 8
    }
  }, "Responsável de turma"), respCampo('Klasse/turma', respForm.klasse, function (v) {
    return setRespForm(function (f) {
      return _objectSpread(_objectSpread({}, f), {}, { klasse: v });
    });
  }, 'Ex: SEK B'), respCampo('Nome do responsável', respForm.nome, function (v) {
    return setRespForm(function (f) {
      return _objectSpread(_objectSpread({}, f), {}, { nome: v });
    });
  }, 'Ex: Maria Exemplo'), respCampo('Telefone', respForm.tel, function (v) {
    return setRespForm(function (f) {
      return _objectSpread(_objectSpread({}, f), {}, { tel: v });
    });
  }, 'Ex: 032 000 00 00', 'tel'), respCampo('Email', respForm.email, function (v) {
    return setRespForm(function (f) {
      return _objectSpread(_objectSpread({}, f), {}, { email: v });
    });
  }, 'nome@escola.ch', 'email'), respCampo('Observação', respForm.obs, function (v) {
    return setRespForm(function (f) {
      return _objectSpread(_objectSpread({}, f), {}, { obs: v });
    });
  }, 'Ex: só recebe SMS'), respBotoes())))), !editorAlunoAberto && tab === 'cal' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return setCalMonth(function (m) {
        var d = new Date(m);
        d.setMonth(d.getMonth() - 1);
        return d;
      });
    },
    style: {
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      width: 32,
      height: 32,
      color: E.purple,
      fontSize: 18,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, "\u2039"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontWeight: 800,
      fontSize: 15,
      color: E.text
    }
  }, calMonth.toLocaleDateString('pt-PT', {
    month: 'long',
    year: 'numeric'
  }).replace(/^\w/, function (c) {
    return c.toUpperCase();
  })), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return setCalMonth(function (m) {
        var d = new Date(m);
        d.setMonth(d.getMonth() + 1);
        return d;
      });
    },
    style: {
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      width: 32,
      height: 32,
      color: E.purple,
      fontSize: 18,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, "\u203A")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: 2,
      marginBottom: 5
    }
  }, ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(function (d, i) {
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        textAlign: 'center',
        fontSize: 10,
        fontWeight: 700,
        color: E.muted,
        padding: '2px 0'
      }
    }, d);
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7,1fr)',
      gap: 2
    }
  }, Array.from({
    length: firstDow
  }).map(function (_, i) {
    return /*#__PURE__*/React.createElement("div", {
      key: 'e' + i
    });
  }), Array.from({
    length: daysInMo
  }).map(function (_, i) {
    var d = i + 1;
    var tpcs = getDayTPC(d);
    var shared = getDayShared(d);
    var eventosDia = getDayEventos(d);
    var _todayStr = new Date().toISOString().slice(0, 10);
    var isToday = "".concat(yr, "-").concat(String(mo + 1).padStart(2, '0'), "-").concat(String(d).padStart(2, '0')) === _todayStr;
    var isSel = selDay === d;
    var hasTPC = tpcs.length > 0;
    var hasShared = shared.length > 0;
    var hasEventos = eventosDia.length > 0;
    return /*#__PURE__*/React.createElement("div", {
      key: d,
      onClick: function onClick() {
        return setSelDay(isSel ? null : d);
      },
      title: hasEventos ? eventosDia.map(function (ev) { return ev.nome; }).join(', ') : undefined,
      style: {
        textAlign: 'center',
        padding: '4px 1px',
        borderRadius: 8,
        cursor: 'pointer',
        background: isSel ? E.purple : isToday ? "".concat(E.purple, "30") : hasEventos ? "".concat(E.green, "22") : 'transparent',
        border: hasTPC ? "1px solid ".concat(E.orange, "44") : hasShared ? "1px solid ".concat(E.gold, "33") : hasEventos ? "1px solid ".concat(E.green, "44") : '1px solid transparent',
        minHeight: 36,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: isSel || isToday ? 800 : 400,
        color: isSel ? '#fff' : isToday ? E.purple : E.text
      }
    }, d), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 1
      }
    }, hasTPC && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 4,
        height: 4,
        borderRadius: '50%',
        background: isSel ? '#fff' : E.orange
      }
    }), hasShared && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 4,
        height: 4,
        borderRadius: '50%',
        background: isSel ? '#fff' : E.gold
      }
    }), hasEventos && /*#__PURE__*/React.createElement("div", {
      style: {
        width: 4,
        height: 4,
        borderRadius: '50%',
        background: isSel ? '#fff' : E.green
      }
    })));
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      marginBottom: 10,
      padding: '8px 12px',
      background: E.surface,
      borderRadius: 10,
      border: "1px solid ".concat(E.border)
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: E.orange
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      color: E.muted
    }
  }, "TPC")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: E.gold
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      color: E.muted
    }
  }, "Dia livre")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: E.green
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 10,
      color: E.muted
    }
  }, "Evento"))), selDay && function () {
    var tpcs = getDayTPC(selDay);
    var shared = getDayShared(selDay);
    var eventosDia = getDayEventos(selDay);
    return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.6px',
        marginBottom: 8
      }
    }, selDay, " ", calMonth.toLocaleDateString('pt-PT', {
      month: 'long'
    })), tpcs.map(function (t, i) {
      var d = getDisc(t.discId);
      return /*#__PURE__*/React.createElement(ECard, {
        key: i,
        style: {
          padding: '12px 14px',
          marginBottom: 8,
          borderLeft: "3px solid ".concat(d.cor),
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 18
        }
      }, d.emoji), /*#__PURE__*/React.createElement("div", {
        style: {
          flex: 1
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 13,
          color: E.text
        }
      }, t.titulo), /*#__PURE__*/React.createElement("p", {
        style: {
          color: E.muted,
          fontSize: 11,
          marginTop: 1
        }
      }, d.nome)), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          setAluno(function (al) {
            return _objectSpread(_objectSpread({}, al), {}, {
              tpc: al.tpc.map(function (x) {
                return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, {
                  feito: !x.feito
                }) : x;
              })
            });
          }, 'tpc');
          sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { feito: !t.feito }));
        },
        style: {
          background: t.feito ? 'rgba(22,163,74,0.15)' : 'transparent',
          border: "1px solid ".concat(t.feito ? E.green : E.border),
          borderRadius: 8,
          padding: '5px 8px',
          color: t.feito ? E.green : E.muted,
          fontSize: 12,
          cursor: 'pointer',
          fontWeight: 700
        }
      }, t.feito ? '✓ Feito' : 'Fazer'));
    }), shared.map(function (s, i) {
      return /*#__PURE__*/React.createElement(ECard, {
        key: 's' + i,
        style: {
          padding: '10px 14px',
          marginBottom: 8,
          borderLeft: "3px solid ".concat(E.gold),
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 18
        }
      }, s.tipo === 'feriado' ? '🎌' : s.tipo === 'ferias' ? '🏖' : '✅'), /*#__PURE__*/React.createElement("p", {
        style: {
          fontWeight: 700,
          fontSize: 13,
          color: E.text
        }
      }, s.tipo === 'feriado' ? 'Feriado' : s.tipo === 'ferias' ? 'Férias' : 'Dia livre'));
    }), eventosDia.map(function (ev) {
      return /*#__PURE__*/React.createElement(EventoRow, {
        key: 'ev' + ev.id,
        evento: ev,
        isPast: false,
        onEdit: function onEdit() { return openEditEvento(ev); },
        onDelete: function onDelete() { return confirmDeleteEvento(ev); }
      });
    }), tpcs.length === 0 && shared.length === 0 && eventosDia.length === 0 && /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 13,
        textAlign: 'center',
        padding: '16px'
      }
    }, "Sem eventos neste dia"));
  }()), !editorAlunoAberto && tab === 'eventos' && /*#__PURE__*/React.createElement("div", {
    style: { padding: '0 14px' }
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }
  }, /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px' }
  }, "Eventos escolares"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      if (showAddEvento) {
        setShowAddEvento(false);
        setEditEventoId(null);
        setEventoErr('');
        setNovoEvento({ nome: '', dataInicio: '', dataFim: '', lucas: true, liam: true, nota: '' });
      } else {
        setEditEventoId(null);
        setEventoErr('');
        setNovoEvento({ nome: '', dataInicio: '', dataFim: '', lucas: true, liam: true, nota: '' });
        setShowAddEvento(true);
      }
    },
    style: {
      background: showAddEvento ? E.surface2 : "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: showAddEvento ? "1px solid ".concat(E.border) : 'none',
      borderRadius: 10,
      padding: '7px 12px',
      color: showAddEvento ? E.muted : '#fff',
      fontSize: 12,
      fontWeight: 800,
      cursor: 'pointer'
    }
  }, showAddEvento ? '✕ Fechar' : '＋ Adicionar')), showAddEvento && /*#__PURE__*/React.createElement(ECard, {
    style: { padding: '14px', marginBottom: 12, border: "1px solid ".concat(E.gold) }
  }, /*#__PURE__*/React.createElement("p", {
    style: { color: E.gold, fontWeight: 800, fontSize: 13, marginBottom: 10 }
  }, editEventoId ? 'Editar evento' : 'Novo evento'), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }
  }, "Nome"), /*#__PURE__*/React.createElement("input", {
    value: novoEvento.nome,
    onChange: function onChange(e) {
      var val = e.target.value;
      setNovoEvento(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, { nome: val }); });
    },
    autoComplete: "off",
    placeholder: "Ex: Projektwoche, Kantonallehrertag",
    style: {
      width: '100%', background: E.surface2, border: "1px solid ".concat(E.border), borderRadius: 9,
      padding: '9px 11px', color: E.text, fontSize: 16, outline: 'none', marginBottom: 8, boxSizing: 'border-box'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 8, marginBottom: 8 }
  }, /*#__PURE__*/React.createElement("div", {
    style: { flex: 1 }
  }, /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }
  }, "De"), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: novoEvento.dataInicio,
    onChange: function onChange(e) {
      var val = e.target.value;
      setNovoEvento(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, { dataInicio: val }); });
    },
    style: {
      width: '100%', background: E.surface2, border: "1px solid ".concat(E.border), borderRadius: 9,
      padding: '9px 11px', color: E.text, fontSize: 14, outline: 'none', boxSizing: 'border-box'
    }
  })), /*#__PURE__*/React.createElement("div", {
    style: { flex: 1 }
  }, /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }
  }, "Até (opcional)"), /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: novoEvento.dataFim,
    placeholder: "vazio = 1 dia só",
    onChange: function onChange(e) {
      var val = e.target.value;
      setNovoEvento(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, { dataFim: val }); });
    },
    style: {
      width: '100%', background: E.surface2, border: "1px solid ".concat(E.border), borderRadius: 9,
      padding: '9px 11px', color: E.text, fontSize: 14, outline: 'none', boxSizing: 'border-box'
    }
  }))), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }
  }, "Para quem"), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 6, marginBottom: 8 }
  }, [{ k: 'lucas', l: '👦 Lucas' }, { k: 'liam', l: '👦 Liam' }].map(function (opt) {
    return /*#__PURE__*/React.createElement("button", {
      key: opt.k,
      onClick: function onClick() {
        setNovoEvento(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, opt.k, !prev[opt.k])); });
      },
      style: {
        flex: 1,
        background: novoEvento[opt.k] ? "".concat(E.purple, "18") : E.surface2,
        border: "1px solid ".concat(novoEvento[opt.k] ? E.purple : E.border),
        borderRadius: 10,
        padding: '8px',
        color: novoEvento[opt.k] ? E.purple : E.muted,
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, opt.l);
  })), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }
  }, "Nota (opcional)"), /*#__PURE__*/React.createElement("input", {
    value: novoEvento.nota,
    onChange: function onChange(e) {
      var val = e.target.value;
      setNovoEvento(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, { nota: val }); });
    },
    autoComplete: "off",
    placeholder: "Ex: levar lanche, sem aulas normais",
    style: {
      width: '100%', background: E.surface2, border: "1px solid ".concat(E.border), borderRadius: 9,
      padding: '9px 11px', color: E.text, fontSize: 16, outline: 'none', marginBottom: 8, boxSizing: 'border-box'
    }
  }), eventoErr && /*#__PURE__*/React.createElement("p", {
    style: { color: E.red, fontSize: 12, fontWeight: 700, marginBottom: 8 }
  }, "⚠ ", eventoErr), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 8 }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      setShowAddEvento(false);
      setEditEventoId(null);
      setEventoErr('');
      setNovoEvento({ nome: '', dataInicio: '', dataFim: '', lucas: true, liam: true, nota: '' });
    },
    style: {
      flex: 1, background: E.surface2, border: "1px solid ".concat(E.border), borderRadius: 10,
      padding: '10px', color: E.muted, fontSize: 13, fontWeight: 700, cursor: 'pointer'
    }
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      var nome = (novoEvento.nome || '').trim();
      if (!nome) { setEventoErr('Falta o nome do evento'); return; }
      if (!novoEvento.dataInicio) { setEventoErr('Falta a data de início'); return; }
      if (!novoEvento.lucas && !novoEvento.liam) { setEventoErr('Escolhe pelo menos um aluno'); return; }
      if (novoEvento.dataFim && novoEvento.dataFim < novoEvento.dataInicio) { setEventoErr('A data de fim não pode ser antes da data de início'); return; }
      var id = editEventoId || Date.now();
      saveEvento(id, novoEvento);
      setShowAddEvento(false);
      setEditEventoId(null);
      setEventoErr('');
      setNovoEvento({ nome: '', dataInicio: '', dataFim: '', lucas: true, liam: true, nota: '' });
    },
    style: {
      flex: 2, background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"), border: 'none',
      borderRadius: 10, padding: '10px', color: '#fff', fontSize: 13, fontWeight: 800, cursor: 'pointer'
    }
  }, "✓ Guardar"))), eventosDoAluno.length === 0 && !showAddEvento && /*#__PURE__*/React.createElement(ECard, {
    style: { padding: '24px', textAlign: 'center' }
  }, /*#__PURE__*/React.createElement("span", {
    style: { fontSize: 32 }
  }, "📢"), /*#__PURE__*/React.createElement("p", {
    style: { color: E.muted, fontSize: 13, marginTop: 8 }
  }, "Sem eventos escolares marcados")), eventosDoAluno.map(function (ev) {
    // data LOCAL (não UTC): o evento passa a "passado" à meia-noite da Suíça
    var _dEv = new Date();
    var _todayStrEv = _dEv.getFullYear() + '-' + String(_dEv.getMonth() + 1).padStart(2, '0') + '-' + String(_dEv.getDate()).padStart(2, '0');
    var isPast = (ev.dataFim || ev.dataInicio) < _todayStrEv;
    return /*#__PURE__*/React.createElement(EventoRow, {
      key: ev.id,
      evento: ev,
      isPast: isPast,
      onEdit: function onEdit() { return openEditEvento(ev); },
      onDelete: function onDelete() { return confirmDeleteEvento(ev); }
    });
  })), !editorAlunoAberto && tab === 'tpc' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.6px'
    }
  }, tpcPendentes, " pendente(s) \xB7 ", aluno.tpc.filter(function (t) {
    return t.feito;
  }).length, " feito(s)"), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 8 }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      // Abre já com o tipo certo; se já está aberto nesse tipo, fecha.
      if (showAddTPC && novaTPC.tipo === 'teste') { setShowAddTPC(false); return; }
      setNovaTPC(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, { tipo: 'teste' });
      });
      setShowAddTPC(true);
    },
    style: {
      background: "linear-gradient(135deg,".concat(E.orange, ",#FB923C)"),
      border: 'none',
      borderRadius: 10,
      padding: '6px 14px',
      color: '#1A0A00',
      fontSize: 12,
      fontWeight: 900,
      cursor: 'pointer',
      opacity: showAddTPC && novaTPC.tipo !== 'teste' ? 0.4 : 1,
      outline: showAddTPC && novaTPC.tipo === 'teste' ? '2px solid #fff' : 'none',
      outlineOffset: 2
    }
  }, "\uFF0B Teste"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      // Abre já com o tipo certo; se já está aberto nesse tipo, fecha.
      if (showAddTPC && novaTPC.tipo === 'tpc') { setShowAddTPC(false); return; }
      setNovaTPC(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, { tipo: 'tpc' });
      });
      setShowAddTPC(true);
    },
    style: {
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 10,
      padding: '6px 14px',
      color: '#fff',
      fontSize: 12,
      fontWeight: 900,
      cursor: 'pointer',
      opacity: showAddTPC && novaTPC.tipo !== 'tpc' ? 0.4 : 1,
      outline: showAddTPC && novaTPC.tipo === 'tpc' ? '2px solid #fff' : 'none',
      outlineOffset: 2
    }
  }, "\uFF0B TPC"))), showAddTPC && /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px',
      marginBottom: 12,
      border: "2px solid ".concat(novaTPC.tipo === 'teste' ? E.orange : E.purple)
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: novaTPC.tipo === 'teste' ? E.orange : E.purpleL,
      fontWeight: 900,
      fontSize: 17,
      marginBottom: 10
    }
  }, novaTPC.tipo === 'teste' ? "\uD83D\uDCDA NOVO TESTE / EXAME" : "\uD83D\uDCDD NOVO TPC"), /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', gap: 6, marginBottom: 10 }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return setNovaTPC(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, { tipo: 'tpc' });
      });
    },
    style: {
      flex: 1,
      background: novaTPC.tipo === 'tpc' ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : E.surface2,
      border: "1px solid ".concat(novaTPC.tipo === 'tpc' ? E.purpleL : E.border),
      borderRadius: 10,
      padding: '8px',
      color: novaTPC.tipo === 'tpc' ? '#fff' : E.muted,
      fontSize: 12,
      fontWeight: novaTPC.tipo === 'tpc' ? 900 : 700,
      opacity: novaTPC.tipo === 'tpc' ? 1 : 0.7,
      cursor: 'pointer'
    }
  }, "\uD83D\uDCDD TPC"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return setNovaTPC(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, { tipo: 'teste' });
      });
    },
    style: {
      flex: 1,
      background: novaTPC.tipo === 'teste' ? "linear-gradient(135deg,".concat(E.orange, ",#FB923C)") : E.surface2,
      border: "1px solid ".concat(novaTPC.tipo === 'teste' ? E.orange : E.border),
      borderRadius: 10,
      padding: '8px',
      color: novaTPC.tipo === 'teste' ? '#1A0A00' : E.muted,
      fontSize: 12,
      fontWeight: novaTPC.tipo === 'teste' ? 900 : 700,
      opacity: novaTPC.tipo === 'teste' ? 1 : 0.7,
      cursor: 'pointer'
    }
  }, "\uD83D\uDCDA Teste/Exame")), /*#__PURE__*/React.createElement("p", {
    style: { fontSize: 10, color: E.muted, marginBottom: 10 }
  }, novaTpcPrec === 'dia' ? "Vai aparecer no calend\xE1rio da Fam\xEDlia Carvalho" + ' (fica riscado quando marcares Feito)' : "Sem dia exato n\xE3o aparece no calend\xE1rio da Fam\xEDlia (fica s\xF3 na Vida Escolar)"), /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 4
    }
  }, "Disciplina"), /*#__PURE__*/React.createElement("select", {
    value: novaTPC.discId,
    onChange: function onChange(e) {
      return setNovaTPC(function (p) {
        return _objectSpread(_objectSpread({}, p), {}, {
          discId: parseInt(e.target.value)
        });
      });
    },
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '9px 11px',
      color: E.text,
      fontSize: 13,
      outline: 'none',
      marginBottom: 8
    }
  }, aluno.disciplinas.map(function (d) {
    return /*#__PURE__*/React.createElement("option", {
      key: d.id,
      value: d.id
    }, d.emoji, " ", d.nome);
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 4
    }
  }, "Descri\xE7\xE3o"), /*#__PURE__*/React.createElement("input", {
    value: novaTPC.titulo || '',
    onChange: function onChange(e) {
      var val = e.target.value;
      setNovaTPC(function (prev) {
        return _objectSpread(_objectSpread({}, prev), {}, { titulo: val });
      });
    },
    id: "novatpc-titulo",
    list: "novatpc-titulo-sugestoes",
    autoComplete: "off",
    placeholder: "Ex: Seite 42-44",
    style: {
      width: '100%',
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 9,
      padding: '9px 11px',
      color: E.text,
      fontSize: 16,
      outline: 'none',
      marginBottom: 8,
      boxSizing: 'border-box'
    }
  }), /*#__PURE__*/React.createElement("datalist", {
    id: "novatpc-titulo-sugestoes"
  }, Array.from(new Set(aluno.tpc.filter(function (t) {
    return t.discId === novaTPC.discId && t.titulo;
  }).map(function (t) {
    return t.titulo;
  }))).map(function (s, i) {
    return /*#__PURE__*/React.createElement("option", {
      key: i,
      value: s
    });
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      marginBottom: 4
    }
  }, "Para quando"), /*#__PURE__*/React.createElement(EscolarDataFlex, {
    prec: novaTpcPrec,
    setPrec: setNovaTpcPrec,
    value: novaTPC.data || '',
    setValue: function setValue(val) {
      setNovaTPC(function (prev) {
        return _objectSpread(_objectSpread({}, prev), {}, { data: val });
      });
    },
    idBase: "novatpc-data"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return setShowAddTPC(false);
    },
    style: {
      flex: 1,
      background: E.surface2,
      border: "1px solid ".concat(E.border),
      borderRadius: 10,
      padding: '10px',
      color: E.muted,
      fontSize: 13,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "Cancelar"), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      var _aluno$disciplinas$;
      var titulo = (novaTPC.titulo || '').trim();
      var data = novaTPC.data || '';
      if (!titulo) {
        addEscolarToast('⚠️ Falta a descrição');
        return;
      }
      if (!escolarDataValida(novaTpcPrec, data)) {
        addEscolarToast('⚠️ Data incompleta: escolhe o dia, a semana, o mês ou o semestre (ou "Sem data")');
        return;
      }
      var novoId = Date.now();
      var tpcRow = _objectSpread(_objectSpread({}, novaTPC), {}, {
        titulo: titulo,
        data: data
      });
      setAluno(function (al) {
        return _objectSpread(_objectSpread({}, al), {}, {
          tpc: [].concat(_toConsumableArray(al.tpc), [_objectSpread({
            id: novoId
          }, tpcRow)])
        });
      }, 'tpc');
      if (tpcRow.tipo === 'teste' && window.supabaseClient && escolarPrec(data) !== 'dia') {
        // Sem dia exato: não há evento na Família, só o aviso ao Patricio.
        var discSd = aluno.disciplinas.find(function (d) {
          return d.id === tpcRow.discId;
        });
        sendEscolarPushToPatricio('📚 Novo teste: ' + aluno.nome + ' — ' + ((discSd && discSd.nome) || 'Escola') + ' — ' + fmtDataEscolar(data), titulo || 'Novo teste registado');
      } else if (window.supabaseClient && escolarPrec(data) === 'dia') {
        // Dia exato: evento na Família (teste laranja, TPC roxo).
        sincEventoEscolar(_objectSpread(_objectSpread({}, tpcRow), {}, { id: novoId }));
        if (tpcRow.tipo === 'teste') {
          var discNt = aluno.disciplinas.find(function (d) {
            return d.id === tpcRow.discId;
          });
          sendEscolarPushToPatricio('📚 Novo teste: ' + aluno.nome + ' — ' + ((discNt && discNt.nome) || 'Escola') + ' — ' + fmtDataEscolar(data), titulo || 'Novo teste registado');
        }
      }
      setNovaTPC({
        discId: ((_aluno$disciplinas$ = aluno.disciplinas[0]) === null || _aluno$disciplinas$ === void 0 ? void 0 : _aluno$disciplinas$.id) || 1,
        titulo: '',
        data: '',
        feito: false,
        tipo: 'tpc'
      });
      setNovaTpcPrec('dia');
      setShowAddTPC(false);
    },
    style: {
      flex: 2,
      background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
      border: 'none',
      borderRadius: 10,
      padding: '10px',
      color: '#fff',
      fontSize: 13,
      fontWeight: 800,
      cursor: 'pointer'
    }
  }, "\u2713 Guardar"))), aluno.tpc.filter(function (t) {
    return !t.feito;
  }).sort(function (a, b) {
    return escolarSortKey(a.data).localeCompare(escolarSortKey(b.data));
  }).map(function (t) {
    var d = getDisc(t.discId);
    var overdue = escolarPrec(t.data) === 'dia' && t.data < '2026-06-15';
    var isEdTpc = editTpcId === t.id;
    return /*#__PURE__*/React.createElement(ECard, {
      key: t.id,
      style: {
        marginBottom: 8,
        borderLeft: "3px solid ".concat(overdue ? E.red : d.cor)
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 20
      }
    }, d.emoji), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: '1 1 150px',
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 14,
        color: E.text
      }
    }, t.titulo), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 11,
        marginTop: 1
      }
    }, d.nome, " \xB7 \uD83D\uDCC5 ".concat(escolarFmtData(t.data))), overdue && /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.red,
        fontSize: 10,
        fontWeight: 700,
        marginTop: 2
      }
    }, "\u26A0 Em atraso!")), /*#__PURE__*/React.createElement("div", {
      // Botões juntos: no telemóvel passam para uma 2.ª linha, alinhados à direita.
      style: { display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 'auto' }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        // Um toque muda TPC <-> Teste. Mesma lógica dos botões do ✏️.
        var passaATeste = t.tipo !== 'teste';
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, { tipo: passaATeste ? 'teste' : 'tpc' }) : x;
            })
          });
        }, 'tpc');
        if (passaATeste) criarEventoTesteSeNaoExistir(t);else sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { tipo: 'tpc' }));
        addEscolarToast(passaATeste ? '\uD83D\uDCDA Passou a Teste: ' + t.titulo : '\uD83D\uDCDD Passou a TPC: ' + t.titulo);
      },
      title: t.tipo === 'teste' ? 'Tocar para mudar para TPC' : 'Tocar para mudar para Teste',
      style: {
        flexShrink: 0,
        whiteSpace: 'nowrap',
        background: t.tipo === 'teste' ? "".concat(E.orange, "30") : "".concat(E.purple, "22"),
        border: "1px solid ".concat(t.tipo === 'teste' ? E.orange : E.purple),
        borderRadius: 6,
        padding: '4px 9px',
        color: t.tipo === 'teste' ? E.orange : E.purpleL,
        fontSize: 11,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, t.tipo === 'teste' ? '\uD83D\uDCDA Teste' : '\uD83D\uDCDD TPC'), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, {
                feito: true
              }) : x;
            })
          });
        }, 'tpc');
        sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { feito: true }));
      },
      style: {
        background: "".concat(E.green, "22"),
        border: "1px solid ".concat(E.green, "44"),
        borderRadius: 10,
        padding: '7px 12px',
        color: E.green,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        cursor: 'pointer'
      }
    }, "Feito \u2713"), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setEditTpcTitulo(isEdTpc ? '' : t.titulo);
        setEditTpcData(isEdTpc ? '' : t.data);
        setEditTpcPrec(escolarPrec(t.data) === 'sem' ? (t.data ? 'sem' : 'sem') : escolarPrec(t.data));
        return setEditTpcId(isEdTpc ? null : t.id);
      },
      style: {
        background: isEdTpc ? "".concat(E.purple, "22") : 'none',
        border: "1px solid ".concat(isEdTpc ? E.purple : E.border),
        borderRadius: 8,
        padding: '6px 8px',
        color: isEdTpc ? E.purple : E.muted,
        fontSize: 12,
        cursor: 'pointer'
      }
    }, isEdTpc ? '✕' : '✏️'), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var eraTeste = t.tipo === 'teste';
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.filter(function (x) {
              return x.id !== t.id;
            })
          });
        }, 'tpc');
        setEditTpcId(null);
        if (eraTeste) {
          var discDel = aluno.disciplinas.find(function (d) {
            return d.id === t.discId;
          });
          var nomeDiscDel = (discDel && discDel.nome) || 'Escola';
          sendEscolarPushToPatricio(
            '🗑️ Teste apagado: ' + aluno.nome + ' — ' + nomeDiscDel + ' — ' + fmtDataEscolar(t.data),
            t.titulo || 'Teste removido'
          );
        }
        apagarEventoTeste(t.id);
      },
      style: {
        background: 'rgba(220,38,38,0.1)',
        border: '1px solid rgba(220,38,38,0.2)',
        borderRadius: 8,
        padding: '6px 9px',
        color: '#DC2626',
        fontSize: 12,
        cursor: 'pointer'
      }
    }, "\uD83D\uDDD1"))), isEdTpc && /*#__PURE__*/React.createElement("div", {
      style: {
        borderTop: "1px solid ".concat(E.border),
        padding: '10px 14px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: { display: 'flex', gap: 6, marginBottom: 10 }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var eraTeste = t.tipo === 'teste';
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, { tipo: 'tpc' }) : x;
            })
          });
        }, 'tpc');
        if (eraTeste) sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { tipo: 'tpc' }));
      },
      style: {
        flex: 1,
        background: t.tipo !== 'teste' ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : E.surface2,
        border: "1px solid ".concat(t.tipo !== 'teste' ? E.purpleL : E.border),
        borderRadius: 8,
        padding: '7px',
        color: t.tipo !== 'teste' ? '#fff' : E.muted,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, "\uD83D\uDCDD TPC"), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var eraTpc = t.tipo !== 'teste';
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, { tipo: 'teste' }) : x;
            })
          });
        }, 'tpc');
        if (eraTpc) criarEventoTesteSeNaoExistir(t);
      },
      style: {
        flex: 1,
        background: t.tipo === 'teste' ? "linear-gradient(135deg,".concat(E.orange, ",#FB923C)") : E.surface2,
        border: "1px solid ".concat(t.tipo === 'teste' ? E.orange : E.border),
        borderRadius: 8,
        padding: '7px',
        color: t.tipo === 'teste' ? '#1A0A00' : E.muted,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, "\uD83D\uDCDA Teste/Exame")), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 4
      }
    }, "Disciplina"), /*#__PURE__*/React.createElement("select", {
      defaultValue: t.discId,
      id: "tpc-disc-".concat(t.id),
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '8px 10px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        marginBottom: 8
      }
    }, aluno.disciplinas.map(function (dd) {
      return /*#__PURE__*/React.createElement("option", {
        key: dd.id,
        value: dd.id
      }, dd.emoji, " ", dd.nome);
    })), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 4
      }
    }, "Descri\xE7\xE3o"), /*#__PURE__*/React.createElement("input", {
      value: editTpcTitulo,
      onChange: function onChange(e) {
        var val = e.target.value;
        setEditTpcTitulo(val);
      },
      id: "tpc-titulo-".concat(t.id),
      autoComplete: "off",
      style: {
        width: '100%',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '8px 11px',
        color: E.text,
        fontSize: 13,
        outline: 'none',
        marginBottom: 8,
        boxSizing: 'border-box'
      }
    }), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        marginBottom: 4
      }
    }, "Para quando"), /*#__PURE__*/React.createElement(EscolarDataFlex, {
      prec: editTpcPrec,
      setPrec: setEditTpcPrec,
      value: editTpcData || '',
      setValue: setEditTpcData,
      idBase: "tpc-data-".concat(t.id)
    }), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var _document$getElementBT, _document$getElementBT2, _document$getElementBT3;
        var discId = parseInt(((_document$getElementBT = document.getElementById("tpc-disc-".concat(t.id))) === null || _document$getElementBT === void 0 ? void 0 : _document$getElementBT.value) || t.discId);
        var titulo = editTpcTitulo || t.titulo;
        var data = editTpcData || '';
        if (!escolarDataValida(editTpcPrec, data)) {
          addEscolarToast('⚠️ Data incompleta: escolhe o dia, a semana, o mês ou o semestre (ou "Sem data")');
          return;
        }
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, {
                discId: discId,
                titulo: titulo,
                data: data
              }) : x;
            })
          });
        }, 'tpc');
        setEditTpcId(null);
        if (t.tipo === 'teste') {
          var discEd = aluno.disciplinas.find(function (d) {
            return d.id === discId;
          });
          var nomeDiscEd = (discEd && discEd.nome) || 'Escola';
          sendEscolarPushToPatricio(
            '\u270f\ufe0f Teste editado: ' + aluno.nome + ' \u2014 ' + nomeDiscEd + ' \u2014 ' + fmtDataEscolar(data),
            titulo || 'Teste atualizado'
          );
        }
        sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { discId: discId, titulo: titulo, data: data }));
      },
      style: {
        width: '100%',
        background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
        border: 'none',
        borderRadius: 9,
        padding: '9px',
        color: '#fff',
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, "\u2713 Guardar altera\xE7\xF5es")));
  }), aluno.tpc.some(function (t) {

    return t.feito;
  }) && /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.6px',
      marginBottom: 8
    }
  }, "\u2705 Conclu\xEDdos"), escolarGruposConcluidos(aluno.tpc.filter(function (t) {
    return t.feito;
  })).map(function (g) {
    var hojeMesConc = escolarISO(new Date()).slice(0, 7);
    var abertoConc = concluidosAbertos[g.key] !== undefined ? concluidosAbertos[g.key] : g.key === hojeMesConc;
    return /*#__PURE__*/React.createElement("div", {
      key: g.key,
      style: { marginBottom: 8 }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setConcluidosAbertos(function (prev) {
          var nx = _objectSpread({}, prev);
          nx[g.key] = !abertoConc;
          return nx;
        });
      },
      style: {
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 10,
        padding: '10px 14px',
        marginBottom: 7,
        color: E.text,
        fontSize: 13,
        fontWeight: 800,
        cursor: 'pointer',
        textTransform: 'capitalize'
      }
    }, /*#__PURE__*/React.createElement("span", null, '\uD83D\uDCC5 ' + g.label), /*#__PURE__*/React.createElement("span", {
      style: { color: E.muted, fontSize: 12, fontWeight: 700 }
    }, g.itens.length + ' ' + (abertoConc ? '\u25BE' : '\u25B8'))), abertoConc && g.itens.map(function (t) {
    var d = getDisc(t.discId);
    return /*#__PURE__*/React.createElement(ECard, {
      key: t.id,
      style: {
        marginBottom: 7,
        opacity: 0.6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18
      }
    }, d.emoji), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 700,
        fontSize: 13,
        color: E.muted,
        textDecoration: 'line-through'
      }
    }, t.titulo), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 11
      }
    }, (t.tipo === 'teste' ? '\uD83D\uDCDA Teste' : '\uD83D\uDCDD TPC') + ' \xB7 ' + d.nome + ' \xB7 \uD83D\uDCC5 ' + escolarFmtData(t.data))), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.map(function (x) {
              return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, { feito: false }) : x;
            })
          });
        }, 'tpc');
        sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { feito: false }));
        addEscolarToast('\u21A9 Desfeito: ' + (t.titulo || 'Teste'));
      },
      title: "Desfazer (ainda n\xE3o foi feito)",
      style: {
        background: 'none',
        border: "1px solid ".concat(E.border),
        borderRadius: 8,
        padding: '6px 9px',
        color: E.muted,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: 'nowrap',
        cursor: 'pointer'
      }
    }, "\u21A9 Desfazer"), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setAluno(function (al) {
          return _objectSpread(_objectSpread({}, al), {}, {
            tpc: al.tpc.filter(function (x) {
              return x.id !== t.id;
            })
          });
        }, 'tpc');
        // Apagar um item concluído também o tira do calendário da Família.
        apagarEventoTeste(t.id);
      },
      style: {
        background: 'none',
        border: 'none',
        color: E.muted,
        fontSize: 16,
        cursor: 'pointer'
      }
    }, "\uD83D\uDDD1")));
  }));
  }))), !editorAlunoAberto && tab === 'importante' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.6px',
      marginBottom: 12
    }
  }, "\uD83D\uDCCC Testes e coisas importantes"), (function () {
    var testesImportantes = aluno.tpc.filter(function (t) {
      return t.tipo === 'teste';
    }).sort(function (a, b) {
      return escolarSortKey(a.data).localeCompare(escolarSortKey(b.data));
    });
    if (testesImportantes.length === 0) {
      return /*#__PURE__*/React.createElement(ECard, {
        style: { padding: '24px', textAlign: 'center' }
      }, /*#__PURE__*/React.createElement("span", {
        style: { fontSize: 32 }
      }, "\uD83D\uDCCC"), /*#__PURE__*/React.createElement("p", {
        style: { color: E.muted, fontSize: 13, marginTop: 8 }
      }, "Nada importante marcado"), /*#__PURE__*/React.createElement("p", {
        style: { color: E.muted, fontSize: 11, marginTop: 4 }
      }, "Cria um \"Teste/Exame\" no separador TPC e aparece aqui"));
    }
    // "Hoje" a s\u00E9rio (n\u00E3o o cutoff fixo '2026-06-15' usado s\u00F3 para o aviso
    // "J\u00E1 passou" dentro do cart\u00E3o, que j\u00E1 existia e n\u00E3o foi tocado) \u2014
    // s\u00F3 para separar Pr\u00F3ximos/Passados, como pedido.
    var hojeImportante = new Date().toISOString().slice(0, 10);
    var proximosTestes = [];
    var passadosTestes = [];
    testesImportantes.forEach(function (t) {
      if (escolarJaPassou(t.data, hojeImportante)) passadosTestes.push(t);else proximosTestes.push(t);
    });
    // As notas n\u00E3o ficam ligadas a um teste espec\u00EDfico (al.notas \u00E9 s\u00F3 por
    // disciplina + semestre, sem id de teste nem data) \u2014 por isso o aviso
    // n\u00E3o pode dizer "sem nota" (n\u00E3o h\u00E1 forma de saber). Diz s\u00F3 o que os
    // dados de facto garantem: quantos testes passados ainda n\u00E3o foram
    // marcados Feito.
    var passadosPorMarcar = passadosTestes.filter(function (t) {
      return !t.feito;
    }).length;
    var renderTesteImportante = function renderTesteImportante(t) {
      var d = getDisc(t.discId);
      var overdue = escolarPrec(t.data) === 'dia' && t.data < '2026-06-15' && !t.feito;
      return /*#__PURE__*/React.createElement(ECard, {
        key: t.id,
        style: {
          marginBottom: 8,
          borderLeft: "3px solid ".concat(overdue ? E.red : E.purple),
          opacity: t.feito ? 0.5 : 1
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: { fontSize: 22 }
      }, "\uD83D\uDCDA"), /*#__PURE__*/React.createElement("div", {
        style: { flex: 1 }
      }, /*#__PURE__*/React.createElement("p", {
        style: { fontWeight: 700, fontSize: 14, color: E.text }
      }, t.titulo || 'Teste'), /*#__PURE__*/React.createElement("p", {
        style: { color: E.muted, fontSize: 11, marginTop: 1 }
      }, d.emoji, " ", d.nome, " \xB7 \uD83D\uDCC5 ".concat(escolarFmtData(t.data))), overdue && /*#__PURE__*/React.createElement("p", {
        style: { color: E.red, fontSize: 10, fontWeight: 700, marginTop: 2 }
      }, "\u26A0 J\xE1 passou")), !t.feito && /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          setAluno(function (al) {
            return _objectSpread(_objectSpread({}, al), {}, {
              tpc: al.tpc.map(function (x) {
                return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, {
                  feito: true
                }) : x;
              })
            });
          }, 'tpc');
          sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { feito: true }));
        },
        style: {
          background: "".concat(E.green, "22"),
          border: "1px solid ".concat(E.green, "44"),
          borderRadius: 10,
          padding: '7px 12px',
          color: E.green,
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer'
        }
      }, "Feito \u2713"), t.feito && /*#__PURE__*/React.createElement("div", {
        style: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }
      }, /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          setAluno(function (al) {
            return _objectSpread(_objectSpread({}, al), {}, {
              tpc: al.tpc.map(function (x) {
                return x.id === t.id ? _objectSpread(_objectSpread({}, x), {}, { feito: false }) : x;
              })
            });
          }, 'tpc');
          sincEventoEscolar(_objectSpread(_objectSpread({}, t), {}, { feito: false }));
          addEscolarToast('\u21A9 Desfeito: ' + (t.titulo || 'Teste'));
        },
        title: "Desfazer (ainda n\xE3o foi feito)",
        style: {
          background: 'none',
          border: "1px solid ".concat(E.border),
          borderRadius: 8,
          padding: '6px 9px',
          color: E.muted,
          fontSize: 12,
          fontWeight: 700,
          whiteSpace: 'nowrap',
          cursor: 'pointer'
        }
      }, "\u21A9 Desfazer"), /*#__PURE__*/React.createElement("input", {
        type: "text",
        inputMode: "decimal",
        value: notaInputs[t.id] || '',
        onChange: function onChange(e) {
          // Ver comentario no campo "+ Nota": type="number" apagava o valor
          // quando se escrevia virgula ou ponto.
          var val = e.target.value.replace(/[^0-9.,]/g, '');
          setNotaInputs(function (prev) {
            return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, t.id, val));
          });
        },
        id: "nota-teste-".concat(t.id),
        placeholder: "Nota",
        style: {
          width: 56,
          background: E.surface2,
          border: "1px solid ".concat(E.border),
          borderRadius: 8,
          padding: '6px 7px',
          color: E.text,
          fontSize: 13,
          outline: 'none',
          textAlign: 'center'
        }
      }), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          var v = parseFloat(String(notaInputs[t.id] || '').replace(',', '.'));
          if (!v && v !== 0) return;
          // A nota fica no semestre do próprio teste (ago–jan = 1, fev–jul = 2);
          // sem data utilizável, usa o semestre que está aberto no ecrã.
          var semNota = escolarSemestreNum(t.data) || semestre;
          setAluno(function (al) {
            var _al$notas$t$discId;
            return _objectSpread(_objectSpread({}, al), {}, {
              notas: _objectSpread(_objectSpread({}, al.notas), {}, _defineProperty({}, t.discId, _objectSpread(_objectSpread({}, al.notas[t.discId] || {}), {}, _defineProperty({}, semNota, [].concat(_toConsumableArray(((_al$notas$t$discId = al.notas[t.discId]) === null || _al$notas$t$discId === void 0 ? void 0 : _al$notas$t$discId[semNota]) || []), [v])))))
            });
          }, 'notas');
          setNotaInputs(function (prev) {
            return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, t.id, ''));
          });
          addEscolarToast('\uD83D\uDCCA Nota '.concat(v, ' guardada em ').concat(d.nome, ' (').concat(semNota, '.º semestre)'));
        },
        style: {
          background: "".concat(E.purple, "22"),
          border: "1px solid ".concat(E.purple, "44"),
          borderRadius: 8,
          padding: '6px 10px',
          color: E.purple,
          fontSize: 11,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap'
        }
      }, "\uD83D\uDCCA Guardar nota"))));
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 9,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.6px',
        marginBottom: 8
      }
    }, "Pr\xF3ximos"), proximosTestes.length === 0 ? /*#__PURE__*/React.createElement("p", {
      style: { color: E.muted, fontSize: 12, marginBottom: 12 }
    }, "Sem testes marcados para os pr\xF3ximos dias.") : proximosTestes.map(renderTesteImportante), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setTestesPassadosAbertos(function (v) {
          return !v;
        });
      },
      style: {
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: passadosPorMarcar > 0 ? "".concat(E.red, "18") : E.surface,
        border: "1px solid ".concat(passadosPorMarcar > 0 ? "".concat(E.red, "55") : E.border),
        borderRadius: 12,
        padding: '10px 14px',
        marginTop: 16,
        marginBottom: testesPassadosAbertos ? 8 : 0,
        cursor: 'pointer',
        textAlign: 'left'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        color: passadosPorMarcar > 0 ? E.red : E.text,
        fontSize: 13,
        fontWeight: 700
      }
    }, "Passados (", passadosTestes.length, ")", passadosPorMarcar > 0 ? " \xB7 \u26A0\uFE0F ".concat(passadosPorMarcar, " por marcar como feito") : ''), /*#__PURE__*/React.createElement("span", {
      style: {
        color: passadosPorMarcar > 0 ? E.red : E.muted,
        fontSize: 14
      }
    }, testesPassadosAbertos ? '\u25BE' : '\u25B8')), testesPassadosAbertos && passadosTestes.map(renderTesteImportante));
  }())), !editorAlunoAberto && tab === 'notas' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 12
    }
  }, [1, 2].map(function (s) {
    return /*#__PURE__*/React.createElement("button", {
      key: s,
      onClick: function onClick() {
        return setSemestre(s);
      },
      style: {
        flex: 1,
        background: semestre === s ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : E.surface,
        border: "1px solid ".concat(semestre === s ? E.purple : E.border),
        borderRadius: 12,
        padding: '9px',
        color: semestre === s ? '#fff' : E.muted,
        fontSize: 13,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, s, "\xBA Semestre");
  })), function () {
    var mg = calcMediaGeral(semestre);
    if (!temRegraSekP || !mg) return null;
    return /*#__PURE__*/React.createElement(ECard, {
      style: {
        padding: '14px',
        marginBottom: 12,
        border: "2px solid ".concat(E.purple)
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.purple,
        fontWeight: 800,
        fontSize: 11,
        textTransform: 'uppercase',
        letterSpacing: '0.8px',
        marginBottom: 8
      }
    }, "\u2B50 M\xE9dia SEK P \u2014 5 mais baixas"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 12
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 38,
        fontWeight: 900,
        color: notaColor(mg.durchschnitt)
      }
    }, mg.durchschnitt), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, mg.cincoMaisBaixas.map(function (d, i) {
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        style: {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 3
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 5
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: d.cor || E.purple
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 11,
          color: E.muted
        }
      }, d.nome)), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: 12,
          fontWeight: 800,
          color: notaColor(d.m)
        }
      }, d.m.toFixed(2)));
    }))));
  }(), aluno.disciplinas.filter(function (d) {
    return !d.ocultaNotas;
  }).concat(mostrarOcultasNotas ? aluno.disciplinas.filter(function (d) {
    return d.ocultaNotas;
  }) : []).map(function (disc) {
    var ns = (aluno.notas[disc.id] || {})[semestre] || [];
    var med = media(disc.id, semestre);
    var isAddNota = showAddNota === "".concat(alunoKey, "-").concat(disc.id);
    var escondida = !!disc.ocultaNotas;
    return /*#__PURE__*/React.createElement(ECard, {
      key: disc.id,
      style: {
        marginBottom: 9,
        borderLeft: "4px solid ".concat(disc.cor),
        opacity: escondida ? 0.55 : 1
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        padding: '12px 14px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        marginBottom: ns.length || isAddNota ? 10 : 0
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18
      }
    }, disc.emoji), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontWeight: 800,
        fontSize: 14,
        color: E.text
      }
    }, disc.nome), /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.muted,
        fontSize: 10
      }
    }, disc.prof)), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'right'
      }
    }, med ? /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 22,
        fontWeight: 900,
        color: notaColor(med)
      }
    }, med.toFixed(2)) : /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 11,
        color: E.muted
      }
    }, "\u2014")), /*#__PURE__*/React.createElement("button", {
      type: "button",
      title: escondida ? 'Mostrar de novo nas Notas' : 'Esconder das Notas',
      "aria-label": escondida ? 'Mostrar de novo nas Notas' : 'Esconder das Notas',
      onClick: function onClick() {
        return definirOcultaNotas(disc.id, !escondida);
      },
      style: {
        background: 'none',
        border: "1px solid ".concat(E.border),
        borderRadius: 8,
        padding: escondida ? '4px 8px' : '4px 6px',
        color: E.muted,
        fontSize: 10,
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        flexShrink: 0
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: 14,
      height: 14,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 2,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    }, /*#__PURE__*/React.createElement("path", {
      d: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: 12,
      cy: 12,
      r: 3
    }), !escondida && /*#__PURE__*/React.createElement("line", {
      x1: 3,
      y1: 21,
      x2: 21,
      y2: 3
    })), escondida ? 'Mostrar de novo' : null)), ns.length > 0 && /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        flexWrap: 'wrap',
        marginBottom: 8
      }
    }, ns.map(function (n, i) {
      var notaKey = "".concat(disc.id, "-").concat(semestre, "-").concat(i);
      var isEditingThis = editNotaKey === notaKey;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        style: {
          background: "".concat(notaColor(n), "15"),
          border: "1px solid ".concat(notaColor(n), "44"),
          borderRadius: 9,
          padding: '4px 10px',
          display: 'flex',
          alignItems: 'center',
          gap: 5
        }
      }, isEditingThis ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("input", {
        type: "text",
        inputMode: "decimal",
        autoFocus: true,
        value: editNotaVal,
        onChange: function onChange(e) {
          // Ver comentario nos outros campos de nota: type="number" apagava
          // o valor ao escrever virgula.
          return setEditNotaVal(e.target.value.replace(/[^0-9.,]/g, ''));
        },
        style: {
          width: 46,
          background: E.surface,
          border: "1px solid ".concat(notaColor(n)),
          borderRadius: 6,
          padding: '2px 4px',
          color: E.text,
          fontSize: 12,
          outline: 'none'
        }
      }), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          var v = parseFloat(String(editNotaVal).replace(',', '.'));
          if (isNaN(v) || v < 1 || v > 6) return;
          setAluno(function (al) {
            var _al$notas$disc$id3;
            var copy = _objectSpread(_objectSpread({}, al), {}, {
              notas: _objectSpread(_objectSpread({}, al.notas), {}, _defineProperty({}, disc.id, _objectSpread(_objectSpread({}, al.notas[disc.id] || {}), {}, _defineProperty({}, semestre, _toConsumableArray(((_al$notas$disc$id3 = al.notas[disc.id]) === null || _al$notas$disc$id3 === void 0 ? void 0 : _al$notas$disc$id3[semestre]) || [])))))
            });
            copy.notas[disc.id][semestre][i] = v;
            return copy;
          }, 'notas');
          setEditNotaKey(null);
        },
        style: {
          background: 'none',
          border: 'none',
          color: E.green,
          fontSize: 14,
          fontWeight: 900,
          cursor: 'pointer',
          padding: 0
        }
      }, "\u2713"), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setEditNotaKey(null);
        },
        style: {
          background: 'none',
          border: 'none',
          color: E.muted,
          fontSize: 11,
          cursor: 'pointer',
          padding: 0
        }
      }, "\u2715")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
        onClick: function onClick() {
          setEditNotaKey(notaKey);
          setEditNotaVal(String(n));
        },
        style: {
          fontSize: 13,
          fontWeight: 900,
          color: notaColor(n),
          cursor: 'pointer'
        }
      }, fmtNota(n)), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setAluno(function (al) {
            var _al$notas$disc$id;
            var copy = _objectSpread(_objectSpread({}, al), {}, {
              notas: _objectSpread(_objectSpread({}, al.notas), {}, _defineProperty({}, disc.id, _objectSpread(_objectSpread({}, al.notas[disc.id] || {}), {}, _defineProperty({}, semestre, _toConsumableArray(((_al$notas$disc$id = al.notas[disc.id]) === null || _al$notas$disc$id === void 0 ? void 0 : _al$notas$disc$id[semestre]) || [])))))
            });
            copy.notas[disc.id][semestre].splice(i, 1);
            return copy;
          }, 'notas');
        },
        style: {
          background: 'none',
          border: 'none',
          color: E.muted,
          fontSize: 10,
          cursor: 'pointer',
          padding: 0
        }
      }, "\u2715")));
    })), isAddNota ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 7,
        alignItems: 'center'
      }
    }, /*#__PURE__*/React.createElement("input", {
      type: "text",
      inputMode: "decimal",
      value: novaNotaVal,
      onChange: function onChange(e) {
        // type="text" em vez de "number": o campo numerico do browser
        // rejeita a virgula e o ponto isolado, apagando o que ja estava
        // escrito (so dava para meter 1 digito). Aqui aceitamos digitos,
        // virgula e ponto, e convertemos na altura de guardar.
        var v = e.target.value.replace(/[^0-9.,]/g, '');
        return setNovaNotaVal(v);
      },
      placeholder: "1.0\u20136.0",
      style: {
        flex: 1,
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '8px 11px',
        color: E.text,
        fontSize: 14,
        outline: 'none'
      }
    }), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        var v = parseFloat(String(novaNotaVal).replace(',', '.'));
        if (isNaN(v) || v < 1 || v > 6) return;
        setAluno(function (al) {
          var _al$notas$disc$id2;
          return _objectSpread(_objectSpread({}, al), {}, {
            notas: _objectSpread(_objectSpread({}, al.notas), {}, _defineProperty({}, disc.id, _objectSpread(_objectSpread({}, al.notas[disc.id] || {}), {}, _defineProperty({}, semestre, [].concat(_toConsumableArray(((_al$notas$disc$id2 = al.notas[disc.id]) === null || _al$notas$disc$id2 === void 0 ? void 0 : _al$notas$disc$id2[semestre]) || []), [v])))))
          });
        }, 'notas');
        setNovaNotaVal('');
        setShowAddNota(null);
      },
      style: {
        background: "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")"),
        border: 'none',
        borderRadius: 9,
        padding: '8px 14px',
        color: '#fff',
        fontSize: 13,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, "\u2713"), /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setShowAddNota(null);
      },
      style: {
        background: E.surface2,
        border: "1px solid ".concat(E.border),
        borderRadius: 9,
        padding: '8px 11px',
        color: E.muted,
        fontSize: 12,
        cursor: 'pointer'
      }
    }, "\u2715")) : /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        setShowAddNota("".concat(alunoKey, "-").concat(disc.id));
        setNovaNotaVal('');
      },
      style: {
        background: "".concat(disc.cor, "15"),
        border: "1px solid ".concat(disc.cor, "33"),
        borderRadius: 9,
        padding: '5px 12px',
        color: disc.cor,
        fontSize: 11,
        fontWeight: 700,
        cursor: 'pointer'
      }
    }, "\uFF0B Nota")));
  }), function () {
    var nOcultas = aluno.disciplinas.filter(function (d) {
      return d.ocultaNotas;
    }).length;
    if (nOcultas === 0) return null;
    return /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() {
        return setMostrarOcultasNotas(function (v) {
          return !v;
        });
      },
      style: {
        display: 'block',
        width: '100%',
        background: 'none',
        border: 'none',
        padding: '8px 4px',
        marginBottom: 6,
        color: E.muted,
        fontSize: 11,
        textAlign: 'center',
        cursor: 'pointer'
      }
    }, nOcultas + (nOcultas === 1 ? ' escondida' : ' escondidas') + ' \xB7 ' + (mostrarOcultasNotas ? 'Esconder' : 'Mostrar'));
  }()), !editorAlunoAberto && tab === 'graficos' && /*#__PURE__*/React.createElement("div", {
    style: {
      padding: '0 14px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      marginBottom: 12
    }
  }, [1, 2].map(function (s) {
    return /*#__PURE__*/React.createElement("button", {
      key: s,
      onClick: function onClick() {
        return setSemestre(s);
      },
      style: {
        flex: 1,
        background: semestre === s ? "linear-gradient(135deg,".concat(E.purple, ",").concat(E.purpleL, ")") : E.surface,
        border: "1px solid ".concat(semestre === s ? E.purple : E.border),
        borderRadius: 12,
        padding: '9px',
        color: semestre === s ? '#fff' : E.muted,
        fontSize: 13,
        fontWeight: 800,
        cursor: 'pointer'
      }
    }, s, "\xBA Semestre");
  })), function () {
    var mg = calcMediaGeral(semestre);
    if (!temRegraSekP || !mg) return null;
    // Pontos SEK P: arredonda a média de cada disciplina à meia nota ANTES
    // de escolher as 5 mais baixas e de somar — só aqui, só neste cartão.
    // Não mexe em mg.durchschnitt nem em mg.cincoMaisBaixas (a aba Notas
    // usa-os e tem de continuar a mostrar os valores crus, sem arredondar).
    var cincoArredondadas = mg.todas.map(function (d) {
      return _objectSpread(_objectSpread({}, d), {}, {
        m: arredondarMeioPonto(d.m)
      });
    }).sort(function (a, b) {
      return a.m - b.m;
    }).slice(0, 5);
    var somaCincoArred = cincoArredondadas.reduce(function (s, d) {
      return s + d.m;
    }, 0);
    var passaCincoArred = somaCincoArred >= 19;
    var passaArred = mg.passaDurchschnitt && passaCincoArred;
    return /*#__PURE__*/React.createElement(ECard, {
      style: {
        padding: '14px',
        marginBottom: 12,
        border: "2px solid ".concat(passaArred ? E.green : E.red)
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        color: E.purple,
        fontSize: 11,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.8px',
        marginBottom: 10
      }
    }, "\uD83D\uDCCB Resultados SEK P \xB7 ", semestre, "\xBA Semestre"), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 10,
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        textAlign: 'center',
        padding: '10px',
        background: mg.passaDurchschnitt ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.1)',
        borderRadius: 12,
        border: "1px solid ".concat(mg.passaDurchschnitt ? E.green : E.red, "44")
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        color: E.muted,
        fontWeight: 700,
        textTransform: 'uppercase'
      }
    }, "Durchschnitt"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 28,
        fontWeight: 900,
        color: mg.passaDurchschnitt ? E.green : E.red,
        margin: '3px 0'
      }
    }, mg.durchschnitt), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        color: mg.passaDurchschnitt ? E.green : E.red,
        fontWeight: 700
      }
    }, "min. 4.0")), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: 1,
        textAlign: 'center',
        padding: '10px',
        background: passaCincoArred ? 'rgba(22,163,74,0.1)' : 'rgba(220,38,38,0.1)',
        borderRadius: 12,
        border: "1px solid ".concat(passaCincoArred ? E.green : E.red, "44")
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        color: E.muted,
        fontWeight: 700,
        textTransform: 'uppercase'
      }
    }, "5 tiefste Noten"), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 28,
        fontWeight: 900,
        color: passaCincoArred ? E.green : E.red,
        margin: '3px 0'
      }
    }, somaCincoArred.toFixed(1)), /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 9,
        color: passaCincoArred ? E.green : E.red,
        fontWeight: 700
      }
    }, "min. 19P"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: 5,
        justifyContent: 'center',
        flexWrap: 'wrap',
        marginBottom: 10
      }
    }, cincoArredondadas.map(function (d, i) {
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        style: {
          background: "".concat(notaColor(d.m), "15"),
          border: "1px solid ".concat(notaColor(d.m), "44"),
          borderRadius: 8,
          padding: '3px 10px',
          textAlign: 'center'
        }
      }, /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 9,
          color: E.muted,
          fontWeight: 700
        }
      }, d.abr || d.nome.slice(0, 3)), /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: 14,
          fontWeight: 900,
          color: notaColor(d.m)
        }
      }, d.m));
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        textAlign: 'center',
        padding: '8px',
        background: passaArred ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)',
        borderRadius: 10,
        border: "1px solid ".concat(passaArred ? E.green : E.red)
      }
    }, /*#__PURE__*/React.createElement("p", {
      style: {
        fontSize: 15,
        fontWeight: 900,
        color: passaArred ? E.green : E.red
      }
    }, passaArred ? '✅ APROVADO' : '❌ NÃO APROVADO')));
  }(), /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.text,
      fontWeight: 800,
      fontSize: 13,
      marginBottom: 12
    }
  }, "📊 Notas por disciplina"), function () {
    // O gráfico ocupa a largura toda do cartão: as posições horizontais são em
    // percentagem, por isso as barras esticam com o cartão. Cada disciplina tem
    // no mínimo 46px; se não couberem (telemóvel), desloca-se só dentro do gráfico.
    // A escala (2 a 6) fica fixa à esquerda. Antes a largura era fixa (n x 46) e
    // não contava com os 28px da escala: a última barra ficava cortada.
    var n = Math.max(1, aluno.disciplinas.length);
    var yMin = 140 - (4 - 1) / 5 * 120;
    var pc = function pc(v) {
      return (v / n * 100).toFixed(3) + '%';
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'flex-start'
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "28",
      height: "170",
      style: {
        display: 'block',
        flex: '0 0 28px'
      }
    }, [2, 3, 4, 5, 6].map(function (g) {
      return /*#__PURE__*/React.createElement("text", {
        key: g,
        x: "24",
        y: 140 - (g - 1) / 5 * 120 + 4,
        textAnchor: "end",
        fontSize: "9",
        fill: "#666"
      }, g);
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        flex: '1 1 0%',
        minWidth: 0,
        overflowX: 'auto',
        paddingBottom: 4
      }
    }, /*#__PURE__*/React.createElement("svg", {
      height: "170",
      style: {
        display: 'block',
        width: '100%',
        minWidth: n * 46,
        maxWidth: n * 120
      }
    }, [2, 3, 4, 5, 6].map(function (g) {
      var y = 140 - (g - 1) / 5 * 120;
      return /*#__PURE__*/React.createElement("line", {
        key: g,
        x1: "0",
        y1: y,
        x2: "100%",
        y2: y,
        stroke: "#2A2A3A",
        strokeWidth: "1"
      });
    }), aluno.disciplinas.map(function (disc, i) {
      var med = parseFloat(media(disc.id, semestre)) || 0;
      var h = med > 0 ? (med - 1) / 5 * 120 : 0;
      return /*#__PURE__*/React.createElement("g", {
        key: disc.id
      }, /*#__PURE__*/React.createElement("title", null, disc.nome), /*#__PURE__*/React.createElement("rect", {
        x: pc(i + 0.15),
        y: med > 0 ? 140 - h : 132,
        width: pc(0.7),
        height: med > 0 ? h : 8,
        rx: "5",
        fill: med > 0 ? disc.cor : '#333',
        opacity: med > 0 ? 0.85 : 0.4
      }), med > 0 && /*#__PURE__*/React.createElement("text", {
        x: pc(i + 0.5),
        y: 140 - h - 5,
        textAnchor: "middle",
        fontSize: "10",
        fontWeight: "800",
        fill: notaColor(med)
      }, med.toFixed(2)), /*#__PURE__*/React.createElement("text", {
        x: pc(i + 0.5),
        y: 158,
        textAnchor: "middle",
        fontSize: "9",
        fill: "#555"
      }, disc.nome.length > 6 ? disc.nome.slice(0, 5) + '.' : disc.nome));
    }), temRegraSekP && /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: yMin,
      x2: "100%",
      y2: yMin,
      stroke: "#F97316",
      strokeWidth: "1.5",
      strokeDasharray: "5,3"
    }))));
  }(), temRegraSekP && /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 10,
      marginTop: 4
    }
  }, "\uD83D\uDFE0 Linha laranja = m\xEDnimo (4.0)")), /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px',
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.text,
      fontWeight: 800,
      fontSize: 13,
      marginBottom: 12
    }
  }, "\uD83D\uDCC8 Evolu\xE7\xE3o S1 \u2192 S2"), aluno.disciplinas.filter(function (d) {
    return parseFloat(media(d.id, 1)) && parseFloat(media(d.id, 2));
  }).map(function (disc) {
    var m1 = parseFloat(media(disc.id, 1));
    var m2 = parseFloat(media(disc.id, 2));
    var diff = m2 - m1;
    return /*#__PURE__*/React.createElement("div", {
      key: disc.id,
      style: {
        marginBottom: 10
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 14
      }
    }, disc.emoji), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 12,
        fontWeight: 700,
        color: E.text
      }
    }, disc.nome)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 8
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: notaColor(m1),
        fontWeight: 700
      }
    }, m1.toFixed(2)), /*#__PURE__*/React.createElement("span", {
      style: {
        color: E.muted,
        fontSize: 11
      }
    }, "\u2192"), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 11,
        color: notaColor(m2),
        fontWeight: 700
      }
    }, m2.toFixed(2)), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 900,
        color: diff > 0 ? E.green : diff < 0 ? E.red : E.muted,
        minWidth: 32,
        textAlign: 'right'
      }
    }, diff > 0 ? "\u2191".concat(diff.toFixed(2)) : diff < 0 ? "\u2193".concat(Math.abs(diff).toFixed(2)) : '='))), /*#__PURE__*/React.createElement("div", {
      style: {
        height: 7,
        background: E.surface2,
        borderRadius: 6,
        overflow: 'hidden',
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: "".concat((m1 - 1) / 5 * 100, "%"),
        background: notaColor(m1),
        borderRadius: '6px 0 0 6px',
        opacity: 0.5
      }
    }), /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: "".concat((m2 - 1) / 5 * 100, "%"),
        background: notaColor(m2),
        borderRadius: 6,
        opacity: 0.7
      }
    })));
  }), !aluno.disciplinas.some(function (d) {
    return parseFloat(media(d.id, 1)) && parseFloat(media(d.id, 2));
  }) && /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.muted,
      fontSize: 12,
      textAlign: 'center',
      padding: '10px'
    }
  }, "Precisa de notas nos 2 semestres para comparar")), /*#__PURE__*/React.createElement(ECard, {
    style: {
      padding: '14px'
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      color: E.text,
      fontWeight: 800,
      fontSize: 13,
      marginBottom: 12
    }
  }, "\uD83D\uDD14 Notifica\xE7\xF5es activas"), [{
    emoji: '📋',
    txt: 'TPC para hoje',
    c: E.red
  }, {
    emoji: '⏰',
    txt: 'TPC amanhã',
    c: E.orange
  }, {
    emoji: '📊',
    txt: 'Nota adicionada',
    c: E.purple
  }, {
    emoji: '📅',
    txt: 'Dias livres partilhados',
    c: E.gold
  }].map(function (n, i, arr) {
    return /*#__PURE__*/React.createElement("div", {
      key: i,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 0',
        borderBottom: i < arr.length - 1 ? "1px solid ".concat(E.border) : 'none'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 18
      }
    }, n.emoji), /*#__PURE__*/React.createElement("span", {
      style: {
        flex: 1,
        fontSize: 13,
        color: E.text
      }
    }, n.txt), /*#__PURE__*/React.createElement("div", {
      style: {
        width: 40,
        height: 22,
        borderRadius: 11,
        background: n.c,
        position: 'relative'
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        top: 3,
        right: 3,
        width: 16,
        height: 16,
        borderRadius: '50%',
        background: '#fff'
      }
    })));
  }), /*#__PURE__*/React.createElement("button", {
    onClick: function onClick() {
      return addEscolarToast("\uD83D\uDD14 ".concat(aluno.nome, " \u2014 TPC amanh\xE3!"), 'Vocabulary Unit 5 · Englisch');
    },
    style: {
      width: '100%',
      marginTop: 12,
      background: "".concat(E.purple, "22"),
      border: "1px solid ".concat(E.purple, "44"),
      borderRadius: 10,
      padding: '10px',
      color: E.purple,
      fontSize: 12,
      fontWeight: 700,
      cursor: 'pointer'
    }
  }, "\uD83D\uDD14 Testar aviso agora"))));
}

// ══════════════════════════════════════════════════════════════════
// MAIN HUB
// ══════════════════════════════════════════════════════════════════
