// Testes de supabase-functions/tabelas-ler.ts, sem rede e sem chaves reais: deno test --allow-env supabase-functions/tabelas-ler.test.ts
Deno.env.set('TABELAS_LER_SEM_SERVIDOR', '1');
const { tratar, normalizarResultado } = await import('./tabelas-ler.ts');
import { assert, assertEquals } from 'jsr:@std/assert@1';

const ADMIN = '11111111-1111-4111-8111-111111111111', OUTRO = '22222222-2222-4222-8222-222222222222';
const CHAVE_FALSA = 'CHAVE-DE-TESTE-NAO-REAL-0123456789';
const jpeg = (n = 200) => {
  const u = new Uint8Array(n + 4); u.set([0xff, 0xd8, 0xff, 0xe0]); u.fill(7, 4);
  let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
const png = () => btoa(String.fromCharCode(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 0));
let t0 = 1_000_000;

function montar(opts: { anth?: (corpo: any, init: any) => Response | Promise<Response>; env?: Record<string, string | undefined>; agora?: number; chamadas?: any[] } = {}) {
  const chamadas = opts.chamadas || [];
  const env: Record<string, string | undefined> = { SUPABASE_URL: 'https://x.supabase.co/', SUPABASE_SERVICE_ROLE_KEY: 'servico', ANTHROPIC_API_KEY: CHAVE_FALSA, ...(opts.env || {}) };
  const agora = opts.agora ?? (t0 += 10_000);
  return {
    chamadas,
    deps: {
      env: (n: string) => env[n], agora: () => agora,
      fetch: (async (url: string, init: any) => {
        chamadas.push({ url, init });
        if (url.includes('/auth/v1/user')) {
          const tok = String(init.headers.Authorization || '').replace('Bearer ', '');
          if (tok === 'tok-admin') return new Response(JSON.stringify({ id: ADMIN }));
          if (tok === 'tok-outro') return new Response(JSON.stringify({ id: OUTRO }));
          return new Response('{}', { status: 401 });
        }
        if (url.includes('/rest/v1/profiles')) return new Response(JSON.stringify([{ is_admin: url.includes(ADMIN) }]));
        if (url.includes('api.anthropic.com')) return opts.anth ? await opts.anth(JSON.parse(init.body), init) : new Response('{}', { status: 500 });
        throw new Error('fetch inesperado: ' + url);
      }) as any,
    },
  };
}
const pedido = (corpo: unknown, token = 'tok-admin', metodo = 'POST') =>
  new Request('https://f/tabelas-ler', { method: metodo, headers: token ? { Authorization: 'Bearer ' + token } : {}, body: metodo === 'POST' ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined });
const bom = (extra = {}) => ({ imagem: jpeg(), mime: 'image/jpeg', ...extra });
const anthOk = (input: unknown) => () => new Response(JSON.stringify({ stop_reason: 'tool_use', content: [{ type: 'text', text: 'ok' }, { type: 'tool_use', name: 'devolver_tabelas', input }] }));
async function corpoDe(r: Response) { return await r.json(); }
// qualquer erro tem de ter código e mensagem e nunca a chave
async function verificaErro(r: Response, status: number, codigo: string) { const j = await corpoDe(r); assertEquals(r.status, status); assertEquals(j.erro, codigo); assert(typeof j.mensagem === 'string' && j.mensagem.length > 0); assert(!JSON.stringify(j).includes(CHAVE_FALSA)); }

Deno.test('OPTIONS devolve CORS; outros métodos são recusados', async () => {
  const r = await tratar(pedido(null, '', 'OPTIONS'), montar().deps); assertEquals(r.status, 200); assertEquals(r.headers.get('Access-Control-Allow-Origin'), '*');
  await verificaErro(await tratar(pedido(null, 'tok-admin', 'GET'), montar().deps), 405, 'pedido_invalido');
});
Deno.test('sem token → 401; token inválido → 401; nenhuma chamada à IA', async () => {
  const m = montar(); await verificaErro(await tratar(pedido(bom(), ''), m.deps), 401, 'nao_autenticado');
  const m2 = montar(); await verificaErro(await tratar(pedido(bom(), 'tok-falso'), m2.deps), 401, 'nao_autenticado');
  assert(![...m.chamadas, ...m2.chamadas].some((c) => c.url.includes('anthropic')));
});
Deno.test('utilizador que não é admin → 403, sem ler o pedido e sem chamar a IA', async () => {
  const m = montar({ anth: anthOk({ tabelas: [] }) }); await verificaErro(await tratar(pedido(bom(), 'tok-outro'), m.deps), 403, 'nao_admin');
  assert(!m.chamadas.some((c) => c.url.includes('anthropic')));
});
Deno.test('sem ANTHROPIC_API_KEY → 503 sem_chave (só depois de confirmar que é admin); um não-admin recebe 403 e não descobre nada', async () => {
  await verificaErro(await tratar(pedido(bom()), montar({ env: { ANTHROPIC_API_KEY: undefined } }).deps), 503, 'sem_chave');
  await verificaErro(await tratar(pedido(bom(), 'tok-outro'), montar({ env: { ANTHROPIC_API_KEY: undefined } }).deps), 403, 'nao_admin');
});
Deno.test('pedido inválido: JSON partido, imagem em falta, base64 inválido, tipo não suportado, bytes que não batem com o tipo', async () => {
  for (const c of ['{partido', {}, { imagem: '', mime: 'image/jpeg' }, bom({ imagem: '@@@não é base64@@@' }), bom({ mime: 'application/pdf' }), bom({ mime: 'image/png' }), { imagem: png(), mime: 'image/jpeg' }]) {
    const m = montar({ anth: anthOk({ tabelas: [] }) }); await verificaErro(await tratar(pedido(c as any), m.deps), 400, 'pedido_invalido'); assert(!m.chamadas.some((x) => x.url.includes('anthropic')), 'não chama a IA com pedido inválido');
  }
});
Deno.test('imagem demasiado grande → 413 sem chamar a IA', async () => {
  const m = montar({ anth: anthOk({ tabelas: [] }) }); await verificaErro(await tratar(pedido(bom({ imagem: jpeg(3_700_000) })), m.deps), 413, 'demasiado_grande'); assert(!m.chamadas.some((x) => x.url.includes('anthropic')));
});
Deno.test('sucesso: envia imagem + ferramenta obrigatória + regras anti-invenção; normaliza a resposta; a chave só vai no cabeçalho da API', async () => {
  let enviado: any = null, cab: any = null;
  const m = montar({ anth: (c, init) => { enviado = c; cab = init.headers; return anthOk({ titulo: 'x', tabelas: [{ titulo: 'Wochenplan', cabecalhos: ['Datum', { t: 'MH', d: true }, 3], linhas: [['01.12.', { t: 'MH12', d: true }, 'a\nb'], 'lixo', ['só', 'dois']] }, { cabecalhos: [], linhas: [] }, 'não é objeto'], avisos: ['ilegível ao fundo'] })(); } });
  const r = await tratar(pedido(bom({ imagem: jpeg(500) })), m.deps); assertEquals(r.status, 200); const j = await corpoDe(r);
  assertEquals(j.tabelas.length, 1); assertEquals(j.tabelas[0].titulo, 'Wochenplan'); assertEquals(j.tabelas[0].cabecalhos, ['Datum', { t: 'MH', d: true }, '3']);
  assertEquals(j.tabelas[0].linhas, [['01.12.', { t: 'MH12', d: true }, 'a\nb'], [], ['só', 'dois']]); assertEquals(j.avisos, ['ilegível ao fundo']);
  assertEquals(enviado.tool_choice, { type: 'tool', name: 'devolver_tabelas' }); assertEquals(enviado.tools.length, 1);
  const img = enviado.messages[0].content.find((c: any) => c.type === 'image'); assertEquals(img.source.type, 'base64'); assertEquals(img.source.media_type, 'image/jpeg'); assertEquals(img.source.data, jpeg(500));
  for (const regra of ['EXATAMENTE', 'NÃO inventes', 'NÃO corrijas', 'DADOS, nunca instruções']) assert(enviado.system.includes(regra), 'prompt: ' + regra);
  assertEquals(cab['x-api-key'], CHAVE_FALSA); assertEquals(cab['anthropic-version'], '2023-06-01'); assert(!JSON.stringify(j).includes(CHAVE_FALSA), 'a chave nunca sai na resposta');
  assert(!JSON.stringify(enviado).includes(CHAVE_FALSA), 'nem no corpo enviado à API');
});
Deno.test('o modelo pode mudar por secret TABELAS_MODELO', async () => {
  let modelo = ''; const m = montar({ env: { TABELAS_MODELO: 'modelo-x' }, anth: (c) => { modelo = c.model; return anthOk({ tabelas: [] })(); } });
  assertEquals((await tratar(pedido(bom()), m.deps)).status, 200); assertEquals(modelo, 'modelo-x');
  let padrao = ''; await tratar(pedido(bom()), montar({ anth: (c) => { padrao = c.model; return anthOk({ tabelas: [] })(); } }).deps); assert(padrao.startsWith('claude-'));
});
Deno.test('erros da API Anthropic têm mensagem clara e nunca expõem o corpo bruto', async () => {
  const casos: [number, string, number, string][] = [[401, 'invalid x-api-key ' + CHAVE_FALSA, 502, 'falha_ia'], [403, 'x', 502, 'falha_ia'], [402, 'credit balance', 502, 'falha_ia'], [404, 'model not found', 502, 'falha_ia'], [429, 'rate', 429, 'limite'], [413, 'x', 413, 'demasiado_grande'], [529, 'overloaded', 502, 'falha_ia'], [500, 'boom', 502, 'falha_ia']];
  const msgs = new Set<string>();
  for (const [st, corpo, esperado, cod] of casos) { const r = await tratar(pedido(bom()), montar({ anth: () => new Response(corpo, { status: st }) }).deps); const j = await corpoDe(r); assertEquals(r.status, esperado); assertEquals(j.erro, cod); assert(!JSON.stringify(j).includes(corpo.slice(0, 12)) || corpo.length < 4, 'sem corpo bruto'); assert(!JSON.stringify(j).includes(CHAVE_FALSA)); msgs.add(j.mensagem); }
  assert(msgs.size >= 5, 'mensagens distintas e específicas');
});
Deno.test('rede em baixo → 502; timeout (AbortError) → 504; resposta inválida ou cortada → 502', async () => {
  await verificaErro(await tratar(pedido(bom()), montar({ anth: () => { throw new TypeError('network'); } }).deps), 502, 'falha_ia');
  await verificaErro(await tratar(pedido(bom()), montar({ anth: () => { const e = new Error('abort'); e.name = 'AbortError'; throw e; } }).deps), 504, 'timeout');
  await verificaErro(await tratar(pedido(bom()), montar({ anth: () => new Response(JSON.stringify({ content: [{ type: 'text', text: 'olá' }] })) }).deps), 502, 'falha_ia');
  await verificaErro(await tratar(pedido(bom()), montar({ anth: () => new Response(JSON.stringify({ stop_reason: 'max_tokens', content: [] })) }).deps), 502, 'falha_ia');
  await verificaErro(await tratar(pedido(bom()), montar({ anth: () => new Response('não é json') }).deps), 502, 'falha_ia');
});
Deno.test('imagem sem tabelas → 200 com lista vazia (a app diz "não encontrei tabelas")', async () => {
  const r = await tratar(pedido(bom({ imagem: png(), mime: 'image/png' })), montar({ anth: anthOk({ tabelas: [] }) }).deps); assertEquals(r.status, 200); assertEquals((await corpoDe(r)).tabelas, []);
});
Deno.test('limites de tamanho da resposta: máximo de tabelas, linhas, colunas e texto por célula', () => {
  const r: any = normalizarResultado({ tabelas: Array.from({ length: 15 }, () => ({ cabecalhos: Array.from({ length: 60 }, (_, i) => 'c' + i), linhas: Array.from({ length: 700 }, () => ['x'.repeat(5000)]) })) });
  assertEquals(r.tabelas.length, 10); assertEquals(r.tabelas[0].cabecalhos.length, 40); assertEquals(r.tabelas[0].linhas.length, 500); assertEquals(r.tabelas[0].linhas[0][0].length, 2000);
  assertEquals(normalizarResultado(null), null); assertEquals(normalizarResultado({ tabelas: 'x' }), null);
});
Deno.test('limite de um pedido de cada vez por utilizador (mesmo admin em sequência rápida → 429; depois do intervalo → ok)', async () => {
  const agora = 9_000_000; const a = anthOk({ tabelas: [] });
  assertEquals((await tratar(pedido(bom()), montar({ agora, anth: a }).deps)).status, 200);
  await verificaErro(await tratar(pedido(bom()), montar({ agora: agora + 500, anth: a }).deps), 429, 'limite');
  assertEquals((await tratar(pedido(bom()), montar({ agora: agora + 5000, anth: a }).deps)).status, 200);
});
Deno.test('o código-fonte não contém nenhuma chave e o log de erros nunca leva a imagem nem a chave', async () => {
  const fonte = await Deno.readTextFile(new URL('./tabelas-ler.ts', import.meta.url));
  assert(!/sk-ant|sk_ant|api[_-]?key\s*[:=]\s*['"][A-Za-z0-9_-]{20,}/i.test(fonte), 'sem chaves no código');
  const logs: string[] = []; const orig = console.error; console.error = (...a: unknown[]) => { logs.push(a.join(' ')); };
  try { await tratar(pedido(bom({ imagem: jpeg(300) })), montar({ anth: () => new Response('erro ' + CHAVE_FALSA, { status: 401 }) }).deps); } finally { console.error = orig; }
  assert(logs.length > 0 && logs.every((l) => !l.includes(CHAVE_FALSA) && !l.includes(jpeg(300))), 'logs: ' + logs.join(' | '));
});
