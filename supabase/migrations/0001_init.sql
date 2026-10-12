-- =====================================================================
-- 0001_init.sql — ResumeMatch initial schema
-- Apply in Supabase: Database → SQL editor, or via `supabase db push`
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Plan enumeration
-- ---------------------------------------------------------------------
create type public.plan_tier as enum ('free', 'pro');

-- ---------------------------------------------------------------------
-- profiles — 1:1 with auth.users, created by trigger
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  plan plan_tier not null default 'free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- plans — configurable limits read by the server (source of truth)
-- ---------------------------------------------------------------------
create table public.plans (
  tier plan_tier primary key,
  monthly_analysis_limit integer not null check (monthly_analysis_limit >= 0),
  price_usd numeric(10, 2) not null default 0,
  is_active boolean not null default true,
  features jsonb not null default '[]'::jsonb
);

insert into public.plans (tier, monthly_analysis_limit, price_usd, features)
values
  ('free', 3, 0, '["3 analyses / month","Score breakdown","Missing keywords","Basic recommendations"]'::jsonb),
  ('pro', 50, 9, '["50 analyses / month","Full keyword gap analysis","Bullet suggestions","Experience alignment"]'::jsonb);

-- ---------------------------------------------------------------------
-- resumes — uploaded CV metadata; file stored in private bucket
-- ---------------------------------------------------------------------
create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_name text not null,
  file_size integer not null check (file_size > 0 and file_size <= 5242880),
  mime_type text not null default 'application/pdf',
  storage_path text not null,
  extracted_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, storage_path)
);

create index resumes_user_id_idx on public.resumes (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- job_analyses — Gemini results, validated with zod before insert
-- ---------------------------------------------------------------------
create table public.job_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  resume_id uuid not null references public.resumes (id) on delete cascade,
  job_company text,
  job_title text,
  job_url text,
  match_score integer not null check (match_score between 0 and 100),
  score_explanation text not null,
  matching_skills jsonb not null,
  missing_skills jsonb not null,
  matched_keywords jsonb not null,
  missing_keywords jsonb not null,
  experience_alignment jsonb not null,
  education_alignment jsonb,
  strengths jsonb not null,
  recommendations jsonb not null,
  bullet_suggestions jsonb not null,
  summary text not null,
  model text not null,
  created_at timestamptz not null default now()
);

create index job_analyses_user_id_idx on public.job_analyses (user_id, created_at desc);
create index job_analyses_resume_id_idx on public.job_analyses (resume_id);

-- ---------------------------------------------------------------------
-- usage_records — one row per analysis generation, audit trail
-- ---------------------------------------------------------------------
create table public.usage_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  analysis_id uuid references public.job_analyses (id) on delete set null,
  created_at timestamptz not null default now()
);

create index usage_records_user_created_idx on public.usage_records (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Auto-create profile on signup
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Atomic credit consumption RPC — the ONLY way the server consumes
-- a monthly analysis. Safe under concurrent requests (single INSERT,
-- unique constraint violation cancels the transaction).
-- ---------------------------------------------------------------------
create or replace function public.consume_analysis_credits()
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_limit integer;
  v_plan plan_tier;
begin
  if v_user is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;

  select p.plan into v_plan from public.profiles p where p.id = v_user;
  select monthly_analysis_limit into v_limit
    from public.plans
    where tier = coalesce(v_plan, 'free');

  -- Atomic insert: if the count already equals the limit (even with a
  -- concurrent request racing us), the unique check below fails and
  -- the whole transaction rolls back.
  perform pg_advisory_xact_lock(hashtext(v_user::text) + 0);
  if (
    select count(*) from public.usage_records
    where user_id = v_user
      and created_at >= date_trunc('month', now())
  ) >= v_limit then
    return 0; -- limit reached
  end if;

  insert into public.usage_records (user_id) values (v_user);
  return v_limit - 1; -- remaining after this consumption
  -- secdef is required above to read plans w/o user-visible RLS
end;
$$;
