-- Everything the public site calls. Reads run as the visitor, under row level
-- security. Writes run as the owner, but only for the site's own server.

create view public.published_habits with (security_invoker = true) as
  select h.id, h.archive_number, h.title, h.slug, h.description, h.tags, h.contributor_alias, h.is_curated,
         h.featured_at, h.acknowledgement_count, h.approved_at, h.category_id,
         c.name as category_name, c.slug as category_slug, c.code as category_code, h.search_document
  from public.habits h join public.categories c on c.id = h.category_id
  where h.status = 'approved';
revoke all on public.published_habits from public, anon, authenticated;
grant select on public.published_habits to anon, authenticated;

-- ----------------------------------------------------------------- reads

create function public.archive_query(p_q text) returns tsquery language sql immutable set search_path = '' as $$
  select coalesce(to_tsquery('english', string_agg(w || ':*', ' & ')), ''::tsquery) from (
    select w from regexp_split_to_table(regexp_replace(lower(left(p_q, 120)), '[^[:alnum:]]+', ' ', 'g'), ' ') w
    where w <> '' limit 12) words
$$;

create function public.search_habits(
  p_q text default '', p_categories text[] default '{}', p_tags text[] default '{}', p_origin text default '',
  p_recent boolean default false, p_sort text default 'recent', p_seed text default '',
  p_limit int default 24, p_offset int default 0
) returns jsonb language plpgsql stable set search_path = '' as $$
declare
  q text := trim(coalesce(p_q, ''));
  tsq tsquery := public.archive_query(q);
  has_tsq boolean := numnode(tsq) > 0;
  pattern text := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  digits text := ltrim(coalesce(substring(upper(q) from '^(?:UH-?)?([0-9]{1,9})$'), ''), '0');
  result jsonb;
begin
  with matches as (
    select p.*, case when has_tsq then ts_rank(p.search_document, tsq) else 0 end as rank
    from public.published_habits p
    where (q = '' or (has_tsq and p.search_document @@ tsq) or p.title ilike pattern
           or (digits <> '' and ltrim(substring(p.archive_number from 4), '0') = digits))
      and (cardinality(coalesce(p_categories, '{}')) = 0 or p.category_slug = any (p_categories))
      and (cardinality(coalesce(p_tags, '{}')) = 0 or p.tags && p_tags)
      and (coalesce(p_origin, '') = '' or p.is_curated = (p_origin = 'curated'))
      and (not coalesce(p_recent, false) or p.approved_at > now() - interval '30 days')
  ), page as (
    select m.*, row_number() over (order by
      case when p_sort = 'relevance' then m.rank end desc nulls last,
      case when p_sort = 'acknowledged' then m.acknowledgement_count end desc nulls last,
      case when p_sort = 'random' then md5(m.id::text || coalesce(p_seed, '')) end,
      case when p_sort = 'oldest' then m.approved_at end asc nulls last,
      case when p_sort = 'oldest' then m.archive_number end asc nulls last,
      m.approved_at desc, m.archive_number desc) as n
    from matches m
    order by n limit least(greatest(p_limit, 1), 240) offset greatest(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from matches),
    'items', coalesce((select jsonb_agg(to_jsonb(page) - '{search_document,rank,n}'::text[] order by n) from page), '[]'))
  into result;
  return result;
end $$;

create function public.get_habit(p_slug text) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'habit', to_jsonb(p) - 'search_document',
    'notes', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'content', f.content, 'contributor_alias', f.contributor_alias,
        'created_at', f.created_at) order by f.created_at)
      from public.field_notes f where f.habit_id = p.id and f.status = 'approved'), '[]'),
    'related', coalesce((
      select jsonb_agg(to_jsonb(r) - '{search_document,score}'::text[] order by r.score desc, r.archive_number) from (
        select o.*, (case when o.category_id = p.category_id then 2 else 0 end)
          + 3 * (select count(*) from unnest(o.tags) t where t = any (p.tags)) as score
        from public.published_habits o
        where o.id <> p.id and (o.category_id = p.category_id or o.tags && p.tags)
        order by score desc, o.archive_number limit 4) r), '[]'))
  from public.published_habits p where p.slug = p_slug
$$;

create function public.random_habits(p_count int default 1, p_exclude uuid[] default '{}') returns jsonb
language sql volatile set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r) - 'search_document'), '[]') from (
    select * from public.published_habits p where p.id <> all (coalesce(p_exclude, '{}'))
    order by random() limit least(greatest(p_count, 1), 40)) r
$$;

-- An administrator's pick if there is one, otherwise a different entry each day.
create function public.featured_habit() returns jsonb language sql stable set search_path = '' as $$
  select to_jsonb(p) - 'search_document' from public.published_habits p
  order by p.featured_at desc nulls last, md5(p.id::text || current_date::text) limit 1
$$;

