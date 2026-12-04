-- SQL 2 de 3 — app Recuperação: bucket privado 'recup' (ver cabeçalho de recup_1_tabelas.sql)
-- ───────────────────── SQL para correr — 2 de 3: bucket privado 'recup' ─────────────────────
-- Caminho: <auth.uid()>/<data>/<tipo>-<angulo>-<n>.jpg (a 1.ª pasta é o dono). Só JPEG, máx. 3 MB. Nunca público.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recup', 'recup', false, 3145728, array['image/jpeg'])
on conflict (id) do nothing;

create policy "recup: ler" on storage.objects for select to authenticated
  using (bucket_id = 'recup' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "recup: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'recup' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "recup: atualizar" on storage.objects for update to authenticated
  using (bucket_id = 'recup' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'recup' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "recup: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'recup' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

