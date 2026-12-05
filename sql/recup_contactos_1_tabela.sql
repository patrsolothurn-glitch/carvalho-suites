-- app Recuperação: contactos de emergência (SQL 1 de 1). Só CREATE de uma tabela NOVA; não toca em nada existente.
-- Os dados (nomes e números) ficam só na base de dados.
-- Reverter (nada mais depende desta tabela): drop table public.recup_contactos;
begin;

create table public.recup_contactos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  relacao text not null check (length(btrim(relacao)) between 1 and 60),
  nome text check (nome is null or length(nome) <= 100),
  telefone text not null check (length(btrim(telefone)) between 9 and 30),
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recup_contactos_owner on public.recup_contactos (owner_id, ordem);

create trigger recup_contactos_touch before update on public.recup_contactos for each row execute function public.recup_touch();
alter table public.recup_contactos enable row level security;
revoke all on public.recup_contactos from public, anon;
grant select, insert, update, delete on public.recup_contactos to authenticated;
create policy recup_contactos_select on public.recup_contactos for select to authenticated using (owner_id = (select auth.uid()));
create policy recup_contactos_insert on public.recup_contactos for insert to authenticated with check (owner_id = (select auth.uid()));
create policy recup_contactos_update on public.recup_contactos for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy recup_contactos_delete on public.recup_contactos for delete to authenticated using (owner_id = (select auth.uid()));

commit;

-- Verificação (só SELECT). Esperado: 1 linha, rls_ligada = true, policies = 4, triggers = 1
select c.relname as tabela, c.relrowsecurity as rls_ligada,
       (select count(*) from pg_policies pp where pp.schemaname = 'public' and pp.tablename = c.relname) as policies,
       (select count(*) from pg_trigger tg where tg.tgrelid = c.oid and not tg.tgisinternal) as triggers
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'recup_contactos';
