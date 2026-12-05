-- ===================== SQL 2 de 3 — Recuperação: pré-requisitos do cron (SÓ SELECT) =====================
-- Esperado: pg_cron e pg_net presentes (ou disponíveis), service_role_key no Vault = 1, e nenhum job 'recup-lembretes' ainda.
select 'extensoes' as item, string_agg(extname, ', ' order by extname) as resultado
  from pg_extension where extname in ('pg_cron','pg_net')
union all
select 'vault service_role_key', count(*)::text from vault.decrypted_secrets where name = 'service_role_key'
union all
select 'jobs recup-lembretes', count(*)::text from cron.job where jobname = 'recup-lembretes';
