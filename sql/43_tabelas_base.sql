-- ===================== SQL 2 — Carvalho Tabelas: tabelas base (JÁ CORRIDO pelo utilizador em 2026-11-30) =====================
-- Cópia de documentação do SQL corrido no Supabase (src/25-app-tabelas.js). Duas tabelas NOVAS (tabelas_docs, tabelas_modelos),
-- 2 funções + 2 triggers, 3 índices, RLS e 4 policies por tabela. Não toca em nenhuma tabela existente.
-- Resultado da verificação que o utilizador devolveu: tabelas_docs e tabelas_modelos com rls_ligada = true, 4 policies e 1 trigger cada.
-- RLS: só o admin dono (profiles.is_admin e profiles.member_id = member_id da linha), como sql/42.
-- Colunas de controlo (preenchidas pelo trigger, a app nunca as envia):
--   editado           muda com qualquer alteração exceto marcar como impresso (serve ao compare-and-swap entre aparelhos);
--   conteudo_editado  muda só se titulo, data_doc, orientacao ou blocos mudarem;
--   impresso_em       posto pelo servidor ao marcar como impresso.
-- "Alterada depois de impressa" = estado_impressao = 'impresso' e conteudo_editado > impresso_em (calculado na app).
-- blocos recusa texto com ';base64,' e mais de 1 000 000 caracteres: imagens vão para o Storage (ver sql/44), na tabela só o caminho.
-- Reverter: sql/43_tabelas_base_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).

begin;

create table public.tabelas_docs (
  id uuid primary key default gen_random_uuid(),
  member_id text not null check (member_id in ('patricio','esposa','lucas','liam')),
  titulo text not null default '' check (length(titulo) <= 200),
  data_doc date not null,
  orientacao text not null default 'vertical' check (orientacao in ('vertical','horizontal')),
  etiqueta text not null default '' check (length(etiqueta) <= 60),
  estado_impressao text not null default 'por_imprimir' check (estado_impressao in ('por_imprimir','impresso')),
  impresso_em timestamptz,
  imprimir_ate date,
  blocos jsonb not null default '[]'::jsonb
    check (jsonb_typeof(blocos) = 'array' and length(blocos::text) <= 1000000 and blocos::text not like '%;base64,%'),
  criado timestamptz not null default now(),
  editado timestamptz not null default now(),
  conteudo_editado timestamptz not null default now(),
  check ((estado_impressao = 'impresso') = (impresso_em is not null))
);

create table public.tabelas_modelos (
  id uuid primary key default gen_random_uuid(),
  member_id text not null check (member_id in ('patricio','esposa','lucas','liam')),
  nome text not null check (length(btrim(nome)) between 1 and 200),
  orientacao text not null default 'vertical' check (orientacao in ('vertical','horizontal')),
  blocos jsonb not null default '[]'::jsonb
    check (jsonb_typeof(blocos) = 'array' and length(blocos::text) <= 1000000 and blocos::text not like '%;base64,%'),
  criado timestamptz not null default now(),
  editado timestamptz not null default now()
);

create index tabelas_docs_data_idx on public.tabelas_docs (member_id, data_doc desc);
create index tabelas_docs_estado_idx on public.tabelas_docs (member_id, estado_impressao);
create index tabelas_modelos_nome_idx on public.tabelas_modelos (member_id, nome);

create function public.tabelas_docs_antes_update() returns trigger
language plpgsql set search_path = public as $$
begin
  -- conteudo_editado: só muda se o conteúdo impresso mudou
  if new.titulo is distinct from old.titulo
     or new.data_doc is distinct from old.data_doc
     or new.orientacao is distinct from old.orientacao
     or new.blocos is distinct from old.blocos then
    new.conteudo_editado := now();
  else
    new.conteudo_editado := old.conteudo_editado;
  end if;

  -- editado: muda com qualquer alteração, exceto marcar como impresso
  if (to_jsonb(new) - 'estado_impressao' - 'impresso_em' - 'editado' - 'conteudo_editado')
     is distinct from (to_jsonb(old) - 'estado_impressao' - 'impresso_em' - 'editado' - 'conteudo_editado') then
    new.editado := now();
  else
    new.editado := old.editado;
  end if;

  -- impresso_em: posto pelo servidor
  if new.estado_impressao = 'por_imprimir' then
    new.impresso_em := null;
  elsif old.estado_impressao is distinct from 'impresso' or new.impresso_em is distinct from old.impresso_em then
    new.impresso_em := now();
  else
    new.impresso_em := old.impresso_em;
  end if;
  return new;
end $$;

create function public.tabelas_modelos_antes_update() returns trigger
language plpgsql set search_path = public as $$
begin
  new.editado := now();
  return new;
end $$;

create trigger tabelas_docs_antes_update before update on public.tabelas_docs
  for each row execute function public.tabelas_docs_antes_update();
create trigger tabelas_modelos_antes_update before update on public.tabelas_modelos
  for each row execute function public.tabelas_modelos_antes_update();

alter table public.tabelas_docs enable row level security;
alter table public.tabelas_modelos enable row level security;
revoke all on public.tabelas_docs from anon;
revoke all on public.tabelas_modelos from anon;
grant select, insert, update, delete on public.tabelas_docs to authenticated;
grant select, insert, update, delete on public.tabelas_modelos to authenticated;

create policy "tabelas_docs: dono lê" on public.tabelas_docs for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_docs.member_id));
create policy "tabelas_docs: dono cria" on public.tabelas_docs for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_docs.member_id));
create policy "tabelas_docs: dono edita" on public.tabelas_docs for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_docs.member_id))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_docs.member_id));
create policy "tabelas_docs: dono apaga" on public.tabelas_docs for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_docs.member_id));

create policy "tabelas_modelos: dono lê" on public.tabelas_modelos for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_modelos.member_id));
create policy "tabelas_modelos: dono cria" on public.tabelas_modelos for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_modelos.member_id));
create policy "tabelas_modelos: dono edita" on public.tabelas_modelos for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_modelos.member_id))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_modelos.member_id));
create policy "tabelas_modelos: dono apaga" on public.tabelas_modelos for delete to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin and p.member_id = tabelas_modelos.member_id));

commit;
