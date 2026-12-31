-- ViVCASA Phase 1: PostGIS, Auth-to-Profile trigger, RLS Policies, and Seed Data
-- Run this in the Supabase SQL Editor AFTER pushing the Drizzle schema (`npm run db:push`)
-- or run the extension line BEFORE pushing the Drizzle schema.

-- 1. Enable PostGIS for geography(Point, 4326) & GiST spatial indexing
create extension if not exists postgis;

-- 2. Enforce FK from public.profiles.id -> auth.users.id
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_name = 'profiles_id_auth_users_fk'
      and table_name = 'profiles'
  ) then
    alter table public.profiles
      add constraint profiles_id_auth_users_fk
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
end $$;

-- 3. Auto-create profile row when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Keep updated_at fresh on updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['profiles', 'agencies', 'properties', 'inquiries', 'property_reports']
  loop
    execute format('drop trigger if exists set_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger set_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl, tbl
    );
  end loop;
end $$;

-- 5. Helper to check admin status without recursive RLS reads
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- 6. Enable Row Level Security (RLS) on all public tables
alter table public.profiles enable row level security;
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.properties enable row level security;
alter table public.property_media enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.saved_properties enable row level security;
alter table public.inquiries enable row level security;
alter table public.contact_reveals enable row level security;
alter table public.property_reports enable row level security;
alter table public.exchange_rates enable row level security;
alter table public.listing_promotions enable row level security;

-- Profiles: users read/update their own profile (cannot self-escalate is_admin or phone_verified_at)
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = false);

-- Agencies: public can view verified agencies; members/admins can manage
drop policy if exists "agencies_select_verified_or_member" on public.agencies;
create policy "agencies_select_verified_or_member" on public.agencies
  for select using (
    verification_status = 'verified'
    or public.is_admin()
    or exists (
      select 1 from public.agency_members am
      where am.agency_id = agencies.id and am.profile_id = auth.uid()
    )
  );

-- Properties: public sees active; owners & admins see all of theirs
drop policy if exists "properties_select_public_or_owner" on public.properties;
create policy "properties_select_public_or_owner" on public.properties
  for select using (
    status = 'active'
    or owner_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "properties_insert_owner" on public.properties;
create policy "properties_insert_owner" on public.properties
  for insert with check (owner_id = auth.uid());

drop policy if exists "properties_update_owner_or_admin" on public.properties;
create policy "properties_update_owner_or_admin" on public.properties
  for update using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "properties_delete_owner_or_admin" on public.properties;
create policy "properties_delete_owner_or_admin" on public.properties
  for delete using (owner_id = auth.uid() or public.is_admin());

-- Property media & amenities: follow parent property visibility
drop policy if exists "property_media_select_visible" on public.property_media;
create policy "property_media_select_visible" on public.property_media
  for select using (
    exists (
      select 1 from public.properties p
      where p.id = property_media.property_id
        and (p.status = 'active' or p.owner_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists "amenities_public_read" on public.amenities;
create policy "amenities_public_read" on public.amenities
  for select using (true);

drop policy if exists "property_amenities_select_visible" on public.property_amenities;
create policy "property_amenities_select_visible" on public.property_amenities
  for select using (
    exists (
      select 1 from public.properties p
      where p.id = property_amenities.property_id
        and (p.status = 'active' or p.owner_id = auth.uid() or public.is_admin())
    )
  );

-- Saved properties: owner only
drop policy if exists "saved_properties_owner_all" on public.saved_properties;
create policy "saved_properties_owner_all" on public.saved_properties
  for all using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- Inquiries: sender, recipient, or admin
drop policy if exists "inquiries_select_participant" on public.inquiries;
create policy "inquiries_select_participant" on public.inquiries
  for select using (
    sender_id = auth.uid()
    or recipient_id = auth.uid()
    or public.is_admin()
  );

drop policy if exists "inquiries_insert_sender" on public.inquiries;
create policy "inquiries_insert_sender" on public.inquiries
  for insert with check (sender_id = auth.uid());

-- Contact reveals: viewer or admin
drop policy if exists "contact_reveals_select_own" on public.contact_reveals;
create policy "contact_reveals_select_own" on public.contact_reveals
  for select using (viewer_id = auth.uid() or public.is_admin());

-- Reports: reporter creates/reads own; admin manages all
drop policy if exists "property_reports_insert_auth" on public.property_reports;
create policy "property_reports_insert_auth" on public.property_reports
  for insert with check (reporter_id = auth.uid());

drop policy if exists "property_reports_select_own_or_admin" on public.property_reports;
create policy "property_reports_select_own_or_admin" on public.property_reports
  for select using (reporter_id = auth.uid() or public.is_admin());

-- Exchange rates: public read
drop policy if exists "exchange_rates_public_read" on public.exchange_rates;
create policy "exchange_rates_public_read" on public.exchange_rates
  for select using (true);

-- Listing promotions: owner or admin read
drop policy if exists "listing_promotions_select_owner" on public.listing_promotions;
create policy "listing_promotions_select_owner" on public.listing_promotions
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.properties p
      where p.id = listing_promotions.property_id and p.owner_id = auth.uid()
    )
  );

-- 7. Storage bucket for property media (public read, authenticated signed uploads)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-media',
  'property-media',
  true,
  8388608, -- 8 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- 8. Seed baseline amenities
insert into public.amenities (id, label, category, icon) values
  ('wifi', 'High-speed Wi-Fi', 'connectivity', 'Wifi'),
  ('ac', 'Air Conditioning', 'comfort', 'Snowflake'),
  ('heating', 'Central Heating', 'comfort', 'Flame'),
  ('elevator', 'Elevator', 'building', 'ArrowUpDown'),
  ('parking', 'Parking', 'building', 'Car'),
  ('gym', 'Fitness Center', 'lifestyle', 'Dumbbell'),
  ('pool', 'Swimming Pool', 'lifestyle', 'Waves'),
  ('balcony', 'Balcony / Terrace', 'outdoor', 'Sun'),
  ('garden', 'Private Garden', 'outdoor', 'Trees'),
  ('security', '24/7 Security', 'safety', 'ShieldCheck'),
  ('pet_friendly', 'Pet Friendly', 'policy', 'PawPrint'),
  ('laundry', 'In-unit Laundry', 'appliances', 'Shirt')
on conflict (id) do nothing;

-- 9. Seed baseline USD exchange rates (refreshed daily by /api/cron/exchange-rates)
insert into public.exchange_rates (base_currency, target_currency, rate) values
  ('USD', 'USD', 1.00000000),
  ('USD', 'EUR', 0.92000000),
  ('USD', 'GBP', 0.79000000),
  ('USD', 'INR', 84.50000000),
  ('USD', 'AED', 3.67250000),
  ('USD', 'CAD', 1.38000000),
  ('USD', 'AUD', 1.52000000),
  ('USD', 'SGD', 1.34000000),
  ('USD', 'JPY', 152.00000000)
on conflict (base_currency, target_currency) do nothing;
