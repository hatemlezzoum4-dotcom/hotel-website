-- RLS / constraint tests. Run with scripts/test-db.sh. Any failed assertion aborts.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local'),
  ('00000000-0000-0000-0000-00000000000c', 'random@test.local');
insert into public.admins (user_id, email, role) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', 'admin'),
  ('00000000-0000-0000-0000-00000000000b', 'staff@test.local', 'staff');

create or replace function pg_temp.expect_error(sql text, label text) returns void language plpgsql as $$
begin
  begin execute sql; exception when others then raise notice 'ok (blocked): %', label; return; end;
  raise exception 'FAIL: expected error for %', label;
end $$;
create or replace function pg_temp.expect(cond boolean, label text) returns void language plpgsql as $$
begin if not coalesce(cond,false) then raise exception 'FAIL: %', label; end if; raise notice 'ok: %', label; end $$;

-- ---------------- anonymous visitor ----------------
set role anon;
select pg_temp.expect((select count(*) from public.rooms) = 2, 'anon sees active rooms');
select pg_temp.expect((select count(*) from public.hotel_settings where key = 'notifications') = 0, 'anon cannot read private settings');
insert into public.booking_requests (reference, check_in, check_out, room_category, guests, full_name, phone, email)
values ('ES-261208-AB12C', current_date + 3, current_date + 5, 'single', 1, 'Test Client', '+213555000000', 'client@test.dz');
select pg_temp.expect_error('select count(*) from public.booking_requests', 'anon cannot read bookings (even own)');
select pg_temp.expect_error($q$insert into public.booking_requests (reference, check_in, check_out, room_category, guests, full_name, phone, email, status)
  values ('ES-261208-AB12D', current_date + 3, current_date + 5, 'single', 1, 'X Y', '+213555000000', 'c@test.dz', 'confirmed')$q$, 'anon cannot self-confirm');
select pg_temp.expect_error($q$insert into public.booking_requests (reference, check_in, check_out, room_category, guests, full_name, phone, email)
  values ('ES-261208-AB12E', current_date + 5, current_date + 3, 'single', 1, 'X Y', '+213555000000', 'c@test.dz')$q$, 'check-out must be after check-in');
select pg_temp.expect_error($q$insert into public.booking_requests (reference, check_in, check_out, room_category, guests, full_name, phone, email)
  values ('ES-261208-AB12F', current_date - 3, current_date + 3, 'single', 1, 'X Y', '+213555000000', 'c@test.dz')$q$, 'no past check-in');
select pg_temp.expect_error($q$insert into public.booking_requests (reference, check_in, check_out, room_category, guests, full_name, phone, email)
  values ('ES-261208-AB12G', current_date + 1, current_date + 3, 'single', 1, 'X Y', '+213555000000', 'not-an-email')$q$, 'email format');
select pg_temp.expect_error($q$update public.rooms set price_per_night = 1$q$ || '', 'anon cannot update rooms (no privilege)');
select pg_temp.expect_error($q$insert into storage.objects (bucket_id, name) values ('media', 'x.jpg')$q$, 'anon cannot upload media');
insert into public.contact_messages (full_name, email, message) values ('Test', 'a@b.dz', 'Bonjour, une question.');
select pg_temp.expect_error('select count(*) from public.contact_messages', 'anon cannot read messages');
reset role; reset request.jwt.claims;

-- ---------------- authenticated, not in admins ----------------
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c"}';
select pg_temp.expect((select count(*) from public.booking_requests) = 0, 'non-admin user cannot read bookings');
update public.rooms set price_per_night = 1;
select pg_temp.expect((select count(*) from public.rooms where price_per_night = 1) = 0, 'non-admin user cannot edit rooms');
select pg_temp.expect_error($q$insert into public.admins (user_id, email, role) values ('00000000-0000-0000-0000-00000000000c','random@test.local','admin')$q$, 'cannot self-promote to admin');
reset role; reset request.jwt.claims;

-- ---------------- staff ----------------
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
select pg_temp.expect((select count(*) from public.booking_requests) = 1, 'staff reads bookings');
select pg_temp.expect((select count(*) from public.contact_messages) = 1, 'staff reads messages');
update public.booking_requests set status = 'confirmed' where reference = 'ES-261208-AB12C';
select pg_temp.expect((select status from public.booking_requests where reference = 'ES-261208-AB12C') = 'confirmed', 'staff confirms booking');
select pg_temp.expect((select count(*) from public.booking_events e join public.booking_requests b on b.id = e.booking_id
  where b.reference = 'ES-261208-AB12C' and e.event = 'status_changed' and e.to_status = 'confirmed' and e.actor_email = 'staff@test.local') = 1,
  'status change logged with actor');
update public.rooms set price_per_night = 2;
select pg_temp.expect((select count(*) from public.rooms where price_per_night = 2) = 0, 'staff cannot edit rooms');
select pg_temp.expect((select count(*) from public.hotel_settings where key='notifications') = 1, 'staff reads private settings');
reset role; reset request.jwt.claims;

-- ---------------- admin ----------------
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
update public.rooms set price_per_night = 5000, price_verified = true where slug = 'chambre-single';
select pg_temp.expect((select price_per_night from public.rooms where slug='chambre-single') = 5000, 'admin edits room price');
update public.rooms set is_active = false where slug = 'chambre-double';
update public.booking_requests set guests = 2, admin_notes = 'Appel client' where reference = 'ES-261208-AB12C';
select pg_temp.expect((select count(*) from public.booking_events where event = 'updated' and changes ? 'guests') = 1, 'edit logged with field diff');
insert into storage.objects (bucket_id, name) values ('media', 'rooms/test.jpg');
select pg_temp.expect(true, 'admin uploads media');
reset role; reset request.jwt.claims;

select id as double_id from public.rooms where slug = 'chambre-double' \gset
set role anon;
select pg_temp.expect((select count(*) from public.rooms) = 1, 'inactive room hidden from public');
select pg_temp.expect_error(format($q$insert into public.booking_requests (reference, check_in, check_out, room_id, room_category, guests, full_name, phone, email)
  values ('ES-261208-AB12H', current_date + 1, current_date + 3, %L, 'double', 1, 'X Y', '+213555000000', 'c@test.dz')$q$, :'double_id'),
  'cannot book inactive room');
reset role; reset request.jwt.claims;
select 'ALL RLS TESTS PASSED' as result;

-- team lookup
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b"}';
select pg_temp.expect(public.admin_find_user_id('random@test.local') is null, 'staff cannot look up users');
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select pg_temp.expect(public.admin_find_user_id('RANDOM@test.local') = '00000000-0000-0000-0000-00000000000c', 'admin looks up user by email');
reset role; reset request.jwt.claims;
select 'TEAM TESTS PASSED' as result;
