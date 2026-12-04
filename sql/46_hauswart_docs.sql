-- ===================== SQL 46 — Hauswart: «Documentos» (Modelos + Arquivo + Ficheiros) — AINDA NÃO CORRIDO =====================
-- Para correr UMA vez no SQL Editor do Supabase, pelo utilizador (o Claude nunca corre SQL). Cobre as 3 partes da pasta «Documentos»
-- do Hauswart (src/26-app-hauswart-docs.js): Modelos (hwd_modelos), Arquivo de avisos impressos (hwd_arquivo) e Ficheiros (hwd_ficheiros + bucket).
-- É SÓ CREATE: 3 tabelas NOVAS, 1 função nova (hwd_touch), 1 trigger, 3 índices, 12 policies de tabela, 1 bucket NOVO e 4 policies novas
-- em storage.objects. Não altera nem apaga nada que exista (hauswart_data, hwx_*, faturas, preços, trabalhos, materiais ficam intactos).
-- RLS: só o admin (public.is_admin_user(), a mesma função das policies de sql/31 e do bucket de sql/44), 4 policies por tabela como sql/43.
-- A função public.is_admin_user() não é criada em nenhum ficheiro de sql/ (já existia na base quando sql/31 foi corrido a 15/10/2026);
-- por isso o bloco abaixo PARA com um erro claro, sem criar nada, se ela não existir (a transação inteira é desfeita).
-- Até este SQL correr, a app mostra «Base de dados por atualizar — correr sql/46_hauswart_docs.sql» (sem estragar nada).
-- Os ficheiros do bucket NÃO entram no backup diário (backup.yml só exporta linhas de tabelas).
-- Reverter: sql/46_hauswart_docs_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).

begin;

do $$
begin
  if to_regprocedure('public.is_admin_user()') is null then
    raise exception 'Abortado, nada foi criado: a função public.is_admin_user() não existe nesta base.';
  end if;
end $$;

-- ───────── 1) Modelos ─────────
create table public.hwd_modelos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(btrim(titulo)) between 1 and 200),
  tipo text not null check (tipo in ('aviso','ferien','contrato','outro')),
  cabecalho text not null default '' check (length(cabecalho) <= 500),
  texto_antes text not null default '' check (length(texto_antes) <= 3000),
  linha_datas text not null default '' check (length(linha_datas) <= 500),   -- com os marcadores {VON} e {BIS}
  texto_depois text not null default '' check (length(texto_depois) <= 3000),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ───────── 2) Arquivo (cópia exata do que foi impresso; não se edita) ─────────
create table public.hwd_arquivo (
  id uuid primary key default gen_random_uuid(),
  modelo_id uuid references public.hwd_modelos(id) on delete set null,   -- apagar o modelo não apaga o Arquivo
  titulo text not null check (length(btrim(titulo)) between 1 and 200),
  tipo text not null check (tipo in ('aviso','ferien','contrato','outro')),
  conteudo jsonb not null check (jsonb_typeof(conteudo) = 'object' and length(conteudo::text) <= 20000),
  data_de date,
  data_ate date,
  impresso_em timestamptz not null default now(),
  check (data_de is null or data_ate is null or data_ate >= data_de)
);

-- ───────── 3) Ficheiros (PDF, Word, fotos; o ficheiro vai para o bucket, aqui só o caminho) ─────────
create table public.hwd_ficheiros (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(btrim(titulo)) between 1 and 200),
  tipo text not null check (tipo in ('aviso','ferien','contrato','outro')),
  nota text check (nota is null or length(nota) <= 2000),
  storage_path text not null unique check (length(storage_path) between 1 and 400),
  nome_original text check (nome_original is null or length(nome_original) <= 300),
  mime text check (mime is null or length(mime) <= 150),
  tamanho int check (tamanho is null or tamanho between 0 and 10485760),
  criado_em timestamptz not null default now()
);

create index hwd_modelos_tipo_idx on public.hwd_modelos (tipo, titulo);
create index hwd_arquivo_impresso_idx on public.hwd_arquivo (impresso_em desc);
create index hwd_ficheiros_criado_idx on public.hwd_ficheiros (criado_em desc);

