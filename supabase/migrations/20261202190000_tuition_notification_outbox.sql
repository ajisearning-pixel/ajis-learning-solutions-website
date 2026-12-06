alter table public.tuition_enquiries
  alter column year_group drop not null,
  alter column registration_date drop not null,
  drop constraint if exists tuition_enquiries_special_needs_check;

alter table public.tuition_enquiries
  add constraint tuition_enquiries_special_needs_check
    check (char_length(special_needs) between 1 and 2000);

alter table public.tuition_enquiries
  add column if not exists submission_key uuid;

update public.tuition_enquiries
set submission_key = gen_random_uuid()
where submission_key is null;

alter table public.tuition_enquiries
  alter column submission_key set not null;

create unique index if not exists tuition_enquiries_submission_key_uidx
  on public.tuition_enquiries (submission_key);

create table if not exists public.tuition_notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.tuition_enquiries(id) on delete cascade,
  channel text not null check (channel in ('email', 'whatsapp')),
  status text not null default 'pending' check (status in ('pending', 'sending', 'accepted', 'failed', 'unknown')),
  attempts smallint not null default 0 check (attempts between 0 and 1),
  provider_message_id text,
  last_error text check (last_error is null or char_length(last_error) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (application_id, channel)
);

alter table public.tuition_notification_deliveries enable row level security;

drop policy if exists tuition_notification_deliveries_deny_client_access
  on public.tuition_notification_deliveries;
create policy tuition_notification_deliveries_deny_client_access
  on public.tuition_notification_deliveries as restrictive for all
  to anon, authenticated using (false) with check (false);

revoke all on table public.tuition_notification_deliveries from public, anon, authenticated;
grant all on table public.tuition_notification_deliveries to service_role;

create or replace function public.ajis_submit_tuition_application(p_payload jsonb, p_submission_key uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  application_row public.tuition_enquiries%rowtype;
begin
  if p_submission_key is null or p_payload is null then
    raise exception 'Application submission data is required.';
  end if;

  insert into public.tuition_enquiries (
    submission_key,
    programme,
    other_programme,
    subject,
    child_first_name,
    child_last_name,
    gender,
    year_group,
    child_address,
    child_phone,
    child_email,
    special_needs,
    guardian_name,
    guardian_phone,
    guardian_email,
    registration_date,
    acknowledged
  ) values (
    p_submission_key,
    p_payload ->> 'programme',
    p_payload ->> 'other_programme',
    p_payload ->> 'subject',
    p_payload ->> 'child_first_name',
    p_payload ->> 'child_last_name',
    p_payload ->> 'gender',
    p_payload ->> 'year_group',
    p_payload ->> 'child_address',
    p_payload ->> 'child_phone',
    p_payload ->> 'child_email',
    p_payload ->> 'special_needs',
    p_payload ->> 'guardian_name',
    p_payload ->> 'guardian_phone',
    p_payload ->> 'guardian_email',
    (p_payload ->> 'registration_date')::date,
    (p_payload ->> 'acknowledged')::boolean
  )
  on conflict (submission_key) do nothing
  returning * into application_row;

  if not found then
    select * into application_row
    from public.tuition_enquiries
    where submission_key = p_submission_key;
  end if;

  if application_row.id is null then
    raise exception 'Application could not be stored.';
  end if;

  insert into public.tuition_notification_deliveries (application_id, channel)
  values (application_row.id, 'email')
  on conflict (application_id, channel) do nothing;

  return to_jsonb(application_row);
end;
$$;

revoke all on function public.ajis_submit_tuition_application(jsonb, uuid)
  from public, anon, authenticated;
grant execute on function public.ajis_submit_tuition_application(jsonb, uuid) to service_role;