create function public.archive_overview() returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'total', (select count(*) from public.published_habits),
    'curated', (select count(*) from public.published_habits where is_curated),
    'acknowledgements', (select coalesce(sum(acknowledgement_count), 0) from public.published_habits),
    'field_notes', (select count(*) from public.field_notes where status = 'approved'),
    'last_documented', (select max(approved_at) from public.published_habits),
    'categories', (select coalesce(jsonb_agg(to_jsonb(x) order by x.position, x.name), '[]') from (
      select c.id, c.name, c.slug, c.code, c.description, c.position, count(p.id) as count,
             coalesce(sum(p.acknowledgement_count), 0) as acknowledgements
      from public.categories c left join public.published_habits p on p.category_id = c.id group by c.id) x),
    'tags', (select coalesce(jsonb_agg(to_jsonb(x) order by x.count desc, x.tag), '[]') from (
      select t as tag, count(*) as count from public.published_habits p, unnest(p.tags) t group by t) x))
$$;

create function public.habit_slugs() returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'approved_at', approved_at) order by archive_number), '[]')
  from public.published_habits
$$;

-- ------------------------------------------------- guards for the writes

-- The site's server proves itself with a secret whose hash is kept here. Calls made
-- straight to the API without it are refused, so nobody can sidestep the validation,
-- spam checks or rate limits. Until the hash is set, public writing is closed.
create function private.assert_gate(p_gate text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.settings where key = 'gate_sha256'
      and value = encode(sha256(convert_to(coalesce(p_gate, ''), 'UTF8')), 'hex')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create function private.rate_limit(p_action text, p_key text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(char_length(p_key), 0) <> 64 then raise exception 'invalid' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext(p_action || p_key));
  delete from private.rate_events where created_at < now() - interval '2 days';
  if (select count(*) from private.rate_events
      where action = p_action and key_hash = p_key and created_at > now() - p_window) >= p_max then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;
  insert into private.rate_events (action, key_hash) values (p_action, p_key);
end $$;

-- ---------------------------------------------------------------- writes

create function public.submit_habit(p_gate text, p_client text, p_title text, p_description text, p_category text,
  p_context text default null, p_alias text default null, p_anonymous boolean default true)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  category uuid;
  alias text := nullif(trim(coalesce(p_alias, '')), '');
begin
  perform private.assert_gate(p_gate);
  select id into category from public.categories where slug = p_category;
  if category is null then raise exception 'invalid' using errcode = '22023'; end if;
  perform private.rate_limit('submit_habit', p_client, 5, interval '1 hour');
  insert into public.habits (title, description, additional_context, category_id, contributor_alias, is_anonymous, status, is_curated)
  values (trim(p_title), trim(p_description), nullif(trim(coalesce(p_context, '')), ''), category,
    case when p_anonymous then null else alias end, p_anonymous or alias is null, 'pending', false);
  return jsonb_build_object('ok', true);
end $$;

create function public.submit_field_note(p_gate text, p_client text, p_habit uuid, p_content text, p_alias text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare alias text := nullif(trim(coalesce(p_alias, '')), '');
begin
  perform private.assert_gate(p_gate);
  if not exists (select 1 from public.habits where id = p_habit and status = 'approved') then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_limit('submit_field_note', p_client, 8, interval '1 hour');
  insert into public.field_notes (habit_id, content, contributor_alias, is_anonymous)
  values (p_habit, trim(p_content), alias, alias is null);
  return jsonb_build_object('ok', true);
end $$;

create function public.submit_report(p_gate text, p_client text, p_reason text, p_habit uuid default null, p_note uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_gate(p_gate);
  if not (exists (select 1 from public.habits where id = p_habit and status = 'approved')
       or exists (select 1 from public.field_notes where id = p_note and status = 'approved')) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_limit('submit_report', p_client, 8, interval '1 hour');
  insert into public.reports (habit_id, field_note_id, reason) values (p_habit, p_note, trim(p_reason));
  return jsonb_build_object('ok', true);
end $$;

create function public.set_acknowledgement(p_gate text, p_client text, p_visitor text, p_habit uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare total int;
begin
  perform private.assert_gate(p_gate);
  if not exists (select 1 from public.habits where id = p_habit and status = 'approved') then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  perform private.rate_limit('acknowledge', p_client, 120, interval '1 hour');
  if p_on then
    insert into public.habit_acknowledgements (habit_id, anonymous_identifier_hash) values (p_habit, p_visitor)
    on conflict do nothing;
  else
    delete from public.habit_acknowledgements where habit_id = p_habit and anonymous_identifier_hash = p_visitor;
  end if;
  select acknowledgement_count into total from public.habits where id = p_habit;
  return jsonb_build_object('acknowledged', p_on, 'count', total);
end $$;

create function public.visitor_acknowledgements(p_gate text, p_visitor text, p_habits uuid[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_gate(p_gate);
  return (select coalesce(jsonb_agg(habit_id), '[]') from public.habit_acknowledgements
    where anonymous_identifier_hash = p_visitor and habit_id = any (p_habits));
end $$;

do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('archive_query', 'search_habits', 'get_habit', 'random_habits', 'featured_habit',
      'archive_overview', 'habit_slugs', 'submit_habit', 'submit_field_note', 'submit_report', 'set_acknowledgement', 'visitor_acknowledgements')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
end $$;
