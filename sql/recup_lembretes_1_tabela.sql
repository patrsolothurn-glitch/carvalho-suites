-- ===================== SQL 1 de 3 — Recuperação: registo de lembretes enviados (PR 2) — AINDA NÃO CORRIDO =====================
-- Uma tabela NOVA (recup_lembretes), só usada pela Edge Function recup-lembretes (chave de serviço) para nunca enviar
-- dois lembretes da mesma toma. RLS ligada e SEM policies: a app (authenticated/anon) não a vê nem escreve; a chave de
-- serviço ignora a RLS. Não toca em nada existente. Depende de recup_medicacao (SQL da PR 1, já corrido).
-- Reverter: sql/recup_lembretes_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).
begin;

create table public.recup_lembretes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  medicacao_id uuid not null references public.recup_medicacao(id) on delete cascade,
  data date not null,
  horario text not null,
  enviado_em timestamptz not null default now(),
  unique (medicacao_id, data, horario)
);
create index recup_lembretes_data on public.recup_lembretes (data);

alter table public.recup_lembretes enable row level security;
revoke all on public.recup_lembretes from public, anon, authenticated;

commit;

-- verificação (esperado: rls_ligada = true, policies = 0)
select c.relname, c.relrowsecurity as rls_ligada,
       (select count(*) from pg_policies pp where pp.schemaname = 'public' and pp.tablename = c.relname) as policies
from pg_class c where c.oid = 'public.recup_lembretes'::regclass;
