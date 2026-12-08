-- =============================================================================
-- Hôtel El Sahel — initial schema
-- Tables, relationships, timestamps, booking history, Row Level Security,
-- and the public "media" storage bucket.
--
-- Translatable text is stored as jsonb: {"fr": "...", "ar": "...", "en": "..."}
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- admins: dashboard users. A row here is what grants access; a Supabase Auth
-- account alone has no privileges.
--   admin : full access (content, settings, users, bookings)
--   staff : bookings and contact messages only
-- -----------------------------------------------------------------------------
create table public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text,
  role        text not null default 'staff' check (role in ('admin', 'staff')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger admins_updated_at before update on public.admins
  for each row execute function public.set_updated_at();

-- SECURITY DEFINER so policies can call them without recursive RLS on admins.
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where a.user_id = (select auth.uid()) and a.role = 'admin'
  );
$$;

revoke all on function public.is_staff() from public;
revoke all on function public.is_admin() from public;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- rooms
-- -----------------------------------------------------------------------------
create table public.rooms (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category            text not null default 'single' check (category in ('single', 'double', 'other')),
  name                jsonb not null default '{}'::jsonb,
  short_description   jsonb not null default '{}'::jsonb,
  description         jsonb not null default '{}'::jsonb,
  -- array of {"fr","ar","en"} labels
  amenities           jsonb not null default '[]'::jsonb check (jsonb_typeof(amenities) = 'array'),
  capacity            integer check (capacity is null or capacity between 1 and 20),
  bed_info            jsonb not null default '{}'::jsonb,
  price_per_night     numeric(10, 2) check (price_per_night is null or price_per_night >= 0),
  currency            text not null default 'DZD',
  -- false = historical / indicative price, shown with a "to be confirmed" label
  price_verified      boolean not null default false,
  breakfast_included  boolean,
  breakfast_info      jsonb not null default '{}'::jsonb,
  -- optional real assets; the site only offers 360° / 3D views when these exist
  panorama_url        text,
  model_url           text,
  is_active           boolean not null default true,
  sort_order          integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger rooms_updated_at before update on public.rooms
  for each row execute function public.set_updated_at();

create table public.room_images (
  id            uuid primary key default gen_random_uuid(),
  room_id       uuid not null references public.rooms (id) on delete cascade,
  url           text not null,
  storage_path  text,
  alt           jsonb not null default '{}'::jsonb,
  kind          text not null default 'photo' check (kind in ('photo', 'panorama')),
  -- [{"x":0-100,"y":0-100,"label":{"fr","ar","en"}}]
  hotspots      jsonb not null default '[]'::jsonb check (jsonb_typeof(hotspots) = 'array'),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index room_images_room_idx on public.room_images (room_id, sort_order);

-- -----------------------------------------------------------------------------
-- booking_requests — a request, never an automatic confirmation
-- -----------------------------------------------------------------------------
create table public.booking_requests (
  id                  uuid primary key default gen_random_uuid(),
  reference           text not null unique check (reference ~ '^ES-[0-9]{6}-[A-Z0-9]{5}$'),
  check_in            date not null,
  check_out           date not null,
  room_id             uuid references public.rooms (id) on delete set null,
  room_category       text not null check (room_category in ('single', 'double', 'other')),
  room_name_snapshot  text,
  guests              integer not null check (guests between 1 and 50),
  rooms_count         integer not null default 1 check (rooms_count between 1 and 20),
  full_name           text not null check (char_length(full_name) between 2 and 120),
  phone               text not null check (char_length(phone) between 6 and 30),
  email               text not null check (char_length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  special_requests    text check (special_requests is null or char_length(special_requests) <= 2000),
  locale              text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  status              text not null default 'pending'
                      check (status in ('pending', 'confirmed', 'rejected', 'cancelled')),
  admin_notes         text,
  source              text not null default 'website',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint booking_dates_valid check (check_out > check_in),
  constraint booking_stay_length check (check_out - check_in <= 90)
);
create index booking_requests_status_idx on public.booking_requests (status, created_at desc);
create index booking_requests_dates_idx on public.booking_requests (check_in);
create trigger booking_requests_updated_at before update on public.booking_requests
  for each row execute function public.set_updated_at();

-- History / audit trail, written only by triggers.
create table public.booking_events (
  id           bigint generated always as identity primary key,
  booking_id   uuid not null references public.booking_requests (id) on delete cascade,
  event        text not null check (event in ('created', 'status_changed', 'updated')),
  from_status  text,
  to_status    text,
  changes      jsonb not null default '{}'::jsonb,
  actor_id     uuid,
  actor_email  text,
  created_at   timestamptz not null default now()
);
create index booking_events_booking_idx on public.booking_events (booking_id, created_at);

create or replace function public.log_booking_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_email text;
  v_changes jsonb := '{}'::jsonb;
  v_col text;
begin
  if v_actor is not null then
    select a.email into v_email from public.admins a where a.user_id = v_actor;
  end if;

  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, event, to_status, actor_id, actor_email)
    values (new.id, 'created', new.status, v_actor, v_email);
    return new;
  end if;

  foreach v_col in array array['check_in','check_out','room_id','room_category','guests',
    'rooms_count','full_name','phone','email','special_requests','admin_notes']
  loop
    if (to_jsonb(old) -> v_col) is distinct from (to_jsonb(new) -> v_col) then
      v_changes := v_changes || jsonb_build_object(
        v_col, jsonb_build_object('from', to_jsonb(old) -> v_col, 'to', to_jsonb(new) -> v_col));
    end if;
  end loop;

  if new.status is distinct from old.status then
    insert into public.booking_events (booking_id, event, from_status, to_status, changes, actor_id, actor_email)
    values (new.id, 'status_changed', old.status, new.status, v_changes, v_actor, v_email);
  elsif v_changes <> '{}'::jsonb then
    insert into public.booking_events (booking_id, event, changes, actor_id, actor_email)
    values (new.id, 'updated', v_changes, v_actor, v_email);
  end if;
  return new;
end;
$$;

create trigger booking_requests_log
  after insert or update on public.booking_requests
  for each row execute function public.log_booking_event();

-- Public visitors may only create *pending* requests, and only for active rooms.
create or replace function public.booking_room_is_bookable(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_room_id is null
      or exists (select 1 from public.rooms r where r.id = p_room_id and r.is_active);
$$;
grant execute on function public.booking_room_is_bookable(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Restaurant
-- -----------------------------------------------------------------------------
create table public.menu_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger menu_categories_updated_at before update on public.menu_categories
  for each row execute function public.set_updated_at();

create table public.restaurant_menu (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references public.menu_categories (id) on delete cascade,
  name          jsonb not null default '{}'::jsonb,
  description   jsonb not null default '{}'::jsonb,
  price         numeric(10, 2) check (price is null or price >= 0),
  image_url     text,
  storage_path  text,
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index restaurant_menu_category_idx on public.restaurant_menu (category_id, sort_order);
create trigger restaurant_menu_updated_at before update on public.restaurant_menu
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Gallery
-- -----------------------------------------------------------------------------
create table public.gallery_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        jsonb not null default '{}'::jsonb,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.gallery_images (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid references public.gallery_categories (id) on delete set null,
  url           text not null,
  storage_path  text,
  alt           jsonb not null default '{}'::jsonb,
  caption       jsonb not null default '{}'::jsonb,
  width         integer,
  height        integer,
  is_published  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index gallery_images_order_idx on public.gallery_images (sort_order, created_at);

-- -----------------------------------------------------------------------------
-- hotel_settings: key/value content & configuration.
-- is_public = false rows (e.g. notification recipients) are staff-only.
-- -----------------------------------------------------------------------------
create table public.hotel_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  is_public   boolean not null default true,
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
create trigger hotel_settings_updated_at before update on public.hotel_settings
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- contact_messages
-- -----------------------------------------------------------------------------
create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null check (char_length(full_name) between 2 and 120),
  email       text not null check (char_length(email) between 5 and 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone       text check (phone is null or char_length(phone) <= 30),
  subject     text check (subject is null or char_length(subject) <= 200),
  message     text not null check (char_length(message) between 10 and 4000),
  locale      text not null default 'fr' check (locale in ('fr', 'ar', 'en')),
  status      text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at  timestamptz not null default now()
);
create index contact_messages_status_idx on public.contact_messages (status, created_at desc);

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.admins             enable row level security;
alter table public.rooms              enable row level security;
alter table public.room_images        enable row level security;
alter table public.booking_requests   enable row level security;
alter table public.booking_events     enable row level security;
alter table public.menu_categories    enable row level security;
alter table public.restaurant_menu    enable row level security;
alter table public.gallery_categories enable row level security;
alter table public.gallery_images     enable row level security;
alter table public.hotel_settings     enable row level security;
alter table public.contact_messages   enable row level security;

-- admins
create policy "admins: read self or admin" on public.admins
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins: admin manages" on public.admins
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- rooms
create policy "rooms: public reads active" on public.rooms
  for select to anon, authenticated using (is_active or (select public.is_staff()));
create policy "rooms: admin writes" on public.rooms
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- room_images
create policy "room_images: public reads for active rooms" on public.room_images
  for select to anon, authenticated using (
    exists (select 1 from public.rooms r where r.id = room_id and (r.is_active or (select public.is_staff())))
  );
create policy "room_images: admin writes" on public.room_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- booking_requests: anyone can submit a pending request; only staff can read/change.
create policy "bookings: public submits pending" on public.booking_requests
  for insert to anon, authenticated
  with check (status = 'pending' and admin_notes is null and source = 'website'
              and check_in >= (now() at time zone 'Africa/Algiers')::date
              and public.booking_room_is_bookable(room_id));
create policy "bookings: staff reads" on public.booking_requests
  for select to authenticated using ((select public.is_staff()));
create policy "bookings: staff updates" on public.booking_requests
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "bookings: admin deletes" on public.booking_requests
  for delete to authenticated using ((select public.is_admin()));

-- booking_events: read-only for staff (written by trigger)
create policy "booking_events: staff reads" on public.booking_events
  for select to authenticated using ((select public.is_staff()));

-- restaurant
create policy "menu_categories: public reads active" on public.menu_categories
  for select to anon, authenticated using (is_active or (select public.is_staff()));
create policy "menu_categories: admin writes" on public.menu_categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "restaurant_menu: public reads" on public.restaurant_menu
  for select to anon, authenticated using (
    (select public.is_staff()) or (is_available and exists (
      select 1 from public.menu_categories c where c.id = category_id and c.is_active))
  );
create policy "restaurant_menu: admin writes" on public.restaurant_menu
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- gallery
create policy "gallery_categories: public reads" on public.gallery_categories
  for select to anon, authenticated using (true);
create policy "gallery_categories: admin writes" on public.gallery_categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "gallery_images: public reads published" on public.gallery_images
  for select to anon, authenticated using (is_published or (select public.is_staff()));
create policy "gallery_images: admin writes" on public.gallery_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- settings
create policy "settings: public reads public keys" on public.hotel_settings
  for select to anon, authenticated using (is_public or (select public.is_staff()));
create policy "settings: admin writes" on public.hotel_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- contact messages
create policy "contact: public submits" on public.contact_messages
  for insert to anon, authenticated with check (status = 'new');
create policy "contact: staff reads" on public.contact_messages
  for select to authenticated using ((select public.is_staff()));
create policy "contact: staff updates" on public.contact_messages
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "contact: admin deletes" on public.contact_messages
  for delete to authenticated using ((select public.is_admin()));

-- Table privileges (RLS still applies on top of these)
grant usage on schema public to anon, authenticated;
grant select on public.rooms, public.room_images, public.menu_categories, public.restaurant_menu,
  public.gallery_categories, public.gallery_images, public.hotel_settings to anon, authenticated;
grant insert on public.booking_requests, public.contact_messages to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on public.booking_events from anon, authenticated;

-- =============================================================================
-- Storage: public "media" bucket; only admins may write.
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 15728640,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'model/gltf-binary', 'application/octet-stream'])
on conflict (id) do nothing;

create policy "media: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
create policy "media: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));
