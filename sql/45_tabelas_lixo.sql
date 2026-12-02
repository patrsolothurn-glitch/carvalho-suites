-- ===================== SQL 45 — Carvalho Tabelas: «Lixo» (apagar passa a ser reversível durante 30 dias) =====================
-- AINDA NÃO CORRIDO (só depois de o utilizador confirmar). Aditivo: uma coluna nova, anulável, em cada uma das 2 tabelas da app.
-- Não altera RLS, policies, triggers nem dados. Sem esta coluna a app continua a apagar como antes (apaga de vez, com confirmação).
-- O trigger tabelas_docs_antes_update já existente trata apagado_em como qualquer outra coluna (muda «editado», não «conteudo_editado»).
-- Reverter: sql/45_tabelas_lixo_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).
begin;
alter table public.tabelas_docs add column if not exists apagado_em timestamptz;
alter table public.tabelas_modelos add column if not exists apagado_em timestamptz;
create index if not exists tabelas_docs_apagado_idx on public.tabelas_docs (member_id, apagado_em);
create index if not exists tabelas_modelos_apagado_idx on public.tabelas_modelos (member_id, apagado_em);
commit;
