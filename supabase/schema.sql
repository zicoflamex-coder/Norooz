-- ============================================================================
-- نوروز v0.4 — Supabase schema (idempotent; also upgrades a v0.3 database)
-- Run the whole file once in Supabase → SQL Editor.
-- Design rule: anon/authenticated have NO direct table access. Everything goes
-- through SECURITY DEFINER RPCs that enforce the unlock time on the server.
-- ============================================================================
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists norooz_private;               -- not exposed by PostgREST
revoke all on schema norooz_private from public, anon, authenticated;

-- Nowruz 1406 tahvil: 1405-12-29 23:54:43 Tehran (UTC+3:30) = 2027-03-20 20:24:43 UTC
create or replace function public.nowruz_unlock_at() returns timestamptz
language sql immutable set search_path = '' as $$ select '2027-03-20T20:24:43Z'::timestamptz $$;

-- ---------------------------------------------------------------- tables ---
create table if not exists public.trees (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  description text,
  theme       text not null default 'persepolis',
  unlock_at   timestamptz not null default public.nowruz_unlock_at(),
  created_at  timestamptz not null default now()
);
alter table public.trees add column if not exists description text;
alter table public.trees add column if not exists theme text not null default 'persepolis';
alter table public.trees drop constraint if exists trees_theme_ok;
alter table public.trees add  constraint trees_theme_ok check (theme in ('persepolis','firuzeh','lajvard','anar'));
alter table public.trees drop constraint if exists trees_title_len;
alter table public.trees add  constraint trees_title_len check (char_length(title) between 2 and 50);
alter table public.trees drop constraint if exists trees_desc_len;
alter table public.trees add  constraint trees_desc_len check (description is null or char_length(description) <= 140);
alter table public.trees drop constraint if exists trees_slug_fmt;
alter table public.trees add  constraint trees_slug_fmt check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$');

create table if not exists public.wishes (
  id           uuid primary key default gen_random_uuid(),
  tree_id      uuid not null references public.trees(id) on delete cascade,
  sender_name  text,
  is_anonymous boolean not null default false,
  message      text not null,
  kind         smallint not null default 0,      -- ornament shape/colour (0-5), non-sensitive
  size         smallint not null default 1,      -- ornament size (0-2), non-sensitive
  fingerprint  text,                             -- sha256 of normalised message (duplicate guard)
  created_at   timestamptz not null default now()
);
alter table public.wishes add column if not exists kind smallint not null default 0;
alter table public.wishes add column if not exists size smallint not null default 1;
alter table public.wishes add column if not exists fingerprint text;
alter table public.wishes drop constraint if exists sender_name_valid;
alter table public.wishes add  constraint sender_name_valid check (sender_name is null or char_length(sender_name) <= 40);
alter table public.wishes drop constraint if exists wishes_kind_ok;
alter table public.wishes add  constraint wishes_kind_ok check (kind between 0 and 5 and size between 0 and 2);
alter table public.wishes drop constraint if exists wishes_anon_ok;
alter table public.wishes add  constraint wishes_anon_ok check (not is_anonymous or sender_name is null);
create index if not exists wishes_tree_created_idx on public.wishes(tree_id, created_at);
create index if not exists wishes_tree_fp_idx      on public.wishes(tree_id, fingerprint);

-- Private tables (schema norooz_private is never exposed through the API)
create table if not exists norooz_private.tree_secrets (
  tree_id    uuid primary key references public.trees(id) on delete cascade,
  token_hash text not null                       -- sha256(hex) of the owner token
);
create table if not exists norooz_private.rate_events (
  id     bigint generated always as identity primary key,
  bucket text not null, key text not null, at timestamptz not null default now()
);
create index if not exists rate_events_idx on norooz_private.rate_events(bucket, key, at desc);
create table if not exists norooz_private.config (name text primary key, value text not null);
insert into norooz_private.config(name, value)
  values ('ip_salt', encode(extensions.gen_random_bytes(16), 'hex')) on conflict do nothing;

-- v0.3 → v0.4: move the old owner hash out of the public table
do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema='public' and table_name='trees' and column_name='owner_secret_hash') then
    insert into norooz_private.tree_secrets(tree_id, token_hash)
      select id, owner_secret_hash from public.trees on conflict do nothing;
    alter table public.trees drop column owner_secret_hash;
  end if;
