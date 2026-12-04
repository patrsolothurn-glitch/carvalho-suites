-- ===================== SÓ PARA DESFAZER — NÃO CORRER AGORA =====================
-- Reverte sql/46_hauswart_docs.sql.
-- ATENÇÃO — O QUE PODE PARTIR: apaga as 3 tabelas NOVAS e TUDO o que lá estiver (modelos, arquivo de avisos impressos e a lista de ficheiros),
-- a função hwd_touch e as 4 policies do bucket. Não toca em hauswart_data, hwx_*, faturas, preços, trabalhos nem materiais.
-- O bucket hauswart-docs NÃO é apagado aqui: se já tiver ficheiros, esvazia-o e apaga-o pelo painel do Storage do Supabase
-- (um «delete from storage.buckets» falha enquanto houver objetos). Os ficheiros apagados pelo painel não voltam.
-- Faz antes um backup (ou confirma o backup da noite). Depois disto a app volta a mostrar «Base de dados por atualizar».
begin;

drop policy if exists "hauswart-docs: ler" on storage.objects;
drop policy if exists "hauswart-docs: enviar" on storage.objects;
drop policy if exists "hauswart-docs: atualizar" on storage.objects;
drop policy if exists "hauswart-docs: apagar" on storage.objects;

drop table if exists public.hwd_arquivo;      -- primeiro: referencia hwd_modelos
drop table if exists public.hwd_ficheiros;
drop table if exists public.hwd_modelos;
drop function if exists public.hwd_touch();

commit;
