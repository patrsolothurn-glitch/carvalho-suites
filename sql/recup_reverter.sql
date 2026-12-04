-- ===================== Reverter da app Recuperação — SÓ PARA DESFAZER — NÃO CORRER AGORA =====================
-- APAGA todas as tabelas recup_* COM OS DADOS (diário, medicação, tomas, fotos (linhas), consultas...) e as policies do bucket.
-- O bucket e os ficheiros das fotos apagam-se à mão no painel do Storage.
-- Não toca em mais nada da suite.
begin;
drop policy if exists "recup: ler" on storage.objects;
drop policy if exists "recup: enviar" on storage.objects;
drop policy if exists "recup: atualizar" on storage.objects;
drop policy if exists "recup: apagar" on storage.objects;
-- O bucket 'recup' apaga-se no painel do Supabase (Storage → recup → esvaziar → apagar): o SQL direto a storage.buckets é recusado.
drop table if exists public.recup_tomas, public.recup_medicacao, public.recup_checklist, public.recup_perguntas,
  public.recup_diario, public.recup_fotos, public.recup_consultas, public.recup_alertas, public.recup_config;
drop function if exists public.recup_touch();
commit;
