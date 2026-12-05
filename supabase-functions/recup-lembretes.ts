// supabase-functions/recup-lembretes.ts
// Lembretes push da medicação da app Recuperação. Corre de 5 em 5 minutos (pg_cron, ver
// sql/recup_lembretes_3_cron.sql). Para cada utilizador com recup_config.ativo = true, vê as tomas
// previstas para hoje (hora da Suíça) cujo horário já passou há menos de JANELA_MIN minutos, que ainda
// NÃO estão marcadas como tomadas e de que ainda não foi enviado lembrete (tabela recup_lembretes),
// e envia UM push por toma através da função send-push (como subby-reminders / pollen-alerta).
// Respeita profiles.disabled e notification_prefs.disabledApps ('recup').
//
// Garantia de "no máximo um aviso por toma": o registo em recup_lembretes é criado ANTES do envio
// (unique medicacao_id+data+horario). Se o send-push falhar, o registo é apagado para a próxima
// corrida tentar outra vez (dentro da janela).
//
// A lógica das doses ("Injeção N de T") é a mesma de rcSlotsDoDia em src/27-app-recup.js.
//
// Deploy manual (Patricio), sempre que este ficheiro mudar:
//   supabase functions deploy recup-lembretes
// (ou colar o código em Dashboard → Edge Functions → recup-lembretes).

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const JANELA_MIN = 45;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const H = { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json' };

// Data (YYYY-MM-DD) e minutos desde a meia-noite, na hora da Suíça
function agoraSuica(): { data: string; min: number } {
  const p = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return { data: `${g('year')}-${g('month')}-${g('day')}`, min: parseInt(g('hour'), 10) * 60 + parseInt(g('minute'), 10) };
}
function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}
function minDe(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || '');
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
}
async function rest(path: string, init?: RequestInit): Promise<any> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init?.headers || {}) } });
  if (!r.ok) throw new Error(`${path.split('?')[0]} → HTTP ${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const json = (o: unknown, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  try {
    const { data: hoje, min: agora } = agoraSuica();

    // 1) Só quem tem a app ligada
    const configs = await rest('recup_config?select=owner_id&ativo=eq.true');
    const donos: string[] = (configs || []).map((c: any) => c.owner_id);
    if (!donos.length) return json({ ok: true, avisos: 0, motivo: 'nenhuma app ligada' });

    // 2) Quem aceita notificações da app 'recup'
    const profiles = await rest(`profiles?select=id,notification_prefs,disabled&id=in.(${donos.join(',')})`);
    const elegiveis = new Set<string>();
    for (const p of profiles || []) {
      if (p.disabled) continue;
      const off = (p.notification_prefs && p.notification_prefs.disabledApps) || [];
      if (off.indexOf('recup') === -1) elegiveis.add(p.id);
    }

    let enviados = 0, falhados = 0;
    for (const dono of donos) {
      if (!elegiveis.has(dono)) continue;
      try {
        const meds = await rest(`recup_medicacao?select=*&owner_id=eq.${dono}&ativa=eq.true`);
        if (!meds || !meds.length) continue;
        const tomadas = await rest(`recup_tomas?select=medicacao_id,horario&owner_id=eq.${dono}&data=eq.${hoje}&tomado=eq.true`);
        const jaTomada = new Set<string>((tomadas || []).map((t: any) => `${t.medicacao_id}|${t.horario}`));

        for (const m of meds) {
          if (m.data_inicio && hoje < m.data_inicio) continue;
          if (m.data_fim && hoje > m.data_fim) continue;
          const hs: string[] = (m.horarios || []).slice().sort();
          for (let i = 0; i < hs.length; i++) {
            const h = hs[i];
            const mh = minDe(h);
            if (mh === null) continue;
            const atraso = agora - mh;
            if (atraso < 0 || atraso >= JANELA_MIN) continue; // ainda não é hora, ou já passou demasiado
            if (jaTomada.has(`${m.id}|${h}`)) continue;
            const n = m.data_inicio ? diasEntre(m.data_inicio, hoje) * hs.length + i + 1 : null;
            if (m.total_doses != null && n !== null && n > m.total_doses) continue; // tratamento já acabou

            // reservar o aviso (no máximo um por toma)
            const reserva = await rest('recup_lembretes?on_conflict=medicacao_id,data,horario', {
              method: 'POST',
              headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
              body: JSON.stringify({ owner_id: dono, medicacao_id: m.id, data: hoje, horario: h }),
            });
            if (!reserva || !reserva.length) continue; // já avisado

            const rotulo = m.total_doses != null && n !== null ? ` · Injeção ${n} de ${m.total_doses}` : '';
            const body = `💊 ${m.nome}${m.dose ? ' — ' + m.dose : ''} · ${h}${rotulo}`;
            let ok = false;
            try {
              const r = await fetch(`${SUPABASE_URL}/functions/v1/send-push`, {
                method: 'POST', headers: H,
                body: JSON.stringify({ title: '💊 Hora da medicação', body, profileIds: [dono] }),
              });
              ok = r.ok;
              if (!ok) console.error('[recup-lembretes] send-push HTTP', r.status, await r.text());
            } catch (e) {
              console.error('[recup-lembretes] send-push falhou:', e);
            }
            if (ok) {
              enviados++;
            } else {
              falhados++;
              // libertar a reserva para a próxima corrida tentar outra vez (dentro da janela)
              try {
                await rest(`recup_lembretes?medicacao_id=eq.${m.id}&data=eq.${hoje}&horario=eq.${encodeURIComponent(h)}`, { method: 'DELETE' });
              } catch (e) {
                console.error('[recup-lembretes] não consegui libertar a reserva:', e);
              }
            }
          }
        }
      } catch (e) {
        falhados++;
        console.error('[recup-lembretes] erro para um utilizador:', e);
      }
    }
    return json({ ok: true, avisos: enviados, falhados });
  } catch (err) {
    console.error('[recup-lembretes] erro geral:', err);
    return json({ ok: false, error: String(err) }, 500);
  }
});
