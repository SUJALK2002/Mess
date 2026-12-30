alter table public.menus
  add column if not exists special_menu_visible boolean not null default false;

create policy "admins toggle special menu visibility"
on public.menus
for update
using (public.is_super_admin())
with check (public.is_super_admin());

create or replace function public.guard_special_menu_visibility()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.is_super_admin()
     and (
       (tg_op = 'INSERT' and new.special_menu_visible)
       or (tg_op = 'UPDATE' and new.special_menu_visible is distinct from old.special_menu_visible)
     ) then
    raise exception 'Only a super admin can change special menu visibility'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger menus_special_visibility_guard
before insert or update on public.menus
for each row execute function public.guard_special_menu_visibility();
