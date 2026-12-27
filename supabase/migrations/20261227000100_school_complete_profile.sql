-- Ongeza columns za kukamilisha taarifa za shule
alter table public.schools
  add column if not exists reg_primary text,
  add column if not exists reg_secondary text,
  add column if not exists reg_advanced text,
  add column if not exists tiktok_url text,
  add column if not exists x_url text;
