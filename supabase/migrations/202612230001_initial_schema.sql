create extension if not exists "pgcrypto";

create type public.user_role as enum ('owner', 'super_admin');
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner');

create table public.messes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  address text not null,
  area text not null,
  contact_number text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_id text unique not null,
  full_name text not null,
  role public.user_role not null,
  mess_id uuid references public.messes(id) on delete restrict,
  email text,
  mobile text,
  email_verified boolean not null default false,
  mobile_verified boolean not null default false,
  must_change_password boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint owner_mess_check check (role <> 'owner' or mess_id is not null)
);

create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete restrict,
  item_name text not null check (char_length(trim(item_name)) > 0),
  standard_price numeric(10,2) not null check (standard_price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.menus (
  id uuid primary key default gen_random_uuid(),
  mess_id uuid not null references public.messes(id) on delete restrict,
  menu_date date not null,
  meal_type public.meal_type not null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (mess_id, menu_date, meal_type)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  item_name_snapshot text not null,
  price_snapshot numeric(10,2) not null check (price_snapshot >= 0),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index messes_active_name_idx on public.messes(is_active,name);
create index menus_public_today_idx on public.menus(menu_date,is_published,mess_id);
create index menus_mess_date_idx on public.menus(mess_id,menu_date);
create index food_items_mess_idx on public.food_items(mess_id,is_active);
create index menu_items_menu_idx on public.menu_items(menu_id,display_order);

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='super_admin' and is_active=true);
$$;

create or replace function public.is_assigned_mess(target_mess uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='owner' and is_active=true and mess_id=target_mess);
$$;

alter table public.messes enable row level security;
alter table public.profiles enable row level security;
alter table public.food_items enable row level security;
alter table public.menus enable row level security;
alter table public.menu_items enable row level security;

create policy "active messes are public" on public.messes for select using (is_active=true);
create policy "owners view assigned mess" on public.messes for select using (public.is_assigned_mess(id));
create policy "admins manage messes" on public.messes for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "users view own profile" on public.profiles for select using (id=auth.uid());
create policy "users update limited own profile" on public.profiles for update using (id=auth.uid()) with check (id=auth.uid());
create policy "admins manage profiles" on public.profiles for all using (public.is_super_admin()) with check (public.is_super_admin());

create policy "public active catalogues" on public.food_items for select using (exists(select 1 from public.messes m where m.id=mess_id and m.is_active=true));
create policy "owners manage assigned catalogue" on public.food_items for all using (public.is_assigned_mess(mess_id)) with check (public.is_assigned_mess(mess_id));

create policy "public published today menus" on public.menus for select using (
  is_published=true and menu_date=(now() at time zone 'Asia/Kolkata')::date
  and exists(select 1 from public.messes m where m.id=mess_id and m.is_active=true)
);
create policy "owners manage assigned menus" on public.menus for all using (public.is_assigned_mess(mess_id)) with check (public.is_assigned_mess(mess_id));
create policy "admins view menus" on public.menus for select using (public.is_super_admin());

create policy "public published menu items" on public.menu_items for select using (
  exists(select 1 from public.menus me join public.messes m on m.id=me.mess_id
         where me.id=menu_id and me.is_published=true
         and me.menu_date=(now() at time zone 'Asia/Kolkata')::date and m.is_active=true)
);
create policy "owners manage assigned menu items" on public.menu_items for all using (
  exists(select 1 from public.menus me where me.id=menu_id and public.is_assigned_mess(me.mess_id))
) with check (
  exists(select 1 from public.menus me where me.id=menu_id and public.is_assigned_mess(me.mess_id))
);
create policy "admins view menu items" on public.menu_items for select using (public.is_super_admin());
