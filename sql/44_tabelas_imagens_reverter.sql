-- ===================== SÓ PARA DESFAZER — NÃO CORRER AGORA =====================
-- Reverte sql/44_tabelas_imagens.sql: remove as 4 policies. O bucket, se já tiver ficheiros, apaga-se pelo painel do Storage.
begin;
drop policy if exists "tabelas-imagens: ler" on storage.objects;
drop policy if exists "tabelas-imagens: enviar" on storage.objects;
drop policy if exists "tabelas-imagens: atualizar" on storage.objects;
drop policy if exists "tabelas-imagens: apagar" on storage.objects;
commit;
