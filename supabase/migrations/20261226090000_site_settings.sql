create table public.site_settings (
  id smallint primary key default 1,
  default_theme text not null default 'classic',
  default_color_mode text not null default 'light',
  enabled_themes text[] not null default array['classic', 'modern', 'minimal']::text[],
  email_visibility text not null default 'show',
  phone_visibility text not null default 'mask',
  salary_visibility text not null default 'hide',
  updated_at timestamptz not null default now(),
  constraint site_settings_singleton check (id = 1),
  constraint site_settings_default_theme_valid
    check (default_theme in ('classic', 'modern', 'minimal')),
  constraint site_settings_default_color_mode_valid
    check (default_color_mode in ('light', 'dark')),
  constraint site_settings_default_theme_enabled
    check (default_theme = any (enabled_themes)),
  constraint site_settings_enabled_themes_valid
    check (
      cardinality(enabled_themes) between 1 and 3
      and enabled_themes <@ array['classic', 'modern', 'minimal']::text[]
    ),
  constraint site_settings_email_visibility_valid
    check (email_visibility in ('show', 'mask', 'hide')),
  constraint site_settings_phone_visibility_valid
    check (phone_visibility in ('show', 'mask', 'hide')),
  constraint site_settings_salary_visibility_valid
    check (salary_visibility in ('show', 'mask', 'hide'))
);

comment on table public.site_settings is
  'Singleton public appearance and sensitive-field visibility settings.';

create function public.set_site_settings_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger site_settings_set_updated_at
before update on public.site_settings
for each row
execute function public.set_site_settings_updated_at();

revoke all on function public.set_site_settings_updated_at() from public, anon, authenticated;

insert into public.site_settings (id)
values (1);

alter table public.site_settings enable row level security;

revoke all on table public.site_settings from anon, authenticated;
grant select on table public.site_settings to anon, authenticated;

create policy "Site settings are publicly readable"
on public.site_settings
for select
to anon, authenticated
using (true);
