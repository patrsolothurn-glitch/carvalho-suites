// ── TOKENS ─────────────────────────────────────────────────────────
var T_DARK = {
  bg: '#09090E',
  surface: '#131319',
  surface2: '#1C1C26',
  gold: '#C9A847',
  goldL: '#E8C96C',
  goldDim: 'rgba(201,168,71,0.15)',
  goldBrd: 'rgba(201,168,71,0.22)',
  text: '#F0EEE8',
  muted: '#7A7A90',
  border: '#2A2A38',
  green: '#22C55E',
  red: '#EF4444',
  orange: '#F97316',
  blue: '#3B82F6'
};
var T_LIGHT = {
  bg: '#FBF7EF',
  surface: '#FFFFFF',
  surface2: '#F2ECDD',
  gold: '#B8862E',
  goldL: '#D4A94A',
  goldDim: 'rgba(184,134,46,0.12)',
  goldBrd: 'rgba(184,134,46,0.28)',
  text: '#2A2118',
  muted: '#8A7F6E',
  border: 'rgba(0,0,0,0.08)',
  green: '#16A34A',
  red: '#DC2626',
  orange: '#EA580C',
  blue: '#2563EB'
};
var T = Object.assign({}, T_DARK);
var wrap = {
  minHeight: '100vh',
  background: T.bg,
  fontFamily: "'Inter',system-ui,sans-serif",
  color: T.text,
  overflowX: 'hidden'
};
function applyTheme(themeName) {
  var src = themeName === 'light' ? T_LIGHT : T_DARK;
  Object.assign(T, src);
  wrap.background = T.bg;
  wrap.color = T.text;
}

// ── NOTIFICAÇÕES: filtro por preferências e horário de silêncio ──────
function isInQuietHours(qs, qe) {
  if (!qs || !qe) return false;
  var now = new Date();
  var cur = now.getHours() * 60 + now.getMinutes();
  var sParts = qs.split(':');
  var eParts = qe.split(':');
  var s = parseInt(sParts[0], 10) * 60 + parseInt(sParts[1], 10);
  var e = parseInt(eParts[0], 10) * 60 + parseInt(eParts[1], 10);
  if (isNaN(s) || isNaN(e) || s === e) return false;
  if (s < e) return cur >= s && cur < e;
  return cur >= s || cur < e; // intervalo atravessa a meia-noite
}
// Mapa appId interno → permissão em allowed_apps (quando diferem)
var PUSH_APPID_TO_PERM = { agendapr: 'agenda' };

function getEligibleProfileIds(appId, onlyMemberId) {
  if (!window.supabaseClient) return Promise.resolve([]);
  var permId = PUSH_APPID_TO_PERM[appId] || appId;
  var q = window.supabaseClient.from('profiles').select('id, notification_prefs, disabled, member_id, allowed_apps, is_admin');
  if (onlyMemberId) q = q.eq('member_id', onlyMemberId);
  return q.then(function (res) {
    var rows = res.data || [];
    return rows.filter(function (p) {
      if (p.disabled) return false;
      // Verificar acesso à app
      var allowed = p.allowed_apps || [];
      if (!p.is_admin && allowed.indexOf(permId) === -1) return false;
      var prefs = p.notification_prefs || {};
      var disabledApps = prefs.disabledApps || [];
      if (disabledApps.indexOf(appId) !== -1) return false;
      if (isInQuietHours(prefs.quietStart, prefs.quietEnd)) return false;
      return true;
    }).map(function (p) {
      return p.id;
    });
  }).catch(function () {
    return [];
  });
}

