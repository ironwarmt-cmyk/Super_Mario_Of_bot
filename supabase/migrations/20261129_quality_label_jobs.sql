-- Weryfikacja etykiety VIP (Bielik): nowy rodzaj zadania w kolejce. Autor: MT
alter table public.quality_jobs drop constraint if exists quality_jobs_kind_check;
alter table public.quality_jobs add constraint quality_jobs_kind_check check (kind in ('document', 'answer', 'label'));
