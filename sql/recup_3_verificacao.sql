-- SQL 3 de 3 — app Recuperação: verificação (só SELECT)
-- ───────────────────── SQL para correr — 3 de 3: verificação (só SELECT) ─────────────────────
-- Esperado: 9 linhas com rls_ligada = true, 4 policies e 1 trigger cada; bucket 'recup' privado; 4 policies "recup: *".
select c.relname as tabela, c.relrowsecurity as rls_ligada,
       (select count(*) from pg_policies pp where pp.schemaname = 'public' and pp.tablename = c.relname) as policies,
       (select count(*) from pg_trigger tg where tg.tgrelid = c.oid and not tg.tgisinternal) as triggers
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname like 'recup\_%' and c.relkind = 'r'
order by 1;

select b.id, b.public, b.file_size_limit, b.allowed_mime_types,
       (select count(*) from pg_policies pp where pp.schemaname = 'storage' and pp.tablename = 'objects' and pp.policyname like 'recup: %') as policies_storage
from storage.buckets b where b.id = 'recup';