// ── Ícone SVG da app Pólen (ver entrada 'pollen' no APPS_DATA abaixo)
// — id do clipPath gerado a cada invocação porque o ícone pode
// aparecer várias vezes ao mesmo tempo na página (menu, hub, toggles,
// cabeçalho) e o id tem de ser único em cada uma.
var pollenIconIdSeq = 0;
function pollenIconSvg(size) {
  var clipId = 'pollenIconClip' + (pollenIconIdSeq++);
  return React.createElement('svg', { width: size, height: size, viewBox: '0 0 64 64', xmlns: 'http://www.w3.org/2000/svg', 'aria-label': 'Pólen' },
    React.createElement('defs', null,
      React.createElement('clipPath', { id: clipId },
        React.createElement('rect', { x: 4, y: 4, width: 56, height: 56, rx: 12 })
      )
    ),
    React.createElement('g', { clipPath: 'url(#' + clipId + ')' },
      React.createElement('rect', { x: 4, y: 4, width: 56, height: 56, fill: '#FFD21F' }),
      React.createElement('polygon', { points: '4,4 60,4 4,60', fill: '#12A150' }),
      React.createElement('g', { fill: '#FFD21F' },
        React.createElement('circle', { cx: 16, cy: 16, r: 4 }),
        React.createElement('circle', { cx: 30, cy: 13, r: 2.5 }),
        React.createElement('circle', { cx: 13, cy: 30, r: 2.5 })
      ),
      React.createElement('g', { fill: '#12A150' },
        React.createElement('circle', { cx: 48, cy: 48, r: 4 }),
        React.createElement('circle', { cx: 34, cy: 51, r: 2.5 }),
        React.createElement('circle', { cx: 51, cy: 34, r: 2.5 })
      )
    )
  );
}

// ── DATA ────────────────────────────────────────────────────────────
var APPS_DATA = [{
  id: 'horaspr',
  emoji: '⏱️',
  name: 'Patricio Time',
  desc: 'Registo de horas e CHF',
  badge: null,
  color: T.gold
}, {
  id: 'agenda',
  emoji: '🟨',
  name: 'Patricio Work',
  desc: 'Gestão de trabalho',
  badge: null,
  color: '#EAB308'
}, {
  id: 'familia',
  emoji: '🏠',
  name: 'Família Carvalho',
  desc: 'Calendário familiar',
  badge: null,
  color: T.blue
}, {
  id: 'nutri',
  emoji: '💊',
  name: 'Nutriguima',
  desc: 'Loja de suplementos',
  badge: null,
  color: T.green
}, {
  id: 'escolar',
  emoji: '📚',
  name: 'Vida Escolar',
  desc: 'Escola do Lucas / Liam',
  badge: null,
  color: '#A855F7'
}, {
  id: 'subby',
  emoji: '💳',
  name: 'Carvalho Abo Kontrolle',
  desc: 'Gestor de subscrições',
  badge: null,
  color: '#6C5CE7'
}, {
  id: 'escola_lucas',
  emoji: '🏫',
  name: 'Escola Grenchen',
  desc: 'Gestão do transporte escolar',
  badge: null,
  color: '#1a237e'
}, {
  id: 'hauswart',
  emoji: '🔧',
  name: 'Hauswart',
  desc: 'Faturação trimestral',
  badge: null,
  color: '#0891b2',
  adminOnly: true
}, {
  id: 'rapport',
  emoji: '📋',
  name: 'Arnold Rapport',
  desc: 'Planung · Tages- und Wochenrapport',
  badge: null,
  color: '#F59E0B',
  adminOnly: true
}, {
  id: 'viagens',
  emoji: '✈️',
  name: 'Viagens Família',
  desc: 'Férias e visitas importantes',
  badge: null,
  color: '#06B6D4',
  adminOnly: true
}, {
  id: 'voz',
  emoji: '🎙️',
  name: 'Voz',
  desc: 'Notas de voz e tradutor multi-idioma',
  badge: null,
  color: '#7C3AED',
  adminOnly: true
}, {
  id: 'wochenplan',
  emoji: '🟩',
  name: 'Wochenplan',
  desc: 'Planeamento semanal de trabalho',
  badge: null,
  color: '#12B886',
  adminOnly: true
}, {
  id: 'horasvoz',
  emoji: '🟦',
  name: 'Horas por Voz',
  desc: 'Registo de horas a 70% por voz',
  badge: null,
  color: '#2563EB',
  adminOnly: true
}, {
  id: 'pollen',
  emoji: '🌼',
  name: 'Pólen',
  desc: 'Previsão e diário de alergias ao pólen',
  badge: null,
  color: '#12A150',
  iconSvg: pollenIconSvg
}, {
  id: 'fitness',
  emoji: '🥗',
  name: 'Carvalho Fitness',
  desc: 'Plano alimentar, progresso e treino',
  badge: null,
  color: '#1E8E3E',
  adminOnly: true
}, {
  id: 'notas',
  emoji: '📒',
  name: 'Notas Carvalho',
  desc: 'Notas da família',
  badge: null,
  color: '#EC4899'
}, {
  id: 'recup',
  emoji: '🟫',
  name: 'Recuperação',
  desc: 'Acompanhamento da operação',
  badge: null,
  color: '#A0522D',
  adminOnly: true
}];
