create table public.checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  input_text text not null
    check (char_length(input_text) <= 5000 and char_length(btrim(input_text)) > 0),
  image_url text,
  verdict text not null check (verdict in ('real', 'fake', 'uncertain')),
  confidence numeric not null check (confidence between 0 and 100),
  created_at timestamptz not null default now()
);

create index checks_user_created_at_idx
  on public.checks (user_id, created_at desc);

alter table public.checks enable row level security;

grant select, insert, delete on public.checks to authenticated;

create policy "Users can read their own checks"
  on public.checks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own checks"
  on public.checks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own checks"
  on public.checks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