end $$;

-- ------------------------------------------------------- lock the tables ---
alter table public.trees  enable row level security;
alter table public.wishes enable row level security;
drop policy if exists "public can read tree metadata"      on public.trees;
drop policy if exists "wishes readable only after unlock"  on public.wishes;
-- No policies on purpose: RLS denies everything that is not an RPC.
revoke all on public.trees  from anon, authenticated;
revoke all on public.wishes from anon, authenticated;

-- ------------------------------------------------------ private helpers ----
create or replace function norooz_private.clean(p text, p_multiline boolean default false)
returns text language sql immutable set search_path = '' as $$
  select btrim(
    regexp_replace(
      regexp_replace(coalesce(p, ''),
        case when p_multiline then '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]' else '[\x01-\x1F\x7F]' end, '', 'g'),
      '[\u202A-\u202E\u2066-\u2069\u200B\uFEFF]', '', 'g'))   -- strips bidi overrides; keeps ZWNJ (U+200C)
$$;

create or replace function norooz_private.client_key() returns text
language plpgsql stable security definer set search_path = '' as $$
declare h json; ip text; salt text;
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then h := null; end;
  ip := btrim(coalesce(h->>'cf-connecting-ip', h->>'x-real-ip', split_part(coalesce(h->>'x-forwarded-for',''), ',', 1), ''));
  if ip = '' then return null; end if;
  select value into salt from norooz_private.config where name = 'ip_salt';
  return encode(extensions.digest(salt || ip, 'sha256'), 'hex');
end $$;

create or replace function norooz_private.rate_hit(p_bucket text, p_key text, p_limit int, p_window interval)
returns void language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if p_key is null then return; end if;
  select count(*) into n from norooz_private.rate_events where bucket = p_bucket and key = p_key and at > now() - p_window;
  if n >= p_limit then raise exception 'NRZ_RATE_LIMIT'; end if;
  insert into norooz_private.rate_events(bucket, key) values (p_bucket, p_key);
  if random() < 0.02 then delete from norooz_private.rate_events where at < now() - interval '2 days'; end if;
end $$;

-- ------------------------------------------------------------- public RPC --
create or replace function public.get_site_info() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('server_now', now(), 'unlock_at', public.nowruz_unlock_at())
$$;

