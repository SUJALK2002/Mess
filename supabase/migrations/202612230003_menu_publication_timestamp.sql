-- Keep publication timestamps authoritative and independent for each meal.
create or replace function public.set_menu_publication_timestamp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_published = true then
    -- Publishing a menu for the first time or republishing it sets the timestamp.
    -- Draft saves leave the public timestamp untouched.
    if tg_op = 'INSERT' or old.is_published = false or new.published_at is null then
      new.published_at = now();
    end if;
  else
    new.published_at = null;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists menus_publication_timestamp_trigger on public.menus;
create trigger menus_publication_timestamp_trigger
before insert or update on public.menus
for each row execute function public.set_menu_publication_timestamp();
