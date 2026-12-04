-- ===================== SQL — app Recuperação (AINDA NÃO CORRIDO) =====================
-- 3 ficheiros, por esta ordem: recup_1_tabelas.sql, recup_2_bucket.sql, recup_3_verificacao.sql (correm pelo workflow
-- manual run-sql.yml, autorizado pelo utilizador para este trabalho).
-- É SÓ CREATE: 9 tabelas NOVAS (recup_*), 1 função nova (recup_touch), 9 triggers, índices, 36 policies de tabela,
-- 1 bucket NOVO (recup) e 4 policies novas em storage.objects. Não altera nem apaga nada que exista.
-- Verificado no repo antes: não existe nenhuma tabela, função ou bucket recup* em sql/ nem no código.
-- RLS: authenticated e owner_id = auth.uid() em SELECT/INSERT/UPDATE/DELETE (cada utilizador só vê o que é seu).
-- Colunas além das do pedido: recup_config.seed_feito (marca de que a checklist e os sinais de alerta já foram
-- pré-preenchidos, para não voltarem se forem apagados).
-- recup_config.data_operacao e .pe ficam SEM valor por defeito: o repositório é público e não leva dados pessoais;
-- a app pede-os na 1.ª abertura.
-- Até este SQL correr, a app mostra "Não foi possível carregar" (sem estragar nada).
-- Os ficheiros do bucket NÃO entram no backup diário (backup.yml só exporta linhas de tabelas).
-- Reverter: sql/recup_reverter.sql (SÓ PARA DESFAZER — NÃO CORRER AGORA).

-- ───────────────────── SQL para correr — 1 de 3: tabelas, trigger e RLS ─────────────────────
begin;

create or replace function public.recup_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create table public.recup_config (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data_operacao date,
  pe text check (pe in ('esquerdo','direito')),
  ativo boolean not null default true,
  carga_atual text check (carga_atual in ('sem apoio','parcial','total')),
  sapato_atual text check (sapato_atual in ('pós-op','largo','normal')),
  proximo_sapato_data date,
  telefone_hospital text check (length(telefone_hospital) <= 40),
  telefone_medico text check (length(telefone_medico) <= 40),
  seed_feito boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id)                                   -- uma linha por utilizador
);

create table public.recup_checklist (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null check (length(btrim(titulo)) between 1 and 300),
  prazo_dias_antes int check (prazo_dias_antes between 0 and 365),   -- null = sem prazo
  feito boolean not null default false,
  ordem int not null default 0,
  nota text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recup_perguntas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto text not null check (length(btrim(texto)) between 1 and 1000),
  respondida boolean not null default false,
  resposta text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recup_medicacao (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null check (length(btrim(nome)) between 1 and 200),
  dose text,
  horarios text[] not null default '{}',               -- ex.: {'08:00','20:00'}
  data_inicio date,
  data_fim date,
  total_doses int check (total_doses > 0),             -- só injeções
  stock int check (stock >= 0),
  nota text,
  ativa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recup_tomas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  medicacao_id uuid not null references public.recup_medicacao(id) on delete cascade,
  data date not null,
  horario text not null,
  tomado boolean not null default false,
  hora_real timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (medicacao_id, data, horario)                 -- uma toma por medicação/dia/horário (a app faz upsert)
);

create table public.recup_diario (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data date not null,
  dor_manha int check (dor_manha between 0 and 10),
  dor_tarde int check (dor_tarde between 0 and 10),
  dor_noite int check (dor_noite between 0 and 10),
  inchaco int check (inchaco between 0 and 3),
  sono int check (sono between 1 and 5),
  energia int check (energia between 1 and 5),
  humor int check (humor between 1 and 5),
  horas_pe_elevado numeric(4,1) check (horas_pe_elevado between 0 and 24),
  nota text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, data)                              -- um registo por dia
);

create table public.recup_fotos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data date not null,
  tipo text not null check (tipo in ('antes','depois')),
  angulo text not null check (angulo in ('cima','lado','frente')),
  path text not null check (path not like '%;base64,%'),   -- só o caminho no Storage, nunca a imagem
  nota text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recup_consultas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data date not null,
  hora text,
  tipo text check (tipo in ('controlo','tirar pontos','raio-X','fisio','outro')),
  local text,
  nota text,
  feita boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recup_alertas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto text not null check (length(btrim(texto)) between 1 and 500),
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recup_checklist_owner on public.recup_checklist (owner_id, ordem);
create index recup_medicacao_owner on public.recup_medicacao (owner_id);
create index recup_tomas_owner_data on public.recup_tomas (owner_id, data);
create index recup_diario_owner_data on public.recup_diario (owner_id, data desc);
create index recup_fotos_owner_data on public.recup_fotos (owner_id, data desc);
create index recup_consultas_owner_data on public.recup_consultas (owner_id, data);
create index recup_alertas_owner on public.recup_alertas (owner_id, ordem);

-- updated_at + RLS (4 policies por tabela) para as 9 tabelas
do $$
declare t text;
begin
  foreach t in array array['recup_config','recup_checklist','recup_perguntas','recup_medicacao','recup_tomas','recup_diario','recup_fotos','recup_consultas','recup_alertas']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.recup_touch()', t || '_touch', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (owner_id = (select auth.uid()))', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (owner_id = (select auth.uid()))', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (owner_id = (select auth.uid()))', t || '_delete', t);
  end loop;
end $$;

commit;

