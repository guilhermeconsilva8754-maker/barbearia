-- ============================================================
-- Blue Blade Barbearia - tabelas do banco (Supabase)
-- Como usar: painel do Supabase > SQL Editor > New query
--            > cola este arquivo inteiro > Run (botao azul)
-- ============================================================

-- Clientes cadastrados (login + cartao fidelidade do admin)
create table if not exists public.customers (
  id            uuid primary key default gen_random_uuid(),
  name          text,
  email         text unique not null,
  phone         text,
  stamps        int not null default 0,
  guest_stamps  int not null default 0,
  created_at    timestamptz not null default now()
);

-- Agenda de contatos do barbeiro
create table if not exists public.contacts (
  id          text primary key,
  owner_email text,
  name        text,
  phone       text,
  created_at  timestamptz not null default now()
);

-- Horarios reservados (evita dois clientes no mesmo horario)
create table if not exists public.bookings (
  id          text primary key,
  date        date,
  time        text,
  email       text,
  created_at  timestamptz not null default now()
);

-- Permissoes: o site (chave anon, publica) pode ler e escrever.
-- ATENCAO: projeto escolar/demo. Para uso real com clientes de verdade,
-- o certo e login com Supabase Auth (evoluir depois).
alter table public.customers enable row level security;
alter table public.contacts  enable row level security;
alter table public.bookings  enable row level security;

drop policy if exists "anon_all_customers" on public.customers;
create policy "anon_all_customers" on public.customers
  for all using (true) with check (true);

drop policy if exists "anon_all_contacts" on public.contacts;
create policy "anon_all_contacts" on public.contacts
  for all using (true) with check (true);

drop policy if exists "anon_all_bookings" on public.bookings;
create policy "anon_all_bookings" on public.bookings
  for all using (true) with check (true);
