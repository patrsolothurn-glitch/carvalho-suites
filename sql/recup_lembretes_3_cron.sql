-- ===================== SQL 3 de 3 — Recuperação: agendar o lembrete de 5 em 5 minutos — AINDA NÃO CORRIDO =====================
-- Só corre DEPOIS de a Edge Function estar publicada (supabase functions deploy recup-lembretes) e do SQL 1 e 2.
-- Mesmo padrão de supabase/pollen.sql: a chave de serviço vem do Vault (nunca está neste ficheiro). O project ref é o
-- do endereço público do projeto (já está em backup.yml e head.html). Se o job já existir, é substituído.
-- Reverter: sql/recup_lembretes_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('recup-lembretes')
where exists (select 1 from cron.job where jobname = 'recup-lembretes');

select cron.schedule(
  'recup-lembretes',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://qtynznppkxjmihxiquze.supabase.co/functions/v1/recup-lembretes',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  );
  $$
);

-- verificação (esperado: 1 linha, ativo = true)
select jobid, jobname, schedule, active from cron.job where jobname = 'recup-lembretes';
