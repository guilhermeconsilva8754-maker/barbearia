-- Blue Blade: cadastro e cartões com RLS seguro.
-- Este modelo usa Supabase Auth. Crie o usuário do administrador em
-- Authentication > Users com este e-mail:
-- guilherme.consilva8754@gmail.com

create table if not exists public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null unique,
  phone text not null default '',
  stamps integer not null default 0 check (stamps between 0 and 6),
  guest_stamps integer not null default 0 check (guest_stamps between 0 and 3),
  created_at timestamptz not null default now()
);

alter table public.customers enable row level security;

drop policy if exists "customers_select_owner_or_admin" on public.customers;
create policy "customers_select_owner_or_admin"
on public.customers for select to authenticated
using (
  id = auth.uid()
  or lower(coalesce(auth.jwt() ->> 'email', '')) = 'guilherme.consilva8754@gmail.com'
);

drop policy if exists "customers_insert_owner" on public.customers;
create policy "customers_insert_owner"
on public.customers for insert to authenticated
with check (
  id = auth.uid()
  and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  and stamps = 0
  and guest_stamps = 0
);

drop policy if exists "customers_update_admin_only" on public.customers;
create policy "customers_update_admin_only"
on public.customers for update to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'guilherme.consilva8754@gmail.com')
with check (true);

drop policy if exists "customers_delete_admin_only" on public.customers;
create policy "customers_delete_admin_only"
on public.customers for delete to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'guilherme.consilva8754@gmail.com');

revoke all on public.customers from anon;
grant select, insert, update, delete on public.customers to authenticated;
