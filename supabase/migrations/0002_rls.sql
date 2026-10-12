-- =====================================================================
-- 0002_rls.sql — Row Level Security on all user-owned tables
-- Users can only read/modify their own rows.
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.job_analyses enable row level security;
alter table public.usage_records enable row level security;
alter table public.plans enable row level security;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
create policy "own profile select" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "own profile delete" on public.profiles
  for delete using (auth.uid() = id);

-- ---------------------------------------------------------------------
-- resumes
-- ---------------------------------------------------------------------
create policy "own resumes all" on public.resumes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- job_analyses
-- ---------------------------------------------------------------------
create policy "own analyses all" on public.job_analyses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- usage_records
-- ---------------------------------------------------------------------
create policy "own usage select" on public.usage_records
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- plans — read-only by anyone (public config)
-- ---------------------------------------------------------------------
create policy "plans readable" on public.plans
  for select using (true);
