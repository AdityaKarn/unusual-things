-- Moderation. Every function first checks that the signed-in user is listed in admin_users.

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid())
$$;
create function private.assert_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
end $$;

create function public.admin_check() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('is_admin', private.is_admin())
$$;

create function public.admin_overview() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return jsonb_build_object(
    'habits', (select jsonb_build_object('pending', count(*) filter (where status = 'pending'),
      'approved', count(*) filter (where status = 'approved'), 'rejected', count(*) filter (where status = 'rejected'),
      'curated', count(*) filter (where status = 'approved' and is_curated),
      'contributed', count(*) filter (where status = 'approved' and not is_curated)) from public.habits),
    'notes', (select jsonb_build_object('pending', count(*) filter (where status = 'pending'),
      'approved', count(*) filter (where status = 'approved'), 'rejected', count(*) filter (where status = 'rejected')) from public.field_notes),
    'reports', (select jsonb_build_object('open', count(*) filter (where status = 'open'), 'closed', count(*) filter (where status <> 'open')) from public.reports),
    'acknowledgements', (select count(*) from public.habit_acknowledgements),
    'recent', (select jsonb_build_object(
      'habits', (select count(*) from public.habits where not is_curated and created_at > now() - interval '7 days'),
      'notes', (select count(*) from public.field_notes where created_at > now() - interval '7 days'),
      'acknowledgements', (select count(*) from public.habit_acknowledgements where created_at > now() - interval '7 days'))));
end $$;

create function public.admin_list_habits(p_status text default 'pending', p_q text default '', p_limit int default 25, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare q text := trim(coalesce(p_q, ''));
begin
  perform private.assert_admin();
  return (with m as (
    select h.id, h.archive_number, h.title, h.slug, h.description, h.additional_context, h.category_id, h.tags,
      h.contributor_alias, h.is_anonymous, h.status, h.is_curated, h.featured_at, h.acknowledgement_count, h.created_at, h.approved_at,
      c.name as category_name, c.code as category_code
    from public.habits h join public.categories c on c.id = h.category_id
    where h.status = p_status and (q = '' or strpos(lower(h.title || ' ' || h.description || ' ' || coalesce(h.archive_number, '')), lower(q)) > 0))
  select jsonb_build_object('total', (select count(*) from m), 'items', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select * from m order by case when p_status = 'pending' then m.created_at end asc, m.approved_at desc nulls last, m.archive_number desc, m.created_at desc
    limit least(p_limit, 100) offset greatest(p_offset, 0)) x), '[]')));
end $$;

create function public.admin_update_habit(p_id uuid, p_title text, p_description text, p_category uuid, p_tags text[], p_curated boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.habits set title = trim(p_title), description = trim(p_description), category_id = p_category,
    tags = p_tags, is_curated = p_curated where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_set_habit_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.habits;
begin
  perform private.assert_admin();
  update public.habits set status = p_status where id = p_id returning * into h;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true, 'archive_number', h.archive_number, 'slug', h.slug);
end $$;

create function public.admin_feature_habit(p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.habits set featured_at = null where featured_at is not null;
  if p_on then update public.habits set featured_at = now() where id = p_id and status = 'approved'; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Permanent removal is limited to entries that are already rejected.
create function public.admin_delete_habit(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from public.habits where id = p_id and status = 'rejected';
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_list_notes(p_status text default 'pending', p_limit int default 25, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return jsonb_build_object('total', (select count(*) from public.field_notes where status = p_status),
    'items', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select f.*, h.title as habit_title, h.slug as habit_slug, h.archive_number, h.status as habit_status
      from public.field_notes f join public.habits h on h.id = f.habit_id where f.status = p_status
      order by case when p_status = 'pending' then f.created_at end asc, f.created_at desc
      limit least(p_limit, 100) offset greatest(p_offset, 0)) x), '[]'));
end $$;

create function public.admin_update_note(p_id uuid, p_content text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.field_notes set content = trim(p_content) where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_set_note_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.field_notes set status = p_status where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_delete_note(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  delete from public.field_notes where id = p_id and status = 'rejected';
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_list_reports(p_open boolean default true) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  return coalesce((select jsonb_agg(to_jsonb(x)) from (
    select r.*, h.title as habit_title, h.slug as habit_slug, h.archive_number, h.status as habit_status, h.id as subject_habit_id,
      f.content as note_content, f.status as note_status
    from public.reports r left join public.field_notes f on f.id = r.field_note_id
    join public.habits h on h.id = coalesce(r.habit_id, f.habit_id)
    where (r.status = 'open') = p_open order by r.created_at desc limit 100) x), '[]');
end $$;

create function public.admin_set_report_status(p_id uuid, p_status text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  update public.reports set status = p_status where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('ok', true);
end $$;

-- A new category gets a slug from its name. An existing slug never changes, so links keep working.
create function public.admin_save_category(p_id uuid, p_name text, p_code text, p_description text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  if p_id is null then
    insert into public.categories (name, slug, code, description, position)
    values (trim(p_name), private.slugify(p_name), upper(trim(p_code)), trim(p_description),
      (select coalesce(max(position), 0) + 1 from public.categories));
  else
    update public.categories set name = trim(p_name), code = upper(trim(p_code)), description = trim(p_description) where id = p_id;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_delete_category(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_admin();
  if exists (select 1 from public.habits where category_id = p_id) then raise exception 'in_use' using errcode = 'P0001'; end if;
  delete from public.categories where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Rename a tag everywhere. Renaming to an existing tag merges; an empty name removes it.
create function public.admin_rename_tag(p_from text, p_to text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.assert_admin();
  update public.habits set tags = array_replace(tags, p_from, coalesce(p_to, '')) where p_from = any (tags);
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'changed', n);
end $$;

do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'admin\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
