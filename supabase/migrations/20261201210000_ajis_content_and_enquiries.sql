create extension if not exists pgcrypto;

create table if not exists public.tuition_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('TU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  programme text not null check (char_length(programme) between 1 and 120),
  other_programme text,
  subject text not null check (char_length(subject) between 1 and 160),
  child_first_name text not null check (char_length(child_first_name) between 1 and 120),
  child_last_name text not null check (char_length(child_last_name) between 1 and 120),
  gender text,
  year_group text not null check (char_length(year_group) between 1 and 80),
  child_address text,
  child_phone text,
  child_email text,
  special_needs text not null check (special_needs in ('Yes', 'No')),
  guardian_name text not null check (char_length(guardian_name) between 1 and 160),
  guardian_phone text not null,
  guardian_email text not null check (guardian_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  registration_date date not null,
  acknowledged boolean not null check (acknowledged),
  status text not null default 'new' check (status in ('new', 'contacted', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.consultation_enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('CO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  name text not null check (char_length(name) between 1 and 160),
  email text not null check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  organisation text,
  message text not null check (char_length(message) between 1 and 10000),
  status text not null default 'new' check (status in ('new', 'contacted', 'in_progress', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 240),
  category text,
  publication_date date,
  description text,
  body text,
  image text,
  video_url text,
  caption text,
  published boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text,
  service text,
  review text,
  image text,
  video_url text,
  caption text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonials_have_content check (
    coalesce(nullif(trim(name), ''), null) is not null
    or coalesce(nullif(trim(review), ''), null) is not null
    or coalesce(nullif(trim(image), ''), null) is not null
    or coalesce(nullif(trim(video_url), ''), null) is not null
  )
);

create table if not exists public.site_content (
  content_key text primary key,
  home_intro text not null,
  home_image text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  sid text primary key,
  session_data jsonb not null,
  expires_at timestamptz not null
);

create table if not exists public.api_rate_limits (
  rate_key text primary key,
  hit_count integer not null check (hit_count >= 0),
  reset_at timestamptz not null
);

create index if not exists tuition_enquiries_created_at_idx on public.tuition_enquiries (created_at desc);
create index if not exists tuition_enquiries_status_created_idx on public.tuition_enquiries (status, created_at desc);
create index if not exists consultation_enquiries_created_at_idx on public.consultation_enquiries (created_at desc);
create index if not exists consultation_enquiries_status_created_idx on public.consultation_enquiries (status, created_at desc);
create index if not exists blog_posts_publication_idx on public.blog_posts (published, archived, publication_date desc);
create index if not exists testimonials_published_created_idx on public.testimonials (published, created_at desc);
create index if not exists admin_sessions_expires_at_idx on public.admin_sessions (expires_at);
create index if not exists api_rate_limits_reset_at_idx on public.api_rate_limits (reset_at);

create or replace function public.ajis_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
  policy_name text;
begin
  foreach table_name in array array['blog_posts', 'testimonials', 'site_content', 'admin_users', 'admin_sessions', 'api_rate_limits', 'tuition_enquiries', 'consultation_enquiries']
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;

  foreach table_name in array array['admin_users', 'admin_sessions', 'api_rate_limits', 'tuition_enquiries', 'consultation_enquiries']
  loop
    policy_name := table_name || '_deny_client_access';
    execute format('drop policy if exists %I on public.%I', policy_name, table_name);
    execute format(
      'create policy %I on public.%I as restrictive for all to anon, authenticated using (false) with check (false)',
      policy_name, table_name
    );
  end loop;

  foreach table_name in array array['blog_posts', 'testimonials', 'site_content']
  loop
    policy_name := table_name || '_restrict_public_rows';
    execute format('drop policy if exists %I on public.%I', policy_name, table_name);
    if table_name = 'blog_posts' then
      execute format(
        'create policy %I on public.%I as restrictive for select to anon, authenticated using (published and not archived)',
        policy_name, table_name
      );
    elsif table_name = 'testimonials' then
      execute format(
        'create policy %I on public.%I as restrictive for select to anon, authenticated using (published)',
        policy_name, table_name
      );
    else
      execute format(
        'create policy %I on public.%I as restrictive for select to anon, authenticated using (content_key = %L)',
        policy_name, table_name, 'home'
      );
    end if;
  end loop;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'blog_posts' and policyname = 'published_blog_posts_are_publicly_readable'
  ) then
    execute 'create policy published_blog_posts_are_publicly_readable on public.blog_posts for select to anon, authenticated using (published and not archived)';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'testimonials' and policyname = 'published_testimonials_are_publicly_readable'
  ) then
    execute 'create policy published_testimonials_are_publicly_readable on public.testimonials for select to anon, authenticated using (published)';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'site_content' and policyname = 'homepage_content_is_publicly_readable'
  ) then
    execute 'create policy homepage_content_is_publicly_readable on public.site_content for select to anon, authenticated using (content_key = ''home'')';
  end if;
end;
$$;

revoke all on table
  public.tuition_enquiries,
  public.consultation_enquiries,
  public.blog_posts,
  public.testimonials,
  public.site_content,
  public.admin_users,
  public.admin_sessions,
  public.api_rate_limits
from public, anon, authenticated;

grant select on public.blog_posts, public.testimonials, public.site_content to anon, authenticated;
grant all on table
  public.tuition_enquiries,
  public.consultation_enquiries,
  public.blog_posts,
  public.testimonials,
  public.site_content,
  public.admin_users,
  public.admin_sessions,
  public.api_rate_limits
to service_role;

create or replace function public.ajis_rate_limit_hit(p_key text, p_window_ms integer)
returns table(total_hits integer, reset_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
begin
  if p_key !~ '^[a-f0-9]{64}$' or p_window_ms < 1 or p_window_ms > 86400000 then
    raise exception 'Invalid rate-limit parameters.';
  end if;

  return query
  insert into public.api_rate_limits as current_limit (rate_key, hit_count, reset_at)
  values (p_key, 1, v_now + p_window_ms * interval '1 millisecond')
  on conflict (rate_key) do update
  set hit_count = case
        when current_limit.reset_at <= v_now then 1
        else current_limit.hit_count + 1
      end,
      reset_at = case
        when current_limit.reset_at <= v_now then v_now + p_window_ms * interval '1 millisecond'
        else current_limit.reset_at
      end
  returning current_limit.hit_count, current_limit.reset_at;

  if random() < 0.01 then
    delete from public.api_rate_limits
    where ctid in (
      select expired.ctid from public.api_rate_limits as expired
      where expired.reset_at < v_now - interval '1 day'
      order by expired.reset_at
      limit 100
    );
  end if;
end;
$$;

create or replace function public.ajis_rate_limit_decrement(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.api_rate_limits
  set hit_count = greatest(hit_count - 1, 0)
  where rate_key = p_key and p_key ~ '^[a-f0-9]{64}$';
$$;

create or replace function public.ajis_rate_limit_reset(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.api_rate_limits
  where rate_key = p_key and p_key ~ '^[a-f0-9]{64}$';
$$;

revoke all on function public.ajis_rate_limit_hit(text, integer) from public, anon, authenticated;
revoke all on function public.ajis_rate_limit_decrement(text) from public, anon, authenticated;
revoke all on function public.ajis_rate_limit_reset(text) from public, anon, authenticated;
revoke all on function public.ajis_set_updated_at() from public, anon, authenticated;
grant execute on function public.ajis_rate_limit_hit(text, integer) to service_role;
grant execute on function public.ajis_rate_limit_decrement(text) to service_role;
grant execute on function public.ajis_rate_limit_reset(text) to service_role;

do $$
declare
  table_name text;
  trigger_name text;
begin
  foreach table_name in array array['blog_posts', 'testimonials', 'site_content', 'admin_users']
  loop
    trigger_name := table_name || '_set_updated_at';
    if not exists (
      select 1 from pg_trigger
      where tgname = trigger_name
        and tgrelid = format('public.%I', table_name)::regclass
        and not tgisinternal
    ) then
      execute format(
        'create trigger %I before update on public.%I for each row execute function public.ajis_set_updated_at()',
        trigger_name, table_name
      );
    end if;
  end loop;
end;
$$;

insert into public.site_content (content_key, home_intro, home_image)
values (
  'home',
  'AJIS Learning Solutions works with learners, families, educators, schools, organisations and communities to shape purposeful, inclusive learning experiences.',
  '/assets/images/website-updates/classroom.jpg'
)
on conflict (content_key) do nothing;

comment on table public.tuition_enquiries is 'Private learner and guardian registration enquiries; accessible only through the server service role.';
comment on table public.consultation_enquiries is 'Private consultation requests; accessible only through the server service role.';
comment on table public.admin_users is 'Administrator password hashes; never exposed through client-side APIs.';
comment on table public.admin_sessions is 'Persistent Express session data; never exposed through client-side APIs.';
comment on column public.blog_posts.image is 'Public-facing editorial image URL only; do not store private document URLs.';
comment on column public.blog_posts.video_url is 'Public-facing editorial video URL only; do not store private document URLs.';
comment on column public.testimonials.image is 'Public-facing testimonial image URL only; do not store private document URLs.';
comment on column public.testimonials.video_url is 'Public-facing testimonial video URL only; do not store private document URLs.';