create or replace function public.check_slug(p_slug text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' then return false; end if;
  return not exists (select 1 from public.trees where slug = p_slug)
     and p_slug <> all (array['admin','api','create','new','owner','norooz','www','tree','help','login','static']);
end $$;

create or replace function public.create_tree(
  p_title text, p_slug text default null, p_description text default null,
  p_theme text default 'persepolis', p_hp text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare v_title text; v_slug text; v_desc text; v_theme text; v_token text; v_id uuid; v_key text; v_try int := 0;
begin
  if coalesce(p_hp, '') <> '' then raise exception 'NRZ_SPAM'; end if;
  v_title := norooz_private.clean(p_title);
  v_desc  := nullif(norooz_private.clean(p_description), '');
  v_theme := coalesce(p_theme, 'persepolis');
  if char_length(v_title) < 2 or char_length(v_title) > 50 then raise exception 'NRZ_BAD_TITLE'; end if;
  if v_desc is not null and char_length(v_desc) > 140 then raise exception 'NRZ_BAD_DESC'; end if;
  if v_theme not in ('persepolis','firuzeh','lajvard','anar') then raise exception 'NRZ_BAD_THEME'; end if;
  v_key := norooz_private.client_key();
  perform norooz_private.rate_hit('tree_h', v_key, 5,  interval '1 hour');
  perform norooz_private.rate_hit('tree_d', v_key, 20, interval '1 day');
  perform norooz_private.rate_hit('tree_all', 'g', 300, interval '1 hour');
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  if nullif(btrim(coalesce(p_slug, '')), '') is not null then
    v_slug := lower(btrim(p_slug));
    if v_slug !~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' or v_slug like '%--%' then raise exception 'NRZ_BAD_SLUG'; end if;
    if not public.check_slug(v_slug) then raise exception 'NRZ_SLUG_TAKEN'; end if;
    begin
      insert into public.trees(slug, title, description, theme) values (v_slug, v_title, v_desc, v_theme) returning id into v_id;
    exception when unique_violation then raise exception 'NRZ_SLUG_TAKEN'; end;
  else
    loop
      v_slug := encode(extensions.gen_random_bytes(5), 'hex'); v_try := v_try + 1;
      begin
        insert into public.trees(slug, title, description, theme) values (v_slug, v_title, v_desc, v_theme) returning id into v_id;
        exit;
      exception when unique_violation then if v_try > 5 then raise exception 'NRZ_SERVER'; end if; end;
    end loop;
  end if;
  insert into norooz_private.tree_secrets(tree_id, token_hash)
    values (v_id, encode(extensions.digest(v_token, 'sha256'), 'hex'));
  return json_build_object('slug', v_slug, 'owner_token', v_token, 'unlock_at', public.nowruz_unlock_at());
end $$;

create or replace function public.get_tree(p_slug text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare t public.trees; n bigint;
begin
  select * into t from public.trees where slug = lower(coalesce(p_slug, ''));
  if not found then return null; end if;
  select count(*) into n from public.wishes where tree_id = t.id;
  return json_build_object('slug', t.slug, 'title', t.title, 'description', t.description, 'theme', t.theme,
    'unlock_at', t.unlock_at, 'created_at', t.created_at, 'server_now', now(),
    'unlocked', now() >= t.unlock_at, 'wish_count', n);
end $$;

-- Ornament metadata only: id + shape + size + time. Never text or sender.
create or replace function public.get_ornaments(p_slug text)
returns table(id uuid, kind smallint, size smallint, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select * from (
    select w.id, w.kind, w.size, w.created_at from public.wishes w
    join public.trees t on t.id = w.tree_id where t.slug = lower(coalesce(p_slug, ''))
    order by w.created_at desc limit 200) x order by x.created_at asc
$$;

create or replace function public.send_wish(
  p_slug text, p_sender_name text, p_message text, p_anonymous boolean default false, p_hp text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare t public.trees; v_msg text; v_name text; v_anon boolean := coalesce(p_anonymous, false);
        v_key text; v_fp text; v_id uuid; v_kind smallint; v_size smallint; n bigint;
begin
  if coalesce(p_hp, '') <> '' then raise exception 'NRZ_SPAM'; end if;
  v_msg  := norooz_private.clean(p_message, true);
  v_name := nullif(norooz_private.clean(p_sender_name), '');
  if char_length(v_msg) < 3 or char_length(v_msg) > 500 then raise exception 'NRZ_BAD_MESSAGE'; end if;
  if v_anon then v_name := null;
  elsif v_name is null or char_length(v_name) < 2 or char_length(v_name) > 40 then raise exception 'NRZ_BAD_NAME'; end if;
  if v_msg ~* '(https?://|www\.|t\.me/|@[a-z0-9_]{4,})' then raise exception 'NRZ_LINKS'; end if;
  select * into t from public.trees where slug = lower(coalesce(p_slug, ''));
  if not found then raise exception 'NRZ_NOT_FOUND'; end if;
  if now() >= t.unlock_at then raise exception 'NRZ_CLOSED'; end if;
  select count(*) into n from public.wishes where tree_id = t.id;
  if n >= 500 then raise exception 'NRZ_FULL'; end if;
  v_key := norooz_private.client_key();
  perform norooz_private.rate_hit('wish_h',  v_key, 10, interval '1 hour');
  perform norooz_private.rate_hit('wish_d',  v_key, 40, interval '1 day');
  perform norooz_private.rate_hit('wish_t',  case when v_key is null then null else v_key || t.id::text end, 4, interval '10 minutes');
  perform norooz_private.rate_hit('wish_tree', t.id::text, 30, interval '1 minute');
  v_fp := encode(extensions.digest(lower(v_msg), 'sha256'), 'hex');
  if exists (select 1 from public.wishes where tree_id = t.id and fingerprint = v_fp and created_at > now() - interval '1 day')
    then raise exception 'NRZ_DUPLICATE'; end if;
  v_kind := floor(random() * 6)::smallint;  v_size := floor(random() * 3)::smallint;
  insert into public.wishes(tree_id, sender_name, is_anonymous, message, kind, size, fingerprint)
    values (t.id, v_name, v_anon, v_msg, v_kind, v_size, v_fp) returning id into v_id;
  return json_build_object('id', v_id, 'kind', v_kind, 'size', v_size, 'wish_count', n + 1);
end $$;

-- The ONLY path to message text. Refuses before the unlock instant.
create or replace function public.get_wishes(p_slug text)
returns table(id uuid, sender_name text, is_anonymous boolean, message text, kind smallint, size smallint, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare t public.trees;
begin
  select * into t from public.trees where slug = lower(coalesce(p_slug, ''));
  if not found then raise exception 'NRZ_NOT_FOUND'; end if;
  if now() < t.unlock_at then raise exception 'NRZ_LOCKED'; end if;
  return query select w.id, case when w.is_anonymous then null else w.sender_name end, w.is_anonymous,
                      w.message, w.kind, w.size, w.created_at
               from public.wishes w where w.tree_id = t.id order by w.created_at asc limit 500;
end $$;

-- ------------------------------------------------------------ owner RPCs ---
create or replace function norooz_private.owner_tree(p_slug text, p_token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_ok boolean; v_key text;
begin
  v_key := norooz_private.client_key();
  if v_key is not null and (select count(*) from norooz_private.rate_events
        where bucket = 'owner_fail' and key = v_key and at > now() - interval '1 hour') >= 10
  then raise exception 'NRZ_RATE_LIMIT'; end if;
  select t.id, (s.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex'))
    into v_id, v_ok from public.trees t join norooz_private.tree_secrets s on s.tree_id = t.id
    where t.slug = lower(coalesce(p_slug, ''));
  if v_id is null or not coalesce(v_ok, false) then
    if v_key is not null then insert into norooz_private.rate_events(bucket, key) values ('owner_fail', v_key); end if;
    return null;                                   -- returns (not raises) so the failure is recorded
  end if;
  return v_id;
end $$;

create or replace function public.owner_verify(p_slug text, p_token text) returns boolean
language sql security definer set search_path = '' as $$ select norooz_private.owner_tree(p_slug, p_token) is not null $$;

create or replace function public.owner_update_tree(p_slug text, p_token text, p_title text, p_description text, p_theme text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := norooz_private.owner_tree(p_slug, p_token); v_title text; v_desc text;
begin
  if v_id is null then return false; end if;
  v_title := norooz_private.clean(p_title); v_desc := nullif(norooz_private.clean(p_description), '');
  if char_length(v_title) < 2 or char_length(v_title) > 50 then raise exception 'NRZ_BAD_TITLE'; end if;
  if v_desc is not null and char_length(v_desc) > 140 then raise exception 'NRZ_BAD_DESC'; end if;
  if coalesce(p_theme, '') not in ('persepolis','firuzeh','lajvard','anar') then raise exception 'NRZ_BAD_THEME'; end if;
  update public.trees set title = v_title, description = v_desc, theme = p_theme where id = v_id;
  return true;
end $$;

create or replace function public.owner_delete_tree(p_slug text, p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := norooz_private.owner_tree(p_slug, p_token);
begin
  if v_id is null then return false; end if;
  delete from public.trees where id = v_id;       -- cascades to wishes and secrets
  return true;
end $$;

-- ---------------------------------------------------------------- grants ---
drop function if exists public.create_tree(text, text);
drop function if exists public.send_wish(text, text, text, boolean);
drop function if exists public.get_wish_count(text);
revoke all on function public.get_site_info(), public.check_slug(text),
  public.create_tree(text,text,text,text,text), public.get_tree(text), public.get_ornaments(text),
  public.send_wish(text,text,text,boolean,text), public.get_wishes(text), public.owner_verify(text,text),
  public.owner_update_tree(text,text,text,text,text), public.owner_delete_tree(text,text) from public;
grant execute on function public.get_site_info(), public.check_slug(text),
  public.create_tree(text,text,text,text,text), public.get_tree(text), public.get_ornaments(text),
  public.send_wish(text,text,text,boolean,text), public.get_wishes(text), public.owner_verify(text,text),
  public.owner_update_tree(text,text,text,text,text), public.owner_delete_tree(text,text) to anon, authenticated;
notify pgrst, 'reload schema';
