-- Angielskie tłumaczenia treści powstających na bieżąco (alerty, raporty etykiet). Dostęp tylko przez funkcję quality-fx. Autor: MT
create table if not exists public.translations_en (
  key text primary key,
  hash text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.translations_en enable row level security;
revoke all on public.translations_en from anon, authenticated;
