-- The Index of Unusual Habits: tables, triggers and row level security.

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------- tables

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  code text not null unique check (code ~ '^[A-Z]{2,3}$'),
  description text not null default '' check (char_length(description) <= 300),
  position int not null default 100,
  created_at timestamptz not null default now()
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  archive_number text unique check (archive_number ~ '^UH-[0-9]{4,}$'),
  title text not null check (char_length(title) between 3 and 90),
  slug text not null unique,
  description text not null check (char_length(description) between 20 and 900),
  additional_context text check (char_length(additional_context) <= 1200),
  category_id uuid not null references public.categories (id) on delete restrict,
  tags text[] not null default '{}',
  contributor_alias text check (char_length(contributor_alias) between 1 and 60),
  is_anonymous boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_curated boolean not null default false,
  featured_at timestamptz,
  acknowledgement_count int not null default 0 check (acknowledgement_count >= 0),
  search_document tsvector,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  updated_at timestamptz not null default now(),
  -- A name is never stored against an anonymous submission.
  constraint anonymous_has_no_alias check (not is_anonymous or contributor_alias is null),
  constraint approved_is_numbered check (status <> 'approved' or (archive_number is not null and approved_at is not null))
);
comment on column public.habits.additional_context is 'For reviewers only. Not granted to public roles.';

create table public.field_notes (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  content text not null check (char_length(content) between 5 and 600),
  contributor_alias text check (char_length(contributor_alias) between 1 and 60),
  is_anonymous boolean not null default true,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  constraint anonymous_note_has_no_alias check (not is_anonymous or contributor_alias is null)
);

create table public.habit_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  anonymous_identifier_hash text not null check (char_length(anonymous_identifier_hash) = 64),
  created_at timestamptz not null default now(),
  unique (habit_id, anonymous_identifier_hash)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid references public.habits (id) on delete cascade,
  field_note_id uuid references public.field_notes (id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  constraint report_has_one_subject check (num_nonnulls(habit_id, field_note_id) = 1)
);

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Internal bookkeeping, unreachable through the API.
create table private.counters (name text primary key, value bigint not null);
insert into private.counters values ('archive_number', 0);
create table private.settings (key text primary key, value text not null);
create table private.rate_events (
  id bigint generated always as identity primary key,
  action text not null,
  key_hash text not null,
  created_at timestamptz not null default now()
);

create index habits_status_approved_idx on public.habits (status, approved_at desc);
create index habits_status_ack_idx on public.habits (status, acknowledgement_count desc);
create index habits_category_idx on public.habits (category_id);
create index habits_tags_idx on public.habits using gin (tags);
create index habits_search_idx on public.habits using gin (search_document);
create index field_notes_habit_idx on public.field_notes (habit_id, status, created_at);
create index field_notes_status_idx on public.field_notes (status, created_at);
create index reports_status_idx on public.reports (status, created_at);
create index reports_habit_idx on public.reports (habit_id);
create index reports_note_idx on public.reports (field_note_id);
create index rate_events_idx on private.rate_events (action, key_hash, created_at);

-- -------------------------------------------------------------- triggers

create function private.slugify(p text) returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(trim(both '-' from left(regexp_replace(
    regexp_replace(lower(p), '[''’]', '', 'g'), '[^a-z0-9]+', '-', 'g'), 70)), ''), 'entry')
$$;

create function private.clean_tags(p text[]) returns text[] language sql immutable set search_path = '' as $$
  select coalesce(array_agg(t order by first), '{}') from (
    select t, min(o) as first from (
      select left(trim(regexp_replace(regexp_replace(lower(x), '[^a-z0-9 -]', '', 'g'), '\s+', ' ', 'g')), 30) as t, o
      from unnest(coalesce(p, '{}')) with ordinality as u(x, o)
    ) a where t <> '' group by t order by first limit 8
  ) b
$$;

create function private.habit_before_write() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  base text;
  candidate text;
  n int := 1;
  next_number bigint;
