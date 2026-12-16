-- init schema
-- As Told: recipes, passages (pgvector), gap questions, invites, ask log, rate limits.
-- Writes go through service_role server code only; anon/authenticated get select-only
-- grants on demo/owned rows (enforced by the policies below).

create extension if not exists "vector" with schema extensions cascade;

-- ---------------------------------------------------------------- recipes
create table public.recipes (
  id                 uuid primary key default gen_random_uuid(),
  slug               text not null unique,
  owner_id           text references auth."user"(id) on delete cascade,
  title              text not null,
  cook_name          text not null,
  is_demo            boolean not null default false,
  status             text not null default 'draft'
                     check (status in ('draft', 'processing', 'finalizing', 'ready', 'failed')),
  audio_key          text,
  audio_format       text,
  audio_mime         text,
  duration_ms        integer not null default 0,
  transcribe_job_name text,
  processing_error   text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index recipes_owner_id_idx on public.recipes (owner_id);
create index recipes_demo_idx on public.recipes (is_demo) where (is_demo = true);

alter table public.recipes enable row level security;

create policy "recipes_anon_demo_select" on public.recipes
  for select to anon using (is_demo = true);

create policy "recipes_auth_select" on public.recipes
  for select to authenticated
  using (is_demo = true or owner_id = (select auth.uid()));

grant select on public.recipes to anon, authenticated;

-- ------------------------------------------------------------ recipe_invites
create table public.recipe_invites (
  id          uuid primary key default gen_random_uuid(),
  recipe_id   uuid not null references public.recipes(id) on delete cascade,
  token_hash  text not null unique,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);

create index recipe_invites_recipe_idx on public.recipe_invites (recipe_id);

alter table public.recipe_invites enable row level security;
revoke all on public.recipe_invites from public, anon, authenticated;

-- ------------------------------------------------------------- gap_questions
create table public.gap_questions (
  id                uuid primary key default gen_random_uuid(),
  recipe_id         uuid not null references public.recipes(id) on delete cascade,
  question_text     text not null,
  normalized_text   text not null,
  status            text not null default 'open'
                    check (status in ('open', 'answered')),
  answer_passage_id uuid,
  created_at        timestamptz not null default now(),
  answered_at       timestamptz
);

create index gap_questions_recipe_status_idx
  on public.gap_questions (recipe_id, status, created_at desc);
create unique index gap_questions_open_unique
  on public.gap_questions (recipe_id, normalized_text) where (status = 'open');

alter table public.gap_questions enable row level security;

create policy "gap_questions_anon_demo_select" on public.gap_questions
  for select to anon
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.is_demo = true
  ));

create policy "gap_questions_auth_select" on public.gap_questions
  for select to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id
      and (r.is_demo = true or r.owner_id = (select auth.uid()))
  ));

grant select on public.gap_questions to anon, authenticated;

-- ------------------------------------------------------------------ passages
create table public.passages (
  id                 uuid primary key default gen_random_uuid(),
  recipe_id          uuid not null references public.recipes(id) on delete cascade,
  kind               text not null check (kind in ('recording', 'gap_answer')),
  step_index         integer,
  chunk_index        integer not null,
  quote_text         text,
  retrieval_text     text not null,
  prompt_question    text,
  start_ms           integer not null,
  end_ms             integer not null,
  audio_key          text,
  transcript_status  text not null default 'ready'
                     check (transcript_status in ('pending', 'ready', 'failed')),
  transcribe_job_name text,
  gap_question_id    uuid references public.gap_questions(id) on delete set null,
  embedding          vector(1024) not null,
  created_at         timestamptz not null default now()
);

create index passages_recipe_idx on public.passages (recipe_id, chunk_index);
create index passages_gap_question_idx on public.passages (gap_question_id);
create index passages_embedding_hnsw on public.passages
  using hnsw (embedding vector_cosine_ops);

alter table public.passages enable row level security;

create policy "passages_anon_demo_select" on public.passages
  for select to anon
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id and r.is_demo = true
  ));

create policy "passages_auth_select" on public.passages
  for select to authenticated
  using (exists (
    select 1 from public.recipes r
    where r.id = recipe_id
      and (r.is_demo = true or r.owner_id = (select auth.uid()))
  ));

grant select on public.passages to anon, authenticated;

-- close the gap_questions <-> passages reference now that both tables exist
alter table public.gap_questions
  add constraint gap_questions_answer_passage_fk
  foreign key (answer_passage_id) references public.passages(id) on delete set null;

-- ----------------------------------------------------------------- ask_events
create table public.ask_events (
  id              bigint generated always as identity primary key,
  recipe_id       uuid not null references public.recipes(id) on delete cascade,
  question_text   text not null,
  outcome         text not null check (outcome in ('answered', 'abstained')),
  match_type      text check (match_type in ('recording', 'gap_exact', 'gap_answer')),
  passage_id      uuid,
  top_similarity  double precision,
  latency_ms      integer not null,
  created_at      timestamptz not null default now()
);

create index ask_events_recipe_created_idx on public.ask_events (recipe_id, created_at desc);

alter table public.ask_events enable row level security;
revoke all on public.ask_events from public, anon, authenticated;

-- ---------------------------------------------------------- rate_limit_buckets
create table public.rate_limit_buckets (
  bucket_key   text primary key,
  window_start timestamptz not null,
  hits         integer not null
);

alter table public.rate_limit_buckets enable row level security;
revoke all on public.rate_limit_buckets from public, anon, authenticated;
