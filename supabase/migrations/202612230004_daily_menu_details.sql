alter table public.menus
  add column if not exists bhaji_1 text,
  add column if not exists bhaji_2 text,
  add column if not exists dal_name text,
  add column if not exists available_from time,
  add column if not exists available_until time,
  add column if not exists special_note text;