create function public.hwd_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  return new;
end $$;
create trigger hwd_modelos_antes_update before update on public.hwd_modelos
  for each row execute function public.hwd_touch();

alter table public.hwd_modelos enable row level security;
alter table public.hwd_arquivo enable row level security;
alter table public.hwd_ficheiros enable row level security;
revoke all on public.hwd_modelos from anon;
revoke all on public.hwd_arquivo from anon;
revoke all on public.hwd_ficheiros from anon;
grant select, insert, update, delete on public.hwd_modelos to authenticated;
grant select, insert, update, delete on public.hwd_arquivo to authenticated;
grant select, insert, update, delete on public.hwd_ficheiros to authenticated;

create policy "hwd_modelos: admin lê" on public.hwd_modelos for select to authenticated using (public.is_admin_user());
create policy "hwd_modelos: admin cria" on public.hwd_modelos for insert to authenticated with check (public.is_admin_user());
create policy "hwd_modelos: admin edita" on public.hwd_modelos for update to authenticated using (public.is_admin_user()) with check (public.is_admin_user());
create policy "hwd_modelos: admin apaga" on public.hwd_modelos for delete to authenticated using (public.is_admin_user());

create policy "hwd_arquivo: admin lê" on public.hwd_arquivo for select to authenticated using (public.is_admin_user());
create policy "hwd_arquivo: admin cria" on public.hwd_arquivo for insert to authenticated with check (public.is_admin_user());
create policy "hwd_arquivo: admin edita" on public.hwd_arquivo for update to authenticated using (public.is_admin_user()) with check (public.is_admin_user());
create policy "hwd_arquivo: admin apaga" on public.hwd_arquivo for delete to authenticated using (public.is_admin_user());

create policy "hwd_ficheiros: admin lê" on public.hwd_ficheiros for select to authenticated using (public.is_admin_user());
create policy "hwd_ficheiros: admin cria" on public.hwd_ficheiros for insert to authenticated with check (public.is_admin_user());
create policy "hwd_ficheiros: admin edita" on public.hwd_ficheiros for update to authenticated using (public.is_admin_user()) with check (public.is_admin_user());
create policy "hwd_ficheiros: admin apaga" on public.hwd_ficheiros for delete to authenticated using (public.is_admin_user());

-- ───────── 4) Bucket PRIVADO hauswart-docs (10 MB; PDF, JPEG, PNG, Word) ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hauswart-docs', 'hauswart-docs', false, 10485760,
  array['application/pdf','image/jpeg','image/png','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy "hauswart-docs: ler" on storage.objects for select to authenticated
  using (bucket_id = 'hauswart-docs' and public.is_admin_user());
create policy "hauswart-docs: enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'hauswart-docs' and public.is_admin_user());
create policy "hauswart-docs: atualizar" on storage.objects for update to authenticated
  using (bucket_id = 'hauswart-docs' and public.is_admin_user())
  with check (bucket_id = 'hauswart-docs' and public.is_admin_user());
create policy "hauswart-docs: apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'hauswart-docs' and public.is_admin_user());

commit;

-- ───────── Verificação (depois do commit; só SELECT) ─────────
-- Esperado: 3 tabelas com rls_ligada = true e 4 policies cada; hwd_modelos com 1 trigger; 1 bucket privado com limite 10485760; 4 policies de storage.
select 'tabela' as item, c.relname::text as nome,
       jsonb_build_object('rls_ligada', c.relrowsecurity,
                          'policies', (select count(*) from pg_policies pp where pp.schemaname = 'public' and pp.tablename = c.relname),
                          'triggers', (select count(*) from pg_trigger t where t.tgrelid = c.oid and not t.tgisinternal)) as resultado
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname in ('hwd_modelos', 'hwd_arquivo', 'hwd_ficheiros')
union all
select 'bucket', b.id::text, to_jsonb(b) - 'owner' - 'owner_id' - 'created_at' - 'updated_at' from storage.buckets b where b.id = 'hauswart-docs'
union all
select 'policies storage', 'hauswart-docs', to_jsonb(count(*)) from pg_policies
  where schemaname = 'storage' and tablename = 'objects' and policyname like 'hauswart-docs:%'
order by 1, 2;
