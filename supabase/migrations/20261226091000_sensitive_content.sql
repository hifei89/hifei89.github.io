create schema resume_private;

revoke all on schema resume_private from public, anon, authenticated;

create table resume_private.sensitive_content (
  id smallint primary key default 1,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint sensitive_content_singleton check (id = 1),
  constraint sensitive_content_payload_is_object check (jsonb_typeof(payload) = 'object')
);

comment on table resume_private.sensitive_content is
  'Private contact and compensation data. Never expose directly through the Data API.';

revoke all on table resume_private.sensitive_content from public, anon, authenticated;
alter table resume_private.sensitive_content enable row level security;

create function resume_private.set_sensitive_content_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function resume_private.set_sensitive_content_updated_at()
  from public, anon, authenticated;

create trigger sensitive_content_set_updated_at
before update on resume_private.sensitive_content
for each row
execute function resume_private.set_sensitive_content_updated_at();

create function public.get_sensitive_content()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select payload
  from resume_private.sensitive_content
  where id = 1
$$;

comment on function public.get_sensitive_content() is
  'Server-only read bridge for the public-sensitive Edge Function.';

revoke all on function public.get_sensitive_content() from public, anon, authenticated;
grant execute on function public.get_sensitive_content() to service_role;
