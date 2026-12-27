create table public.robpress_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.robpress_data enable row level security;
grant select, insert, update on public.robpress_data to authenticated;
create policy "Own tracker read" on public.robpress_data for select to authenticated using ((select auth.uid()) = user_id);
create policy "Own tracker insert" on public.robpress_data for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Own tracker update" on public.robpress_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