begin
  -- A count change is not an edit: leave everything else alone.
  if tg_op = 'UPDATE' and new.acknowledgement_count is distinct from old.acknowledgement_count then
    return new;
  end if;

  new.tags := private.clean_tags(new.tags);

  -- The slug follows the title until the entry is first published, then never moves.
  if tg_op = 'INSERT' or (old.approved_at is null and new.title is distinct from old.title) then
    base := private.slugify(new.title);
    perform pg_advisory_xact_lock(hashtext('slug:' || base));
    candidate := base;
    while exists (select 1 from public.habits h where h.slug = candidate and h.id <> new.id) loop
      n := n + 1;
      candidate := base || '-' || n;
    end loop;
    new.slug := candidate;
  else
    new.slug := old.slug;
  end if;

  -- Numbers are handed out once, at acceptance, under a row lock. No gaps, no reuse.
  if tg_op = 'UPDATE' and old.archive_number is not null then
    new.archive_number := old.archive_number;
    new.approved_at := old.approved_at;
  elsif new.status = 'approved' then
    update private.counters set value = value + 1 where name = 'archive_number' returning value into next_number;
    new.archive_number := 'UH-' || lpad(next_number::text, greatest(4, char_length(next_number::text)), '0');
    new.approved_at := now();
  else
    new.archive_number := null;
    new.approved_at := null;
  end if;

  if new.status <> 'approved' then new.featured_at := null; end if;

  if tg_op = 'UPDATE' and (new.title, new.description, new.category_id, new.tags, new.status)
     is distinct from (old.title, old.description, old.category_id, old.tags, old.status) then
    new.updated_at := now();
  end if;

  new.search_document :=
    setweight(to_tsvector('english', new.title), 'A') ||
    setweight(to_tsvector('english', array_to_string(new.tags, ' ')), 'B') ||
    setweight(to_tsvector('english', coalesce((select c.name from public.categories c where c.id = new.category_id), '')), 'B') ||
    setweight(to_tsvector('english', new.description), 'C') ||
    setweight(to_tsvector('english', coalesce((
      select string_agg(f.content, ' ') from public.field_notes f
      where f.habit_id = new.id and f.status = 'approved'), '')), 'D');
  return new;
end $$;
create trigger habit_before_write before insert or update on public.habits
  for each row execute function private.habit_before_write();

create function private.refresh_note_search() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.habits set search_document = null where id = coalesce(new.habit_id, old.habit_id);
  return null;
end $$;
create trigger field_note_search after update of status, content or delete on public.field_notes
  for each row execute function private.refresh_note_search();

create function private.refresh_category_search() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.habits set search_document = null where category_id = new.id;
  return null;
end $$;
create trigger category_search after update of name on public.categories
  for each row when (old.name is distinct from new.name) execute function private.refresh_category_search();

create function private.count_acknowledgements() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.habits set acknowledgement_count = acknowledgement_count + 1 where id = new.habit_id;
  else
    update public.habits set acknowledgement_count = acknowledgement_count - 1 where id = old.habit_id;
  end if;
  return null;
end $$;
create trigger acknowledgement_count after insert or delete on public.habit_acknowledgements
  for each row execute function private.count_acknowledgements();

-- ---------------------------------------------------- row level security

alter table public.categories enable row level security;
alter table public.habits enable row level security;
alter table public.field_notes enable row level security;
alter table public.habit_acknowledgements enable row level security;
alter table public.reports enable row level security;
alter table public.admin_users enable row level security;
alter table private.counters enable row level security;
alter table private.settings enable row level security;
alter table private.rate_events enable row level security;

create policy "Categories are public" on public.categories for select to anon, authenticated using (true);
create policy "Approved habits are public" on public.habits for select to anon, authenticated using (status = 'approved');
create policy "Approved notes on approved habits are public" on public.field_notes for select to anon, authenticated
  using (status = 'approved' and exists (select 1 from public.habits h where h.id = habit_id and h.status = 'approved'));

-- Start from nothing, then grant only what may be seen. Every write goes through
-- the checked functions in the next migration; no public role can write a table.
revoke all on public.categories, public.habits, public.field_notes, public.habit_acknowledgements,
  public.reports, public.admin_users from public, anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select (id, archive_number, title, slug, description, category_id, tags, contributor_alias, is_anonymous,
  status, is_curated, featured_at, acknowledgement_count, search_document, created_at, approved_at, updated_at)
  on public.habits to anon, authenticated;
grant select (id, habit_id, content, contributor_alias, status, created_at) on public.field_notes to anon, authenticated;

-- ------------------------------------------------------- classifications

insert into public.categories (position, code, name, slug, description) values
  (1, 'DR', 'Domestic rituals', 'domestic-rituals', 'Things people do in their homes, kitchens, bedrooms and personal spaces.'),
  (2, 'SP', 'Social peculiarities', 'social-peculiarities', 'Odd little behaviours around friends, family, strangers and other people.'),
  (3, 'PP', 'Private performances', 'private-performances', 'Imaginary conversations, rehearsals, internal monologues and imagined scenarios.'),
  (4, 'OA', 'Object attachment', 'object-attachment', 'Unusual relationships with objects, possessions and everyday things.'),
  (5, 'UP', 'Unnecessary precautions', 'unnecessary-precautions', 'Double-checking, counting, avoiding, checking again and other seemingly irrational precautions.'),
  (6, 'SR', 'Sensory rituals', 'sensory-rituals', 'Specific relationships with sounds, smells, textures, tastes and physical sensations.'),
  (7, 'TB', 'Time-related behaviours', 'time-related-behaviours', 'Routines, procrastination, waiting and peculiar relationships with time.'),
  (8, 'DP', 'Digital peculiarities', 'digital-peculiarities', 'Habits involving phones, computers, the internet and digital communication.'),
  (9, 'XP', 'Unexplained preferences', 'unexplained-preferences', 'Arbitrary likes, dislikes, rules and personal preferences.'),
  (10, 'CR', 'Childhood remnants', 'childhood-remnants', 'Behaviours, rituals and beliefs carried from childhood into adulthood.');
