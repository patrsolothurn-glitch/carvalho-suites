-- ===================== SÓ PARA DESFAZER — NÃO CORRER AGORA =====================
-- Reverte sql/43_tabelas_base.sql. AVISO: APAGA as duas tabelas e TODAS as folhas e modelos que tiverem.
-- Sem as tabelas, a app Carvalho Tabelas mostra o erro real ao carregar até as tabelas existirem outra vez.
-- Não afeta nenhuma outra tabela.
begin;
drop table if exists public.tabelas_docs cascade;
drop table if exists public.tabelas_modelos cascade;
drop function if exists public.tabelas_docs_antes_update();
drop function if exists public.tabelas_modelos_antes_update();
commit;
