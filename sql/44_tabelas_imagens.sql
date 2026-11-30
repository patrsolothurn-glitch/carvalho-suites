-- ===================== SQL 3 — Carvalho Tabelas: bucket de imagens (AINDA NÃO CORRIDO) =====================
-- Só é preciso para o Passo 2 (blocos de imagem). Cria o bucket PRIVADO tabelas-imagens (só JPEG, máximo 3 MB por ficheiro)
-- e 4 policies novas em storage.objects. Caminho: <auth.uid()>/<id da folha>/<ficheiro>.jpg (a primeira pasta é o dono,
-- como em voz e saude-docs). Só o admin dono lê/envia/atualiza/apaga (public.is_admin_user() existe e o authenticated executa-a,
-- confirmado por consulta de catálogo). Leitura por URL assinado de curta duração, nunca público.
-- Verificado antes: o bucket tabelas-imagens e as policies "tabelas-imagens: *" não existem (buckets atuais: fitness-fotos, saude-docs, voz, wplan).
-- Não toca em nenhum bucket nem policy existente. Os ficheiros do bucket NÃO entram no backup diário (backup.yml só exporta linhas de tabelas).
-- Reverter: sql/44_tabelas_imagens_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tabelas-imagens', 'tabelas-imagens', false, 3145728, array['image/jpeg'])
on conflict (id) do nothing;

create policy "tabelas-imagens: ler" on storage.objects for select to authenticated
  using (bucket_id = 'tabelas-imagens' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_admin_user());
create policy "tabelas-imagens: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'tabelas-imagens' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_admin_user());
create policy "tabelas-imagens: atualizar" on storage.objects for update to authenticated
  using (bucket_id = 'tabelas-imagens' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_admin_user())
  with check (bucket_id = 'tabelas-imagens' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_admin_user());
create policy "tabelas-imagens: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'tabelas-imagens' and (storage.foldername(name))[1] = (select auth.uid())::text and public.is_admin_user());

commit;

-- verificação (esperado: 1 linha de bucket privado com limite 3145728; 4 policies)
select 'bucket' as item, to_jsonb(b) - 'owner' - 'owner_id' - 'created_at' - 'updated_at' as resultado
  from storage.buckets b where b.id = 'tabelas-imagens'
union all
select 'policies', to_jsonb(count(*)) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'tabelas-imagens:%';
