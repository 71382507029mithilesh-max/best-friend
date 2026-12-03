-- Supabase Schema for "Find My Best Friend"
-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.quizzes (
  id text primary key,
  creator_name text not null,
  creator_key text not null,
  questions jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  quiz_id text not null references public.quizzes(id) on delete cascade,
  friend_name text not null,
  answers jsonb not null,
  score integer not null check (score >= 0 and score <= 10),
  percentage integer not null check (percentage >= 0 and percentage <= 100),
  created_at timestamptz not null default now()
);

create index if not exists responses_quiz_id_idx on public.responses (quiz_id, created_at desc);

alter table public.quizzes enable row level security;
alter table public.responses enable row level security;

-- Public read/insert policies for playful quiz sharing without login walls
drop policy if exists "Anyone can read quizzes" on public.quizzes;
create policy "Anyone can read quizzes"
  on public.quizzes for select
  using (true);

drop policy if exists "Anyone can create quizzes" on public.quizzes;
create policy "Anyone can create quizzes"
  on public.quizzes for insert
  with check (true);

drop policy if exists "Anyone can read quiz responses" on public.responses;
create policy "Anyone can read quiz responses"
  on public.responses for select
  using (true);

drop policy if exists "Anyone can submit quiz responses" on public.responses;
create policy "Anyone can submit quiz responses"
  on public.responses for insert
  with check (true);
