-- Phase 5: add models.category.
--
-- The marketplace sidebar has always offered Characters / Vehicles /
-- Environments / Props / UI Elements / Architecture, but `models` never had a
-- category column — so those checkboxes could not filter anything. See
-- docs/INCIDENTS.md (INC-001) and docs/GAPS_AND_RISKS.md.
--
-- Idempotent: safe to run more than once.

alter table public.models
  add column if not exists category text;

alter table public.models
  drop constraint if exists models_category_check;

alter table public.models
  add constraint models_category_check
  check (
    category is null
    or category in (
      'Characters',
      'Vehicles',
      'Environments',
      'Props',
      'UI Elements',
      'Architecture'
    )
  );

create index if not exists idx_models_category on public.models (category);

comment on column public.models.category is
  'Marketplace category from the fixed taxonomy above; NULL until a creator sets it.';
