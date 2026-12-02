-- SÓ PARA DESFAZER — NÃO CORRER AGORA. Remove a coluna apagado_em (as folhas que estiverem no Lixo passam a contar como ativas ao voltar à app antiga:
-- antes de reverter, restaura-as ou apaga-as de vez no ecrã «Lixo»).
begin;
drop index if exists public.tabelas_docs_apagado_idx;
drop index if exists public.tabelas_modelos_apagado_idx;
alter table public.tabelas_docs drop column if exists apagado_em;
alter table public.tabelas_modelos drop column if exists apagado_em;
commit;
