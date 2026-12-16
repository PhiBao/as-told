-- add rpc functions
-- Server-only RPC surface (service_role). Every function pins search_path and
-- fully qualifies names. Clients never call these directly.

create function public.match_passages(
  p_recipe_id uuid,
  p_query_embedding text,
  p_match_count integer default 6
)
returns table (
  id uuid,
  kind text,
  quote_text text,
  prompt_question text,
  start_ms integer,
  end_ms integer,
  audio_key text,
  step_index integer,
  chunk_index integer,
  gap_question_id uuid,
  transcript_status text,
  similarity double precision
)
language sql stable
set search_path = ''
as $$
  select
    p.id,
    p.kind,
    p.quote_text,
    p.prompt_question,
    p.start_ms,
    p.end_ms,
    p.audio_key,
    p.step_index,
    p.chunk_index,
    p.gap_question_id,
    p.transcript_status,
    (1 - (p.embedding OPERATOR(extensions.<=>) (case when coalesce(p_query_embedding, '') = '' then null else p_query_embedding end)::extensions.vector))::double precision
  from public.passages p
  where p.recipe_id = p_recipe_id
    and coalesce(p_query_embedding, '') <> ''
  order by p.embedding OPERATOR(extensions.<=>) (case when coalesce(p_query_embedding, '') = '' then null else p_query_embedding end)::extensions.vector
  limit least(greatest(coalesce(p_match_count, 6), 1), 20);
$$;

create function public.finalize_recipe_passages(
  p_recipe_id uuid,
  p_passages jsonb,
  p_duration_ms integer
)
returns integer
language plpgsql volatile
set search_path = ''
as $$
declare
  v_elem jsonb;
  v_count integer := 0;
  v_updated integer;
begin
  if p_passages is null or jsonb_typeof(p_passages) <> 'array' then
    raise exception 'invalid_passages';
  end if;

  delete from public.passages
  where recipe_id = p_recipe_id and kind = 'recording';

  for v_elem in select value from jsonb_array_elements(p_passages) loop
    insert into public.passages (
      recipe_id, kind, step_index, chunk_index, quote_text, retrieval_text,
      prompt_question, start_ms, end_ms, audio_key, transcript_status,
      transcribe_job_name, gap_question_id, embedding
    ) values (
      p_recipe_id,
      'recording',
      (v_elem->>'step_index')::integer,
      (v_elem->>'chunk_index')::integer,
      v_elem->>'quote_text',
      coalesce(v_elem->>'retrieval_text', v_elem->>'quote_text'),
      null,
      (v_elem->>'start_ms')::integer,
      (v_elem->>'end_ms')::integer,
      null,
      'ready',
      null,
      null,
      (v_elem->>'embedding')::extensions.vector
    );
    v_count := v_count + 1;
  end loop;

  update public.recipes
  set status = 'ready',
      duration_ms = coalesce(p_duration_ms, 0),
      processing_error = null,
      updated_at = now()
  where id = p_recipe_id;

  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    raise exception 'recipe_not_found';
  end if;

  return v_count;
end;
$$;

create function public.create_gap_answer_passage(
  p_gap_question_id uuid,
  p_audio_key text,
  p_duration_ms integer,
  p_embedding text
)
returns uuid
language plpgsql volatile
set search_path = ''
as $$
declare
  v_recipe_id uuid;
  v_question text;
  v_status text;
  v_chunk_index integer;
  v_passage_id uuid := gen_random_uuid();
begin
  select recipe_id, question_text, status
  into v_recipe_id, v_question, v_status
  from public.gap_questions
  where id = p_gap_question_id
  for update;

  if not found or v_status <> 'open' then
    raise exception 'question_not_open';
  end if;

  select coalesce(max(chunk_index) + 1, 0)
  into v_chunk_index
  from public.passages
  where recipe_id = v_recipe_id;

  insert into public.passages (
    id, recipe_id, kind, step_index, chunk_index, quote_text, retrieval_text,
    prompt_question, start_ms, end_ms, audio_key, transcript_status,
    transcribe_job_name, gap_question_id, embedding
  ) values (
    v_passage_id,
    v_recipe_id,
    'gap_answer',
    null,
    v_chunk_index,
    null,
    v_question,
    v_question,
    0,
    least(greatest(coalesce(p_duration_ms, 0), 0), 60000),
    p_audio_key,
    'pending',
    null,
    p_gap_question_id,
    p_embedding::extensions.vector
  );

  update public.gap_questions
  set status = 'answered', answer_passage_id = v_passage_id, answered_at = now()
  where id = p_gap_question_id;

  return v_passage_id;
end;
$$;

create function public.complete_gap_answer_transcript(
  p_passage_id uuid,
  p_quote_text text,
  p_retrieval_text text,
  p_embedding text,
  p_status text
)
returns void
language plpgsql volatile
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if p_status not in ('ready', 'failed') then
    raise exception 'invalid_status';
  end if;

  if p_status = 'ready' then
    update public.passages
    set transcript_status = 'ready',
        quote_text = p_quote_text,
        retrieval_text = coalesce(p_retrieval_text, p_quote_text, retrieval_text),
        embedding = case
          when p_embedding is not null then p_embedding::extensions.vector
          else embedding
        end,
        transcribe_job_name = null
    where id = p_passage_id;
  else
    update public.passages
    set transcript_status = 'failed',
        transcribe_job_name = null
    where id = p_passage_id;
  end if;

  get diagnostics v_updated = row_count;
  if v_updated = 0 then
    raise exception 'passage_not_found';
  end if;
end;
$$;

create function public.consume_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_limit integer
)
returns boolean
language plpgsql volatile
set search_path = ''
as $$
declare
  v_now timestamptz := now();
  v_hits integer;
begin
  if coalesce(p_bucket_key, '') = '' then
    raise exception 'invalid_bucket_key';
  end if;
  if coalesce(p_window_seconds, 0) <= 0 or coalesce(p_limit, 0) <= 0 then
    raise exception 'invalid_rate_limit_params';
  end if;

  insert into public.rate_limit_buckets (bucket_key, window_start, hits)
  values (p_bucket_key, v_now, 1)
  on conflict (bucket_key) do update
  set hits = case
        when public.rate_limit_buckets.window_start <= v_now - make_interval(secs => p_window_seconds)
        then 1
        else public.rate_limit_buckets.hits + 1
      end,
      window_start = case
        when public.rate_limit_buckets.window_start <= v_now - make_interval(secs => p_window_seconds)
        then v_now
        else public.rate_limit_buckets.window_start
      end
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.match_passages(uuid, text, integer) from public;
revoke all on function public.finalize_recipe_passages(uuid, jsonb, integer) from public;
revoke all on function public.create_gap_answer_passage(uuid, text, integer, text) from public;
revoke all on function public.complete_gap_answer_transcript(uuid, text, text, text, text) from public;
revoke all on function public.consume_rate_limit(text, integer, integer) from public;

grant execute on function public.match_passages(uuid, text, integer) to service_role;
grant execute on function public.finalize_recipe_passages(uuid, jsonb, integer) to service_role;
grant execute on function public.create_gap_answer_passage(uuid, text, integer, text) to service_role;
grant execute on function public.complete_gap_answer_transcript(uuid, text, text, text, text) to service_role;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
